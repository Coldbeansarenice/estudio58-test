// POST /api/mux-upload  { videoId, lang }  (admin only)  →  { url } where the browser uploads the file directly to Mux.
// The file never passes through our server. Mux tells /api/mux-webhook when the video is ready.
import { admin, isAdmin, json, originOf, userFrom } from './_lib/server.js';
import { mux, muxConfigured } from './_lib/mux.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request): Promise<Response> {
  if (!muxConfigured()) return json(503, { error: 'not_configured' });
  const user = await userFrom(request);
  if (!user) return json(401, { error: 'notSignedIn' });
  if (!(await isAdmin(user.id))) return json(403, { error: 'admin_only' });

  const b = (await request.json().catch(() => ({}))) as { videoId?: string; lang?: string };
  const videoId = b.videoId ?? '';
  const lang = b.lang === 'es' ? 'es' : b.lang === 'en' ? 'en' : null;
  if (!UUID.test(videoId) || !lang) return json(400, { error: 'bad_request' });

  const db = admin();
  // The editor may upload before the video is saved for the first time: keep a draft row so the
  // webhook has somewhere to attach the finished video. Saving the editor fills in the rest.
  const { data: existing } = await db.from('videos').select('id').eq('id', videoId).maybeSingle();
  if (!existing) {
    const { error } = await db.from('videos').insert({ id: videoId, status: 'draft' });
    if (error) { console.error('[mux-upload] draft row', error.code); return json(500, { error: 'failed' }); }
  }

  try {
    const upload = await mux<{ id: string; url: string }>('POST', '/video/v1/uploads', {
      cors_origin: originOf(request),
      new_asset_settings: {
        playback_policy: ['signed'], // plays only with a token from /api/playback
        video_quality: 'basic', // Mux's lowest-cost encoding; fine for 1080p technique videos
        passthrough: JSON.stringify({ video_id: videoId, lang }),
      },
    });
    // Remember which upload is the newest for this language. The video already playing (if any) keeps
    // playing until the webhook swaps in the new one; a late result from an older upload is ignored.
    const { error } = await db.from('video_assets').upsert(
      { video_id: videoId, lang, provider: 'mux', pending_upload_id: upload.id },
      { onConflict: 'video_id,lang' },
    );
    if (error) console.error('[mux-upload] asset row', error.code);
    return json(200, { url: upload.url });
  } catch (e) {
    console.error('[mux-upload]', (e as Error).message);
    return json(500, { error: 'failed' });
  }
}
