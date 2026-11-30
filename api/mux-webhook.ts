// POST /api/mux-webhook (called by Mux). Mux → Settings → Webhooks: URL https://<site>/api/mux-webhook;
// put its signing secret in MUX_WEBHOOK_SECRET.
// video.asset.ready   → if it's the newest upload for that video and language: save it and delete the
//                       file it replaces. A late result from an older upload is deleted at Mux and ignored.
// video.asset.errored → clear the "processing" state so the admin can try again.
import { admin, json } from './_lib/server.js';
import { mux, verifyMuxSignature } from './_lib/mux.js';

interface Asset { id: string; upload_id?: string; passthrough?: string; playback_ids?: { id: string; policy: string }[] }

const dropAsset = (id: string) => mux('DELETE', `/video/v1/assets/${id}`).catch(() => undefined);

export async function POST(request: Request): Promise<Response> {
  const raw = await request.text();
  if (!verifyMuxSignature(request.headers.get('mux-signature'), raw)) return json(400, { error: 'bad_signature' });

  let event: { type?: string; data?: Asset };
  try { event = JSON.parse(raw); } catch { return json(400, { error: 'bad_body' }); }
  const asset = event.data;
  if (!asset?.id || !event.type?.startsWith('video.asset.')) return json(200, { ignored: true });

  let target: { video_id?: string; lang?: string } = {};
  try { target = JSON.parse(asset.passthrough ?? '{}'); } catch { /* not one of ours */ }
  if (!target.video_id || (target.lang !== 'en' && target.lang !== 'es')) return json(200, { ignored: true });

  const db = admin();
  try {
    const { data: row } = await db.from('video_assets').select('asset_id, playback_id, pending_upload_id')
      .eq('video_id', target.video_id).eq('lang', target.lang).maybeSingle();

    // The video (or this language) was deleted while Mux was processing: don't keep paying for the file.
    if (!row) {
      if (event.type === 'video.asset.ready') await dropAsset(asset.id);
      return json(200, { ignored: 'no_video' });
    }
    if (row.asset_id === asset.id) return json(200, { duplicate: true }); // Mux can send an event twice
    // An older upload finishing after a newer one was started: not the file the admin wants.
    const stale = !!row.pending_upload_id && !!asset.upload_id && asset.upload_id !== row.pending_upload_id;

    if (event.type === 'video.asset.ready') {
      if (stale) { await dropAsset(asset.id); return json(200, { ignored: 'stale_upload' }); }
      const playback = asset.playback_ids?.find((p) => p.policy === 'signed')?.id ?? null;
      const { error } = await db.from('video_assets')
        .update({ provider: 'mux', asset_id: asset.id, playback_id: playback, pending_upload_id: null })
        .eq('video_id', target.video_id).eq('lang', target.lang);
      if (error) throw new Error(`video_assets: ${error.code}`);
      // The replaced file would keep costing storage at Mux.
      const old = row.asset_id as string | null;
      if (old) await dropAsset(old);
    } else if (event.type === 'video.asset.errored' && !stale) {
      console.error('[mux-webhook] asset failed to process', asset.id);
      if (row.playback_id) {
        // Keep the video that already plays; just stop showing "processing".
        await db.from('video_assets').update({ pending_upload_id: null }).eq('video_id', target.video_id).eq('lang', target.lang);
      } else {
        await db.from('video_assets').delete().eq('video_id', target.video_id).eq('lang', target.lang);
      }
    }
  } catch (e) {
    console.error('[mux-webhook]', (e as Error).message);
    return json(500, { error: 'handler_failed' }); // Mux retries
  }
  return json(200, { received: true });
}
