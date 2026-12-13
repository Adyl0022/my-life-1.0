---
name: mylife-security-audit
description: Use when the owner asks for a security or privacy check of My Life 1.0, before a release that touches login, sync, Supabase, edge functions, file locks, backups or payments, or when adding any data that leaves the phone. Read-only audit; never changes Production.
---

# My Life 1.0 security audit

Reply to the owner in Malay, findings ranked by severity. This audit READS code and settings. It never runs SQL, never changes the Supabase project, secrets, signing or workflows. Fixes are proposed and wait for permission.

Never ask for, print, store or send database passwords, service-role keys, keystore passwords or backup passphrases.

## 1. Map what leaves the phone

- `src/lib/supabase.ts` (production vs staging target), `src/lib/sync.ts`, `filesSync.ts`, `createSync.ts`, `syncJoin.ts`, `docBackup.ts`, `secure.ts`, `fileLock.ts`, `license.ts`.
- Edge functions in `supabase/functions/` (ai-chat, ai-read, pdf-convert, tmdb).
- For each flow: what data, which table or bucket, who can read it.

## 2. Supabase and RLS (read the SQL in `sql/`, do not run it)

Use `supabase-postgres-best-practices` (security-rls-basics, security-rls-performance, security-privileges) as the checklist.
- Every table holding user data has RLS enabled and policies tied to `auth.uid()`.
- No policy uses `true` for select/update/delete on user data; `with check` is present on insert/update.
- `security definer` functions set `search_path` and check the caller.
- Grants: `anon` has no access to user tables; storage buckets (for example `my-photos`) are private with per-user paths.
- Only the anon key is in the app. A service-role key must never appear in `src/`, `app.json`, `public/` or workflows.

## 3. App code

- Secrets: `grep -rnE "service_role|sk-|BEGIN (RSA|PRIVATE)|password\s*[:=]" src app.json public scripts` (review hits by hand).
- Local secrets use `expo-secure-store` or the app's `secure.ts`, not plain storage.
- File locks and backups: key derivation, no key or passphrase written to logs or synced.
- Edge functions: verify the JWT, check limits and input sizes, never echo secrets, no OpenAI or other paid AI API.
- WebViews and links: no `javascript:` injection from user text; HTML exports escape user text (see `esc(` in `paySlipHtml.ts`).
- Permissions (location, notifications, camera) are asked only when the related module is opened.

## 4. Build and release settings

- `scripts/check-supabase-target.js` runs in production workflows so a build cannot point at staging.
- Signing secrets come only from GitHub secrets; no keystore or password in the repo (`git ls-files | grep -iE "keystore|\.jks|\.env$"`).
- Dependencies: `npm audit --omit=dev` (report only; do not run `npm audit fix`).

## 5. Report

Severity (Critical / High / Medium / Low), file:line, what an attacker or a bug could do, concrete fix. Mark anything that needs a Supabase dashboard check the owner must do himself, and teach it step by step if he asks.
