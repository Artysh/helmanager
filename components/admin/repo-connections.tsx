'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Loader2, GitBranch, FileCode, CheckCircle, XCircle, Clock, Trash2, RefreshCw, Info, AlertCircle } from 'lucide-react';

interface Repository {
  id: string;
  fullName: string;
  owner: string;
  name: string;
  isPrivate: boolean;
  lastIndexedAt: Date | null;
  indexStatus: string | null;
  _count?: {
    fileIndexes: number;
  };
}

interface Credential {
  id: string;
  label: string;
  type: string;
}

export function RepoConnections() {
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetchingRepos, setFetchingRepos] = useState(true);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [formData, setFormData] = useState({
    owner: '',
    name: '',
    token: '',
    credentialId: '',
    useExisting: false,
  });
  const [testingToken, setTestingToken] = useState(false);
  const [tokenTestResult, setTokenTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testingCredential, setTestingCredential] = useState(false);
  const [credentialTestResult, setCredentialTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Fetch repositories and credentials on mount
  useEffect(() => {
    fetchRepositories();
    fetchCredentials();
  }, []);

  const fetchCredentials = async () => {
    try {
      const response = await fetch('/api/admin/credentials');
      if (response.ok) {
        const data = await response.json();
        setCredentials(data.credentials || []);
      }
    } catch (err) {
      console.error('Failed to fetch credentials:', err);
    }
  };

  const fetchRepositories = async () => {
    try {
      setFetchingRepos(true);
      const response = await fetch('/api/repos');
      if (response.ok) {
        const data = await response.json();
        setRepositories(data.repositories || []);
      }
    } catch (err) {
      console.error('Failed to fetch repositories:', err);
    } finally {
      setFetchingRepos(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Remove .git suffix if present
      const repoName = formData.name.replace(/\.git$/, '');
      
      const payload: any = {
        owner: formData.owner.trim(),
        name: repoName.trim(),
      };

      if (formData.useExisting && formData.credentialId) {
        payload.credentialId = formData.credentialId;
      } else if (formData.token) {
        payload.token = formData.token;
      }

      const response = await fetch('/api/admin/repos/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to connect repository');
      }

      setSuccess(`Repository ${data.repository.fullName} connected successfully!`);
      setFormData({ owner: '', name: '', token: '', credentialId: '', useExisting: false });
      setShowForm(false);
      
      // Refresh the repository list
      setTimeout(() => fetchRepositories(), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleRescan = async (repoId: string) => {
    try {
      const response = await fetch(`/api/repos/${repoId}/sync`, {
        method: 'POST',
      });
      if (response.ok) {
        setSuccess('Repository rescan initiated');
        setTimeout(() => fetchRepositories(), 1000);
      }
    } catch (err) {
      setError('Failed to initiate rescan');
    }
  };

  const handleTestToken = async () => {
    if (!formData.token) {
      setTokenTestResult({
        success: false,
        message: 'Please enter a token to test',
      });
      return;
    }

    setTestingToken(true);
    setTokenTestResult(null);
    setError('');

    try {
      // Test the token by trying to get the authenticated user
      const response = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `token ${formData.token}`,
          Accept: 'application/vnd.github.v3+json',
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setTokenTestResult({
          success: true,
          message: `✓ Token is valid! Authenticated as @${userData.login}\nName: ${userData.name || 'Not set'}\nEmail: ${userData.email || 'Not public'}`,
        });
      } else {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        setTokenTestResult({
          success: false,
          message: `Token validation failed (${response.status}): ${errorData.message}`,
        });
      }
    } catch (err) {
      setTokenTestResult({
        success: false,
        message: 'Failed to test token: Network error',
      });
    } finally {
      setTestingToken(false);
    }
  };

  const handleTestCredential = async () => {
    if (!formData.credentialId) {
      setCredentialTestResult({
        success: false,
        message: 'Please select a credential to test',
      });
      return;
    }

    setTestingCredential(true);
    setCredentialTestResult(null);
    setError('');

    try {
      // Test the credential by trying to connect with it
      const response = await fetch('/api/admin/credentials/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credentialId: formData.credentialId }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setCredentialTestResult({
          success: true,
          message: `✓ Credential is valid! Authenticated as @${data.username}\nName: ${data.name || 'Not set'}\nEmail: ${data.email || 'Not public'}`,
        });
      } else {
        setCredentialTestResult({
          success: false,
          message: data.error || 'Credential validation failed',
        });
      }
    } catch (err) {
      setCredentialTestResult({
        success: false,
        message: 'Failed to test credential: Network error',
      });
    } finally {
      setTestingCredential(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Card className="card-hover border-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <GitBranch className="h-6 w-6 text-primary" />
                Connected Repositories
              </CardTitle>
              <CardDescription className="mt-2">
                Connect GitHub repositories to manage your Helm charts and Kubernetes manifests
              </CardDescription>
            </div>
            {!showForm && (
              <Button onClick={() => setShowForm(true)} className="gradient-blue shadow-glow">
                <Plus className="mr-2 h-4 w-4" />
                Connect Repository
              </Button>
            )}
          </div>
        </CardHeader>
        
        {showForm && (
          <CardContent className="border-t pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Instructions Card */}
              <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <div className="flex gap-3">
                  <Info className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                  <div className="space-y-3 text-sm">
                    <div className="font-medium text-blue-400">How to fill in repository details:</div>
                    <ul className="space-y-2 text-muted-foreground">
                      <li>
                        <strong>Example:</strong> For <code className="px-1 bg-muted rounded">github.com/microsoft/vscode</code>
                        <div className="ml-4 mt-1">
                          → Owner: <code className="px-1 bg-muted rounded">microsoft</code><br />
                          → Name: <code className="px-1 bg-muted rounded">vscode</code> (NO .git suffix)
                        </div>
                      </li>
                      <li>
                        <strong>Organization repos:</strong> Use the organization name as the owner<br />
                        <span className="text-xs text-amber-400 ml-4">⚠️ For private org repos, your token must have access to that organization</span>
                      </li>
                      <li>
                        <strong>Private repos:</strong> Must provide authentication via credential or token
                      </li>
                      <li>
                        <strong>Token access:</strong> If using an organization repo, ensure:
                        <div className="ml-4 mt-1 text-xs">
                          • You're a member of the organization<br />
                          • Your token has <code className="px-1 bg-muted rounded">repo</code> scope<br />
                          • The token has been authorized for that organization (Settings → Applications → Authorized OAuth Apps)
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="owner">Repository Owner *</Label>
                  <Input
                    id="owner"
                    placeholder="octocat"
                    value={formData.owner}
                    onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                    required
                    disabled={loading}
                    className="border-primary/30 focus:border-primary"
                  />
                  <p className="text-xs text-muted-foreground">
                    Username or organization name
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Repository Name *</Label>
                  <Input
                    id="name"
                    placeholder="my-helm-charts"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    disabled={loading}
                    className="border-primary/30 focus:border-primary"
                  />
                  <p className="text-xs text-muted-foreground">
                    Repository name (without .git)
                  </p>
                </div>
              </div>

              {/* Credential Selection */}
              <div className="space-y-4 p-4 rounded-lg border border-border bg-muted/20">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="use-existing"
                    checked={formData.useExisting}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      useExisting: e.target.checked,
                      token: e.target.checked ? '' : formData.token 
                    })}
                    disabled={loading}
                    className="rounded border-primary/30"
                  />
                  <Label htmlFor="use-existing" className="cursor-pointer">
                    Use existing credential
                  </Label>
                </div>

                {formData.useExisting ? (
                  <div className="space-y-3">
                    <Label htmlFor="credential">Select Credential *</Label>
                    <div className="flex gap-2">
                      <select
                        id="credential"
                        value={formData.credentialId}
                        onChange={(e) => {
                          setFormData({ ...formData, credentialId: e.target.value });
                          setCredentialTestResult(null);
                        }}
                        required={formData.useExisting}
                        disabled={loading}
                        className="flex-1 h-10 px-3 rounded-md border border-primary/30 bg-background focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">Select a credential...</option>
                        {credentials.map((cred) => (
                          <option key={cred.id} value={cred.id}>
                            {cred.label}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleTestCredential}
                        disabled={!formData.credentialId || testingCredential || loading}
                        className="border-primary/30 hover:border-primary"
                      >
                        {testingCredential ? (
                          <>
                            <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                            Testing...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="mr-2 h-3 w-3" />
                            Test
                          </>
                        )}
                      </Button>
                    </div>
                    {credentialTestResult && (
                      <div className={`p-3 rounded-lg border text-xs ${
                        credentialTestResult.success 
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                          : 'bg-red-500/10 border-red-500/20 text-red-400'
                      }`}>
                        <div className="whitespace-pre-line">{credentialTestResult.message}</div>
                      </div>
                    )}
                    {credentials.length === 0 && (
                      <div className="flex items-center gap-2 text-xs text-amber-400">
                        <AlertCircle className="h-3 w-3" />
                        No credentials found. Create one in Settings → Credentials
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Label htmlFor="token">GitHub Personal Access Token</Label>
                    <div className="flex gap-2">
                      <Input
                        id="token"
                        type="password"
                        placeholder="ghp_xxxxxxxxxxxx"
                        value={formData.token}
                        onChange={(e) => {
                          setFormData({ ...formData, token: e.target.value });
                          setTokenTestResult(null);
                        }}
                        disabled={loading}
                        className="border-primary/30 focus:border-primary flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleTestToken}
                        disabled={!formData.token || testingToken || loading}
                        className="border-primary/30 hover:border-primary"
                      >
                        {testingToken ? (
                          <>
                            <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                            Testing...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="mr-2 h-3 w-3" />
                            Test Token
                          </>
                        )}
                      </Button>
                    </div>
                    {tokenTestResult && (
                      <div className={`p-3 rounded-lg border text-xs ${
                        tokenTestResult.success 
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                          : 'bg-red-500/10 border-red-500/20 text-red-400'
                      }`}>
                        <div className="whitespace-pre-line">{tokenTestResult.message}</div>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground flex items-center gap-2">
                      <Info className="h-3 w-3" />
                      Optional for public repos. Required for private repos. Token needs <code className="px-1 py-0.5 bg-muted rounded">repo</code> scope.
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div className="flex items-start gap-3 text-sm text-red-400 bg-red-500/10 p-5 rounded-lg border border-red-500/20">
                  <XCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <div className="flex-1 space-y-2">
                    <div className="font-semibold text-base">Connection Failed</div>
                    <div className="whitespace-pre-line text-red-300 leading-relaxed">{error}</div>
                  </div>
                </div>
              )}

              {success && (
                <div className="flex items-center gap-2 text-sm text-emerald-400 bg-emerald-500/10 p-4 rounded-lg border border-emerald-500/20">
                  <CheckCircle className="h-4 w-4" />
                  {success}
                </div>
              )}

              <div className="flex gap-3">
                <Button type="submit" disabled={loading} className="gradient-blue shadow-glow">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {loading ? 'Connecting...' : 'Connect Repository'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    setError('');
                    setSuccess('');
                    setFormData({ owner: '', name: '', token: '', credentialId: '', useExisting: false });
                  }}
                  disabled={loading}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        )}
      </Card>

      {fetchingRepos ? (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          </CardContent>
        </Card>
      ) : repositories.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="rounded-full bg-muted/50 p-6 mb-4">
                <GitBranch className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No repositories connected yet</h3>
              <p className="text-sm text-muted-foreground mb-4 max-w-md">
                Connect your first repository to get started. Once connected, we'll automatically scan for Helm charts and YAML manifests.
              </p>
              <Button onClick={() => setShowForm(true)} className="gradient-blue shadow-glow">
                <Plus className="mr-2 h-4 w-4" />
                Connect Your First Repository
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {repositories.map((repo) => (
            <Card key={repo.id} className="card-hover border-blue-500/20">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                      <GitBranch className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{repo.fullName}</CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        {repo.isPrivate ? (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400">Private</span>
                        ) : (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/20 text-green-400">Public</span>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <FileCode className="h-4 w-4" />
                    <span>{repo._count?.fileIndexes || 0} files indexed</span>
                  </div>
                  <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
                    repo.indexStatus === 'completed' ? 'bg-green-500/20 text-green-400' :
                    repo.indexStatus === 'indexing' ? 'bg-blue-500/20 text-blue-400' :
                    repo.indexStatus === 'failed' ? 'bg-red-500/20 text-red-400' :
                    'bg-gray-500/20 text-gray-400'
                  }`}>
                    {repo.indexStatus === 'completed' ? <CheckCircle className="h-3 w-3" /> :
                     repo.indexStatus === 'indexing' ? <Clock className="h-3 w-3 animate-spin" /> :
                     repo.indexStatus === 'failed' ? <XCircle className="h-3 w-3" /> :
                     <Clock className="h-3 w-3" />}
                    <span className="capitalize">{repo.indexStatus || 'pending'}</span>
                  </div>
                </div>
                {repo.lastIndexedAt && (
                  <div className="text-xs text-muted-foreground">
                    Last indexed: {new Date(repo.lastIndexedAt).toLocaleString()}
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleRescan(repo.id)}
                    className="flex-1 border-primary/30 hover:border-primary"
                  >
                    <RefreshCw className="mr-2 h-3 w-3" />
                    Rescan
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="border-red-500/30 hover:border-red-500 text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
