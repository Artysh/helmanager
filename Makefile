.PHONY: help up down clean restart logs build dev test

# Default target
help:
	@echo "🚀 Helmanager - Docker Management Commands"
	@echo ""
	@echo "Available commands:"
	@echo "  make up          - Start all services (builds if needed)"
	@echo "  make down        - Stop all services"
	@echo "  make clean       - Stop and remove all containers, networks, and volumes"
	@echo "  make restart     - Restart all services"
	@echo "  make logs        - View logs from all services"
	@echo "  make build       - Rebuild all images"
	@echo "  make dev         - Start in development mode with logs"
	@echo "  make prune       - Remove old Docker resources (containers, images, volumes)"
	@echo ""

# Start services
up:
	@echo "🚀 Starting Helmanager services..."
	@docker-compose down --remove-orphans 2>/dev/null || true
	@docker-compose up -d
	@echo "✅ Services started! Access at http://localhost:3000"

# Stop services
down:
	@echo "🛑 Stopping Helmanager services..."
	@docker-compose down
	@echo "✅ Services stopped"

# Clean everything (including volumes)
clean:
	@echo "🧹 Cleaning up all Helmanager resources..."
	@docker-compose down -v --remove-orphans
	@docker container prune -f --filter "label=com.docker.compose.project=sentralops-helmanager"
	@echo "✅ Cleanup complete"

# Restart services
restart:
	@echo "🔄 Restarting Helmanager services..."
	@docker-compose restart
	@echo "✅ Services restarted"

# View logs
logs:
	@docker-compose logs -f

# Rebuild images
build:
	@echo "🔨 Rebuilding Helmanager images..."
	@docker-compose build --no-cache
	@echo "✅ Build complete"

# Development mode
dev:
	@echo "🚀 Starting Helmanager in development mode..."
	@docker-compose down --remove-orphans 2>/dev/null || true
	@docker-compose up

# Prune old Docker resources
prune:
	@echo "🧹 Removing old Docker resources..."
	@docker container prune -f
	@docker image prune -f
	@docker volume prune -f
	@docker network prune -f
	@echo "✅ Prune complete"

