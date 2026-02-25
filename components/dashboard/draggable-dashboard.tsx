'use client';

import { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ActivityFeed } from '@/components/dashboard/activity-feed';
import { 
  FileCode, 
  GitBranch, 
  Activity, 
  Shield, 
  GripVertical, 
  TrendingUp, 
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Cpu,
  HardDrive,
  Zap,
  Database,
  Star,
  Server,
  Network,
  FileText,
  ExternalLink,
  AlertCircle,
  Folder
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface DashboardWidget {
  id: string;
  title: string;
  component: React.ReactNode;
  gridSpan: string;
}

interface DraggableDashboardProps {
  userName: string;
  isNewUser: boolean;
  stats: Array<{
    title: string;
    value: string | number;
    description: string;
    icon: string;
    color: string;
    bgColor: string;
    borderColor: string;
    isText?: boolean;
  }>;
  activities: Array<{
    id: string;
    action: string;
    actorId: string;
    actorName?: string;
    targetType: string;
    targetId: string;
    metadata: any;
    createdAt: Date;
  }>;
  recentRepos: Array<{
    id: string;
    fullName: string;
    lastIndexedAt: Date | null;
    indexStatus: string | null;
  }>;
  isAdmin: boolean;
  reposCount: number;
  filesCount: number;
  validFilesCount: number;
  invalidFilesCount: number;
  invalidFiles: Array<{
    id: string;
    path: string;
    errors: any;
    repoName: string;
  }>;
  recentChanges: number;
}

function SortableWidget({ 
  id, 
  children, 
  gridSpan 
}: { 
  id: string; 
  children: React.ReactNode; 
  gridSpan: string;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={cn('relative group h-full', gridSpan)}
    >
      <div
        {...attributes}
        {...listeners}
        className="absolute -top-2 -right-2 z-10 p-2 bg-primary/20 rounded-lg cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <GripVertical className="h-4 w-4 text-primary" />
      </div>
      {children}
    </div>
  );
}

export function DraggableDashboard({
  userName,
  isNewUser,
  stats,
  activities,
  recentRepos,
  isAdmin,
  reposCount,
  filesCount,
  validFilesCount,
  invalidFilesCount,
  invalidFiles,
  recentChanges,
}: DraggableDashboardProps) {
  const defaultWidgets: DashboardWidget[] = [
    { id: 'stats-1', title: 'Stat: Repositories', component: null, gridSpan: 'col-span-1 row-span-1' },
    { id: 'stats-2', title: 'Stat: Files', component: null, gridSpan: 'col-span-1 row-span-1' },
    { id: 'stats-3', title: 'Stat: Changes', component: null, gridSpan: 'col-span-1 row-span-1' },
    { id: 'stats-4', title: 'Stat: Role', component: null, gridSpan: 'col-span-1 row-span-1' },
    { id: 'system-health', title: 'System Health', component: null, gridSpan: 'col-span-2 row-span-2' },
    { id: 'processing-metrics', title: 'Processing Metrics', component: null, gridSpan: 'col-span-2 row-span-1' },
    { id: 'api-stats', title: 'API Statistics', component: null, gridSpan: 'col-span-2 row-span-1' },
    { id: 'validation-summary', title: 'Validation Summary', component: null, gridSpan: 'col-span-2 row-span-2' },
    { id: 'resource-usage', title: 'Resource Usage', component: null, gridSpan: 'col-span-2 row-span-1' },
    { id: 'quick-actions', title: 'Quick Actions', component: null, gridSpan: 'col-span-1 row-span-1' },
    { id: 'repositories', title: 'Repositories', component: null, gridSpan: 'col-span-1 row-span-1' },
  ];

  const [widgets, setWidgets] = useState(defaultWidgets);
  const [favorites, setFavorites] = useState<Array<{ id: string; name: string; path: string; type: 'file' | 'folder' | 'repository' }>>([]);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  // Load saved layout and favorites from API
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const response = await fetch('/api/user/preferences');
        if (!response.ok) {
          throw new Error('Failed to load preferences');
        }
        
        const data = await response.json();
        
        // Load dashboard layout
        if (data.dashboardLayout && Array.isArray(data.dashboardLayout)) {
          const savedLayout = data.dashboardLayout;
          const reordered = savedLayout
            .map((savedWidget: any) => {
              const widget = widgets.find((w) => w.id === savedWidget.id);
              if (widget) {
                return { ...widget, gridSpan: savedWidget.gridSpan || widget.gridSpan };
              }
              return null;
            })
            .filter(Boolean);
          
          const savedIds = savedLayout.map((w: any) => w.id);
          const newWidgets = widgets.filter(w => !savedIds.includes(w.id));
          
          setWidgets([...reordered, ...newWidgets]);
        }

        // Load favorites
        if (data.favorites && Array.isArray(data.favorites)) {
          setFavorites(data.favorites);
        }
        
        setPreferencesLoaded(true);
      } catch (e) {
        console.error('Failed to load preferences:', e);
        setPreferencesLoaded(true);
      }
    };
    
    loadPreferences();
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setWidgets((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        const newOrder = arrayMove(items, oldIndex, newIndex);
        
        // Save layout to API
        const layoutData = newOrder.map((w) => ({ id: w.id, gridSpan: w.gridSpan }));
        fetch('/api/user/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dashboardLayout: layoutData }),
        }).catch(err => console.error('Failed to save dashboard layout:', err));
        
        return newOrder;
      });
    }
  };

  const toggleFavorite = (item: { id: string; name: string; path: string; type: 'file' | 'folder' | 'repository' }) => {
    setFavorites(prev => {
      const exists = prev.find(f => f.id === item.id);
      const newFavorites = exists 
        ? prev.filter(f => f.id !== item.id)
        : [...prev, item];
      
      // Save favorites to API
      fetch('/api/user/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorites: newFavorites }),
      }).catch(err => console.error('Failed to save favorites:', err));
      
      return newFavorites;
    });
  };

  const renderWidget = (widget: DashboardWidget) => {
    if (widget.id.startsWith('stats-')) {
      const statIndex = parseInt(widget.id.split('-')[1]) - 1;
      const stat = stats[statIndex];
      if (!stat) return null;

      const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
        GitBranch,
        FileCode,
        Activity,
        Shield,
      };
      const Icon = iconMap[stat.icon] || FileCode;

      return (
        <SortableWidget key={widget.id} id={widget.id} gridSpan={widget.gridSpan}>
          <Card className={`card-hover ${stat.borderColor} relative overflow-hidden h-full flex flex-col`}>
            <div className={`absolute top-0 right-0 w-32 h-32 ${stat.bgColor} rounded-full blur-2xl -z-10`} />
            <CardHeader className="flex flex-col items-center text-center space-y-3 pb-3 flex-1 justify-center">
              <div className={`${stat.bgColor} ${stat.color} p-4 rounded-2xl`}>
                <Icon className="h-8 w-8" />
              </div>
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                {stat.title}
              </CardTitle>
              <div className={`text-4xl font-bold ${stat.isText ? 'text-2xl' : ''} ${stat.color}`}>
                {stat.value}
              </div>
              <p className="text-sm text-muted-foreground">{stat.description}</p>
            </CardHeader>
          </Card>
        </SortableWidget>
      );
    }

    switch (widget.id) {
      case 'system-health':
        return (
          <SortableWidget key={widget.id} id={widget.id} gridSpan={widget.gridSpan}>
            <Card className="card-hover h-full border-emerald-500/20 flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-emerald-400" />
                  System Health
                </CardTitle>
                <CardDescription>Service and infrastructure status</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 flex-1">
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span className="text-sm font-medium">API Services</span>
                  </div>
                  <Badge variant="outline" className="text-emerald-400 border-emerald-400/30">
                    Operational
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-blue-500/5 border border-blue-500/20">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-blue-400" />
                    <span className="text-sm font-medium">Database</span>
                  </div>
                  <Badge variant="outline" className="text-blue-400 border-blue-400/30">
                    Healthy
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-purple-500/5 border border-purple-500/20">
                  <div className="flex items-center gap-2">
                    <Server className="h-4 w-4 text-purple-400" />
                    <span className="text-sm font-medium">Redis Cache</span>
                  </div>
                  <Badge variant="outline" className="text-purple-400 border-purple-400/30">
                    Connected
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-cyan-500/5 border border-cyan-500/20">
                  <div className="flex items-center gap-2">
                    <Network className="h-4 w-4 text-cyan-400" />
                    <span className="text-sm font-medium">GitHub API</span>
                  </div>
                  <Badge variant="outline" className="text-cyan-400 border-cyan-400/30">
                    Active
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </SortableWidget>
        );

      case 'processing-metrics':
        return (
          <SortableWidget key={widget.id} id={widget.id} gridSpan={widget.gridSpan}>
            <Card className="card-hover h-full border-blue-500/20 flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-blue-400" />
                  Processing Metrics
                </CardTitle>
                <CardDescription>File processing performance (24h)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 flex-1">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Files Processed</span>
                    <span className="font-semibold">{filesCount}</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full animate-pulse" style={{ width: filesCount > 0 ? '75%' : '0%' }} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Recent Changes</span>
                    <span className="font-semibold flex items-center gap-1">
                      <Zap className="h-3 w-3 text-yellow-400" />
                      {recentChanges}
                    </span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full" style={{ width: recentChanges > 0 ? `${Math.min(recentChanges * 10, 100)}%` : '0%' }} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </SortableWidget>
        );

      case 'api-stats':
        return (
          <SortableWidget key={widget.id} id={widget.id} gridSpan={widget.gridSpan}>
            <Card className="card-hover h-full border-purple-500/20 flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Network className="h-5 w-5 text-purple-400" />
                  Repositories Overview
                </CardTitle>
                <CardDescription>Repository statistics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 flex-1">
                <div className="grid grid-cols-2 gap-4">
                  <Link href="/dashboard/repositories" className="p-3 rounded-lg bg-purple-500/5 border border-purple-500/20 hover:border-purple-500/40 transition-all group">
                    <div className="text-2xl font-bold text-purple-400">{reposCount}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      Connected
                      <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </Link>
                  <Link href="/dashboard/inventory" className="p-3 rounded-lg bg-green-500/5 border border-green-500/20 hover:border-green-500/40 transition-all group">
                    <div className="text-2xl font-bold text-green-400">{filesCount}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      Files
                      <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </SortableWidget>
        );

      case 'validation-summary':
        return (
          <SortableWidget key={widget.id} id={widget.id} gridSpan={widget.gridSpan}>
            <Card className="card-hover h-full border-orange-500/20 flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-orange-400" />
                      Validation Summary
                    </CardTitle>
                    <CardDescription>YAML validation errors</CardDescription>
                  </div>
                  {invalidFilesCount > 0 && (
                    <Link href="/dashboard/inventory">
                      <Badge variant="destructive" className="cursor-pointer">
                        {invalidFilesCount} errors
                      </Badge>
                    </Link>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-3 overflow-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg bg-green-500/5 border border-green-500/20">
                    <div className="text-2xl font-bold text-green-400">{validFilesCount}</div>
                    <div className="text-xs text-muted-foreground">Valid Files</div>
                  </div>
                  <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/20">
                    <div className="text-2xl font-bold text-red-400">{invalidFilesCount}</div>
                    <div className="text-xs text-muted-foreground">With Errors</div>
                  </div>
                </div>
                
                {invalidFiles.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-muted-foreground uppercase">Recent Errors:</div>
                    {invalidFiles.slice(0, 3).map((file) => (
                      <Link
                        key={file.id}
                        href={`/dashboard/files/${file.id}`}
                        className="block p-3 rounded-lg border border-red-500/20 hover:border-red-500/40 bg-red-500/5 hover:bg-red-500/10 transition-all group"
                      >
                        <div className="flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate group-hover:text-red-400 transition-colors">{file.path}</div>
                            <div className="text-xs text-muted-foreground truncate">{file.repoName}</div>
                          </div>
                          <ExternalLink className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                        </div>
                      </Link>
                    ))}
                    {invalidFiles.length > 3 && (
                      <Link
                        href="/dashboard/inventory"
                        className="block text-center text-xs text-primary hover:text-primary/80 transition-colors py-2"
                      >
                        View all {invalidFiles.length} files with errors →
                      </Link>
                    )}
                  </div>
                )}
                
                {invalidFiles.length === 0 && invalidFilesCount === 0 && (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <CheckCircle2 className="h-12 w-12 text-green-400 mb-3" />
                    <p className="text-sm text-muted-foreground">All files validated successfully!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </SortableWidget>
        );

      case 'resource-usage':
        return (
          <SortableWidget key={widget.id} id={widget.id} gridSpan={widget.gridSpan}>
            <Card className="card-hover h-full border-cyan-500/20 flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HardDrive className="h-5 w-5 text-cyan-400" />
                  Resource Usage
                </CardTitle>
                <CardDescription>System resource consumption</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 flex-1">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Storage</span>
                    <span className="font-semibold">78% Used</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full" style={{ width: '78%' }} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Memory</span>
                    <span className="font-semibold">45% Used</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full" style={{ width: '45%' }} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </SortableWidget>
        );

      case 'quick-actions':
        return (
          <SortableWidget key={widget.id} id={widget.id} gridSpan={widget.gridSpan}>
            <Card className="card-hover h-full flex flex-col">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-2 flex-1">
                {isAdmin && (
                  <a
                    href="/dashboard/settings"
                    className="flex items-center gap-2 p-2 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 group"
                  >
                    <Activity className="h-4 w-4 text-primary" />
                    <span className="text-xs font-medium">Settings</span>
                  </a>
                )}
                <a
                  href="/dashboard/inventory"
                  className="flex items-center gap-2 p-2 rounded-lg border border-border hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all duration-300 group"
                >
                  <FileCode className="h-4 w-4 text-emerald-400" />
                  <span className="text-xs font-medium">Inventory</span>
                </a>
                <a
                  href="/dashboard/repositories"
                  className="flex items-center gap-2 p-2 rounded-lg border border-border hover:border-blue-500/50 hover:bg-blue-500/5 transition-all duration-300 group"
                >
                  <GitBranch className="h-4 w-4 text-blue-400" />
                  <span className="text-xs font-medium">Repos</span>
                </a>
                <a
                  href="/dashboard/activity"
                  className="flex items-center gap-2 p-2 rounded-lg border border-border hover:border-purple-500/50 hover:bg-purple-500/5 transition-all duration-300 group"
                >
                  <Activity className="h-4 w-4 text-purple-400" />
                  <span className="text-xs font-medium">Activity</span>
                </a>
              </CardContent>
            </Card>
          </SortableWidget>
        );

      case 'repositories':
        return (
          <SortableWidget key={widget.id} id={widget.id} gridSpan={widget.gridSpan}>
            <Card className="card-hover h-full flex flex-col">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <GitBranch className="h-4 w-4 text-blue-400" />
                  Repositories
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 space-y-2 overflow-auto">
                {recentRepos.slice(0, 3).map((repo) => (
                  <a
                    key={repo.id}
                    href={`/dashboard/repositories`}
                    className="flex items-center gap-2 p-2 rounded-lg border border-border hover:border-blue-500/50 hover:bg-blue-500/5 transition-all group"
                  >
                    <GitBranch className="h-4 w-4 text-blue-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate text-xs">{repo.fullName}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {repo.lastIndexedAt ? 'Indexed' : 'Pending'}
                      </div>
                    </div>
                  </a>
                ))}
              </CardContent>
            </Card>
          </SortableWidget>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-blue-500 to-purple-500 bg-clip-text text-transparent">
          Welcome back, {userName}!
        </h1>
        <p className="text-muted-foreground text-lg">
          {isNewUser
            ? "Let's get started by connecting your first repository."
            : "Here's an overview of your Helm charts and Kubernetes manifests."}
        </p>
        <Badge variant="secondary" className="text-xs">
          <GripVertical className="h-3 w-3 mr-1" />
          Drag widgets to customize your dashboard
        </Badge>
      </div>

      {isNewUser && isAdmin && (
        <Card className="border-primary/50 glass-effect relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -z-10" />
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <TrendingUp className="h-6 w-6 text-primary" />
              Getting Started
            </CardTitle>
            <CardDescription>Connect your first GitHub repository to start managing Helm charts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">1</div>
                <p className="text-sm pt-0.5">Go to Settings → Repositories</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">2</div>
                <p className="text-sm pt-0.5">Click "Connect Repository"</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">3</div>
                <p className="text-sm pt-0.5">Enter your GitHub repository details</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">4</div>
                <p className="text-sm pt-0.5">Watch Helmanager automatically scan for Helm charts and YAML files!</p>
              </div>
            </div>
            <a
              href="/dashboard/settings/repositories"
              className="inline-flex items-center justify-center rounded-lg gradient-blue text-white px-6 py-3 text-sm font-semibold hover:shadow-glow transition-all duration-300"
            >
              Connect Your First Repository →
            </a>
          </CardContent>
        </Card>
      )}

      {/* Favorites Section - Full Width, Non-Draggable */}
      <Card className="card-hover border-yellow-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
            Favorites
          </CardTitle>
          <CardDescription>Quick access to starred files, folders, and repositories</CardDescription>
        </CardHeader>
        <CardContent>
          {favorites.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <Star className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">No favorites yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Star files, folders, or repositories from the inventory to see them here</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {favorites.map((fav) => {
                // Determine the link based on type
                let href = '#';
                if (fav.type === 'file') {
                  href = `/dashboard/files/${fav.id}`;
                } else if (fav.type === 'repository') {
                  href = `/dashboard/repositories`;
                } else if (fav.type === 'folder') {
                  href = `/dashboard/inventory`;
                }

                // Determine the icon based on type
                let Icon = FileText;
                if (fav.type === 'folder') {
                  Icon = Folder;
                } else if (fav.type === 'repository') {
                  Icon = GitBranch;
                }

                return (
                  <Link
                    key={fav.id}
                    href={href}
                    className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-yellow-500/50 hover:bg-yellow-500/5 transition-all group"
                  >
                    <Icon className="h-4 w-4 text-yellow-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{fav.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{fav.path}</div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleFavorite(fav);
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                    >
                      <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                    </button>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity Section - Full Width, Non-Draggable */}
      <Card className="card-hover border-purple-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-purple-400" />
                Recent Activity
              </CardTitle>
              <CardDescription>Latest system events</CardDescription>
            </div>
            <Link 
              href="/dashboard/activity"
              className="text-xs text-primary hover:text-primary/80 transition-colors"
            >
              View All →
            </Link>
          </div>
        </CardHeader>
        <CardContent className="max-h-[400px] overflow-y-auto">
          <ActivityFeed activities={activities} compact={true} />
        </CardContent>
      </Card>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={widgets.map((w) => w.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-4 gap-4 auto-rows-[minmax(180px,auto)]">
            {widgets.map((widget) => renderWidget(widget))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
