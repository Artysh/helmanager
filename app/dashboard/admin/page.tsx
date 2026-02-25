import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { redirect } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RepoConnections } from '@/components/admin/repo-connections';
import { UserManagement } from '@/components/admin/user-management';
import { AuditLogViewer } from '@/components/admin/audit-log-viewer';

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/auth/signin');
  }

  const userRole = session.currentTenant?.role;

  if (userRole !== 'ORG_ADMIN') {
    redirect('/dashboard');
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Organization Settings</h1>
        <p className="text-muted-foreground mt-2">
          Manage repositories, users, and organization settings
        </p>
      </div>

      <Tabs defaultValue="repos" className="space-y-6">
        <TabsList>
          <TabsTrigger value="repos">Repositories</TabsTrigger>
          <TabsTrigger value="users">Users & Access</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="repos">
          <Suspense fallback={<div>Loading...</div>}>
            <RepoConnections />
          </Suspense>
        </TabsContent>

        <TabsContent value="users">
          <Suspense fallback={<div>Loading...</div>}>
            <UserManagement />
          </Suspense>
        </TabsContent>

        <TabsContent value="audit">
          <Suspense fallback={<div>Loading...</div>}>
            <AuditLogViewer />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}

