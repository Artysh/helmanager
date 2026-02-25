import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/prisma';
import { GroupedInventory } from '@/components/inventory/grouped-inventory';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus } from 'lucide-react';
import Link from 'next/link';

interface SearchParams {
  search?: string;
  tag?: string;
  kind?: string;
}

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await getServerSession(authOptions);
  const tenantId = session?.currentTenant?.id;

  if (!tenantId) {
    return <div>No tenant selected</div>;
  }

  // Build where clause
  const where: any = { tenantId };

  if (searchParams.search) {
    where.path = {
      contains: searchParams.search,
      mode: 'insensitive',
    };
  }

  if (searchParams.tag) {
    where.tags = {
      has: searchParams.tag,
    };
  }

  if (searchParams.kind) {
    where.kind = searchParams.kind;
  }

  // Fetch files
  const files = await prisma.fileIndex.findMany({
    where,
    include: {
      repository: {
        select: {
          id: true,
          name: true,
          owner: true,
        },
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
    take: 100,
  });

  // Get unique tags and kinds for filters
  const allFiles = await prisma.fileIndex.findMany({
    where: { tenantId },
    select: { tags: true, kind: true },
  });

  const allTags = new Set<string>();
  const allKinds = new Set<string>();

  allFiles.forEach((file) => {
    file.tags.forEach((tag) => allTags.add(tag));
    if (file.kind) allKinds.add(file.kind);
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-400 via-blue-500 to-purple-500 bg-clip-text text-transparent">
            Inventory
          </h1>
          <p className="text-muted-foreground mt-2">
            Browse and manage your Kubernetes manifests and Helm charts
          </p>
        </div>
        <Link href="/dashboard/settings/repositories">
          <Button className="gradient-blue shadow-glow">
            <Plus className="mr-2 h-4 w-4" />
            Connect Repository
          </Button>
        </Link>
      </div>

      <GroupedInventory
        files={files}
        availableTags={Array.from(allTags)}
        availableKinds={Array.from(allKinds)}
      />
    </div>
  );
}

