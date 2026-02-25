import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.currentTenant?.id;
    if (!tenantId) {
      return NextResponse.json({ error: 'No tenant selected' }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        _count: {
          select: {
            repositories: true,
            fileIndexes: true,
            memberships: true,
          },
        },
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    // Get current month's usage
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const currentUsage = await prisma.billingUsage.findFirst({
      where: {
        tenantId,
        periodStart: {
          gte: startOfMonth,
        },
      },
      orderBy: {
        periodStart: 'desc',
      },
    });

    return NextResponse.json({
      plan: tenant.plan,
      repositories: tenant._count.repositories,
      files: tenant._count.fileIndexes,
      users: tenant._count.memberships,
      currentPeriodEnd: tenant.billingCurrentPeriodEnd,
      usage: currentUsage || {
        apiCalls: 0,
        storageBytes: 0,
        scans: 0,
      },
    });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch usage');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

