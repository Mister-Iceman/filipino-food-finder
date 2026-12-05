-- Applied Dec 5, 2026 (Release A). Additive only.
-- Server-only storage for advertising interest registrations, plus a persistent
-- per-hashed-IP rate limit (5/hour, 10/day) shared by FFNM and FENM.
create table if not exists public.ad_interest_registrations (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  site text not null check (site in ('ffnm','fenm')),
  name text not null, email text not null, organization text not null, website text,
  market text not null check (market in ('US','CA')), region text, city text,
  interested_in text not null, package text not null, location_count int not null default 1,
  community_rate boolean not null default false, message text,
  email_notified boolean not null default false, unsubscribed_at timestamptz
);
alter table public.ad_interest_registrations enable row level security;
revoke all on public.ad_interest_registrations from anon, authenticated;

create table if not exists public.ad_interest_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null, created_at timestamptz not null default now()
);
create index if not exists ad_interest_attempts_ip_time on public.ad_interest_attempts (ip_hash, created_at desc);
alter table public.ad_interest_attempts enable row level security;
revoke all on public.ad_interest_attempts from anon, authenticated;

create or replace function public.ad_interest_rate_check(p_ip_hash text)
returns boolean language plpgsql security invoker set search_path = public as $$
declare n_hour int; n_day int;
begin
  delete from public.ad_interest_attempts where created_at < now() - interval '2 days';
  select count(*) filter (where created_at > now() - interval '1 hour'), count(*)
    into n_hour, n_day from public.ad_interest_attempts
   where ip_hash = p_ip_hash and created_at > now() - interval '1 day';
  if n_hour >= 5 or n_day >= 10 then return true; end if;
  insert into public.ad_interest_attempts (ip_hash) values (p_ip_hash);
  return false;
end; $$;
revoke all on function public.ad_interest_rate_check(text) from public, anon, authenticated;
grant execute on function public.ad_interest_rate_check(text) to service_role;

-- Rollback (only with owner approval; drops stored registrations):
-- drop function if exists public.ad_interest_rate_check(text);
-- drop table if exists public.ad_interest_attempts;
-- drop table if exists public.ad_interest_registrations;
