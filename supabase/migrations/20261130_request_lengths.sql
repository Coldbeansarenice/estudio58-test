-- Review fix (30 Nov 2026): the form limits subject to 120 and body to 3000 characters, but the
-- database accepted any length from anyone calling it directly. Generous server-side caps.
alter table public.requests
  add constraint requests_subject_len check (char_length(subject) <= 200),
  add constraint requests_body_len check (char_length(body) <= 5000),
  add constraint requests_link_len check (link is null or char_length(link) <= 1000),
  add constraint requests_time_len check (preferred_time is null or char_length(preferred_time) <= 200);
alter table public.request_replies
  add constraint replies_body_len check (char_length(body) <= 20000),
  add constraint replies_link_len check (link is null or char_length(link) <= 1000);
-- Same for member profiles (a member could otherwise save a huge name directly).
alter table public.profiles
  add constraint profiles_first_name_len check (first_name is null or char_length(first_name) <= 100),
  add constraint profiles_interests_len check (interests is null or coalesce(array_length(interests, 1), 0) <= 30);
