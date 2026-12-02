-- Fix (2 Dec 2026): email_log was created after the site-wide grants (20261127), so the server's
-- service role could not read or write it. Every server email then stopped at the "send once" check
-- and was silently skipped. The server needs to claim a row (insert + read it back) and release it if
-- Resend fails (delete). Visitors (anon, authenticated) still have no access.
grant select, insert, delete on public.email_log to service_role;
grant usage, select on all sequences in schema public to service_role;
