# HarvestBridge — Food Surplus Redistribution Platform Frontend

A responsive React + TypeScript web application frontend for the **Food Surplus Redistribution Platform** NestJS + PostgreSQL/PostGIS API, supporting **UN SDG 2 (Zero Hunger)** and **UN SDG 12 (Responsible Consumption & Production)**.

---

## Tech Stack

- **Framework**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **State & Server Cache**: TanStack React Query v5 + React Context
- **HTTP Client**: Axios (with JWT interceptors & normalized NestJS error handling)
- **Routing**: React Router v6
- **Forms & Validation**: React Hook Form + Zod
- **Maps & Geolocation**: Leaflet + OpenStreetMap tiles + `leaflet.markercluster` + Nominatim geocoding
- **Charts**: Recharts (Area, Donut/Pie, and Bar charts)
- **Icons**: Lucide React

---

## Getting Started

### Prerequisites
- Node.js 18+ (tested on Node 20)
- npm 9+

### Installation & Running

```bash
npm install
npm run dev
```

The dev server starts on `http://localhost:5173` (bound to `0.0.0.0`).

### Production Build & Typecheck

```bash
npm run lint
npm run build
```

---

## Connecting to the NestJS Backend API

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `VITE_API_BASE_URL` to your running NestJS backend URL (defaults to `http://localhost:3000/api`):
   ```env
   VITE_API_BASE_URL=http://localhost:3000/api
   VITE_DEMO_MODE=false
   ```
3. Ensure CORS is enabled on your NestJS server (`app.enableCors()`) for your frontend origin (e.g. `http://localhost:5173`).

### Authentication & JWT Handling
- `POST /auth/login` and `POST /auth/register` return `{ accessToken, expiresIn, user }`.
- Tokens and expiration timestamps are persisted in `localStorage` (`hb_access_token`, `hb_token_expires_at`).
- Every Axios request attaches `Authorization: Bearer <token>`.
- `401 Unauthorized` responses automatically clear credentials and trigger a clean redirect to `/auth`.

### Interactive Demo Mode (No Backend Required)
If the NestJS backend is not running locally, click **"Demo Mode"** in the header or use the **Instant Role Sandbox** buttons on `/auth` or `/` to test all 4 roles (`DONOR`, `RECEIVER`, `VOLUNTEER`, `ADMIN`) with an in-memory PostGIS-aware Axios adapter.

---

## Implemented API Endpoints & Role Permissions

| Domain | Endpoints | Roles |
| --- | --- | --- |
| **Auth** | `POST /auth/login`, `POST /auth/register` | Guest |
| **Users** | `GET /users/me`, `PUT /users/me`, `GET /users/:id`, `GET /users` | Authenticated / Admin |
| **Organizations** | `GET /organizations`, `GET /organizations/:id`, `POST /organizations`, `PUT /organizations/:id` | Donor / Admin |
| **Listings** | `GET /listings` (spatial + filters + pagination), `GET /listings/:id`, `POST /listings` (multipart), `PUT /listings/:id` | Public / Donor |
| **Claims** | `GET /claims`, `POST /claims`, `PUT /claims/:id` | Receiver / Donor / Admin |
| **Reviews** | `GET /reviews`, `POST /reviews` | Authenticated |
| **Reports** | `POST /reports`, `GET /reports`, `PUT /reports/:id` | Authenticated / Admin |
| **Notifications** | `GET /notifications`, `PUT /notifications/:id/read`, `PUT /notifications/read-all` | Authenticated |
| **Impact** | `GET /impact/metrics`, `GET /impact/my-donor`, `GET /impact/my-receiver` | Public / Donor / Receiver |
| **Admin** | `GET /admin/metrics`, `GET /admin/users`, `GET /admin/organizations`, `GET /admin/reports` | Admin |

---

## Component Library Overview

### Layout & Navigation
- `src/components/layout/AppLayout.tsx`: Responsive header with role-aware links, live unread notifications bell dropdown, user avatar + role badge, Live API / Demo Mode toggle, and mobile drawer menu.

### Listings & Spatial Map
- `src/components/listings/ListingCard.tsx`: Displays title, category, quantity/unit, Cloudinary `photoUrl` with inline SVG fallback, expiration countdown, PostGIS distance (`X.X km`), status badge, recurring indicator, and status-specific actions (`AVAILABLE`, `PARTIALLY_CLAIMED`, `CLAIMED`, `PICKED_UP`, `EXPIRED`, `CANCELLED`).
- `src/components/listings/ListingForm.tsx`: Create/Edit listing form with Zod validation, multipart photo upload & preview (`jpg`/`png`/`webp`), Nominatim address geocoding, and **Recurring Logic UI** (cron presets + custom 5-part cron + `recurringUntil` + dynamic `nextRecurringAt` preview).
- `src/components/map/ListingsMap.tsx`: Leaflet + OpenStreetMap interactive map with `leaflet.markercluster` clustering, user location radius circle (`1–50 km`, default `5 km`), lat/lng & address search inputs, and responsive ListingCard drawer/bottom sheet on marker click.

### Claims, Reviews & Moderation
- `src/components/claims/ClaimFormModal.tsx`: Quantity-validated claim creation with instant 4-digit pickup verification code generation & display.
- `src/components/claims/ReviewModal.tsx`: Post-completion 1–5 star rating and review modal.
- `src/components/common/ReportModal.tsx`: Safety/compliance report submission modal.
- `src/components/notifications/NotificationsPanel.tsx`: Event timeline supporting all 11 `NotificationType` values with click-to-mark-read and mark-all-read.

### Common Primitives
- `src/components/common/StatusBadge.tsx`: Status badges for `ListingStatus`, `ClaimStatus`, `OrganizationStatus`, `ReportStatus`, and `Role`.
- `src/components/common/Skeletons.tsx`: Card, table, and chart loading skeletons.
- `src/components/common/ErrorState.tsx`: Graceful handling for `401`, `403`, `404`, `500` (with retry), and network-offline states.
- `src/components/common/Modal.tsx`: Accessible modal dialog with Escape-key dismissal.

---

## TypeScript Models & Validation

- **API Types & State Transitions**: `src/types/api.ts` (all enums, entities, DTOs, `VALID_LISTING_TRANSITIONS`, `VALID_CLAIM_TRANSITIONS`)
- **Zod Validation Schemas**: `src/schemas/validation.ts`
