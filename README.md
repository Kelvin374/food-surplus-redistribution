# Food Surplus Redistribution Platform

A platform that connects donors with surplus food to people who can use it. It is aligned with the UN Sustainable Development Goals **SDG 2 (Zero Hunger, Target 2.1)** and **SDG 12 (Responsible Consumption and Production, Target 12.3)**.

Donors publish surplus food, receivers discover and claim it nearby, and the platform measures the environmental and social impact of each completed handover.

## Project Structure

```
food-surplus-redistribution/
├── api/              # Backend API (NestJS, Prisma, PostgreSQL)
├── frontend/         # Web client (React, TypeScript, Vite)
├── docs/             # Project documentation
├── docker-compose.yml
└── README.md
```

## Documentation

| Document | What it covers |
|---|---|
| [Setup guide](docs/setup-guide.md) | Step-by-step setup and troubleshooting |
| [API reference](docs/api-reference.md) | Every endpoint and who can use it |
| [User roles](docs/user-roles.md) | What each role can do |
| [Known issues](docs/known-issues.md) | Open bugs and questions for the team |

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

- **Auth**: registration, login, refresh token rotation, and logout (one session or all sessions)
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
- **Reviews and reports**: 1-5 star ratings after claim completion, and reports for listings and users
- **Notifications**: in-app notifications, plus email through a BullMQ queue and nodemailer
  - Events: `listing.created`, `claim.created`, `claim.completed`, `claim.expired`, `user.suspended`
  - Scheduled expiry reminders (configurable hours before expiry)
- **Files**: validated image uploads
- **Impact**: tracks kg, meals and CO2 saved, with platform-wide summary metrics
- **Admin**: user suspension and reactivation, organization approval and rejection, report resolution, platform metrics

## API Endpoints

The full list of endpoints, with who can use each one, is in [docs/api-reference.md](docs/api-reference.md). You can also try them in Swagger at `http://localhost:3000/docs`.

| Group | Base path | What it covers |
|---|---|---|
| Auth | `/auth` | Register, log in, refresh token, log out |
| Users | `/users` | Profile, password, public profiles |
| Organizations | `/organizations` | Submit and view organizations |
| Listings | `/listings` | Search, create, update and cancel surplus food |
| Claims | `/claims` | Create, confirm, complete, cancel, rotate pickup code |
| Reviews and reports | `/reviews` | Ratings and moderation reports |
| Notifications | `/notifications` | In-app notifications |
| Impact | `/impact` | kg, meals and CO2 saved |
| Files | `/files` | Image upload |
| Admin | `/admin` | Users, organizations, reports, metrics |
| General | `/` and `/health` | API information and health check |

## Prerequisites

- **PostgreSQL 15+** with the PostGIS extension (`CREATE EXTENSION IF NOT EXISTS postgis`)
- **Redis 7+** for BullMQ (not needed if `QUEUE_ENABLED=false`)
- **Node.js 20+** (tested on 22)
- **npm 10+**

If you use Docker, you only need Docker Desktop. It provides PostgreSQL, PostGIS and Redis for you.

## Environment Variables

The backend reads its settings from a file called `.env` inside the `api/` folder. Create it by copying the example file:

```bash
cp api/.env.example api/.env
```

Then open `api/.env` and change the values you need. The team shares a hosted database, so ask the lead developer for the real values. Never put real values in the README or in Git.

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

For a full walkthrough, see the [setup guide](docs/setup-guide.md).

### Backend

```bash
cd api
cp .env.example .env     # then add the values from the lead developer
npm install
npm run start:dev
```

The API runs at `http://localhost:3000`.

If you use your own empty local database, run `npx prisma migrate deploy` once before starting. Do **not** run it on the team's shared database unless the lead developer says so.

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