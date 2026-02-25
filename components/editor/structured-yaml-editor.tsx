'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ChevronDown, 
  ChevronRight, 
  FileCode, 
  List,
  Hash,
  Type,
  ToggleLeft,
  Braces,
  Copy,
  Check,
  Search,
  ChevronsDown,
  ChevronsRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import * as YAML from 'yaml';

interface StructuredYamlEditorProps {
  value: string;
  onChange: (value: string) => void;
  height?: string;
  onHasChanges?: (hasChanges: boolean) => void;
}

interface YamlField {
  path: string[];
  key: string;
  value: any;
  type: string;
  comment?: string;
  level: number;
}

interface YamlDocument {
  fields: YamlField[];
  comments: { [key: string]: string };
}

export function StructuredYamlEditor({ value, onChange, height = '600px', onHasChanges }: StructuredYamlEditorProps) {
  const [documents, setDocuments] = useState<YamlDocument[]>([]);
  const [editedValues, setEditedValues] = useState<{ [key: string]: any }>({});
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [originalValue, setOriginalValue] = useState('');

  useEffect(() => {
    if (!originalValue) {
      setOriginalValue(value);
    }
    parseYaml(value);
    
    // Reset edited values when value changes externally (e.g., discard changes)
    setEditedValues({});
  }, [value]);

  const parseYaml = (content: string) => {
    try {
      // Split by document separator
      const docs = content.split(/^---$/m).filter(d => d.trim());
      
      const parsedDocs = docs.map(docContent => {
        const doc = YAML.parseDocument(docContent, {
          keepSourceTokens: true,
          keepCstNodes: true,
        });

        const fields: YamlField[] = [];
        const comments: { [key: string]: string } = {};

        const traverse = (node: any, path: string[] = [], level = 0) => {
          if (!node) return;

          // Handle YAML Pair nodes (key-value pairs in maps)
          if (node.items && Array.isArray(node.items)) {
            // Check if this is a Map (object) or Sequence (array)
            const firstItem = node.items[0];
            const isMap = firstItem && (firstItem.key !== undefined || firstItem.value !== undefined);
            
            if (isMap) {
              // It's a Map/Object - iterate through key-value pairs
              node.items.forEach((pair: any) => {
                if (!pair) return;
                
                const key = pair.key?.value ?? pair.key;
                if (!key) return;
                
                const val = pair.value;
                const currentPath = [...path, key];
                const pathStr = currentPath.join('.');

                // Get comments
                if (pair.key?.commentBefore) {
                  comments[pathStr] = pair.key.commentBefore;
                }

                // Handle null/undefined values explicitly
                if (val === null || val === undefined) {
                  fields.push({
                    path: currentPath,
                    key,
                    value: null,
                    type: 'null',
                    level,
                  });
                  return;
                }

                // Check if value is a scalar (primitive)
                if (val && typeof val === 'object' && 'value' in val && !val.items) {
                  const primitiveValue = val.value;
                  const primitiveType = primitiveValue === null ? 'null' : typeof primitiveValue;
                  fields.push({
                    path: currentPath,
                    key,
                    value: primitiveValue,
                    type: primitiveType,
                    level,
                  });
                  return;
                }

                // Check if value has items (nested structure)
                if (val && typeof val === 'object' && val.items) {
                  const valItems = val.items;
                  
                  // Determine if it's an array or object
                  if (Array.isArray(valItems)) {
                    const firstValItem = valItems[0];
                    const isNestedMap = firstValItem && (firstValItem.key !== undefined);
                    
                    if (isNestedMap) {
                      // It's a nested object/map - add as expandable section
                      fields.push({
                        path: currentPath,
                        key,
                        value: null,
                        type: 'object',
                        level,
                      });
                      // Recursively traverse nested object
                      traverse(val, currentPath, level + 1);
                    } else {
                      // It's an array - check if items are objects or primitives
                      const hasComplexItems = valItems.some((item: any) => 
                        item && typeof item === 'object' && item.items
                      );
                      
                      if (hasComplexItems) {
                        // Array contains objects - traverse each
                        fields.push({
                          path: currentPath,
                          key,
                          value: null,
                          type: 'object',
                          level,
                        });
                        
                        valItems.forEach((item: any, idx: number) => {
                          if (item && item.items) {
                            const indexPath = [...currentPath, String(idx)];
                            fields.push({
                              path: indexPath,
                              key: `[${idx}]`,
                              value: null,
                              type: 'object',
                              level: level + 1,
                            });
                            traverse(item, indexPath, level + 2);
                          }
                        });
                      } else {
                        // Simple array of primitives
                        const arrayValues = valItems.map((item: any) => {
                          if (!item) return null;
                          if (item.value !== undefined) return item.value;
                          return item;
                        });
                        fields.push({
                          path: currentPath,
                          key,
                          value: arrayValues,
                          type: 'array',
                          level,
                        });
                      }
                    }
                  }
                  return;
                }

                // Fallback for any other cases - extract value
                let primitiveValue;
                if (val?.value !== undefined) {
                  primitiveValue = val.value;
                } else if (typeof val === 'object') {
                  // Try to convert to JSON if it's an object
                  try {
                    primitiveValue = JSON.stringify(val);
                  } catch {
                    primitiveValue = String(val);
                  }
                } else {
                  primitiveValue = val;
                }
                
                const primitiveType = primitiveValue === null ? 'null' : typeof primitiveValue;
                fields.push({
                  path: currentPath,
                  key,
                  value: primitiveValue,
                  type: primitiveType,
                  level,
                });
              });
            }
          }
        };

        if (doc.contents) {
          traverse(doc.contents);
        }

        return { fields, comments };
      });

      setDocuments(parsedDocs);
      
      // Auto-expand first level
      const firstLevel = new Set<string>();
      parsedDocs.forEach(doc => {
        doc.fields.forEach(field => {
          if (field.level === 0) {
            firstLevel.add(field.path.join('.'));
          }
        });
      });
      setExpandedSections(firstLevel);
    } catch (error) {
      console.error('Failed to parse YAML:', error);
    }
  };

  const getFieldValue = (path: string[]) => {
    const pathStr = path.join('.');
    if (editedValues[pathStr] !== undefined) {
      return editedValues[pathStr];
    }
    
    // Get original value from the document
    const field = documents[activeDoc]?.fields.find(f => f.path.join('.') === pathStr);
    return field?.value ?? null;
  };

  const getOriginalFieldValue = (path: string[]) => {
    const pathStr = path.join('.');
    const field = documents[activeDoc]?.fields.find(f => f.path.join('.') === pathStr);
    return field?.value ?? null;
  };

  const updateField = (path: string[], newValue: any) => {
    const pathStr = path.join('.');
    const originalValue = getOriginalFieldValue(path);
    
    setEditedValues(prev => {
      const updated = { ...prev };
      
      // If value equals original, remove it from edited values (undo)
      if (JSON.stringify(newValue) === JSON.stringify(originalValue)) {
        delete updated[pathStr];
      } else {
        updated[pathStr] = newValue;
      }
      
      return updated;
    });

    // Rebuild YAML and determine if there are actual changes
    rebuildYaml(pathStr, newValue, originalValue);
  };

  const rebuildYaml = (changedPath: string, newValue: any, originalFieldValue: any) => {
    try {
      const docs = originalValue.split(/^---$/m).filter(d => d.trim());
      const updatedDocs = docs.map((docContent, idx) => {
        const doc = YAML.parseDocument(docContent);
        
        // Get all edited values (after the update)
        const currentEdits = { ...editedValues };
        
        // Update the changed path
        if (JSON.stringify(newValue) === JSON.stringify(originalFieldValue)) {
          // Value reverted to original, don't include in edits
          delete currentEdits[changedPath];
        } else {
          currentEdits[changedPath] = newValue;
        }
        
        // Apply all edited values to the document
        Object.entries(currentEdits).forEach(([pathStr, val]) => {
          const path = pathStr.split('.');
          let current: any = doc.contents;
          
          for (let i = 0; i < path.length - 1; i++) {
            if (current && current.get) {
              current = current.get(path[i]);
            }
          }
          
          if (current && current.set) {
            const finalKey = path[path.length - 1];
            current.set(finalKey, val);
          }
        });

        return doc.toString();
      });

      const finalYaml = updatedDocs.join('\n---\n');
      onChange(finalYaml);
      
      // Check if final YAML differs from original
      if (onHasChanges) {
        const hasActualChanges = finalYaml.trim() !== originalValue.trim();
        onHasChanges(hasActualChanges);
      }
    } catch (error) {
      console.error('Failed to rebuild YAML:', error);
    }
  };

  const toggleSection = (pathStr: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(pathStr)) {
        next.delete(pathStr);
      } else {
        next.add(pathStr);
      }
      return next;
    });
  };

  const copyFieldPath = (path: string[]) => {
    const pathStr = path.join('.');
    navigator.clipboard.writeText(pathStr);
    setCopiedField(pathStr);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const expandAll = () => {
    const allPaths = new Set<string>();
    documents[activeDoc]?.fields.forEach(field => {
      if (field.type === 'object') {
        allPaths.add(field.path.join('.'));
      }
    });
    setExpandedSections(allPaths);
  };

  const collapseAll = () => {
    setExpandedSections(new Set());
  };

  // Filter and respect collapsed state
  const getVisibleFields = () => {
    const allFields = documents[activeDoc]?.fields || [];
    
    // Apply search filter
    let filtered = allFields;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = allFields.filter(field => 
        field.key.toLowerCase().includes(query) ||
        field.path.join('.').toLowerCase().includes(query) ||
        String(field.value).toLowerCase().includes(query)
      );
    }
    
    // Filter out children of collapsed sections
    const visible: YamlField[] = [];
    for (const field of filtered) {
      // Check if any parent is collapsed
      let shouldShow = true;
      for (let i = 0; i < field.path.length - 1; i++) {
        const parentPath = field.path.slice(0, i + 1).join('.');
        const parent = allFields.find(f => f.path.join('.') === parentPath);
        if (parent && parent.type === 'object' && !expandedSections.has(parentPath)) {
          shouldShow = false;
          break;
        }
      }
      if (shouldShow) {
        visible.push(field);
      }
    }
    
    return visible;
  };
  
  const filteredFields = getVisibleFields();

  const stats = {
    total: documents[activeDoc]?.fields.length || 0,
    editable: documents[activeDoc]?.fields.filter(f => f.type !== 'object').length || 0,
    objects: documents[activeDoc]?.fields.filter(f => f.type === 'object').length || 0,
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'string':
        return <Type className="h-3.5 w-3.5" />;
      case 'number':
        return <Hash className="h-3.5 w-3.5" />;
      case 'boolean':
        return <ToggleLeft className="h-3.5 w-3.5" />;
      case 'object':
        return <Braces className="h-3.5 w-3.5" />;
      case 'array':
        return <List className="h-3.5 w-3.5" />;
      default:
        return <FileCode className="h-3.5 w-3.5" />;
    }
  };

  const renderField = (field: YamlField, docIdx: number, index: number) => {
    const pathStr = field.path.join('.');
    const isExpanded = expandedSections.has(pathStr);
    const currentValue = getFieldValue(field.path) ?? field.value;
    const hasChildren = field.type === 'object';
    const isCopied = copiedField === pathStr;
    
    // Add section divider before top-level objects
    const isTopLevel = field.level === 0 && field.type === 'object';
    const showDivider = isTopLevel && index > 0;

    return (
      <React.Fragment key={pathStr}>
        {showDivider && (
          <div className="h-2 bg-gradient-to-r from-primary/20 via-primary/5 to-primary/20" />
        )}
        <div
          style={{ paddingLeft: `${field.level * 20}px` }}
          className={cn(
            "group flex items-center gap-3 py-2 px-3 hover:bg-muted/50 transition-colors border-b border-border/50",
            field.type === 'object' && "bg-primary/5 font-medium",
            isTopLevel && "bg-gradient-to-r from-blue-500/10 to-purple-500/5"
          )}
        >
        {/* Left Side - Field Info */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {hasChildren && (
            <button
              onClick={() => toggleSection(pathStr)}
              className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
            >
              {isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          
          {!hasChildren && <div className="w-3.5" />}
          
          <div className={cn(
            "flex items-center gap-1.5 shrink-0",
            field.type === 'object' ? "text-primary" : "text-muted-foreground"
          )}>
            {getTypeIcon(field.type)}
          </div>
          
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="text-sm font-mono truncate">{field.key}</span>
            <Badge variant="outline" className="text-xs shrink-0 hidden group-hover:inline-flex">
              {field.type}
            </Badge>
          </div>

          <button
            onClick={() => copyFieldPath(field.path)}
            className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
            title="Copy path"
          >
            {isCopied ? (
              <Check className="h-3 w-3 text-green-500" />
            ) : (
              <Copy className="h-3 w-3 text-muted-foreground hover:text-foreground" />
            )}
          </button>
        </div>

        {/* Right Side - Value Input */}
        <div className="w-80 shrink-0">
          {field.type === 'object' ? (
            <span className="text-xs text-muted-foreground italic">
              {isExpanded ? 'Expanded' : 'Collapsed'}
            </span>
          ) : field.type === 'null' ? (
            <Input
              type="text"
              value={currentValue ?? ''}
              onChange={(e) => updateField(field.path, e.target.value || null)}
              placeholder="null (leave empty for null)"
              className="h-8 text-sm border-primary/20 focus:border-primary text-muted-foreground italic"
            />
          ) : field.type === 'boolean' ? (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={currentValue === true || currentValue === 'true'}
                onChange={(e) => updateField(field.path, e.target.checked)}
                className="rounded border-primary/30 text-primary focus:ring-primary h-4 w-4"
              />
              <span className="text-xs text-muted-foreground">
                {currentValue === true || currentValue === 'true' ? 'true' : 'false'}
              </span>
            </div>
          ) : field.type === 'array' ? (
            <div className="space-y-1">
              {(Array.isArray(currentValue) ? currentValue : [currentValue]).slice(0, 3).map((item, idx) => (
                <Input
                  key={idx}
                  value={item || ''}
                  onChange={(e) => {
                    const newArray = [...(Array.isArray(currentValue) ? currentValue : [currentValue])];
                    newArray[idx] = e.target.value;
                    updateField(field.path, newArray);
                  }}
                  className="h-7 text-xs border-primary/20 focus:border-primary"
                  placeholder={`Item ${idx}`}
                />
              ))}
              {Array.isArray(currentValue) && currentValue.length > 3 && (
                <span className="text-xs text-muted-foreground">
                  +{currentValue.length - 3} more items
                </span>
              )}
            </div>
          ) : (
            <Input
              type={field.type === 'number' ? 'number' : 'text'}
              value={currentValue ?? ''}
              onChange={(e) => {
                const val = field.type === 'number'
                  ? parseFloat(e.target.value) || 0
                  : e.target.value;
                updateField(field.path, val);
              }}
              placeholder={`Enter ${field.type}...`}
              className="h-8 text-sm border-primary/20 focus:border-primary"
            />
          )}
        </div>
      </div>
      </React.Fragment>
    );
  };

  if (documents.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 border rounded-lg bg-muted/20">
        <div className="text-center">
          <FileCode className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Loading YAML structure...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {documents.length > 1 && (
        <Tabs value={activeDoc.toString()} onValueChange={(v) => setActiveDoc(parseInt(v))}>
          <TabsList className="grid w-full max-w-4xl" style={{ gridTemplateColumns: `repeat(${documents.length}, 1fr)` }}>
            {documents.map((_, idx) => (
              <TabsTrigger key={idx} value={idx.toString()} className="flex items-center gap-2">
                <FileCode className="h-4 w-4" />
                Document {idx + 1}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <div className="border rounded-lg overflow-hidden bg-card max-w-6xl">
        {/* Toolbar */}
        <div className="flex items-center gap-2 px-3 py-2 bg-muted/30 border-b border-border">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search fields..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 pl-8 text-sm border-primary/20"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="secondary" className="text-xs">
              {stats.editable} editable
            </Badge>
            <Badge variant="outline" className="text-xs">
              {stats.objects} sections
            </Badge>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={expandAll}
            className="h-8 text-xs"
            title="Expand all sections"
          >
            <ChevronsDown className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={collapseAll}
            className="h-8 text-xs"
            title="Collapse all sections"
          >
            <ChevronsRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Header */}
        <div className="flex items-center gap-3 px-3 py-2 bg-muted/50 border-b border-border font-medium text-sm">
          <div className="flex-1 flex items-center gap-2">
            <List className="h-4 w-4 text-primary" />
            <span>Field ({filteredFields.length})</span>
          </div>
          <div className="w-80 shrink-0">Value</div>
        </div>

        {/* Fields List */}
        <div className="smooth-scroll" style={{ maxHeight: height, overflowY: 'auto' }}>
          {filteredFields.length > 0 ? (
            filteredFields.map((field, index) => renderField(field, activeDoc, index))
          ) : (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              {searchQuery ? 'No fields match your search' : 'No fields to display'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

