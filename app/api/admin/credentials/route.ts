import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { encrypt, getKeyVersion } from '@/lib/security/encryption';
import { createGitHubClient } from '@/lib/github/client';
import { logger } from '@/lib/logger';

/**
 * GET /api/admin/credentials - List credentials
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.currentTenant?.id;
    const userRole = session.currentTenant?.role;

    if (!tenantId || userRole !== 'ORG_ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const credentials = await prisma.credential.findMany({
      where: { tenantId },
      select: {
        id: true,
        label: true,
        type: true,
        createdAt: true,
        lastUsedAt: true,
        expiresAt: true,
        _count: {
          select: {
            repositories: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ credentials });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch credentials');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/admin/credentials - Create credential
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.currentTenant?.id;
    const userRole = session.currentTenant?.role;

    if (!tenantId || userRole !== 'ORG_ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { label, token, type = 'GITHUB_PAT' } = body;

    if (!label || !token) {
      return NextResponse.json(
        { error: 'Label and token are required' },
        { status: 400 }
      );
    }

    // Validate the token by trying to access GitHub API
    try {
      const githubClient = createGitHubClient(token);
      await githubClient.users.getAuthenticated();
    } catch (error: any) {
      logger.error({ error }, 'Invalid GitHub token');
      return NextResponse.json(
        { error: 'Invalid GitHub token. Please check your credentials.' },
        { status: 400 }
      );
    }

    // Encrypt and store
    const encryptedData = encrypt(JSON.stringify({ token }));
    
    const credential = await prisma.credential.create({
      data: {
        tenantId,
        type,
        label,
        encryptedData,
        keyVersion: getKeyVersion(),
        createdBy: session.user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        actorId: session.user.id,
        action: 'credential.create',
        targetType: 'credential',
        targetId: credential.id,
        metadata: { label, type },
        actorIp: req.headers.get('x-forwarded-for') || '',
        actorUa: req.headers.get('user-agent') || '',
      },
    });

    logger.info({ credentialId: credential.id, tenantId }, 'Credential created');

    return NextResponse.json({
      success: true,
      credential: {
        id: credential.id,
        label: credential.label,
        type: credential.type,
      },
    });
  } catch (error) {
    logger.error({ error }, 'Failed to create credential');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/credentials - Delete credential
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.currentTenant?.id;
    const userRole = session.currentTenant?.role;

    if (!tenantId || userRole !== 'ORG_ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: 'Credential ID required' }, { status: 400 });
    }

    // Check if credential is in use
    const reposUsingCred = await prisma.repository.count({
      where: { credentialId: id, tenantId },
    });

    if (reposUsingCred > 0) {
      return NextResponse.json(
        { error: `Credential is used by ${reposUsingCred} repository(ies)` },
        { status: 400 }
      );
    }

    await prisma.credential.delete({
      where: { id, tenantId },
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        actorId: session.user.id,
        action: 'credential.delete',
        targetType: 'credential',
        targetId: id,
        metadata: {},
        actorIp: req.headers.get('x-forwarded-for') || '',
        actorUa: req.headers.get('user-agent') || '',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Failed to delete credential');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

