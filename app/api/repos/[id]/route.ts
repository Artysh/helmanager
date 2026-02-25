import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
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

    const repository = await prisma.repository.findFirst({
      where: {
        id: params.id,
        tenantId,
      },
      include: {
        credential: true,
        _count: {
          select: { files: true },
        },
      },
    });

    if (!repository) {
      return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
    }

    // Remove sensitive credential data
    const { credential, ...repoData } = repository;

    return NextResponse.json({
      ...repoData,
      hasCredential: !!credential,
      fileCount: repository._count.files,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch repository');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(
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

    if (!tenantId || !['org_admin', 'editor'].includes(userRole || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { enabled, autoSync } = body;

    const repository = await prisma.repository.update({
      where: {
        id: params.id,
        tenantId,
      },
      data: {
        enabled: enabled !== undefined ? enabled : undefined,
        autoSync: autoSync !== undefined ? autoSync : undefined,
        updatedAt: new Date(),
      },
    });

    logger.info({ repositoryId: repository.id, tenantId }, 'Repository updated');

    return NextResponse.json(repository);
  } catch (error) {
    logger.error({ error }, 'Failed to update repository');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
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

    if (!tenantId || userRole !== 'ORG_ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await prisma.repository.delete({
      where: {
        id: params.id,
        tenantId,
      },
    });

    logger.info({ repositoryId: params.id, tenantId }, 'Repository deleted');

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Failed to delete repository');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

