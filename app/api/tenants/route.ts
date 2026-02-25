import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { logAudit } from '@/lib/logger';

const createTenantSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  region: z.enum(['us-east-1', 'eu-west-1']).default('us-east-1'),
});

/**
 * GET /api/tenants - List user's tenants
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const memberships = await prisma.membership.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
            plan: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const tenants = memberships.map((m) => ({
      ...m.tenant,
      role: m.role,
    }));

    return NextResponse.json({ tenants });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch tenants' }, { status: 500 });
  }
}

/**
 * POST /api/tenants - Create new tenant
 */
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = createTenantSchema.parse(body);

    // Check if slug is available
    const existing = await prisma.tenant.findUnique({
      where: { slug: data.slug },
    });

    if (existing) {
      return NextResponse.json({ error: 'Slug already taken' }, { status: 400 });
    }

    // Create tenant
    const tenant = await prisma.tenant.create({
      data: {
        name: data.name,
        slug: data.slug,
        region: data.region,
        plan: 'FREE',
      },
    });

    // Add creator as org admin
    await prisma.membership.create({
      data: {
        tenantId: tenant.id,
        userId: session.user.id,
        role: 'ORG_ADMIN',
      },
    });

    // Audit log
    logAudit({
      tenantId: tenant.id,
      actorId: session.user.id,
      action: 'tenant.create',
      targetType: 'tenant',
      targetId: tenant.id,
    });

    return NextResponse.json({ tenant }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create tenant' }, { status: 500 });
  }
}

