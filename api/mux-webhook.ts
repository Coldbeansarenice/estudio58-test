// POST /api/mux-webhook (called by Mux). Mux → Settings → Webhooks: URL https://<site>/api/mux-webhook;
// put its signing secret in MUX_WEBHOOK_SECRET.
// video.asset.ready   → save the asset and its signed playback id; delete the old asset if it was replaced.
// video.asset.errored → clear the "processing" state so the admin can try again.
import { admin, json } from './_lib/server.js';
import { mux, verifyMuxSignature } from './_lib/mux.js';

interface Asset { id: string; passthrough?: string; playback_ids?: { id: string; policy: string }[] }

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
    if (event.type === 'video.asset.ready') {
      const playback = asset.playback_ids?.find((p) => p.policy === 'signed')?.id ?? null;
      const { data: before } = await db.from('video_assets').select('asset_id')
        .eq('video_id', target.video_id).eq('lang', target.lang).maybeSingle();
      const { error } = await db.from('video_assets').upsert(
        { video_id: target.video_id, lang: target.lang, provider: 'mux', asset_id: asset.id, playback_id: playback },
        { onConflict: 'video_id,lang' },
      );
      if (error) throw new Error(`video_assets: ${error.code}`);
      // A re-upload replaces the previous file: remove the old one from Mux (it would keep costing storage).
      const old = before?.asset_id as string | null | undefined;
      if (old && old !== asset.id) await mux('DELETE', `/video/v1/assets/${old}`).catch(() => undefined);
    } else if (event.type === 'video.asset.errored') {
      console.error('[mux-webhook] asset failed to process', asset.id);
      await db.from('video_assets').delete()
        .eq('video_id', target.video_id).eq('lang', target.lang).is('playback_id', null);
    }
  } catch (e) {
    console.error('[mux-webhook]', (e as Error).message);
    return json(500, { error: 'handler_failed' }); // Mux retries
  }
  return json(200, { received: true });
}
