-- Row-Level Security on every public table, so a database built from
-- migrations alone is as locked down as production. 0_init was baselined from
-- the live schema and left this out; production got it from a one-off run of
-- prisma/enable_rls.sql. With RLS on and no policies, the Supabase anon /
-- PostgREST API sees nothing. Prisma connects as a role that bypasses RLS, so
-- the app is unaffected. Re-enabling RLS on a table that has it is a no-op.
-- New tables enable it in their own migration (tests/migrations-rls.test.ts).
DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND NOT rowsecurity
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
