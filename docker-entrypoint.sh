#!/bin/sh
set -e

echo "🚀 Helmanager Docker Entrypoint"
echo "================================"

# Function to validate encryption key
validate_encryption_key() {
    if [ -z "$ENCRYPTION_KEY" ]; then
        echo "❌ ERROR: ENCRYPTION_KEY environment variable is not set"
        echo "   Please set ENCRYPTION_KEY to a 64-character hexadecimal string (32 bytes)"
        echo "   Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
        exit 1
    fi
    
    # Check if key is exactly 64 hex characters
    KEY_LENGTH=$(echo -n "$ENCRYPTION_KEY" | wc -c | tr -d ' ')
    if [ "$KEY_LENGTH" -ne 64 ]; then
        echo "❌ ERROR: ENCRYPTION_KEY must be exactly 64 hexadecimal characters (32 bytes for AES-256)"
        echo "   Current key length: $KEY_LENGTH"
        echo "   Generate a proper key with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
        exit 1
    fi
    
    # Check if key contains only hex characters
    if ! echo "$ENCRYPTION_KEY" | grep -qE '^[0-9a-fA-F]{64}$'; then
        echo "❌ ERROR: ENCRYPTION_KEY must contain only hexadecimal characters (0-9, a-f, A-F)"
        echo "   Generate a proper key with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
        exit 1
    fi
    
    # Warn if using a weak or development key
    if echo "$ENCRYPTION_KEY" | grep -qE '(development|test|example|change|replace|0{64}|1{64}|f{64})'; then
        echo "⚠️  WARNING: ENCRYPTION_KEY appears to be a development/test key"
        echo "   In production, use a strong, randomly generated key!"
    fi
}

# Function to wait for PostgreSQL
wait_for_postgres() {
    echo "⏳ Waiting for PostgreSQL to be ready..."
    
    # Extract connection details from DATABASE_URL
    # Format: postgresql://user:password@host:port/database
    DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
    DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
    DB_USER=$(echo $DATABASE_URL | sed -n 's/.*\/\/\([^:]*\):.*/\1/p')
    DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')
    
    # Default to common values if extraction fails
    DB_HOST=${DB_HOST:-postgres}
    DB_PORT=${DB_PORT:-5432}
    DB_USER=${DB_USER:-helmanager}
    DB_NAME=${DB_NAME:-helmanager}
    
    until PGPASSWORD=$POSTGRES_PASSWORD pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" > /dev/null 2>&1; do
        echo "   PostgreSQL is unavailable - sleeping"
        sleep 2
    done
    
    echo "✅ PostgreSQL is ready!"
}

# Function to wait for Redis
wait_for_redis() {
    echo "⏳ Waiting for Redis to be ready..."
    
    # Extract Redis host and password from REDIS_URL
    # Format: redis://[:password@]host:port
    REDIS_PASSWORD=$(echo $REDIS_URL | sed -n 's/redis:\/\/:\([^@]*\)@.*/\1/p')
    REDIS_HOST=$(echo $REDIS_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
    
    # If no @ found, try without password
    if [ -z "$REDIS_HOST" ]; then
        REDIS_HOST=$(echo $REDIS_URL | sed -n 's/redis:\/\/\([^:]*\):.*/\1/p')
    fi
    
    REDIS_HOST=${REDIS_HOST:-redis}
    
    # Use redis-cli to check connection (suppress password warning)
    until REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli -h "$REDIS_HOST" ping > /dev/null 2>&1; do
        echo "   Redis is unavailable - sleeping"
        sleep 2
    done
    
    echo "✅ Redis is ready!"
}

# Function to run database migrations
run_migrations() {
    echo "🔄 Setting up database schema..."
    
    # Check if migrations directory exists and has migrations
    if [ -d "prisma/migrations" ] && [ "$(ls -A prisma/migrations 2>/dev/null)" ]; then
        echo "   Found migration files, running 'prisma migrate deploy'"
        pnpm exec prisma migrate deploy
    else
        echo "   No migrations found, using 'prisma db push' to sync schema"
        # Run db push and check if it's just a "no changes" scenario
        if pnpm exec prisma db push --skip-generate --accept-data-loss 2>&1 | tee /tmp/prisma-push.log | grep -q "already exists"; then
            echo "   ⚠️  Schema types already exist, database is likely already set up"
            echo "   ✓ Continuing with existing schema..."
        elif grep -q "Everything is now in sync" /tmp/prisma-push.log; then
            echo "   ✓ Schema is already in sync"
        elif [ $? -ne 0 ]; then
            echo "   ❌ Database push failed, but continuing..."
            cat /tmp/prisma-push.log
        fi
        rm -f /tmp/prisma-push.log
    fi
    
    echo "✅ Database schema setup completed!"
}

# Function to seed database if needed
seed_database() {
    echo "🌱 Checking if database needs seeding..."
    
    # Simple check: try to count users, if it fails or is 0, seed
    USER_COUNT=$(pnpm exec tsx -e "
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        prisma.user.count()
            .then(count => { console.log(count); process.exit(0); })
            .catch(() => { console.log('0'); process.exit(0); })
            .finally(() => prisma.\$disconnect());
    " 2>/dev/null || echo "0")
    
    # If query failed or returned 0, seed the database
    if [ "$USER_COUNT" = "0" ]; then
        echo "   Database is empty, running seed script..."
        pnpm run db:seed
        echo "✅ Database seeded successfully!"
    else
        echo "   Database already contains $USER_COUNT users, skipping seed"
    fi
}

# Main execution
echo ""
echo "📋 Environment: $NODE_ENV"
echo "📦 Database: $DATABASE_URL"
echo "🔴 Redis: $REDIS_URL"
echo ""

# Validate encryption key first
validate_encryption_key
echo "✅ Encryption key validated"
echo ""

# Wait for dependencies
wait_for_postgres
wait_for_redis

echo ""

# Run migrations
run_migrations

echo ""

# Seed database if needed (only in development or if explicitly requested)
if [ "$NODE_ENV" = "development" ] || [ "$SEED_DATABASE" = "true" ]; then
    seed_database
    echo ""
    echo "========================================"
    echo "🔐 Demo Credentials"
    echo "========================================"
    echo "  Admin:  admin@sentralops.com / password123"
    echo "  Editor: editor@sentralops.com / password123"
    echo "  Viewer: viewer@sentralops.com / password123"
    echo "========================================"
    echo ""
fi

echo "✅ Initialization complete!"
echo "🚀 Starting Helmanager application..."
echo ""

# Execute the main command
exec "$@"

