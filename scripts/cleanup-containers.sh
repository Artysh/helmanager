#!/bin/bash

# Helmanager Docker Cleanup Script
# This script safely removes old Helmanager containers that may conflict with new deployments

set -e

echo "🧹 Helmanager Container Cleanup"
echo "================================"
echo ""

# Function to safely remove a container
remove_container() {
    local container_name=$1
    if docker ps -a --format '{{.Names}}' | grep -q "^${container_name}$"; then
        echo "📦 Found old container: ${container_name}"
        docker rm -f "${container_name}" 2>/dev/null || true
        echo "✅ Removed: ${container_name}"
    fi
}

# Remove old containers with fixed names
echo "Checking for old Helmanager containers..."
remove_container "helmanager-postgres"
remove_container "helmanager-redis"
remove_container "helmanager-app"
remove_container "helmanager-worker"

# Remove containers with the old compose project prefix
echo ""
echo "Checking for containers from previous docker-compose runs..."
docker ps -a --format '{{.Names}}' | grep "sentralops-helmanager" | while read container; do
    echo "📦 Found: ${container}"
    docker rm -f "${container}" 2>/dev/null || true
    echo "✅ Removed: ${container}"
done

echo ""
echo "🎉 Cleanup complete!"
echo ""
echo "You can now run:"
echo "  make up"
echo "  or"
echo "  docker-compose up -d"

