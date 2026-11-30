// Mux helpers for the Vercel functions (Phase 6). Server-only settings (Vercel → Environment Variables):
//   MUX_TOKEN_ID, MUX_TOKEN_SECRET          an API access token (Video: Read + Write)
//   MUX_SIGNING_KEY_ID, MUX_SIGNING_KEY_PRIVATE   a signing key (the private key exactly as Mux gives it, base64)
//   MUX_WEBHOOK_SECRET                      the signing secret of the webhook pointing at /api/mux-webhook
// Videos are created with a SIGNED playback policy: they only play with a short-lived token made here.
import { createHmac, createSign, timingSafeEqual } from 'node:crypto';

declare const process: { env: Record<string, string | undefined> };
const env = (k: string) => process.env[k]?.replace(/\s+/g, '') || undefined;

export const muxConfigured = () => !!(env('MUX_TOKEN_ID') && env('MUX_TOKEN_SECRET'));
export const playbackConfigured = () => !!(env('MUX_SIGNING_KEY_ID') && env('MUX_SIGNING_KEY_PRIVATE'));

/** Calls the Mux Video API. Throws with the HTTP status only (never echoes response text). */
export async function mux<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${env('MUX_TOKEN_ID')}:${env('MUX_TOKEN_SECRET')}`).toString('base64');
  const res = await fetch(`https://api.mux.com${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`mux ${method} ${path.split('?')[0]}: ${res.status}`);
  return (res.status === 204 ? {} : ((await res.json()) as { data: T }).data) as T;
}

const b64url = (s: string | Buffer) => Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

/**
 * Short-lived signed token for one playback id.
 * aud: 'v' video, 't' thumbnail, 's' storyboard (the scrubbing previews).
 */
export function signToken(playbackId: string, aud: 'v' | 't' | 's', ttlSeconds: number): string {
  const kid = env('MUX_SIGNING_KEY_ID')!;
  // Mux gives the private key base64-encoded (one line). A pasted PEM ("-----BEGIN ...") also works.
  const raw = (process.env.MUX_SIGNING_KEY_PRIVATE ?? '').trim();
  const pem = raw.includes('BEGIN') ? raw : Buffer.from(raw.replace(/\s+/g, ''), 'base64').toString('utf8');
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid }));
  const payload = b64url(JSON.stringify({ sub: playbackId, aud, exp: Math.floor(Date.now() / 1000) + ttlSeconds, kid }));
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  return `${header}.${payload}.${b64url(signer.sign(pem))}`;
}

/** Checks the "mux-signature: t=...,v1=..." header (HMAC-SHA256 of `${t}.${body}`), within 5 minutes. */
export function verifyMuxSignature(header: string | null, rawBody: string): boolean {
  const secret = env('MUX_WEBHOOK_SECRET');
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=') as [string, string]));
  const t = Number(parts.t);
  if (!t || !parts.v1 || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
