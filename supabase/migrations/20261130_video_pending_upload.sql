-- Phase 6 fix: track the upload in progress separately from the video that is playing now.
-- A replacement upload no longer blanks the current video, and a late "ready" from an older
-- upload can't overwrite a newer one (api/mux-upload.ts, api/mux-webhook.ts).
alter table public.video_assets add column if not exists pending_upload_id text;
