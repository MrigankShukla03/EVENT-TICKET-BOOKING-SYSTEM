# StagePass — REST API Contract

Base URL (local development): `http://localhost:4000/api`

All authenticated requests must include:
```http
Authorization: Bearer <JWT_TOKEN>
```

---

## Response Envelopes

### Success Response
```json
{
  "data": {},
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 24,
    "totalPages": 2
  }
}
```
*(The `meta` field is included on paginated list/search endpoints.)*

### Error Response
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Clear human-readable explanation",
    "details": [
      { "path": "field", "message": "Validation reason" }
    ]
  }
}
```

---

## 1. Health Endpoint

### `GET /api/health` (and `GET /health` / `HEAD /api/health`)
- **Access:** Public (also used by Render health checks and UptimeRobot keep-alive monitoring)
- **200 OK:**
```json
{
  "data": {
    "status": "ok",
    "database": "connected"
  }
}
```

---

## 2. Authentication Endpoints

### `POST /api/auth/register`
- **Access:** Public
- **Security:** Ignores any client-supplied `role`; always creates a `USER` account. Hashes password with bcrypt.
- **Request Body:**
```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "password": "StrongPassword1"
}
```
- **201 Created:** `{ "data": { "user": { "id", "name", "email", "role": "USER", "createdAt", "updatedAt" }, "token": "<jwt>" } }`
- **Errors:** `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_EXISTS`

### `POST /api/auth/login`
- **Access:** Public
- **Request Body:**
```json
{
  "email": "aarav@example.com",
  "password": "StrongPassword1"
}
```
- **200 OK:** `{ "data": { "user": { ... }, "token": "<jwt>" } }`
- **Errors:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`

### `GET /api/auth/me` *(Supplementary)*
- **Access:** Authenticated (`USER` or `ADMIN`)
- **200 OK:** `{ "data": { "user": { ... } } }`
- **Errors:** `401 UNAUTHORIZED`, `401 INVALID_TOKEN`, `401 TOKEN_EXPIRED`

---

## 3. Event Endpoints (Protected)

### `POST /api/events`
- **Access:** **Admin only** (`403 FORBIDDEN` for regular users)
- **Rule 1:** `eventCode` must be unique across active events (case-insensitive, normalized uppercase).
- **Request Body:**
```json
{
  "eventCode": "EVT-1050",
  "name": "Midnight Synthwave Live",
  "venue": "The Fillmore Auditorium",
  "category": "Concert",
  "dateTime": "2027-06-15T18:00:00.000Z",
  "ticketPrice": 49.50,
  "seatsAvailable": 120
}
```
- **201 Created:** `{ "data": { "event": { ... } } }`
- **Errors:** `400 VALIDATION_ERROR`, `401`, `403 FORBIDDEN`, `409 DUPLICATE_EVENT_CODE`

### `GET /api/events`
- **Access:** Authenticated (`USER` or `ADMIN`)
- **Behavior:** Returns upcoming events (`dateTime > NOW()`) by default, sorted ascending by `dateTime`.
- **Query Params:**
  - `page` (default `1`)
  - `limit` (default `12`, max `100`)
  - `sortBy` (`dateTime | ticketPrice | name | seatsAvailable | createdAt`)
  - `sortOrder` (`asc | desc`)
  - `includePast` (`true | false`, default `false`)
- **200 OK:** `{ "data": { "events": [...] }, "meta": { "page", "limit", "total", "totalPages" } }`

### `GET /api/events/search`
- **Access:** Authenticated (`USER` or `ADMIN`)
- **Query Params:** `name`, `venue`, `category`, `dateFrom` (ISO), `dateTo` (ISO), `minPrice`, `maxPrice`, plus pagination/sorting params above.
- **200 OK:** `{ "data": { "events": [...] }, "meta": { ... } }`
- **Errors:** `400 VALIDATION_ERROR` (e.g. `minPrice > maxPrice` or `dateFrom > dateTo`), `401`

### `GET /api/events/:id` *(Supplementary)*
- **Access:** Authenticated (`USER` or `ADMIN`)
- **200 OK:** `{ "data": { "event": { ... } } }`
- **Errors:** `400 VALIDATION_ERROR`, `401`, `404 EVENT_NOT_FOUND`

### `PUT /api/events/:id`
- **Access:** **Admin only**
- **Rule 1:** Rejects duplicate `eventCode` belonging to another active event (`409 DUPLICATE_EVENT_CODE`).
- **Rule 6:** Updating `ticketPrice` does not alter `ticketPriceAtBooking` or `totalPrice` on existing bookings.
- **200 OK:** `{ "data": { "event": { ... } } }`

### `DELETE /api/events/:id`
- **Access:** **Admin only**
- **Strict Integrity (Option 4A):**
  - If any `CONFIRMED` bookings exist → `409 EVENT_HAS_CONFIRMED_BOOKINGS`.
  - If only `CANCELLED` bookings exist → soft-deletes event (`deletedAt = NOW()`) so historical cancelled bookings remain intact (never cascade-deleted).
  - If zero bookings exist → permanently deletes event.
- **200 OK:** `{ "data": { "deletedEventId": "<uuid>", "message": "..." } }`

### `POST /api/events/:id/add-seats`
- **Access:** **Admin only**
- **Request Body:** `{ "seats": 50 }` (whole number ≥ 1)
- **200 OK:** `{ "data": { "event": { ... } } }` (atomically incremented `seatsAvailable`)
- **Errors:** `400 VALIDATION_ERROR`, `401`, `403`, `404 EVENT_NOT_FOUND`

---

## 4. Booking Endpoints (Protected)

### `POST /api/events/:id/book`
- **Access:** Authenticated (`USER` or `ADMIN`)
- **Request Body:** `{ "tickets": 2 }` (whole number ≥ 1)
- **Rules Enforced Atomically (PostgreSQL `FOR UPDATE` row lock inside transaction):**
  - Rule 2: Ticket count must be integer ≥ 1.
  - Rule 3: `tickets <= seatsAvailable`; failed requests leave `seatsAvailable` unchanged.
  - Rule 4: Event must not have started (`dateTime > NOW()`).
  - Rule 5 & 6: Persists `ticketPriceAtBooking` and decimal-exact `totalPrice = ticketPriceAtBooking × tickets`.
  - Rule 11: Serializes concurrent requests to prevent overselling.
- **201 Created:** `{ "data": { "booking": { ... } } }`
- **Errors:** `400 VALIDATION_ERROR`, `400 EVENT_ALREADY_STARTED`, `400 INSUFFICIENT_SEATS`, `401`, `404 EVENT_NOT_FOUND`

### `GET /api/bookings/me`
- **Access:** Authenticated (`USER` or `ADMIN`)
- **Query Params:** `status` (`CONFIRMED | CANCELLED`, optional)
- **200 OK:** `{ "data": { "bookings": [...] } }` (ordered newest first, includes event metadata)

### `GET /api/bookings/:id` *(Supplementary)*
- **Access:** Booking owner or `ADMIN` (`403 FORBIDDEN` for other users)
- **200 OK:** `{ "data": { "booking": { ... } } }`

### `POST /api/bookings/:id/cancel`
- **Access:** **Strictly Booking Owner only** (`403 FORBIDDEN` for all other users)
- **Rules Enforced Atomically (`FOR UPDATE` on booking & event):**
  - Rule 7: Requester must equal `booking.userId`.
  - Rule 8: Event must not have started (`event.dateTime > NOW()`).
  - Rule 9: Restores `booking.tickets` to `event.seatsAvailable`.
  - Rule 10: Already cancelled booking returns `409 BOOKING_ALREADY_CANCELLED` without re-adding seats.
- **200 OK:** `{ "data": { "booking": { ..., "status": "CANCELLED" } } }`

---

## 5. Admin Dashboard Endpoint *(Supplementary)*

### `GET /api/admin/dashboard`
- **Access:** **Admin only** (`403 FORBIDDEN` for regular users)
- **200 OK:**
```json
{
  "data": {
    "stats": {
      "totalEvents": 8,
      "totalUpcomingEvents": 7,
      "soldOutUpcomingEvents": 1,
      "totalSeatsAvailable": 567,
      "totalConfirmedBookings": 12,
      "totalCancelledBookings": 2,
      "totalTicketsSold": 28,
      "grossConfirmedRevenue": "42500.00"
    },
    "lowCapacityEvents": [],
    "recentBookings": []
  }
}
```
