import Redis from 'ioredis';
import { logger } from './logger';

const getRedisConfig = () => {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  const password = process.env.REDIS_PASSWORD;
  
  // Parse Redis URL
  const config: any = {
    lazyConnect: false,
    enableReadyCheck: true,
  };
  
  // If password is provided, add it to config
  if (password) {
    config.password = password;
    logger.info('Redis: Using password authentication');
  }
  
  // Parse URL for host and port
  try {
    const parsedUrl = new URL(url);
    config.host = parsedUrl.hostname;
    config.port = parseInt(parsedUrl.port) || 6379;
    
    // Extract password from URL if present (redis://:password@host:port)
    if (parsedUrl.password && !password) {
      config.password = parsedUrl.password;
      logger.info('Redis: Using password from URL');
    }
  } catch (error) {
    // If URL parsing fails, assume it's just redis://localhost:6379
    config.host = 'localhost';
    config.port = 6379;
  }
  
  return config;
};

const baseConfig = getRedisConfig();

/**
 * Main Redis connection for caching and general use
 */
export const redis = new Redis({
  ...baseConfig,
  maxRetriesPerRequest: 3,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  reconnectOnError: (err) => {
    logger.error({ err }, 'Redis connection error');
    return true;
  },
});

/**
 * Redis connection for BullMQ (requires maxRetriesPerRequest: null)
 */
export const redisForBullMQ = new Redis({
  ...baseConfig,
  maxRetriesPerRequest: null, // Required by BullMQ for blocking commands
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  reconnectOnError: (err) => {
    logger.error({ err }, 'Redis connection error (BullMQ)');
    return true;
  },
});

redis.on('connect', () => {
  logger.info('Redis connected');
});

redis.on('error', (err) => {
  logger.error({ err }, 'Redis error');
});

redisForBullMQ.on('connect', () => {
  logger.info('Redis connected (BullMQ)');
});

redisForBullMQ.on('error', (err) => {
  logger.error({ err }, 'Redis error (BullMQ)');
});

/**
 * Get cache key with tenant prefix for isolation
 */
export function getTenantCacheKey(tenantId: string, key: string): string {
  return `tenant:${tenantId}:${key}`;
}

/**
 * Cache wrapper with tenant isolation
 */
export async function getCached<T>(
  tenantId: string,
  key: string,
  ttl: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const cacheKey = getTenantCacheKey(tenantId, key);
  
  // Try to get from cache
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached) as T;
  }
  
  // Fetch and cache
  const data = await fetcher();
  await redis.setex(cacheKey, ttl, JSON.stringify(data));
  
  return data;
}

/**
 * Invalidate cache
 */
export async function invalidateCache(tenantId: string, pattern: string) {
  const fullPattern = getTenantCacheKey(tenantId, pattern);
  const keys = await redis.keys(fullPattern);
  
  if (keys.length > 0) {
    await redis.del(...keys);
    logger.info({ tenantId, pattern, count: keys.length }, 'Cache invalidated');
  }
}

/**
 * Set with expiration
 */
export async function setWithExpiry(
  tenantId: string,
  key: string,
  value: any,
  ttl: number
) {
  const cacheKey = getTenantCacheKey(tenantId, key);
  await redis.setex(cacheKey, ttl, JSON.stringify(value));
}

