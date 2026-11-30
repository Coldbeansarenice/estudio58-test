// POST /api/portal  { lang }  →  { url } of Stripe's customer portal (change plan, cancel, update card, invoices).
// Needs the portal switched on once in Stripe: Settings → Billing → Customer portal (see HANDOFF.md).
import { asLang, json, originOf, stripe, stripeConfigured, subscriptionOf, userFrom } from './_lib/server.js';

export async function POST(request: Request): Promise<Response> {
  if (!stripeConfigured()) return json(503, { error: 'not_configured' });
  const user = await userFrom(request);
  if (!user) return json(401, { error: 'notSignedIn' });
  const lang = asLang(((await request.json().catch(() => ({}))) as { lang?: string }).lang);

  const sub = await subscriptionOf(user.id);
  if (!sub?.stripe_customer_id) return json(404, { error: 'no_customer' });
  try {
    const session = await stripe().billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      return_url: `${originOf(request)}/${lang}/account`,
      locale: lang,
    });
    return json(200, { url: session.url });
  } catch (e) {
    console.error('[portal]', (e as { type?: string })?.type ?? 'error');
    return json(500, { error: 'portal_failed' });
  }
}
