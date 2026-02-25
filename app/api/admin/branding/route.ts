import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

/**
 * GET /api/admin/branding - Get current branding settings
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const tenantId = session?.currentTenant?.id;

  if (!session?.user?.id || !tenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userRole = session.currentTenant?.role;
  if (userRole !== 'ORG_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        name: true,
        metadata: true,
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const metadata = tenant.metadata as any || {};
    return NextResponse.json({
      orgName: tenant.name,
      branding: metadata.branding || {},
    });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch branding settings');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PUT /api/admin/branding - Update branding settings
 */
export async function PUT(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const tenantId = session?.currentTenant?.id;

  if (!session?.user?.id || !tenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userRole = session.currentTenant?.role;
  if (userRole !== 'ORG_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { orgName, logoUrl, faviconUrl } = body;

    const updateData: any = {};

    if (orgName !== undefined) {
      updateData.name = orgName;
    }

    if (logoUrl !== undefined || faviconUrl !== undefined) {
      // Get current metadata
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { metadata: true },
      });

      const currentMetadata = (tenant?.metadata || {}) as any;
      const currentBranding = currentMetadata.branding || {};
      
      updateData.metadata = {
        ...currentMetadata,
        branding: {
          ...currentBranding,
          ...(logoUrl !== undefined && { logoUrl }),
          ...(faviconUrl !== undefined && { faviconUrl }),
        },
      };
    }

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: updateData,
      select: {
        name: true,
        metadata: true,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        tenantId,
        actorId: session.user.id,
        action: 'tenant.update_branding',
        targetType: 'tenant',
        targetId: tenantId,
        metadata: {
          changes: updateData,
        },
        actorIp: request.headers.get('x-forwarded-for') || '',
        actorUa: request.headers.get('user-agent') || '',
      },
    });

    logger.info(
      { tenantId, userId: session.user.id, changes: Object.keys(updateData) },
      'Branding settings updated'
    );

    return NextResponse.json({
      success: true,
      tenant: updatedTenant,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to update branding settings');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

