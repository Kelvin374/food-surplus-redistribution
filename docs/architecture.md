# Architecture

This document explains how the system is built and how the data is organized.

## System overview

```
 Browser (React app, port 5173)
        |
        |  HTTP requests (JSON, login token)
        v
 Backend API (NestJS, port 3000)
        |
        +--> PostgreSQL + PostGIS   (all data, location search)
        +--> Redis                  (queues and search cache)
        +--> Email (SMTP)           (optional)
        +--> Cloudinary             (optional image hosting)
```

| Part | Technology | Job |
|---|---|---|
| Frontend | React, TypeScript, Vite | The website people use |
| Backend | NestJS | Business rules, login, API |
| Database | PostgreSQL with PostGIS | Stores data and finds food near a location |
| Queue and cache | Redis with BullMQ | Sends notifications in the background and caches searches |

## Backend modules

The backend code is in `api/src`. Each folder is one feature.

| Folder | What it does |
|---|---|
| `auth` | Register, login, token refresh, logout |
| `users` | Profiles and password changes |
| `organizations` | Organization profiles and verification |
| `listings` | Surplus food postings and search |
| `claims` | Reservations, pickup codes, no-shows |
| `reviews` | Ratings and reports |
| `notifications` | In-app notifications |
| `impact` | kg, meals and CO2 saved |
| `files` | Image uploads |
| `admin` | Moderation tools |
| `events` | Internal events (for example `claim.completed`) that trigger notifications and impact records |
| `redis`, `prisma`, `config`, `common` | Shared building blocks (connections, settings, guards, helpers) |
| `generated` | Code created automatically by Prisma. Do not edit it |

## Database diagram

```mermaid
erDiagram
    USER ||--o| ORGANIZATION : owns
    USER |o--o{ ORGANIZATION : "reviews (admin)"
    USER ||--o{ LISTING : posts
    ORGANIZATION |o--o{ LISTING : "listed under"
    LISTING |o--o{ LISTING : "recurring parent"
    LISTING ||--o{ CLAIM : receives
    USER ||--o{ CLAIM : makes
    CLAIM ||--o{ REVIEW : "gets"
    USER ||--o{ REVIEW : writes
    USER ||--o{ REVIEW : "is rated in"
    USER ||--o{ REPORT : files
    USER |o--o{ REPORT : resolves
    USER ||--o{ NOTIFICATION : gets
    USER ||--o{ REFRESHTOKEN : has
    CLAIM ||--o| IMPACTRECORD : creates
    USER ||--o{ IMPACTRECORD : "donates (donor)"
    USER ||--o{ IMPACTRECORD : "receives (receiver)"
    LISTING |o--o{ IMPACTRECORD : "counted in"
```

If the diagram shows as plain text, view the file on GitHub. GitHub draws it for you.

## Data models

The schema is in `api/prisma/schema.prisma`. All ids are UUIDs.

### User
An account. Key fields: `name`, `email` (unique), `passwordHash`, `role`, `phone`, `latitude`, `longitude`, `radiusKm` (search radius, default 5 km), `dietaryPrefs`, `emailNotifs`, `inAppNotifs`, suspension fields (`isSuspended`, `suspendedUntil`, `suspensionReason`) and `noShowCount`.

### Organization
A donor or charity profile. Each user can own **one** organization. It starts as `PENDING` and an admin sets it to `APPROVED` or `REJECTED`, with a `reviewNote`. Key fields: `name`, `type`, `registrationNumber`, `address`, contact details and `documentUrl`.

### Listing
Surplus food posted by a donor. Key fields: `title`, `category`, `quantity`, `quantityLeft`, `unit`, `dietaryTags`, `allergens`, `photoUrl`, location, pickup window (`pickupStart`, `pickupEnd`), `expiresAt` and `status`. A listing can repeat on a schedule (`isRecurring`, `recurringCron`, `recurringUntil`, `recurringTimezone`). Each repeat is its own listing that points to its parent.

### Claim
A receiver's reservation on a listing. Key fields: `quantity`, `status`, `pickupCodeHash` (the code is stored hashed, never in plain text), `pickupCodeLast4` (shown as a hint), `expiresAt`, and timestamps for confirmed, completed and cancelled.

### Review
A 1-5 star `rating` and a `comment`, written by one user about another after a claim. Each person can review a claim only once.

### Report
A moderation report about a listing or a user (`targetType` and `targetId`). Status is `OPEN`, `RESOLVED` or `DISMISSED`.

### Notification
An in-app message for one user, with a `type`, `title`, `body` and `readAt` (empty means unread).

### ImpactRecord
Created for each completed claim: `kgSaved`, `mealsSaved` and `co2Avoided`. It links the donor, the receiver, the claim and the listing.

### RefreshToken
Supports staying logged in. Tokens are stored hashed. Tokens that come from the same login share a `familyId`, so if an old token is reused, the whole family can be revoked.

## Status values

| Enum | Values |
|---|---|
| Role | `DONOR`, `RECEIVER`, `VOLUNTEER`, `ADMIN` |
| OrgStatus | `PENDING`, `APPROVED`, `REJECTED` |
| ListingStatus | `AVAILABLE`, `PARTIALLY_CLAIMED`, `CLAIMED`, `PICKED_UP`, `EXPIRED`, `CANCELLED` |
| ClaimStatus | `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `EXPIRED`, `NO_SHOW` |
| ReportStatus | `OPEN`, `RESOLVED`, `DISMISSED` |
| ReportTarget | `LISTING`, `USER` |
| FoodCategory | `BAKERY`, `PRODUCE`, `PREPARED_MEALS`, `DAIRY`, `MEAT_SEAFOOD`, `PANTRY`, `BEVERAGES`, `OTHER` |
| FoodUnit | `KG`, `G`, `LITRES`, `ML`, `PORTIONS`, `MEALS`, `ITEMS`, `BOXES` |
| OrgType | `RESTAURANT`, `BAKERY`, `SUPERMARKET`, `CATERER`, `GROCERY`, `FOOD_BANK`, `SHELTER`, `COMMUNITY_FRIDGE`, `INDIVIDUAL`, `OTHER` |

## Notification types

`LISTING_CREATED`, `CLAIM_CREATED`, `CLAIM_CONFIRMED`, `CLAIM_COMPLETED`, `CLAIM_CANCELLED`, `CLAIM_EXPIRED`, `CLAIM_NO_SHOW`, `LISTING_EXPIRING`, `LISTING_EXPIRED`, `ORGANIZATION_APPROVED`, `ORGANIZATION_REJECTED`, `ACCOUNT_SUSPENDED`, `ACCOUNT_REACTIVATED`, `SYSTEM`

## Location search

Users and listings store `latitude` and `longitude`. A database trigger also fills a PostGIS `location` column from them. PostGIS then finds listings within the user's radius (`ST_DWithin`) and sorts them by distance (`ST_Distance`). Prisma does not write the `location` column. The migration creates the trigger and the indexes.

## Life of a claim

```
PENDING --> CONFIRMED --> COMPLETED   (impact record saved)
   |            |
   +--> CANCELLED / EXPIRED / NO_SHOW
```

- A claim is created as `PENDING` with a pickup code.
- When the donor completes the pickup with the code, the claim becomes `COMPLETED` and an impact record is saved.
- A claim that passes its `expiresAt` becomes `EXPIRED`.
- After repeated missed pickups, the receiver is suspended (see the settings in the README).
- The exact order of "confirm" and "complete" still needs to be confirmed by a developer. See `known-issues.md`.

## Security

- Passwords are stored as hashes (`passwordHash`).
- Pickup codes and refresh tokens are stored as hashes.
- Login uses short-lived access tokens and rotating refresh tokens.
- Requests are rate limited and protected with Helmet and CORS.
- Roles decide who can use each endpoint (see `user-roles.md`).