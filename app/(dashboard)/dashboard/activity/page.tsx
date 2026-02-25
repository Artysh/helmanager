import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ActivityFeed } from '@/components/dashboard/activity-feed';
import { Activity as ActivityIcon } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const dynamic = 'force-dynamic';

export default async function ActivityPage() {
  const session = await getServerSession(authOptions);
  const tenantId = session?.currentTenant?.id;

  if (!tenantId) {
    return <div>No tenant selected</div>;
  }

  // Fetch all activities
  const allActivities = await prisma.auditLog.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      action: true,
      actorId: true,
      targetType: true,
      targetId: true,
      metadata: true,
      createdAt: true,
      actor: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  // Transform activities
  const transformedActivities = allActivities.map((activity) => ({
    id: activity.id,
    action: activity.action,
    actorId: activity.actorId,
    actorName: activity.actor?.name || activity.actor?.email || 'System',
    targetType: activity.targetType,
    targetId: activity.targetId,
    metadata: activity.metadata as any,
    createdAt: activity.createdAt,
  }));

  // Filter activities by type
  const fileActivities = transformedActivities.filter(a => 
    a.action.includes('file') || a.action.includes('commit')
  );
  const repoActivities = transformedActivities.filter(a => 
    a.action.includes('repo') || a.action.includes('sync') || a.action.includes('index')
  );
  const userActivities = transformedActivities.filter(a => 
    a.action.includes('user') || a.action.includes('settings') || a.action.includes('branding')
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
          Activity Log
        </h1>
        <p className="text-muted-foreground mt-2">
          Track all changes, commits, and system events
        </p>
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 lg:w-[600px]">
          <TabsTrigger value="all">
            All ({transformedActivities.length})
          </TabsTrigger>
          <TabsTrigger value="files">
            Files ({fileActivities.length})
          </TabsTrigger>
          <TabsTrigger value="repos">
            Repositories ({repoActivities.length})
          </TabsTrigger>
          <TabsTrigger value="users">
            Users ({userActivities.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ActivityIcon className="h-5 w-5" />
                All Activity
              </CardTitle>
              <CardDescription>
                Complete activity history across the platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityFeed activities={transformedActivities} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="files" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>File Activity</CardTitle>
              <CardDescription>
                File edits, commits, and validation events
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityFeed activities={fileActivities} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="repos" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Repository Activity</CardTitle>
              <CardDescription>
                Repository syncs, indexing, and connection events
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityFeed activities={repoActivities} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Activity</CardTitle>
              <CardDescription>
                User management and settings changes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityFeed activities={userActivities} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

