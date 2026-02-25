import { Octokit } from '@octokit/rest';
import { createAppAuth } from '@octokit/auth-app';
import { graphql } from '@octokit/graphql';
import { prisma } from '../prisma';
import { decrypt } from '../security/encryption';
import { logger } from '../logger';
import { CredentialType } from '@prisma/client';

export interface GitHubConfig {
  owner: string;
  repo: string;
}

/**
 * Create GitHub client from token (for validation)
 */
export function createGitHubClient(token: string | null): Octokit {
  return new Octokit({
    auth: token || undefined,
  });
}

/**
 * Get Octokit client for a credential
 */
export async function getGitHubClient(credentialId: string): Promise<Octokit> {
  const credential = await prisma.credential.findUnique({
    where: { id: credentialId },
  });

  if (!credential) {
    throw new Error('Credential not found');
  }

  // Update last used timestamp
  await prisma.credential.update({
    where: { id: credentialId },
    data: { lastUsedAt: new Date() },
  });

  // Decrypt credential data
  const decryptedData = decrypt(credential.encryptedData);
  const credData = JSON.parse(decryptedData);

  if (credential.type === CredentialType.GITHUB_PAT) {
    return new Octokit({
      auth: credData.token,
    });
  }

  if (credential.type === CredentialType.GITHUB_APP) {
    const appId = process.env.GITHUB_APP_ID;
    const privateKey = Buffer.from(process.env.GITHUB_PRIVATE_KEY || '', 'base64').toString();

    if (!appId || !privateKey) {
      throw new Error('GitHub App configuration missing');
    }

    return new Octokit({
      authStrategy: createAppAuth,
      auth: {
        appId,
        privateKey,
        installationId: credData.installationId,
      },
    });
  }

  throw new Error('Unsupported credential type');
}

/**
 * Get repository details
 */
export async function getRepository(credentialId: string, owner: string, repo: string) {
  const octokit = await getGitHubClient(credentialId);

  try {
    const { data } = await octokit.repos.get({
      owner,
      repo,
    });

    return data;
  } catch (error: any) {
    logger.error({ error, owner, repo }, 'Failed to get repository');
    throw new Error(`Failed to get repository: ${error.message}`);
  }
}

/**
 * List files in a repository path
 */
export async function listFiles(
  credentialId: string,
  owner: string,
  repo: string,
  path: string = '',
  ref?: string
) {
  const octokit = await getGitHubClient(credentialId);

  try {
    const { data } = await octokit.repos.getContent({
      owner,
      repo,
      path,
      ref,
    });

    return Array.isArray(data) ? data : [data];
  } catch (error: any) {
    logger.error({ error, owner, repo, path }, 'Failed to list files');
    throw new Error(`Failed to list files: ${error.message}`);
  }
}

/**
 * Get file content
 */
export async function getFileContent(
  credentialId: string,
  owner: string,
  repo: string,
  path: string,
  ref?: string
): Promise<{ content: string; sha: string }> {
  const octokit = await getGitHubClient(credentialId);

  try {
    const { data } = await octokit.repos.getContent({
      owner,
      repo,
      path,
      ref,
    });

    if (Array.isArray(data) || data.type !== 'file') {
      throw new Error('Path is not a file');
    }

    const content = Buffer.from(data.content, 'base64').toString('utf-8');

    return {
      content,
      sha: data.sha,
    };
  } catch (error: any) {
    logger.error({ error, owner, repo, path }, 'Failed to get file content');
    throw new Error(`Failed to get file content: ${error.message}`);
  }
}

/**
 * Create or update file
 */
export async function upsertFile(
  credentialId: string,
  owner: string,
  repo: string,
  path: string,
  content: string,
  message: string,
  branch: string,
  sha?: string
) {
  const octokit = await getGitHubClient(credentialId);

  try {
    const { data } = await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path,
      message,
      content: Buffer.from(content).toString('base64'),
      branch,
      sha,
    });

    return data;
  } catch (error: any) {
    logger.error({ error, owner, repo, path }, 'Failed to upsert file');
    throw new Error(`Failed to update file: ${error.message}`);
  }
}

/**
 * Create a pull request
 */
export async function createPullRequest(
  credentialId: string,
  owner: string,
  repo: string,
  title: string,
  body: string,
  head: string,
  base: string
) {
  const octokit = await getGitHubClient(credentialId);

  try {
    const { data } = await octokit.pulls.create({
      owner,
      repo,
      title,
      body,
      head,
      base,
    });

    return data;
  } catch (error: any) {
    logger.error({ error, owner, repo }, 'Failed to create pull request');
    throw new Error(`Failed to create pull request: ${error.message}`);
  }
}

/**
 * Get commit history for a file
 */
export async function getFileHistory(
  credentialId: string,
  owner: string,
  repo: string,
  path: string,
  limit: number = 50
) {
  const octokit = await getGitHubClient(credentialId);

  try {
    const { data } = await octokit.repos.listCommits({
      owner,
      repo,
      path,
      per_page: limit,
    });

    return data;
  } catch (error: any) {
    logger.error({ error, owner, repo, path }, 'Failed to get file history');
    throw new Error(`Failed to get file history: ${error.message}`);
  }
}

/**
 * Get branch protection status
 */
export async function getBranchProtection(
  credentialId: string,
  owner: string,
  repo: string,
  branch: string
) {
  const octokit = await getGitHubClient(credentialId);

  try {
    const { data } = await octokit.repos.getBranchProtection({
      owner,
      repo,
      branch,
    });

    return data;
  } catch (error: any) {
    if (error.status === 404) {
      return null; // Branch not protected
    }
    logger.error({ error, owner, repo, branch }, 'Failed to get branch protection');
    throw new Error(`Failed to get branch protection: ${error.message}`);
  }
}

/**
 * Create a new branch
 */
export async function createBranch(
  credentialId: string,
  owner: string,
  repo: string,
  branchName: string,
  fromBranch: string = 'main'
) {
  const octokit = await getGitHubClient(credentialId);

  try {
    // Get the SHA of the source branch
    const { data: ref } = await octokit.git.getRef({
      owner,
      repo,
      ref: `heads/${fromBranch}`,
    });

    // Create new branch
    const { data } = await octokit.git.createRef({
      owner,
      repo,
      ref: `refs/heads/${branchName}`,
      sha: ref.object.sha,
    });

    return data;
  } catch (error: any) {
    logger.error({ error, owner, repo, branchName }, 'Failed to create branch');
    throw new Error(`Failed to create branch: ${error.message}`);
  }
}

/**
 * List installations (for GitHub App)
 */
export async function listInstallations() {
  const appId = process.env.GITHUB_APP_ID;
  const privateKey = Buffer.from(process.env.GITHUB_PRIVATE_KEY || '', 'base64').toString();

  if (!appId || !privateKey) {
    throw new Error('GitHub App configuration missing');
  }

  const octokit = new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId,
      privateKey,
    },
  });

  try {
    const { data } = await octokit.apps.listInstallations();
    return data;
  } catch (error: any) {
    logger.error({ error }, 'Failed to list installations');
    throw new Error(`Failed to list installations: ${error.message}`);
  }
}

