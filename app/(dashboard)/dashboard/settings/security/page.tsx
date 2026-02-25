import { AuditLogViewer } from '@/components/admin/audit-log-viewer';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Lock, Key, Eye } from 'lucide-react';

export default async function SecuritySettingsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/auth/signin');
  }

  const userRole = session.currentTenant?.role;
  if (userRole !== 'ORG_ADMIN') {
    redirect('/dashboard');
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Security Overview</CardTitle>
          <CardDescription>
            Monitor and control security settings for your organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-start gap-3 p-3 border rounded-lg">
              <Lock className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <div className="font-medium">Encryption</div>
                <div className="text-sm text-muted-foreground">AES-256-GCM enabled</div>
                <Badge variant="outline" className="mt-1">Active</Badge>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 border rounded-lg">
              <Key className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <div className="font-medium">Key Rotation</div>
                <div className="text-sm text-muted-foreground">Last rotated: Never</div>
                <Badge variant="outline" className="mt-1">Enabled</Badge>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 border rounded-lg">
              <Eye className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <div className="font-medium">Audit Logging</div>
                <div className="text-sm text-muted-foreground">All actions tracked</div>
                <Badge variant="outline" className="mt-1">Active</Badge>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 border rounded-lg">
              <Shield className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <div className="font-medium">Rate Limiting</div>
                <div className="text-sm text-muted-foreground">Protected endpoints</div>
                <Badge variant="outline" className="mt-1">Active</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <AuditLogViewer />
    </div>
  );
}

