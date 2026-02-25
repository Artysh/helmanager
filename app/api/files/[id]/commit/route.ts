import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { createGitHubClient } from '@/lib/github/client';
import { decrypt } from '@/lib/security/encryption';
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

    const body = await req.json();
    const { content, message, branch, createPr } = body;

    if (!content || !message) {
      return NextResponse.json(
        { error: 'Content and commit message are required' },
        { status: 400 }
      );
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

    let token = null;
    if (file.repository.credential?.encryptedData) {
      const decryptedData = decrypt(file.repository.credential.encryptedData);
      const credData = JSON.parse(decryptedData);
      token = credData.token;
    }
    const githubClient = createGitHubClient(token);

    const targetBranch = branch || file.repository.defaultBranch;

    // Get current file SHA
    const currentFile = await githubClient.repos.getContent({
      owner: file.repository.owner,
      repo: file.repository.name,
      path: file.path,
      ref: targetBranch,
    });

    const currentSha = 'sha' in currentFile.data ? currentFile.data.sha : undefined;

    if (!currentSha) {
      return NextResponse.json({ error: 'Could not get file SHA' }, { status: 500 });
    }

    // Update file in GitHub
    const commit = await githubClient.repos.createOrUpdateFileContents({
      owner: file.repository.owner,
      repo: file.repository.name,
      path: file.path,
      message,
      content: Buffer.from(content).toString('base64'),
      sha: currentSha,
      branch: targetBranch,
      committer: {
        name: session.user.name || session.user.email || 'Helmanager',
        email: session.user.email || 'noreply@helmanager.dev',
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        tenantId,
        actorId: session.user.id,
        action: 'file.commit',
        targetType: 'file',
        targetId: file.id,
        metadata: {
          path: file.path,
          repository: `${file.repository.owner}/${file.repository.name}`,
          branch: targetBranch,
          commitSha: commit.data.commit.sha,
        },
        actorIp: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '',
        actorUa: req.headers.get('user-agent') || '',
      },
    });

    let prUrl = undefined;

    // Create PR if requested
    if (createPr && targetBranch !== file.repository.defaultBranch) {
      const pr = await githubClient.pulls.create({
        owner: file.repository.owner,
        repo: file.repository.name,
        title: message,
        head: targetBranch,
        base: file.repository.defaultBranch,
        body: `Automated PR created via Helmanager\n\nChanges to: ${file.path}`,
      });

      prUrl = pr.data.html_url;

      await prisma.auditLog.create({
        data: {
          tenantId,
          actorId: session.user.id,
          action: 'pr.create',
          targetType: 'file',
          targetId: file.id,
          metadata: {
            prNumber: pr.data.number,
            prUrl: pr.data.html_url,
            repository: `${file.repository.owner}/${file.repository.name}`,
          },
          actorIp: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '',
          actorUa: req.headers.get('user-agent') || '',
        },
      });
    }

    logger.info(
      {
        fileId: file.id,
        tenantId,
        userId: session.user.id,
        commitSha: commit.data.commit.sha,
      },
      'File committed to GitHub'
    );

    return NextResponse.json({
      success: true,
      commitSha: commit.data.commit.sha,
      commitUrl: commit.data.commit.html_url,
      prUrl,
    });
  } catch (error) {
    logger.error({ error, fileId: params.id }, 'Failed to commit file');
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

