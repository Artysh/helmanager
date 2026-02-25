// Load environment variables from .env file
import 'dotenv/config';

import { Worker, Job } from 'bullmq';
import { redisForBullMQ } from '../lib/redis';
import { logger } from '../lib/logger';
import { processRepoScan } from './processors/repo-scan';
import { processFileValidation } from './processors/file-validation';
import { processWebhook } from './processors/webhook';

const QUEUE_NAME = 'helmanager-jobs';

/**
 * Job processors map
 */
const processors = {
  'repo:scan': processRepoScan,
  'file:validate': processFileValidation,
  'webhook:process': processWebhook,
};

/**
 * Worker for processing background jobs
 */
const worker = new Worker(
  QUEUE_NAME,
  async (job: Job) => {
    const { type } = job.data;

    logger.info(
      {
        jobId: job.id,
        type,
        attempt: job.attemptsMade,
      },
      'Processing job'
    );

    const processor = processors[type as keyof typeof processors];

    if (!processor) {
      throw new Error(`Unknown job type: ${type}`);
    }

    try {
      const result = await processor(job.data);

      logger.info(
        {
          jobId: job.id,
          type,
        },
        'Job completed successfully'
      );

      return result;
    } catch (error: any) {
      logger.error(
        {
          jobId: job.id,
          type,
          error: error.message,
          stack: error.stack,
        },
        'Job failed'
      );
      throw error;
    }
  },
  {
    connection: redisForBullMQ,
    concurrency: 5,
    limiter: {
      max: 10,
      duration: 1000,
    },
  }
);

worker.on('completed', (job) => {
  logger.info({ jobId: job.id }, 'Job completed');
});

worker.on('failed', (job, err) => {
  logger.error(
    {
      jobId: job?.id,
      error: err.message,
    },
    'Job failed'
  );
});

worker.on('error', (err) => {
  logger.error({ error: err }, 'Worker error');
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, closing worker...');
  await worker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, closing worker...');
  await worker.close();
  process.exit(0);
});

logger.info('Worker started');

export default worker;

