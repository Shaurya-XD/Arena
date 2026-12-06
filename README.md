# Arena

Arena is a backend-focused online judge for competitive programming. The first release targets C++17. Users will be able to browse problems, submit code, and receive verdicts from a separate judge worker that compiles and runs submissions against hidden tests in restricted Docker environments.

## Project Status

The project foundation and authentication API are implemented. Users can register, sign in, retrieve their account, and sign out. The backend stores sessions in PostgreSQL and includes middleware for routes that require authentication or an administrator role.

The next module is Problem and Test Case Management.

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React, JavaScript, Vite, Tailwind CSS, Axios |
| Backend | Node.js, Express, JavaScript ES modules |
| Database | PostgreSQL 16, `pg`, SQL migrations with `node-pg-migrate` |
| Authentication | Argon2id, `express-session`, `connect-pg-simple` |
| Testing | Node.js built-in test runner |
| Judge execution | C++17 submissions in restricted Docker environments on Linux, planned |

## Project Structure

```text
Arena/
├── backend/            # Express API, migrations, and tests
├── frontend/           # React application
├── judge-worker/       # Planned submission-processing worker
├── docker/             # Planned judge execution environments
├── docs/               # Project documentation
├── .env.example        # Local PostgreSQL container settings
├── docker-compose.yml  # Local PostgreSQL service
└── README.md
```

## Prerequisites

- Node.js 24 LTS and npm
- Git
- Docker with Docker Compose

## Local Setup

### 1. Configure environment variables

Copy `.env.example` to `.env` in the project root, `backend/`, and `frontend/`.

Use the same PostgreSQL database name, username, and password in the root and backend configuration. Set the backend's `PGPORT` to the host port published by Compose, which defaults to `5433`.

In `backend/.env`, set `FRONTEND_URL=http://localhost:5173` for the default Vite development server. Generate a session secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set `SESSION_SECRET` in `backend/.env` to the generated value. Keep the real `.env` files local and commit only the `.env.example` files.

### 2. Start PostgreSQL

From the project root:

```bash
docker compose up -d
```

Wait for PostgreSQL to be healthy before applying the migrations. You can check its status with `docker compose ps`.

### 3. Start the backend

From the project root:

```bash
cd backend
npm ci
npm run migrate:up
npm run dev
```

The migrations create the `users` and `session` tables. Check the API and database connection at `http://localhost:4000/api/health/db`.

### 4. Start the frontend

From the project root in a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. The current frontend provides a system health screen for checking connectivity to the API and database.

## Local Services

| Service | Address |
|---|---|
| Frontend | `http://localhost:5173` |
| Backend | `http://localhost:4000` |
| PostgreSQL | `127.0.0.1:5433` |

## Available API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Return the API welcome message |
| `GET` | `/api/health` | Check that the API is running |
| `GET` | `/api/health/db` | Check PostgreSQL connectivity |
| `POST` | `/api/auth/register` | Create a user account with a handle, email, and password |
| `POST` | `/api/auth/login` | Verify credentials and issue the `arena.sid` session cookie |
| `GET` | `/api/auth/me` | Return the signed-in user for a valid session |
| `POST` | `/api/auth/logout` | Destroy the server-side session, clear the cookie, and return `204 No Content` |

Protected requests use the `arena.sid` cookie. The API stores session data in PostgreSQL and reads the user's current role from the database when authorizing a protected request.

## Tests

From `backend/`, run:

```bash
npm test
```

The automated tests cover registration and login input validation. Local API checks also verified registration conflicts, login, session ID rotation, protected access, role enforcement, and server-side session invalidation after logout.

## Development Roadmap

- [x] M01 — Project Foundation
- [x] M02 — Authentication and Authorization
- [ ] M03 — Problem and Test Case Management
- [ ] M04 — Code Execution Engine
- [ ] M05 — Judging and Verdict Engine
- [ ] M06 — Submission Queue and Judge Worker
- [ ] M07 — Frontend Integration
- [ ] M08 — Testing and Deployment