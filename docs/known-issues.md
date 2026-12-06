# Known Issues and Open Questions

This file lists things found while writing the documentation. They are not fixed by the documentation work. Each item should be confirmed by a developer, then fixed or removed from this list.

## Possible bugs

| # | Where | What looks wrong | Status |
|---|---|---|---|
| 1 | `GET /claims` | The code marks it `@Public()`, but it lists the logged-in user's claims. It probably should require login | Open |
| 2 | Swagger for `/claims/:id/confirm`, `/complete`, `/cancel`, `/rotate` | Swagger says "No Content", but the endpoints return the claim (or the new pickup code) | Open |
| 3 | `.env` sharing | Real database and JWT secrets were shared in a chat. They should be changed (rotated) and shared through a private channel | Open |

## Questions for the team

| # | Question | Answer |
|---|---|---|
| 1 | How is "meals saved" calculated? (Probably kg divided by `KG_PER_MEAL`) | |
| 2 | What is the order of **confirm** and **complete** for a claim? | |
| 3 | How is the first ADMIN user created? | |
| 4 | What can a VOLUNTEER do? No endpoint seems to use this role | |
| 5 | How does the frontend find the backend address? | |
| 6 | Which frontend screens are finished for each role? | |