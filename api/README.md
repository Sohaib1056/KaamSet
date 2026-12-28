# KaamSet API

NestJS backend for the KaamSet website. Plan and layout: [../docs/backend-plan.md](../docs/backend-plan.md).

## Run locally

1. Install PostgreSQL 16+ with the PostGIS extension, then create the database once:
   `psql -U postgres -h localhost -f prisma/setup-local-db.sql`
2. `cp .env.example .env` and set `DATABASE_URL`.
3. `npm install` (also generates the Prisma client)
4. `npx prisma migrate deploy` then `npm run db:seed` (sample data; every sample account uses the password `KaamSet@123`)
5. `npm run start:dev` → http://localhost:4000

| Address | What |
|---|---|
| `/api/v1/...` | API routes |
| `/api/docs` | Swagger (not in production) |
| `/health` | the process is up |
| `/ready` | the database answers |

## Files

Photos and verification documents go through `@nestjs/storage`. In development they are kept in `storage/` (not committed) and photos are served at `/api/v1/files/photos/...`. For production, create two Cloudflare R2 buckets (public photos, private documents), set the `R2_*` values in `.env`, and set `PHOTOS_PUBLIC_URL` to the public bucket's address.

## Scripts

| Command | What |
|---|---|
| `npm run db:migrate` | apply schema changes to the local database |
| `npm run db:seed` | wipe the local database and fill it with sample data |
| `npm run db:studio` | browse the database |
| `npm test` / `npm run test:e2e` | unit / end-to-end tests |
| `npm run lint` · `npm run build` | checks and production build (stop `start:dev` first: the build empties `dist/`) |
