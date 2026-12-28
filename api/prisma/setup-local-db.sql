-- One-time local setup. Run as the postgres superuser:
--   psql -U postgres -h localhost -f prisma/setup-local-db.sql
-- The password here must match DATABASE_URL in .env (local development only).

CREATE ROLE kaamset LOGIN PASSWORD 'kaamset_local' CREATEDB;
CREATE DATABASE kaamset OWNER kaamset;

\connect kaamset
CREATE EXTENSION IF NOT EXISTS postgis;
SELECT postgis_version();

-- PostGIS in the template, so the temporary database `prisma migrate dev` creates already has it
-- (the kaamset user may not create PostGIS itself).
\connect template1
CREATE EXTENSION IF NOT EXISTS postgis;
