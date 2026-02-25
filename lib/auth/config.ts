import { NextAuthOptions } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import GithubProvider from 'next-auth/providers/github';
import CredentialsProvider from 'next-auth/providers/credentials';
import { prisma } from '../prisma';
import * as bcrypt from 'bcryptjs';
import { logger } from '../logger';

// Build providers array conditionally
const providers = [];

// Only add GitHub provider if credentials are configured
if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  providers.push(
    GithubProvider({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      authorization: {
        params: {
          scope: 'read:user user:email',
        },
      },
    })
  );
}

// Always include credentials provider
providers.push(
  CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
          });

          if (!user || !user.password) {
            logger.warn({ email: credentials.email }, 'User not found or no password set');
            return null;
          }

          const isValid = await bcrypt.compare(credentials.password, user.password);

          if (!isValid) {
            logger.warn({ email: credentials.email }, 'Invalid password');
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
          };
        } catch (error) {
          logger.error({ error }, 'Authorization error');
        return null;
      }
    },
  })
);

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as any,
  providers,
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
      }

      // Store GitHub access token for API calls
      if (account?.provider === 'github' && account.access_token) {
        token.githubAccessToken = account.access_token;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
      }

      // Get user's tenant memberships
      if (token.id) {
        const memberships = await prisma.membership.findMany({
          where: { userId: token.id as string },
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                slug: true,
                plan: true,
              },
            },
          },
        });

        session.tenants = memberships.map((m) => ({
          id: m.tenant.id,
          name: m.tenant.name,
          slug: m.tenant.slug,
          plan: m.tenant.plan,
          role: m.role,
        }));

        // Set default tenant (first one)
        if (memberships.length > 0) {
          session.currentTenant = session.tenants[0];
        }
      }

      return session;
    },
  },
  events: {
    async signIn({ user, account, isNewUser }) {
      logger.info(
        {
          userId: user.id,
          provider: account?.provider,
          isNewUser,
        },
        'User signed in'
      );
    },
    async signOut({ token }) {
      logger.info({ userId: token?.id }, 'User signed out');
    },
  },
  debug: process.env.NODE_ENV === 'development',
};

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
    };
    tenants: Array<{
      id: string;
      name: string;
      slug: string;
      plan: string;
      role: string;
    }>;
    currentTenant?: {
      id: string;
      name: string;
      slug: string;
      plan: string;
      role: string;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    githubAccessToken?: string;
  }
}

