import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { createGitHubClient } from '@/lib/github/client';
import { encrypt, decrypt, getKeyVersion } from '@/lib/security/encryption';
import { enqueueRepoScan } from '@/jobs/queue';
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
    const { owner, name, token, credentialId } = body;

    if (!owner || !name) {
      return NextResponse.json(
        { error: 'Owner and repository name are required' },
        { status: 400 }
      );
    }

    // Get token from credential if credentialId is provided
    let authToken = token;
    if (credentialId && !token) {
      const credential = await prisma.credential.findFirst({
        where: {
          id: credentialId,
          tenantId,
        },
      });

      if (!credential) {
        return NextResponse.json(
          { error: 'Selected credential not found' },
          { status: 400 }
        );
      }

      try {
        const decrypted = decrypt(credential.encryptedData);
        const credData = JSON.parse(decrypted);
        authToken = credData.token;
      } catch (error) {
        logger.error({ error, credentialId }, 'Failed to decrypt credential');
        return NextResponse.json(
          { error: 'Failed to decrypt credential. Please try with a new token.' },
          { status: 500 }
        );
      }
    }

    // Validate GitHub access
    const githubClient = createGitHubClient(authToken || null);

    let repoInfo;
    try {
      repoInfo = await githubClient.repos.get({
        owner,
        repo: name,
      });
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || 'Unknown error';
      const statusCode = error?.status || error?.response?.status || 500;
      const documentationUrl = error?.response?.data?.documentation_url || '';
      
      logger.error({ 
        error: {
          message: errorMessage,
          status: statusCode,
          owner,
          repo: name,
          hasToken: !!authToken,
          hasCredential: !!credentialId,
          url: `https://github.com/${owner}/${name}`,
          apiUrl: error?.response?.url || error?.request?.url,
          documentationUrl,
        }
      }, 'Failed to access GitHub repository');

      let userMessage = '';
      let details = '';
      
      if (statusCode === 404) {
        // Test if token is valid by trying to get authenticated user
        try {
          const user = await githubClient.users.getAuthenticated();
          details = `Your token is valid (authenticated as @${user.data.login}), but the repository "${owner}/${name}" could not be found.\n\n`;
          
          // Check if it's a permission issue vs not found
          details += `Possible reasons:\n`;
          details += `1. Repository doesn't exist at https://github.com/${owner}/${name}\n`;
          details += `2. Repository is private and your token doesn't have access\n`;
          details += `3. Owner/organization name is incorrect (check capitalization)\n`;
          details += `4. You don't have permission to access this repository\n\n`;
          details += `Try:\n`;
          details += `• Visit https://github.com/${owner}/${name} in your browser to verify it exists\n`;
          details += `• Check if you're a member of the organization "${owner}"\n`;
          details += `• If it's an org repo, make sure the token has access to that organization`;
        } catch (authError: any) {
          details = `Authentication failed: Your token appears to be invalid or expired.\n\n`;
          details += `Error: ${authError?.response?.data?.message || authError?.message}\n\n`;
          details += `Please generate a new token at: https://github.com/settings/tokens\n`;
          details += `Required scopes: repo (for private repos) or public_repo (for public repos)`;
        }
        
        userMessage = `Repository Not Found (404)\n\n${details}`;
      } else if (statusCode === 401) {
        userMessage = `Authentication Required (401)\n\n`;
        userMessage += `Your token is missing or invalid.\n\n`;
        userMessage += `GitHub says: ${errorMessage}\n\n`;
        userMessage += `Please:\n`;
        userMessage += `• Generate a new token at https://github.com/settings/tokens\n`;
        userMessage += `• Ensure it has the 'repo' scope for private repositories\n`;
        userMessage += `• Copy the token immediately (you won't see it again)`;
      } else if (statusCode === 403) {
        userMessage = `Access Forbidden (403)\n\n`;
        userMessage += `GitHub says: ${errorMessage}\n\n`;
        
        if (errorMessage.toLowerCase().includes('rate limit')) {
          userMessage += `You've hit GitHub's API rate limit.\n`;
          userMessage += `Wait a few minutes and try again.`;
        } else {
          userMessage += `Your token doesn't have permission to access this repository.\n\n`;
          userMessage += `Please check:\n`;
          userMessage += `• Token has 'repo' scope\n`;
          userMessage += `• You have access to "${owner}/${name}"\n`;
          userMessage += `• For organization repos, the token must have org access`;
        }
      } else {
        userMessage = `GitHub API Error (${statusCode})\n\n`;
        userMessage += `${errorMessage}`;
        if (documentationUrl) {
          userMessage += `\n\nSee: ${documentationUrl}`;
        }
      }

      return NextResponse.json(
        { 
          error: userMessage,
          details: {
            status: statusCode,
            owner,
            repo: name,
            githubMessage: errorMessage,
          }
        },
        { status: 400 }
      );
    }

    // Check if repo already connected
    const existing = await prisma.repository.findFirst({
      where: {
        tenantId,
        owner,
        name,
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Repository already connected' },
        { status: 409 }
      );
    }

    // Store credentials if token provided directly (not from existing credential)
    let finalCredentialId = credentialId;
    if (token && !credentialId) {
      // Token was provided directly, create a new credential
      const encryptedData = encrypt(JSON.stringify({ token }));
      const credential = await prisma.credential.create({
        data: {
          tenantId,
          type: 'GITHUB_PAT',
          label: `GitHub Token - ${owner}/${name}`,
          encryptedData,
          keyVersion: getKeyVersion(),
          createdBy: session.user.id,
        },
      });
      finalCredentialId = credential.id;
    }

    // For private repos, credentials are required
    if (!finalCredentialId && repoInfo.data.private) {
      return NextResponse.json(
        { error: 'Private repositories require authentication. Please provide a token or select a credential.' },
        { status: 400 }
      );
    }

    // Create repository record
    const repositoryData: any = {
      tenantId,
      provider: 'github',
      owner,
      name,
      fullName: repoInfo.data.full_name,
      defaultBranch: repoInfo.data.default_branch || 'main',
      isPrivate: repoInfo.data.private,
      autoIndex: true,
      indexBranches: [repoInfo.data.default_branch || 'main'],
      indexStatus: 'pending',
    };

    // Only add credentialId if we have one (optional for public repos)
    if (finalCredentialId) {
      repositoryData.credentialId = finalCredentialId;
    }

    const repository = await prisma.repository.create({
      data: repositoryData,
    });

    // Queue initial scan
    await enqueueRepoScan({
      repositoryId: repository.id,
      tenantId,
      branch: repository.defaultBranch,
    });

    await prisma.auditLog.create({
      data: {
        tenantId,
        actorId: session.user.id,
        action: 'repository.connect',
        targetType: 'repository',
        targetId: repository.id,
        metadata: {
          owner,
          name,
          url: repoInfo.data.html_url,
        },
        actorIp: req.headers.get('x-forwarded-for') || '',
        actorUa: req.headers.get('user-agent') || '',
      },
    });

    logger.info(
      { repositoryId: repository.id, tenantId, owner, name },
      'Repository connected'
    );

    return NextResponse.json({
      success: true,
      repository: {
        id: repository.id,
        owner: repository.owner,
        name: repository.name,
        fullName: repository.fullName,
      },
    });
  } catch (error) {
    logger.error({ error }, 'Failed to connect repository');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

