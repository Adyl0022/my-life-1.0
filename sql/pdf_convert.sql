-- My Life 1.0 PDF to Word / Excel: counters, so one person (or everyone together) cannot use up the free Adobe quota.
-- Paste this whole file in Supabase > SQL Editor > Run.
create table if not exists public.pdfc_usage (
  user_id uuid not null,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.pdfc_usage enable row level security;
-- No policies on purpose: only the server function (service role) can read or write it.
revoke all on public.pdfc_usage from anon, authenticated;

-- Takes one use. Returns 'ok', 'user' (over this person's daily limit) or 'global' (everyone together is over the monthly limit).
create or replace function public.pdfc_take(p_user uuid, p_user_limit int, p_month_limit int)
returns text language plpgsql security definer set search_path = public as $$
declare
  d date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
  m date := date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur')::date;
  g uuid := '00000000-0000-0000-0000-000000000000';
  got int;
begin
  insert into public.pdfc_usage as u (user_id, day, n) values (g, m, 1)
    on conflict (user_id, day) do update set n = u.n + 1 where u.n < p_month_limit
    returning n into got;
  if got is null then return 'global'; end if;
  insert into public.pdfc_usage as u (user_id, day, n) values (p_user, d, 1)
    on conflict (user_id, day) do update set n = u.n + 1 where u.n < p_user_limit
    returning n into got;
  if got is null then
    update public.pdfc_usage set n = n - 1 where user_id = g and day = m;
    return 'user';
  end if;
  return 'ok';
end; $$;
revoke all on function public.pdfc_take(uuid, int, int) from public, anon, authenticated;
grant execute on function public.pdfc_take(uuid, int, int) to service_role;

-- Gives one use back when the conversion failed.
create or replace function public.pdfc_refund(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  d date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
  m date := date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur')::date;
  g uuid := '00000000-0000-0000-0000-000000000000';
begin
  update public.pdfc_usage set n = greatest(n - 1, 0) where user_id = g and day = m;
  update public.pdfc_usage set n = greatest(n - 1, 0) where user_id = p_user and day = d;
end; $$;
revoke all on function public.pdfc_refund(uuid) from public, anon, authenticated;
grant execute on function public.pdfc_refund(uuid) to service_role;
