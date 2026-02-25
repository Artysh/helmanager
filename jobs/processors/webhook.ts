import { prisma } from '../../lib/prisma';
import { enqueueRepoScan } from '../queue';
import { logger } from '../../lib/logger';
import { invalidateCache } from '../../lib/redis';

export interface WebhookJobData {
  tenantId: string;
  event: string;
  payload: any;
}

/**
 * Process GitHub webhook
 */
export async function processWebhook(data: WebhookJobData) {
  const { tenantId, event, payload } = data;

  logger.info({ tenantId, event }, 'Processing webhook');

  switch (event) {
    case 'push':
      return await handlePushEvent(tenantId, payload);
    case 'pull_request':
      return await handlePullRequestEvent(tenantId, payload);
    default:
      logger.info({ event }, 'Unhandled webhook event');
      return { handled: false };
  }
}

/**
 * Handle push event - re-index affected repository
 */
async function handlePushEvent(tenantId: string, payload: any) {
  const { repository, ref } = payload;
  const branch = ref.replace('refs/heads/', '');

  logger.info(
    { tenantId, repo: repository.full_name, branch },
    'Handling push event'
  );

  // Find repository in our database
  const repo = await prisma.repository.findFirst({
    where: {
      tenantId,
      owner: repository.owner.login || repository.owner.name,
      name: repository.name,
    },
  });

  if (!repo) {
    logger.warn({ repo: repository.full_name }, 'Repository not found in database');
    return { handled: false };
  }

  // Check if we're indexing this branch
  if (!repo.indexBranches.includes(branch)) {
    logger.info({ branch, indexBranches: repo.indexBranches }, 'Branch not configured for indexing');
    return { handled: false };
  }

  // Invalidate cache for this repository
  await invalidateCache(tenantId, `repo:${repo.id}:*`);

  // Trigger re-scan
  await enqueueRepoScan({
    tenantId,
    repositoryId: repo.id,
    branch,
  });

  logger.info({ repoId: repo.id, branch }, 'Triggered repository re-scan');

  return { handled: true, action: 'rescan' };
}

/**
 * Handle pull request event
 */
async function handlePullRequestEvent(tenantId: string, payload: any) {
  const { action, pull_request, repository } = payload;

  logger.info(
    {
      tenantId,
      action,
      pr: pull_request.number,
      repo: repository.full_name,
    },
    'Handling pull request event'
  );

  // For now, just log the event
  // In the future, we could:
  // - Validate files in the PR
  // - Add comments with validation results
  // - Update PR status checks

  return { handled: true, action: 'logged' };
}

