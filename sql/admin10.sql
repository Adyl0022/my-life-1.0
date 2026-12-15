-- My Life 1.0 — which devices are signed in to the ADMIN account, where from, and a warning for a new sign-in.
-- Run this whole file once in Supabase > SQL Editor, after admin9.sql. Safe to run again.
-- Only the admin account is recorded or shown. Other accounts are never touched: every function checks is_admin() first.
-- What is kept: a device name (model and system), the IP address, the country the request came from, and the first and last time seen.
-- Records older than 180 days are removed. No third party is used for the country: it comes from the request headers.

create table if not exists public.device_log (
  session_id uuid primary key,
  user_id uuid not null,
  name text,
  ip text,
  country text,
  known boolean not null default false,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table public.device_log enable row level security;
revoke all on public.device_log from anon, authenticated;
create index if not exists device_log_user_idx on public.device_log (user_id, first_seen);

-- The app calls this when it opens, to note this device. Only the admin account is noted.
create or replace function public.touch_device(p_name text) returns boolean
language plpgsql security definer set search_path = public as $$
declare h json; sid uuid; v_ip text; cc text;
begin
  if auth.uid() is null or not public.is_admin() then return false; end if;
  begin h := current_setting('request.headers', true)::json; exception when others then h := '{}'::json; end;
  begin sid := (auth.jwt() ->> 'session_id')::uuid; exception when others then sid := null; end;
  if sid is null then return false; end if;
  v_ip := nullif(trim(split_part(coalesce(h ->> 'cf-connecting-ip', h ->> 'x-forwarded-for', ''), ',', 1)), '');
  cc := nullif(upper(coalesce(h ->> 'cf-ipcountry', '')), '');
  if cc is not null and (length(cc) <> 2 or cc in ('XX', 'T1')) then cc := null; end if;
  insert into public.device_log (session_id, user_id, name, ip, country)
  values (sid, auth.uid(), left(coalesce(p_name, ''), 80), v_ip, cc)
  on conflict (session_id) do update
    set last_seen = now(),
        name = case when excluded.name <> '' then excluded.name else public.device_log.name end,
        ip = coalesce(excluded.ip, public.device_log.ip),
        country = coalesce(excluded.country, public.device_log.country);
  delete from public.device_log where first_seen < now() - interval '180 days';
  return true;
end $$;

-- The admin's signed-in devices, newest activity first. "fresh" = first seen in the last 14 days from a device name and country not seen before.
create or replace function public.my_devices_list() returns jsonb
language plpgsql security definer set search_path = public as $$
declare cur uuid;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'not_admin'; end if;
  begin cur := (auth.jwt() ->> 'session_id')::uuid; exception when others then cur := null; end;
  return coalesce((select jsonb_agg(x order by x.last desc) from (
    select s.id,
           coalesce(s.refreshed_at, s.updated_at, s.created_at) as last,
           s.created_at as created,
           coalesce(nullif(d.name, ''), nullif(left(s.user_agent, 60), ''), 'Unknown device') as name,
           coalesce(d.ip, host(s.ip)) as ip,
           d.country,
           (s.id = cur) as current,
           (d.session_id is not null and s.id is distinct from cur and not d.known
             and d.first_seen > now() - interval '14 days'
             and exists (select 1 from public.device_log o where o.user_id = d.user_id and o.first_seen < d.first_seen)
             and not exists (select 1 from public.device_log o where o.user_id = d.user_id and o.session_id <> d.session_id
                             and o.name is not distinct from d.name and o.country is not distinct from d.country and o.first_seen < d.first_seen)) as fresh
    from auth.sessions s
    left join public.device_log d on d.session_id = s.id
    where s.user_id = auth.uid() and (s.not_after is null or s.not_after > now())) x), '[]'::jsonb);
end $$;

-- Sign one other device out. The device you are using cannot be signed out here (use Log out).
create or replace function public.my_signout_device(p_session uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare cur uuid;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'not_admin'; end if;
  begin cur := (auth.jwt() ->> 'session_id')::uuid; exception when others then cur := null; end;
  if p_session is not distinct from cur then return false; end if;
  delete from auth.sessions where id = p_session and user_id = auth.uid();
  return true;
end $$;

-- "That is me": stop warning about this device.
create or replace function public.my_device_known(p_session uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'not_admin'; end if;
  update public.device_log set known = true where session_id = p_session and user_id = auth.uid();
  return true;
end $$;

grant execute on function public.touch_device(text), public.my_devices_list(), public.my_signout_device(uuid), public.my_device_known(uuid) to authenticated;
