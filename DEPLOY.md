# Deploying Vantage — step-by-step

Everything below is free and takes ~30–45 minutes. You'll use four services:
**GitHub** (stores the code), **Neon** (the database), **Google Cloud** (sign-in),
and **Vercel** (runs the app). Use the same email everywhere:
`saismarandrm@gmail.com`.

> Order matters: we deploy to Vercel first to get the live URL, then set up
> Google sign-in with that URL, then redeploy. Follow the parts in order.

---

## Part 1 — Put the code on GitHub

1. Go to <https://github.com> and sign in (or create an account).
2. Click the **+** (top-right) → **New repository**.
3. Repository name: `finance-tracker`. Leave it **Private**. Do **not** tick
   "Add a README" / .gitignore / license (the project already has them).
4. Click **Create repository**. GitHub shows a "…or push an existing
   repository" box — copy the URL it shows (looks like
   `https://github.com/YOURNAME/finance-tracker.git`).
5. In your terminal, from the project folder, connect and push:
   ```bash
   cd ~/finance-tracker
   git branch -M main
   git remote add origin https://github.com/YOURNAME/finance-tracker.git
   git push -u origin main
   ```
   - If it asks for a password, GitHub no longer accepts your account password.
     Create a **Personal Access Token**: GitHub → your avatar → *Settings* →
     *Developer settings* → *Personal access tokens* → *Tokens (classic)* →
     *Generate new token (classic)* → tick **repo** → generate → copy it, and
     paste it as the password. (Username = your GitHub username.)
6. Refresh the GitHub page — you should see all the files.

---

## Part 2 — Create the database (Neon)

1. Go to <https://neon.tech> → **Sign up** (use *Continue with Google* →
   `saismarandrm@gmail.com`).
2. Click **Create a project** (or **New Project**).
   - Name: `finance-tracker`
   - Postgres version: leave the default
   - Region: pick one near your users (e.g. *US East* or *Asia Pacific*)
   - Click **Create**.
3. After it's created you land on the dashboard. Find **Connection string**
   (there's a "Connect" button or a box on the dashboard).
4. In the connection box, make sure **"Pooled connection"** is **ON** (toggle or
   checkbox). Copy the full string. It looks like:
   ```
   postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require
   ```
5. **Save this string** in a note for now — it's your `DATABASE_URL`.

---

## Part 3 — Load the schema into the database

This creates the tables in Neon. You do it once, from your machine.

1. In the terminal:
   ```bash
   cd ~/finance-tracker
   DATABASE_URL="PASTE_YOUR_NEON_STRING_HERE" npx prisma db push
   ```
   (Keep the quotes. This uses the Neon URL just for this one command — it does
   not change your local `.env`.)
2. You should see **"Your database is now in sync with your Prisma schema."**

> Tip: don't run `npm run db:seed` against Neon — that's only for local demo
> data. Real users start empty and use the walkthrough.

---

## Part 4 — Deploy to Vercel (first deploy)

1. Go to <https://vercel.com> → **Sign Up** → **Continue with GitHub**, and
   authorize Vercel to access your GitHub.
2. Click **Add New…** → **Project**.
3. Find `finance-tracker` in the list → **Import**.
4. Vercel auto-detects **Next.js** — leave Framework/Build settings as-is.
5. Expand **Environment Variables** and add these (Name → Value, click **Add**
   after each):

   | Name                 | Value                                              |
   | -------------------- | -------------------------------------------------- |
   | `DATABASE_URL`       | your Neon pooled string from Part 2                |
   | `AUTH_SECRET`        | a long random string (see below)                   |
   | `ALLOWED_EMAILS`     | `saismarandrm@gmail.com` (add more later, comma-separated) |

   - Generate `AUTH_SECRET` by running `openssl rand -base64 32` in your
     terminal and pasting the output. (Don't reuse the local dev one.)
   - **Do not** add `AUTH_DEV_LOGIN` here. Leave the Google ones out for now —
     we add them in Part 6.
6. Click **Deploy**. Wait ~1–2 minutes.
7. When it finishes, click **Continue to Dashboard**, then **Visit** (or copy
   the domain). It looks like `https://finance-tracker-xxxx.vercel.app`.
   **Copy this URL** — you need it in Part 5.
   - Visiting now and clicking around is fine; sign-in won't work until Part 6.

---

## Part 5 — Set up Google sign-in

1. Go to <https://console.cloud.google.com>. Sign in with
   `saismarandrm@gmail.com`.
2. **Create a project:** top bar → project dropdown → **New Project** → name it
   `Vantage` → **Create**. Wait a few seconds, then make sure it's selected in
   the top bar.
3. **OAuth consent screen** (left menu → *APIs & Services* → *OAuth consent
   screen*):
   - User type: **External** → **Create**.
   - App name: `Vantage`. User support email: your email. Developer contact
     email: your email. → **Save and Continue**.
   - Scopes: just **Save and Continue** (defaults are fine).
   - **Test users:** click **Add Users**, add every email you'll invite
     (including `saismarandrm@gmail.com`) → **Save and Continue** → **Back to
     Dashboard**.
   - Leave the app in **Testing** mode. Test users can sign in immediately with
     no Google review. (Up to 100 testers.)
4. **Create the OAuth client** (left menu → *Credentials*):
   - **+ Create Credentials** → **OAuth client ID**.
   - Application type: **Web application**. Name: `Vantage Web`.
   - **Authorized JavaScript origins** → **Add URI**:
     - `https://finance-tracker-xxxx.vercel.app` (your Part-4 URL, no trailing slash)
     - `http://localhost:3000` (optional, for local testing)
   - **Authorized redirect URIs** → **Add URI**:
     - `https://finance-tracker-xxxx.vercel.app/api/auth/callback/google`
     - `http://localhost:3000/api/auth/callback/google` (optional)
   - **Create**.
5. A popup shows **Client ID** and **Client secret**. Copy both (you can also
   reopen them later from the Credentials list).

---

## Part 6 — Connect Google to Vercel and redeploy

1. Back in Vercel: your project → **Settings** → **Environment Variables**.
2. Add two more:

   | Name                  | Value                       |
   | --------------------- | --------------------------- |
   | `AUTH_GOOGLE_ID`      | the Client ID from Part 5   |
   | `AUTH_GOOGLE_SECRET`  | the Client secret from Part 5 |

3. Go to the **Deployments** tab → click the most recent deployment's **⋯**
   menu → **Redeploy** → confirm. (Env-var changes only take effect after a
   redeploy.)
4. Wait for it to finish (green check).

---

## Part 7 — Test it

1. Open your `https://…vercel.app` URL in a fresh/incognito window.
2. You should land on the **sign-in page** → click **Continue with Google** →
   pick `saismarandrm@gmail.com`.
   - Google may warn "Google hasn't verified this app" because it's in Testing
     mode → click **Continue** (this is expected; only your test users see it).
3. You should land on the **3-step walkthrough**. Choose **Explore with sample
   data** to see it populated, or **Start fresh**.
4. Log in from your phone with the same Google account — you'll see the same
   data. 🎉
5. On your phone's browser, use **Add to Home Screen** to install it like an app.

---

## Part 8 — Invite your users

1. **Add them as Google test users:** Google Cloud Console → *OAuth consent
   screen* → **Add Users** → their Gmail addresses → Save.
2. **Add them to the app allowlist:** Vercel → *Settings* → *Environment
   Variables* → edit `ALLOWED_EMAILS` to a comma-separated list, e.g.
   `saismarandrm@gmail.com,friend1@gmail.com,friend2@university.edu` → Save →
   **Redeploy** (Deployments → ⋯ → Redeploy).
3. Send each person your `https://…vercel.app` URL. They click **Continue with
   Google**, go through the walkthrough, and they're in — with their own private
   data on any device.

> Both gates work together: Google test-users decides who Google will let
> through, and `ALLOWED_EMAILS` is the app's own allowlist. Keeping both in sync
> is the safest setup.

---

## Part 9 (optional) — Custom domain

1. Buy a domain (Namecheap, Cloudflare, etc.).
2. Vercel → project → *Settings* → *Domains* → add your domain and follow the
   DNS instructions.
3. Add the new domain to Google (Part 5): add
   `https://yourdomain.com` to JavaScript origins and
   `https://yourdomain.com/api/auth/callback/google` to redirect URIs.
4. Redeploy.

---

## Troubleshooting

- **"redirect_uri_mismatch" from Google** — the redirect URI in Google Cloud
  must exactly match `https://YOUR_VERCEL_URL/api/auth/callback/google` (https,
  no trailing slash, correct subdomain). Fix it in Part 5 step 4 and retry.
- **"Configuration" error / can't sign in** — `AUTH_SECRET` missing, or you
  changed env vars without redeploying. Set it and redeploy.
- **Stuck/blank after Google** — `DATABASE_URL` wrong or schema not pushed. Redo
  Part 3 with the correct Neon string.
- **"Access denied" right after choosing your Google account** — your email
  isn't in `ALLOWED_EMAILS` (or not a Google test user). Add it, redeploy.
- **Database connection errors under load** — make sure you used Neon's
  **pooled** connection string (it contains `-pooler`).
- **After pushing new code** — Vercel auto-redeploys on every `git push` to
  `main`. No manual step needed for code changes (only for env-var changes).

## Updating the app later

```bash
cd ~/finance-tracker
# make changes…
git add -A && git commit -m "describe your change"
git push          # Vercel auto-deploys
```

If you change `prisma/schema.prisma`, run the Part-3 command again against Neon
to apply it.
