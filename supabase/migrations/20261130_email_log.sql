-- Phase 7: record of emails sent by the server (api/_lib/email.ts), so the same email is never sent twice.
-- Only the server (service role) reads or writes it: RLS is on with no policies.
create table if not exists public.email_log (
  id bigint generated always as identity primary key,
  kind text not null,
  ref text not null,
  recipient text not null,
  created_at timestamptz not null default now(),
  unique (kind, ref, recipient)
);
alter table public.email_log enable row level security;
revoke all on public.email_log from anon, authenticated;
