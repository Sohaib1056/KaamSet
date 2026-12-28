-- KaamSet on Supabase: run once in Supabase → SQL Editor, after the first deploy has created the tables.
-- Supabase gives every project a public REST API (with a public "anon" key) over the `public` schema.
-- KaamSet never uses it: all data goes through our own API. These lines make sure nobody can read or
-- change any table through it, even if the Data API is switched on again by mistake.

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;
revoke usage on schema public from anon, authenticated;

-- Tables made by later migrations get no access either.
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- Row Level Security on every table, with no policies: the Data API sees nothing.
-- Our API connects as the database owner, which RLS does not limit.
do $$
declare t record;
begin
  -- Only our own tables (PostGIS's spatial_ref_sys belongs to Supabase).
  for t in select tablename from pg_tables where schemaname = 'public' and tableowner = current_user loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;
