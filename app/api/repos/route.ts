import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma, withTenantContext } from '@/lib/prisma';
import { hasPermission, Permission } from '@/lib/rbac/permissions';
import { z } from 'zod';
import { enqueueRepoScan } from '@/jobs/queue';
import { logger } from '@/lib/logger';

const createRepoSchema = z.object({
  owner: z.string().min(1),
  name: z.string().min(1),
  credentialId: z.string().cuid(),
  defaultBranch: z.string().default('main'),
  autoIndex: z.boolean().default(true),
  indexBranches: z.array(z.string()).default(['main']),
});

/**
 * GET /api/repos - List repositories for current tenant
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const tenantId = session?.currentTenant?.id;

  if (!session?.user?.id || !tenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Check permission
  const canRead = await hasPermission(session.user.id, tenantId, Permission.REPO_READ);
  if (!canRead) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const repositories = await withTenantContext(tenantId, async () => {
      return await prisma.repository.findMany({
        where: { tenantId },
        include: {
          credential: {
            select: {
              id: true,
              label: true,
              type: true,
            },
          },
          _count: {
            select: {
              fileIndexes: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });

    return NextResponse.json({ repositories });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch repositories' }, { status: 500 });
  }
}

/**
 * POST /api/repos - Connect a new repository
 */
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const tenantId = session?.currentTenant?.id;

  if (!session?.user?.id || !tenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Check permission
  const canManage = await hasPermission(session.user.id, tenantId, Permission.REPO_MANAGE);
  if (!canManage) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = createRepoSchema.parse(body);

    // Check if repo already exists
    const existing = await prisma.repository.findFirst({
      where: {
        tenantId,
        owner: data.owner,
        name: data.name,
      },
    });

    if (existing) {
      return NextResponse.json({ error: 'Repository already connected' }, { status: 400 });
    }

    // Verify credential exists and belongs to tenant
    const credential = await prisma.credential.findFirst({
      where: {
        id: data.credentialId,
        tenantId,
      },
    });

    if (!credential) {
      return NextResponse.json({ error: 'Invalid credential' }, { status: 400 });
    }

    // Create repository
    const repository = await prisma.repository.create({
      data: {
        tenantId,
        provider: 'github',
        owner: data.owner,
        name: data.name,
        fullName: `${data.owner}/${data.name}`,
        defaultBranch: data.defaultBranch,
        credentialId: data.credentialId,
        autoIndex: data.autoIndex,
        indexBranches: data.indexBranches,
        indexStatus: 'pending',
      },
    });

    // Enqueue indexing job
    if (data.autoIndex) {
      await enqueueRepoScan({
        tenantId,
        repositoryId: repository.id,
        branch: data.defaultBranch,
      });
    }

    // Audit log
    logger.info({
      tenantId,
      actorId: session.user.id,
      action: 'repository.create',
      targetType: 'repository',
      targetId: repository.id,
      metadata: {
        owner: data.owner,
        name: data.name,
      },
    }, 'Repository created');

    return NextResponse.json({ repository }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create repository' }, { status: 500 });
  }
}

