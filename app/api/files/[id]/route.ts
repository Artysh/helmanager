import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { createGitHubClient } from '@/lib/github/client';
import { decrypt } from '@/lib/security/encryption';
import { logger } from '@/lib/logger';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.currentTenant?.id;
    if (!tenantId) {
      return NextResponse.json({ error: 'No tenant selected' }, { status: 400 });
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

    // Fetch actual file content from GitHub
    let token = null;
    if (file.repository.credential?.encryptedData) {
      const decryptedData = decrypt(file.repository.credential.encryptedData);
      const credData = JSON.parse(decryptedData);
      token = credData.token;
    }
    const githubClient = createGitHubClient(token);

    const content = await githubClient.repos.getContent({
      owner: file.repository.owner,
      repo: file.repository.name,
      path: file.path,
      ref: file.repository.defaultBranch,
    });

    let fileContent = '';
    if ('content' in content.data && content.data.content) {
      fileContent = Buffer.from(content.data.content, 'base64').toString('utf-8');
    }

    return NextResponse.json({
      id: file.id,
      path: file.path,
      type: file.type,
      size: file.size,
      language: file.language,
      content: fileContent,
      sha: 'sha' in content.data ? content.data.sha : undefined,
      validationStatus: file.validationStatus,
      validationErrors: file.validationErrors,
      helmChart: file.helmChart,
      repository: {
        id: file.repository.id,
        name: file.repository.name,
        owner: file.repository.owner,
        defaultBranch: file.repository.defaultBranch,
      },
      lastIndexedAt: file.lastIndexedAt,
    });
  } catch (error) {
    logger.error({ error, fileId: params.id }, 'Failed to fetch file');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

