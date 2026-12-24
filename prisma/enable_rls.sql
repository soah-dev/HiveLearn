-- Enable Row-Level Security on all public tables.
-- Data access is exclusively via Prisma (privileged role bypasses RLS),
-- so enabling RLS with no policies = default-deny for the anon/PostgREST API
-- without affecting the app. Fixes Supabase advisor: rls_disabled_in_public.
-- Migration 20261224120000_enable_rls_on_all_tables now does the same, so a
-- database built with `prisma migrate deploy` needs no manual run of this.
do $$
declare t text;
begin
  for t in
    select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security;', t);
  end loop;
end $$;
