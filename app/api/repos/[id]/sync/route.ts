import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { queueRepoScan } from '@/jobs/queue';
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

    const repository = await prisma.repository.findFirst({
      where: {
        id: params.id,
        tenantId,
      },
    });

    if (!repository) {
      return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
    }

    // Queue the repository scan job
    const job = await queueRepoScan({
      repositoryId: repository.id,
      tenantId,
      branch: repository.defaultBranch,
    });

    logger.info(
      { repositoryId: repository.id, jobId: job.id, tenantId },
      'Repository sync queued'
    );

    return NextResponse.json({
      jobId: job.id,
      message: 'Repository sync started',
    });
  } catch (error) {
    logger.error({ error }, 'Failed to sync repository');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

