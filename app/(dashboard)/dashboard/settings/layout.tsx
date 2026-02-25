'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Building2,
  Palette,
  Key,
  Users,
  Shield,
  Bell,
  Settings as SettingsIcon,
} from 'lucide-react';

const settingsNav = [
  {
    title: 'General',
    href: '/dashboard/settings',
    icon: SettingsIcon,
    description: 'Organization name and basic settings',
  },
  {
    title: 'Branding',
    href: '/dashboard/settings/branding',
    icon: Palette,
    description: 'Logo, colors, and appearance',
  },
  {
    title: 'Credentials',
    href: '/dashboard/settings/credentials',
    icon: Key,
    description: 'GitHub tokens and API keys',
  },
  {
    title: 'Repositories',
    href: '/dashboard/settings/repositories',
    icon: Building2,
    description: 'Connected GitHub repositories',
  },
  {
    title: 'Team',
    href: '/dashboard/settings/team',
    icon: Users,
    description: 'Members, roles, and invitations',
  },
  {
    title: 'Security',
    href: '/dashboard/settings/security',
    icon: Shield,
    description: 'Audit logs and security settings',
  },
  {
    title: 'Notifications',
    href: '/dashboard/settings/notifications',
    icon: Bell,
    description: 'Email and webhook notifications',
  },
];

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-2">
          Manage your organization settings and preferences
        </p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Navigation */}
        <aside className="w-64 shrink-0">
          <nav className="space-y-1">
            {settingsNav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors group',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-accent hover:text-accent-foreground'
                  )}
                >
                  <Icon className={cn('h-5 w-5 shrink-0 mt-0.5', isActive ? '' : 'text-muted-foreground')} />
                  <div className="flex-1">
                    <div className="font-medium">{item.title}</div>
                    <div className={cn(
                      'text-xs mt-0.5',
                      isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'
                    )}>
                      {item.description}
                    </div>
                  </div>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {children}
        </div>
      </div>
    </div>
  );
}

