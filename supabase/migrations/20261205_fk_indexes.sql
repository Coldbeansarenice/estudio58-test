-- Indexes for foreign keys (Supabase performance advisor): keeps deletes and joins fast as the library grows.
create index if not exists bookmarks_video_id_idx on public.bookmarks (video_id);
create index if not exists course_lessons_video_id_idx on public.course_lessons (video_id);
create index if not exists notifications_request_id_idx on public.notifications (request_id);
create index if not exists pending_questions_user_id_idx on public.pending_questions (user_id);
create index if not exists pending_questions_video_id_idx on public.pending_questions (video_id);
create index if not exists request_replies_lesson_video_id_idx on public.request_replies (lesson_video_id);
create index if not exists requests_video_id_idx on public.requests (video_id);
create index if not exists videos_category_id_idx on public.videos (category_id);
create index if not exists watch_progress_video_id_idx on public.watch_progress (video_id);
