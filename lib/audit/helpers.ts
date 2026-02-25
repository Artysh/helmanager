/**
 * Helper functions for creating audit log entries
 */

import { prisma } from '../prisma';

export interface AuditLogData {
  tenantId: string;
  userId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: any;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Create an audit log entry with proper schema mapping
 */
export async function createAuditLog(data: AuditLogData) {
  return prisma.auditLog.create({
    data: {
      tenantId: data.tenantId,
      actorId: data.userId,
      actorIp: data.ipAddress || null,
      actorUa: data.userAgent || null,
      action: data.action,
      targetType: data.targetType,
      targetId: data.targetId,
      metadata: data.metadata || {},
    },
  });
}

