import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { z } from 'zod';

const preferencesSchema = z.object({
  favorites: z.array(z.object({
    id: z.string(),
    name: z.string(),
    path: z.string(),
    type: z.enum(['file', 'folder', 'repository']),
  })).optional(),
  dashboardLayout: z.array(z.object({
    id: z.string(),
    gridSpan: z.string().optional(),
  })).optional(),
});

/**
 * GET /api/user/preferences - Get user preferences
 */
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

    // Get or create user preferences
    let preferences = await prisma.userPreference.findUnique({
      where: {
        userId_tenantId: {
          userId: session.user.id,
          tenantId,
        },
      },
    });

    // If no preferences exist, create default ones
    if (!preferences) {
      preferences = await prisma.userPreference.create({
        data: {
          userId: session.user.id,
          tenantId,
          favorites: [],
          dashboardLayout: null,
        },
      });
    }

    return NextResponse.json({
      favorites: preferences.favorites || [],
      dashboardLayout: preferences.dashboardLayout || null,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch user preferences');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PUT /api/user/preferences - Update user preferences
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.currentTenant?.id;
    if (!tenantId) {
      return NextResponse.json({ error: 'No tenant selected' }, { status: 400 });
    }

    const body = await req.json();
    const validationResult = preferencesSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid preferences data', details: validationResult.error },
        { status: 400 }
      );
    }

    const { favorites, dashboardLayout } = validationResult.data;

    // Prepare update data
    const updateData: any = {};
    if (favorites !== undefined) {
      updateData.favorites = favorites;
    }
    if (dashboardLayout !== undefined) {
      updateData.dashboardLayout = dashboardLayout;
    }

    // Upsert preferences
    const preferences = await prisma.userPreference.upsert({
      where: {
        userId_tenantId: {
          userId: session.user.id,
          tenantId,
        },
      },
      update: updateData,
      create: {
        userId: session.user.id,
        tenantId,
        favorites: favorites || [],
        dashboardLayout: dashboardLayout || null,
      },
    });

    logger.info(
      { userId: session.user.id, tenantId },
      'User preferences updated'
    );

    return NextResponse.json({
      success: true,
      favorites: preferences.favorites,
      dashboardLayout: preferences.dashboardLayout,
    });
  } catch (error) {
    logger.error({ error }, 'Failed to update user preferences');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

