import * as YAML from 'yaml';
import { logger } from '../logger';

export interface YAMLParseResult {
  document: YAML.Document;
  content: any;
  errors: YAMLError[];
  warnings: YAMLWarning[];
}

export interface YAMLError {
  message: string;
  line?: number;
  column?: number;
}

export interface YAMLWarning {
  message: string;
  line?: number;
  column?: number;
}

/**
 * Parse YAML with full CST/AST preservation
 * Maintains comments, anchors, key order, and formatting
 */
export function parseYAML(content: string): YAMLParseResult {
  const errors: YAMLError[] = [];
  const warnings: YAMLWarning[] = [];

  try {
    const document = YAML.parseDocument(content, {
      keepSourceTokens: true,
      strict: false,
      uniqueKeys: false, // Allow checking duplicate keys manually
    });

    // Collect errors
    if (document.errors.length > 0) {
      document.errors.forEach((error: any) => {
        errors.push({
          message: error.message,
          line: error.linePos?.[0]?.line,
          column: error.linePos?.[0]?.col,
        });
      });
    }

    // Collect warnings
    if (document.warnings.length > 0) {
      document.warnings.forEach((warning: any) => {
        warnings.push({
          message: warning.message,
          line: warning.linePos?.[0]?.line,
          column: warning.linePos?.[0]?.col,
        });
      });
    }

    return {
      document,
      content: document.toJSON(),
      errors,
      warnings,
    };
  } catch (error: any) {
    logger.error({ error }, 'YAML parsing failed');
    return {
      document: new YAML.Document(),
      content: null,
      errors: [{ message: error.message }],
      warnings: [],
    };
  }
}

/**
 * Stringify YAML document back to text
 * Preserves original formatting, comments, and structure
 */
export function stringifyYAML(document: YAML.Document): string {
  return document.toString();
}

/**
 * Update a value in YAML document by path
 * Returns updated document (preserves comments and formatting)
 */
export function updateYAMLPath(
  document: YAML.Document,
  path: string[],
  value: any
): YAML.Document {
  try {
    const node = document.getIn(path);
    if (node !== undefined) {
      document.setIn(path, value);
    } else {
      // Create path if it doesn't exist
      let current: any = document.contents;
      for (let i = 0; i < path.length - 1; i++) {
        const key = path[i];
        if (current && typeof current === 'object') {
          if (!current.has || !current.has(key)) {
            current.set(key, new YAML.YAMLMap());
          }
          current = current.get(key);
        }
      }
      if (current && typeof current === 'object' && current.set) {
        current.set(path[path.length - 1], value);
      }
    }

    return document;
  } catch (error) {
    logger.error({ error, path }, 'Failed to update YAML path');
    throw new Error(`Failed to update YAML path: ${error}`);
  }
}

/**
 * Get value from YAML document by path
 */
export function getYAMLPath(document: YAML.Document, path: string[]): any {
  return document.getIn(path);
}

/**
 * Delete a key from YAML document
 */
export function deleteYAMLPath(document: YAML.Document, path: string[]): YAML.Document {
  document.deleteIn(path);
  return document;
}

/**
 * Extract all key paths from YAML (for search/indexing)
 */
export function extractKeyPaths(obj: any, prefix: string[] = []): string[][] {
  const paths: string[][] = [];

  if (obj && typeof obj === 'object') {
    if (Array.isArray(obj)) {
      obj.forEach((item, index) => {
        paths.push([...prefix, String(index)]);
        paths.push(...extractKeyPaths(item, [...prefix, String(index)]));
      });
    } else {
      Object.keys(obj).forEach((key) => {
        const newPath = [...prefix, key];
        paths.push(newPath);
        paths.push(...extractKeyPaths(obj[key], newPath));
      });
    }
  }

  return paths;
}

/**
 * Check if YAML contains Helm template syntax
 */
export function hasHelmTemplates(content: string): boolean {
  const templatePatterns = [
    /\{\{.*?\}\}/,           // {{ .Values.something }}
    /\{\{-.*?-\}\}/,         // {{- trimming -}}
    /\{\{\s*include\s+/,     // {{ include "template" }}
    /\{\{\s*template\s+/,    // {{ template "template" }}
    /\{\{\s*range\s+/,       // {{ range }}
    /\{\{\s*if\s+/,          // {{ if }}
    /\{\{\s*with\s+/,        // {{ with }}
  ];

  return templatePatterns.some((pattern) => pattern.test(content));
}

/**
 * Extract Kubernetes resource metadata
 */
export function extractK8sMetadata(content: any): {
  apiVersion?: string;
  kind?: string;
  name?: string;
  namespace?: string;
} {
  return {
    apiVersion: content?.apiVersion,
    kind: content?.kind,
    name: content?.metadata?.name,
    namespace: content?.metadata?.namespace,
  };
}

/**
 * Classify YAML file based on content
 */
export function classifyYAML(filename: string, content: any): string[] {
  const tags: string[] = [];

  // Check filename patterns
  if (filename === 'Chart.yaml') {
    tags.push('helm', 'helm:chart');
  } else if (filename === 'values.yaml' || filename.endsWith('values.yaml')) {
    tags.push('helm', 'helm:values');
  } else if (filename.includes('kustomization')) {
    tags.push('kustomize');
  }

  // Check content structure
  if (content) {
    const { apiVersion, kind } = extractK8sMetadata(content);

    if (apiVersion && kind) {
      // Kubernetes resource
      tags.push('kubernetes');

      // Specific resource types
      if (kind) {
        tags.push(`k8s:${kind.toLowerCase()}`);
      }

      // ArgoCD specific
      if (apiVersion.includes('argoproj.io')) {
        tags.push('argocd');
        if (kind === 'Application') {
          tags.push('argocd:application');
        } else if (kind === 'AppProject') {
          tags.push('argocd:appproject');
        }
      }
    }
  }

  return tags;
}

/**
 * Diff two YAML documents
 */
export function diffYAML(oldDoc: YAML.Document, newDoc: YAML.Document): {
  added: string[][];
  removed: string[][];
  modified: string[][];
} {
  const added: string[][] = [];
  const removed: string[][] = [];
  const modified: string[][] = [];

  const oldContent = oldDoc.toJSON();
  const newContent = newDoc.toJSON();

  const oldPaths = extractKeyPaths(oldContent);
  const newPaths = extractKeyPaths(newContent);

  // Find added paths
  newPaths.forEach((path) => {
    const oldValue = getYAMLPath(oldDoc, path);
    if (oldValue === undefined) {
      added.push(path);
    }
  });

  // Find removed and modified paths
  oldPaths.forEach((path) => {
    const oldValue = getYAMLPath(oldDoc, path);
    const newValue = getYAMLPath(newDoc, path);

    if (newValue === undefined) {
      removed.push(path);
    } else if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      modified.push(path);
    }
  });

  return { added, removed, modified };
}

