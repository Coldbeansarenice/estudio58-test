-- Coaching calls: once a month instead of once a week (owner decision, 5 Dec 2026).
-- Limits key renamed callsPerWeek -> callsPerMonth; create_request counts calls per calendar month (Dublin time).
create or replace function public.create_request(p_type public.request_type, p_lang public.lang, p_privacy public.request_privacy, p_subject text, p_body text, p_link text default null, p_video_id uuid default null, p_preferred_time text default null)
returns uuid language plpgsql security definer set search_path to '' as $function$
declare
  uid uuid := auth.uid();
  t public.tier;
  lim int;
  used int;
  since timestamptz;
  settings jsonb;
  new_id uuid;
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  t := public.active_tier(uid);
  if t is null then raise exception 'not_allowed' using errcode = '42501'; end if;

  if p_type <> 'private' then
    select s.data into settings from public.site_settings s where s.id = 1;
    lim := coalesce((settings -> 'limits' -> t::text ->> (case p_type
      when 'question' then 'questionsPerMonth' when 'review' then 'reviewsPerMonth' else 'callsPerMonth' end))::int, 0);
    since := date_trunc('month', now() at time zone 'Europe/Dublin') at time zone 'Europe/Dublin';

    select count(*) into used from public.requests r
      where r.user_id = uid and r.type = p_type and not r.paid_one_off
        and r.created_at >= since and (p_type <> 'call' or r.status <> 'declined');

    if lim <= 0 or used >= lim then raise exception 'limit_reached' using errcode = 'P0001'; end if;
  end if;

  insert into public.requests (user_id, type, lang, privacy, subject, body, link, video_id, preferred_time)
  values (uid, p_type, p_lang, p_privacy, p_subject, p_body, p_link, p_video_id, p_preferred_time)
  returning id into new_id;
  return new_id;
end;
$function$;

update public.site_settings set data = jsonb_set(data, '{limits}', (
  select jsonb_object_agg(k, (v - 'callsPerWeek') || jsonb_build_object('callsPerMonth', coalesce((v ->> 'callsPerWeek')::int, (v ->> 'callsPerMonth')::int, 0)))
  from jsonb_each(data -> 'limits') as e(k, v)
)) where id = 1;
