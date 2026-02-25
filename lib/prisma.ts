import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

/**
 * Set tenant context for Row Level Security
 */
export async function setTenantContext(tenantId: string) {
  await prisma.$executeRawUnsafe(`SET LOCAL app.tenant_id = '${tenantId}'`);
}

/**
 * Clear tenant context
 */
export async function clearTenantContext() {
  await prisma.$executeRawUnsafe(`SET LOCAL app.tenant_id = ''`);
}

/**
 * Execute query with tenant context
 */
export async function withTenantContext<T>(
  tenantId: string,
  fn: () => Promise<T>
): Promise<T> {
  await setTenantContext(tenantId);
  try {
    return await fn();
  } finally {
    await clearTenantContext();
  }
}

