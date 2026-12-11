# StagePass — Automated Test Report

All test results and coverage numbers below are recorded directly from actual Vitest executions against the isolated PostgreSQL 16 test database (`stagepass_test` on port `5434`) and jsdom + React Testing Library.

---

## Executive Summary

| Suite | Framework | Test Files | Tests Passed | Statements | Branches | Functions | Lines |
|---|---|---:|---:|---:|---:|---:|---:|
| **Backend API & Unit** | Vitest + Supertest + PostgreSQL 16 | 6 / 6 | **54 / 54** | **92.96%** | **84.07%** | **100.00%** | **92.96%** |
| **Frontend SPA** | Vitest + React Testing Library + jsdom | 6 / 6 | **22 / 22** | **81.05%** | **69.07%** | **60.44%** | **81.05%** |
| **Total** | | **12 / 12** | **76 / 76** | — | — | — | — |

Additional static quality checks:
- `npm --prefix backend run typecheck` (`tsc --noEmit`): **PASS (0 errors)**
- `npm --prefix backend run lint` (`eslint src prisma`): **PASS (0 errors, 0 warnings)**
- `npm --prefix backend run build`: **PASS**
- `npm --prefix frontend run typecheck` (`tsc -b --noEmit`): **PASS (0 errors)**
- `npm --prefix frontend run lint` (`eslint src`): **PASS (0 errors, 0 warnings)**
- `npm --prefix frontend run build` (`vite build`): **PASS**
- Test/Dev Database Isolation Check: `stagepass_dev` verified untouched (`8` seeded events intact) immediately after running all 54 backend integration tests against `stagepass_test`.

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
| `src/tests/integration/admin.test.ts` | 3 | Live PostgreSQL dashboard aggregates (`totalEvents`, `totalUpcomingEvents`, `soldOutUpcomingEvents`, `totalSeatsAvailable`, `totalConfirmedBookings`, `totalCancelledBookings`, `totalTicketsSold`, `grossConfirmedRevenue`), low-capacity alerts, recent bookings, strict ADMIN-only RBAC (`403` for USER, `401` unauth) |

### Backend Layer Coverage Highlights (v8)
- `src/services`: **98.07% statements**, **100% functions**
- `src/repositories`: **96.44% statements**, **100% functions**
- `src/validators`: **100% statements**, **100% functions**
- `src/routes`: **100% statements**, **100% functions**
- `src/errors`: **100% statements**, **100% functions**

---

## Frontend Test Breakdown (22 Tests)

Executed via:
```powershell
npm --prefix frontend run test:coverage
```

| Test File | Tests | Scope Verified |
|---|---:|---|
| `src/tests/App.test.tsx` | 1 | Landing page hero render & root routing |
| `src/tests/localeAndPrimitives.test.tsx` | 4 | Central INR (`₹` / `en-IN` / `Asia/Kolkata` IST) currency & date/time config, accessible `PasswordInput` show/hide visibility toggle, global `ToastProvider` display & dismissal |
| `src/tests/auth.test.tsx` | 2 | Registration client-side password-mismatch validation + successful registration submission; login submission & `/events` redirect |
| `src/tests/events.test.tsx` | 5 | Upcoming event listing with INR prices, View Details + Book Tickets CTAs, search result count, multi-criteria search & individual filter chip removal, client-side min/max price validation, live INR subtotal calculation (`199.99 × 3 = ₹599.97`) + booking confirmation navigation, Sold Out & Already Started disabled states |
| `src/tests/bookingsAndAdmin.test.tsx` | 5 | My Bookings cards with INR total & booked timestamp + cancellation confirmation modal, Booking Confirmation page (`BK-` reference & View My Bookings CTA), Booking Details page with confirmation modal cancel flow, `AdminRoute` redirecting regular `USER` away from `/admin`, `AdminRoute` allowing `ADMIN` |
| `src/tests/adminScreens.test.tsx` | 5 | Admin Dashboard live KPIs (`Total Events`, `Upcoming Events`, `Total Available Seats`, `Bookings Overview` with INR revenue), Manage Events table (View, Edit, Add Seats, Delete + confirmation modal), Create Event with separate Date & Time inputs, Edit Event prefill & update, Add Seats quick-add preview & submission |

### Frontend Layer Coverage Highlights (v8)
- `src/config/locale.ts`: **100% statements**
- `src/components/ui`: **98.45% statements**
- `src/components/events`: **92.80% statements**
- `src/components/admin`: **91.45% statements**
- `src/pages/admin`: **88.25% statements**
- `src/pages`: **87.54% statements**
