# =============================================================================
# Gateway service - production image (multi-stage build).
# -----------------------------------------------------------------------------
# Each service is a self-contained npm package (its own package.json + tsconfig),
# so it builds in isolation - no monorepo/workspace context needed. That is what
# makes a microservice independently deployable: this image knows nothing about
# the other services.
#
# Stage 1 ("builder") compiles the TypeScript to JavaScript.
# Stage 2 ("runtime") is a small image with ONLY the production dependencies and
# the compiled output - no dev tools, no source. Smaller + safer.
#
# Built automatically by docker-compose.full.yml (build context = this folder).
# =============================================================================

# ---- Stage 1: build -----------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app

# Install ALL dependencies (including dev deps like the Nest CLI needed to build).
# Copying only package.json first lets Docker cache this layer until deps change.
COPY package.json ./
RUN npm install

# Copy the source and compile it ( nest build -> dist/ ).
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

# ---- Stage 2: runtime ---------------------------------------------------------
FROM node:20-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Install ONLY production dependencies (no Nest CLI, no test libs).
COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force

# Copy the compiled app from the builder stage.
COPY --from=builder /app/dist ./dist

# The gateway is the only service whose port is published to the host.
EXPOSE 4000

CMD ["node", "dist/main.js"]
