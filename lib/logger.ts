const isDevelopment = process.env.NODE_ENV === 'development';

// Simple console-based logger for Next.js compatibility
// In production, you'd use a proper logging service
const createSimpleLogger = () => {
  const redactedFields = ['password', 'token', 'secret', 'authorization', 'cookie'];
  
  const redact = (obj: any): any => {
    if (!obj || typeof obj !== 'object') return obj;
    
    const result: any = Array.isArray(obj) ? [] : {};
    for (const key in obj) {
      if (redactedFields.some(field => key.toLowerCase().includes(field))) {
        result[key] = '[REDACTED]';
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        result[key] = redact(obj[key]);
      } else {
        result[key] = obj[key];
      }
    }
    return result;
  };

  return {
    info: (obj: any, msg?: string) => {
      if (typeof obj === 'string') {
        console.log(`[INFO] ${obj}`);
      } else {
        console.log(`[INFO] ${msg || ''}`, redact(obj));
      }
    },
    error: (obj: any, msg?: string) => {
      if (typeof obj === 'string') {
        console.error(`[ERROR] ${obj}`);
      } else {
        console.error(`[ERROR] ${msg || ''}`, redact(obj));
      }
    },
    warn: (obj: any, msg?: string) => {
      if (typeof obj === 'string') {
        console.warn(`[WARN] ${obj}`);
      } else {
        console.warn(`[WARN] ${msg || ''}`, redact(obj));
      }
    },
    debug: (obj: any, msg?: string) => {
      if (isDevelopment) {
        if (typeof obj === 'string') {
          console.log(`[DEBUG] ${obj}`);
        } else {
          console.log(`[DEBUG] ${msg || ''}`, redact(obj));
        }
      }
    },
    child: (context: any) => createSimpleLogger(),
  };
};

export const logger = createSimpleLogger();

/**
 * Create a child logger with context
 */
export function createLogger(context: Record<string, any>) {
  return logger.child(context);
}

/**
 * Log audit event
 */
export function logAudit(event: {
  tenantId: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, any>;
}) {
  logger.info(
    {
      type: 'audit',
      ...event,
    },
    `Audit: ${event.action} ${event.targetType}`
  );
}

