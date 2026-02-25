import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Bell, Mail, Webhook } from 'lucide-react';

export default async function NotificationsSettingsPage() {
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
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Notifications
          </CardTitle>
          <CardDescription>
            Configure email notifications for important events
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <div className="font-medium">Repository Scan Complete</div>
                <div className="text-sm text-muted-foreground">
                  Get notified when repository scans finish
                </div>
              </div>
              <input type="checkbox" className="rounded" disabled />
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <div className="font-medium">Validation Errors</div>
                <div className="text-sm text-muted-foreground">
                  Alert when files have validation errors
                </div>
              </div>
              <input type="checkbox" className="rounded" disabled />
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <div className="font-medium">Team Changes</div>
                <div className="text-sm text-muted-foreground">
                  Notify when team members are added or removed
                </div>
              </div>
              <input type="checkbox" className="rounded" disabled />
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <div className="font-medium">Security Alerts</div>
                <div className="text-sm text-muted-foreground">
                  Important security notifications
                </div>
              </div>
              <input type="checkbox" defaultChecked className="rounded" disabled />
            </div>
          </div>

          <div className="pt-4 border-t">
            <Button disabled>
              Save Email Preferences
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Webhook className="h-5 w-5" />
            Webhook Notifications
          </CardTitle>
          <CardDescription>
            Send events to external services via webhooks
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="webhook-url">Webhook URL</Label>
            <Input
              id="webhook-url"
              placeholder="https://your-service.com/webhooks/helmanager"
              disabled
            />
            <p className="text-xs text-muted-foreground">
              POST requests will be sent to this URL for configured events
            </p>
          </div>

          <div className="space-y-2">
            <Label>Events to Send</Label>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="webhook-repo" className="rounded" disabled />
                <Label htmlFor="webhook-repo" className="font-normal">
                  Repository events (scans, connections)
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="webhook-file" className="rounded" disabled />
                <Label htmlFor="webhook-file" className="font-normal">
                  File events (edits, commits)
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="webhook-team" className="rounded" disabled />
                <Label htmlFor="webhook-team" className="font-normal">
                  Team events (invites, role changes)
                </Label>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <Button disabled>
              Save Webhook Settings
            </Button>
            <p className="text-xs text-muted-foreground mt-2">
              Note: Webhook notifications coming soon
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            In-App Notifications
          </CardTitle>
          <CardDescription>
            Control notifications within the Helmanager interface
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            In-app notification preferences will be available in a future update
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

