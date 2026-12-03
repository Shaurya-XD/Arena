# Arena

An online judge and sandboxed code execution platform
for solving competitive programming problems.

Arena aims to compile, execute and evaluate C++ and
Python submissions against predefined test cases
inside restricted Docker environments.

## Tech Stack

- Frontend: React, JavaScript, Vite, Tailwind CSS
- Backend: Node.js, Express.js
- Database: PostgreSQL
- API Communication: Axios, REST APIs
- Execution Environment: Docker, Linux (planned)
- Version Control: Git, GitHub

## Project Structure

```text
Arena/
├── frontend/       # React application
├── backend/        # Express REST API
├── judge-worker/   # Planned code execution worker
├── docker/         # Planned execution environments
├── docs/           # Project documentation
├── docker-compose.yml
└── README.md
```

## Prerequisites

- Node.js 24 LTS
- npm
- Git
- Docker and Docker Compose

## Local Setup

### 1. Configure environment variables

Copy each `.env.example` file to `.env`
in its respective directory:

- Root directory
- Backend directory
- Frontend directory

Set matching PostgreSQL credentials in the root
and backend environment files.

### 2. Start PostgreSQL

From the project root:

```bash
docker compose up -d
```

### 3. Start the backend

```bash
cd backend
npm install
npm run dev
```

### 4. Start the frontend

From the project root in a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

## Local Services

| Service | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:4000 |
| PostgreSQL | localhost:5433 |

## Available API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | / | API welcome message |
| GET | /api/health | Backend health check |
| GET | /api/health/db | Database connectivity check |

## Development Roadmap

- [x] M01 - Project Foundation
- [ ] M02 - Authentication and Authorization
- [ ] M03 - Problem and Test Case Management
- [ ] M04 - Code Execution Engine
- [ ] M05 - Judging and Verdict Engine
- [ ] M06 - Submission Queue and Judge Worker
- [ ] M07 - Frontend Integration
- [ ] M08 - Testing and Deployment

## Project Status

Under active development. The application foundation
has been implemented. Authentication, problem management
and sandboxed code execution are not yet implemented.