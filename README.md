# Food Surplus Redistribution Platform

A platform that connects donors with surplus food to people who can use it. It is aligned with the UN Sustainable Development Goals **SDG 2 (Zero Hunger, Target 2.1)** and **SDG 12 (Responsible Consumption and Production, Target 12.3)**.

Donors publish surplus food, receivers discover and claim it nearby, and the platform measures the environmental and social impact of each completed handover.

## Project Structure

```
food-surplus-redistribution/
├── api/              # Backend API (NestJS, Prisma, PostgreSQL)
├── frontend/         # Web client (React, TypeScript, Vite)
├── docker-compose.yml
└── README.md
```

## How It Works

1. A **donor** registers, submits their organization, and waits for an admin to approve it.
2. Once approved, the donor publishes a **listing** of surplus food.
3. A **receiver** searches for listings near them and creates a **claim**.
4. The claim gets a **pickup code**. The donor uses it to confirm and complete the pickup.
5. When a claim is completed, an **impact record** is saved (kg of food saved, meals saved, CO2 avoided).

## Tech Stack

**Backend (`api/`)**
- NestJS 12 (ESM-only)
- Prisma 7 with PostgreSQL + PostGIS
- Redis and BullMQ for queues
- JWT authentication, Helmet and CORS security headers
- Swagger API documentation
- Jest for testing

**Frontend (`frontend/`)**
- React 19 and TypeScript
- Vite
- React Router
- Axios
- Lucide React icons

## Key Models

- **User**: accounts with roles (DONOR, RECEIVER, VOLUNTEER, ADMIN), location tracking and suspension state
- **Organization**: donor or charity profiles with APPROVED, PENDING or REJECTED status, verified by an admin
- **Listing**: surplus food postings with geospatial search (PostGIS `ST_DWithin`), recurring templates and expiry management
- **Claim**: a receiver's reservation with SHA-256 hashed pickup codes, concurrency-safe locking and no-show suspension
- **Review**: 1-5 star ratings after completed pickups
- **Report**: moderation system for listings and users
- **ImpactRecord**: kg saved, meals saved and CO2 avoided per completed claim
- **RefreshToken**: rotating refresh tokens with family-based revocation and reuse detection

## Core Features

- **Auth**: registration, login, refresh token rotation, and logout that revokes all sessions
- **Organizations**: submit profiles for admin verification; only APPROVED organizations can publish listings
- **Listings**: create, update, cancel and search surplus food using PostGIS geospatial queries
  - `ST_DWithin` for radius search
  - `ST_Distance` for sorting by proximity
  - Filter by category, dietary tags and allergens
  - Recurring listing templates using cron expressions
  - Automatic expiry and expiry reminder cron jobs
- **Claims**: reserve, confirm, complete and cancel pickups
  - SHA-256 hashed pickup codes (the last 4 characters are shown as a hint)
  - Pickup code rotation
  - Transactional locking with `SELECT ... FOR UPDATE`
  - No-show suspension after repeated missed pickups
  - Bulk claims (20 or more) require an APPROVED organization
- **Reviews**: 1-5 star ratings after claim completion
- **Notifications**: in-app notifications, plus email through a BullMQ queue and nodemailer
  - Events: `listing.created`, `claim.created`, `claim.completed`, `claim.expired`, `user.suspended`
  - Scheduled expiry reminders (configurable hours before expiry)
- **Impact**: tracks kg, meals and CO2 saved, with platform-wide summary metrics
- **Admin**: user suspension and reactivation, organization approval and rejection, report resolution, platform metrics

## API Endpoints (selected)

| Path | Method | Auth | Description |
|------|--------|------|-------------|
| `/auth/register` | POST | Public | Register as donor, receiver or volunteer |
| `/auth/login` | POST | Public | Log in and receive an access and refresh token pair |
| `/auth/refresh` | POST | Public | Rotate the refresh token |
| `/auth/logout` | POST | User | Revoke all sessions |
| `/users/me` | GET | User | Get the current user's profile |
| `/users/me` | PATCH | User | Update profile, location and preferences |
| `/listings` | GET | Public | Search listings (geospatial and filters) |
| `/listings/mine` | GET | DONOR | List the donor's own listings |
| `/listings` | POST | DONOR | Create a listing (requires an APPROVED organization) |
| `/listings/:id` | GET | Public | Get one listing |
| `/listings/:id` | PATCH | DONOR | Update your own listing |
| `/listings/:id` | DELETE | DONOR, ADMIN | Cancel a listing and release its claims |
| `/claims` | GET | User | List claims. Receivers see their own, donors see claims on their listings, admins see all |
| `/claims` | POST | RECEIVER, ADMIN | Create a claim |
| `/claims/:id` | GET | User (participant) | Get one claim |
| `/claims/:id/confirm` | POST | DONOR, ADMIN | Confirm a claim |
| `/claims/:id/complete` | POST | DONOR, ADMIN | Complete a pickup using the pickup code |
| `/claims/:id/cancel` | POST | RECEIVER, DONOR, ADMIN | Cancel a pending or confirmed claim |
| `/claims/:id/rotate` | POST | RECEIVER, DONOR, ADMIN | Rotate the pickup code |
| `/organizations` | GET | Public | List approved organizations |
| `/organizations` | POST | DONOR | Submit an organization for verification |
| `/organizations/me` | GET | User | Get my organization |
| `/organizations/me` | PATCH | User | Update my organization |
| `/admin/users` | GET | ADMIN | List users (filterable) |
| `/admin/users/:id/suspend` | PATCH | ADMIN | Suspend a user |
| `/admin/reports/:id/resolve` | PATCH | ADMIN | Resolve or dismiss a report |
| `/impact/me` | GET | User | My impact records |
| `/impact/summary` | GET | Public | Platform-wide impact summary |

The full and always up-to-date list is in the Swagger documentation (see [API Documentation](#api-documentation)).

## Prerequisites

- **PostgreSQL 15+** with the PostGIS extension (`CREATE EXTENSION IF NOT EXISTS postgis`)
- **Redis 7+** for BullMQ
- **Node.js 20+** (tested on 22)
- **npm 10+**

If you use Docker, you only need Docker Desktop. It provides PostgreSQL, PostGIS and Redis for you.

## Environment Variables

The backend reads its settings from a file called `.env` inside the `api/` folder. Create it by copying the example file:

```bash
cp api/.env.example api/.env
```

Then open `api/.env` and change the values you need.

| Variable | Default | What it does |
|---|---|---|
| `DATABASE_URL`, `DIRECT_URL` | local PostgreSQL | Database connection |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection (queues and cache) |
| `QUEUE_ENABLED` | `true` | Turns background queues on or off |
| `PORT` | `3000` | Port the API runs on |
| `PUBLIC_BASE_URL` | `http://localhost:3000` | Public address of the API |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | placeholder text | Secret keys for login tokens. **Change these** |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | How long an access token lasts |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | How long a refresh token lasts |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Websites allowed to call the API |
| `THROTTLE_TTL_MS`, `THROTTLE_LIMIT` | `60000`, `120` | Rate limit: 120 requests per 60 seconds |
| `BULK_CLAIM_THRESHOLD` | `20` | Claims this size or larger need an approved organization |
| `NO_SHOW_SUSPENSION_THRESHOLD` | `3` | Missed pickups before a user is suspended |
| `NO_SHOW_SUSPENSION_DAYS` | `7` | Length of the suspension in days |
| `CO2_KG_PER_KG_FOOD` | `2.5` | kg of CO2 avoided per kg of food saved |
| `KG_PER_MEAL` | `0.4` | kg of food counted as one meal |
| `KG_PER_PORTION`, `KG_PER_ITEM`, `KG_PER_LITRE` | `0.4`, `0.5`, `1` | Used to convert listing units into kg |
| `LISTING_EXPIRY_REMINDER_HOURS` | `2` | Hours before expiry to send a reminder |
| `SEARCH_CACHE_TTL_SECONDS` | `60` | How long search results are cached |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | empty | Optional image hosting. Empty means local uploads |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | empty / `587` | Optional email settings. Empty means no emails are sent |
| `MAX_UPLOAD_SIZE_BYTES` | `5242880` | Largest upload allowed (5 MB) |

> Never commit your real `.env` file. Only `.env.example` belongs in Git.

## Running with Docker

This starts PostgreSQL with PostGIS, Redis and the API in one go.

```bash
cp api/.env.example api/.env
docker compose up -d --build
```

This will:
1. Create and migrate the PostgreSQL + PostGIS database
2. Start Redis
3. Build and start the NestJS API on port 3000

To stop everything: `docker compose down`

## Running Locally (without Docker)

You need PostgreSQL with PostGIS and Redis running on your computer first.

### Backend

```bash
cd api
cp .env.example .env     # then edit .env if needed
npm install
npx prisma migrate deploy
npm run start:dev
```

The API runs at `http://localhost:3000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Vite prints a local address, usually `http://localhost:5173`. Open it in your browser. The backend must be running at the same time.

## Backend Scripts

Run these from inside the `api/` folder.

| Command | What it does |
|---|---|
| `npm run start:dev` | Start the development server |
| `npm test` | Run unit tests |
| `npm run test:e2e` | Run end-to-end tests (needs Docker, database and Redis) |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:studio` | Open Prisma Studio to view the database |

## Frontend Scripts

Run these from inside the `frontend/` folder.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Check the code for problems |
| `npm run preview` | Preview the production build locally |

The frontend currently has no automated tests.

## Testing

Unit tests cover:

- Crypto utilities (sha256, token generation, email normalization)
- Pagination helpers (`buildPaginationMeta`, `isUniqueConstraintError`)
- Recurrence utilities (`isValidCron`, `nextCronDate`)
- Claims service edge cases (quantity validation, transaction locking)
- Auth service error handling (duplicate email, unknown user)

Run them from the `api/` folder:

```bash
npm test            # unit tests only
npm run test:e2e    # end-to-end tests (requires Docker, database and Redis)
```

## API Documentation

After starting the API, visit:

- **Swagger UI**: `http://localhost:3000/docs`
- **Health check**: `GET /health`
- **API root**: `GET /` (returns name, version and SDG tags)

## Impact Calculation

When a claim is completed, the platform records the food saved and works out the impact using these settings (see [Environment Variables](#environment-variables)):

- **CO2 avoided** uses `CO2_KG_PER_KG_FOOD` (2.5 kg of CO2 per kg of food)
- **Meals saved** uses `KG_PER_MEAL` (0.4 kg of food per meal)
- Listings measured in portions, items or litres are converted to kg using `KG_PER_PORTION`, `KG_PER_ITEM` and `KG_PER_LITRE`

## Configuration Notes

- Cloudinary needs `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. Without them, file uploads use local storage.
- Email needs SMTP settings. Without them, the mail service only logs warnings.
- PostGIS GiST indexes are created in the initial migration, and search queries use `ST_DWithin`.
- The recurring listing cron job runs every 10 minutes. Exact timing depends on the server clock.
- Search results are cached. The cache lifetime is set by `SEARCH_CACHE_TTL_SECONDS`.

## Contributing

1. Create a branch from `main`: `git checkout -b your-branch-name`
2. Make your changes and commit them with a clear message
3. Push your branch and open a Pull Request
4. Ask a teammate to review before merging

## License

MIT