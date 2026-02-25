import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, UserPlus } from 'lucide-react';
import Link from 'next/link';

export default async function TeamPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.currentTenant?.role === 'ORG_ADMIN';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Team</h1>
          <p className="text-muted-foreground mt-2">
            Manage team members and permissions
          </p>
        </div>
        {isAdmin && (
          <Link href="/dashboard/settings/team">
            <Button>
              <UserPlus className="mr-2 h-4 w-4" />
              Manage Team
            </Button>
          </Link>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Team Members
          </CardTitle>
          <CardDescription>
            View and manage your organization's team members
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Team management available in Settings</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Manage users, roles, and invitations from the Admin Settings panel
            </p>
            {isAdmin && (
              <Link href="/dashboard/settings/team">
                <Button>
                  Go to Team Settings →
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

