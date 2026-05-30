# =============================================================================
# Web app (React SPA) - production image (multi-stage build).
# -----------------------------------------------------------------------------
# Stage 1 builds the static site with Vite.
# Stage 2 serves those static files with nginx (tiny, fast, battle-tested).
#
# Note on VITE_API_URL: Vite bakes env vars into the bundle at BUILD time. The
# browser (running on your host) reaches the gateway at http://localhost:4000,
# so the default value is correct for the containerized stack too. It can be
# overridden with a build arg if you deploy behind a real domain.
# =============================================================================

# ---- Stage 1: build -----------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app

ARG VITE_API_URL=http://localhost:4000/api
ENV VITE_API_URL=$VITE_API_URL

COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

# ---- Stage 2: serve -----------------------------------------------------------
FROM nginx:1.27-alpine AS runtime

# SPA routing: any unknown path should serve index.html so React Router handles it.
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
