-- Estudio 58, Phase 5: one-off paid Ask JLM questions (Academy members, €18.99).
-- The question is held here while the member pays on Stripe. The Stripe webhook (server, service role)
-- then moves it into public.requests with paid_one_off = true and deletes this row.
-- Row-level security is on with NO policies: the website can't read or write this table; only the server can.

create table public.pending_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lang public.lang not null,
  privacy public.request_privacy not null default 'private',
  subject text not null check (char_length(subject) between 1 and 200),
  body text not null check (char_length(body) between 1 and 5000),
  video_id uuid references public.videos (id) on delete set null,
  stripe_session_id text unique,
  created_at timestamptz not null default now()
);
alter table public.pending_questions enable row level security;
revoke all on public.pending_questions from anon, authenticated;
grant all on public.pending_questions to service_role;
