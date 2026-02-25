'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { FileCode, AlertCircle, CheckCircle, AlertTriangle, Search, Filter, FolderGit, GitBranch, RefreshCw, LayoutGrid, List, Loader2, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatRelativeTime } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface InventoryFile {
  id: string;
  path: string;
  branch: string;
  tags: string[];
  kind: string | null;
  validationStatus: string | null;
  updatedAt: Date;
  repository: {
    id: string;
    owner: string;
    name: string;
  };
}

interface InventoryTableProps {
  files: InventoryFile[];
  availableTags: string[];
  availableKinds: string[];
}

type ViewMode = 'grid' | 'list';

export function InventoryTable({ files, availableTags, availableKinds }: InventoryTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedKind, setSelectedKind] = useState<string | null>(null);
  const [syncingFiles, setSyncingFiles] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  // Load favorites from API
  useEffect(() => {
    const loadFavorites = async () => {
      try {
        const response = await fetch('/api/user/preferences');
        if (!response.ok) {
          throw new Error('Failed to load preferences');
        }
        const data = await response.json();
        if (data.favorites && Array.isArray(data.favorites)) {
          setFavorites(new Set(data.favorites.map((f: any) => f.id)));
        }
      } catch (e) {
        console.error('Failed to load favorites:', e);
      }
    };
    
    loadFavorites();
  }, []);

  const handleFileSync = async (e: React.MouseEvent, fileId: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    setSyncingFiles(prev => new Set(prev).add(fileId));
    
    try {
      const response = await fetch(`/api/files/${fileId}/sync`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to sync file');
      }

      // Reload page after a delay to show updated status
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error('Sync failed:', error);
      setSyncingFiles(prev => {
        const next = new Set(prev);
        next.delete(fileId);
        return next;
      });
    }
  };

  const toggleFavorite = async (e: React.MouseEvent, file: InventoryFile) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      // Get current favorites from API
      const response = await fetch('/api/user/preferences');
      if (!response.ok) {
        throw new Error('Failed to load preferences');
      }
      const data = await response.json();
      let favs: Array<{ id: string; name: string; path: string; type: 'file' | 'folder' | 'repository' }> = data.favorites || [];

      const fileItem = {
        id: file.id,
        name: file.path.split('/').pop() || file.path,
        path: `${file.repository.owner}/${file.repository.name}/${file.path}`,
        type: 'file' as const,
      };

      const exists = favs.find(f => f.id === file.id);
      const newFavorites = exists 
        ? favs.filter(f => f.id !== file.id)
        : [...favs, fileItem];
      
      // Save to API
      await fetch('/api/user/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorites: newFavorites }),
      });
      
      setFavorites(new Set(newFavorites.map(f => f.id)));
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  };

  const getValidationIcon = (status: string | null) => {
    switch (status) {
      case 'valid':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'invalid':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <FileCode className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getValidationBadge = (status: string | null, fileId: string) => {
    if (syncingFiles.has(fileId)) {
      return <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-400">Syncing</Badge>;
    }
    
    switch (status) {
      case 'valid':
        return <Badge variant="outline" className="border-green-500/30 bg-green-500/10 text-green-400">Valid</Badge>;
      case 'warning':
        return <Badge variant="outline" className="border-yellow-500/30 bg-yellow-500/10 text-yellow-400">Warning</Badge>;
      case 'invalid':
        return <Badge variant="outline" className="border-red-500/30 bg-red-500/10 text-red-400">Invalid</Badge>;
      default:
        return <Badge variant="outline" className="border-muted-foreground/30">Pending</Badge>;
    }
  };

  // Filter files
  const filteredFiles = files.filter((file) => {
    const matchesSearch = !searchQuery || 
      file.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
      file.repository.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTag = !selectedTag || file.tags.includes(selectedTag);
    const matchesKind = !selectedKind || file.kind === selectedKind;
    
    return matchesSearch && matchesTag && matchesKind;
  });

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card className="border-primary/20">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search files or repositories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 border-primary/30 focus:border-primary"
              />
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 border border-primary/20 rounded-lg p-1">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="h-8"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="h-8"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>

            {/* Tag Filter */}
            {availableTags.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
                {availableTags.slice(0, 5).map((tag) => (
                  <Badge
                    key={tag}
                    variant={selectedTag === tag ? 'default' : 'outline'}
                    className="cursor-pointer hover:bg-primary/10"
                    onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  >
                    {tag}
                  </Badge>
                ))}
                {selectedTag && (
                  <button
                    onClick={() => setSelectedTag(null)}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {filteredFiles.length === 0 ? (
        <Card className="border-primary/20">
          <CardContent className="py-12">
            <div className="text-center">
              <div className="rounded-full bg-muted/50 p-6 w-fit mx-auto mb-4">
                <FileCode className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No files found</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                {searchQuery || selectedTag || selectedKind
                  ? 'Try adjusting your filters or search query'
                  : 'Connect a repository to start managing Kubernetes manifests and Helm charts'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : viewMode === 'list' ? (
        <div className="space-y-2">
          {filteredFiles.map((file) => (
            <Card key={file.id} className="card-hover border-primary/20 hover:border-primary/40 transition-all group">
              <CardContent className="p-4">
                <Link href={`/dashboard/files/${file.id}`} className="flex items-center gap-4">
                    {/* Icon & Status */}
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-primary/20">
                        {syncingFiles.has(file.id) ? (
                          <Loader2 className="h-5 w-5 text-primary animate-spin" />
                        ) : (
                          <FileCode className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      {getValidationIcon(file.validationStatus)}
                    </div>

                    {/* File Path */}
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-sm font-medium truncate group-hover:text-primary transition-colors">
                        {file.path}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                        <span className="flex items-center gap-1">
                          <FolderGit className="h-3 w-3" />
                          {file.repository.owner}/{file.repository.name}
                        </span>
                        <span className="flex items-center gap-1">
                          <GitBranch className="h-3 w-3" />
                          {file.branch}
                        </span>
                        <span>Updated {formatRelativeTime(file.updatedAt)}</span>
                      </div>
                    </div>

                    {/* Metadata */}
                    <div className="flex items-center gap-2">
                      {file.kind && (
                        <Badge variant="outline" className="text-xs">
                          {file.kind}
                        </Badge>
                      )}
                      {getValidationBadge(file.validationStatus, file.id)}
                    </Link>
                    
                    {/* Action Buttons - Outside Link */}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "h-8 px-3",
                          favorites.has(file.id) 
                            ? "border-yellow-500/50 bg-yellow-500/10 hover:bg-yellow-500/20" 
                            : "border-primary/30 hover:border-yellow-500/50 hover:bg-yellow-500/10"
                        )}
                        onClick={(e) => toggleFavorite(e, file)}
                        title={favorites.has(file.id) ? "Remove from favorites" : "Add to favorites"}
                      >
                        <Star className={cn(
                          "h-3.5 w-3.5",
                          favorites.has(file.id) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                        )} />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 border-primary/30 hover:border-primary hover:bg-primary/10"
                        onClick={(e) => handleFileSync(e, file.id)}
                        disabled={syncingFiles.has(file.id)}
                        title="Sync this file"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${syncingFiles.has(file.id) ? 'animate-spin' : ''}`} />
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="h-8 px-3 gradient-blue"
                        asChild
                      >
                        <Link href={`/dashboard/files/${file.id}`}>View</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredFiles.map((file) => (
            <Card key={file.id} className="card-hover border-primary/20 hover:border-primary/40 transition-all h-full group">
              <CardContent className="p-5 space-y-4">
                  {/* File Header - Clickable */}
                  <Link href={`/dashboard/files/${file.id}`} className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-primary/20 group-hover:border-primary/40 transition-all">
                      {syncingFiles.has(file.id) ? (
                        <Loader2 className="h-5 w-5 text-primary animate-spin" />
                      ) : (
                        <FileCode className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-sm font-medium truncate group-hover:text-primary transition-colors">
                        {file.path.split('/').pop()}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground truncate">
                        {file.path.split('/').slice(0, -1).join('/')}
                      </div>
                    </div>
                  </Link>

                  {/* Repository Info */}
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/30 border border-muted">
                    <FolderGit className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <div className="text-xs text-muted-foreground truncate">
                      {file.repository.owner}/{file.repository.name}
                    </div>
                    <GitBranch className="h-3 w-3 text-muted-foreground ml-auto shrink-0" />
                    <div className="text-xs text-muted-foreground">{file.branch}</div>
                  </div>

                  {/* Metadata */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      {file.kind && (
                        <Badge variant="outline" className="text-xs">
                          {file.kind}
                        </Badge>
                      )}
                    </div>
                    {getValidationBadge(file.validationStatus, file.id)}
                  </div>

                  {/* Tags */}
                  {file.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {file.tags.slice(0, 3).map((tag) => (
                        <Badge 
                          key={tag} 
                          variant="secondary" 
                          className="text-xs bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-primary/20"
                        >
                          {tag}
                        </Badge>
                      ))}
                      {file.tags.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{file.tags.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Footer */}
                  <div className="pt-3 border-t border-primary/10 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Updated {formatRelativeTime(file.updatedAt)}</span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "h-7 px-2",
                          favorites.has(file.id) 
                            ? "border-yellow-500/50 bg-yellow-500/10 hover:bg-yellow-500/20" 
                            : "border-primary/30 hover:border-yellow-500/50 hover:bg-yellow-500/10"
                        )}
                        onClick={(e) => toggleFavorite(e, file)}
                        title={favorites.has(file.id) ? "Remove from favorites" : "Add to favorites"}
                      >
                        <Star className={cn(
                          "h-3 w-3",
                          favorites.has(file.id) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                        )} />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 border-primary/30 hover:border-primary hover:bg-primary/10"
                        onClick={(e) => handleFileSync(e, file.id)}
                        disabled={syncingFiles.has(file.id)}
                        title="Sync this file"
                      >
                        <RefreshCw className={`h-3 w-3 ${syncingFiles.has(file.id) ? 'animate-spin' : ''}`} />
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="h-7 px-3 text-xs gradient-blue"
                        asChild
                      >
                        <Link href={`/dashboard/files/${file.id}`}>View</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
          ))}
        </div>
      )}
    </div>
  );
}

