# =============================================================================
# Seed/reset runner - a one-shot container that populates demo data.
# -----------------------------------------------------------------------------
# Unlike the long-running services, this image just runs `seed.ts` once and
# exits. docker-compose.full.yml runs it on demand (`npm run docker:seed`) once
# the gateway is healthy. It talks to the gateway over the Docker network and to
# MongoDB directly (to promote the admin account).
# =============================================================================
FROM node:20-alpine
WORKDIR /app

COPY package.json ./
RUN npm install
COPY . .

# Default command seeds; override to `npm run reset` to wipe instead.
CMD ["npm", "run", "seed"]
