/**
 * OpenTelemetry configuration for distributed tracing and metrics
 * 
 * This module sets up OpenTelemetry for observability in the application.
 * In production, traces and metrics are exported to a collector (e.g., Jaeger, Prometheus).
 */

import { logger } from '../logger';

interface Span {
  setAttribute(key: string, value: any): void;
  setStatus(status: { code: number; message?: string }): void;
  end(): void;
}

interface Tracer {
  startSpan(name: string): Span;
}

// Placeholder tracer for development
// In production, replace with actual OpenTelemetry tracer
const devTracer: Tracer = {
  startSpan(name: string): Span {
    const startTime = Date.now();
    
    return {
      setAttribute(key: string, value: any) {
        // No-op in development
      },
      setStatus(status: { code: number; message?: string }) {
        // No-op in development
      },
      end() {
        const duration = Date.now() - startTime;
        logger.debug({ span: name, duration }, 'Span completed');
      },
    };
  },
};

/**
 * Get a tracer for the given component
 */
export function getTracer(component: string): Tracer {
  // TODO: In production, initialize actual OpenTelemetry tracer
  // For now, return development tracer
  return devTracer;
}

/**
 * Record a metric
 */
export function recordMetric(name: string, value: number, labels: Record<string, string> = {}) {
  // TODO: In production, use actual OpenTelemetry metrics
  logger.debug({ metric: name, value, labels }, 'Metric recorded');
}

/**
 * Increment a counter
 */
export function incrementCounter(name: string, labels: Record<string, string> = {}) {
  recordMetric(name, 1, labels);
}

/**
 * Record a histogram value
 */
export function recordHistogram(
  name: string,
  value: number,
  labels: Record<string, string> = {}
) {
  recordMetric(name, value, labels);
}

/**
 * Trace an async function
 */
export async function trace<T>(
  name: string,
  fn: (span: Span) => Promise<T>,
  attributes: Record<string, any> = {}
): Promise<T> {
  const tracer = getTracer('app');
  const span = tracer.startSpan(name);

  // Set initial attributes
  Object.entries(attributes).forEach(([key, value]) => {
    span.setAttribute(key, value);
  });

  try {
    const result = await fn(span);
    span.setStatus({ code: 0 }); // OK
    return result;
  } catch (error) {
    span.setStatus({
      code: 2, // ERROR
      message: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  } finally {
    span.end();
  }
}

/**
 * Middleware for automatic request tracing
 */
export function traceRequest(handler: Function) {
  return async (...args: any[]) => {
    const [req] = args;
    const method = req?.method || 'UNKNOWN';
    const pathname = req?.nextUrl?.pathname || req?.url || 'unknown';

    return trace(
      `${method} ${pathname}`,
      async (span) => {
        span.setAttribute('http.method', method);
        span.setAttribute('http.route', pathname);
        
        const startTime = Date.now();
        const result = await handler(...args);
        const duration = Date.now() - startTime;

        span.setAttribute('http.duration_ms', duration);
        recordHistogram('http.request.duration', duration, {
          method,
          route: pathname,
        });

        return result;
      }
    );
  };
}

