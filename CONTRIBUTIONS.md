# Contributions

This log is based on the repository's commit history and pull requests. Each member should review their own entry and correct or extend it before submission, since the log is used together with the peer evaluations.

## Kelvin374

Role: Backend, integration and deployment lead .

Built the NestJS backend: the Prisma schema and migrations, application bootstrap, the notifications module, authentication, listings with PostGIS search, claims, organisations, reviews, impact and admin modules, and the seed script with known test pickup codes. Integrated the frontend modules into the shared client/ folder and restructured the repository into api/ and client/. Fixed the listings loading bug caused by an early return in the query parameter loop, and the Organization type error. Deployed the backend to Render and the frontend to Vercel, fixed the Dockerfile so prisma generate works during the build, and connected the two with the Vercel rewrite and CORS configuration. Wrote the unit and end-to-end tests and the project documentation.

Commits: initial commit, schema and bootstrap, frontend modules, folder restructure, Dockerfile fixes, Vercel and Render connection, documentation and tests (14 commits on main).

## Zaina Joy

Role: Donor frontend.

Built the donor experience in pull request #1 (feat/donor-frontend): login and registration pages, the donor dashboard, create, edit and list-my-listings pages, the organisation verification page, the profile page, shared UI components (buttons, inputs, status badges, layout), the authentication context, and the service layer for auth, listings, organisations and users. The pull request was merged on 5 December 2026. [Confirm whether the merge commit author JOY ONGARO is the same person and add any other work.]

## ruthie-jk

Role: Receiver frontend .

Built the receiver experience: the browse page and listing details page with their styles, the claim service and claim types, and updates to the login and registration pages. The work is in the commit "Build receiver browsing and claim experience" on 6 December 2026. [Add anything else you built, and whether it was reviewed through a pull request.]

## Queenbean Mary

Role: Documentation and repository structure [confirm role].

Moved the backend files into the api/ folder and updated the docker-compose paths to match (branch restructure-api-folder, 2 commits). On the docs/update-readme branch, rewrote the README for the api and frontend structure and added a setup guide with known issues, a user roles section and an API reference (4 commits). [Confirm that the GitHub username jebet0002 belongs to this person, and add anything else built. Note that neither branch appears to be merged into main yet.]

## Collaboration Notes

The team used feature branches (feat/donor-frontend, restructure-api-folder, docs/update-readme and test), and the donor frontend was merged through pull request #1. Much of the later work was committed directly to main, and the other two branches have not yet been merged through pull requests.