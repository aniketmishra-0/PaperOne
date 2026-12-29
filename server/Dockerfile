FROM oven/bun:1-alpine AS base
WORKDIR /app

# Install dependencies first for better layer caching
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile --production

# Copy source and static web bundles
COPY tsconfig.json ./
COPY src ./src
COPY public ./public

# Persistent SQLite directory (mount a volume here in production)
RUN mkdir -p /app/data && chown bun:bun /app/data
USER bun

ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/app/data/softprep.sqlite

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/api/health >/dev/null || exit 1

CMD ["bun", "src/index.ts"]
