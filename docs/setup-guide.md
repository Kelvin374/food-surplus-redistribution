# Setup Guide

This guide takes you from nothing to a running copy of the project on your computer.

## 1. Install the tools

| Tool | Why you need it | Check it |
|---|---|---|
| Git | Download and share the code | `git --version` |
| Node.js 20 or newer | Runs the backend and frontend | `node --version` |
| npm 10 or newer | Installs packages (comes with Node.js) | `npm --version` |
| VS Code (recommended) | Editing files | |
| Docker Desktop (optional) | Only for the Docker route in section 5 | `docker --version` |

## 2. Download the project

```bash
git clone https://github.com/Kelvin374/food-surplus-redistribution.git
cd food-surplus-redistribution
```

You will see two main folders:

- `api/` is the backend
- `frontend/` is the website

## 3. Set up the backend (`api/`)

### 3.1 Create your `.env` file

The backend needs a settings file called `.env` inside `api/`. It holds passwords and secret keys, so **it is never uploaded to GitHub**.

1. Ask the lead developer for the team's `.env` values (they share a hosted database, so you do not need to install PostgreSQL).
2. Create the file:

```bash
code api/.env
```

3. Paste the values, then save.

> **Never** paste real values into the README, a Pull Request, an issue or a public chat. If you only want to look around without the team's values, copy the example instead: `cp api/.env.example api/.env`. The backend will then expect a local PostgreSQL and Redis (see section 5 for the easy way).

A working team `.env` normally contains these settings (the values come from the lead):

```
DATABASE_URL=<ask the lead developer>
DIRECT_URL=<ask the lead developer>
JWT_ACCESS_SECRET=<ask the lead developer>
JWT_REFRESH_SECRET=<ask the lead developer>
QUEUE_ENABLED=false
PORT=3000
CORS_ORIGINS="http://localhost:5173,http://localhost:3000"
```

`QUEUE_ENABLED=false` turns off background queues, so Redis is not needed. See the README for what every setting means.

### 3.2 Install and start

```bash
cd api
npm install
npm run start:dev
```

Leave this terminal window open. The backend is running while it stays open.

### 3.3 Check that it works

Open these in your browser:

- http://localhost:3000/health should show a health status
- http://localhost:3000/docs shows the Swagger page listing every endpoint

> **Database migrations:** the team shares one hosted database. Do **not** run `npx prisma migrate deploy` unless the lead developer tells you to.

## 4. Set up the frontend (`frontend/`)

Open a **second** terminal window (keep the backend running in the first):

```bash
cd frontend
npm install
npm run dev
```

Vite prints an address, usually http://localhost:5173. Open it in your browser.

If the page cannot reach the backend, check that the address is listed in `CORS_ORIGINS` in `api/.env`, then restart the backend.

## 5. Alternative: run everything with Docker

Use this if you have no shared database values. Docker starts PostgreSQL with PostGIS, Redis and the API for you.

```bash
cp api/.env.example api/.env
docker compose up -d --build
```

Then open http://localhost:3000/docs. To stop everything:

```bash
docker compose down
```

The frontend is not part of Docker. Start it as in section 4.

## 6. Troubleshooting

| Problem | What to try |
|---|---|
| `node: command not found` | Install Node.js 20 or newer, then close and reopen the terminal |
| `npm install` fails | Check `node --version` is 20 or newer. Delete the `node_modules` folder and try again |
| Backend says it cannot connect to the database | Check `DATABASE_URL` in `api/.env`. Passwords with special characters such as `@` may need URL encoding (`@` becomes `%40`). Ask the lead |
| `Port 3000 is already in use` | Another program is using the port. Close it, or change `PORT` in `api/.env` |
| Frontend loads but shows network or CORS errors | Make sure the backend is running and the frontend address is in `CORS_ORIGINS` |
| `docker compose` fails to build | Make sure Docker Desktop is open and running |
| Changes do not show up in Git | Save the file in VS Code (**Ctrl+S**) |
| `git status` lists `.env` | Stop. Do not commit it. Ask the team for help |