// POST /api/sync-prices  (admin only)  →  makes Stripe's prices match the prices in /admin → Site settings.
// Called after the admin saves Site settings (HANDOFF.md section 10: "tier prices ... synced with Stripe").
// Creates any plan that doesn't exist yet and replaces a price that changed (existing members keep theirs).
import { isAdmin, json, priceFor, stripeConfigured, userFrom } from './_lib/server.js';

export async function POST(request: Request): Promise<Response> {
  if (!stripeConfigured()) return json(503, { error: 'not_configured' });
  const user = await userFrom(request);
  if (!user) return json(401, { error: 'notSignedIn' });
  if (!(await isAdmin(user.id))) return json(403, { error: 'admin_only' });
  try {
    // One at a time, so two plans never race to create the same Stripe product.
    for (const kind of ['academy', 'review', 'coaching', 'question'] as const) await priceFor(kind);
    return json(200, { ok: true });
  } catch (e) {
    console.error('[sync-prices]', (e as { type?: string }).type ?? 'error');
    return json(500, { error: 'sync_failed' });
  }
}
