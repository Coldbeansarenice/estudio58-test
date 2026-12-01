// VIDEO ADAPTER (Mux; Bunny Stream could be swapped in here)
// Mux (Phase 6) when VITE_VIDEO_PROVIDER=mux and Supabase is on; otherwise the demo, where the player
// shows a labelled stand-in and nothing is uploaded.
//   - getPlayback asks api/playback.ts for short-lived SIGNED tokens; the server checks the member's
//     webhook-confirmed subscription first. Raw video URLs are never stored in, or returned from, the database.
//   - upload sends the file straight from the admin's browser to Mux (api/mux-upload.ts gives the address);
//     api/mux-webhook.ts attaches the finished video.
import type { Lang } from '../types';
import { supabase } from './supabase/client';

export type Playback =
  | { kind: 'demo' }
  | { kind: 'mux'; playbackId: string; tokens: { playback: string; thumbnail: string; storyboard: string }; expiresAt: string }
  /** Not uploaded yet, or still being processed. */
  | { kind: 'missing'; processing: boolean }
  | { kind: 'error' };

export interface VideoAdapter {
  readonly mode: 'demo' | 'mux' | 'bunny';
  getPlayback(videoId: string, lang: Lang): Promise<Playback>;
  /** Admin upload of one language's file. `onProgress` gets 0–100. Returns the service's asset state, never a URL. */
  upload(file: File, target: { videoId: string; lang: Lang }, onProgress?: (pct: number) => void): Promise<{ assetId: string | null; demo: boolean }>;
  /** Admin: delete the video's files at the video service (before deleting the video). */
  remove(videoId: string): Promise<void>;
  /** Admin: current file state per language ('ready', 'processing', or missing), read from the database. */
  status(videoId: string): Promise<Partial<Record<Lang, 'ready' | 'processing'>>>;
}

const demoVideo: VideoAdapter = {
  mode: 'demo',
  async getPlayback() { return { kind: 'demo' }; },
  async upload() { return { assetId: null, demo: true }; },
  async remove() { /* nothing stored */ },
  async status() { return {}; },
};

async function token(): Promise<string> {
  const { data } = await supabase!.auth.getSession();
  return data.session?.access_token ?? '';
}

async function post(path: string, body: unknown) {
  return fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: `Bearer ${await token()}` },
    body: JSON.stringify(body),
  });
}

/** PUT the file to Mux's upload address, reporting progress. */
function putFile(url: string, file: File, onProgress?: (pct: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`upload ${xhr.status}`)));
    xhr.onerror = () => reject(new Error('upload network error'));
    xhr.send(file);
  });
}

const muxVideo: VideoAdapter = {
  mode: 'mux',
  async getPlayback(videoId, lang) {
    try {
      const res = await post('/api/playback', { videoId, lang });
      const out = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (res.ok) return { kind: 'mux', ...(out as Omit<Extract<Playback, { kind: 'mux' }>, 'kind'>) };
      if (res.status === 404) return { kind: 'missing', processing: out.error === 'processing' };
      return { kind: 'error' };
    } catch {
      return { kind: 'error' };
    }
  },
  async upload(file, target, onProgress) {
    const res = await post('/api/mux-upload', target);
    const out = (await res.json().catch(() => ({}))) as { url?: string };
    if (!res.ok || !out.url) throw new Error(`mux-upload ${res.status}`);
    await putFile(out.url, file, onProgress);
    return { assetId: 'processing', demo: false };
  },
  async remove(videoId) {
    await post('/api/mux-delete', { videoId }).catch(() => undefined);
  },
  async status(videoId) {
    // Row-level security: only the admin can read video_assets.
    const { data } = await supabase!.from('video_assets').select('lang, playback_id, pending_upload_id').eq('video_id', videoId);
    const out: Partial<Record<Lang, 'ready' | 'processing'>> = {};
    for (const r of (data ?? []) as { lang: Lang; playback_id: string | null; pending_upload_id: string | null }[]) {
      out[r.lang] = r.pending_upload_id || !r.playback_id ? 'processing' : 'ready';
    }
    return out;
  },
};

export const video: VideoAdapter =
  supabase && import.meta.env.VITE_VIDEO_PROVIDER === 'mux' ? muxVideo : demoVideo;
