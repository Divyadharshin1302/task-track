# Task Tracker

A small task tracker built with MongoDB, Express, React and Node.js.

## Setup

Requires Node.js 20.19+ (or 22.12+) and MongoDB (local or Atlas).

### 1. Backend

```bash
cd server
npm install
cp .env.example .env     # then set MONGODB_URI and JWT_SECRET
npm run dev              # http://localhost:5000
npm run seed             # optional: demo user with sample tasks
```

`npm run seed` prints the demo login. Set `SEED_PASSWORD` to choose the password.

**No MongoDB installed?** Run `npm run dev:memory` instead of `npm run dev`. It starts a
temporary in-memory database, adds the sample data and prints the demo login. No `.env`
is needed. Data is lost when you stop it, and the first run downloads a MongoDB binary.

### 2. Frontend (second terminal)

```bash
cd client
npm install
npm run dev              # http://localhost:5173
```

### Tests

```bash
cd server
npm test
```

API tests cover authentication, validation, per-user access, search, filters,
sorting, pagination and the stats endpoint. They use an in-memory MongoDB.

## API

All `/api/tasks` routes and `/api/auth/me` need the header `Authorization: Bearer <token>`.

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | `{ name, email, password }`, returns `{ token, user }` |
| POST | `/api/auth/login` | `{ email, password }`, returns `{ token, user }` |
| GET | `/api/auth/me` | Current user |
| GET | `/api/tasks` | List tasks (query parameters below) |
| GET | `/api/tasks/stats` | Task count per status (aggregation) |
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks/:id` | Get one task |
| PATCH | `/api/tasks/:id` | Update some or all fields |
| DELETE | `/api/tasks/:id` | Delete a task |

**Task fields:** `title` (required, max 100), `description` (max 1000),
`status` (`todo`, `in-progress`, `done`), `priority` (`low`, `medium`, `high`),
`dueDate` (required, `YYYY-MM-DD`).

**List parameters:** `search` (part of a title), `status`, `priority`,
`sort` (`asc` or `desc` by due date), `page` (default 1), `limit` (default 10, max 50).

**Errors** are returned as `{ "message": "...", "errors": [{ "field", "message" }] }`
with status 400, 401, 404, 409 or 500. `errors` is present for validation failures.

## Decisions

- **Ownership is part of every query.** Tasks are matched by id and owner together, so
  another user's task returns 404 and its existence is not revealed.
- **Validation with Zod** at the API boundary. Unknown fields such as `owner` are dropped.
  Mongoose schemas are a second check.
- **Indexes:** `{ owner, dueDate }` for the sorted list and
  `{ owner, status, priority }` for filters and status counts. `email` is unique.
- **Title search uses an escaped, case-insensitive regex**, so partial words match.
  A text index only matches whole words. The regex is checked against each of the
  user's tasks, which is fine at this size.
- **The JWT is stored in `localStorage`** and expires after 1 day. This is simple, but
  script injected into the page could read it. For production I would use an httpOnly
  cookie with CSRF protection.
- **Page size** in the UI is 5, so pagination is visible with little data.

## Left unfinished

- No rate limiting on login and register.
- No refresh tokens, password reset or email verification.
- No automated frontend tests (the main flows were checked in a browser).
- Search and filters are not kept in the URL, so a page reload resets them.
- Not deployed.
