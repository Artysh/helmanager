import { z } from 'zod';

/**
 * Input validation schemas for API requests
 */

export const RepoConnectionSchema = z.object({
  owner: z.string().min(1).max(100).regex(/^[a-zA-Z0-9-_]+$/),
  name: z.string().min(1).max(100).regex(/^[a-zA-Z0-9-_\.]+$/),
  token: z.string().optional(),
  type: z.enum(['github', 'gitlab', 'bitbucket']).default('github'),
});

export const FileCommitSchema = z.object({
  content: z.string().min(1),
  message: z.string().min(1).max(500),
  branch: z.string().min(1).max(200).optional(),
  createPr: z.boolean().optional(),
});

export const UserInviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['org_admin', 'editor', 'viewer']),
});

export const UserRoleUpdateSchema = z.object({
  role: z.enum(['org_admin', 'editor', 'viewer']),
});

export const RepoUpdateSchema = z.object({
  enabled: z.boolean().optional(),
  autoSync: z.boolean().optional(),
});

/**
 * Sanitize user input to prevent XSS and injection attacks
 */
export function sanitizeString(input: string): string {
  return input
    .replace(/[<>]/g, '') // Remove HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}

/**
 * Validate and sanitize path input
 */
export function validatePath(path: string): string {
  // Prevent path traversal
  if (path.includes('..') || path.includes('~')) {
    throw new Error('Invalid path: path traversal detected');
  }

  // Remove leading slashes
  return path.replace(/^\/+/, '');
}

/**
 * Validate GitHub repository URL
 */
export function validateGitHubUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      (parsed.hostname === 'github.com' || parsed.hostname === 'www.github.com') &&
      parsed.protocol === 'https:'
    );
  } catch {
    return false;
  }
}

/**
 * Validate YAML content (basic checks)
 */
export function validateYamlContent(content: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check for suspicious patterns
  if (content.includes('eval(') || content.includes('exec(')) {
    errors.push('Suspicious code execution detected');
  }

  // Check size limits (10MB)
  if (content.length > 10 * 1024 * 1024) {
    errors.push('Content exceeds maximum size (10MB)');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Sanitize metadata objects
 */
export function sanitizeMetadata(metadata: any): any {
  if (typeof metadata !== 'object' || metadata === null) {
    return {};
  }

  const sanitized: any = {};

  for (const [key, value] of Object.entries(metadata)) {
    // Sanitize keys
    const cleanKey = sanitizeString(key);

    // Recursively sanitize values
    if (typeof value === 'string') {
      sanitized[cleanKey] = sanitizeString(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[cleanKey] = sanitizeMetadata(value);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      sanitized[cleanKey] = value;
    }
  }

  return sanitized;
}

