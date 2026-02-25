# Getting Started with Helmanager

Welcome to Helmanager! This guide will help you get the application running locally and understand the project structure.

## Prerequisites

- **Node.js 20 LTS** or higher
- **PostgreSQL 15+** 
- **Redis 7+**
- **GitHub Account** (for OAuth)
- **Git**

## Quick Start (5 minutes)

### 1. Clone and Install

```bash
git clone https://github.com/yourusername/helmanager.git
cd helmanager
npm install
```

### 2. Start Database Services

Using Docker (easiest):
```bash
docker-compose up -d postgres redis
```

Or manually install PostgreSQL and Redis.

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and set:
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `NEXTAUTH_SECRET` - Generate with: `openssl rand -base64 32`
- `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` - From GitHub OAuth App

### 4. Run Migrations & Seed

```bash
npx prisma generate
npx prisma migrate dev
npm run db:seed
```

### 5. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 6. Sign In

Use one of the demo accounts:
- **Admin**: admin@sentralops.com / password123
- **Editor**: editor@sentralops.com / password123
- **Viewer**: viewer@sentralops.com / password123

## Project Structure

```
helmanager/
├── app/                      # Next.js App Router
│   ├── (auth)/              # Authentication pages
│   │   └── signin/          # Sign-in page
│   ├── (dashboard)/         # Protected dashboard
│   │   ├── layout.tsx       # Dashboard layout
│   │   ├── dashboard/       # Main dashboard
│   │   ├── inventory/       # File inventory
│   │   ├── repositories/    # Repo management
│   │   ├── jobs/           # Background jobs
│   │   ├── team/           # Team management
│   │   ├── policies/       # Access policies
│   │   ├── billing/        # Billing & plans
│   │   └── settings/       # Settings
│   ├── api/                # API routes
│   │   ├── auth/           # NextAuth
│   │   ├── tenants/        # Tenant operations
│   │   ├── repos/          # Repository operations
│   │   ├── files/          # File operations
│   │   ├── git/            # Git operations
│   │   ├── admin/          # Admin operations
│   │   └── billing/        # Billing operations
│   ├── globals.css         # Global styles
│   └── layout.tsx          # Root layout
│
├── components/             # React components
│   ├── ui/                # shadcn/ui components
│   ├── dashboard/         # Dashboard components
│   ├── inventory/         # Inventory components
│   └── theme-provider.tsx # Theme provider
│
├── lib/                   # Shared libraries
│   ├── auth/             # Auth configuration
│   ├── github/           # GitHub client
│   ├── rbac/             # RBAC & permissions
│   ├── security/         # Encryption, rate limiting
│   ├── yaml/             # YAML parsing & validation
│   ├── logger.ts         # Structured logging
│   ├── prisma.ts         # Prisma client
│   ├── redis.ts          # Redis client
│   └── utils.ts          # Utilities
│
├── jobs/                  # Background jobs
│   ├── worker.ts         # Job worker
│   ├── queue.ts          # Job queue
│   └── processors/       # Job processors
│       ├── repo-scan.ts  # Repository indexer
│       ├── file-validation.ts # File validator
│       └── webhook.ts    # Webhook handler
│
├── prisma/               # Database
│   ├── schema.prisma    # Prisma schema
│   └── seed.ts          # Seed data
│
├── public/              # Static assets
│   ├── logo-helmanager.svg
│   └── favicon.ico
│
├── docs/                # Documentation
│   ├── ARCHITECTURE.md  # System architecture
│   ├── SECURITY.md      # Security practices
│   ├── COMPLIANCE.md    # Compliance framework
│   └── OPERATIONS.md    # Operations runbook
│
├── helm/                # Kubernetes Helm charts
│   └── helmanager/     # Helmanager chart
│
├── deploy/             # Deployment
│   └── terraform/      # Infrastructure as Code
│
├── .github/            # GitHub
│   └── workflows/      # CI/CD pipelines
│
├── licenses/           # Legal documents
│   └── DPA.md         # Data Processing Agreement
│
└── README.md          # Main documentation
```

## Key Files

| File | Purpose |
|------|---------|
| `package.json` | Dependencies and scripts |
| `tsconfig.json` | TypeScript configuration |
| `next.config.js` | Next.js configuration |
| `tailwind.config.ts` | Tailwind CSS configuration |
| `prisma/schema.prisma` | Database schema |
| `.env.example` | Environment variable template |
| `docker-compose.yml` | Local development services |
| `Dockerfile` | Production container image |

## Development Workflow

### Running the Application

```bash
# Development mode (hot reload)
npm run dev

# Production build
npm run build
npm start

# Run linter
npm run lint

# Type check
npm run type-check

# Run tests
npm test

# Run E2E tests
npm run test:e2e
```

### Background Worker

In a separate terminal:
```bash
npm run jobs:worker
```

### Database Operations

```bash
# Generate Prisma client
npx prisma generate

# Create migration
npx prisma migrate dev --name <name>

# Apply migrations
npx prisma migrate deploy

# Reset database (dev only)
npx prisma migrate reset

# Open Prisma Studio
npm run db:studio
```

## Creating a GitHub OAuth App

1. Go to GitHub Settings → Developer settings → OAuth Apps
2. Click "New OAuth App"
3. Fill in:
   - Application name: `Helmanager Local`
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
4. Copy Client ID and Client Secret to `.env`

## Creating a GitHub App (Optional)

For repository access:

1. Go to GitHub Settings → Developer settings → GitHub Apps
2. Click "New GitHub App"
3. Configure:
   - Name: `Helmanager Local`
   - Homepage URL: `http://localhost:3000`
   - Webhook: Uncheck "Active"
   - Permissions:
     - Repository: Contents (Read & Write)
     - Repository: Metadata (Read)
     - Repository: Pull requests (Read & Write)
4. Install the app on your test repositories
5. Note App ID and generate private key
6. Add to `.env`:
   ```
   GITHUB_APP_ID=your-app-id
   GITHUB_PRIVATE_KEY=base64-encoded-private-key
   ```

## Common Tasks

### Connect a Repository

1. Sign in to Helmanager
2. Go to Repositories
3. Click "Connect Repository"
4. Enter GitHub owner/repo
5. Select credential
6. Click "Connect"
7. Wait for indexing to complete

### View Indexed Files

1. Go to Inventory
2. Browse or search files
3. Click a file to view details
4. Use filters to narrow down

### Edit a File

1. Open file from Inventory
2. Click "Edit" tab
3. Make changes
4. Preview diff
5. Commit or create PR

## Troubleshooting

### Database Connection Failed

- Check PostgreSQL is running: `docker-compose ps`
- Verify `DATABASE_URL` in `.env`
- Check PostgreSQL logs: `docker-compose logs postgres`

### Redis Connection Failed

- Check Redis is running: `docker-compose ps`
- Verify `REDIS_URL` in `.env`
- Check Redis logs: `docker-compose logs redis`

### GitHub OAuth Not Working

- Verify GitHub OAuth App callback URL matches `.env`
- Check `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`
- Ensure you're using `http://localhost:3000` (not `127.0.0.1`)

### Background Jobs Not Processing

- Start the worker: `npm run jobs:worker`
- Check Redis connection
- Check worker logs for errors

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>
```

## Next Steps

- 📖 Read the [Architecture](./docs/ARCHITECTURE.md) documentation
- 🔒 Review [Security](./docs/SECURITY.md) best practices
- 🚀 Learn about [Deployment](./docs/OPERATIONS.md)
- 🤝 Check out [Contributing](./docs/CONTRIBUTING.md) guidelines

## Getting Help

- **Documentation**: See `/docs` directory
- **Issues**: [GitHub Issues](https://github.com/yourusername/helmanager/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/helmanager/discussions)

## What's Next?

Now that you have Helmanager running locally:

1. **Explore the UI** - Browse the dashboard, inventory, and settings
2. **Connect a Test Repo** - Add a GitHub repository with YAML files
3. **View Indexed Files** - See how files are classified and validated
4. **Try Editing** - Make changes to a file and see the diff
5. **Check Audit Logs** - See all actions tracked
6. **Test RBAC** - Try different user roles (admin, editor, viewer)

Welcome to Helmanager! 🚀

