import { redis } from '../redis';
import { logger } from '../logger';

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

/**
 * Rate limiter using Redis sliding window
 */
export async function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const key = `${config.keyPrefix}:${identifier}`;
  const now = Date.now();
  const windowStart = now - config.windowMs;
  
  try {
    // Remove old entries
    await redis.zremrangebyscore(key, 0, windowStart);
    
    // Count current requests in window
    const currentCount = await redis.zcard(key);
    
    if (currentCount >= config.maxRequests) {
      const oldestEntry = await redis.zrange(key, 0, 0, 'WITHSCORES');
      const resetAt = oldestEntry[1]
        ? new Date(parseInt(oldestEntry[1]) + config.windowMs)
        : new Date(now + config.windowMs);
      
      return {
        allowed: false,
        remaining: 0,
        resetAt,
      };
    }
    
    // Add new entry
    await redis.zadd(key, now, `${now}:${Math.random()}`);
    await redis.pexpire(key, config.windowMs);
    
    const remaining = config.maxRequests - currentCount - 1;
    const resetAt = new Date(now + config.windowMs);
    
    return {
      allowed: true,
      remaining: Math.max(0, remaining),
      resetAt,
    };
  } catch (error) {
    logger.error({ error, identifier }, 'Rate limit check failed');
    // Fail open to avoid blocking legitimate requests on Redis errors
    return {
      allowed: true,
      remaining: config.maxRequests,
      resetAt: new Date(now + config.windowMs),
    };
  }
}

/**
 * Rate limit by IP address
 */
export async function rateLimitByIP(ip: string): Promise<RateLimitResult> {
  return checkRateLimit(ip, {
    keyPrefix: 'ratelimit:ip',
    windowMs: 60000, // 1 minute
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  });
}

/**
 * Rate limit by tenant
 */
export async function rateLimitByTenant(tenantId: string): Promise<RateLimitResult> {
  return checkRateLimit(tenantId, {
    keyPrefix: 'ratelimit:tenant',
    windowMs: 60000, // 1 minute
    maxRequests: 1000, // Higher limit for tenants
  });
}

/**
 * Rate limit by user
 */
export async function rateLimitByUser(userId: string): Promise<RateLimitResult> {
  return checkRateLimit(userId, {
    keyPrefix: 'ratelimit:user',
    windowMs: 60000,
    maxRequests: 200,
  });
}

/**
 * Rate limit for sensitive operations (e.g., credential access)
 */
export async function rateLimitSensitive(identifier: string): Promise<RateLimitResult> {
  return checkRateLimit(identifier, {
    keyPrefix: 'ratelimit:sensitive',
    windowMs: 300000, // 5 minutes
    maxRequests: 10,
  });
}

