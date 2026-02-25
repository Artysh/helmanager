import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { createCheckoutSession } from '@/lib/billing/stripe';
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

    const body = await req.json();
    const { plan } = body;

    if (!['team', 'enterprise'].includes(plan)) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    // Create Stripe checkout session
    const checkoutSession = await createCheckoutSession({
      tenantId,
      plan,
      successUrl: `${process.env.NEXTAUTH_URL}/dashboard/billing?success=true`,
      cancelUrl: `${process.env.NEXTAUTH_URL}/dashboard/billing?canceled=true`,
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        userId: session.user.id,
        action: 'billing.checkout_started',
        resourceType: 'tenant',
        resourceId: tenantId,
        metadata: { plan },
        ipAddress: req.headers.get('x-forwarded-for') || '',
        userAgent: req.headers.get('user-agent') || '',
      },
    });

    logger.info({ tenantId, plan }, 'Checkout session created');

    return NextResponse.json({ sessionId: checkoutSession.sessionId, url: checkoutSession.url });
  } catch (error) {
    logger.error({ error }, 'Failed to create checkout session');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

