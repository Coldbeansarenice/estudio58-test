// POST /api/playback  { videoId, lang }  →  { playbackId, tokens, expiresAt }  or 404 when not uploaded yet.
// HANDOFF.md section 14: premium video plays only through short-lived signed links created on the server,
// after checking the member's webhook-confirmed subscription. Raw video URLs never leave the server.
import { admin, hasPaidAccess, isAdmin, json, subscriptionOf, userFrom } from './_lib/server.js';
import { playbackConfigured, signToken } from './_lib/mux.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TTL = 4 * 60 * 60; // long enough to finish a lesson; a new page view gets a new token

export async function POST(request: Request): Promise<Response> {
  if (!playbackConfigured()) return json(503, { error: 'not_configured' });
  const user = await userFrom(request);
  if (!user) return json(401, { error: 'notSignedIn' });

  const b = (await request.json().catch(() => ({}))) as { videoId?: string; lang?: string };
  const lang = b.lang === 'es' ? 'es' : 'en';
  if (!UUID.test(b.videoId ?? '')) return json(400, { error: 'bad_request' });

  const staff = await isAdmin(user.id);
  if (!staff && !hasPaidAccess(await subscriptionOf(user.id))) return json(403, { error: 'no_access' });

  const db = admin();
  const { data: video } = await db.from('videos').select('status').eq('id', b.videoId).maybeSingle();
  if (!video || (video.status !== 'published' && !staff)) return json(404, { error: 'not_found' });

  const { data: asset } = await db.from('video_assets').select('playback_id')
    .eq('video_id', b.videoId).eq('lang', lang).maybeSingle();
  const playbackId = asset?.playback_id as string | null | undefined;
  if (!playbackId) return json(404, { error: asset ? 'processing' : 'not_uploaded' });

  try {
    return json(200, {
      playbackId,
      tokens: { playback: signToken(playbackId, 'v', TTL), thumbnail: signToken(playbackId, 't', TTL), storyboard: signToken(playbackId, 's', TTL) },
      expiresAt: new Date(Date.now() + TTL * 1000).toISOString(),
    });
  } catch (e) {
    console.error('[playback] could not sign', (e as Error).name);
    return json(500, { error: 'sign_failed' });
  }
}
