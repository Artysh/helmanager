import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { userId: string } }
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

    const body = await req.json();
    const { role } = body;

    if (!['org_admin', 'EDITOR', 'VIEWER'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const membership = await prisma.membership.update({
      where: {
        userId_tenantId: {
          userId: params.userId,
          tenantId,
        },
      },
      data: {
        role,
        updatedAt: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        userId: session.user.id,
        action: 'user.role_change',
        resourceType: 'membership',
        resourceId: membership.id,
        metadata: {
          targetUserId: params.userId,
          newRole: role,
        },
        ipAddress: req.headers.get('x-forwarded-for') || '',
        userAgent: req.headers.get('user-agent') || '',
      },
    });

    logger.info(
      { userId: params.userId, tenantId, newRole: role },
      'User role updated'
    );

    return NextResponse.json({ success: true, role: membership.role });
  } catch (error) {
    logger.error({ error }, 'Failed to update user role');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { userId: string } }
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

    // Prevent self-removal
    if (params.userId === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot remove yourself' },
        { status: 400 }
      );
    }

    await prisma.membership.delete({
      where: {
        userId_tenantId: {
          userId: params.userId,
          tenantId,
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        userId: session.user.id,
        action: 'user.remove',
        resourceType: 'membership',
        resourceId: params.userId,
        metadata: {
          removedUserId: params.userId,
        },
        ipAddress: req.headers.get('x-forwarded-for') || '',
        userAgent: req.headers.get('user-agent') || '',
      },
    });

    logger.info({ userId: params.userId, tenantId }, 'User removed from organization');

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Failed to remove user');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

