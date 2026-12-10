# Arena

Arena is a backend-focused online judge for competitive programming. The first release targets C++17. Users can browse published problems and their sample cases. The standalone judge worker can compile C++17 and run test cases in restricted Docker containers. In the planned submission flow, the worker will process queued submissions and record verdicts.

## Project Status

The project foundation, authentication, problem management, and standalone code execution engine are implemented. Users can register, sign in, view their account, and sign out. Admins can create draft problems, register test files, and publish problems once their test files are ready. Public endpoints expose published problems and their sample cases.

The execution engine compiles once, runs each test in a fresh container, and reports stdout, stderr, exit status, and resource-limit outcomes. Local checks use trusted fixtures. The next module is **M05 — Judging and Verdict Engine**.

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React, JavaScript, Vite, Tailwind CSS, Axios |
| Backend | Node.js, Express, JavaScript ES modules |
| Database | PostgreSQL 16, `pg`, SQL migrations with `node-pg-migrate` |
| Authentication | Argon2id, `express-session`, `connect-pg-simple` |
| Testing | Node.js built-in test runner and local Docker fixtures |
| Judge execution | Node.js worker, GCC with C++17, and Linux containers on Docker |

## Project Structure

```text
Arena/
├── backend/            # Express API, migrations, and tests
├── frontend/           # React application
├── judge-worker/       # C++ compilation, test execution, and Docker lifecycle
├── docker/             # Compiler image and trusted C++ fixtures
├── docs/               # Project documentation
├── .env.example        # Local PostgreSQL container settings
├── docker-compose.yml  # Local PostgreSQL service
└── README.md
```

## Prerequisites

- Node.js 24 LTS and npm
- Git
- Docker with Docker Compose and Linux container support

## Local Setup

### 1. Configure environment variables

Copy `.env.example` to `.env` in the project root, `backend/`, and `frontend/`.

Use the same PostgreSQL database name, username, and password in the root and backend configuration. Set the backend's `PGPORT` to the host port published by Compose, which defaults to `5433`.

In `backend/.env`, set `FRONTEND_URL=http://localhost:5173` for the default Vite development server. Generate a session secret with this command.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set `SESSION_SECRET` in `backend/.env` to the generated value. Keep the real `.env` files local and commit only the `.env.example` files.

### 2. Configure private test data

Set `PROBLEM_DATA_ROOT` in `backend/.env` to an absolute path outside the repository and the frontend's public directory. A Windows setup can use this example.

```dotenv
PROBLEM_DATA_ROOT=D:/Online_Judge/Arena-data
```

Create one directory per problem using its slug as the directory name.

```text
Arena-data/
└── sum-two-integers/
    ├── sample-1.in
    ├── sample-1.out
    ├── hidden-1.in
    └── hidden-1.out
```

PostgreSQL stores the filenames and sample flags. The files hold the actual inputs and expected outputs. The public detail endpoint reads and returns only the files for cases marked as samples.

### 3. Start PostgreSQL

Run this from the project root.

```bash
docker compose up -d
```

Wait for PostgreSQL to be healthy before applying the migrations. Check its status with `docker compose ps`.

### 4. Start the backend

Run these commands from the project root.

```bash
cd backend
npm ci
npm run migrate:up
npm run dev
```

The migrations create the `users`, `session`, `problems`, and `test_cases` tables. Check the API's database connection at `http://localhost:4000/api/health/db`.

### 5. Start the frontend

Open a separate terminal at the project root and run the following.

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
| `GET` | `/api/problems` | List published problems |
| `GET` | `/api/problems/:slug` | Return a published problem's statement, limits, and public samples |
| `POST` | `/api/problems` | Create a draft problem as an admin |
| `POST` | `/api/problems/:slug/test-cases` | Register test filenames on a draft as an admin |
| `POST` | `/api/problems/:slug/publish` | Verify the registered files and publish the draft as an admin |

Protected requests use the `arena.sid` cookie. The API stores session data in PostgreSQL and reads the user's current role from the database on protected requests.

## Problem Authoring

A fresh database starts with an empty problem list. To add a problem, use a local account with the `admin` role.

1. Create a draft with `POST /api/problems`.
2. Place its input and expected output files under `PROBLEM_DATA_ROOT/<slug>/`.
3. Register each pair of filenames and its test position through `POST /api/problems/:slug/test-cases`. Set `is_sample` to `true` for cases you want to show publicly. It defaults to `false`.
4. Publish with `POST /api/problems/:slug/publish`. Publishing requires at least one registered case and readable input and output files for every registered case.

Once published, the problem appears in the public list and its detail page is available by slug. Test case registration is available while the problem is a draft.

## Running the C++ Worker

Run this example from the repository root in PowerShell with Docker configured for Linux containers. It uses the trusted `sum.cpp` fixture and runs independently of PostgreSQL and the web API.

```powershell
docker build -t arena-cpp-compiler:dev .\docker\cpp-compiler

@'
import { resolve } from "node:path";
import { withCompiledCppArtifact } from "./judge-worker/src/compile-cpp.mjs";
import { runCppTest } from "./judge-worker/src/run-cpp-test.mjs";

const result = await withCompiledCppArtifact(
    resolve("docker/fixtures/sum.cpp"),
    (artifactVolume) => runCppTest({ artifactVolume, input: "3 5\n" })
);

console.log(JSON.stringify({ exitCode: result.exitCode, stdout: result.stdout }));
'@ | node --input-type=module
```

Expected output:

```json
{"exitCode":0,"stdout":"8\n"}
```

The compiler writes the binary into a temporary Docker volume. Each test starts a fresh non-root container with external networking disabled, a read-only root filesystem, and a read-only artifact mount. The worker sends one test's input through stdin and captures stdout and stderr outside the container. It removes each container after its run and removes the artifact volume when the compiled binary is no longer needed.

## Tests

Run the automated validator tests from `backend/`.

```bash
npm test
```

The automated tests cover registration and login input validation. Local API and database checks also verified session rotation and logout, role enforcement, problem and test case constraints, draft visibility, duplicate handling, and rejection of publishing when a registered file is missing.

Local Docker regression checks with trusted C++ fixtures verified successful and nonzero exits, wall-clock timeout, the 256 KiB per-stream output cap, memory-limit detection, and compiler diagnostics.

## Development Roadmap

- [x] M01 — Project Foundation
- [x] M02 — Authentication and Authorization
- [x] M03 — Problem and Test Case Management
- [x] M04 — Code Execution Engine
- [ ] M05 — Judging and Verdict Engine
- [ ] M06 — Submission Queue and Judge Worker
- [ ] M07 — Frontend Integration
- [ ] M08 — Testing and Deployment