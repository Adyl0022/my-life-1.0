-- My Life 1.0 iPhone notifications: tables and the four functions the app may call.
-- Run once in the Production project (SQL Editor) after the owner has read it. It only adds new things; nothing existing is changed.
-- The app can NOT read or write these tables directly (row level security is on and there is no policy).
-- It can only call the functions below, and each one only touches the rows of the signed-in account.
-- For now only the owner's account is allowed (push_allowed). To let more accounts in later, add their emails to that list.

create table if not exists public.push_subs (
  endpoint   text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user_idx on public.push_subs (user_id);

create table if not exists public.push_queue (
  user_id uuid not null references auth.users (id) on delete cascade,
  id      text not null,
  at      timestamptz not null,
  title   text not null,
  body    text not null,
  primary key (user_id, id)
);
create index if not exists push_queue_at_idx on public.push_queue (at);

alter table public.push_subs  enable row level security;
alter table public.push_queue enable row level security;

create or replace function public.push_allowed() returns boolean language sql stable set search_path = public as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = any (array['adlisyahmi324@gmail.com']);
$$;

-- Save this phone so the server can push to it. At most 5 phones per account (the oldest is dropped).
create or replace function public.push_save_sub(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.push_allowed() then raise exception 'not allowed'; end if;
  if coalesce(length(p_endpoint), 0) not between 20 and 1000 or coalesce(length(p_p256dh), 0) < 20 or coalesce(length(p_auth), 0) < 10 then raise exception 'bad subscription'; end if;
  insert into public.push_subs (endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
  delete from public.push_subs where user_id = auth.uid() and endpoint not in (
    select endpoint from public.push_subs where user_id = auth.uid() order by created_at desc limit 5);
end $$;

-- Replace this account's list of "ring at this time" items with the one the app sends (at most 400).
create or replace function public.push_replace(rows jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.push_allowed() then raise exception 'not allowed'; end if;
  if rows is null or jsonb_typeof(rows) <> 'array' then raise exception 'bad list'; end if;
  if jsonb_array_length(rows) > 400 then raise exception 'too many'; end if;
  delete from public.push_queue where user_id = auth.uid();
  insert into public.push_queue (user_id, id, at, title, body)
  select auth.uid(), left(r->>'id', 120), (r->>'at')::timestamptz, left(coalesce(r->>'title', ''), 120), left(coalesce(r->>'body', ''), 300)
  from jsonb_array_elements(rows) r
  where coalesce(r->>'id', '') <> '' and coalesce(r->>'at', '') <> ''
  on conflict (user_id, id) do nothing;
end $$;

-- Turn notifications off for one phone. When no phone is left, the account's list is deleted too.
create or replace function public.push_clear(p_endpoint text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.push_allowed() then raise exception 'not allowed'; end if;
  if p_endpoint is not null then delete from public.push_subs where user_id = auth.uid() and endpoint = p_endpoint; end if;
  if not exists (select 1 from public.push_subs where user_id = auth.uid()) then
    delete from public.push_queue where user_id = auth.uid();
  end if;
end $$;

revoke all on function public.push_allowed()                  from public, anon;
revoke all on function public.push_save_sub(text, text, text) from public, anon;
revoke all on function public.push_replace(jsonb)             from public, anon;
revoke all on function public.push_clear(text)                from public, anon;
grant execute on function public.push_allowed()                  to authenticated;
grant execute on function public.push_save_sub(text, text, text) to authenticated;
grant execute on function public.push_replace(jsonb)             to authenticated;
grant execute on function public.push_clear(text)                to authenticated;

-- The push-send edge function uses the service role; give it access to the two tables (the app still cannot touch them).
grant select, insert, update, delete on table public.push_queue to service_role;
grant select, insert, update, delete on table public.push_subs  to service_role;
