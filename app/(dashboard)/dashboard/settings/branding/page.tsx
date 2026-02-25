'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Upload, Image as ImageIcon, Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export default function BrandingSettingsPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError('Logo file must be less than 2MB');
        return;
      }
      setLogoFile(file);
      setError('');
    }
  };

  const handleFaviconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500 * 1024) {
        setError('Favicon file must be less than 500KB');
        return;
      }
      setFaviconFile(file);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // For now, just show success (file upload implementation needed)
      // TODO: Implement file upload for logo and favicon
      // const response = await fetch('/api/admin/branding', {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     logoUrl: logoFile ? await uploadFile(logoFile) : undefined,
      //     faviconUrl: faviconFile ? await uploadFile(faviconFile) : undefined,
      //   }),
      // });

      setSuccess('Branding settings saved successfully! (Full implementation coming soon)');
      
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update branding settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Branding
        </h2>
        <p className="text-muted-foreground mt-2">
          Customize your organization's visual identity with logo and favicon
        </p>
        <p className="text-xs text-amber-400 mt-1 flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />
          To change the organization name, go to General Settings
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

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="card-hover border-blue-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-primary" />
              Logo & Visual Assets
            </CardTitle>
            <CardDescription>
              Upload your organization's logo and favicon
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <Label htmlFor="logo-upload">Organization Logo</Label>
              <div className="flex gap-6 items-start">
                <div className="w-32 h-32 border-2 border-dashed border-primary/30 rounded-xl flex items-center justify-center bg-gradient-to-br from-blue-500/5 to-purple-500/5">
                  {logoFile ? (
                    <img 
                      src={URL.createObjectURL(logoFile)} 
                      alt="Logo preview" 
                      className="w-full h-full object-contain rounded-xl"
                    />
                  ) : (
                    <ImageIcon className="h-12 w-12 text-primary/50" />
                  )}
                </div>
                <div className="flex-1 space-y-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Organization Logo</p>
                    <p className="text-xs text-muted-foreground">
                      Upload your organization logo to display next to the "Helmanager" text
                    </p>
                    <div className="flex items-center gap-2 text-xs">
                      <Badge variant="outline" className="font-mono">512×512px</Badge>
                      <span className="text-muted-foreground">or</span>
                      <Badge variant="outline" className="font-mono">256×256px</Badge>
                      <span className="text-muted-foreground">(recommended)</span>
                    </div>
                  </div>
                  <div>
                    <input
                      type="file"
                      id="logo-upload"
                      accept="image/png,image/jpeg,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <Button 
                      type="button"
                      variant="outline" 
                      className="border-primary/30 hover:border-primary"
                      onClick={() => document.getElementById('logo-upload')?.click()}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      {logoFile ? 'Change Logo' : 'Upload Logo'}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Accepts: PNG, JPG, SVG (max 2MB)
                  </p>
                  {logoFile && (
                    <div className="flex items-center gap-2 text-xs text-emerald-400">
                      <CheckCircle className="h-3 w-3" />
                      <span>{logoFile.name} selected</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <Label htmlFor="favicon-upload">Favicon</Label>
              <div className="flex gap-6 items-start">
                <div className="w-16 h-16 border-2 border-dashed border-primary/30 rounded-lg flex items-center justify-center bg-gradient-to-br from-blue-500/5 to-purple-500/5">
                  {faviconFile ? (
                    <img 
                      src={URL.createObjectURL(faviconFile)} 
                      alt="Favicon preview" 
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-primary/50" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Favicon</p>
                    <p className="text-xs text-muted-foreground">
                      Browser tab icon displayed in the browser tab and bookmarks
                    </p>
                    <div className="flex items-center gap-2 text-xs">
                      <Badge variant="outline" className="font-mono">32×32px</Badge>
                      <span className="text-muted-foreground">or</span>
                      <Badge variant="outline" className="font-mono">16×16px</Badge>
                      <span className="text-muted-foreground">(recommended)</span>
                    </div>
                  </div>
                  <div>
                    <input
                      type="file"
                      id="favicon-upload"
                      accept="image/png,image/x-icon,image/vnd.microsoft.icon"
                      onChange={handleFaviconUpload}
                      className="hidden"
                    />
                    <Button 
                      type="button"
                      variant="outline" 
                      size="sm" 
                      className="border-primary/30 hover:border-primary"
                      onClick={() => document.getElementById('favicon-upload')?.click()}
                    >
                      <Upload className="mr-2 h-3 w-3" />
                      {faviconFile ? 'Change Favicon' : 'Upload Favicon'}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Accepts: PNG, ICO (max 500KB)
                  </p>
                  {faviconFile && (
                    <div className="flex items-center gap-2 text-xs text-emerald-400">
                      <CheckCircle className="h-3 w-3" />
                      <span>{faviconFile.name} selected</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button 
            type="submit" 
            disabled={loading}
            className="gradient-blue shadow-glow"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? 'Saving...' : 'Save Branding'}
          </Button>
          <Button 
            type="button"
            variant="outline"
            onClick={() => {
              setLogoFile(null);
              setFaviconFile(null);
            }}
          >
            Reset
          </Button>
        </div>

        <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
          <p className="text-sm text-muted-foreground">
            <strong>Note:</strong> Branding changes will be reflected across all pages after saving. The backend API endpoint needs to be implemented to persist these changes.
          </p>
        </div>
      </form>
    </div>
  );
}

