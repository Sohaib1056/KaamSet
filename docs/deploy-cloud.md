# Putting KaamSet live: Vercel + Railway + Supabase

The website runs on **Vercel**, the API on **Railway**, the database on **Supabase**. Photos and documents stay
in Cloudflare R2, email goes through SMTP. (The one-server Docker setup is in [deploy.md](deploy.md).)

```
visitor ──https──> Vercel (website) ──/api/v1/* + secret──> Railway (API) ──SSL──> Supabase (PostgreSQL + PostGIS)
photos: R2 public bucket · documents: private R2 bucket · nightly backups: Railway → R2
```

**Security in short**

- The browser only talks to the website. Vercel forwards `/api/v1` to Railway with a shared secret
  (`PROXY_SECRET`); the API answers nothing without it, so it cannot be called or attacked directly.
- The sign-in cookie is `__Host-sid`: HTTPS only, this site only, not readable by scripts.
- API answers are `Cache-Control: private, no-store` unless a route is public, so no CDN keeps anyone's data.
- Supabase's own public REST API is switched off and locked (step 3), so its public key opens nothing.
- The database connection is encrypted (SSL). Keys and passwords live only in the Railway, Vercel and
  Supabase settings, never in the code or in git.

Put all three in **Singapore** so pages stay fast.

## 1. Accounts

| What | Notes |
|---|---|
| **GitHub** | A **private** repository with this code. Railway and Vercel deploy from it. |
| **Supabase** | Free plan. New project; choose the region yourself (not "auto"): **Southeast Asia (Singapore)**. Save the database password it shows. |
| **Railway** | Hobby plan (about $5 a month). |
| **Vercel** | Sign in with GitHub. The free Hobby plan is for non-commercial use; move to Pro when the business earns. |
| **Domain, R2, SMTP, Sentry** | As in [deploy.md](deploy.md), section 1. |

Make one long random secret for `PROXY_SECRET` (PowerShell):

```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
```

## 2. Supabase: the database

1. Do **not** turn on postgis in Database → Extensions: Supabase would put it in its `extensions` schema, where our
   tables cannot find it. The first deploy adds it to the `public` schema by itself.
2. Project Settings → **Data API** → turn **off** "Enable Data API". KaamSet never uses it.
3. Click **Connect** (top of the project) → **Session pooler**. Copy the address. It looks like
   `postgresql://postgres.abcd1234:[YOUR-PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`.
   Put your database password in it and add `?sslmode=require` at the end. This is `DATABASE_URL`.
   (Use the **Session** pooler, port 5432, not the Transaction pooler.)
4. Optional, stronger: Project Settings → Database → **SSL Configuration** → download the certificate.
   Its whole text (from `-----BEGIN CERTIFICATE-----` to the end) is `DATABASE_CA`; the API then checks it
   is talking to the real Supabase. If the API cannot connect with it, remove `DATABASE_CA` and redeploy.

## 3. Railway: the API

1. New Project → **Deploy from GitHub repo** → pick the repository.
2. The service's **Settings**:
   - **Root Directory**: `/api` (Railway then reads `api/railway.json` and builds `api/Dockerfile`).
   - **Region**: Southeast Asia (Singapore).
   - Networking → **Generate Domain**. Note the address, e.g. `kaamset-api.up.railway.app`.
3. **Variables** (Raw Editor), with your values:

   ```
   NODE_ENV=production
   DATABASE_URL=postgresql://postgres.abcd1234:PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require
   PROXY_SECRET=the-long-secret
   TRUST_PROXY=2
   WEB_ORIGIN=https://kaamset.pk,https://www.kaamset.pk
   PHOTOS_PUBLIC_URL=https://photos.kaamset.pk
   R2_ACCOUNT_ID=
   R2_ACCESS_KEY_ID=
   R2_SECRET_ACCESS_KEY=
   R2_PHOTOS_BUCKET=kaamset-photos
   R2_PRIVATE_BUCKET=kaamset-private
   BREVO_API_KEY=xkeysib-...   (Brevo > SMTP & API > API Keys; Railway blocks SMTP ports, so not SMTP_URL)
   MAIL_FROM=KaamSet <no-reply@kaamset.pk>
   SUPPORT_EMAIL=support@kaamset.pk
   SENTRY_DSN=
   ```

   Railway sets `PORT` itself. `TRUST_PROXY=2` because two proxies (Vercel, Railway) sit in front.
4. Deploy. Every start runs the database migrations first, then the API. The deploy log ends with
   "Nest application successfully started", and the health check `/ready` turns green.
5. Check the lock: opening `https://kaamset-api.up.railway.app/api/v1/categories` in a browser must answer
   **Not found**. (Without the secret the API answers nothing.)

**Lock Supabase:** Supabase → **SQL Editor** → paste [deploy/cloud/supabase-lockdown.sql](../deploy/cloud/supabase-lockdown.sql)
→ Run. Run it again after any update that adds tables.

## 4. Vercel: the website

1. Add New → Project → import the repository.
   - **Root Directory**: `web`. Framework: Next.js (found by itself).
2. **Environment Variables** (before the first deploy; `PHOTOS_HOST` is read while building):

   ```
   API_URL=https://kaamset-api.up.railway.app
   PROXY_SECRET=the-long-secret          (exactly the same as on Railway)
   PHOTOS_HOST=photos.kaamset.pk
   ```

3. Settings → Functions → **Function Region**: Singapore (`sin1`).
4. Deploy. Then Settings → **Domains** → add `kaamset.pk` and `www.kaamset.pk`, and put the DNS records
   Vercel shows at your domain. HTTPS comes by itself.
5. If you also open the site on the `*.vercel.app` address, add it to `WEB_ORIGIN` on Railway
   (comma-separated); otherwise sign-in there is refused.

## 5. First-time data and the owner account

On your computer, in the `api` folder, with the Supabase address from step 2 (PowerShell):

```powershell
$env:DATABASE_URL = "postgresql://postgres.abcd1234:PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require"
npm run setup:live -- --name "Your Full Name" --email you@your-domain
Remove-Item Env:DATABASE_URL
```

Then open `https://kaamset.pk/admin/forgot-password`, enter that email and set your password with the
emailed code (this also proves email works). Put the real phone, WhatsApp, email and address in
Admin → Settings before opening the site to the public.

## 6. Backups

Supabase's free plan keeps no backups, so a small Railway service makes one every night:

1. In the same Railway project: **New** → GitHub Repo → the same repository.
2. **Root Directory**: `/deploy/backup`. No domain.
3. Variables (the parts of the Supabase address from step 2):

   ```
   PGHOST=aws-0-ap-southeast-1.pooler.supabase.com
   PGPORT=5432
   PGUSER=postgres.abcd1234
   PGPASSWORD=the-database-password
   PGDATABASE=postgres
   PGSSLMODE=require
   KEEP_DAYS=3
   R2_ACCOUNT_ID=
   R2_ACCESS_KEY_ID=
   R2_SECRET_ACCESS_KEY=
   R2_BACKUP_BUCKET=kaamset-backups
   ```

Each night at 3 AM (Pakistan time) the database is copied to the `kaamset-backups` R2 bucket. To restore,
download a dump from R2 and run `pg_restore --clean --if-exists --no-owner -d "<DATABASE_URL>" file.dump`.

## 7. Updating the site

Push to the GitHub repository's main branch: Railway and Vercel both deploy the new code by themselves.
Database changes (migrations) run when the API starts.

## 8. Good to know

- **Uploads:** photos (up to 5 MB) and videos (up to 50 MB) go through Vercel to the API. After the first
  deploy, upload one large photo and one short video from the vendor portal to check Vercel lets them through.
- **Live updates** (new message, new notice) work over Vercel too; they use short repeated requests there
  instead of a WebSocket.
- **Supabase free** pauses a project after a week with no visits at all. A live site never pauses; if it does,
  press "Restore" in Supabase.
- **Costs:** Railway about $5 a month (API + backups), Supabase and Vercel free to start.
