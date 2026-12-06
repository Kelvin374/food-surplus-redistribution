# API Reference

This page lists every endpoint of the backend API. For request and response fields, try each endpoint in the Swagger page at `http://localhost:3000/docs`.

## How to read the Auth column

| Value | Meaning |
|---|---|
| Public | No login needed |
| Login | Any logged-in user |
| DONOR, RECEIVER, ... | Only users with one of these roles |

Endpoints that need a login expect an access token. Get one from `POST /auth/login`. In Swagger, click **Authorize** and paste the token.

## General

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | Public | API information (name, version, SDG tags) |
| GET | `/health` | Public | Health check for the database and cache |

## Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a new account |
| POST | `/auth/login` | Public | Log in with email and password |
| POST | `/auth/refresh` | Public | Get a new token pair using a refresh token |
| POST | `/auth/logout` | Login | Log out (one session or all sessions) |

## Users

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/users/me` | Login | Get my profile |
| PATCH | `/users/me` | Login | Update my profile, location and preferences |
| PATCH | `/users/me/password` | Login | Change my password |
| GET | `/users/:id` | Public | Public profile with average rating |

## Organizations

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/organizations` | DONOR, RECEIVER, VOLUNTEER | Submit an organization for verification |
| GET | `/organizations/me` | Login | Get my organization |
| PATCH | `/organizations/me` | DONOR, RECEIVER, VOLUNTEER | Update my organization |
| GET | `/organizations/:id` | Public | Public profile of an approved organization |

## Listings

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/listings` | Public | Search listings (location radius and filters) |
| GET | `/listings/mine` | DONOR | List my own listings |
| POST | `/listings` | DONOR | Create a listing (needs an APPROVED organization) |
| GET | `/listings/:id` | Public | Get one listing |
| PATCH | `/listings/:id` | DONOR | Update my listing |
| DELETE | `/listings/:id` | DONOR, ADMIN | Cancel a listing and release its claims |

## Claims

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/claims` | Login (see note) | List claims. Receivers see their own, donors see claims on their listings, admins see all |
| POST | `/claims` | RECEIVER, ADMIN | Create a claim |
| GET | `/claims/:id` | Login | Get one claim |
| POST | `/claims/:id/confirm` | DONOR, ADMIN | Confirm that the receiver picked up the food |
| POST | `/claims/:id/complete` | DONOR, ADMIN | Complete a pickup using the pickup code |
| POST | `/claims/:id/cancel` | RECEIVER, DONOR, ADMIN | Cancel a pending or confirmed claim |
| POST | `/claims/:id/rotate` | RECEIVER, DONOR, ADMIN | Rotate the pickup code |

Note: in the code, `GET /claims` is marked public, but it is meant for logged-in users. See `known-issues.md`.

## Reviews and Reports

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/reviews` | Login (role not confirmed) | Create a review after a completed pickup |
| GET | `/reviews/users/:id` | Login (not confirmed) | List public reviews for a user |
| POST | `/reviews/reports` | Login (role not confirmed) | Report a listing or a user |
| PATCH | `/reviews/reports/:id/resolve` | ADMIN (not confirmed) | Resolve or dismiss a report |

## Notifications

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/notifications` | Login | List my notifications |
| GET | `/notifications/unread-count` | Login | Number of unread notifications |
| PATCH | `/notifications/read/:id` | Login | Mark one notification as read |
| PATCH | `/notifications/read-all` | Login | Mark all notifications as read |

## Impact

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/impact/me` | Login | My impact records |
| GET | `/impact/my-donor` | Login | Impact of the food I donated |
| GET | `/impact/my-receiver` | Login | Impact of the food I received |
| GET | `/impact/summary` | Public | Platform-wide impact summary |
| GET | `/impact/metrics` | Public | Platform impact metrics for the dashboard |

## Files

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/files/upload` | Login (role not confirmed) | Upload an image. The image is validated first |

## Admin

Every endpoint in this section needs the ADMIN role.

| Method | Path | Description |
|---|---|---|
| GET | `/admin/users` | List users, with optional filters |
| GET | `/admin/users/:id` | Get a user for moderation |
| PATCH | `/admin/users/:id/suspend` | Suspend a user |
| PATCH | `/admin/users/:id/reactivate` | Reactivate a suspended user |
| GET | `/admin/organizations` | List organizations, optionally by status |
| PATCH | `/admin/organizations/:id/review` | Approve or reject an organization |
| GET | `/admin/reports` | List reports |
| PATCH | `/admin/reports/:id/resolve` | Resolve or dismiss a report |
| GET | `/admin/metrics` | Platform moderation metrics |

## Items marked "not confirmed"

For these endpoints the route list did not show who may use them. Check them in Swagger or ask a developer.