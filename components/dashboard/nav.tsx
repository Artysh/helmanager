'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  LayoutDashboard,
  FileCode,
  FolderGit,
  Settings,
  Users,
  Clock,
  ChevronsLeft,
  ChevronsRight,
  Pin,
  PinOff,
  User,
} from 'lucide-react';

const navItems = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    title: 'Inventory',
    href: '/dashboard/inventory',
    icon: FileCode,
    description: 'Browse Helm charts',
  },
  {
    title: 'Repositories',
    href: '/dashboard/repositories',
    icon: FolderGit,
    description: 'GitHub repos',
  },
  {
    title: 'Activity',
    href: '/dashboard/activity',
    icon: Clock,
    description: 'Recent changes',
  },
  {
    title: 'Settings',
    href: '/dashboard/settings',
    icon: Settings,
    description: 'Configuration',
    adminOnly: true,
  },
];

export function DashboardNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isPinned, setIsPinned] = useState(true);
  
  const userRole = session?.currentTenant?.role;
  const isAdmin = userRole === 'ORG_ADMIN';

  // Load saved preferences from localStorage
  useEffect(() => {
    const savedCollapsed = localStorage.getItem('nav-collapsed');
    const savedPinned = localStorage.getItem('nav-pinned');
    if (savedCollapsed !== null) {
      setIsCollapsed(savedCollapsed === 'true');
    }
    if (savedPinned !== null) {
      setIsPinned(savedPinned === 'true');
    }
  }, []);

  // Save preferences to localStorage
  const toggleCollapsed = () => {
    const newValue = !isCollapsed;
    setIsCollapsed(newValue);
    localStorage.setItem('nav-collapsed', String(newValue));
  };

  const togglePinned = () => {
    const newValue = !isPinned;
    setIsPinned(newValue);
    localStorage.setItem('nav-pinned', String(newValue));
  };

  // Filter items based on role
  const visibleItems = navItems.filter((item) => {
    if (item.adminOnly) {
      return isAdmin;
    }
    return true;
  });

  return (
    <div 
      className={cn(
        'border-r border-border/50 glass-effect flex flex-col h-screen sticky top-0 transition-all duration-300',
        isCollapsed ? 'w-20' : 'w-72',
        !isPinned && 'hover:w-72'
      )}
      onMouseEnter={() => {
        if (!isPinned && isCollapsed) {
          setIsCollapsed(false);
        }
      }}
      onMouseLeave={() => {
        if (!isPinned) {
          setIsCollapsed(true);
        }
      }}
    >
      <div className={cn('mb-8 p-6', isCollapsed && 'px-4')}>
        <Link href="/dashboard" className="flex items-center space-x-3 group">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center">
            <Image 
              src="/logo-helmanager.svg" 
              alt="Helmanager Logo" 
              width={48} 
              height={48}
              className="w-full h-full object-contain transition-transform group-hover:scale-110"
            />
          </div>
          {!isCollapsed && (
            <div className="overflow-hidden">
              <div className="text-xl font-bold bg-gradient-to-r from-blue-400 via-blue-500 to-purple-500 bg-clip-text text-transparent truncate">
                Helmanager
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {session?.currentTenant?.name || 'Loading...'}
              </p>
            </div>
          )}
        </Link>
      </div>
      
      <nav className={cn('space-y-2 flex-1 px-3', isCollapsed && 'px-2')}>
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.href === '/dashboard' 
            ? pathname === '/dashboard'
            : pathname?.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition-all duration-200 group relative overflow-hidden',
                isActive
                  ? 'gradient-blue text-white dark:text-white shadow-glow [&_*]:text-white [&_*]:dark:text-white'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent/50',
                isCollapsed && 'justify-center px-2'
              )}
              title={isCollapsed ? item.title : undefined}
            >
              <div className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all",
                isActive 
                  ? "bg-white/20" 
                  : "bg-muted/50 group-hover:bg-muted"
              )}>
                <Icon className="h-5 w-5" />
              </div>
              {!isCollapsed && (
                <div className="flex flex-col flex-1 overflow-hidden">
                  <span className="font-semibold truncate">{item.title}</span>
                  {item.description && (
                    <span className={cn(
                      "text-xs transition-opacity truncate",
                      isActive ? "text-white/70" : "text-muted-foreground"
                    )}>
                      {item.description}
                    </span>
                  )}
                </div>
              )}
              {isActive && !isCollapsed && (
                <div className="absolute right-0 top-0 bottom-0 w-1 bg-white rounded-l-full" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className={cn('pt-4 border-t border-border/50 mt-auto', isCollapsed ? 'px-2' : 'px-3')}>
        {/* User Info */}
        {!isCollapsed && (
          <div className="mb-3 p-3 rounded-xl bg-muted/30 border border-border/50 hover:border-primary/30 transition-all">
            <div className="flex items-start gap-3">
              <Avatar className="h-10 w-10 shrink-0 ring-2 ring-primary/20">
                <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white text-sm font-semibold">
                  {session?.user?.name?.charAt(0)?.toUpperCase() || session?.user?.email?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-foreground truncate">
                  {session?.user?.name || session?.user?.email?.split('@')[0] || 'User'}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {session?.user?.email}
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <div className="flex h-2 w-2 shrink-0 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs text-muted-foreground">
                    {userRole === 'ORG_ADMIN' ? 'Admin' : userRole === 'EDITOR' ? 'Editor' : 'Viewer'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {isCollapsed && (
          <div className="flex justify-center mb-3">
            <Avatar className="h-10 w-10 ring-2 ring-primary/20 cursor-pointer hover:ring-primary/50 transition-all">
              <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white text-sm font-semibold">
                {session?.user?.name?.charAt(0)?.toUpperCase() || session?.user?.email?.charAt(0)?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
          </div>
        )}

        {/* Collapse/Pin Controls */}
        <div className={cn(
          'flex gap-2 mb-3 p-2 rounded-lg bg-muted/20',
          isCollapsed ? 'justify-center flex-col' : 'justify-between'
        )}>
          <div className="flex gap-1.5">
            {!isCollapsed && (
              <Button
                variant="ghost"
                size="sm"
                onClick={togglePinned}
                className={cn(
                  "h-8 px-2.5 text-xs transition-all hover:bg-primary/10",
                  isPinned ? 'bg-primary/10 text-primary' : 'text-muted-foreground'
                )}
                title={isPinned ? 'Unpin sidebar' : 'Pin sidebar'}
              >
                {isPinned ? <Pin className="h-3.5 w-3.5 mr-1.5" /> : <PinOff className="h-3.5 w-3.5 mr-1.5" />}
                {isPinned ? 'Pinned' : 'Pin'}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleCollapsed}
              className={cn(
                "h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground hover:bg-accent",
                isCollapsed && 'w-full justify-center'
              )}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronsRight className="h-3.5 w-3.5" />
              ) : (
                <>
                  <ChevronsLeft className="h-3.5 w-3.5 mr-1.5" />
                  Collapse
                </>
              )}
            </Button>
          </div>
          {!isCollapsed && session?.user?.lastLoginAt && (
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(session.user.lastLoginAt)}
            </div>
          )}
        </div>

        {isAdmin && !isCollapsed && (
          <Link
            href="/dashboard/settings/repositories"
            className="flex items-center gap-3 p-3 rounded-lg border border-dashed border-primary/30 hover:border-primary hover:bg-primary/5 transition-all group mb-3 animate-slide-in"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-sm">
              <FolderGit className="h-4 w-4" />
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="text-xs font-semibold truncate">Quick Connect</div>
              <div className="text-[10px] text-muted-foreground truncate">Add repository</div>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}

