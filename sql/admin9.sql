-- My Life 1.0 — admin page can tell Lifetime users apart from Google Play yearly users.
-- Run this whole file once in Supabase > SQL Editor (after the other admin files). Safe to run again.

alter table public.licenses add column if not exists source text;   -- 'code' = activation code, 'admin' = switched on by you, null/'play' = Google Play subscription

-- Activation codes now mark the licence as coming from a code.
create or replace function public.redeem_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.activation_codes;
  cur timestamptz;
  newexp timestamptz;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  delete from public.code_attempts where at < now() - interval '30 days';
  if (select count(*) from public.code_attempts where user_id = uid and at > now() - interval '15 minutes') >= 8 then
    raise exception 'too_many_attempts';
  end if;
  select * into c from public.activation_codes
    where code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')) and redeemed_by is null
    for update;
  if not found then
    insert into public.code_attempts(user_id) values (uid);
    return jsonb_build_object('error', 'invalid_code');
  end if;
  update public.activation_codes set redeemed_by = uid, redeemed_at = now() where code = c.code;
  select expires_at into cur from public.licenses where user_id = uid;
  if c.days is null then newexp := null;
  else newexp := greatest(coalesce(cur, now()), now()) + (c.days || ' days')::interval;
    if exists (select 1 from public.licenses where user_id = uid and expires_at is null) then newexp := null; end if;
  end if;
  insert into public.licenses(user_id, activated_at, expires_at, source) values (uid, now(), newexp, 'code')
    on conflict (user_id) do update set expires_at = excluded.expires_at, source = 'code';
  return jsonb_build_object('active', true, 'expires_at', newexp);
end $$;

-- Switching someone on from the admin page marks the licence as given by you.
create or replace function public.admin_set_license(p_user uuid, p_on boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_guard();
  if p_on then
    insert into public.licenses(user_id, expires_at, source) values (p_user, null, 'admin')
      on conflict (user_id) do update set expires_at = null, source = 'admin';
  else
    if p_user = auth.uid() then raise exception 'cannot_revoke_self'; end if;
    delete from public.licenses where user_id = p_user;
  end if;
  return true;
end $$;

-- The user list now says how each person got access and when it ends.
create or replace function public.admin_users() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_guard();
  return coalesce((select jsonb_agg(x) from (
    select u.id, u.email, u.raw_user_meta_data->>'name' as name, u.created_at, u.last_sign_in_at,
           (u.email_confirmed_at is not null) as confirmed,
           (l.user_id is not null and (l.expires_at is null or l.expires_at > now())) as active,
           l.expires_at,
           case when l.user_id is null or (l.expires_at is not null and l.expires_at <= now()) then 'none'
                when l.expires_at is null then 'lifetime'
                when l.source = 'code' then 'timed'
                else 'play' end as kind
    from auth.users u left join public.licenses l on l.user_id = u.id
    order by u.created_at desc limit 500) x), '[]'::jsonb);
end $$;

grant execute on function public.redeem_code(text), public.admin_set_license(uuid, boolean), public.admin_users() to authenticated;
