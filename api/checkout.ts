// POST /api/checkout  { tier, lang }  →  { url } of a Stripe Checkout page (monthly subscription).
// POST /api/checkout  { tier: 'coaching', upgrade: true }  →  Academy/Review member moves up to Coaching
//   (api/_lib/upgrade.ts; part of this function because the Hobby plan allows 12 server functions).
// Access is NOT given here: only the Stripe webhook (api/stripe-webhook.ts) unlocks a plan.
import {
  TIERS, asLang, claimCoachingPlace, createCheckout, customerFor, hasPaidAccess, isAdmin, json, originOf, priceFor, releaseCoachingPlace,
  stripe, stripeConfigured, subscriptionOf, userFrom, type Tier,
} from './_lib/server.js';
import { upgradeToCoaching } from './_lib/upgrade.js';

export async function POST(request: Request): Promise<Response> {
  if (!stripeConfigured()) return json(503, { error: 'not_configured' });
  const user = await userFrom(request);
  if (!user) return json(401, { error: 'notSignedIn' });

  const body = (await request.json().catch(() => ({}))) as { tier?: string; lang?: string; upgrade?: boolean };
  const tier = body.tier as Tier;
  if (!TIERS.includes(tier)) return json(400, { error: 'bad_tier' });
  const lang = asLang(body.lang);

  if (await isAdmin(user.id)) return json(409, { error: 'alreadySubscribed' }); // admins already see everything
  const sub = await subscriptionOf(user.id);
  if (body.upgrade) return tier === 'coaching' ? upgradeToCoaching(user, sub) : json(400, { error: 'bad_tier' });
  if (hasPaidAccess(sub)) return json(409, { error: 'alreadySubscribed' }); // plan changes go through the portal

  // HANDOFF.md section 5: refuse Coaching when the places are full, however the checkout was reached.
  // The place is held while the checkout page is open (it expires after 30 minutes), under a database lock.
  const coaching = tier === 'coaching';
  try {
    if (coaching && !(await claimCoachingPlace(user.id, 32))) return json(409, { error: 'coachingFull' });
  } catch {
    console.error('[checkout] coaching hold failed');
    return json(500, { error: 'checkout_failed' });
  }

  try {
    const customer = await customerFor(user, sub);
    // Close any checkout this member left open (another tab, an earlier try), so they can't pay for two plans.
    const open = await stripe().checkout.sessions.list({ customer, status: 'open', limit: 10 });
    for (const s of open.data) {
      if (s.mode === 'subscription') await stripe().checkout.sessions.expire(s.id).catch(() => undefined);
    }
    const origin = originOf(request);
    const session = await createCheckout({
      mode: 'subscription',
      customer,
      client_reference_id: user.id,
      line_items: [{ price: await priceFor(tier), quantity: 1 }],
      ...(coaching ? { expires_at: Math.floor(Date.now() / 1000) + 30 * 60 } : {}),
      subscription_data: { metadata: { user_id: user.id } },
      locale: lang,
      success_url: `${origin}/${lang}/membership?checkout=success`,
      cancel_url: `${origin}/${lang}/membership?checkout=cancelled`,
    }, lang, origin);
    return json(200, { url: session.url });
  } catch (e) {
    if (coaching) await releaseCoachingPlace(user.id);
    console.error('[checkout]', (e as { type?: string })?.type ?? 'error');
    return json(500, { error: 'checkout_failed' });
  }
}
