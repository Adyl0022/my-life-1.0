-- My Life 1.0 — Phase 3 (PDPA): remove table rights that the app never needs.
-- NOT RUN YET. Run it in the STAGING project first (my-life-staging), test the app, and only then in production.
-- Safe to run again.
--
-- Why: Supabase gives the signed-in and signed-out roles (authenticated, anon) a few rights on every public table by default.
-- Three of them are never used by this app and are the dangerous ones if a rule is ever missed:
--   TRUNCATE   empties a whole table in one command and ignores row level security.
--   REFERENCES lets a role attach its own links to a table.
--   TRIGGER    lets a role attach code that runs when rows change.
-- The app only reads, adds, changes and deletes rows (SELECT, INSERT, UPDATE, DELETE), which are NOT touched here.
-- Row level security stays exactly as it is.

do $$
declare t record;
begin
  for t in select schemaname, tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, references, trigger on table %I.%I from anon, authenticated', t.schemaname, t.tablename);
  end loop;
end $$;

-- Tables made later should not get these rights either.
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke truncate, references, trigger on tables from anon, authenticated;

-- Check (should return no rows after the script ran):
-- select grantee, table_name, privilege_type
-- from information_schema.role_table_grants
-- where table_schema = 'public' and grantee in ('anon', 'authenticated')
--   and privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER');
