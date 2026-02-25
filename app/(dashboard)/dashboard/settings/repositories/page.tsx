import { RepoConnections } from '@/components/admin/repo-connections';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { redirect } from 'next/navigation';

export default async function RepositoriesSettingsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/auth/signin');
  }

  const userRole = session.currentTenant?.role;
  if (userRole !== 'ORG_ADMIN') {
    redirect('/dashboard');
  }

  return <RepoConnections />;
}

