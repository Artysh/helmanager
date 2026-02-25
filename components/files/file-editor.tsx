'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { YamlEditor } from '@/components/editor/yaml-editor';
import { StructuredYamlEditor } from '@/components/editor/structured-yaml-editor';
import { DiffViewer } from '@/components/editor/diff-viewer';
import { ArrowLeft, Save, GitBranch, AlertCircle, Loader2, CheckCircle, FileCode, GitCompare, Boxes } from 'lucide-react';
import Link from 'next/link';
import { parseYAML } from '@/lib/yaml/parser';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface FileData {
  id: string;
  path: string;
  type: string;
  language: string;
  content: string;
  sha: string;
  validationStatus: string;
  validationErrors: any;
  repository: {
    id: string;
    name: string;
    owner: string;
    defaultBranch: string;
  };
}

interface FileEditorProps {
  fileId: string;
}

export function FileEditor({ fileId }: FileEditorProps) {
  const router = useRouter();
  const [file, setFile] = useState<FileData | null>(null);
  const [content, setContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
  const [lastSavedContent, setLastSavedContent] = useState('');

  const [commitMessage, setCommitMessage] = useState('');
  const [branch, setBranch] = useState('');
  const [createPr, setCreatePr] = useState(false);
  const [activeTab, setActiveTab] = useState('structured');
  const [yamlMetadata, setYamlMetadata] = useState<any>(null);
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  useEffect(() => {
    fetchFile();
  }, [fileId]);

  useEffect(() => {
    // Listen for Ctrl+S / Cmd+S save events from editor
    const handleSave = (e: Event) => {
      e.preventDefault();
      if (hasChanges && !saving) {
        handleCommit();
      }
    };

    window.addEventListener('editor-save', handleSave);
    return () => window.removeEventListener('editor-save', handleSave);
  }, [hasChanges, saving, commitMessage]);

  const fetchFile = async () => {
    try {
      const response = await fetch(`/api/files/${fileId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch file');
      }
      const data = await response.json();
      setFile(data);
      setContent(data.content);
      setOriginalContent(data.content);
      setLastSavedContent(data.content);
      setBranch(data.repository.defaultBranch);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load file');
    } finally {
      setLoading(false);
    }
  };

  const handleContentChange = (newContent: string, skipHasChangesUpdate = false) => {
    setContent(newContent);
    
    // Check if content differs from the saved version
    const contentChanged = newContent.trim() !== lastSavedContent.trim();
    
    // Only update hasChanges if not skipped (structured editor will handle it via callback)
    if (!skipHasChangesUpdate) {
      setHasChanges(contentChanged);
    }
    
    // Parse YAML for metadata
    try {
      const parsed = parseYAML(newContent);
      if (parsed.content) {
        setYamlMetadata({
          kind: parsed.content.kind,
          apiVersion: parsed.content.apiVersion,
          name: parsed.content.metadata?.name,
          namespace: parsed.content.metadata?.namespace,
        });
      }
    } catch (err) {
      // Ignore parse errors during typing
    }
  };

  const handleSaveClick = () => {
    if (!hasChanges) return;
    setShowSaveDialog(true);
    // Switch to diff tab to show changes
    setActiveTab('diff');
  };

  const handleCommit = async () => {
    if (!file || !commitMessage.trim()) {
      setError('Commit message is required');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/files/${fileId}/commit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          message: commitMessage,
          branch,
          createPr,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to commit changes');
      }

      // Show success toast with commit details
      const commitTime = new Date().toLocaleString();
      toast.success('Commit Successful!', {
        description: (
          <div className="space-y-1 text-sm">
            <p><strong>File:</strong> {file.path}</p>
            <p><strong>Commit:</strong> {data.commitSha?.substring(0, 7)}</p>
            <p><strong>Time:</strong> {commitTime}</p>
            {data.prUrl && <p><strong>PR:</strong> Created</p>}
          </div>
        ),
        duration: 5000,
      });

      setHasChanges(false);
      setCommitMessage('');
      setShowSaveDialog(false);

      // Navigate back to inventory after a moment
      setTimeout(() => {
        router.push('/dashboard/inventory');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (!file) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <p className="text-lg font-medium">File not found</p>
            <Button className="mt-4" onClick={() => router.push('/dashboard/inventory')}>
              Back to Inventory
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in relative max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/inventory">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{file.path}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {file.repository.owner}/{file.repository.name}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge 
            variant="outline"
            className={cn(
              "font-mono text-xs border-2 flex items-center gap-1.5 px-3 py-1",
              file.validationStatus === 'valid' 
                ? 'border-green-500/40 bg-green-500/10 text-green-400 shadow-sm shadow-green-500/20' 
                : 'border-red-500/40 bg-red-500/10 text-red-400 shadow-sm shadow-red-500/20'
            )}
          >
            <span className={cn(
              "w-2 h-2 rounded-full animate-pulse",
              file.validationStatus === 'valid' ? 'bg-green-500' : 'bg-red-500'
            )} />
            {file.validationStatus === 'valid' ? 'VALIDATED' : 'INVALID'}
          </Badge>
        </div>
      </div>

      {/* Validation Errors */}
      {file.validationErrors && Object.keys(file.validationErrors).length > 0 && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Validation Errors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-sm bg-destructive/10 p-4 rounded overflow-auto">
              {JSON.stringify(file.validationErrors, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* File Metadata */}
      {yamlMetadata && (yamlMetadata.kind || yamlMetadata.apiVersion) && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-base">Resource Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {yamlMetadata.kind && (
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Kind</div>
                  <Badge variant="outline">{yamlMetadata.kind}</Badge>
                </div>
              )}
              {yamlMetadata.apiVersion && (
                <div>
                  <div className="text-xs text-muted-foreground mb-1">API Version</div>
                  <Badge variant="outline">{yamlMetadata.apiVersion}</Badge>
                </div>
              )}
              {yamlMetadata.name && (
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Name</div>
                  <Badge variant="outline">{yamlMetadata.name}</Badge>
                </div>
              )}
              {yamlMetadata.namespace && (
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Namespace</div>
                  <Badge variant="outline">{yamlMetadata.namespace}</Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Editor */}
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCode className="h-5 w-5 text-primary" />
            Edit File
          </CardTitle>
          <CardDescription>
            Make changes to the file and commit them to GitHub
            {hasChanges && (
              <span className="text-orange-600 dark:text-orange-400 ml-2">
                • Unsaved changes
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3 max-w-2xl">
              <TabsTrigger value="structured" className="flex items-center gap-2">
                <Boxes className="h-4 w-4" />
                Smart Editor
              </TabsTrigger>
              <TabsTrigger value="raw" className="flex items-center gap-2">
                <FileCode className="h-4 w-4" />
                Raw YAML
              </TabsTrigger>
              <TabsTrigger 
                value="diff" 
                className="flex items-center gap-2"
                disabled={!hasChanges}
              >
                <GitCompare className="h-4 w-4" />
                Compare Changes
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="structured" className="mt-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 rounded-lg bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-primary/20">
                  <Boxes className="h-4 w-4 text-primary" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">Smart Editor Mode</div>
                    <div className="text-xs text-muted-foreground">
                      Edit values with structured form fields. Switch to Raw YAML for advanced editing.
                    </div>
                  </div>
                </div>
                <StructuredYamlEditor
                  value={content}
                  onChange={(newContent) => handleContentChange(newContent, true)}
                  onHasChanges={(changed) => setHasChanges(changed)}
                  height="500px"
                />
              </div>
            </TabsContent>
            
            <TabsContent value="raw" className="mt-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <FileCode className="h-4 w-4 text-amber-400" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">Raw YAML Editor</div>
                    <div className="text-xs text-muted-foreground">
                      Advanced mode - edit the raw YAML directly with syntax highlighting.
                    </div>
                  </div>
                </div>
                <YamlEditor
                  value={content}
                  onChange={handleContentChange}
                  language={file.language}
                  height="500px"
                />
              </div>
            </TabsContent>
            
            <TabsContent value="diff" className="mt-4">
              {hasChanges && file && (
                <DiffViewer
                  oldContent={file.content}
                  newContent={content}
                  oldLabel={`Original (${file.repository.defaultBranch})`}
                  newLabel="Your Changes"
                />
              )}
            </TabsContent>
          </Tabs>

          {/* Save Review Dialog */}
          {showSaveDialog && (
            <Card className="border-amber-500/50 bg-gradient-to-br from-amber-500/10 to-orange-500/10 shadow-2xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl flex items-center gap-2">
                  <GitCompare className="h-5 w-5 text-amber-500" />
                  Review Changes Before Saving
                </CardTitle>
                <CardDescription>
                  Review the changes below and provide a commit message to save to GitHub
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <div className="text-sm text-destructive bg-destructive/10 p-3 rounded flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    {error}
                  </div>
                )}

                {success && (
                  <div className="text-sm text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950 p-3 rounded flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    {success}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="message">Commit Message *</Label>
                    <Input
                      id="message"
                      placeholder="Update helm chart values"
                      value={commitMessage}
                      onChange={(e) => setCommitMessage(e.target.value)}
                      disabled={saving}
                      className="border-amber-500/30 focus:border-amber-500"
                      autoFocus
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="branch">Branch</Label>
                    <Input
                      id="branch"
                      placeholder={file.repository.defaultBranch}
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      disabled={saving}
                      className="border-amber-500/30 focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="createPr"
                    checked={createPr}
                    onChange={(e) => setCreatePr(e.target.checked)}
                    disabled={saving || branch === file.repository.defaultBranch}
                    className="rounded border-amber-500/30"
                  />
                  <Label htmlFor="createPr" className="text-sm cursor-pointer">
                    Create Pull Request (only for non-default branches)
                  </Label>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={handleCommit} 
                    disabled={saving || !commitMessage.trim()}
                    className="gradient-blue shadow-glow flex-1"
                    size="lg"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving to GitHub...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Confirm & Save to GitHub
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowSaveDialog(false);
                      setActiveTab('structured');
                    }}
                    disabled={saving}
                    size="lg"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setContent(file.content);
                      setHasChanges(false);
                      setShowSaveDialog(false);
                      setActiveTab('structured');
                    }}
                    disabled={saving}
                    size="lg"
                  >
                    Discard All Changes
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground flex items-center gap-2 pt-2 border-t">
                  <GitBranch className="h-3 w-3" />
                  The "Compare Changes" tab above shows exactly what will be modified
                </p>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* Fixed Bottom Save Section - Always Visible */}
      {!showSaveDialog && (
        <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-primary/20 bg-slate-950/95 backdrop-blur-xl shadow-2xl">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {hasChanges && (
                <>
                  <Badge variant="outline" className="border-amber-500/50 bg-amber-500/10 text-amber-400 flex items-center gap-2 animate-fade-in">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    Unsaved Changes
                  </Badge>
                  <span className="text-sm text-muted-foreground animate-fade-in">
                    You have unsaved modifications
                  </span>
                </>
              )}
              {!hasChanges && (
                <span className="text-sm text-muted-foreground">
                  All changes saved
                </span>
              )}
            </div>
            <Button
              size="lg"
              onClick={handleSaveClick}
              className={cn(
                "transition-all duration-300",
                hasChanges 
                  ? "gradient-blue shadow-glow scale-105" 
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
              disabled={!hasChanges}
            >
              <Save className="mr-2 h-5 w-5" />
              {hasChanges ? 'Review & Save Changes' : 'No Changes'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

