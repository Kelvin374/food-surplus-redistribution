# HarvestBridge: Food Surplus Redistribution Platform

HarvestBridge connects food donors (restaurants, bakeries, supermarkets, caterers) with receivers (food banks, shelters, community groups and individuals) so that surplus food reaches people instead of landfill. It supports UN SDG 2 (Zero Hunger) and SDG 12 (Responsible Consumption and Production).

Live frontend: https://food-surplus-redistribution-kfadak4be.vercel.app
Live backend: https://food-surplus-redistribution.onrender.com (health check at /health, Swagger docs at /docs)
Repository: https://github.com/Kelvin374/food-surplus-redistribution

The backend runs on Render's free plan and sleeps after about 15 minutes of inactivity, so the first request can take up to a minute. The frontend waits up to 60 seconds before timing out for this reason.

## The Problem

Large amounts of edible food are thrown away every day while nearby organisations struggle to feed people. The gap is mostly logistics: donors do not know who needs the food, receivers do not know what is available, and the food expires quickly. HarvestBridge closes that gap with location-aware listings, a safe claim and pickup process, and measurable impact tracking.

## Features

Donors can create, edit and cancel surplus food listings with photo, quantity, unit, category, dietary tags, allergens, pickup window, expiry time and map location, and can publish recurring listings using cron schedules. Listing requires an organisation approved by an admin. Donors confirm incoming claims and complete a handover by entering the receiver's pickup code.

Receivers can search nearby listings on a map and in a list, filtered by radius, category, dietary needs and text, and sorted by distance, expiry or newest. They can claim a quantity, track claims by status, show a pickup code, rotate the code, and cancel. Completed pickups can be reviewed.

All users get profile and location settings, organisation submission and verification status, in-app and email notifications, and an impact dashboard showing kilograms of food saved, meals provided and CO2 avoided. Admins can suspend and reactivate users, approve or reject organisations, resolve reports and view platform metrics.

## Advanced Features

Geospatial search uses PostGIS (ST_DWithin for radius filtering and ST_Distance for sorting by proximity). Claiming is concurrency-safe: the claim transaction locks the listing row with SELECT ... FOR UPDATE so two receivers cannot over-claim the same quantity. Pickup codes are stored as SHA-256 hashes with only the last four characters shown as a hint. Refresh tokens rotate with family-based revocation and reuse detection. Receivers with repeated no-shows are suspended automatically, and bulk claims above a threshold require an approved organisation. Expiry handling and reminders run as scheduled jobs, with notification emails sent through a BullMQ queue.

## Tech Stack

Backend (api/): NestJS 12, TypeScript, Prisma 7 with PostgreSQL and PostGIS (Supabase), Passport JWT with argon2 password hashing, class-validator and Joi, BullMQ with Redis (optional, switched off in production with QUEUE_ENABLED=false), Cloudinary for image uploads, Nodemailer, Helmet, rate limiting, Swagger, Jest 30.

Frontend (client/): React 18, Vite 5, TypeScript, Tailwind CSS 3, TanStack Query 5, React Hook Form with Zod, Axios, React Router 6, Leaflet with marker clustering and OpenStreetMap tiles, Recharts, Lucide icons. A built-in demo mode (VITE_DEMO_MODE=true) lets the interface run without a backend.

Hosting: Render (backend, Docker), Vercel (frontend), Supabase (database).

## Repository Structure

```
api/        NestJS backend, Prisma schema, migrations, seed script, tests
client/     React frontend
README.md
DEPLOYMENT.md
CONTRIBUTIONS.md
```

## Setup

Prerequisites: Node.js 20.19 or newer (the Docker image uses Node 22), npm, a PostgreSQL database with PostGIS (Supabase works), and optionally Redis, Cloudinary and an SMTP account.

### Backend

```
cd api
npm install
cp .env.example .env
```

Edit .env. The required values are DATABASE_URL (the pooled connection used at runtime), DIRECT_URL (a direct or session-pooler connection used by migrations and the seed), JWT_ACCESS_SECRET, JWT_REFRESH_SECRET and CORS_ORIGINS (include http://localhost:5173 for local development). Optional values cover Redis (REDIS_URL, QUEUE_ENABLED), Cloudinary, SMTP, rate limits and the impact conversion factors. Never commit .env.

```
npx prisma migrate deploy
npm run seed
npm run start:dev
```

The API listens on http://localhost:3000 with Swagger at /docs. Routes have no /api prefix. If the seed cannot reach Supabase, use the session pooler string (host ending in pooler.supabase.com, port 5432) for DIRECT_URL, because the direct db.<ref>.supabase.co host needs IPv6.

### Frontend

```
cd client
npm install
cp .env.example .env
npm run dev
```

Set VITE_API_BASE_URL in client/.env to the backend address (http://localhost:3000 locally). The app runs at http://localhost:5173.

## Demo Accounts

The seed script creates twelve users that all share the password Password123, including admin@foodsurplus.local (admin), donor@hopekitchen.local, bakery@seed.test and supermarket@seed.test (donors with approved organisations), grocer@seed.test (organisation pending), receiver@community.org, shelter@seed.test and halal.receiver@seed.test (receivers), noshow@seed.test, suspended@seed.test and volunteer@seed.test. It also creates listings and claims in every status, and impact records spread over several months. For testing handover, the pickup code PEND8K2M9X belongs to a pending claim and CONF4T7Q2N to a confirmed one. Re-run the seed before a demo, because listing times are relative to the moment it runs and listings expire.

## Testing

```
cd api
npm test            unit tests (Jest, src/**/*.spec.ts)
npm run test:e2e    end-to-end tests (api/test/*.e2e-spec.ts)
```

Unit tests cover the auth service, claim quantity validation, impact calculation, recurrence scheduling, pagination and crypto helpers.

## Screenshots

Add the screenshot files to a docs/screenshots folder and reference them here: landing page, listing discovery map, listing detail with claim dialog, my claims with pickup code, create listing form, impact dashboard and admin page.

## Team

See CONTRIBUTIONS.md.
