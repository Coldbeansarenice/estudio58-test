// POST /api/sync-prices  (admin only)  →  makes Stripe's prices match the prices in /admin → Site settings.
// Called after the admin saves Site settings (HANDOFF.md section 10: "tier prices ... synced with Stripe").
// Creates any plan that doesn't exist yet and replaces a price that changed (existing members keep theirs).
import { isAdmin, json, priceFor, stripe, stripeConfigured, userFrom } from './_lib/server.js';

/**
 * The customer portal offers specific prices. Keep it on the current ones, so a price change in /admin
 * also reaches "Manage subscription". Owner's decision (29 Nov 2026): members switch between Academy and
 * Review there; Coaching only from the Membership page, which enforces the 10-place limit.
 * Does nothing if the portal's plan switching is off.
 */
async function pointPortalAtCurrentPrices(academyPrice: string, reviewPrice: string) {
  const s = stripe();
  const cfg = (await s.billingPortal.configurations.list({ is_default: true, active: true, limit: 1 })).data[0];
  if (!cfg?.features.subscription_update.enabled) return;
  const [a, r] = await Promise.all([s.prices.retrieve(academyPrice), s.prices.retrieve(reviewPrice)]);
  const productOf = (p: typeof a) => (typeof p.product === 'string' ? p.product : p.product.id);
  await s.billingPortal.configurations.update(cfg.id, {
    features: { subscription_update: { products: [
      { product: productOf(a), prices: [a.id] },
      { product: productOf(r), prices: [r.id] },
    ] } },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!stripeConfigured()) return json(503, { error: 'not_configured' });
  const user = await userFrom(request);
  if (!user) return json(401, { error: 'notSignedIn' });
  if (!(await isAdmin(user.id))) return json(403, { error: 'admin_only' });
  try {
    // One at a time, so two plans never race to create the same Stripe product.
    const ids: Record<string, string> = {};
    for (const kind of ['academy', 'review', 'coaching', 'question'] as const) ids[kind] = await priceFor(kind);
    await pointPortalAtCurrentPrices(ids.academy, ids.review);
    return json(200, { ok: true });
  } catch (e) {
    console.error('[sync-prices]', (e as { type?: string }).type ?? 'error');
    return json(500, { error: 'sync_failed' });
  }
}
