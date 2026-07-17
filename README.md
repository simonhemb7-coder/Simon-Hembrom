# Digital University

A full-stack Learning Management System: course catalog, lessons, auto-graded
quizzes, certificates, and real (test-mode) payments, with distinct
student / instructor / admin experiences enforced server-side.

## Tech stack

- **Framework**: Next.js 16 (App Router), TypeScript, single project for both
  the UI and the API (route handlers under `src/app/api`).
- **Database**: SQLite via Prisma for zero-config local dev. The schema has
  no SQLite-specific features, so switching to Postgres/Supabase later is a
  one-line change (`provider = "postgresql"` + `DATABASE_URL`) with no model
  changes.
- **Auth**: Custom auth — passwords hashed with `bcryptjs`, sessions are a
  JWT in an `httpOnly` cookie (`src/lib/auth.ts`). Every protected API route
  re-checks the session and role server-side (`src/lib/api-auth.ts`); pages
  also redirect server-side. Nothing relies on hiding a button in the UI.
- **Styling**: Tailwind CSS v4 with a custom ivory / gold / espresso theme
  (`src/app/globals.css`), `lucide-react` for icons, `recharts` for the admin
  revenue chart.
- **Payments**: Razorpay (test mode) behind a small gateway interface, with a
  stub implementation for when no API keys are configured. See
  [`PAYMENTS.md`](./PAYMENTS.md).

## Getting started

```bash
npm install
cp .env.example .env.local        # fill in JWT_SECRET (and Razorpay keys if you have them)
npx prisma migrate dev            # create prisma/dev.db and apply the schema
npm run seed                      # populate demo courses, users, and transactions
npm run dev                       # http://localhost:3000
```

Demo accounts (seeded, password `password123` for all):

| Role       | Email                     |
| ---------- | ------------------------- |
| Admin      | `admin@example.com`       |
| Instructor | `instructor1@example.com`, `instructor2@example.com` |
| Student    | `student1@example.com`, `student2@example.com`, `student3@example.com` |

Other useful commands:

```bash
npm run build   # production build
npm run start   # run the production build
npm run lint    # eslint
npx prisma studio   # browse the SQLite database in a GUI
```

To reset the database to a clean seeded state at any point:

```bash
rm -f prisma/dev.db
npx prisma migrate deploy
npm run seed
```

## Environment variables

See [`.env.example`](./.env.example) for the full list. `DATABASE_URL` and
`JWT_SECRET` are required; the four `RAZORPAY_*` / `NEXT_PUBLIC_RAZORPAY_*`
variables are optional — leaving them blank runs checkout against a stubbed
gateway (see [`PAYMENTS.md`](./PAYMENTS.md)).

## Folder structure

```
prisma/
  schema.prisma        # data model (users, courses, modules, lessons, quizzes,
                        # enrollments, progress, reviews, certificates, orders)
  seed.ts               # demo data: 6 courses, 3 students, 2 instructors, orders
src/
  app/
    (marketing) page.tsx, courses/                — public catalog + course detail
    login/, register/                             — auth pages
    courses/[slug]/lessons/[lessonId]/             — lesson view (mark complete, nav)
    courses/[slug]/quiz/[quizId]/                  — quiz taking + results
    courses/[slug]/certificate/                    — certificate view
    checkout/[courseId]/                           — Razorpay / stub checkout
    orders/, orders/[id]/                          — order history + invoice
    dashboard/                                     — student dashboard
    instructor/                                    — my courses, course editor, revenue
    admin/                                         — platform stats, courses, revenue
    api/                                           — route handlers (auth, orders,
                                                       lessons, quizzes, reviews,
                                                       instructor CRUD, admin, webhooks)
  components/           — shared UI primitives, nav, toasts
  lib/
    auth.ts, api-auth.ts        — session cookies, hashing, RBAC helpers
    prisma.ts                   — Prisma client singleton
    course-progress.ts          — syllabus lock/complete state, certificate issuance
    instructor-analytics.ts     — per-course analytics + revenue
    admin-analytics.ts          — platform-wide stats + revenue
    payments/gateway.ts         — Razorpay + stub payment gateway interface
```

## Notes on how permissions are enforced

Every mutation-capable API route calls `requireUser()` or `requireRole()`
from `src/lib/api-auth.ts`, which reads and verifies the session JWT
server-side and throws a real `401`/`403` HTTP response — there is no code
path where a student can call an instructor or admin endpoint and have it
silently succeed. Instructor routes additionally verify course *ownership*
(`src/lib/instructor.ts`) so one instructor cannot edit another's course.
Quiz grading (`api/quizzes/[quizId]/attempts`) is computed entirely
server-side from the stored correct answers — the client only ever submits
`{ questionId: choiceId }` pairs, never a score.
