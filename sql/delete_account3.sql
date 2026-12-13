-- My Life 1.0 — Delete account, version 3.
-- NOT RUN YET. Review first, then run this whole file once in Supabase > SQL Editor (staging first, then Production).
-- Safe to run again. It replaces delete_my_account() from delete_account2.sql. Same app version as v2; no app change needed.
--
-- New in version 3 (audit finding B2): when the person stays behind in a family's history, their user id is removed there
-- too. Before, these rows kept the id after the account was gone (no name, but a history of activity):
--   - family_points and family_redeems for this person: removed (their points and reward requests).
--   - family_chore_log for this person: removed. Where this person only marked or asked for something, that link is cleared.
--   - family_menu: "cook" cleared where it was this person.
--   - family_tasks.assignees, family_events.attendees, family_chores.rotate: this person is taken out of the list.
--     A chore whose rotation had only this person is removed (with its log), because a chore needs someone in its turn.
-- Everything else is exactly as in version 2 (see below).
--
-- It replaces delete_my_account() from supabase.sql. The app must be the new version too (it removes your photos and
-- files from Storage before it calls this function), otherwise this function stops with 'files_left' for an account
-- that still has files.
--
-- What it removes, all in one step (if anything fails, nothing is removed):
--   1. Checks that no photo or file of this account is left in Storage (my-photos, my-files). The app removes them
--      first through the Storage API, because Supabase does not allow deleting Storage rows with SQL.
--   2. Family: the same rule as leaving a family. If the person owns a family with other members, the family passes
--      to the longest-standing parent (or member), so the others keep it. If the person is alone, the family is removed.
--      The person's own wish list in the family is removed.
--   3. Records that are not linked to the account, so they were left behind before: feedback messages, AI and Adobe
--      daily counters, activation code attempts and family code attempts.
--   4. The account itself. This removes, by the existing links: synced data (user_data), licence, admin rows,
--      family membership and wish claims. Shared family items this person created stay with the family, with the
--      "created by" link cleared, as before.
-- Not touched: the shared counters for everyone together (user 00000000-...), which hold no personal data.

create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid := auth.uid();
  m record;
  nxt uuid;
  t text;
begin
  if uid is null then raise exception 'not signed in'; end if;

  -- 1. Photos and files must already be gone.
  if exists (select 1 from storage.objects
             where bucket_id in ('my-photos', 'my-files') and (storage.foldername(name))[1] = uid::text) then
    raise exception 'files_left';
  end if;

  -- 2. Family (only if the family tables exist).
  if to_regclass('public.family_members') is not null then
    select family_id, role into m from public.family_members where user_id = uid;
    if found and m.role = 'owner' then
      select user_id into nxt from public.family_members
        where family_id = m.family_id and user_id <> uid
        order by (role = 'parent') desc, joined_at asc limit 1;
      if nxt is not null then
        update public.family_members set role = 'owner' where user_id = nxt and family_id = m.family_id;
        update public.families set owner_id = nxt where id = m.family_id;
      end if;   -- alone: the family is removed with the account below
    end if;
  end if;
  if to_regclass('public.family_wishes') is not null then
    delete from public.family_wishes where owner = uid;
  end if;

  -- 2b. Family history (version 3). Each table is touched only if it exists.
  if to_regclass('public.family_points') is not null then
    delete from public.family_points where person = uid;
  end if;
  if to_regclass('public.family_redeems') is not null then
    delete from public.family_redeems where person = uid;
    update public.family_redeems set requested_by = null where requested_by = uid;
  end if;
  if to_regclass('public.family_chore_log') is not null then
    delete from public.family_chore_log where person = uid;
    update public.family_chore_log set marked_by = null where marked_by = uid;
  end if;
  if to_regclass('public.family_menu') is not null then
    update public.family_menu set cook = null where cook = uid;
  end if;
  if to_regclass('public.family_tasks') is not null then
    update public.family_tasks set assignees = array_remove(assignees, uid) where uid = any(assignees);
  end if;
  if to_regclass('public.family_events') is not null then
    update public.family_events set attendees = array_remove(attendees, uid) where uid = any(attendees);
  end if;
  if to_regclass('public.family_chores') is not null then
    delete from public.family_chores where rotate = array[uid];
    update public.family_chores set rotate = array_remove(rotate, uid) where uid = any(rotate);
  end if;

  -- 3. Records without a link to the account.
  foreach t in array array['feedback', 'ai_usage', 'pdfc_usage', 'code_attempts', 'family_attempts'] loop
    if to_regclass('public.' || t) is not null then
      execute format('delete from public.%I where user_id = $1', t) using uid;
    end if;
  end loop;

  -- 4. The account.
  delete from auth.users where id = uid;
end; $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
