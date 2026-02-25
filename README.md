<p align="center">
  <img src="./public/logo-helmanager.svg" alt="Helmanager Logo" width="100">
</p>

<h1 align="center">Helmanager</h1>
<h3 align="center">Open Source Kubernetes Manifest Management Platform</h3>

<p align="center">
  <em>Intelligent YAML editing, real-time validation, and seamless GitHub integration</em>
</p>

<p align="center">
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square" alt="License: MIT"/></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"/></a>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js"/></a>

</p>

<p align="center">
  <a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker"/></a>
  <a href="https://kubernetes.io/"><img src="https://img.shields.io/badge/Kubernetes-326CE5?style=flat-square&logo=kubernetes&logoColor=white" alt="Kubernetes"/></a>
  <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-316192?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL"/></a>
  <a href="https://redis.io/"><img src="https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis"/></a>
  <!-- <img src="https://img.shields.io/github/stars/yourusername/helmanager?style=flat-square" alt="GitHub Stars"/>
  <img src="https://img.shields.io/github/forks/yourusername/helmanager?style=flat-square" alt="GitHub Forks"/> -->
</p>

<br>

---

## 🌟 About

Helmanager is an **open-source, multi-tenant platform** that makes Kubernetes manifest management accessible to everyone. Whether you're a DevOps engineer managing hundreds of clusters or a developer taking your first steps with Kubernetes, Helmanager provides intelligent tools to discover, validate, and edit Helm charts and YAML manifests with confidence.

**Built with ❤️ by developers, for developers.** We believe managing Kubernetes shouldn't require YAML expertise - that's why we built a smart editor that transforms complex manifests into intuitive forms.

### 🎯 Why Helmanager?

<table>
<tr>
<td width="33%" align="center">
  <h3>🧠 Smart Editing</h3>
  <p>No YAML expertise required. Form-based editor transforms complex manifests into intuitive fields.</p>
</td>
<td width="33%" align="center">
  <h3>🔍 Auto Discovery</h3>
  <p>Automatically scans and classifies all YAML files in your GitHub repositories.</p>
</td>
<td width="33%" align="center">
  <h3>🔐 Enterprise Ready</h3>
  <p>Multi-tenancy, RBAC, encryption, and comprehensive audit trails built-in.</p>
</td>
</tr>
<tr>
<td width="33%" align="center">
  <h3>✅ Safe Changes</h3>
  <p>Built-in validation catches errors before they reach production.</p>
</td>
<td width="33%" align="center">
  <h3>🔄 GitOps Native</h3>
  <p>Full Git workflow integration with branch protection detection.</p>
</td>
<td width="33%" align="center">
  <h3>🎨 Beautiful UI</h3>
  <p>Modern, intuitive interface with dark mode and smooth animations.</p>
</td>
</tr>
</table>

---

## 📑 Table of Contents

<table>
<tr>
<td width="50%" valign="top">

**Getting Started**
- [✨ Features](#features)
- [🖼️ Screenshots](#screenshots)
- [🚀 Quick Start](#quick-start)
- [🐳 Docker Deployment](#docker-deployment)
- [☸️ Kubernetes Deployment](#kubernetes-deployment)

</td>
<td width="50%" valign="top">

**Documentation & Support**
- [📚 Documentation](#documentation)
- [🏗️ Architecture](#architecture)
- [🔒 Security](#security)
- [🤝 Contributing](#contributing)
- [🆘 Support](#support)

</td>
</tr>
</table>

---

## <a id="features"></a>✨ Features

### 🧠 Smart YAML Editor
Transform intimidating YAML editing into a pleasant experience:
- **Form-Based Editing** - Edit values without touching YAML structure
- **Type-Safe Inputs** - Automatic validation for numbers, booleans, arrays
- **Visual Hierarchy** - Expandable sections with clear parent-child relationships
- **Multi-Document Support** - Handle complex YAML files with ease
- **Three Editing Modes** - Smart Editor, Raw YAML, and Compare Changes

### 🔍 Intelligent Discovery & Classification
- Automatic repository scanning and YAML indexing
- Smart classification (Helm Charts, Kustomize, ArgoCD, K8s resources)
- Path-based organization matching GitHub structure
- Real-time sync status and validation indicators

### ✅ Validation & Safety
- Built-in YAML syntax validation
- Helm chart schema validation
- Kubernetes manifest validation
- Pre-commit diff view for reviewing changes
- Branch protection detection

### 📊 Activity Tracking & Audit
- Complete audit trail of all operations
- Real-time activity feed with filtering
- Detailed metadata for every action
- Exportable audit logs (CSV/JSON)
- Compliance-ready audit records

### 🏢 Multi-Tenancy & Access Control
- **PostgreSQL Row Level Security** - Complete data isolation
- **Flexible RBAC** - Org Admin, Editor, and Viewer roles
- **Policy Engine** - Fine-grained access control by repo, path, resource kind
- **SSO Integration** - GitHub OAuth, SAML, OIDC support
- **SCIM Provisioning** - Automated user lifecycle management

### 🎨 Modern User Experience
- **Draggable Dashboard** - Personalize your workspace layout
- **Enhanced Navigation** - Collapsible sidebar with user info
- **Grouped Inventory** - Tree view matching GitHub structure
- **Dark Mode First** - Beautiful UI with optional light theme
- **Keyboard Shortcuts** - Fast navigation (Cmd/Ctrl+S to save)
- **Fully Responsive** - Works perfectly on all screen sizes

### ⚡ Developer Experience
- Monaco-based editor with IntelliSense
- Real-time validation feedback
- Background job processing
- Redis-powered caching
- Complete Git workflow integration
- Webhook support for auto-indexing

---

## <a id="screenshots"></a>🖼️ Screenshots

<div align="center">

### Custom Login 
<img src="./media/login.png" alt="Dashboard Overview" width="100%" />

*Personalized login screen to make your experience smooth from the first moments*

---

### Dashboard Overview
<img src="./media/dashboard-1.png" alt="Dashboard Overview" width="100%" />

*Personalized dashboard with draggable widgets, activity feed, and quick actions*

---

### Repository Management
<img src="./media/repositories.png" alt="Repository Management" width="100%" />

*Easy repository connection and management with GitHub integration*

---

### Repository Inventory
<img src="./media/inventory.png" alt="Repository Inventory" width="100%" />

*Tree view of all YAML files with smart classification and real-time validation*

---

### Smart YAML Editor
<img src="./media/file-editor.png" alt="Smart YAML Editor" width="100%" />

*Form-based editing transforms complex YAML into intuitive fields - no YAML expertise required*

---

### Diff Comparison
<img src="./media/compare-changes.png" alt="Diff Comparison View" width="100%" />

*Side-by-side diff view before committing changes to ensure accuracy*

---

### Activity & Audit Logs
<img src="./media/activity-log.png" alt="Activity Logs" width="100%" />

*Complete audit trail with filtering, search, and export capabilities*

---

### GitHub Credentials
<img src="./media/github-credential-management.png" alt="GitHub Credentials" width="100%" />

*Secure GitHub credential management with encryption*

</div>

---

## <a id="quick-start"></a>🚀 Quick Start

Get started with Helmanager in minutes! Choose your preferred setup method below.

### 🐳 Option 1: Docker (Recommended for Quick Start)

The fastest way to get Helmanager running with all dependencies:

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/helmanager.git
cd helmanager

# 2. Copy environment file
cp .env.example .env

# 3. Start all services
make up

# That's it! 🎉
# Access at http://localhost:3000
```

**What happens automatically:**
- ✅ Cleans up any conflicting old containers
- ✅ Starts PostgreSQL and Redis
- ✅ Runs database migrations
- ✅ Seeds demo users with credentials
- ✅ Starts the Next.js application
- ✅ Starts the background worker

**Demo credentials will be displayed in the terminal output:**

<div align="center">
<img src="./media/demo-credentials.png" alt="Demo Credentials" width="600" />
</div>

**Useful Make commands:**
```bash
make up        # Start all services
make down      # Stop all services
make logs      # View logs
make dev       # Start with logs visible
make restart   # Restart services
make clean     # Clean up everything (including volumes)
make help      # See all available commands
```

> **💡 Note:** No need to manually configure credentials - the Docker setup handles everything for you!

### 💻 Option 2: Local Development (Without Docker)

Perfect for contributors and developers who want full control:

#### Prerequisites

- **Node.js 20+** - [Download](https://nodejs.org/)
- **pnpm 10+** - Install with `npm install -g pnpm`
- **PostgreSQL 16+** - [Download](https://www.postgresql.org/download/)
- **Redis 7+** - [Download](https://redis.io/download/)

#### Setup Steps

```bash
# 1. Clone and install
git clone https://github.com/yourusername/helmanager.git
cd helmanager
pnpm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your database credentials
# Generate secrets: openssl rand -base64 32

# 3. Setup database (if using local PostgreSQL/Redis)
# Option A: Using Docker for databases only
docker run -d --name helmanager-postgres -p 5432:5432 \
  -e POSTGRES_USER=helmanager \
  -e POSTGRES_PASSWORD=helmanager \
  -e POSTGRES_DB=helmanager \
  postgres:16-alpine

docker run -d --name helmanager-redis -p 6379:6379 \
  redis:7-alpine

# Option B: Using Homebrew (macOS)
brew install postgresql@16 redis
brew services start postgresql@16
brew services start redis

# 4. Run migrations and seed
pnpm exec prisma migrate dev
pnpm exec prisma generate
pnpm run db:seed

# 5. Start development servers
# Terminal 1: Next.js app
pnpm dev

# Terminal 2: Background worker (open new terminal)
pnpm run jobs:worker
```

**Access at:** http://localhost:3000

> **💡 For GitHub integration:** Follow the [GitHub OAuth Setup Guide](./docs/GITHUB_OAUTH_SETUP.md)

---

### 🔧 Troubleshooting

**Container conflicts?** Run `make clean && make up` to start fresh.

**View logs:** Use `make logs` to see real-time output from all services.

**Reset database:** Use `make clean` to remove volumes, then `make up` to recreate.

For more troubleshooting help, see [Troubleshooting Guide](./docs/TROUBLESHOOTING.md).

---

## <a id="kubernetes-deployment"></a>☸️ Kubernetes Deployment

Deploy Helmanager to your Kubernetes cluster using our Helm chart.

### Using Helm

```bash
# 1. Add the Helm chart (local)
helm install helmanager ./helm/helmanager \
  --set image.tag=latest \
  --set postgresql.enabled=true \
  --set redis.enabled=true

# 2. Or customize with your values
helm install helmanager ./helm/helmanager -f my-values.yaml
```

### Example values.yaml

```yaml
replicaCount: 3

image:
  repository: your-registry/helmanager
  tag: "1.0.0"

ingress:
  enabled: true
  className: nginx
  hosts:
    - host: helmanager.yourdomain.com
      paths:
        - path: /
          pathType: Prefix

postgresql:
  enabled: true
  auth:
    database: helmanager
    username: helmanager

redis:
  enabled: true

autoscaling:
  enabled: true
  minReplicas: 2
  maxReplicas: 10
```

### Production Considerations

- **Secrets Management**: Use external secrets operator or sealed secrets
- **Database**: Use managed PostgreSQL (RDS, Cloud SQL, etc.)
- **Redis**: Use managed Redis for high availability
- **Ingress**: Configure TLS certificates with cert-manager
- **Monitoring**: Enable OpenTelemetry export to your observability platform

For detailed Kubernetes deployment instructions, see [Operations Guide](./docs/OPERATIONS.md).

---

## <a id="documentation"></a>📚 Documentation

### 📖 Core Documentation

- **[Getting Started](./docs/GETTING_STARTED.md)** - Complete setup walkthrough
- **[Architecture](./docs/ARCHITECTURE.md)** - System design and multi-tenancy
- **[Security](./docs/SECURITY.md)** - Security controls and compliance
- **[Operations](./docs/OPERATIONS.md)** - Deployment and maintenance guide

### 🔧 Feature Guides

- **[Smart YAML Editor](./docs/SMART_EDITOR_FEATURE.md)** - Form-based editing guide
- **[Features Overview](./docs/FEATURES_COMPLETED.md)** - All implemented features
- **[GitHub OAuth Setup](./docs/GITHUB_OAUTH_SETUP.md)** - Configure authentication
- **[Repository Indexing](./docs/REPOSITORY_INDEXING_GUIDE.md)** - How indexing works

### 🛠️ Operations & Troubleshooting

- **[Complete Setup Guide](./docs/COMPLETE_SETUP_GUIDE.md)** - Step-by-step instructions
- **[Troubleshooting](./docs/TROUBLESHOOTING.md)** - Common issues and solutions
- **[Testing Guide](./docs/TESTING_GUIDE.md)** - Testing procedures
- **[Compliance](./docs/COMPLIANCE.md)** - SOC 2, GDPR compliance

---

## <a id="architecture"></a>🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Frontend (Next.js)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐│
│  │Dashboard │  │Inventory │  │  Editor  │  │Settings ││
│  └──────────┘  └──────────┘  └──────────┘  └─────────┘│
└────────────────────────┬────────────────────────────────┘
                         │ REST API
┌────────────────────────┴────────────────────────────────┐
│              API Layer (Next.js API Routes)              │
│  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────────┐   │
│  │  Auth  │  │  RBAC  │  │  Zod   │  │  GitHub    │   │
│  └────────┘  └────────┘  └────────┘  └────────────┘   │
└────────────────────────┬────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼────────┐ ┌────▼────┐ ┌────────▼────────┐
│  PostgreSQL    │ │  Redis  │ │    BullMQ       │
│  (Prisma+RLS)  │ │ (Cache) │ │ (Background)    │
└───────┬────────┘ └────┬────┘ └────────┬────────┘
        │               │                │
        └───────────────┴────────────────┘
                        │
                ┌───────▼────────┐
                │   GitHub API   │
                │   (Octokit)    │
                └────────────────┘
```

### Tech Stack

<table>
<tr>
<td><strong>Frontend</strong></td>
<td>Next.js 14 • React 18 • TypeScript • Tailwind CSS • shadcn/ui</td>
</tr>
<tr>
<td><strong>Backend</strong></td>
<td>Next.js API Routes • Prisma • BullMQ • NextAuth.js</td>
</tr>
<tr>
<td><strong>Database</strong></td>
<td>PostgreSQL 16 (Row Level Security) • Redis 7</td>
</tr>
<tr>
<td><strong>Infrastructure</strong></td>
<td>Docker • Kubernetes • Helm • Terraform</td>
</tr>
<tr>
<td><strong>Integrations</strong></td>
<td>GitHub (Octokit) • Stripe • OpenTelemetry</td>
</tr>
</table>

---

## <a id="security"></a>🔒 Security

Helmanager implements **enterprise-grade security**:

- 🔐 **AES-256-GCM encryption** for credentials with envelope encryption
- 🔒 **TLS 1.3** for all connections with HSTS
- 🛡️ **PostgreSQL RLS** for complete tenant isolation
- 👤 **NextAuth** with GitHub OAuth, credentials, SAML/OIDC
- 🎫 **Role-based access control** (RBAC) with granular permissions
- 📝 **Complete audit logging** with tamper-evident hashing
- ⚠️ **Input validation** using Zod schemas
- 🚫 **Rate limiting** per IP, tenant, and user
- 🔍 **Vulnerability scanning** (Trivy, npm audit, OSV Scanner)

See **[Security Documentation](./docs/SECURITY.md)** for details.

---

## <a id="contributing"></a>🤝 Contributing

We **love** contributions from the community! Whether you're a seasoned Kubernetes expert or just learning, your contributions are valuable and welcome! 🙌

Helmanager is built by developers, for developers. We believe in:
- ✨ **Welcoming everyone** - All skill levels are encouraged to contribute
- 🤝 **Helping each other** - No question is too small
- 🎯 **Clear communication** - We value constructive feedback
- 🚀 **Moving fast** - But not breaking things

### 🌟 Ways to Contribute

<table>
<tr>
<td width="33%" align="center">
  <h3>🐛 Fix Bugs</h3>
  <p>Found something broken? Help us fix it!</p>
</td>
<td width="33%" align="center">
  <h3>✨ Add Features</h3>
  <p>Have an idea? Let's make it happen!</p>
</td>
<td width="33%" align="center">
  <h3>📚 Improve Docs</h3>
  <p>Make our docs clearer and more helpful</p>
</td>
</tr>
<tr>
<td width="33%" align="center">
  <h3>🎨 Enhance UI/UX</h3>
  <p>Make the interface more beautiful</p>
</td>
<td width="33%" align="center">
  <h3>🧪 Write Tests</h3>
  <p>Help us maintain quality</p>
</td>
<td width="33%" align="center">
  <h3>💬 Answer Questions</h3>
  <p>Help others in Discussions</p>
</td>
</tr>
</table>

### 🚀 Quick Contribution Guide

```bash
# 1. Fork and clone
git clone https://github.com/yourusername/helmanager.git
cd helmanager

# 2. Create a branch
git checkout -b feature/amazing-feature

# 3. Start development (see Quick Start above)
make up

# 4. Make your changes and test

# 5. Commit your changes
git commit -m 'add amazing feature'

# 6. Push and open a PR
git push origin feature/amazing-feature
```

### 📖 Detailed Contributing Guide

For detailed setup instructions, code style guidelines, and best practices, see our **[Contributing Guide](./docs/CONTRIBUTING.md)**.

### 🆕 First Time Contributors?

Look for issues labeled:
- **`good first issue`** - Perfect for newcomers
- **`help wanted`** - We need community help
- **`documentation`** - Great for learning the codebase

Don't see an issue that fits? **Create a new one** - we're happy to help you get started!

### 🎉 Recognition

We value every contribution! Contributors get:
- ✨ Listed in our contributors section
- 📣 Credited in release notes
- 🎖️ Special Discord role (coming soon)
- 🙏 Our eternal gratitude

**Join us in making Kubernetes management accessible to everyone!** 🚀

---

## 📄 License

Helmanager is open source software licensed under the **[MIT License](LICENSE)**.

```
Copyright (c) 2025
```

**Free to use & modify.**

---

## 🙏 Acknowledgments

Built with these amazing open source projects:

[Next.js](https://nextjs.org/) • [Prisma](https://www.prisma.io/) • [shadcn/ui](https://ui.shadcn.com/) • [Radix UI](https://www.radix-ui.com/) • [Tailwind CSS](https://tailwindcss.com/) • [Monaco Editor](https://microsoft.github.io/monaco-editor/) • [BullMQ](https://docs.bullmq.io/) • [NextAuth.js](https://next-auth.js.org/) • [Octokit](https://github.com/octokit)

**Special thanks to all contributors who help make Helmanager better!** ⭐

---