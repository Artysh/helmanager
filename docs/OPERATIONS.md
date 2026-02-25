# Operations Runbook

This document provides operational procedures for running Helmanager in production.

## Table of Contents
- [Deployment](#deployment)
- [Monitoring](#monitoring)
- [Backup & Restore](#backup--restore)
- [Disaster Recovery](#disaster-recovery)
- [Common Operations](#common-operations)
- [Troubleshooting](#troubleshooting)

## Deployment

### Prerequisites

- AWS account with appropriate permissions
- Kubernetes cluster (EKS recommended)
- Domain name with DNS access
- GitHub App configured
- Stripe account (for billing)

### Initial Setup

#### 1. Infrastructure Deployment (Terraform)

```bash
cd deploy/terraform

# Initialize Terraform
terraform init

# Plan deployment
terraform plan -var="environment=prod"

# Apply (create infrastructure)
terraform apply -var="environment=prod"

# Note outputs (DB endpoint, Redis endpoint, etc.)
terraform output
```

#### 2. Configure Kubernetes

```bash
# Update kubeconfig
aws eks update-kubeconfig --name helmanager-prod --region us-east-1

# Verify connection
kubectl cluster-info

# Create namespace
kubectl create namespace helmanager-prod
```

#### 3. Deploy Application (Helm)

```bash
# Create secrets
kubectl create secret generic helmanager-secrets \
  --from-literal=database-url="postgresql://..." \
  --from-literal=redis-url="redis://..." \
  --from-literal=nextauth-secret="..." \
  --from-literal=github-client-secret="..." \
  -n helmanager-prod

# Deploy with Helm
helm install helmanager ./helm/helmanager \
  --namespace helmanager-prod \
  --values ./helm/helmanager/values-prod.yaml \
  --set image.tag=v1.0.0

# Check deployment
kubectl get pods -n helmanager-prod
kubectl get ingress -n helmanager-prod
```

#### 4. Run Database Migrations

```bash
# Port-forward to a pod
kubectl port-forward -n helmanager-prod deployment/helmanager 3000:3000

# In another terminal, exec into pod
kubectl exec -it -n helmanager-prod deployment/helmanager -- /bin/sh

# Run migrations
npx prisma migrate deploy

# Seed initial data (optional)
npm run db:seed
```

### Updating Application

#### Rolling Update

```bash
# Update image tag
helm upgrade helmanager ./helm/helmanager \
  --namespace helmanager-prod \
  --reuse-values \
  --set image.tag=v1.1.0

# Watch rollout
kubectl rollout status deployment/helmanager -n helmanager-prod

# Rollback if needed
helm rollback helmanager -n helmanager-prod
```

#### Database Migration

```bash
# Always backup before migrating
# (see Backup section)

# Run migration
kubectl exec -it -n helmanager-prod deployment/helmanager -- \
  npx prisma migrate deploy

# Verify application health
kubectl logs -n helmanager-prod deployment/helmanager --tail=100
```

## Monitoring

### Health Checks

```bash
# Application health
curl https://helmanager.io/api/health

# Expected response:
# {"status":"ok","database":"connected","redis":"connected"}
```

### Logs

```bash
# Application logs
kubectl logs -n helmanager-prod deployment/helmanager --tail=100 -f

# Worker logs
kubectl logs -n helmanager-prod deployment/helmanager-worker --tail=100 -f

# Filter for errors
kubectl logs -n helmanager-prod deployment/helmanager | grep ERROR
```

### Metrics

Access Prometheus metrics:
```bash
# Port-forward to Prometheus
kubectl port-forward -n monitoring svc/prometheus 9090:9090

# Open http://localhost:9090

# Example queries:
# - http_request_duration_seconds_bucket
# - database_query_duration_seconds
# - redis_commands_duration_seconds
# - job_queue_size
```

Access Grafana dashboards:
```bash
# Port-forward to Grafana
kubectl port-forward -n monitoring svc/grafana 3000:3000

# Open http://localhost:3000
# Default credentials: admin/admin
```

### Alerts

Configure alerts for:
- High error rate (> 5%)
- High response time (p95 > 1s)
- Database connection errors
- Job queue backing up (> 1000 jobs)
- Pod crashes
- Resource exhaustion (CPU/memory)

## Backup & Restore

### Database Backup

#### Automated Backups

RDS automatically backs up daily:
- Retention: 30 days (production)
- Window: 03:00-04:00 UTC
- Point-in-time recovery available

#### Manual Backup

```bash
# Create snapshot
aws rds create-db-snapshot \
  --db-instance-identifier helmanager-prod \
  --db-snapshot-identifier helmanager-manual-$(date +%Y%m%d-%H%M%S)

# List snapshots
aws rds describe-db-snapshots \
  --db-instance-identifier helmanager-prod
```

#### Backup Verification

```bash
# Monthly: Restore to test instance and verify
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier helmanager-test-restore \
  --db-snapshot-identifier <snapshot-id>

# Connect and verify data
psql -h <test-instance-endpoint> -U helmanager -d helmanager

# Delete test instance after verification
aws rds delete-db-instance \
  --db-instance-identifier helmanager-test-restore \
  --skip-final-snapshot
```

### Database Restore

#### Point-in-Time Recovery

```bash
# Restore to specific time
aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier helmanager-prod \
  --target-db-instance-identifier helmanager-restored \
  --restore-time 2024-01-01T12:00:00Z

# Update application to use new endpoint
kubectl set env deployment/helmanager -n helmanager-prod \
  DATABASE_URL="postgresql://..."
```

#### Snapshot Restore

```bash
# Restore from snapshot
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier helmanager-prod-new \
  --db-snapshot-identifier <snapshot-id>

# Update DNS or connection string
# Verify data integrity
# Decommission old instance
```

### Redis Backup

ElastiCache automatically backs up:
- Retention: 5 days (production)
- Window: 03:00-05:00 UTC

Manual snapshot:
```bash
aws elasticache create-snapshot \
  --replication-group-id helmanager-prod \
  --snapshot-name helmanager-manual-$(date +%Y%m%d-%H%M%S)
```

## Disaster Recovery

### Recovery Time Objective (RTO)

Target: **2 hours** (production)

### Recovery Point Objective (RPO)

Target: **15 minutes** (production)

### DR Procedure

#### 1. Assess Situation

Determine:
- What is affected? (Application, database, region)
- What is the root cause?
- Is data loss acceptable?

#### 2. Activate DR Plan

```bash
# If primary region is down, failover to DR region

# Update DNS to point to DR region
# (Route 53 health checks can automate this)

# Restore database in DR region
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier helmanager-prod-dr \
  --db-snapshot-identifier <latest-snapshot> \
  --region us-west-2

# Deploy application to DR cluster
kubectl config use-context helmanager-dr
helm install helmanager ./helm/helmanager \
  --namespace helmanager-prod \
  --values ./helm/helmanager/values-prod-dr.yaml
```

#### 3. Verify Service

- Check application health
- Test critical flows (login, view inventory, edit file)
- Monitor error rates

#### 4. Communicate

- Update status page
- Notify customers (if downtime)
- Provide ETAs

#### 5. Post-Recovery

- Root cause analysis
- Update runbooks
- Improve monitoring/alerts

### DR Testing

Test DR procedure quarterly:
1. Schedule maintenance window
2. Simulate primary region failure
3. Execute DR procedure
4. Measure RTO/RPO
5. Document findings
6. Update procedure

## Common Operations

### Scaling

#### Scale Application

```bash
# Manual scaling
kubectl scale deployment/helmanager -n helmanager-prod --replicas=5

# Update HPA limits
kubectl patch hpa/helmanager -n helmanager-prod -p '{"spec":{"maxReplicas":15}}'
```

#### Scale Workers

```bash
# Scale worker deployment
kubectl scale deployment/helmanager-worker -n helmanager-prod --replicas=5
```

#### Scale Database

```bash
# Vertical scaling (change instance class)
aws rds modify-db-instance \
  --db-instance-identifier helmanager-prod \
  --db-instance-class db.r6g.xlarge \
  --apply-immediately

# Horizontal scaling (add read replica)
aws rds create-db-instance-read-replica \
  --db-instance-identifier helmanager-prod-read-replica \
  --source-db-instance-identifier helmanager-prod
```

### Certificate Rotation

Handled automatically by cert-manager:
```bash
# Check certificate status
kubectl get certificate -n helmanager-prod

# Force renewal
kubectl delete certificate helmanager-tls -n helmanager-prod
# cert-manager will recreate automatically
```

### Credential Rotation

#### Database Password

```bash
# 1. Update password in RDS
aws rds modify-db-instance \
  --db-instance-identifier helmanager-prod \
  --master-user-password "new-password" \
  --apply-immediately

# 2. Update Kubernetes secret
kubectl create secret generic helmanager-secrets \
  --from-literal=database-url="postgresql://..." \
  --dry-run=client -o yaml | kubectl apply -f -

# 3. Restart application
kubectl rollout restart deployment/helmanager -n helmanager-prod
```

#### Encryption Keys

```bash
# Rotate KMS key (AWS does this automatically if enabled)
aws kms enable-key-rotation --key-id <key-id>

# Re-encrypt application secrets
# (Handled by application code on next access)
```

### Log Rotation

Application logs are automatically rotated:
- CloudWatch Logs: 90 day retention
- Kubernetes: Deleted when pod terminates
- Audit logs: Retained 7 years (database)

## Troubleshooting

### Application Won't Start

```bash
# Check pod status
kubectl get pods -n helmanager-prod

# Describe pod for events
kubectl describe pod <pod-name> -n helmanager-prod

# Check logs
kubectl logs <pod-name> -n helmanager-prod

# Common issues:
# - Database connection failed: Check DATABASE_URL
# - Redis connection failed: Check REDIS_URL
# - Missing secrets: Check secrets exist
```

### High Error Rate

```bash
# Check application logs
kubectl logs -n helmanager-prod deployment/helmanager | grep ERROR

# Check Prometheus for error metrics
# (See Monitoring section)

# Common causes:
# - Database timeouts: Scale DB or add indexes
# - External API failures: Check GitHub API status
# - Memory pressure: Scale up pods
```

### Database Connection Pool Exhausted

```bash
# Check active connections
psql -h <db-endpoint> -U helmanager -d helmanager -c \
  "SELECT count(*) FROM pg_stat_activity WHERE datname='helmanager';"

# Increase pool size in application
# (Edit Helm values and upgrade)

# Add read replica if read-heavy
```

### Jobs Not Processing

```bash
# Check worker pods
kubectl get pods -n helmanager-prod -l app=helmanager-worker

# Check job queue size
# (Access Redis)
kubectl exec -it -n helmanager-prod <redis-pod> -- redis-cli
> LLEN bullmq:helmanager-jobs:wait

# Scale workers if queue is large
kubectl scale deployment/helmanager-worker -n helmanager-prod --replicas=5
```

### Disk Space Issues

```bash
# Check PVC usage
kubectl exec -it -n helmanager-prod <pod> -- df -h

# Expand PVC (if supported)
kubectl patch pvc <pvc-name> -n helmanager-prod \
  -p '{"spec":{"resources":{"requests":{"storage":"100Gi"}}}}'

# Clean up old logs/data
```

## Emergency Contacts

- **On-Call Engineer**: [PagerDuty rotation]
- **DevOps Team**: devops@helmanager.io
- **Security Team**: security@helmanager.io
- **AWS Support**: [Support case system]

## Incident Response

1. **Acknowledge**: Respond to alert within 5 minutes
2. **Assess**: Determine severity (P1-P4)
3. **Mitigate**: Stop the bleeding (rollback, scale, failover)
4. **Communicate**: Update status page, notify stakeholders
5. **Resolve**: Fix root cause
6. **Document**: Write postmortem, update runbooks

---

Last updated: 2024-01-01

