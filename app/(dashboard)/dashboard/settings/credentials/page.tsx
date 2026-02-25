'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Key, Plus, Shield, Loader2, CheckCircle, XCircle, Trash2, Eye, EyeOff, Clock } from 'lucide-react';

interface Credential {
  id: string;
  label: string;
  type: string;
  lastUsedAt: Date | null;
  createdAt: Date;
  expiresAt: Date | null;
  _count?: {
    repositories: number;
  };
}

export default function CredentialsSettingsPage() {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showToken, setShowToken] = useState(false);
  
  const [formData, setFormData] = useState({
    label: '',
    token: '',
  });

  useEffect(() => {
    fetchCredentials();
  }, []);

  const fetchCredentials = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/credentials');
      if (response.ok) {
        const data = await response.json();
        setCredentials(data.credentials || []);
      }
    } catch (err) {
      console.error('Failed to fetch credentials:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: formData.label,
          type: 'GITHUB_PAT',
          token: formData.token,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create credential');
      }

      setSuccess('Credential created successfully!');
      setFormData({ label: '', token: '' });
      setShowForm(false);
      fetchCredentials();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this credential? This cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch('/api/admin/credentials', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      if (response.ok) {
        setSuccess('Credential deleted successfully');
        fetchCredentials();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to delete credential');
      }
    } catch (err) {
      setError('Failed to delete credential');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-400 via-blue-500 to-purple-500 bg-clip-text text-transparent">
          Credentials Management
        </h1>
        <p className="text-muted-foreground">
          Manage your GitHub Personal Access Tokens for repository access
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 p-4 rounded-lg border border-red-500/20">
          <XCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 text-sm text-emerald-400 bg-emerald-500/10 p-4 rounded-lg border border-emerald-500/20">
          <CheckCircle className="h-4 w-4" />
          {success}
        </div>
      )}

      <Card className="card-hover border-blue-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5 text-primary" />
                GitHub Credentials
              </CardTitle>
              <CardDescription className="mt-2">
                Manage GitHub Personal Access Tokens for private repositories
              </CardDescription>
            </div>
            {!showForm && (
              <Button onClick={() => setShowForm(true)} className="gradient-blue shadow-glow">
                <Plus className="mr-2 h-4 w-4" />
                Add Token
              </Button>
            )}
          </div>
        </CardHeader>
        
        {showForm && (
          <CardContent className="border-t pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="label">Token Label</Label>
                <Input
                  id="label"
                  placeholder="e.g., My GitHub Token"
                  value={formData.label}
                  onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                  required
                  disabled={submitting}
                  className="border-primary/30 focus:border-primary"
                />
                <p className="text-xs text-muted-foreground">
                  A descriptive name to help you identify this token
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="token">GitHub Personal Access Token</Label>
                <div className="relative">
                  <Input
                    id="token"
                    type={showToken ? 'text' : 'password'}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    value={formData.token}
                    onChange={(e) => setFormData({ ...formData, token: e.target.value })}
                    required
                    disabled={submitting}
                    className="border-primary/30 focus:border-primary pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken(!showToken)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Token must have <code className="px-1 py-0.5 bg-muted rounded">repo</code> scope
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={submitting} className="gradient-blue shadow-glow">
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {submitting ? 'Creating...' : 'Create Credential'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    setFormData({ label: '', token: '' });
                    setError('');
                  }}
                  disabled={submitting}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        )}

        <CardContent className={showForm ? 'border-t pt-6' : ''}>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : credentials.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-primary/30 rounded-xl bg-gradient-to-br from-blue-500/5 to-purple-500/5">
              <div className="rounded-full bg-muted/50 p-6 w-fit mx-auto mb-4">
                <Key className="h-12 w-12 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No credentials yet</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                Add a GitHub Personal Access Token to connect private repositories. Tokens are encrypted and stored securely.
              </p>
              {!showForm && (
                <Button onClick={() => setShowForm(true)} className="gradient-blue shadow-glow">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Token
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {credentials.map((credential) => (
                <div
                  key={credential.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-primary/20 bg-gradient-to-r from-blue-500/5 to-purple-500/5 hover:border-primary/40 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Key className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium">{credential.label}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-3">
                        <span>
                          {credential._count?.repositories || 0} {credential._count?.repositories === 1 ? 'repository' : 'repositories'}
                        </span>
                        {credential.lastUsedAt && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Last used {new Date(credential.lastUsedAt).toLocaleDateString()}
                          </span>
                        )}
                        {!credential.lastUsedAt && (
                          <span className="text-amber-400">Never used</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(credential.id)}
                    className="border-red-500/30 hover:border-red-500 text-red-400"
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Delete
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="card-hover border-purple-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5 text-purple-400" />
            How to Create a GitHub Token
          </CardTitle>
          <CardDescription>
            Step-by-step guide for creating a Personal Access Token
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4 text-sm">
            <li className="flex gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">1</div>
              <div>
                Go to <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">GitHub Settings → Developer settings → Personal access tokens</a>
              </div>
            </li>
            <li className="flex gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">2</div>
              <div>Click <strong>"Generate new token"</strong> → <strong>"Generate new token (classic)"</strong></div>
            </li>
            <li className="flex gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">3</div>
              <div>Give it a descriptive name (e.g., <em>"Helmanager - Repository Access"</em>)</div>
            </li>
            <li className="flex gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">4</div>
              <div>
                <strong>Select scopes:</strong>
                <ul className="ml-4 mt-2 space-y-2">
                  <li className="flex items-center gap-2">
                    <span className="text-green-400">✓</span>
                    <code className="text-xs bg-muted px-2 py-1 rounded">repo</code>
                    <span className="text-muted-foreground">- Full control of private repositories</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-400">✓</span>
                    <code className="text-xs bg-muted px-2 py-1 rounded">read:org</code>
                    <span className="text-muted-foreground">- Read org membership (optional)</span>
                  </li>
                </ul>
              </div>
            </li>
            <li className="flex gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">5</div>
              <div>Click <strong>"Generate token"</strong> and <strong className="text-amber-400">copy it immediately</strong> (you won't see it again!)</div>
            </li>
            <li className="flex gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">6</div>
              <div>Paste the token in Helmanager and save securely</div>
            </li>
          </ol>
        </CardContent>
      </Card>

      <Card className="card-hover border-emerald-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-emerald-400">
            <Shield className="h-5 w-5" />
            Security Best Practices
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
            <span className="text-emerald-400">🔒</span>
            <div>
              <strong>Encryption:</strong> Tokens are encrypted at rest using AES-256-GCM encryption
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-500/5 border border-blue-500/20">
            <span className="text-blue-400">🔄</span>
            <div>
              <strong>Rotation:</strong> Rotate tokens regularly (every 90 days recommended)
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-purple-500/5 border border-purple-500/20">
            <span className="text-purple-400">👁️</span>
            <div>
              <strong>Monitoring:</strong> Monitor token usage in audit logs
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
            <span className="text-amber-400">⚠️</span>
            <div>
              <strong>Never share:</strong> Never share tokens or commit them to version control
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
