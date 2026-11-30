// POST /api/mux-delete  { videoId }  (admin only)  →  deletes the video's files at Mux (both languages).
// Called just before /admin deletes a video, so removed videos stop costing storage.
import { admin, isAdmin, json, userFrom } from './_lib/server.js';
import { mux, muxConfigured } from './_lib/mux.js';

export async function POST(request: Request): Promise<Response> {
  if (!muxConfigured()) return json(200, { skipped: true });
  const user = await userFrom(request);
  if (!user) return json(401, { error: 'notSignedIn' });
  if (!(await isAdmin(user.id))) return json(403, { error: 'admin_only' });

  const { videoId } = (await request.json().catch(() => ({}))) as { videoId?: string };
  if (!videoId) return json(400, { error: 'bad_request' });
  const { data } = await admin().from('video_assets').select('asset_id').eq('video_id', videoId);
  for (const row of data ?? []) {
    if (row.asset_id) await mux('DELETE', `/video/v1/assets/${row.asset_id as string}`).catch(() => undefined);
  }
  return json(200, { ok: true });
}
