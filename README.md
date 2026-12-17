# Arena

Arena is an online judge for competitive programming. The first release targets C++17. From the browser, users can create an account, browse published problems, submit code, and view verdicts. A separate worker claims jobs from PostgreSQL and judges them against private test cases in restricted Docker containers.

## Project Status

The browser submission flow is implemented. Users can register, sign in, browse problem statements and samples, submit C++17 code, follow a submission until it finishes, and reopen results from their recent history. Arena restores the signed-in session after a refresh and invalidates it on sign-out.

Admins can create drafts, register test files, and publish problems through the API. The judge compiles once, runs each case in a fresh container, and compares whitespace-separated output tokens in order. It stops at the first failing case and reports its position. The worker saves the final verdict and the results of the cases it ran together.

The next module is **M08 — Testing and Deployment**.

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React, JavaScript, Vite, Tailwind CSS, Axios |
| Backend | Node.js, Express, JavaScript ES modules |
| Database and queue | PostgreSQL 16, `pg`, SQL migrations with `node-pg-migrate` |
| Authentication | Argon2id, `express-session`, `connect-pg-simple` |
| Testing | Node.js built-in test runner, local Docker fixtures, and browser checks |
| Judge execution | Node.js worker, GCC with C++17, and Linux containers on Docker |

## Project Structure

```text
Arena/
├── backend/            # Express API, migrations, and tests
├── frontend/           # React app for accounts, problems, and submissions
├── judge-worker/       # Queue polling, compilation, execution, and verdict tests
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

In `backend/.env`, set `FRONTEND_URL=http://localhost:5173`. In `frontend/.env`, set `VITE_API_URL=http://localhost:4000/api`. Use `localhost` consistently for the frontend and API when testing browser sessions.

Generate a session secret with this command.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set `SESSION_SECRET` in `backend/.env` to the generated value. Version the `.env.example` templates and keep the populated `.env` files local.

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

PostgreSQL stores the filenames and sample flags. The files hold the inputs and expected outputs. The public detail endpoint returns only sample cases. The worker reads the full test set from this directory.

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

The migrations create the `users`, `session`, `problems`, `test_cases`, `submissions`, and `submission_results` tables. Check database connectivity at `http://localhost:4000/api/health/db`.

### 5. Build and start the judge worker

Open a separate terminal at the project root and run the following.

```powershell
docker build -t arena-cpp-compiler:dev .\docker\cpp-compiler

cd backend
node ..\judge-worker\src\worker.mjs
```

Starting from `backend/` loads that directory's `.env`, including the database configuration and `PROBLEM_DATA_ROOT`. Look for `Arena worker <id> started`. The API and worker run in separate processes. Press `Ctrl+C` in the worker terminal to stop it.

### 6. Start the frontend

Open a separate terminal at the project root and run the following.

```bash
cd frontend
npm ci
npm run dev
```

Open [Arena](http://localhost:5173). To try the submission flow, create an account, sign in, open a published problem, and submit C++17 source. The detail page shows the problem statement, time and memory limits, and public samples. After submitting, the page polls for the verdict and stops when the submission reaches `FINISHED`.

Return to the problem list to see **Recent submissions**. Use **Refresh** to reload the list and **View result** to open a submission's verdict and first failing test position when applicable. On a fresh database, follow the Problem Authoring steps to publish a problem first.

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
| `POST` | `/api/submissions` | Queue a C++17 submission for a published problem as a signed-in user |
| `GET` | `/api/submissions` | Return the signed-in user's 20 most recent submissions, newest first |
| `GET` | `/api/submissions/:id` | Return the submission status and verdict to the owner or an admin |

Protected requests use the `arena.sid` cookie. The API stores session data in PostgreSQL and reads the user's current role from the database on protected requests.

## Problem Authoring

A fresh database starts with an empty problem list. To add a problem, use a local account with the `admin` role.

1. Create a draft with `POST /api/problems`. Set a positive time limit in milliseconds and a memory limit of at least 6 MiB.
2. Place its input and expected output files under `PROBLEM_DATA_ROOT/<slug>/`.
3. Register each pair of filenames and its test position through `POST /api/problems/:slug/test-cases`. Set `is_sample` to `true` to show a case publicly. It defaults to `false`.
4. Publish with `POST /api/problems/:slug/publish`. Publishing requires at least one registered case and readable input and output files for every registered case.

Once published, the problem appears in the public list and its detail page is available by slug. Test case registration is available while the problem is a draft.

## Submission Queue

Send `problem_slug` and `source_code` to `POST /api/submissions`. The optional `language` field defaults to `cpp17`. The API associates the submission with the signed-in account and returns `201 Created` with a submission ID and an initial `QUEUED` status. The browser polls `GET /api/submissions/:id` for that submission's result.

A submission moves through `QUEUED`, `JUDGING`, and `FINISHED`. The worker polls PostgreSQL and claims one job at a time using `FOR UPDATE SKIP LOCKED`. Partial indexes support the claim query and the search for expired leases.

A claim grants a 30-second lease. The worker renews it while judging, and a subsequent poll can recover a job after its lease expires. Arena allows three total attempts. If the final attempt expires, the worker records `SE` for System Error.

Only the worker holding the current, unexpired attempt can save a verdict. PostgreSQL saves the final verdict and the per-test results in one statement. The authenticated result endpoint returns the overall status and verdict, including the first failing test position when applicable.

## Running the C++ Judge Directly

Run this example from the repository root in PowerShell with Docker configured for Linux containers. Build the compiler image as shown in Local Setup. This example uses the trusted `sum.cpp` fixture and runs independently of PostgreSQL and the web API.

```powershell
@'
import { resolve } from "node:path";
import { judgeCppSubmission } from "./judge-worker/src/judge-cpp-submission.mjs";

const result = await judgeCppSubmission({
    sourcePath: resolve("docker/fixtures/sum.cpp"),
    testCases: [
        { position: 1, input: "3 5\n", expectedOutput: "8\n" },
        { position: 2, input: "2 4\n", expectedOutput: "6\n" }
    ]
});

console.log(JSON.stringify(result));
'@ | node --input-type=module
```

Expected output:

```json
{"verdict":"AC","failedTestPosition":null,"testResults":[{"position":1,"verdict":"AC"},{"position":2,"verdict":"AC"}]}
```

The compiler writes the binary into a temporary Docker volume. Each test starts a fresh non-root container with external networking disabled, a read-only root filesystem, and a read-only artifact mount. The worker sends one case's input through stdin and compares its stdout with the expected output outside the container. It removes each container after its run and removes the artifact volume when judging finishes.

## Tests

Run the authentication validator tests from `backend/`.

```bash
npm test
```

Run the verdict unit tests from the repository root.

```powershell
node --test .\judge-worker\tests\verdict.test.mjs
```

The verdict unit tests cover execution failure mapping, token comparison, and precedence when a failed run produces matching output. They run without Docker.

Run the frontend lint and production-build checks from the repository root.

```powershell
npm --prefix frontend run lint
npm --prefix frontend run build
```

To preview the compiled frontend, stop the Vite development server and keep the API running. Start the preview on the origin configured in `FRONTEND_URL`.

```powershell
npm --prefix frontend run preview -- --host localhost --port 5173 --strictPort
```

Manual browser checks covered registration, sign-in, session restoration after refresh, sign-out, problem details and samples, code submission, polling that stops at `FINISHED`, and opening results from recent history. The production preview was verified by signing in and viewing a completed `AC` submission in history.

Local API and database checks covered authentication, role and ownership enforcement, problem visibility, duplicate handling, and rejection of publishing when a registered file is missing.

Local Docker and queue checks verified all seven judge verdicts (`AC`, `WA`, `CE`, `RE`, `TLE`, `MLE`, and `OLE`), the authenticated submit-and-poll flow, competing claims, lease renewal, recovery after an abandoned claim, rejection of stale attempts, and atomic persistence of the final verdict and per-test results. `EXPLAIN` confirmed that the claim and recovery queries can use their intended partial indexes.

## Development Roadmap

- [x] M01 — Project Foundation
- [x] M02 — Authentication and Authorization
- [x] M03 — Problem and Test Case Management
- [x] M04 — Code Execution Engine
- [x] M05 — Judging and Verdict Engine
- [x] M06 — Submission Queue and Judge Worker
- [x] M07 — Frontend Integration
- [ ] M08 — Testing and Deployment