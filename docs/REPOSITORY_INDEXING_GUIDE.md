# Repository Indexing Guide

## Why Files Aren't Being Indexed

When you connect a repository, the system **queues a background job** to scan and index files. However, these jobs are processed by a **separate worker process** that must be running.

If you see:
- Repository shows as "pending" or "indexing" for a long time
- No files appear in the inventory
- `indexStatus` stays at "pending"

**The worker is probably not running!**

---

## How Repository Indexing Works

1. **User connects a repository** → API endpoint `/api/admin/repos/connect`
2. **Job is queued** → Uses BullMQ to add a `repo-scan` job to Redis
3. **Worker processes the job** → Background worker picks up the job from the queue
4. **Files are scanned** → Worker recursively scans for YAML/Helm files
5. **Files are indexed** → Each file is parsed and stored in the database
6. **Status updated** → Repository `indexStatus` changes to `completed`

---

## Starting the Worker

### Method 1: Using the worker command

```bash
# In a separate terminal (while dev server is running)
npm run jobs:worker
# or
pnpm jobs:worker
```

### Method 2: Using Node directly

```bash
node jobs/worker.ts
# or
tsx jobs/worker.ts
```

### Method 3: Using PM2 (Production)

```bash
pm2 start jobs/worker.ts --name helmanager-worker
pm2 logs helmanager-worker
```

---

## Checking if the Worker is Running

### Check Redis for Jobs

```bash
# Connect to Redis CLI
redis-cli

# Check if there are jobs in the queue
KEYS bull:helmanager-jobs:*

# Check waiting jobs
LLEN bull:helmanager-jobs:wait

# Check active jobs
ZCARD bull:helmanager-jobs:active

# Check completed jobs
ZCARD bull:helmanager-jobs:completed

# Check failed jobs
ZCARD bull:helmanager-jobs:failed
```

### Check Database for Repository Status

```sql
-- Check repository indexing status
SELECT id, fullName, indexStatus, lastIndexedAt 
FROM "Repository" 
WHERE "indexStatus" IN ('pending', 'indexing');

-- Check how many files are indexed
SELECT 
  r.fullName,
  COUNT(f.id) as file_count,
  r.indexStatus,
  r.lastIndexedAt
FROM "Repository" r
LEFT JOIN "FileIndex" f ON f."repoId" = r.id
GROUP BY r.id, r.fullName, r.indexStatus, r.lastIndexedAt;
```

---

## Worker Configuration

The worker is configured in `jobs/worker.ts`:

```typescript
import { Worker } from 'bullmq';
import { redis } from '../lib/redis';
import { logger } from '../lib/logger';
import { processRepoScan } from './processors/repo-scan';

const QUEUE_NAME = 'helmanager-jobs';

export const worker = new Worker(
  QUEUE_NAME,
  async (job) => {
    logger.info({ jobId: job.id, jobName: job.name }, 'Processing job');

    switch (job.name) {
      case 'repo-scan':
        await processRepoScan(job.data);
        break;
      // ... other job types
      default:
        logger.warn({ jobName: job.name }, 'Unknown job type');
    }
  },
  {
    connection: redis,
    concurrency: 5, // Process up to 5 jobs at once
  }
);
```

---

## Adding the Worker Script to package.json

Make sure your `package.json` has:

```json
{
  "scripts": {
    "dev": "next dev",
    "jobs:worker": "tsx jobs/worker.ts",
    "worker": "tsx jobs/worker.ts",
    "dev:all": "concurrently \"npm run dev\" \"npm run jobs:worker\""
  }
}
```

If you want to run both the dev server AND the worker together:

```bash
npm install -D concurrently

# Then run:
npm run dev:all
```

---

## Manual Indexing / Rescanning

If you need to manually trigger indexing for a repository:

### From the UI
1. Go to **Settings → Repositories**
2. Find your repository in the list
3. Click the **"Rescan"** button

### From the API
```bash
curl -X POST http://localhost:3000/api/repos/YOUR_REPO_ID/sync \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN"
```

### Programmatically
```typescript
import { enqueueRepoScan } from '@/jobs/queue';

await enqueueRepoScan({
  tenantId: 'YOUR_TENANT_ID',
  repositoryId: 'YOUR_REPO_ID',
  branch: 'main',
});
```

---

## Troubleshooting

### Issue: Jobs stuck in "waiting"

**Cause:** Worker not running

**Solution:**
```bash
npm run worker
```

### Issue: Jobs failing

**Check logs:**
```bash
# If using PM2
pm2 logs helmanager-worker

# Check Redis for failed jobs
redis-cli
ZRANGE bull:helmanager-jobs:failed 0 -1 WITHSCORES
```

**View failed job details:**
```bash
# Get job data
redis-cli HGETALL "bull:helmanager-jobs:JOB_ID"
```

### Issue: Worker crashes

**Common causes:**
1. **Redis connection error** - Check Redis is running
2. **GitHub API rate limit** - Token has hit rate limit
3. **Invalid credentials** - Token expired or revoked
4. **Network issues** - Can't reach GitHub API

**Check worker logs for specific errors**

### Issue: Worker running but no progress

**Check:**
1. Repository `indexStatus` is updating
2. Redis has the job
3. Worker logs show activity
4. GitHub API is accessible

**Debug:**
```bash
# Check if worker is connected to Redis
redis-cli CLIENT LIST | grep helmanager

# Monitor Redis activity
redis-cli MONITOR
```

---

## Production Deployment

### Using Docker Compose

```yaml
version: '3.8'
services:
  web:
    build: .
    command: npm start
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://...
      - REDIS_URL=redis://redis:6379

  worker:
    build: .
    command: npm run worker
    environment:
      - DATABASE_URL=postgresql://...
      - REDIS_URL=redis://redis:6379
    depends_on:
      - redis
      - postgres

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_PASSWORD=password
    ports:
      - "5432:5432"
```

### Using PM2

```bash
# Start web server
pm2 start npm --name helmanager-web -- start

# Start worker
pm2 start jobs/worker.ts --name helmanager-worker

# Save PM2 config
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

### Using Kubernetes

See `helm/helmanager/` for Kubernetes deployment configuration.

The worker runs as a separate deployment:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: helmanager-worker
spec:
  replicas: 2
  selector:
    matchLabels:
      app: helmanager-worker
  template:
    metadata:
      labels:
        app: helmanager-worker
    spec:
      containers:
      - name: worker
        image: helmanager:latest
        command: ["npm", "run", "worker"]
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: helmanager-secrets
              key: database-url
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: helmanager-secrets
              key: redis-url
```

---

## Monitoring

### Check Queue Health

```typescript
import { jobQueue } from '@/jobs/queue';

// Get queue metrics
const waiting = await jobQueue.getWaitingCount();
const active = await jobQueue.getActiveCount();
const completed = await jobQueue.getCompletedCount();
const failed = await jobQueue.getFailedCount();

console.log({ waiting, active, completed, failed });
```

### Set Up Alerts

Monitor:
- Worker process is running
- Failed job count
- Queue depth (waiting jobs)
- Job processing time

---

## Summary

**To enable file indexing:**

1. ✅ **Start the worker:**
   ```bash
   npm run jobs:worker
   # or
   pnpm jobs:worker
   ```

2. ✅ **Verify it's running:**
   - Check terminal for "Worker started" message
   - Check Redis for jobs being processed
   - Watch repository `indexStatus` change to "completed"

3. ✅ **Check indexed files:**
   - Go to Inventory page
   - Files should appear after indexing completes
   - Check database for `FileIndex` records

**Without the worker running, repositories will stay in "pending" status and no files will be indexed!**

