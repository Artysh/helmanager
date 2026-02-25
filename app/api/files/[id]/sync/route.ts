import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { createGitHubClient } from '@/lib/github/client';
import { decrypt } from '@/lib/security/encryption';
import { parseYAML, classifyYAML } from '@/lib/yaml/parser';
import { logger } from '@/lib/logger';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.currentTenant?.id;
    const userRole = session.currentTenant?.role;

    if (!tenantId || !['ORG_ADMIN', 'EDITOR'].includes(userRole || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const file = await prisma.fileIndex.findFirst({
      where: {
        id: params.id,
        repository: {
          tenantId,
        },
      },
      include: {
        repository: {
          include: {
            credential: true,
          },
        },
      },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Get GitHub token
    let token = null;
    if (file.repository.credential?.encryptedData) {
      const decryptedData = decrypt(file.repository.credential.encryptedData);
      const credData = JSON.parse(decryptedData);
      token = credData.token;
    }
    const githubClient = createGitHubClient(token);

    // Fetch latest file content from GitHub
    const response = await githubClient.repos.getContent({
      owner: file.repository.owner,
      repo: file.repository.name,
      path: file.path,
      ref: file.branch,
    });

    if (!('content' in response.data) || Array.isArray(response.data)) {
      return NextResponse.json({ error: 'Invalid file data' }, { status: 500 });
    }

    const content = Buffer.from(response.data.content, 'base64').toString('utf-8');
    const sha = response.data.sha;

    // Parse and classify YAML
    const parsed = parseYAML(content);
    const tags = classifyYAML(file.path, parsed.content);
    const hasTemplate = /\{\{.*\}\}/.test(content);

    // Extract metadata
    let kind: string | undefined;
    let apiVersion: string | undefined;

    if (parsed.content) {
      kind = parsed.content.kind;
      apiVersion = parsed.content.apiVersion;
    }

    // Update file index
    await prisma.fileIndex.update({
      where: { id: file.id },
      data: {
        sha,
        tags,
        kind,
        apiVersion,
        size: response.data.size,
        hasTemplate,
        cachedContent: content,
        validationStatus: 'valid',
        updatedAt: new Date(),
      },
    });

    logger.info(
      { fileId: file.id, path: file.path, tenantId },
      'File synced successfully'
    );

    return NextResponse.json({
      success: true,
      message: 'File synced successfully',
      file: {
        id: file.id,
        path: file.path,
        validationStatus: 'valid',
      },
    });
  } catch (error: any) {
    logger.error({ error, fileId: params.id }, 'Failed to sync file');
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

