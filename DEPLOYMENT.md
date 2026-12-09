# Deployment Guide

This document records how HarvestBridge was deployed and the problems we resolved. Production runs from the main branch: the API as a Docker service on Render, the frontend on Vercel, and the database on Supabase (PostgreSQL with PostGIS).

Frontend: https://food-surplus-redistribution-kfadak4be.vercel.app
Backend: https://food-surplus-redistribution.onrender.com

## 1. Database (Supabase)

We created a Supabase project and enabled PostGIS. We use two connection strings: DATABASE_URL, the pooled string used by the running API, and DIRECT_URL, the session pooler string (host ending in pooler.supabase.com, port 5432) used by Prisma migrations and the seed. Migrations were applied from a developer machine with npx prisma migrate deploy, and demo data was loaded with npm run seed.

## 2. Backend (Render, api/)

The service is a Render Web Service connected to the GitHub repository (main branch), built from api/Dockerfile with Root Directory set to api. Environment variables are set in the Render dashboard and are never committed: DATABASE_URL, DIRECT_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, CORS_ORIGINS (the deployed frontend origin plus http://localhost:5173), QUEUE_ENABLED=false (no Redis on the free plan), and the Cloudinary and SMTP values. Render supplies PORT. We confirmed the deployment by opening /health and /docs.

The Dockerfile is a two-stage build. The build stage accepts DATABASE_URL and DIRECT_URL as build arguments, falling back to a placeholder URL, so that prisma generate can run; the generate step never connects to the database. The production stage copies the build output and runs node dist/main.js.

## 3. Frontend (Vercel, client/)

The Vercel project uses Root Directory client, the Vite framework preset, build command npm run build and output directory dist. The frontend reads its API address from VITE_API_BASE_URL, which Vite embeds at build time, so the project must be redeployed after the variable changes. Only the API address belongs here: database URLs and secrets must never be added to the frontend project.

client/vercel.json contains two rewrites. Requests to /backend/* are forwarded to the Render backend, and every other path returns index.html so that refreshing a client-side route such as /claims does not give a 404. VITE_API_BASE_URL can therefore be either the full Render URL (which requires the Vercel origin in the backend's CORS_ORIGINS) or /backend (which goes through the rewrite and avoids CORS).

## 4. Verification

After each deployment we opened the live frontend, signed in with a seeded account while watching the browser network tab, and checked that requests reached the Render backend and returned 200. We then walked through every user flow: register, login, organisation submission and admin approval, listing creation, discovery, claim, confirm, complete with pickup code, cancel, notifications and impact dashboard.

## 5. Issues Encountered and How We Fixed Them

The Docker build failed at npm ci with a PrismaConfigEnvError. The postinstall script runs prisma generate and prisma.config.ts requires DATABASE_URL, which does not exist during a Docker build. We added DATABASE_URL and DIRECT_URL build arguments to api/Dockerfile and gave DATABASE_URL a placeholder fallback. This took three commits to settle.

The Vercel project did not find the frontend. The repository holds api/ and client/ side by side, and Vercel builds from the repository root by default. We set Root Directory to client and chose the Vite preset after Vercel first detected a different framework.

The frontend originally lived in a folder called frontend and was moved to client to match the submission structure ("updated the folder structure" commit).

The seed script could not reach the database from our network. The direct Supabase host only works over IPv6, so we pointed DIRECT_URL at the session pooler instead.

Only two listings appeared in the interface even though the database held more than twenty. The cause was in listingsApi.list in client/src/api/services.ts, where a return statement inside a forEach callback ended the whole loop when it reached the status parameter, so lat, lng, radius and page were never sent. The condition now skips only the status key, and the loop continues.

The admin page failed to compile because several JSX .map() expressions were missing their opening brace. We wrapped each one as {(data || []).map(...)}. A TypeScript build error caused by missing reviewNote and reviewedAt fields on the Organization type was fixed in a separate commit.

The browser blocked requests from the deployed frontend to the backend until the CORS configuration allowed the exact Vercel origin. The /backend rewrite in vercel.json is the second route we added to avoid the problem.

The free Render plan puts the service to sleep when idle. We raised the Axios timeout to 60 seconds and open the backend a few minutes before demonstrations.

## 6. Redeploying

Pushing to main triggers a rebuild on both Render and Vercel. After changing VITE_API_BASE_URL, redeploy the frontend manually. After changing backend variables, Render redeploys on save. Run npx prisma migrate deploy from a developer machine against the session pooler whenever a new migration is added, and re-run npm run seed before demonstrations because seeded listings expire.

## 7. Rollback

Redeploy a previous successful deployment from the Vercel Deployments list or the Render Events list, or revert the offending commit on main and push.
