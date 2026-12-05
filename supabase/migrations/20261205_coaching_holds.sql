-- Coaching places: no 11th member when two people check out at the same moment (5 Dec 2026).
-- Starting a Coaching checkout (or upgrade) claims a place for a short time, under a lock, so two claims
-- can never both take the last place. The hold ends when it expires or when the webhook sees the plan.
create table if not exists public.coaching_holds (
  user_id uuid primary key references auth.users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.coaching_holds enable row level security; -- server only: no policies
revoke all on public.coaching_holds from anon, authenticated;

create or replace function public.claim_coaching_place(p_user uuid, p_minutes int)
returns boolean language plpgsql security definer set search_path to '' as $$
declare
  places int;
  used int;
  held int;
begin
  -- One claim at a time, site-wide (released at the end of the transaction).
  perform pg_advisory_xact_lock(hashtext('e58_coaching_places'));
  delete from public.coaching_holds where expires_at <= now();

  select coalesce((s.data ->> 'coachingPlaces')::int, 10) into places from public.site_settings s where s.id = 1;

  select count(*) into used from public.subscriptions sub
   where sub.tier = 'coaching' and sub.status in ('active', 'past_due') and sub.user_id <> p_user
     and not exists (select 1 from public.user_roles r where r.user_id = sub.user_id and r.role = 'admin');

  select count(*) into held from public.coaching_holds h where h.user_id <> p_user;

  if used + held >= places then return false; end if;

  insert into public.coaching_holds (user_id, expires_at) values (p_user, now() + make_interval(mins => p_minutes))
  on conflict (user_id) do update set expires_at = excluded.expires_at;
  return true;
end;
$$;
revoke all on function public.claim_coaching_place(uuid, int) from public, anon, authenticated;
grant execute on function public.claim_coaching_place(uuid, int) to service_role;
