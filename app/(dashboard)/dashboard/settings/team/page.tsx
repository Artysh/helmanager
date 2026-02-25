import { UserManagement } from '@/components/admin/user-management';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { redirect } from 'next/navigation';

export default async function TeamSettingsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/auth/signin');
  }

  const userRole = session.currentTenant?.role;
  if (userRole !== 'ORG_ADMIN') {
    redirect('/dashboard');
  }

  return <UserManagement />;
}

