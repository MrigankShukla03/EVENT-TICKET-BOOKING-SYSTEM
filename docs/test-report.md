# StagePass — Automated Test Report

All test results and coverage numbers below are recorded directly from actual Vitest executions against the isolated PostgreSQL 16 test database (`stagepass_test` on port `5434`) and jsdom + React Testing Library.

---

## Executive Summary

| Suite | Framework | Test Files | Tests Passed | Statements | Branches | Functions | Lines |
|---|---|---:|---:|---:|---:|---:|---:|
| **Backend API & Unit** | Vitest + Supertest + PostgreSQL 16 | 6 / 6 | **54 / 54** | **92.82%** | **84.07%** | **100.00%** | **92.82%** |
| **Frontend SPA** | Vitest + React Testing Library + jsdom | 4 / 4 | **10 / 10** | **50.32%** | **68.54%** | **40.21%** | **50.32%** |
| **Total** | | **10 / 10** | **64 / 64** | — | — | — | — |

Additional static quality checks:
- `npm --prefix backend run typecheck` (`tsc --noEmit`): **PASS (0 errors)**
- `npm --prefix backend run lint` (`eslint src prisma`): **PASS (0 errors, 0 warnings)**
- `npm --prefix backend run build`: **PASS**
- `npm --prefix frontend run typecheck` (`tsc -b --noEmit`): **PASS (0 errors)**
- `npm --prefix frontend run lint` (`eslint src`): **PASS (0 errors, 0 warnings)**
- `npm --prefix frontend run build` (`vite build`): **PASS**

---

## Backend Test Breakdown (54 Tests)

Executed via:
```powershell
npm --prefix backend run test:coverage
```

| Test File | Tests | Scope Verified |
|---|---:|---|
| `src/tests/unit/money.test.ts` | 7 | Decimal-safe multiplication (`0.10 * 3 = 0.30`, `19.99 * 3 = 59.97`), zero-price events, negative price rejection, non-integer/non-positive quantity rejection |
| `src/tests/integration/health.test.ts` | 2 | Live PostgreSQL connectivity (`SELECT 1`), structured 404 JSON error response |
| `src/tests/integration/auth.test.ts` | 11 | Registration + bcrypt password hashing, privilege-escalation protection (`role: "ADMIN"` ignored), case-insensitive duplicate email `409`, validation errors `400`, login success/wrong password/unknown email, JWT verification (`GET /api/auth/me`, missing/invalid/expired tokens) |
| `src/tests/integration/events.test.ts` | 20 | Admin create/update/delete/add-seats, USER `403` RBAC rejection, unauthenticated `401`, **Rule 1** unique `eventCode` on create & update (case-insensitive), upcoming-only default `GET /api/events` with pagination, `GET /api/events/:id`, multi-criteria `GET /api/events/search` (name, venue, category, date range, price range, invalid range `400`), **Option 4A strict deletion** (`409` if confirmed bookings exist; soft-delete preserving cancelled booking history if only cancelled bookings exist), atomic seat addition validation |
| `src/tests/integration/bookings.test.ts` | 11 | **Rules 2–11**: valid booking & seat deduction, **Rule 6** decimal-exact total price & historical price immutability after admin price change, **Rule 2** invalid ticket counts (`0`, `-3`, `1.5`, `"2"`, `null`, missing), **Rule 3** insufficient seats without seat mutation, **Rule 4** past events rejected, `GET /api/bookings/me` scoping, `GET /api/bookings/:id` owner/admin access vs `403` for other users, **Rule 7** strict owner-only cancellation, **Rule 8** cancellation deadline after start time, **Rule 9** seat restoration, **Rule 10** double cancellation `409` without double seat restoration, **Rule 11** 5-way concurrent `Promise.all` overselling protection test |
| `src/tests/integration/admin.test.ts` | 3 | Live PostgreSQL dashboard aggregates (upcoming events, available seats, confirmed bookings, tickets sold, gross confirmed revenue), low-capacity alerts, recent bookings, strict ADMIN-only RBAC (`403` for USER, `401` unauth) |

### Backend Layer Coverage Highlights (v8)
- `src/services`: **97.93% statements**, **100% functions**
- `src/repositories`: **96.44% statements**, **100% functions**
- `src/validators`: **100% statements**, **100% functions**
- `src/routes`: **100% statements**, **100% functions**
- `src/errors`: **100% statements**, **100% functions**

---

## Frontend Test Breakdown (10 Tests)

Executed via:
```powershell
npm --prefix frontend run test:coverage
```

| Test File | Tests | Scope Verified |
|---|---:|---|
| `src/tests/App.test.tsx` | 1 | Landing page hero render & root routing |
| `src/tests/auth.test.tsx` | 2 | Registration client-side password-mismatch validation + successful registration submission; login submission & `/events` redirect |
| `src/tests/events.test.tsx` | 4 | Upcoming event listing + price display, multi-criteria search/filter invocation, live ticket quantity subtotal calculation (`19.99 × 3 = $59.97`) + booking confirmation navigation, Sold Out disabled CTA + alert, Already Started disabled CTA + alert |
| `src/tests/bookingsAndAdmin.test.tsx` | 3 | My Bookings display + cancellation confirmation modal flow & seat-restored feedback, `AdminRoute` redirecting regular `USER` away from `/admin`, `AdminRoute` allowing `ADMIN` access |
