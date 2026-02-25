'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  FileCode, 
  GitBranch, 
  GitCommit, 
  RefreshCw, 
  User, 
  Settings,
  Trash,
  Upload,
  Download,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

interface Activity {
  id: string;
  action: string;
  actorId: string;
  actorName?: string;
  targetType: string;
  targetId: string;
  metadata: any;
  createdAt: Date;
  status?: string;
}

interface ActivityFeedProps {
  activities: Activity[];
  compact?: boolean;
}

export function ActivityFeed({ activities, compact = false }: ActivityFeedProps) {
  const getActivityIcon = (action: string) => {
    if (action.includes('commit') || action.includes('update')) return GitCommit;
    if (action.includes('sync') || action.includes('index')) return RefreshCw;
    if (action.includes('repo')) return GitBranch;
    if (action.includes('file')) return FileCode;
    if (action.includes('user')) return User;
    if (action.includes('delete')) return Trash;
    if (action.includes('upload')) return Upload;
    if (action.includes('download')) return Download;
    if (action.includes('settings') || action.includes('branding')) return Settings;
    return Clock;
  };

  const getActivityColor = (action: string) => {
    if (action.includes('delete')) return 'text-red-400 bg-red-500/10 border-red-500/20';
    if (action.includes('create') || action.includes('add')) return 'text-green-400 bg-green-500/10 border-green-500/20';
    if (action.includes('update') || action.includes('commit')) return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
    if (action.includes('sync') || action.includes('index')) return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
    return 'text-muted-foreground bg-muted/10 border-muted/20';
  };

  const getStatusBadge = (status?: string) => {
    if (!status) return null;
    
    switch (status) {
      case 'completed':
      case 'success':
        return <Badge variant="outline" className="border-green-500/30 bg-green-500/10 text-green-400 text-xs">Success</Badge>;
      case 'failed':
      case 'error':
        return <Badge variant="outline" className="border-red-500/30 bg-red-500/10 text-red-400 text-xs">Failed</Badge>;
      case 'running':
      case 'indexing':
        return <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-400 text-xs">Running</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">{status}</Badge>;
    }
  };

  const formatAction = (action: string) => {
    return action
      .split('.')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1).replace(/_/g, ' '))
      .join(' • ');
  };

  const getActivityDescription = (activity: Activity) => {
    const { action, metadata, targetType } = activity;
    
    if (action.includes('sync') && metadata?.repositoryName) {
      return `Synced repository ${metadata.repositoryName}`;
    }
    if (action.includes('index') && metadata?.filesCount) {
      return `Indexed ${metadata.filesCount} files`;
    }
    if (action.includes('commit') && metadata?.fileName) {
      return `Committed changes to ${metadata.fileName}`;
    }
    if (action.includes('file') && metadata?.path) {
      return `${formatAction(action)} - ${metadata.path}`;
    }
    
    return formatAction(action);
  };

  if (activities.length === 0) {
    return (
      <div className="text-center py-12">
        <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">No activity yet</h3>
        <p className="text-sm text-muted-foreground">
          Activity will appear here as you use the system
        </p>
      </div>
    );
  }

  if (compact) {
    // Compact view for dashboard - minimal information
    return (
      <div className="space-y-2">
        {activities.map((activity) => {
          const Icon = getActivityIcon(activity.action);
          const colorClasses = getActivityColor(activity.action);
          
          return (
            <div 
              key={activity.id} 
              className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-primary/5 transition-all group"
            >
              {/* Icon */}
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${colorClasses}`}>
                <Icon className="h-4 w-4" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {getActivityDescription(activity)}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {activity.actorName || 'System'} • {formatRelativeTime(activity.createdAt)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Full view for dedicated activity page
  return (
    <div className="space-y-3">
      {activities.map((activity) => {
        const Icon = getActivityIcon(activity.action);
        const colorClasses = getActivityColor(activity.action);
        
        return (
          <Card 
            key={activity.id} 
            className="border-primary/10 hover:border-primary/20 transition-all"
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${colorClasses}`}>
                  <Icon className="h-5 w-5" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {getActivityDescription(activity)}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-muted-foreground text-sm">
                          {activity.actorName || 'System'}
                        </span>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-muted-foreground text-sm">
                          {formatRelativeTime(activity.createdAt)}
                        </span>
                      </div>
                    </div>
                    
                    {/* Status Badge */}
                    {getStatusBadge(activity.metadata?.status || activity.status)}
                  </div>

                  {/* Additional Metadata */}
                  {activity.metadata && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {activity.metadata.repositoryName && (
                        <Badge variant="secondary" className="text-xs">
                          <GitBranch className="h-3 w-3 mr-1" />
                          {activity.metadata.repositoryName}
                        </Badge>
                      )}
                      {activity.metadata.branch && (
                        <Badge variant="secondary" className="text-xs">
                          {activity.metadata.branch}
                        </Badge>
                      )}
                      {activity.metadata.filesCount && (
                        <Badge variant="secondary" className="text-xs">
                          {activity.metadata.filesCount} files
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

