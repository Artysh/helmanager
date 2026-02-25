'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FolderGit, 
  FileCode, 
  GitBranch, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  Clock 
} from 'lucide-react';
import Link from 'next/link';
import { formatRelativeTime } from '@/lib/utils';

interface Repository {
  id: string;
  name: string;
  owner: string;
  defaultBranch: string;
  isPrivate: boolean;
  indexStatus: string | null;
  indexBranches: string[];
  lastIndexedAt: Date | null;
  credential: {
    id: string;
    label: string;
    type: string;
  } | null;
  _count: {
    fileIndexes: number;
  };
}

interface RepoCardProps {
  repo: Repository;
}

export function RepoCard({ repo }: RepoCardProps) {
  const [syncing, setSyncing] = useState(false);
  const [localStatus, setLocalStatus] = useState(repo.indexStatus);

  const handleSync = async () => {
    try {
      setSyncing(true);
      setLocalStatus('indexing');
      
      const response = await fetch(`/api/repos/${repo.id}/sync`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to start sync');
      }

      const data = await response.json();
      
      // Poll for status updates (optional - for now just show indexing state)
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      console.error('Sync failed:', error);
      setLocalStatus('failed');
      setSyncing(false);
    }
  };

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'indexing':
        return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <Card className="card-hover border-primary/20 hover:border-primary/40 transition-all">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <FolderGit className="h-5 w-5 text-primary" />
              <CardTitle className="text-base font-semibold truncate">
                {repo.name}
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              {repo.owner}
            </CardDescription>
          </div>
          <Badge variant={repo.isPrivate ? 'secondary' : 'outline'} className="text-xs">
            {repo.isPrivate ? 'Private' : 'Public'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 p-3 rounded-lg bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-primary/20">
            <FileCode className="h-4 w-4 text-primary" />
            <div>
              <div className="text-xs text-muted-foreground">Files</div>
              <div className="text-lg font-bold">{repo._count.fileIndexes}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 rounded-lg bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20">
            <GitBranch className="h-4 w-4 text-emerald-400" />
            <div>
              <div className="text-xs text-muted-foreground">Branches</div>
              <div className="text-lg font-bold">{repo.indexBranches.length}</div>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Index Status</span>
            <div className="flex items-center gap-1.5">
              {getStatusIcon(localStatus)}
              <span className="capitalize">{localStatus || 'pending'}</span>
            </div>
          </div>
          
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Default Branch</span>
            <Badge variant="outline" className="text-xs">
              {repo.defaultBranch}
            </Badge>
          </div>

          {repo.lastIndexedAt && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Last Indexed</span>
              <span className="text-xs">{formatRelativeTime(repo.lastIndexedAt)}</span>
            </div>
          )}
        </div>

        {/* Credential */}
        {repo.credential && (
          <div className="pt-3 border-t border-primary/10">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span>Connected via {repo.credential.label}</span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Link href={`/dashboard/inventory?repo=${repo.id}`} className="flex-1">
            <Button variant="outline" className="w-full" size="sm">
              <FileCode className="h-3 w-3 mr-1" />
              View Files
            </Button>
          </Link>
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleSync}
            disabled={syncing || localStatus === 'indexing'}
            className="border-primary/30 hover:border-primary"
          >
            <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

