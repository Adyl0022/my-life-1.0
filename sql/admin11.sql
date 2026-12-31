-- Admin list: also returns which edition of the app each person opened last (apk or play), noted by the app itself.
-- Only replaces the function that reads the user list. No table and no user data is changed. Run it in staging first, then in production.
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
                else 'play' end as kind,
           case when u.raw_user_meta_data->>'app' in ('apk', 'play') then u.raw_user_meta_data->>'app' end as app
    from auth.users u left join public.licenses l on l.user_id = u.id
    order by u.created_at desc limit 500) x), '[]'::jsonb);
end $$;

grant execute on function public.admin_users() to authenticated;
