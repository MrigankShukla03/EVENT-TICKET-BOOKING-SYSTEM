# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built for the **Incubyte Software Craftsperson Apprentice** technical assessment, following strict **Test-Driven Development (Red → Green → Refactor)**, clean layered architecture, PostgreSQL transactional concurrency safety, and the **StagePass** Google Stitch UI design system.

### Live Deployed Application (Render)
- **Live Web App:** https://stagepass-web-ajrc.onrender.com
- **Live Backend Health Check:** https://stagepass-api-us18.onrender.com/api/health *(also available at `/health`)*
- **GitHub Repository:** https://github.com/MrigankShukla03/EVENT-TICKET-BOOKING-SYSTEM

---

## Table of Contents

1. [Project Overview & Problem Statement](#project-overview--problem-statement)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [Application Architecture](#application-architecture)
5. [Database Schema & Integrity](#database-schema--integrity)
6. [Business Rules Implemented](#business-rules-implemented)
7. [API Endpoint Summary](#api-endpoint-summary)
8. [Authentication & Authorization](#authentication--authorization)
9. [Local Setup & Running Guide (Windows 11 / macOS / Linux)](#local-setup--running-guide)
10. [Running Automated Tests & Test Report](#running-automated-tests--test-report)
11. [Deploying to Render](#deploying-to-render)
12. [Screenshots](#screenshots)
13. [Git Workflow](#git-workflow)
14. [Troubleshooting](#troubleshooting)
15. [My AI Usage](#my-ai-usage)

---

## Project Overview & Problem Statement

Live event ticket booking requires strict transactional accuracy: seats must never be oversold when multiple customers book simultaneously, historical ticket prices must remain immutable on past receipts even if an organizer later updates an event's price, and cancellations must only be allowed by the booking owner before the event starts while atomically restoring seats.

**StagePass** solves this with:
- A RESTful **Node.js + TypeScript + Express + Prisma + PostgreSQL 16** backend using `SELECT ... FOR UPDATE` row-level locking inside database transactions.
- A responsive **React + TypeScript + Tailwind CSS** Single Page Application faithful to the 14 Google Stitch StagePass designs (Customer Storefront + Admin Operations Console).

---

## Key Features

### Customer Capabilities
- User registration (with bcrypt password hashing and anti-privilege-escalation enforcement) and JWT login.
- Upcoming events discovery with pagination, sorting, and multi-criteria search/filtering (name, venue, category, date range, price range).
- Event details page with live seat count, quantity selector, decimal-safe live subtotal calculation, and automatic disabled states for **Sold Out** and **Already Started** events.
- Atomic ticket booking with instant booking confirmation receipt and locked historical price.
- **My Bookings** history (All / Confirmed / Cancelled tabs), detailed booking receipt view, and pre-event cancellation with automatic seat restoration.

### Administrator Capabilities
- Protected **Admin Console** (`ADMIN` role enforced both server-side via JWT RBAC middleware and client-side via `AdminRoute`).
- Live **Admin Dashboard** displaying PostgreSQL aggregates (Upcoming Events, Available Seats, Confirmed Bookings, Tickets Sold, Gross Confirmed Revenue), Low-Capacity Alerts, and Recent Bookings.
- Full event lifecycle management: Create Event (enforcing unique event codes), Edit Event, Add Seats atomically, and Delete Event with strict integrity protection (`409 Conflict` if confirmed bookings exist; preserves cancelled booking history without cascade-deleting records).

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS 3 (`@tailwindcss/forms`), React Router 7, Axios, React Hook Form, Zod |
| **Backend** | Node.js 22, TypeScript, Express 5, Prisma ORM 6, Zod, `bcryptjs`, `jsonwebtoken`, Helmet, CORS, Morgan |
| **Database** | PostgreSQL 16 (isolated `dev` and `test` containers via Docker Compose with named persistent volumes) |
| **Testing & Quality** | Vitest, Supertest, React Testing Library, `@testing-library/user-event`, ESLint 9, Prettier 3 |

---

## Application Architecture

### Backend Layered Structure (`backend/src/`)
- **`routes/`** — Express routers declaring HTTP paths, JWT auth, RBAC guards, and Zod validation middleware.
- **`controllers/`** — Thin HTTP I/O adapters with zero domain/business logic.
- **`services/`** — Domain business logic, DTO serialization, duplicate event code checks, and authorization rules.
- **`repositories/`** — Prisma queries and PostgreSQL `FOR UPDATE` transactional concurrency control.
- **`validators/`** — Zod schemas for request bodies, params, and query strings.
- **`middleware/`** — `authenticate`, `authorize`, `validateBody`, and centralized `errorHandler`.
- **`utils/`** — Decimal-safe `money.ts` (`Prisma.Decimal`), `jwt.ts`, and `password.ts`.

### Frontend Layered Structure (`frontend/src/`)
- **`services/`** — Typed Axios client (`apiClient.ts`) with Bearer token attachment and automatic `401` session-expiry handling, plus domain API modules (`authApi`, `eventsApi`, `bookingsApi`, `adminApi`).
- **`context/` & `hooks/`** — `AuthProvider` and `useAuth` managing JWT persistence and session restoration via `GET /api/auth/me`.
- **`layouts/` & `components/`** — Reusable StagePass primitives (`Badge`, `Alert`, `Modal`, `EventCard`, `EventForm`, `CustomerLayout`, `AdminLayout`, `RouteGuards`).
- **`pages/`** — Customer screens (Stitch 1–8) and Admin Console screens (Stitch 9–14).

---

## Database Schema & Integrity

Defined in `backend/prisma/schema.prisma` and `backend/prisma/migrations/20261211112842_init_schema/migration.sql`:

- **`users`**: `id (UUID PK)`, `name`, `email (UNIQUE)`, `password_hash`, `role (USER | ADMIN)`, `created_at`, `updated_at`.
- **`events`**: `id (UUID PK)`, `event_code`, `name`, `venue`, `category`, `date_time`, `ticket_price (DECIMAL(10,2))`, `seats_available (INT)`, `deleted_at (nullable)`, `created_at`, `updated_at`.
- **`bookings`**: `id (UUID PK)`, `user_id (FK -> users, ON DELETE RESTRICT)`, `event_id (FK -> events, ON DELETE RESTRICT)`, `tickets (INT)`, `ticket_price_at_booking (DECIMAL(10,2))`, `total_price (DECIMAL(10,2))`, `booking_date_time`, `status (CONFIRMED | CANCELLED)`, `created_at`, `updated_at`.

### Database-Level Safeguards
- **Decimal-safe money:** Stored as PostgreSQL `DECIMAL(10, 2)` and calculated with `Prisma.Decimal`.
- **Case-insensitive active unique event code:** Partial unique index `CREATE UNIQUE INDEX "events_event_code_active_key" ON "events" (LOWER("event_code")) WHERE "deleted_at" IS NULL`.
- **PostgreSQL `CHECK` constraints:** `ticket_price >= 0`, `seats_available >= 0`, `tickets >= 1`, `ticket_price_at_booking >= 0`, `total_price >= 0`.
- **Strict Option 4A Deletion Integrity:** `ON DELETE RESTRICT` physically blocks accidental cascade deletion of booking history. Deleting an event with confirmed bookings returns `409 Conflict`; deleting an event with only cancelled bookings soft-deletes the event (`deleted_at = NOW()`) so historical bookings remain intact.

---

## Business Rules Implemented

| Rule | Description | Enforcement |
|---|---|---|
| **Rule 1** | Unique Event Code (create & update, case-insensitive) | Service check + PostgreSQL partial unique index → `409` |
| **Rule 2** | Ticket count must be whole number ≥ 1 | Zod `.int().min(1)` + DB `CHECK` → `400` |
| **Rule 3** | Requested tickets ≤ `seatsAvailable`; failed booking never changes seats | Row-locked transaction check → `400` |
| **Rule 4** | Cannot book events that have already started | `event.date_time <= NOW()` check → `400` |
| **Rule 5** | Booking stores user, event, tickets, locked price, total, timestamp, status | Prisma `Booking` model |
| **Rule 6** | `totalPrice = ticketPriceAtBooking × tickets`, preserved if event price changes | `Prisma.Decimal` snapshot on `Booking` |
| **Rule 7** | Only the booking creator can cancel a booking | `booking.user_id !== requesterId` → `403` |
| **Rule 8** | Cancellation permitted only before event start | `event.date_time <= NOW()` check → `400` |
| **Rule 9** | Cancelling restores booked tickets to `seatsAvailable` | Atomic increment inside transaction |
| **Rule 10** | Cancelled booking cannot be cancelled twice | `status === CANCELLED` check → `409` |
| **Rule 11** | Atomic booking & cancellation preventing concurrent overselling | PostgreSQL `SELECT ... FOR UPDATE` inside `prisma.$transaction` |

---

## API Endpoint Summary

Full request/response contracts are documented in [`docs/api-contract.md`](docs/api-contract.md).

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/health` | Public | Verifies API + PostgreSQL connectivity |
| `POST` | `/api/auth/register` | Public | Always assigns `USER` role; hashes password |
| `POST` | `/api/auth/login` | Public | Issues signed JWT |
| `GET` | `/api/auth/me` | Authenticated | Supplementary session-restore endpoint |
| `POST` | `/api/events` | **Admin** | Create event (Rule 1 unique `eventCode`) |
| `GET` | `/api/events` | Authenticated | Upcoming events (paginated & sortable) |
| `GET` | `/api/events/search` | Authenticated | Filter by name, venue, category, date range, price range |
| `GET` | `/api/events/:id` | Authenticated | Supplementary single-event read |
| `PUT` | `/api/events/:id` | **Admin** | Update event (Rule 1 unique `eventCode`) |
| `DELETE` | `/api/events/:id` | **Admin** | Strict Option 4A delete (`409` if confirmed bookings) |
| `POST` | `/api/events/:id/add-seats` | **Admin** | Atomically add seats (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically book tickets (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | Authenticated | Logged-in user's bookings |
| `GET` | `/api/bookings/:id` | Owner / Admin | Supplementary booking receipt detail |
| `POST` | `/api/bookings/:id/cancel` | **Owner Only** | Cancel pre-event booking & restore seats |
| `GET` | `/api/admin/dashboard` | **Admin** | Supplementary live KPIs, alerts & recent bookings |

---

## Authentication & Authorization

- Passwords are hashed using `bcryptjs` with configurable `BCRYPT_SALT_ROUNDS`.
- `POST /api/auth/register` strips any client-supplied `role` field and always creates `Role.USER`.
- Administrator accounts are provisioned safely via environment variables (`SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`) in `backend/prisma/seed.ts` — never hardcoded in source code.
- JWTs are signed with `JWT_SECRET` (minimum 32 characters validated on startup) and verified via `Authorization: Bearer <token>`.
- When the frontend receives a `401` for an expired or invalid token, it clears local session storage and redirects cleanly to `/login` with a session-expired notice.

---

## Local Setup & Running Guide

### Prerequisites
- **Node.js** v20+ (verified on v22.22.2) & **npm** v10+
- **Docker Desktop** (for isolated PostgreSQL 16 dev & test databases)
- **Git**

### 1. Clone & Configure Environment Variables
Copy the example environment files and set your own credentials:

```powershell
# Root Docker Compose env (PostgreSQL 16 dev on port 5433, test on port 5434)
Copy-Item .env.example .env

# Backend dev env (and backend/.env.test pointing to port 5434 for tests)
Copy-Item backend\.env.example backend\.env

# Frontend env
Copy-Item frontend\.env.example frontend\.env
```

> Make sure the passwords in `.env` match `DATABASE_URL` in `backend/.env` and `backend/.env.test`.

### 2. Start Isolated PostgreSQL 16 Containers (Docker Compose)
```powershell
docker compose up -d --wait
docker compose ps
```
- Dev DB: `127.0.0.1:5433` (`stagepass_dev`, persistent volume `stagepass_pg_dev_data`)
- Test DB: `127.0.0.1:5434` (`stagepass_test`, persistent volume `stagepass_pg_test_data`)

### 3. Install Dependencies
```powershell
npm --prefix backend install
npm --prefix frontend install
```

### 4. Apply Prisma Migrations & Seed Development Data
```powershell
# Apply migrations to dev DB, generate Prisma Client, and seed Admin + sample events
Set-Location backend
npx prisma migrate deploy
npx prisma generate
npm run prisma:seed

# Apply migrations to the isolated test DB
$env:DATABASE_URL="postgresql://stagepass_test:<your_test_password>@127.0.0.1:5434/stagepass_test?schema=public"
npx prisma migrate deploy
Set-Location ..
```

### 5. Run the Application Locally
Open two terminals from the repository root:

**Terminal 1 — Backend API (`http://localhost:4000`):**
```powershell
npm --prefix backend run dev
```

**Terminal 2 — Frontend SPA (`http://localhost:5173`):**
```powershell
npm --prefix frontend run dev
```

Open `http://localhost:5173` in your browser. Log in as a newly registered customer via `/register`, or sign in as the seeded admin using the `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` configured in your `backend/.env`.

---

## Running Automated Tests & Test Report

### Backend Tests (Vitest + Supertest against isolated PostgreSQL 16 test DB)
```powershell
npm --prefix backend test
npm --prefix backend run test:coverage
```

### Frontend Tests (Vitest + React Testing Library)
```powershell
npm --prefix frontend test
npm --prefix frontend run test:coverage
```

### Latest Verified Test Results
Full details are available in [`docs/test-report.md`](docs/test-report.md):
- **Backend:** **54 / 54 passed** (6 test files) — **92.96% statements | 84.07% branches | 100% functions | 92.96% lines** (includes 5-way concurrent overselling safety test and verified `stagepass_test` DB isolation).
- **Frontend:** **22 / 22 passed** (6 test files) — **81.05% statements | 69.07% branches | 81.05% lines** — covers central INR (`₹`, `en-IN`, `IST`) formatting, password visibility toggles, toast notifications, registration/login, event listing/search/individual filter chips, ticket subtotal & booking, sold-out/past disabled states, booking confirmation/details/cancellation modals, `AdminRoute` RBAC, and all Admin Console workflows.
- **Typecheck, ESLint & Production Builds:** **0 errors, 0 warnings** across both `backend/` and `frontend/`.

---

## Deploying to Render

This repository includes a production-ready [`render.yaml`](render.yaml) Render Blueprint that provisions:
1. **`stagepass-db`** — Managed PostgreSQL 16 database.
2. **`stagepass-api`** — Node.js Express + Prisma backend (`rootDir: backend`) with automatic Prisma migrations (`prisma migrate deploy`), idempotent admin/event seeding (`npm run prisma:seed`), health check (`/api/health`), and auto-generated `JWT_SECRET`.
3. **`stagepass-web`** — Vite React Static Site (`rootDir: frontend`) with SPA rewrite rule (`/* -> /index.html`) so deep routes (`/events`, `/bookings`, `/admin`) work cleanly on reload.

### Option A: One-Click Blueprint Deploy (Recommended)
1. Push this repository to GitHub (`https://github.com/MrigankShukla03/EVENT-TICKET-BOOKING-SYSTEM.git`).
2. In the **Render Dashboard**, click **New + → Blueprint** and connect your GitHub repository.
3. Render automatically detects `render.yaml` and prompts for the `sync: false` environment variables:
   - On **`stagepass-api`**:
     - `SEED_ADMIN_EMAIL`: your desired admin email (e.g. `admin@stagepass.local`)
     - `SEED_ADMIN_PASSWORD`: a strong admin password
     - `CORS_ORIGIN`: `https://stagepass-web.onrender.com` *(update to your actual Static Site URL once created)*
   - On **`stagepass-web`**:
     - `VITE_API_BASE_URL`: `https://stagepass-api.onrender.com/api` *(update to your actual API Web Service URL once created)*
4. Click **Apply**. Once `stagepass-api` and `stagepass-web` finish building, confirm `CORS_ORIGIN` and `VITE_API_BASE_URL` match the exact Render URLs (redeploy `stagepass-web` if you update `VITE_API_BASE_URL`, since Vite injects `VITE_*` variables at build time).

### Option B: Manual Render Setup
- **PostgreSQL:** Create a new Render PostgreSQL database and copy its **Internal Database URL**.
- **Backend Web Service:**
  - Root Directory: `backend`
  - Build Command: `npm ci --include=dev && npx prisma generate && npm run build`
  - Start Command: `npm run start:render`
  - Health Check Path: `/api/health`
  - Env Vars: `NODE_ENV=production`, `DATABASE_URL=<internal-db-url>`, `JWT_SECRET=<32+ char random string>`, `JWT_EXPIRES_IN=24h`, `BCRYPT_SALT_ROUNDS=10`, `CORS_ORIGIN=<frontend-render-url>`, `SEED_ADMIN_NAME=StagePass Admin`, `SEED_ADMIN_EMAIL=<email>`, `SEED_ADMIN_PASSWORD=<strong-password>`
- **Frontend Static Site:**
  - Root Directory: `frontend`
  - Build Command: `npm ci --include=dev && npm run build`
  - Publish Directory: `dist`
  - Redirects/Rewrites: Source `/*` → Destination `/index.html` → Action **Rewrite**
  - Env Vars: `VITE_API_BASE_URL=<backend-render-url>/api`, `VITE_APP_LOCALE=en-IN`, `VITE_APP_CURRENCY=INR`, `VITE_APP_CURRENCY_SYMBOL=₹`, `VITE_APP_TIMEZONE=Asia/Kolkata`, `VITE_APP_TIMEZONE_LABEL=IST`

---

## Screenshots

### Login Page (Accessible Password Visibility Toggle)
![StagePass Login Page](docs/screenshots/07-login-page.png)

### Upcoming Events — Search & Multi-Criteria Filter Panel
![Upcoming Events Search and Filters](docs/screenshots/01-upcoming-events-filters.jpg)

### Upcoming Events — Live Event Cards (Sold Out, Limited Availability & Available States in INR)
![Upcoming Event Cards](docs/screenshots/02-upcoming-events-cards.jpg)

### My Bookings (Status Tabs & Empty State)
![My Bookings](docs/screenshots/03-my-bookings.png)

### Admin Dashboard (Live PostgreSQL KPIs, Recent Bookings & Low-Capacity Alerts)
![Admin Dashboard](docs/screenshots/04-admin-dashboard.png)

### Admin — Manage Events (All Event States & Actions)
![Admin Manage Events](docs/screenshots/06-admin-manage-events.jpg)

### Admin — Create Event Form (Date, Time IST & INR Pricing)
![Admin Create Event](docs/screenshots/05-admin-create-event.png)

---

## Git Workflow

- Started as a brand-new repository (`main` branch).
- Follows **Conventional Commits** (`chore:`, `docs:`, `test:`, `feat:`, `refactor:`).
- Preserves granular **Red → Green → Refactor** commits without squashing TDD history.
- Every AI-assisted commit includes the transparent co-authorship trailer after two blank lines:
  ```text
  Co-authored-by: Antigravity <antigravity@users.noreply.github.com>
  ```
- Complete unedited AI session history is stored in [`prompts/`](prompts/).

---

## Troubleshooting

- **Docker daemon not reachable on Windows:** Launch **Docker Desktop**, wait until the engine indicator turns green, then run `docker compose up -d --wait`.
- **Prisma `P1001` connection error:** Confirm `docker compose ps` shows both `stagepass-postgres-dev` (5433) and `stagepass-postgres-test` (5434) as `(healthy)`, and verify passwords match between root `.env` and `backend/.env` / `backend/.env.test`.
- **Seed script fails with missing admin env vars:** Ensure `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` are set in `backend/.env`.
- **CORS issues locally:** Verify `CORS_ORIGIN=http://localhost:5173` in `backend/.env`.

---

## My AI Usage

### AI Tools Used
1. **ChatGPT** — Used to analyze and understand the Incubyte technical assessment requirements, clarify Software Craftsmanship expectations, and structure the phased development and UI/UX enhancement specifications.
2. **Google Stitch** — Used to design the 14 StagePass customer and admin UI screens and establish the StagePass Design System specification stored in `ui design/`.
3. **Google Antigravity** — Used as an AI pair-programming assistant for full-stack Red → Green → Refactor TDD implementation, PostgreSQL concurrency handling, React/Tailwind development, debugging, automated testing, Render deployment configuration, and technical documentation.

### How Each AI Tool Was Used
- **ChatGPT:** Helped break down the assessment PDF and job description into clear functional requirements, business-rule checklists, and structured step-by-step engineering prompts before starting implementation.
- **Google Stitch:** Generated the visual source of truth (`ui design/`) for all customer and admin screens, defining the StagePass light theme palette (`#FCF8FE`, `#0E054A`, `#712AE2`, `#2563EB`), typography (`Alata`, `Instrument Sans`, `Red Hat Mono`), spacing rhythm, cards, tables, and modal layouts.
- **Google Antigravity:**
  - Audited both assessment PDFs and the 14 Stitch HTML screens to produce the Requirements Traceability Matrix, database ER schema, REST API contract, and ambiguity resolutions before writing code.
  - Practiced disciplined **Red → Green → Refactor** TDD: wrote failing unit and Supertest integration tests first, ran them to confirm expected failures, implemented minimal layered code to pass, and refactored cleanly.
  - Implemented PostgreSQL `FOR UPDATE` transactional row locking for concurrent booking safety, `ON DELETE RESTRICT` + soft-delete preservation of cancelled booking history, and `Prisma.Decimal` monetary math.
  - Diagnosed and fixed a real dev/test database isolation bug where Vitest preloaded `.env` before `.env.test` (fixed via `override: true` and a `stagepass_test` safety assertion in `resetDatabase()`).
  - Built and enhanced the React + TypeScript + Tailwind SPA with centralized INR (`₹`) / IST (`Asia/Kolkata`) formatting, global toast notifications, loading skeletons, accessible password toggles, and 22 React Testing Library tests (81% statement coverage).
  - Configured Docker Compose PostgreSQL 16, Render deployment (`render.yaml`), API documentation, and real test reports.

### Manual Review & Validation
- Reviewed and approved the Phase 1–2 architecture blueprint and explicitly decided on:
  - Isolated Docker Compose PostgreSQL 16 setup (ports `5433`/`5434` to avoid conflicting with local PostgreSQL).
  - Option 4A strict deletion integrity (`409 Conflict` when confirmed bookings exist; preserving cancelled booking history without cascade deletion).
  - The 4 supplementary protected read endpoints (`GET /api/auth/me`, `GET /api/events/:id`, `GET /api/bookings/:id`, `GET /api/admin/dashboard`) alongside the 11 mandatory endpoints.
  - Centralized INR (`₹`) currency and IST timezone formatting across the application.
- Verified Docker Desktop setup, tested the live Customer and Admin flows manually in the browser, reviewed checkpoints at each phase boundary, and inspected actual Vitest, ESLint, TypeScript, and build outputs.

### Reflection on Impact
Combining ChatGPT for upfront problem comprehension, Google Stitch for cohesive UI design, and Google Antigravity inside a strict checkpoint-driven TDD workflow dramatically improved both velocity and architectural rigor. Writing failing tests before every backend and frontend feature acted as an objective safety net against subtle issues—such as Windows filename-casing collisions, test-vs-dev `.env` precedence bugs, or concurrent booking race conditions—so speed and software craftsmanship reinforced each other rather than trading off.
