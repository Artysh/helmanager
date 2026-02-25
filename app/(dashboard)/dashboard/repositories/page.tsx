import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FolderGit, Plus } from 'lucide-react';
import Link from 'next/link';
import { RepoCard } from '@/components/dashboard/repo-card';

export default async function RepositoriesPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.currentTenant?.role === 'ORG_ADMIN';
  const tenantId = session?.currentTenant?.id;

  let repositories = [];
  if (tenantId) {
    repositories = await prisma.repository.findMany({
      where: { tenantId },
      include: {
        credential: {
          select: {
            id: true,
            label: true,
            type: true,
          },
        },
        _count: {
          select: {
            fileIndexes: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-400 via-blue-500 to-purple-500 bg-clip-text text-transparent">
            Repositories
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your connected GitHub repositories and indexed files
          </p>
        </div>
        {isAdmin && (
          <Link href="/dashboard/settings/repositories">
            <Button className="gradient-blue shadow-glow">
              <Plus className="mr-2 h-4 w-4" />
              Connect Repository
            </Button>
          </Link>
        )}
      </div>

      {repositories.length === 0 ? (
        <Card className="card-hover border-blue-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderGit className="h-5 w-5 text-primary" />
              Connected Repositories
            </CardTitle>
            <CardDescription>
              All repositories connected to your organization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12 border-2 border-dashed border-primary/30 rounded-xl bg-gradient-to-br from-blue-500/5 to-purple-500/5">
              <div className="rounded-full bg-muted/50 p-6 w-fit mx-auto mb-4">
                <FolderGit className="h-12 w-12 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No repositories yet</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                Connect your first GitHub repository to start managing Helm charts and Kubernetes manifests
              </p>
              {isAdmin && (
                <Link href="/dashboard/settings/repositories">
                  <Button className="gradient-blue shadow-glow">
                    <Plus className="mr-2 h-4 w-4" />
                    Connect Your First Repository
                  </Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {repositories.map((repo) => (
            <RepoCard key={repo.id} repo={repo} />
          ))}
        </div>
      )}
    </div>
  );
}

