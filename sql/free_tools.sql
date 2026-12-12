-- My Life 1.0 AI Studio: 3 free uses a month for each person, counted on the server so clearing the app's data or changing phone does not reset it.
-- DRAFT. Not run anywhere yet. Run it first on STAGING, test, then on Production only after the owner says so.
-- Paste this whole file in Supabase > SQL Editor > Run.
create table if not exists public.tool_free_usage (
  user_id uuid not null references auth.users(id) on delete cascade,  -- deleting the account removes the counter too
  month date not null,                                               -- first day of the month, Malaysia time
  n int not null default 0,
  primary key (user_id, month)
);
alter table public.tool_free_usage enable row level security;
-- No policies on purpose: the app can only use the two functions below, never read or write the table directly.
revoke all on public.tool_free_usage from anon, authenticated;

-- How many free uses are left this month (3 at most). The number 3 lives only here, so the app cannot change it.
create or replace function public.free_tool_left()
returns int language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur')::date; used int;
begin
  if auth.uid() is null then raise exception 'login'; end if;
  select n into used from public.tool_free_usage where user_id = auth.uid() and month = m;
  return greatest(3 - coalesce(used, 0), 0);
end; $$;

-- Takes one free use. Returns how many are left after it, or -1 when there were none left (nothing is taken then).
create or replace function public.free_tool_take()
returns int language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur')::date; got int;
begin
  if auth.uid() is null then raise exception 'login'; end if;
  insert into public.tool_free_usage as u (user_id, month, n) values (auth.uid(), m, 1)
    on conflict (user_id, month) do update set n = u.n + 1 where u.n < 3
    returning n into got;
  if got is null then return -1; end if;
  return 3 - got;
end; $$;

-- Gives one use back when the work failed after it was taken.
create or replace function public.free_tool_refund()
returns void language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur')::date;
begin
  if auth.uid() is null then raise exception 'login'; end if;
  update public.tool_free_usage set n = greatest(n - 1, 0) where user_id = auth.uid() and month = m;
end; $$;

revoke all on function public.free_tool_left(), public.free_tool_take(), public.free_tool_refund() from public, anon;
grant execute on function public.free_tool_left(), public.free_tool_take(), public.free_tool_refund() to authenticated;
