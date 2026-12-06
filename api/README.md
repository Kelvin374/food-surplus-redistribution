# Food Surplus Redistribution Platform

Backend API for a food surplus redistribution platform aligned with UN Sustainable Development Goals **SDG 2 (Zero Hunger, Target 2.1)** and **SDG 12 (Responsible Consumption and Production, Target 12.3)**.

The platform enables donors to publish surplus food, receivers to discover and claim it nearby, and measures the environmental and social impact of each completed handover.

## Architecture

Built with **NestJS 12** (ESM-only), **Prisma 7** (PostgreSQL + PostGIS), **Redis/BullMQ** for queues, **JWT** authentication, **Helmet** and **CORS** security headers, **Swagger** API docs, and **Jest** for testing.

### Key Models

- **User** — Accounts with roles (DONOR/RECEIVER/VOLUNTEER/ADMIN), location tracking, suspension state
- **Organization** — Donor/charity profiles with APPROVED/PENDING/REJECTED status, verified by admin
- **Listing** — Surplus food postings with geospatial search (PostGIS ST_DWithin), recurring templates, expiry management
- **Claim** — Receiver reservation with SHA-256 hashed pickup codes, concurrency-safe locking, no-show suspension
- **Review** — 1-5 star ratings after completed pickups
- **Report** — Moderation system for listings and users
- **ImpactRecord** — kg saved, meals saved, CO2 avoided per completed claim
- **RefreshToken** — Rotating refresh tokens with family-based revocation and reuse detection

### Core Features

- **Auth** — Registration, login, refresh token rotation, logout revoking all sessions
- **Organizations** — Submit profiles for admin verification; only APPROVED organizations can publish listings
- **Listings** — Create, update, cancel, and search surplus food using PostGIS geospatial queries
  - `ST_DWithin` for radius search
  - `ST_Distance` for sorting by proximity
  - Filter by category, dietary tags, allergens
  - Recurring listing templates via cron expressions
  - Automatic expiry and expiration reminder cron jobs
- **Claims** — Reserve, confirm, complete, and cancel pickups
  - SHA-256 hashed pickup codes (last 4 characters shown as hint)
  - Code rotation endpoint
  - Transactional locking with `SELECT ... FOR UPDATE`
  - No-show suspension after N missed pickups
  - Bulk claim threshold (>= 20 requires APPROVED organization)
- **Reviews** — 1-5 star ratings after claim completion; admin report resolution system
- **Notifications** — In-app notifications + email via BullMQ queue + nodemailer
  - Event-driven: listing.created, claim.created, claim.completed, claim.expired, user.suspended
  - Scheduled: expiry reminders (configurable hours before expiry)
- **Impact** — Track kg/meals/CO2 saved; platform-wide summary metrics
- **Admin** — User suspension/reactivation, organization approval/rejection, report resolution, platform metrics

### API Endpoints (selected)

| Path | Method | Auth | Description |
|------|--------|------|-------------|
| `/auth/register` | POST | Public | Register as donor/receiver/volunteer |
| `/auth/login` | POST | Public | Login, return access/refresh token pair |
| `/auth/refresh` | POST | Public | Rotate refresh token |
| `/auth/logout` | POST | User | Revoke all sessions |
| `/users/me` | GET | User | Get current user profile |
| `/users/me` | PATCH | User | Update profile, location, preferences |
| `/listings` | GET | Public | Search listings (geospatial + filters) |
| `/listings/mine` | GET | DONOR | List donor's own listings |
| `/listings` | POST | DONOR | Create a new listing (requires APPROVED org) |
| `/listings/:id` | GET | Public | Get one listing |
| `/listings/:id` | PATCH | DONOR | Update own listing |
| `/listings/:id` | DELETE | DONOR/ADMIN | Cancel listing + release claims |
| `/claims` | GET | User/Donor/Admin | List claims for authenticated user |
| `/claims` | POST | RECEIVER | Create a new claim |
| `/claims/:id` | GET | Participant | Get one claim |
| `/claims/:id` | POST | DONOR | Confirm claim |
| `/claims/:id` | POST | DONOR | Complete claim (verify pickup code) |
| `/claims/:id` | POST | RECEIVER/Donor/Admin | Cancel claim |
| `/claims/:id/rotate` | POST | RECEIVER | Rotate pickup code |
| `/organizations` | GET | Public | List approved organizations |
| `/organizations` | POST | DONOR | Submit organization for verification |
| `/organizations/me` | GET | User | Get my organization |
| `/organizations/me` | PATCH | User | Update own organization |
| `/admin/users` | GET | ADMIN | List users (filterable) |
| `/admin/users/:id/suspend` | PATCH | ADMIN | Suspend user |
| `/admin/reports/:id/resolve` | PATCH | ADMIN | Resolve/dismiss report |
| `/impact/me` | GET | User | My impact records |
| `/impact/summary` | GET | Public | Platform-wide impact summary |

### Prerequisites

- **PostgreSQL 15+** with PostGIS extension (`CREATE EXTENSION IF NOT EXISTS postgis`)
- **Redis** 7+ for BullMQ
- **Node 20+** (tested on 22)
- **npm 10+**

### Environment Variables

See `.env.example` for all required variables. Key ones:

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/food_surplus?schema=public"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/food_surplus?schema=public"
REDIS_URL="redis://localhost:6379"
JWT_ACCESS_SECRET="replace-with-a-long-random-access-secret-32chars"
JWT_REFRESH_SECRET="replace-with-a-long-random-refresh-secret-32chars"
CLOUDINARY_CLOUD_NAME=""       # optional; leave empty for local uploads
SMTP_HOST=""                  # optional; leave empty for no email
```

### Docker Deployment

See `docker-compose.yml` for a full-stack setup (Postgres+PostGIS, Redis, API).

```bash
docker compose up -d
```

This will:
1. Create and migrate the Postgres+PostGIS database
2. Start Redis
3. Build and start the NestJS API on port 3000

### Development

```bash
# Install
npm install

# Run migrations
npx prisma migrate deploy

# Start dev server
npm run start:dev

# Run unit tests
npm test

# Run e2e tests
npm run test:e2e

# Generate Prisma client
npm run prisma:generate

# View database in Prisma Studio
npm run prisma:studio
```

### Testing

All 13 unit tests pass, covering:

- Crypto utilities (sha256, token generation, email normalization)
- Pagination helpers (buildPaginationMeta, isUniqueConstraintError)
- Recurrence utilities (isValidCron, nextCronDate)
- Claims service edge cases (quantity validation, transaction locking)
- Auth service error handling (duplicate email, unknown user)

Run with:

```bash
npm test          # unit tests only
npm run test:e2e  # e2e tests (requires Docker/DB/Redis)
```

### API Documentation

After starting the API, visit:

- **Swagger UI**: `http://localhost:3000/docs`
- **Health check**: `GET /health`
- **API root**: `GET /` (returns name, version, SDG tags)

### Roadmap / Known Limitations

- Cloudinary integration requires setting `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Email requires SMTP configuration; otherwise MailService logs warnings only
- PostGIS GiST indexes are created in the initial migration; queries use `ST_DWithin`
- Recurring listing cron runs every 10 minutes; precise timing depends on server clock
- No-search cache invalidation on listing changes; TTL configurable via `SEARCH_CACHE_TTL_SECONDS`
- File uploads default to local storage; set Cloudinary env vars for CDN uploads

### License

MIT