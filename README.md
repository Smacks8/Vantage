# Vantage — Dual-Currency Finance Tracker 🌍

A hosted, multi-user finance tracker for international students. Each person
signs in with Google, logs spending in **USD**, and the app fetches the
historical exchange rate for each date to show the **INR** equivalent —
automatically. Sleek Monarch-inspired dashboard, dark/light mode, installable
as a PWA.

## Stack

- **Next.js 14** (App Router) · React · TypeScript
- **Auth.js (NextAuth v5)** — Google sign-in, JWT sessions, invite allowlist
- **Prisma + PostgreSQL** — shared database, per-user row isolation
- **Tailwind CSS** · **Recharts** · **Lucide**
- **PWA** — manifest + service worker, "Add to Home Screen"
- **Frankfurter API** — free, key-less historical USD→INR rates (cached in DB)

---

## How multi-user works

- One database. Every `FinanceAccount` and `Transaction` row carries a `userId`.
- **Every** query and mutation is scoped to the signed-in user's id, so users
  only ever see and touch their own data — from any device they log in on.
- Exchange rates are global (the rate is the same for everyone), so they're
  cached once per calendar day and shared across all users.
- Auth.js owns the `User`, `Account` (OAuth), `Session`, `VerificationToken`
  tables. Our financial accounts live in `FinanceAccount` to avoid the clash.

This was verified end-to-end: two users signing in see strictly separate data.

## Onboarding (empty first-run)

New accounts start empty. On first sign-in a **3-step walkthrough** explains the
app and offers two ways to start:

- **Explore with sample data** — generates ~6 months of realistic demo data.
- **Start fresh** — empty; the dashboard guides you to add an account, then a
  transaction.

The tour can be re-opened anytime from the sidebar ("Take the tour").

---

## Local development

You need a local Postgres (or just point `DATABASE_URL` at a cloud one).

```bash
cp .env.example .env          # then fill DATABASE_URL + AUTH_SECRET
#   AUTH_DEV_LOGIN="true"     # lets you log in locally without Google
#   npx auth secret           # to generate AUTH_SECRET

npm install
npm run db:push               # create tables
npm run db:seed               # optional: seed demo user "dev@local.test" with data
npm run dev                   # http://localhost:3000
```

With `AUTH_DEV_LOGIN="true"`, the login page shows a **Dev login** — sign in as
`dev@local.test` to see the seeded data, or any other email to test a fresh
account + the walkthrough.

| Script             | Purpose                                              |
| ------------------ | ---------------------------------------------------- |
| `npm run dev`      | Dev server                                           |
| `npm run build`    | `prisma generate` + production build                 |
| `npm run db:push`  | Sync schema → Postgres                               |
| `npm run db:seed`  | Seed the demo user + data                            |
| `npm run db:reset` | Drop, recreate, reseed                               |

---

## Deploying to Vercel + Neon

1. **Database (Neon):** create a project at [neon.tech](https://neon.tech),
   copy the pooled connection string.
2. **Google OAuth:** [console.cloud.google.com](https://console.cloud.google.com)
   → APIs & Services → Credentials → **OAuth client ID** → *Web application*.
   Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (dev)
   - `https://YOUR_DOMAIN/api/auth/callback/google` (prod)
3. **Push to GitHub**, import the repo in Vercel, and set env vars (from
   `.env.example`):
   - `DATABASE_URL` — the Neon string
   - `AUTH_SECRET` — `npx auth secret`
   - `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`
   - `ALLOWED_EMAILS` — the invited users (see below)
   - **Do not** set `AUTH_DEV_LOGIN` in production.
4. **Run migrations** against Neon once: `DATABASE_URL=… npx prisma db push`
   (or wire `prisma migrate deploy` into the build).
5. Deploy. Add your custom domain in Vercel when ready.

> The `build` script runs `prisma generate`. For schema changes over time,
> prefer `prisma migrate` to keep a migration history.

## Onboarding your users (invite-only)

Set `ALLOWED_EMAILS` to a comma-separated list of the Google emails you want to
let in:

```
ALLOWED_EMAILS="aisha@gmail.com,ravi@university.edu,you@gmail.com"
```

Only those addresses can sign in; everyone else is rejected at the Google step.
Leave it empty to allow any Google account. Just send each person the URL — they
click "Continue with Google", land on the walkthrough, and they're set. Their
data follows them across every device they log in on.

---

## Project structure

```
prisma/schema.prisma       User/Account/Session + FinanceAccount/Transaction/ExchangeRate
prisma/seed.ts             Demo user + ~6 months of data
src/
  auth.ts                  Full NextAuth instance (Prisma adapter, dev login)
  auth.config.ts           Edge-safe config (used by middleware)
  middleware.ts            Redirects unauthenticated users to /login
  app/
    login/                 Sign-in page (Google + dev login)
    (app)/                 Authenticated shell (sidebar) — dashboard, transactions, accounts
    api/                   accounts, transactions, exchange-rate, onboarding, auth
  components/              Sidebar, charts, modals, onboarding walkthrough, PWA reg
  lib/                     prisma, auth-helpers, exchangeRate, queries, sampleData, format
public/                    manifest.webmanifest, sw.js, icons/
```

## Is a PWA enough, or do I need a native app?

For a finance tracker used by a handful of people across devices, this
responsive **web app + PWA** is the right call: one codebase, login-from-any-
device for free, no app-store accounts/review/fees, and "Add to Home Screen"
gives it an icon and full-screen, app-like feel. A native app only earns its
keep if you later need true offline use, push notifications, or biometric unlock
— and it would still talk to this same backend.
