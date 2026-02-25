# Helmanager Architecture

This document describes the architecture, design decisions, and technical implementation of Helmanager.

## Table of Contents
- [System Overview](#system-overview)
- [Multi-Tenancy](#multi-tenancy)
- [Data Flow](#data-flow)
- [Components](#components)
- [Security Architecture](#security-architecture)
- [Scalability](#scalability)

## System Overview

Helmanager is a multi-tenant SaaS application built on modern cloud-native principles:

```
┌──────────────────────────────────────────────────────────┐
│                      Frontend (Next.js)                   │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐        │
│  │  Dashboard │  │ Inventory  │  │   Editor   │        │
│  └────────────┘  └────────────┘  └────────────┘        │
└────────────────────────────┬─────────────────────────────┘
                             │ HTTP/JSON
┌────────────────────────────┴─────────────────────────────┐
│                    API Layer (Next.js API Routes)         │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐        │
│  │   Auth     │  │    RBAC    │  │ Validation │        │
│  └────────────┘  └────────────┘  └────────────┘        │
└────────────────────────────┬─────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼────────┐  ┌───────▼────────┐  ┌───────▼────────┐
│   PostgreSQL   │  │     Redis      │  │    BullMQ      │
│   (Prisma)     │  │   (Cache)      │  │   (Jobs)       │
└───────┬────────┘  └───────┬────────┘  └───────┬────────┘
        │                    │                    │
        └────────────────────┴────────────────────┘
                             │
                    ┌────────▼────────┐
                    │   GitHub API    │
                    │   (Octokit)     │
                    └─────────────────┘
```

## Multi-Tenancy

Helmanager uses **Row Level Security (RLS)** at the database layer for tenant isolation.

### Tenancy Model

- **Tenant = Organization**: Each organization is a separate tenant
- **Users can belong to multiple tenants** with different roles
- **Complete data isolation** via PostgreSQL RLS policies

### Implementation

```sql
-- Every table includes tenantId
CREATE TABLE file_indexes (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    -- ... other columns
);

-- RLS policy enforcement
ALTER TABLE file_indexes ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON file_indexes
    USING (tenant_id = current_setting('app.tenant_id'));
```

### Request Flow

1. User authenticates (NextAuth session)
2. Middleware extracts `tenantId` from session
3. Database connection sets `app.tenant_id` parameter
4. RLS policies automatically filter all queries
5. Application code never sees cross-tenant data

### Cache Isolation

All cache keys are prefixed with tenant ID:

```typescript
const cacheKey = `tenant:${tenantId}:repo:${repoId}`;
```

### Object Storage Isolation

S3 buckets use tenant-prefixed paths:

```
s3://helmanager-artifacts/
  ├── tenant-abc123/
  │   ├── exports/
  │   └── artifacts/
  └── tenant-xyz789/
      ├── exports/
      └── artifacts/
```

## Data Flow

### Repository Indexing

```
User connects repo → Job enqueued → Worker scans repo
                                           │
                    ┌──────────────────────┘
                    │
                    ▼
              List all YAML files
                    │
                    ▼
         For each file: fetch content
                    │
                    ▼
              Parse & classify
                    │
                    ▼
              Create/update FileIndex
                    │
                    ▼
              Enqueue validation job
```

### File Edit & Commit

```
User edits file → Frontend validation → API endpoint
                                             │
                    ┌────────────────────────┘
                    │
                    ▼
             Authorization check (RBAC)
                    │
                    ▼
         Parse YAML with CST preservation
                    │
                    ▼
              Apply changes to AST
                    │
                    ▼
        Stringify back (preserves comments)
                    │
                    ▼
         GitHub API: create/update file
                    │
                    ▼
              Audit log entry
                    │
                    ▼
         Invalidate cache → Re-index file
```

## Components

### Frontend (Next.js App Router)

**Technology**: React Server Components + Client Components

**Structure**:
```
app/
  ├── (auth)/           # Auth pages (sign in)
  ├── (dashboard)/      # Protected dashboard pages
  │   ├── layout.tsx    # Dashboard layout with nav
  │   ├── dashboard/    # Main dashboard
  │   ├── inventory/    # File inventory
  │   ├── repositories/ # Repo management
  │   └── settings/     # Settings pages
  ├── api/              # API routes
  │   ├── auth/         # NextAuth
  │   ├── tenants/      # Tenant operations
  │   ├── repos/        # Repository operations
  │   └── files/        # File operations
  └── layout.tsx        # Root layout
```

**Key Features**:
- Server-side rendering for better SEO and initial load
- Client components for interactivity
- React Query for data fetching and caching
- Dark/light theme with next-themes

### API Layer

**Authentication**: NextAuth.js
- GitHub OAuth
- Email/password (bcrypt)
- SAML/OIDC providers (future)

**Authorization**: Custom RBAC
- Role-based permissions matrix
- Policy engine for fine-grained control
- Per-request authorization checks

**Validation**: Zod schemas
- Input validation on all endpoints
- Type-safe request/response handling

### Database (PostgreSQL + Prisma)

**Schema Design**:
- Multi-tenant with `tenantId` on all tables
- Normalized structure with foreign keys
- Indexed for common queries
- RLS policies for security

**Key Tables**:
- `tenants` - Organizations
- `users` - User accounts
- `memberships` - Tenant-user relationships
- `repositories` - Connected GitHub repos
- `file_indexes` - Indexed YAML files
- `jobs` - Background job queue
- `audit_logs` - Complete audit trail

### Cache (Redis)

**Usage**:
- Session storage (NextAuth)
- Rate limiting counters
- Query result caching
- Job queue (BullMQ)

**TTL Strategy**:
- Sessions: 30 days
- Query cache: 5 minutes
- Rate limit windows: 1 minute

### Background Jobs (BullMQ)

**Job Types**:
1. **repo:scan** - Index all YAML files in a repository
2. **file:validate** - Validate a single file
3. **webhook:process** - Process GitHub webhooks
4. **credential:rotate** - Rotate encryption keys
5. **usage:aggregate** - Aggregate billing usage

**Processing**:
- Concurrent: 5 jobs at a time
- Retry strategy: Exponential backoff (3 retries)
- Dead letter queue: Failed jobs retained for 7 days

### GitHub Integration

**GitHub App** (preferred):
- Installation-based authentication
- Fine-grained permissions
- Webhook support
- Better rate limits

**Personal Access Token** (fallback):
- User-provided PAT
- Broader permissions
- Lower rate limits

**Operations**:
- List repositories
- Read file contents
- Create/update files
- Create pull requests
- List commits (history)
- Get branch protection status

## Security Architecture

### Encryption

**At Rest**:
- Database: AWS RDS encryption
- S3: Server-side encryption (SSE-S3)
- Credentials: AES-256-GCM envelope encryption

**In Transit**:
- HTTPS/TLS 1.3 only
- Strict Transport Security (HSTS)
- Certificate pinning

**Key Management**:
- Master keys in AWS KMS
- Automatic key rotation every 90 days
- Separate keys per environment

### Authentication & Authorization

**Authentication**:
- JWT-based sessions (NextAuth)
- Secure, HTTP-only, SameSite cookies
- Session expiry: 30 days

**Authorization**:
- Role-based (Org Admin, Editor, Viewer)
- Per-tenant role assignments
- API-level permission checks
- UI-level conditional rendering

### Audit Logging

Every sensitive operation is logged:
- Who (user ID, IP, user agent)
- What (action type, target resource)
- When (timestamp)
- Where (tenant, resource path)
- Before/after hashes (for edits)

Logs are:
- Immutable (append-only)
- Signed (tamper-evident)
- Exportable (CSV/JSON)
- Retained (7 years for compliance)

## Scalability

### Horizontal Scaling

**Application**:
- Stateless Next.js instances
- Horizontal Pod Autoscaler (HPA)
- Scale based on CPU/memory
- 3-10 replicas typical

**Workers**:
- Independent job worker pods
- Scale independently from web
- 2-5 replicas typical

**Database**:
- RDS Multi-AZ for HA
- Read replicas for read-heavy workloads
- Connection pooling (PgBouncer)

**Cache**:
- Redis cluster mode
- Multi-AZ replication
- Automatic failover

### Performance Optimizations

**Frontend**:
- Next.js App Router (automatic code splitting)
- React Server Components (less JS to client)
- Image optimization
- Font optimization

**Backend**:
- Database query optimization (indexes, query planning)
- Redis caching (5min TTL on queries)
- Background job processing (non-blocking)
- Connection pooling

**Content Delivery**:
- CloudFront CDN for static assets
- Edge caching
- Compression (gzip, brotli)

### Monitoring & Observability

**Metrics**:
- Prometheus exporter
- OpenTelemetry instrumentation
- Custom business metrics

**Logs**:
- Structured JSON logs (Pino)
- Centralized aggregation
- Log levels by environment

**Traces**:
- Distributed tracing (OpenTelemetry)
- Request flow visualization
- Performance bottleneck identification

**Alerts**:
- Error rate thresholds
- Response time SLOs
- Resource utilization
- Job queue depth

---

For operational procedures, see [OPERATIONS.md](./OPERATIONS.md).
For security details, see [SECURITY.md](./SECURITY.md).

