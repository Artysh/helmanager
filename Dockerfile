# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Install pnpm globally  
RUN corepack enable && corepack prepare pnpm@10.19.0 --activate

# Copy package files
COPY package.json pnpm-lock.yaml ./
# Copy optional pnpm config files if they exist
COPY .npmrc* .pnpm-approvals.json* ./
COPY prisma ./prisma/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Generate Prisma client (disable SSL verification during build only for Prisma binary downloads)
RUN NODE_TLS_REJECT_UNAUTHORIZED=0 pnpm exec prisma generate

# Build application (will create standalone output)
RUN pnpm run build

# Production stage
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Install required packages and pnpm for migrations
# Use HTTP mirror to avoid SSL issues during build
RUN sed -i 's/https/http/g' /etc/apk/repositories && \
    apk update && apk add --no-cache \
    postgresql16-client \
    curl \
    netcat-openbsd \
    redis \
    ca-certificates \
    openssl \
    && corepack enable \
    && corepack prepare pnpm@10.19.0 --activate

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy necessary files from builder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-lock.yaml ./pnpm-lock.yaml
# Copy jobs directory for worker
COPY --from=builder /app/jobs ./jobs
COPY --from=builder /app/lib ./lib

# Copy entrypoint script (before changing user)
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Install only production dependencies (prisma and tsx now in dependencies)
# Skip scripts to avoid husky/devDependency errors
RUN pnpm install --prod --frozen-lockfile --ignore-scripts

# Generate Prisma client after installing dependencies (disable SSL verification during build only for Prisma binary downloads)
RUN NODE_TLS_REJECT_UNAUTHORIZED=0 pnpm exec prisma generate

# Change ownership
RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["node", "server.js"]

