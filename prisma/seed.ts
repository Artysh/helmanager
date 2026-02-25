import { PrismaClient, Plan, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'sentralops' },
    update: {},
    create: {
      name: 'Sentralops',
      slug: 'sentralops',
      region: 'us-east-1',
      plan: Plan.TEAM,
      verifiedDomains: ['sentralops.com'],
      featureFlags: {},
      metadata: {},
    },
  });

  console.log('✅ Created tenant:', tenant.name);

  // Create demo users
  const hashedPassword = await bcrypt.hash('password123', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@sentralops.com' },
    update: {},
    create: {
      email: 'admin@sentralops.com',
      name: 'Admin User',
      password: hashedPassword,
      emailVerified: new Date(),
    },
  });

  const editorUser = await prisma.user.upsert({
    where: { email: 'editor@sentralops.com' },
    update: {},
    create: {
      email: 'editor@sentralops.com',
      name: 'Editor User',
      password: hashedPassword,
      emailVerified: new Date(),
    },
  });

  const viewerUser = await prisma.user.upsert({
    where: { email: 'viewer@sentralops.com' },
    update: {},
    create: {
      email: 'viewer@sentralops.com',
      name: 'Viewer User',
      password: hashedPassword,
      emailVerified: new Date(),
    },
  });

  console.log('✅ Created users');

  // Create memberships
  await prisma.membership.upsert({
    where: {
      tenantId_userId: {
        tenantId: tenant.id,
        userId: adminUser.id,
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      userId: adminUser.id,
      role: Role.ORG_ADMIN,
    },
  });

  await prisma.membership.upsert({
    where: {
      tenantId_userId: {
        tenantId: tenant.id,
        userId: editorUser.id,
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      userId: editorUser.id,
      role: Role.EDITOR,
    },
  });

  await prisma.membership.upsert({
    where: {
      tenantId_userId: {
        tenantId: tenant.id,
        userId: viewerUser.id,
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      userId: viewerUser.id,
      role: Role.VIEWER,
    },
  });

  console.log('✅ Created memberships');

  // Create feature flags
  await prisma.featureFlag.upsert({
    where: { key: 'saml_sso' },
    update: {},
    create: {
      key: 'saml_sso',
      name: 'SAML SSO',
      description: 'Enable SAML single sign-on',
      enabled: false,
      rolloutPercentage: 0,
      plans: [Plan.ENTERPRISE],
    },
  });

  await prisma.featureFlag.upsert({
    where: { key: 'scim_provisioning' },
    update: {},
    create: {
      key: 'scim_provisioning',
      name: 'SCIM Provisioning',
      description: 'Enable SCIM user provisioning',
      enabled: false,
      rolloutPercentage: 0,
      plans: [Plan.ENTERPRISE],
    },
  });

  console.log('✅ Created feature flags');

  console.log('🎉 Seeding complete!');
  console.log('');
  console.log('Demo credentials:');
  console.log('  Admin: admin@sentralops.com / password123');
  console.log('  Editor: editor@sentralops.com / password123');
  console.log('  Viewer: viewer@sentralops.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

