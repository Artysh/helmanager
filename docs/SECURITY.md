# Security

Helmanager takes security seriously. This document describes our security practices, controls, and how to report vulnerabilities.

## Reporting a Vulnerability

**Please do not open public GitHub issues for security vulnerabilities.**

Instead, email us at: **security@helmanager.io**

We will respond within 48 hours and work with you to understand and address the issue.

## Security Controls

### 1. Authentication & Authorization

#### Multi-Factor Authentication
- GitHub OAuth (inherits GitHub's MFA)
- Email/password with optional 2FA (future)
- SAML/SSO for enterprise (inherits IdP MFA)

#### Session Management
- JWT-based sessions with NextAuth.js
- Secure, HTTP-only, SameSite=strict cookies
- 30-day session expiry
- Automatic session invalidation on logout

#### Role-Based Access Control (RBAC)
- Three roles: `ORG_ADMIN`, `EDITOR`, `VIEWER`
- Granular permissions per resource type
- Policy engine for fine-grained rules
- API-level enforcement + UI hiding

### 2. Data Protection

#### Encryption at Rest
- **Database**: AWS RDS encryption (AES-256)
- **Credentials**: AES-256-GCM envelope encryption
- **S3 Storage**: Server-side encryption (SSE-S3)
- **Backups**: Encrypted with AWS KMS

#### Encryption in Transit
- **HTTPS Only**: TLS 1.3 (TLS 1.2 minimum)
- **HSTS**: Strict-Transport-Security header
- **Certificate Management**: Automated via cert-manager
- **Internal Communication**: TLS between services

#### Key Management
- Master keys stored in **AWS KMS**
- Data encryption keys (DEK) rotated per operation
- Key rotation every 90 days (automated)
- Separate keys per environment (dev/staging/prod)

#### Secrets Management
- No plaintext secrets in code or config
- Secrets stored in AWS Secrets Manager
- External Secrets Operator for K8s integration
- Automatic rotation for database credentials

### 3. Multi-Tenant Isolation

#### Database Level
- PostgreSQL **Row Level Security (RLS)**
- Every query filtered by `tenant_id`
- Impossible to access cross-tenant data
- Tested with automated security tests

#### Application Level
- Tenant context set on every request
- Middleware validates tenant membership
- API routes verify tenant access
- Cache keys prefixed with tenant ID

#### Storage Level
- S3 bucket paths prefixed with tenant ID
- IAM policies restrict cross-tenant access
- Separate folders per tenant

### 4. Input Validation & Output Encoding

#### Input Validation
- **Zod** schemas for all API inputs
- Type checking at compile time (TypeScript)
- SQL injection: prevented by Prisma (parameterized queries)
- Command injection: no shell execution of user input

#### Output Encoding
- **XSS Prevention**: React auto-escapes by default
- HTML sanitization for user-generated content
- Content Security Policy (CSP) headers
- JSON encoding for API responses

#### File Upload Security
- No direct file uploads (GitHub is source of truth)
- YAML parsing in sandboxed environment
- Size limits on parsed content
- Validation before storage

### 5. Network Security

#### API Security
- **Rate Limiting**: Per-IP, per-tenant, per-user
- **CORS**: Strict origin policies
- **CSRF Protection**: SameSite cookies + CSRF tokens for mutations
- **API Keys**: Encrypted, rotatable, audited

#### SSRF Prevention
- **Allowlist**: Only GitHub API domains
- No user-provided URLs for server-side requests
- URL validation before external calls
- Network policies in Kubernetes

#### DDoS Mitigation
- CloudFront with AWS Shield
- Rate limiting at multiple layers
- Connection limits
- Graceful degradation

### 6. Audit & Monitoring

#### Audit Logging
Every sensitive operation is logged:
- User authentication events
- Resource access (read/write)
- Permission changes
- Credential access
- Data exports

Audit logs include:
- Actor ID, IP, User Agent
- Action type and target resource
- Timestamp
- Before/after state hashes
- Metadata (e.g., Git commit SHA)

#### Security Monitoring
- Failed authentication attempts
- Unusual access patterns
- Privilege escalation attempts
- Rate limit violations
- Error spikes

#### Alerts
- Security events trigger alerts
- Incident response workflow
- 24/7 monitoring (production)

### 7. Application Security

#### Dependency Management
- **npm audit** in CI pipeline
- **OSV Scanner** for vulnerability detection
- Automated dependency updates (Dependabot)
- Review of security advisories

#### Static Application Security Testing (SAST)
- **Semgrep** rules in CI
- TypeScript strict mode (no `any`)
- ESLint security plugins
- Pre-commit hooks

#### Container Security
- **Trivy** vulnerability scanning
- Multi-stage Docker builds (minimal attack surface)
- Non-root user in container
- Read-only root filesystem
- No secrets in images

#### Software Bill of Materials (SBOM)
- Generated with Syft
- CycloneDX format
- Published with releases
- Tracked for compliance

#### Container Signing
- Images signed with **Cosign**
- Signature verification in Kubernetes
- Provenance attestation

### 8. Infrastructure Security

#### Kubernetes Security
- **Pod Security Standards**: Restricted
- **Network Policies**: Deny all by default
- **RBAC**: Least privilege service accounts
- **Secrets**: Encrypted at rest (etcd)
- **Admission Controllers**: Policy enforcement

#### AWS Security
- **VPC**: Private subnets for databases
- **Security Groups**: Minimal ingress rules
- **IAM**: Least privilege policies
- **GuardDuty**: Threat detection
- **CloudTrail**: Audit logging

#### Backup Security
- Encrypted backups (AWS KMS)
- Offsite storage (different region)
- Immutable backups (cannot be deleted)
- Regular restore testing

### 9. Compliance Readiness

#### SOC 2 Type II
- Control implementation in progress
- Annual audit planned
- Security policies documented
- Vendor risk assessments

#### GDPR
- Right to access (data export API)
- Right to erasure (data deletion workflow)
- Data Processing Agreement (DPA) available
- Privacy Policy published
- Data retention policies

#### HIPAA
- Not currently HIPAA-certified
- Architecture supports future certification

### 10. Secure Development Lifecycle

#### Code Review
- All code reviewed before merge
- Security-focused review checklist
- Automated checks (linters, tests)
- No direct commits to main

#### Security Testing
- Unit tests with security scenarios
- Integration tests for RBAC
- E2E tests for auth flows
- Penetration testing (annual)

#### Incident Response
1. **Detection**: Monitoring alerts
2. **Triage**: Severity assessment
3. **Containment**: Isolate affected systems
4. **Eradication**: Remove threat
5. **Recovery**: Restore services
6. **Lessons Learned**: Post-mortem

#### Security Training
- Secure coding practices
- OWASP Top 10 awareness
- Incident response drills
- Regular security updates

## Security Best Practices for Users

### For Administrators
- Use strong, unique passwords
- Enable MFA on GitHub account
- Regularly rotate GitHub PATs
- Review audit logs monthly
- Limit user permissions (least privilege)
- Remove inactive users promptly

### For Developers
- Don't commit secrets to Git
- Review PR changes carefully
- Use branch protection rules
- Enable repository webhooks for re-indexing
- Rotate GitHub App installations periodically

## Security Features by Plan

| Feature                  | Free | Team | Enterprise |
|--------------------------|------|------|------------|
| GitHub OAuth            | ✅   | ✅   | ✅         |
| RBAC                    | ✅   | ✅   | ✅         |
| Audit Logs              | 30d  | 90d  | 365d       |
| SAML SSO                | ❌   | ❌   | ✅         |
| SCIM Provisioning       | ❌   | ❌   | ✅         |
| Advanced Policies       | ❌   | ✅   | ✅         |
| Dedicated Support       | ❌   | ❌   | ✅         |
| SLA                     | ❌   | ❌   | 99.9%      |

## Vulnerability Disclosure Policy

We follow **responsible disclosure**:

1. Report vulnerabilities privately to security@helmanager.io
2. We will acknowledge within 48 hours
3. We will provide updates every 7 days
4. We aim to fix critical issues within 30 days
5. We will coordinate public disclosure with you
6. We will credit researchers (with permission)

### Hall of Fame
We recognize security researchers who help us improve. 

(No vulnerabilities reported yet)

## Security Certifications & Audits

- **Planned**: SOC 2 Type II (Q2 2024)
- **Planned**: ISO 27001 (Q3 2024)
- **In Progress**: Annual penetration testing

## Contact

- **Security Issues**: security@helmanager.io
- **General Questions**: support@helmanager.io
- **PGP Key**: [Published on our website]

---

Last updated: 2024-01-01

