# User Roles

Every account has one role. The role decides which actions the user can take.

| Role | Who they are | Main purpose |
|---|---|---|
| DONOR | Restaurants, shops, charities with surplus food | Publish food and hand it over |
| RECEIVER | People or groups who need food | Find and claim food |
| VOLUNTEER | Helpers | Can submit an organization (see Open Questions) |
| ADMIN | Platform staff | Moderate users, organizations and reports |

Anyone can register as a donor, receiver or volunteer. Admin accounts are not created through registration.

## Donor

- Submit an organization for verification (`POST /organizations`)
- Update their own organization (`PATCH /organizations/me`)
- Create, update and cancel their own listings. **An APPROVED organization is required to publish a listing**
- See their own listings (`GET /listings/mine`)
- See claims made on their listings
- Confirm a claim and complete a pickup by checking the pickup code
- Cancel a claim or rotate a pickup code

## Receiver

- Search for listings near them, with filters for category, dietary tags and allergens
- Create a claim on a listing
- See their own claims
- Cancel a claim or rotate their pickup code
- Submit an organization for verification (needed for claims of 20 or more)
- Be suspended for 7 days after 3 missed pickups

## Volunteer

Volunteers can register and submit an organization (`POST /organizations`). No other endpoint is limited to this role. See Open Questions.

## Admin

- See and filter all users, and suspend or reactivate them
- Approve or reject organizations
- Resolve or dismiss reports
- See platform metrics
- Cancel any listing
- See all claims, and create, confirm, complete, cancel or rotate claims

## Actions anyone can do (no login)

- Search and view listings (`GET /listings`)
- View the public profile of an approved organization (`GET /organizations/:id`)
- View a user's public profile (`GET /users/:id`)
- See the platform-wide impact summary (`GET /impact/summary`)

## Actions for any logged-in user

- View and update their profile, and change their password (`/users/me`)
- See their own impact records (`GET /impact/me`)
- See and manage their notifications
- Log out

## Typical flow

1. A donor registers and submits their organization.
2. An admin approves the organization.
3. The donor publishes a listing.
4. A receiver finds the listing and creates a claim.
5. The claim gets a pickup code.
6. The donor confirms the claim and completes the pickup with the code.
7. An impact record is saved.

## Open Questions

These need an answer from the developers. They are also listed in `known-issues.md`.

- What can a VOLUNTEER do, apart from submitting an organization?
- How is the first ADMIN account created?
- What is the order of "confirm" and "complete" on a claim?
- Who can leave a review or report, and who can upload files?