# Compliance

Helmanager is designed with compliance in mind. This document outlines our compliance posture and controls.

## Table of Contents
- [SOC 2 Type II](#soc-2-type-ii)
- [GDPR](#gdpr)
- [Data Protection](#data-protection)
- [Audit & Reporting](#audit--reporting)

## SOC 2 Type II

Helmanager is preparing for SOC 2 Type II certification (planned Q2 2024).

### Trust Services Criteria

#### Security (CC)
- [x] Access controls (authentication, authorization, MFA)
- [x] Encryption (at rest and in transit)
- [x] Network security (firewalls, segmentation)
- [x] Vulnerability management (scanning, patching)
- [x] Incident response procedures

#### Availability (A)
- [x] Monitoring and alerting
- [x] Capacity planning
- [x] Backup and recovery
- [x] High availability architecture
- [x] Disaster recovery plan

#### Processing Integrity (PI)
- [x] Data validation (input/output)
- [x] Error handling and logging
- [x] Job processing controls
- [x] Data quality assurance

#### Confidentiality (C)
- [x] Data classification
- [x] Access restrictions
- [x] Secure disposal
- [x] Non-disclosure agreements

#### Privacy (P)
- [x] Privacy notice
- [x] Data subject rights
- [x] Consent management
- [x] Data retention policies

### Control Implementation

| Control ID | Description | Implementation | Status |
|------------|-------------|----------------|--------|
| CC6.1 | Logical and physical access controls | RBAC, MFA, AWS IAM | ✅ |
| CC6.2 | Authentication mechanisms | NextAuth, GitHub OAuth | ✅ |
| CC6.3 | Authorization mechanisms | Role-based permissions | ✅ |
| CC6.6 | Encryption | TLS 1.3, AES-256-GCM | ✅ |
| CC6.7 | System operations | Audit logs, monitoring | ✅ |
| CC7.2 | Detection processes | Security monitoring | ✅ |
| A1.1 | Availability commitments | 99.9% SLA (Enterprise) | ✅ |
| A1.2 | Backup procedures | Automated daily backups | ✅ |
| PI1.1 | Processing integrity | Data validation | ✅ |
| C1.1 | Confidentiality commitments | Encryption, access control | ✅ |
| P1.1 | Privacy commitments | GDPR compliance | ✅ |

## GDPR

Helmanager is compliant with the General Data Protection Regulation (GDPR).

### Legal Basis for Processing

- **Contract**: Processing necessary for service delivery
- **Legitimate Interest**: Security, fraud prevention
- **Consent**: Marketing communications (opt-in)

### Data Subject Rights

#### 1. Right to Access (Article 15)
Users can export their data via:
```
GET /api/gdpr/export
```
Response: JSON file with all personal data

#### 2. Right to Erasure (Article 17)
Users can delete their account via:
```
DELETE /api/gdpr/delete-account
```
Process:
1. Verify identity
2. Remove from all tenants
3. Anonymize audit logs (retain for legal)
4. Delete personal data
5. Confirm via email

#### 3. Right to Rectification (Article 16)
Users can update their data via Settings UI

#### 4. Right to Data Portability (Article 20)
Data export in JSON format (machine-readable)

#### 5. Right to Object (Article 21)
Users can opt-out of marketing communications

#### 6. Right to Restrict Processing (Article 18)
Users can pause non-essential processing (future)

### Data Categories

| Category | Examples | Retention |
|----------|----------|-----------|
| **Account Data** | Email, name, password hash | Until account deletion |
| **Usage Data** | Login times, IP addresses | 90 days |
| **Audit Data** | File edits, access logs | 7 years (legal requirement) |
| **OAuth Tokens** | GitHub access tokens | Until revoked |
| **Billing Data** | Payment info (Stripe) | 7 years (tax law) |

### International Data Transfers

- **Primary Region**: EU or US (customer choice)
- **Mechanism**: Standard Contractual Clauses (SCCs)
- **Subprocessors**: Listed in DPA

### Data Protection Officer (DPO)

Email: dpo@helmanager.io

### Data Processing Agreement (DPA)

Available at: `/licenses/DPA.md`

Covers:
- Scope of processing
- Data security measures
- Subprocessors
- Data subject rights
- Breach notification
- Audit rights

## Data Protection

### Data Classification

| Classification | Examples | Protection |
|----------------|----------|------------|
| **Critical** | Passwords, API keys, OAuth tokens | Encrypted, access logged |
| **Confidential** | User emails, tenant data | Encrypted, RBAC |
| **Internal** | System logs, metrics | Access controlled |
| **Public** | Documentation, blog posts | None |

### Data Retention

| Data Type | Retention Period | Reason |
|-----------|------------------|--------|
| Account data | Until deletion | Service provision |
| Audit logs | 7 years | Legal compliance |
| Usage logs | 90 days | Security & debugging |
| Backups | 30 days | Disaster recovery |
| Deleted account data | 30 days (soft delete) | Account recovery |

### Data Disposal

1. **Soft Delete**: Mark as deleted, retain 30 days
2. **Hard Delete**: Overwrite with random data
3. **Backup Purge**: Remove from backups after retention
4. **Verification**: Automated checks for data removal

### Regional Data Residency

Customers can choose data region:
- **US**: us-east-1 (N. Virginia)
- **EU**: eu-west-1 (Ireland)

Data is stored in the selected region and does not leave except for:
- Backups (same region)
- Disaster recovery (paired region)
- Customer-initiated export

## Audit & Reporting

### Internal Audits

- **Frequency**: Quarterly
- **Scope**: Security controls, access logs, data protection
- **Owner**: Security team
- **Reports**: Shared with leadership

### External Audits

- **SOC 2 Type II**: Annual (planned)
- **Penetration Testing**: Annual
- **Vulnerability Assessments**: Quarterly

### Compliance Reports

Available to Enterprise customers:
- SOC 2 report (when available)
- Data processing records
- Subprocessor list
- Incident reports (if any)

### Audit Logs

All audit logs include:
- Timestamp (UTC)
- Actor (user ID)
- Action (create, read, update, delete)
- Resource (type and ID)
- Result (success, failure)
- IP address
- User agent

Audit logs are:
- Immutable (cannot be edited or deleted)
- Encrypted at rest
- Retained for 7 years
- Exportable (CSV/JSON)

### Incident Reporting

#### Data Breach Notification

- **Supervisory Authority**: Within 72 hours (GDPR)
- **Data Subjects**: Without undue delay if high risk
- **Process**:
  1. Detect and contain breach
  2. Assess impact
  3. Notify DPO
  4. Notify authorities
  5. Notify affected users
  6. Document incident

#### Breach Response Plan

1. **Detection**: Monitoring alerts
2. **Containment**: Isolate affected systems
3. **Assessment**: Determine scope and impact
4. **Notification**: Follow legal requirements
5. **Recovery**: Restore normal operations
6. **Post-Incident**: Root cause analysis, improve controls

## Subprocessors

| Subprocessor | Purpose | Location | DPA |
|--------------|---------|----------|-----|
| AWS | Infrastructure hosting | US/EU | ✅ |
| GitHub | OAuth, repository access | US | ✅ |
| Stripe | Payment processing | US | ✅ |
| Postmark | Email delivery | US | ✅ |

## Certifications & Standards

| Standard | Status | Target Date |
|----------|--------|-------------|
| SOC 2 Type II | In Progress | Q2 2024 |
| ISO 27001 | Planned | Q3 2024 |
| GDPR | Compliant | ✅ |
| CCPA | Compliant | ✅ |
| PCI DSS | N/A | (Stripe handles) |
| HIPAA | Not certified | - |

## Policies

- [Privacy Policy](/policies/privacy)
- [Terms of Service](/policies/terms)
- [Data Processing Agreement](/licenses/DPA.md)
- [Cookie Policy](/policies/cookies)
- [Acceptable Use Policy](/policies/aup)

## Contact

- **Compliance Questions**: compliance@helmanager.io
- **Data Protection Officer**: dpo@helmanager.io
- **Privacy Requests**: privacy@helmanager.io

---

Last updated: 2024-01-01

