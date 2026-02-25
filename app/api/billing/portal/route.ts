import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { createPortalSession } from '@/lib/billing/stripe';
import { logger } from '@/lib/logger';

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

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant || !tenant.billingCustomerId) {
      return NextResponse.json(
        { error: 'No billing account found' },
        { status: 400 }
      );
    }

    // Create Stripe portal session
    const portalSession = await createPortalSession({
      customerId: tenant.billingCustomerId,
      returnUrl: `${process.env.NEXTAUTH_URL}/dashboard/billing`,
    });

    logger.info({ tenantId }, 'Portal session created');

    return NextResponse.json({ url: portalSession.url });
  } catch (error) {
    logger.error({ error }, 'Failed to create portal session');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

