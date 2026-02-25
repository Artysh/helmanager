import { Role } from '@prisma/client';
import { prisma } from '../prisma';
import { logger } from '../logger';

export interface AccessContext {
  tenantId: string;
  userId: string;
  role: Role;
}

export enum Permission {
  // Repository permissions
  REPO_READ = 'repo:read',
  REPO_WRITE = 'repo:write',
  REPO_DELETE = 'repo:delete',
  REPO_MANAGE = 'repo:manage',

  // File permissions
  FILE_READ = 'file:read',
  FILE_EDIT = 'file:edit',
  FILE_COMMIT = 'file:commit',
  FILE_PR = 'file:pr',

  // Credential permissions
  CREDENTIAL_READ = 'credential:read',
  CREDENTIAL_CREATE = 'credential:create',
  CREDENTIAL_UPDATE = 'credential:update',
  CREDENTIAL_DELETE = 'credential:delete',
  CREDENTIAL_USE = 'credential:use',

  // User/Member permissions
  MEMBER_READ = 'member:read',
  MEMBER_INVITE = 'member:invite',
  MEMBER_UPDATE = 'member:update',
  MEMBER_REMOVE = 'member:remove',

  // Policy permissions
  POLICY_READ = 'policy:read',
  POLICY_MANAGE = 'policy:manage',

  // Audit permissions
  AUDIT_READ = 'audit:read',
  AUDIT_EXPORT = 'audit:export',

  // Billing permissions
  BILLING_READ = 'billing:read',
  BILLING_MANAGE = 'billing:manage',

  // Settings permissions
  SETTINGS_READ = 'settings:read',
  SETTINGS_MANAGE = 'settings:manage',
}

/**
 * Role-based permission matrix
 */
const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.ORG_ADMIN]: [
    // Full access
    Permission.REPO_READ,
    Permission.REPO_WRITE,
    Permission.REPO_DELETE,
    Permission.REPO_MANAGE,
    Permission.FILE_READ,
    Permission.FILE_EDIT,
    Permission.FILE_COMMIT,
    Permission.FILE_PR,
    Permission.CREDENTIAL_READ,
    Permission.CREDENTIAL_CREATE,
    Permission.CREDENTIAL_UPDATE,
    Permission.CREDENTIAL_DELETE,
    Permission.CREDENTIAL_USE,
    Permission.MEMBER_READ,
    Permission.MEMBER_INVITE,
    Permission.MEMBER_UPDATE,
    Permission.MEMBER_REMOVE,
    Permission.POLICY_READ,
    Permission.POLICY_MANAGE,
    Permission.AUDIT_READ,
    Permission.AUDIT_EXPORT,
    Permission.BILLING_READ,
    Permission.BILLING_MANAGE,
    Permission.SETTINGS_READ,
    Permission.SETTINGS_MANAGE,
  ],
  [Role.EDITOR]: [
    Permission.REPO_READ,
    Permission.FILE_READ,
    Permission.FILE_EDIT,
    Permission.FILE_COMMIT,
    Permission.FILE_PR,
    Permission.CREDENTIAL_USE,
    Permission.MEMBER_READ,
    Permission.SETTINGS_READ,
  ],
  [Role.VIEWER]: [
    Permission.REPO_READ,
    Permission.FILE_READ,
    Permission.MEMBER_READ,
    Permission.SETTINGS_READ,
  ],
};

/**
 * Check if a role has a specific permission
 */
export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Check if user has permission in tenant
 */
export async function hasPermission(
  userId: string,
  tenantId: string,
  permission: Permission
): Promise<boolean> {
  try {
    const membership = await prisma.membership.findUnique({
      where: {
        tenantId_userId: {
          tenantId,
          userId,
        },
      },
    });

    if (!membership) {
      return false;
    }

    return roleHasPermission(membership.role, permission);
  } catch (error) {
    logger.error({ error, userId, tenantId, permission }, 'Permission check failed');
    return false;
  }
}

/**
 * Check if user can access a specific repository
 */
export async function canAccessRepository(
  userId: string,
  tenantId: string,
  repositoryId: string,
  permission: Permission
): Promise<boolean> {
  try {
    // First check base permission
    const basePermission = await hasPermission(userId, tenantId, permission);
    if (!basePermission) {
      return false;
    }

    // Check for specific repository policies
    const policies = await prisma.policy.findMany({
      where: {
        tenantId,
        repoId: repositoryId,
        enabled: true,
      },
      orderBy: {
        priority: 'desc',
      },
    });

    // If no policies, base permission applies
    if (policies.length === 0) {
      return true;
    }

    // Get user's role
    const membership = await prisma.membership.findUnique({
      where: {
        tenantId_userId: {
          tenantId,
          userId,
        },
      },
      select: { role: true },
    });

    if (!membership) {
      return false;
    }

    // Apply policies (highest priority first)
    for (const policy of policies) {
      // Check if this policy applies to the user's role
      if (policy.deniedRoles.includes(membership.role)) {
        return false;
      }
      if (policy.allowedRoles.length > 0 && !policy.allowedRoles.includes(membership.role)) {
        continue;
      }
      // Policy allows this role
      return true;
    }

    // No explicit policy matched, use base permission
    return true;
  } catch (error) {
    logger.error({ error, userId, tenantId, repositoryId }, 'Repository access check failed');
    return false;
  }
}

/**
 * Check if user can access a specific file path
 */
export async function canAccessFile(
  userId: string,
  tenantId: string,
  repositoryId: string,
  filePath: string,
  permission: Permission
): Promise<boolean> {
  try {
    // First check repository access
    const repoAccess = await canAccessRepository(userId, tenantId, repositoryId, permission);
    if (!repoAccess) {
      return false;
    }

    // Check for path-based policies
    const policies = await prisma.policy.findMany({
      where: {
        tenantId,
        repoId: repositoryId,
        enabled: true,
        pathPrefix: { not: null },
      },
      orderBy: {
        priority: 'desc',
      },
    });

    // If no path policies, repository access applies
    if (policies.length === 0) {
      return true;
    }

    // Get user's role
    const membership = await prisma.membership.findUnique({
      where: {
        tenantId_userId: {
          tenantId,
          userId,
        },
      },
      select: { role: true },
    });

    if (!membership) {
      return false;
    }

    // Check path-based policies
    for (const policy of policies) {
      if (!policy.pathPrefix) continue;

      // Check if file path matches policy
      if (filePath.startsWith(policy.pathPrefix)) {
        if (policy.deniedRoles.includes(membership.role)) {
          return false;
        }
        if (policy.allowedRoles.length > 0 && !policy.allowedRoles.includes(membership.role)) {
          continue;
        }
        return true;
      }
    }

    // No path-specific policy matched, use repository access
    return true;
  } catch (error) {
    logger.error({ error, userId, tenantId, repositoryId, filePath }, 'File access check failed');
    return false;
  }
}

/**
 * Get user's role in tenant
 */
export async function getUserRole(userId: string, tenantId: string): Promise<Role | null> {
  try {
    const membership = await prisma.membership.findUnique({
      where: {
        tenantId_userId: {
          tenantId,
          userId,
        },
      },
      select: { role: true },
    });

    return membership?.role ?? null;
  } catch (error) {
    logger.error({ error, userId, tenantId }, 'Get user role failed');
    return null;
  }
}

/**
 * Require permission or throw error
 */
export async function requirePermission(
  userId: string,
  tenantId: string,
  permission: Permission
): Promise<void> {
  const allowed = await hasPermission(userId, tenantId, permission);
  if (!allowed) {
    throw new Error(`Permission denied: ${permission}`);
  }
}

