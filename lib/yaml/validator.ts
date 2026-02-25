import { parseYAML, extractK8sMetadata } from './parser';
import { logger } from '../logger';

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  message: string;
  path?: string[];
  line?: number;
  severity: 'error';
}

export interface ValidationWarning {
  message: string;
  path?: string[];
  line?: number;
  severity: 'warning';
}

/**
 * Validate YAML syntax
 */
export function validateYAMLSyntax(content: string): ValidationResult {
  const result = parseYAML(content);

  return {
    valid: result.errors.length === 0,
    errors: result.errors.map((e) => ({
      message: e.message,
      line: e.line,
      severity: 'error' as const,
    })),
    warnings: result.warnings.map((w) => ({
      message: w.message,
      line: w.line,
      severity: 'warning' as const,
    })),
  };
}

/**
 * Validate Kubernetes resource structure
 */
export function validateK8sResource(content: any): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  const { apiVersion, kind, name } = extractK8sMetadata(content);

  // Required fields
  if (!apiVersion) {
    errors.push({
      message: 'Missing required field: apiVersion',
      path: ['apiVersion'],
      severity: 'error',
    });
  }

  if (!kind) {
    errors.push({
      message: 'Missing required field: kind',
      path: ['kind'],
      severity: 'error',
    });
  }

  if (!content.metadata) {
    errors.push({
      message: 'Missing required field: metadata',
      path: ['metadata'],
      severity: 'error',
    });
  } else {
    if (!name) {
      errors.push({
        message: 'Missing required field: metadata.name',
        path: ['metadata', 'name'],
        severity: 'error',
      });
    }
  }

  // Specific resource validations
  if (kind === 'Deployment') {
    if (!content.spec) {
      errors.push({
        message: 'Deployment missing spec',
        path: ['spec'],
        severity: 'error',
      });
    } else {
      if (!content.spec.selector) {
        errors.push({
          message: 'Deployment missing spec.selector',
          path: ['spec', 'selector'],
          severity: 'error',
        });
      }
      if (!content.spec.template) {
        errors.push({
          message: 'Deployment missing spec.template',
          path: ['spec', 'template'],
          severity: 'error',
        });
      }
    }
  }

  if (kind === 'Service') {
    if (!content.spec) {
      errors.push({
        message: 'Service missing spec',
        path: ['spec'],
        severity: 'error',
      });
    } else {
      if (!content.spec.selector) {
        warnings.push({
          message: 'Service missing spec.selector',
          path: ['spec', 'selector'],
          severity: 'warning',
        });
      }
      if (!content.spec.ports) {
        warnings.push({
          message: 'Service missing spec.ports',
          path: ['spec', 'ports'],
          severity: 'warning',
        });
      }
    }
  }

  // Best practices warnings
  if (content.metadata && !content.metadata.labels) {
    warnings.push({
      message: 'Consider adding labels to metadata',
      path: ['metadata', 'labels'],
      severity: 'warning',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate Helm Chart.yaml
 */
export function validateHelmChart(content: any): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Required fields
  if (!content.apiVersion) {
    errors.push({
      message: 'Missing required field: apiVersion',
      path: ['apiVersion'],
      severity: 'error',
    });
  }

  if (!content.name) {
    errors.push({
      message: 'Missing required field: name',
      path: ['name'],
      severity: 'error',
    });
  }

  if (!content.version) {
    errors.push({
      message: 'Missing required field: version',
      path: ['version'],
      severity: 'error',
    });
  }

  // Recommended fields
  if (!content.description) {
    warnings.push({
      message: 'Consider adding a description',
      path: ['description'],
      severity: 'warning',
    });
  }

  if (!content.maintainers || content.maintainers.length === 0) {
    warnings.push({
      message: 'Consider adding maintainers',
      path: ['maintainers'],
      severity: 'warning',
    });
  }

  // Validate version format
  if (content.version && !/^\d+\.\d+\.\d+/.test(content.version)) {
    warnings.push({
      message: 'Version should follow semantic versioning (e.g., 1.0.0)',
      path: ['version'],
      severity: 'warning',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate ArgoCD Application
 */
export function validateArgoApplication(content: any): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  if (!content.spec) {
    errors.push({
      message: 'Missing required field: spec',
      path: ['spec'],
      severity: 'error',
    });
    return { valid: false, errors, warnings };
  }

  // Source validation
  if (!content.spec.source) {
    errors.push({
      message: 'Missing required field: spec.source',
      path: ['spec', 'source'],
      severity: 'error',
    });
  } else {
    if (!content.spec.source.repoURL) {
      errors.push({
        message: 'Missing required field: spec.source.repoURL',
        path: ['spec', 'source', 'repoURL'],
        severity: 'error',
      });
    }
    if (!content.spec.source.path && !content.spec.source.chart) {
      errors.push({
        message: 'Must specify either spec.source.path or spec.source.chart',
        path: ['spec', 'source'],
        severity: 'error',
      });
    }
  }

  // Destination validation
  if (!content.spec.destination) {
    errors.push({
      message: 'Missing required field: spec.destination',
      path: ['spec', 'destination'],
      severity: 'error',
    });
  } else {
    if (!content.spec.destination.server && !content.spec.destination.name) {
      errors.push({
        message: 'Must specify either spec.destination.server or spec.destination.name',
        path: ['spec', 'destination'],
        severity: 'error',
      });
    }
    if (!content.spec.destination.namespace) {
      warnings.push({
        message: 'Consider specifying spec.destination.namespace',
        path: ['spec', 'destination', 'namespace'],
        severity: 'warning',
      });
    }
  }

  // Sync policy recommendations
  if (!content.spec.syncPolicy) {
    warnings.push({
      message: 'Consider adding spec.syncPolicy',
      path: ['spec', 'syncPolicy'],
      severity: 'warning',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Main validation function - routes to specific validators
 */
export function validateYAML(
  content: string,
  filename: string
): ValidationResult {
  // First validate syntax
  const syntaxResult = validateYAMLSyntax(content);
  if (!syntaxResult.valid) {
    return syntaxResult;
  }

  // Parse content for semantic validation
  const parsed = parseYAML(content);
  if (!parsed.content) {
    return syntaxResult;
  }

  const errors: ValidationError[] = [...syntaxResult.errors];
  const warnings: ValidationWarning[] = [...syntaxResult.warnings];

  // Route to specific validators
  if (filename === 'Chart.yaml') {
    const result = validateHelmChart(parsed.content);
    errors.push(...result.errors);
    warnings.push(...result.warnings);
  } else {
    const metadata = extractK8sMetadata(parsed.content);

    if (metadata.kind === 'Application' && metadata.apiVersion?.includes('argoproj.io')) {
      const result = validateArgoApplication(parsed.content);
      errors.push(...result.errors);
      warnings.push(...result.warnings);
    } else if (metadata.kind && metadata.apiVersion) {
      const result = validateK8sResource(parsed.content);
      errors.push(...result.errors);
      warnings.push(...result.warnings);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

