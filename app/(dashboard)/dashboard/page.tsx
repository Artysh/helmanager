import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { FileCode, GitBranch, Activity, Shield } from 'lucide-react';
import { DraggableDashboard } from '@/components/dashboard/draggable-dashboard';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const tenantId = session?.currentTenant?.id;
  const userName = session?.user?.name || session?.user?.email?.split('@')[0] || 'there';
  const isAdmin = session?.currentTenant?.role === 'ORG_ADMIN';

  if (!tenantId) {
    return <div>No tenant selected</div>;
  }

  // Fetch dashboard stats
  const [reposCount, filesCount, validFilesCount, invalidFilesCount, recentRepos, invalidFiles] = await Promise.all([
    prisma.repository.count({ where: { tenantId } }),
    prisma.fileIndex.count({ where: { tenantId } }),
    prisma.fileIndex.count({ where: { tenantId, validationStatus: 'valid' } }),
    prisma.fileIndex.count({ where: { tenantId, validationStatus: 'invalid' } }),
    prisma.repository.findMany({
      where: { tenantId },
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        lastIndexedAt: true,
        indexStatus: true,
      },
    }),
    prisma.fileIndex.findMany({
      where: { 
        tenantId,
        validationStatus: 'invalid'
      },
      take: 10,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        path: true,
        validationErrors: true,
        repository: {
          select: {
            fullName: true,
          }
        }
      },
    }),
  ]);

  // Get latest commits/changes (from audit logs for file edits)
  const recentChanges = await prisma.auditLog.count({
    where: {
      tenantId,
      action: { in: ['file.commit', 'file.update', 'file.create'] },
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    }
  });

  const stats = [
    {
      title: 'Repositories',
      value: reposCount,
      description: reposCount === 0 ? 'No repositories connected yet' : 'Connected repositories',
      icon: 'GitBranch',
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/20',
    },
    {
      title: 'Files Indexed',
      value: filesCount,
      description: 'YAML/Helm files tracked',
      icon: 'FileCode',
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
    },
    {
      title: 'Changes (24h)',
      value: recentChanges,
      description: 'Files edited today',
      icon: 'Activity',
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/20',
    },
    {
      title: 'Your Role',
      value: isAdmin ? 'Admin' : session?.currentTenant?.role === 'EDITOR' ? 'Editor' : 'Viewer',
      description: `${isAdmin ? 'Admin' : session?.currentTenant?.role === 'EDITOR' ? 'Editor' : 'Viewer'} access`,
      icon: 'Shield',
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/20',
      isText: true,
    },
  ];

  // Fetch recent activity from audit logs
  const recentActivities = await prisma.auditLog.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    take: 8,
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
  const transformedActivities = recentActivities.map((activity) => ({
    id: activity.id,
    action: activity.action,
    actorId: activity.actorId,
    actorName: activity.actor?.name || activity.actor?.email || 'System',
    targetType: activity.targetType,
    targetId: activity.targetId,
    metadata: activity.metadata as any,
    createdAt: activity.createdAt,
  }));

  const isNewUser = reposCount === 0 && filesCount === 0;

  return (
    <DraggableDashboard
      userName={userName}
      isNewUser={isNewUser}
      stats={stats}
      activities={transformedActivities}
      recentRepos={recentRepos}
      isAdmin={isAdmin}
      reposCount={reposCount}
      filesCount={filesCount}
      validFilesCount={validFilesCount}
      invalidFilesCount={invalidFilesCount}
      invalidFiles={invalidFiles.map(f => ({
        id: f.id,
        path: f.path,
        errors: f.validationErrors,
        repoName: f.repository?.fullName || 'Unknown',
      }))}
      recentChanges={recentChanges}
    />
  );
}

