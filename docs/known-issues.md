# Known Issues and Open Questions

This file lists things found while writing the documentation. The documentation work does not fix them. A developer should confirm each item, then fix it or remove it from this list.

## Possible bugs

| # | Where | What looks wrong | Status |
|---|---|---|---|
| 1 | `GET /claims` | The code marks it `@Public()`, but it lists the logged-in user's claims. It probably should require login | Open |
| 2 | Swagger for `/claims/:id/confirm`, `/complete`, `/cancel`, `/rotate` | Swagger says "No Content", but the endpoints return the claim (or the new pickup code) | Open |
| 3 | `.env` sharing | Real database and JWT secrets were shared in a chat. They should be changed and shared through a private channel | Open |
| 4 | Report resolution | Two endpoints resolve reports: `PATCH /admin/reports/:id/resolve` and `PATCH /reviews/reports/:id/resolve`. This may be a duplicate | Open |
| 5 | Organizations | There is no endpoint that lists all approved organizations (`GET /organizations`). Only `/organizations/me` and `/organizations/:id` exist. Is a list endpoint planned? | Open |
| 6 | Docker build | The check on commit `48aa808` ("Fix Dockerfile prisma generate env fallback") on the `test` branch shows a red failure mark | Open |
| 7 | `CONTRIBUTIONS.md` | Several entries do not match the repo: React 18 and Vite 5 (the frontend uses React 19 and Vite 8), Tailwind, Leaflet, React Hook Form, Zod, Vitest, and a CI/CD pipeline. Names are still `[Name]` | Open |

## Questions for the team

| # | Question | Answer |
|---|---|---|
| 1 | How is "meals saved" calculated? (Probably kg divided by `KG_PER_MEAL`) | |
| 2 | What is the order of **confirm** and **complete** for a claim? | |
| 3 | How is the first ADMIN user created? | |
| 4 | What can a VOLUNTEER do, apart from submitting an organization? | |
| 5 | How does the frontend find the backend address? | |
| 6 | Which frontend screens are finished for each role? | |
| 7 | Who can create reviews and reports, and who can upload files? The route list does not show the roles | |
| 8 | Is the `test` branch going to become `main`? The `frontend` folder is called `client` there | |