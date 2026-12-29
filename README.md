# Sweety — Blood Glucose Tracker

Sweety is a full-stack web application where a diabetes patient can record up to **4 blood glucose readings per day** and review **Daily**, **Month-to-date**, and **Monthly** (previous month) reports.

Built with **Node.js + Express**, **PostgreSQL**, and **React (Vite + Recharts)**.

---

## Features

### Core features
- **Authentication:** Sign up with name, email, and password, then log in. Passwords are hashed with bcrypt (10 salt rounds). Each user only sees and manages their own readings.
- **Readings CRUD:** Add, view, filter (by date and time slot), edit, and delete glucose readings across the 4 daily slots:
  - `Morning (fasting)`
  - `After breakfast`
  - `After lunch`
  - `After dinner`
- **Validation (frontend + backend + PostgreSQL constraints):**
  - Value is required → `"Please enter a glucose value."`
  - Whole number between 40 and 600 mg/dl → `"Value must be between 40 and 600 mg/dl."`
  - One reading per slot per day → `"You already have an After lunch reading for this date."` (uses `"a"` / `"an"` naturally per slot)
  - Maximum 4 readings per day → `"You can add only 4 readings per day."`
  - Date cannot be in the future → `"Date cannot be in the future."`
- **Reports** (highest, lowest, average rounded to 1 decimal, reading count, friendly empty state):
  - **Daily:** selected date (also lists each reading with its slot)
  - **Month-to-date:** 1st of the selected month through the selected date
  - **Monthly:** entire previous calendar month (handles year rollover and leap years)

### Bonus features included
- **Pagination** on `GET /api/readings?page=1&limit=20` (with total count and `hasNextPage` / `hasPrevPage`)
- **Interactive Line Chart** using Recharts showing daily average, high, and low trends for Month-to-date and Previous month
- **Docker Compose** configuration for PostgreSQL, the Express API, and the React client
- **Frontend tests** with React Testing Library + Vitest for `ReadingForm`

---

## Project Structure

```text
sweety/
├── server/
│   ├── src/
│   │   ├── config/env.js
│   │   ├── db/            # PostgreSQL pool, schema.sql, migrate.js, seed.js
│   │   ├── middleware/    # JWT auth + error handling
│   │   ├── routes/        # auth, readings, reports
│   │   ├── services/      # business logic & SQL queries
│   │   └── utils/         # slots, dates, errors, validators
│   └── tests/             # Vitest unit + Supertest/pg-mem integration tests
├── client/
│   └── src/
│       ├── api/           # fetch wrapper with Bearer token handling
│       ├── components/    # Navbar, ReadingForm, ReadingsTable, ReportCard, TrendChart
│       ├── context/       # AuthContext
│       ├── pages/         # Login, Register, Dashboard, Reports
│       └── utils/         # slots, validation, formatting helpers
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Prerequisites

- **Node.js 20+** and **npm**
- **PostgreSQL 14+** (either installed locally or via Docker)

---

## Quick Start (Docker Compose)

1. Copy the environment template and set a real `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL, API, and frontend:
   ```bash
   docker compose up --build
   ```
3. Seed the demo user and sample readings:
   ```bash
   docker compose exec server node src/db/seed.js
   ```
4. Open **http://localhost:5173** and log in with:
   - Email: `demo@sweety.app`
   - Password: `Password123!`

---

## Local Development Setup

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Configure environment variables
```bash
cp .env.example .env
```
Update `DATABASE_URL` and `JWT_SECRET` in `.env` as needed.

### 3. Set up PostgreSQL & seed sample data
If you don't have a local PostgreSQL server installed, you can start just the database with Docker:
```bash
docker compose up -d postgres
```
Then apply the schema migration and seed the demo account:
```bash
npm run db:migrate
npm run db:seed
```
The seed script is idempotent — running it again won't create duplicate users or readings.

Demo credentials:
- **Email:** `demo@sweety.app`
- **Password:** `Password123!`

### 4. Run the server and client
In two terminals:
```bash
npm run dev:server   # API at http://localhost:4000
npm run dev:client   # React app at http://localhost:5173
```
Vite proxies `/api` requests to `http://localhost:4000` during development.

---

## Running Tests

Run both backend and frontend test suites from the repo root:
```bash
npm test
```

Or run them separately:
```bash
npm --prefix server test   # Vitest + Supertest + pg-mem (no external DB needed)
npm --prefix client test   # Vitest + React Testing Library
```

Production build check for the client:
```bash
npm run build
```

---

## API Summary

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Service health check |
| `POST` | `/api/auth/register` | No | Create account (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | No | Log in (`email`, `password`), returns JWT |
| `GET` | `/api/auth/me` | Yes | Fetch logged-in user profile |
| `GET` | `/api/readings` | Yes | List readings (`?page=1&limit=20&date=&from=&to=&slot=`) |
| `GET` | `/api/readings/:id` | Yes | Get single reading owned by user |
| `POST` | `/api/readings` | Yes | Create reading (`date`, `slot`, `value`) |
| `PUT` | `/api/readings/:id` | Yes | Update reading owned by user |
| `DELETE` | `/api/readings/:id` | Yes | Delete reading owned by user |
| `GET` | `/api/reports` | Yes | Get Daily, Month-to-date, and Monthly reports (`?date=YYYY-MM-DD`) |

---

## Screenshots

> Add your screenshots or screen recording link here before submitting:
> - Login / Sign up page
> - Readings dashboard (with reading form, daily summary, and history table)
> - Reports page (Daily, Month-to-date, Monthly cards + Recharts trend chart)

---

## Notes (Assumptions & Future Improvements)

### Assumptions
- **Slot storage vs display:** Time slots are stored as canonical keys (`morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`) with a PostgreSQL `CHECK` constraint and displayed as human-readable labels. The API also accepts the exact label string on input for convenience.
- **Duplicate vs daily cap message:** If a day already has all 4 readings, submitting another reading returns `"You can add only 4 readings per day."` If fewer than 4 readings exist for that day and the chosen slot is already used, it returns `"You already have <a/an> <Slot> reading for this date."`
- **Date handling:** PostgreSQL `DATE` values are returned directly as `YYYY-MM-DD` strings (via `pg` type parser OID `1082`) to prevent timezone shifts between UTC and local dates (e.g., IST).
- **Password hashing:** Uses `bcryptjs` (pure JS bcrypt implementation, 10 rounds) so installs work reliably across macOS, Linux, and Docker without native build toolchains.
- **Status badges:** The `Low` (< 70), `In range` (70–140), `Elevated` (141–180), and `High` (> 180) pills are simple visual indicators for UI readability and not medical advice.
- **In-memory test database:** Backend integration tests use `pg-mem` with the exact same `server/src/db/schema.sql` so tests run cleanly in any environment without requiring a running PostgreSQL instance.

### What I'd improve with more time
- Store JWT tokens in `HttpOnly; Secure; SameSite=Lax` cookies instead of `localStorage` for stronger XSS protection, and add refresh tokens.
- Add Redis caching for `/api/reports` with cache invalidation on reading create/update/delete.
- Add a BullMQ daily reminder job for users who logged fewer than 4 readings.
- Add a `doctor` role with patient assignments and read-only report views.
- Add CSV/PDF export for monthly reports so patients can share readings with their doctor.
- Add inline toast notifications and a custom confirmation modal instead of `window.confirm`.
- Add GitHub Actions CI running backend tests, frontend tests, linting, and a real PostgreSQL service container.
- Upgrade Recharts from v2 to v3 once the v3 API settles for our chart components.
