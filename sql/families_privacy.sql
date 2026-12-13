-- My Life 1.0 — Family invite code privacy. Run once after the family SQL files. Safe to run again.
-- The app never reads public.families directly: every family screen gets its data from family_info() and the other
-- family functions, which run with the function owner's rights and decide what each role may see (the invite code only
-- for the owner and parents, and only while invites are open).
-- Without this file a project that grants table access automatically (the Supabase "Grant API access" option) lets any
-- member read families.code straight through the API. Production already has no SELECT here (checked 2026-12-08), so
-- this file only makes new projects, such as staging, match production. It never opens new access.
revoke select, insert, update, delete on public.families from anon, authenticated;
