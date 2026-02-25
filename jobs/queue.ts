import { Queue } from 'bullmq';
import { redisForBullMQ } from '../lib/redis';
import { logger } from '../lib/logger';

const QUEUE_NAME = 'helmanager-jobs';

export const jobQueue = new Queue(QUEUE_NAME, {
  connection: redisForBullMQ,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      count: 100,
      age: 24 * 3600, // 24 hours
    },
    removeOnFail: {
      count: 500,
      age: 7 * 24 * 3600, // 7 days
    },
  },
});

/**
 * Add a repository scan job
 */
export async function enqueueRepoScan(data: {
  tenantId: string;
  repositoryId: string;
  branch?: string;
}) {
  const job = await jobQueue.add('repo:scan', {
    type: 'repo:scan',
    ...data,
  });

  logger.info({ jobId: job.id, repositoryId: data.repositoryId }, 'Enqueued repo scan job');

  return job;
}

// Alias for backwards compatibility
export const queueRepoScan = enqueueRepoScan;

/**
 * Add a file validation job
 */
export async function enqueueFileValidation(data: {
  tenantId: string;
  fileIndexId: string;
}) {
  const job = await jobQueue.add('file:validate', {
    type: 'file:validate',
    ...data,
  });

  logger.info({ jobId: job.id, fileIndexId: data.fileIndexId }, 'Enqueued file validation job');

  return job;
}

/**
 * Add a webhook processing job
 */
export async function enqueueWebhook(data: {
  tenantId: string;
  event: string;
  payload: any;
}) {
  const job = await jobQueue.add(
    'webhook:process',
    {
      type: 'webhook:process',
      ...data,
    },
    {
      priority: 1, // Higher priority for webhooks
    }
  );

  logger.info({ jobId: job.id, event: data.event }, 'Enqueued webhook job');

  return job;
}

/**
 * Get job status
 */
export async function getJobStatus(jobId: string) {
  const job = await jobQueue.getJob(jobId);

  if (!job) {
    return null;
  }

  const state = await job.getState();
  const progress = job.progress;

  return {
    id: job.id,
    state,
    progress,
    data: job.data,
    returnvalue: job.returnvalue,
    failedReason: job.failedReason,
  };
}

