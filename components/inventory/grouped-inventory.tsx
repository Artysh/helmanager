'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { FileCode, AlertCircle, CheckCircle, AlertTriangle, Search, Filter, FolderGit, GitBranch, RefreshCw, LayoutGrid, List, Loader2, Folder, ChevronRight, ChevronDown, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

type ViewMode = 'grouped' | 'list';

interface PathNode {
  name: string;
  fullPath: string;
  isDirectory: boolean;
  children: Map<string, PathNode>;
  file?: InventoryFile;
  repository?: string;
}

export function GroupedInventory({ files, availableTags, availableKinds }: InventoryTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedKind, setSelectedKind] = useState<string | null>(null);
  const [syncingFiles, setSyncingFiles] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<ViewMode>('grouped');
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  const [selectedRepo, setSelectedRepo] = useState<string | null>(null);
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

      // Keep syncing indicator for a moment then remove it
      setTimeout(() => {
        setSyncingFiles(prev => {
          const next = new Set(prev);
          next.delete(fileId);
          return next;
        });
      }, 1500);
    } catch (error) {
      console.error('Sync failed:', error);
      setSyncingFiles(prev => {
        const next = new Set(prev);
        next.delete(fileId);
        return next;
      });
    }
  };

  const togglePath = (path: string) => {
    setExpandedPaths(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const toggleFavoriteFile = async (e: React.MouseEvent, file: InventoryFile) => {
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

  const toggleFavoriteFolder = async (e: React.MouseEvent, node: PathNode) => {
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

      const folderItem = {
        id: node.fullPath,
        name: node.name,
        path: node.fullPath,
        type: 'folder' as const,
      };

      const exists = favs.find(f => f.id === node.fullPath);
      const newFavorites = exists 
        ? favs.filter(f => f.id !== node.fullPath)
        : [...favs, folderItem];
      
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

  const toggleFavoriteRepo = async (e: React.MouseEvent, repoName: string) => {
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

      const repoItem = {
        id: repoName,
        name: repoName,
        path: repoName,
        type: 'repository' as const,
      };

      const exists = favs.find(f => f.id === repoName);
      const newFavorites = exists 
        ? favs.filter(f => f.id !== repoName)
        : [...favs, repoItem];
      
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

  // Build path tree grouped by repository
  const buildPathTree = (files: InventoryFile[]) => {
    const repoTrees = new Map<string, PathNode>();

    files.forEach(file => {
      const repoKey = `${file.repository.owner}/${file.repository.name}`;
      
      if (!repoTrees.has(repoKey)) {
        repoTrees.set(repoKey, {
          name: repoKey,
          fullPath: repoKey,
          isDirectory: true,
          children: new Map(),
          repository: repoKey,
        });
      }

      const repoRoot = repoTrees.get(repoKey)!;
      const pathParts = file.path.split('/');
      let currentNode = repoRoot;

      pathParts.forEach((part, index) => {
        const isLastPart = index === pathParts.length - 1;
        const fullPath = `${repoKey}/${pathParts.slice(0, index + 1).join('/')}`;

        if (!currentNode.children.has(part)) {
          currentNode.children.set(part, {
            name: part,
            fullPath,
            isDirectory: !isLastPart,
            children: new Map(),
            file: isLastPart ? file : undefined,
            repository: repoKey,
          });
        }

        currentNode = currentNode.children.get(part)!;
      });
    });

    return repoTrees;
  };

  const pathTree = buildPathTree(filteredFiles);

  // Get repository statistics
  const getRepoStats = (repoKey: string) => {
    const repoFiles = filteredFiles.filter(f => `${f.repository.owner}/${f.repository.name}` === repoKey);
    const validFiles = repoFiles.filter(f => f.validationStatus === 'valid').length;
    const invalidFiles = repoFiles.filter(f => f.validationStatus === 'invalid').length;
    const warningFiles = repoFiles.filter(f => f.validationStatus === 'warning').length;
    const pendingFiles = repoFiles.filter(f => !f.validationStatus || f.validationStatus === 'pending').length;
    
    return {
      total: repoFiles.length,
      valid: validFiles,
      invalid: invalidFiles,
      warning: warningFiles,
      pending: pendingFiles,
    };
  };

  // Render tree node
  const renderTreeNode = (node: PathNode, depth: number = 0): JSX.Element => {
    const isExpanded = expandedPaths.has(node.fullPath);
    const hasChildren = node.children.size > 0;

    if (!node.isDirectory && node.file) {
      // Render file
      const file = node.file;
      return (
        <div
          key={node.fullPath}
          className="group"
          style={{ paddingLeft: `${depth * 20}px` }}
        >
          <Link href={`/dashboard/files/${file.id}`}>
            <div className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-accent/50 border border-transparent hover:border-primary/20 transition-all">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {syncingFiles.has(file.id) ? (
                  <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />
                ) : (
                  <FileCode className="h-4 w-4 text-primary shrink-0" />
                )}
                <span className="text-sm font-mono truncate">{node.name}</span>
              </div>
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {file.kind && (
                  <Badge variant="outline" className="text-xs">
                    {file.kind}
                  </Badge>
                )}
                {getValidationBadge(file.validationStatus, file.id)}
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-6 px-2",
                    favorites.has(file.id) 
                      ? "border-yellow-500/50 bg-yellow-500/10 hover:bg-yellow-500/20" 
                      : "border-primary/30 hover:border-yellow-500/50 hover:bg-yellow-500/10"
                  )}
                  onClick={(e) => toggleFavoriteFile(e, file)}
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
                  className="h-6 px-2 border-primary/30 hover:border-primary"
                  onClick={(e) => handleFileSync(e, file.id)}
                  disabled={syncingFiles.has(file.id)}
                  title="Sync"
                >
                  <RefreshCw className={`h-3 w-3 ${syncingFiles.has(file.id) ? 'animate-spin' : ''}`} />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  className="h-6 px-2 text-xs gradient-blue"
                  asChild
                >
                  <span>View</span>
                </Button>
              </div>
            </div>
          </Link>
        </div>
      );
    }

    // Render directory
    return (
      <div key={node.fullPath} className="group">
        <div
          className="flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-accent/30 transition-all"
          style={{ paddingLeft: `${depth * 20}px` }}
        >
          <div 
            className="flex items-center gap-2 flex-1 cursor-pointer"
            onClick={() => hasChildren && togglePath(node.fullPath)}
          >
            {hasChildren && (
              <button className="shrink-0 transition-transform">
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
              </button>
            )}
            <Folder className={`h-4 w-4 shrink-0 ${isExpanded ? 'text-primary' : 'text-muted-foreground'}`} />
            <span className={`text-sm font-medium ${isExpanded ? 'text-foreground' : 'text-muted-foreground'}`}>
              {node.name}
            </span>
            <Badge variant="secondary" className="text-xs">
              {Array.from(node.children.values()).filter(n => !n.isDirectory).length}
            </Badge>
          </div>
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-6 px-2 shrink-0",
              favorites.has(node.fullPath)
                ? "border-yellow-500/50 bg-yellow-500/10 hover:bg-yellow-500/20"
                : "border-primary/30 hover:border-yellow-500/50 hover:bg-yellow-500/10 opacity-0 group-hover:opacity-100"
            )}
            onClick={(e) => toggleFavoriteFolder(e, node)}
            title={favorites.has(node.fullPath) ? "Remove from favorites" : "Add to favorites"}
          >
            <Star className={cn(
              "h-3 w-3",
              favorites.has(node.fullPath) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
            )} />
          </Button>
        </div>
        {isExpanded && hasChildren && (
          <div className="animate-slide-in">
            {Array.from(node.children.values())
              .sort((a, b) => {
                // Directories first, then files
                if (a.isDirectory && !b.isDirectory) return -1;
                if (!a.isDirectory && b.isDirectory) return 1;
                return a.name.localeCompare(b.name);
              })
              .map(child => renderTreeNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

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
                variant={viewMode === 'grouped' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grouped')}
                className="h-8"
              >
                <Folder className="h-4 w-4 mr-1" />
                Grouped
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="h-8"
              >
                <List className="h-4 w-4 mr-1" />
                List
              </Button>
            </div>

            {/* Expand/Collapse All */}
            {viewMode === 'grouped' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (expandedPaths.size === 0) {
                    // Expand all
                    const allPaths = new Set<string>();
                    pathTree.forEach(repoNode => {
                      allPaths.add(repoNode.fullPath);
                      const addChildPaths = (node: PathNode) => {
                        node.children.forEach(child => {
                          if (child.isDirectory) {
                            allPaths.add(child.fullPath);
                            addChildPaths(child);
                          }
                        });
                      };
                      addChildPaths(repoNode);
                    });
                    setExpandedPaths(allPaths);
                  } else {
                    // Collapse all
                    setExpandedPaths(new Set());
                  }
                }}
                className="h-8"
              >
                {expandedPaths.size === 0 ? 'Expand All' : 'Collapse All'}
              </Button>
            )}
          </div>

          {/* Tag Filter */}
          {availableTags.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap mt-4">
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
            <Link key={file.id} href={`/dashboard/files/${file.id}`}>
              <Card className="card-hover border-primary/20 hover:border-primary/40 transition-all group">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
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

                    <div className="flex items-center gap-2">
                      {file.kind && (
                        <Badge variant="outline" className="text-xs">
                          {file.kind}
                        </Badge>
                      )}
                      {getValidationBadge(file.validationStatus, file.id)}
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "h-8 px-3",
                          favorites.has(file.id) 
                            ? "border-yellow-500/50 bg-yellow-500/10 hover:bg-yellow-500/20" 
                            : "border-primary/30 hover:border-yellow-500/50 hover:bg-yellow-500/10"
                        )}
                        onClick={(e) => toggleFavoriteFile(e, file)}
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
                        <span>View</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Repository Selection View */}
          {!selectedRepo ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from(pathTree.values()).map(repoNode => {
                const stats = getRepoStats(repoNode.name);
                return (
                  <Card
                    key={repoNode.fullPath}
                    className="card-hover border-primary/20 hover:border-primary/40 transition-all group relative"
                  >
                    <CardContent className="p-6 space-y-4">
                      {/* Header */}
                      <div className="flex items-start gap-3">
                        <div 
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-primary/20 group-hover:border-primary/40 transition-all cursor-pointer"
                          onClick={() => setSelectedRepo(repoNode.name)}
                        >
                          <FolderGit className="h-6 w-6 text-primary" />
                        </div>
                        <div 
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={() => setSelectedRepo(repoNode.name)}
                        >
                          <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                            {repoNode.name}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            {stats.total} files total
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "h-8 px-2 shrink-0",
                            favorites.has(repoNode.name)
                              ? "border-yellow-500/50 bg-yellow-500/10 hover:bg-yellow-500/20"
                              : "border-primary/30 hover:border-yellow-500/50 hover:bg-yellow-500/10"
                          )}
                          onClick={(e) => toggleFavoriteRepo(e, repoNode.name)}
                          title={favorites.has(repoNode.name) ? "Remove from favorites" : "Add to favorites"}
                        >
                          <Star className={cn(
                            "h-4 w-4",
                            favorites.has(repoNode.name) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                          )} />
                        </Button>
                      </div>

                      {/* Statistics Grid */}
                      <div className="grid grid-cols-2 gap-2">
                        {stats.valid > 0 && (
                          <div className="flex items-center gap-2 p-2 rounded-lg bg-green-500/10 border border-green-500/20">
                            <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold text-green-400">{stats.valid}</div>
                              <div className="text-xs text-green-400/70">Valid</div>
                            </div>
                          </div>
                        )}
                        {stats.invalid > 0 && (
                          <div className="flex items-center gap-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                            <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold text-red-400">{stats.invalid}</div>
                              <div className="text-xs text-red-400/70">Invalid</div>
                            </div>
                          </div>
                        )}
                        {stats.warning > 0 && (
                          <div className="flex items-center gap-2 p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                            <AlertTriangle className="h-4 w-4 text-yellow-500 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold text-yellow-400">{stats.warning}</div>
                              <div className="text-xs text-yellow-400/70">Warning</div>
                            </div>
                          </div>
                        )}
                        {stats.pending > 0 && (
                          <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/30 border border-muted">
                            <FileCode className="h-4 w-4 text-muted-foreground shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold text-muted-foreground">{stats.pending}</div>
                              <div className="text-xs text-muted-foreground/70">Pending</div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action Button */}
                      <div className="flex items-center justify-end pt-2 border-t border-primary/10">
                        <span className="text-sm text-primary font-medium flex items-center gap-2 group-hover:gap-3 transition-all">
                          View Files
                          <ChevronRight className="h-4 w-4" />
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            /* File Tree View for Selected Repository */
            <Card className="border-primary/20">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedRepo(null)}
                      className="h-8 px-2"
                    >
                      <ChevronRight className="h-4 w-4 rotate-180 mr-1" />
                      Back
                    </Button>
                    <div className="h-6 w-px bg-border" />
                    <FolderGit className="h-5 w-5 text-primary" />
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">{selectedRepo}</h2>
                      <p className="text-xs text-muted-foreground">
                        {getRepoStats(selectedRepo).total} files
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const stats = getRepoStats(selectedRepo);
                      return (
                        <>
                          {stats.valid > 0 && (
                            <Badge variant="outline" className="border-green-500/30 bg-green-500/10 text-green-400">
                              {stats.valid} valid
                            </Badge>
                          )}
                          {stats.invalid > 0 && (
                            <Badge variant="outline" className="border-red-500/30 bg-red-500/10 text-red-400">
                              {stats.invalid} invalid
                            </Badge>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-1 smooth-scroll max-h-[800px] overflow-y-auto">
                {Array.from(pathTree.values())
                  .filter(repoNode => repoNode.name === selectedRepo)
                  .map(repoNode => (
                    <div key={repoNode.fullPath}>
                      {Array.from(repoNode.children.values())
                        .sort((a, b) => {
                          if (a.isDirectory && !b.isDirectory) return -1;
                          if (!a.isDirectory && b.isDirectory) return 1;
                          return a.name.localeCompare(b.name);
                        })
                        .map(child => renderTreeNode(child, 0))}
                    </div>
                  ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

