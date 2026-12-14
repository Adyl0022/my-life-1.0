-- My Life 1.0 Siri inbox: two new tables and three functions. Run once in the Production project (SQL Editor) after the owner has read it.
-- It only adds new things; nothing existing is changed. Uses push_allowed() from supabase/push/setup.sql (owner account only), so run that first.
-- Siri (an Apple Shortcut) talks to the "siri" edge function, which writes to siri_inbox. The app (open on the iPhone) picks the rows up with siri_take,
-- saves each one itself, then removes it with siri_done. The app also keeps a short summary in siri_snapshot so Siri can answer questions.
-- The app can NOT read or write the tables directly (row level security is on and there is no policy); it can only call the three functions.

create table if not exists public.siri_inbox (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null,
  payload    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists siri_inbox_user_idx on public.siri_inbox (user_id, id);

create table if not exists public.siri_snapshot (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  body       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.siri_inbox    enable row level security;
alter table public.siri_snapshot enable row level security;

-- The waiting items for this account, oldest first (at most 50). Items older than 14 days are thrown away first.
create or replace function public.siri_take()
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.push_allowed() then raise exception 'not allowed'; end if;
  delete from public.siri_inbox where user_id = auth.uid() and created_at < now() - interval '14 days';
  return coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'kind', t.kind, 'payload', t.payload) order by t.id)
                   from (select id, kind, payload from public.siri_inbox where user_id = auth.uid() order by id limit 50) t), '[]'::jsonb);
end $$;

-- Remove items the app has saved.
create or replace function public.siri_done(ids bigint[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.push_allowed() then raise exception 'not allowed'; end if;
  delete from public.siri_inbox where user_id = auth.uid() and id = any (ids);
end $$;

-- Keep the short summary Siri reads out (at most 6000 characters of JSON).
create or replace function public.siri_set_snapshot(p_body jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.push_allowed() then raise exception 'not allowed'; end if;
  if p_body is null or jsonb_typeof(p_body) <> 'object' or length(p_body::text) > 6000 then raise exception 'bad summary'; end if;
  insert into public.siri_snapshot (user_id, body, updated_at) values (auth.uid(), p_body, now())
  on conflict (user_id) do update set body = excluded.body, updated_at = excluded.updated_at;
end $$;

revoke all on function public.siri_take()            from public, anon;
revoke all on function public.siri_done(bigint[])    from public, anon;
revoke all on function public.siri_set_snapshot(jsonb) from public, anon;
grant execute on function public.siri_take()            to authenticated;
grant execute on function public.siri_done(bigint[])    to authenticated;
grant execute on function public.siri_set_snapshot(jsonb) to authenticated;

-- The siri edge function uses the service role.
grant select, insert, update, delete on table public.siri_inbox    to service_role;
grant select, insert, update, delete on table public.siri_snapshot to service_role;
