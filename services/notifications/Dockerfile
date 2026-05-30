# =============================================================================
# Notifications service - production image (multi-stage build).
# See services/gateway/Dockerfile for the fully-commented version; every service
# uses the same two-stage pattern (build TypeScript -> slim runtime image).
# This service is self-contained and knows nothing about the other services.
# =============================================================================

# ---- Stage 1: build -----------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json ./
RUN npm install
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

# ---- Stage 2: runtime ---------------------------------------------------------
FROM node:20-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
EXPOSE 4004
CMD ["node", "dist/main.js"]
