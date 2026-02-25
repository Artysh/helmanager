import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { decrypt } from '@/lib/security/encryption';
import { logger } from '@/lib/logger';

/**
 * POST /api/admin/credentials/test - Test a credential
 */
export async function POST(request: NextRequest) {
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
    const { credentialId } = body;

    if (!credentialId) {
      return NextResponse.json(
        { error: 'Credential ID is required' },
        { status: 400 }
      );
    }

    // Fetch credential
    const credential = await prisma.credential.findFirst({
      where: {
        id: credentialId,
        tenantId,
      },
    });

    if (!credential) {
      return NextResponse.json(
        { error: 'Credential not found' },
        { status: 404 }
      );
    }

    // Decrypt and get token
    let token: string;
    try {
      const decrypted = decrypt(credential.encryptedData);
      const credData = JSON.parse(decrypted);
      token = credData.token;
    } catch (error) {
      logger.error({ error, credentialId }, 'Failed to decrypt credential');
      return NextResponse.json(
        { error: 'Failed to decrypt credential' },
        { status: 500 }
      );
    }

    // Test the token with GitHub API
    try {
      const response = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `token ${token}`,
          Accept: 'application/vnd.github.v3+json',
        },
      });

      if (response.ok) {
        const userData = await response.json();
        
        // Update last used timestamp
        await prisma.credential.update({
          where: { id: credentialId },
          data: { lastUsedAt: new Date() },
        });

        return NextResponse.json({
          success: true,
          username: userData.login,
          name: userData.name,
          email: userData.email,
        });
      } else {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        return NextResponse.json(
          {
            success: false,
            error: `GitHub API error (${response.status}): ${errorData.message}`,
          },
          { status: 400 }
        );
      }
    } catch (error: any) {
      logger.error({ error, credentialId }, 'Failed to test credential with GitHub');
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to connect to GitHub API',
        },
        { status: 500 }
      );
    }
  } catch (error) {
    logger.error({ error }, 'Failed to test credential');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

