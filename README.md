# Digital University

A full-stack Learning Management System: course catalog, lessons, quizzes,
progress tracking, certificates, and real Razorpay test-mode payments — with
server-enforced role-based access for students, instructors, and admins.

## Tech stack

- **Framework**: Next.js 16 (App Router), TypeScript, single project for both
  UI and API routes.
- **Database**: SQLite via Prisma for local development. The schema uses
  Postgres-compatible types throughout, so moving to Postgres/Supabase later
  is a one-line change to `prisma/schema.prisma`'s `datasource` block plus a
  new `DATABASE_URL`.
- **Auth**: Custom sessions — bcrypt password hashing, a signed JWT in an
  httpOnly cookie, and server-side role checks on every protected route
  (`requireUser(["INSTRUCTOR", "ADMIN"])` etc.). No NextAuth — the app's auth
  needs are simple enough that a ~100-line implementation (`src/lib/auth.ts`,
  `src/lib/api-utils.ts`) is easier to audit than a framework.
- **Payments**: Razorpay, test/sandbox mode, behind a `PaymentGateway`
  interface (see [PAYMENTS.md](./PAYMENTS.md)).
- **Styling**: Tailwind CSS v4, a custom ivory/gold/espresso theme (see
  `src/app/globals.css`).
- **Icons / charts**: lucide-react, recharts (admin revenue dashboard).

## Folder structure

```
prisma/
  schema.prisma        Data model (users, courses, modules, lessons, quizzes,
                        enrollments, progress, reviews, certificates, orders)
  seed.ts               Seed script — 7 courses, 2 instructors, 3 students at
                        different progress states, mixed paid/failed orders
src/
  app/
    (auth)/login, register        Auth pages
    courses/                      Public catalog + course detail
    learn/[slug]/[lessonId]       Lesson viewer
    learn/[slug]/quiz/[quizId]    Quiz taking flow
    certificates/[code]           Shareable certificate
    dashboard/                    Student dashboard
    checkout/[slug]                Checkout + payment
    orders/                        Order history + invoices
    instructor/                    Instructor Studio (courses, content, revenue)
    admin/                         Admin Console (stats, courses, revenue)
    api/                           All route handlers (see below)
  components/           Shared UI, plus course/instructor/admin/checkout
                        specific components
  lib/                  Business logic: auth, RBAC, progress calculation,
                        certificate issuance, pricing/GST, payments gateway,
                        validation schemas
  types/                Client-safe shared types
```

### API routes (all under `src/app/api`)

| Area | Routes |
| --- | --- |
| Auth | `POST /api/auth/register`, `/login`, `/logout`, `GET /api/auth/me` |
| Courses | `POST /api/courses/[slug]/enroll`, `POST /api/courses/[slug]/reviews` |
| Learning | `POST /api/lessons/[id]/complete`, `GET/POST /api/quizzes/[quizId]` |
| Payments | `POST /api/orders`, `POST /api/orders/[orderNumber]/verify`, `POST /api/orders/[orderNumber]/simulate` |
| Instructor | full CRUD under `/api/instructor/courses`, `/modules`, `/lessons` |
| Admin | `PATCH /api/admin/courses/[id]` (publish/feature toggles) |

Every mutating route calls `requireUser([...roles])`, which throws a real
401/403 (not a UI-only guard) when the caller is unauthenticated or has the
wrong role.

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

At minimum, set `JWT_SECRET` to any random string. Leave the Razorpay keys
blank to run against the built-in payment stub — see
[PAYMENTS.md](./PAYMENTS.md) for how to plug in real test keys.

### 3. Run migrations

```bash
npx prisma migrate dev
```

This creates `prisma/dev.db` (SQLite, gitignored) and applies the schema.

### 4. Seed the database

```bash
npm run seed
```

Populates 7 courses across 6 categories, 2 instructors, 3 students at
different progress states (fresh enrollment, mid-course, completed with a
certificate), and a mix of successful/failed past orders. Login with any
seeded account — password is `password123` for all of them:

| Role | Email |
| --- | --- |
| Admin | `admin@digitaluniversity.test` |
| Instructor | `meera.nair@digitaluniversity.test` |
| Instructor | `arjun.kapoor@digitaluniversity.test` |
| Student (mid-course) | `priya.sharma@student.test` |
| Student (completed + certificate) | `rohan.verma@student.test` |
| Student (fresh) | `ananya.iyer@student.test` |

### 5. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Other useful commands

```bash
npm run build       # production build
npm run start       # run the production build
npm run lint        # eslint
npm run db:reset    # drop, re-migrate, and re-seed the local database
```

## Notes on what's simplified

- **Payments** run against a local stub gateway by default (no real money,
  no real Razorpay account needed to try the app) — see PAYMENTS.md.
- **Course publishing** is admin-gated by design: instructors create/edit
  courses, but a course only appears in the public catalog once an admin
  publishes it (mirrors the role split in the spec).
- **Video lessons**: `Lesson.videoUrl` exists in the schema and is rendered
  as a link if present, but seeded lessons use text content only — no video
  hosting/streaming is wired up.
