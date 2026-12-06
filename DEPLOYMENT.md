# Deployment Documentation

## Frontend Deployment (Vercel)

### Steps Taken
1. Connected GitHub repository to Vercel project
2. Set framework preset to "Vite"
3. Configured build settings:
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Added environment variables in Vercel Dashboard:
   - `DATABASE_URL`: `postgresql://[YOUR_SUPABASE_PROJECT_DB]:5432/postgres`
   - `DIRECT_URL`: `postgresql://[YOUR_SUPABASE_PROJECT_DB_DIRECT]:5432/postgres`
5. Enabled "Preview Deployments" for feature branches
6. Set production branch to `main`

### Issues Resolved
- **DATABASE_URL not available during build**: Added `ARG DATABASE_URL` and `ARG DIRECT_URL` as build arguments in `api/Dockerfile`, and set `ENV DATABASE_URL=${DATABASE_URL}` and `ENV DIRECT_URL=${DIRECT_URL}` before `npm ci` step
- **Vercel initially detected Next.js framework**: Changed framework preset from default to "Vite" and set root directory to `client/`
- **Client folder vs frontend folder**: Repository uses `client/` directory structure (Vite/React) instead of `frontend/` (Next.js)

### Live URL
- **https://food-surplus-redistribution-kfadak4be.vercel.app**

## Backend Deployment (Render)

### Steps Taken
1. Created new Web Service on Render
2. Connected GitHub repository, selecting `main` branch
3. Set build command: `npm ci`
4. Set start command: `node dist/main.js`
5. Added environment variables in Render Dashboard:
   - `DATABASE_URL`: `postgresql://[YOUR_SUPABASE_PROJECT_DB]:5432/postgres`
   - `DIRECT_URL`: `postgresql://[YOUR_SUPABASE_PROJECT_DB_DIRECT]:5432/postgres`
   - `JWT_ACCESS_SECRET`: `[YOUR_JWT_ACCESS_SECRET_32_CHARS]`
   - `JWT_REFRESH_SECRET`: `[YOUR_JWT_REFRESH_SECRET_32_CHARS]`
   - `QUEUE_ENABLED`: `false`
   - `PORT`: `3000`
6. Set up PostgreSQL database service (postgis/postgis:16-3.4)
7. Set up Redis service (redis:7-alpine)
8. Configured domain and HTTPS

### Dockerfile Fix
- Modified `api/Dockerfile` to accept `DATABASE_URL` and `DIRECT_URL` as build arguments
- Added environment variable declarations before `npm ci` step to enable `prisma generate` during build
- Changed from `RUN npm ci` to first setting env vars, then running `npm ci`

### Live URL
- API endpoint deployed on Render (URL configured in service settings)

## API Deployment (Docker)

### Steps Taken
1. Built Docker image with build arguments:
   ```bash
   docker build --build-arg DATABASE_URL="postgresql://..." --build-arg DIRECT_URL="postgresql://..."
   ```
2. Pushes image to container registry
3. Render auto-builds from GitHub on every `main` push
4. `docker-compose.yml` orchestrates api, db, and redis services

### Issues Fixed During Development
- **PrismaConfigEnvError**: Dockerfile now passes DATABASE_URL as env var before prisma generate
- **Git push branch conflict**: Force-pushed local test branch to remote, then merged into main
- **Listings API forEach loop**: Fixed return condition in `client/src/api/services.ts` line 229 to skip `status` key without exiting entire loop

## Database Migrations
- Initial schema migration: `20261204120000_init`
- Added expires and reminder fields: `20261204120000_add_expires_and_reminder`
- Run migrations: `npx prisma migrate deploy` or via Docker Compose `command: ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]`

## Rollback Procedure
1. `git checkout main` to previous stable commit
2. `docker-compose down` to stop services
3. `docker-compose up -d` to restart with previous image
4. Verify API health at `/health` endpoint