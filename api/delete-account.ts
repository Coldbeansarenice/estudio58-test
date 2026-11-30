// POST /api/delete-account (Vercel function)
// Deletes the signed-in member's login. Every table with their data references auth.users
// with "on delete cascade", so profile, progress, bookmarks, requests and notices go too.
// First cancels their Stripe subscription (if any), so nobody keeps paying for a deleted account.
// Needs SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) and, once payments are on, STRIPE_SECRET_KEY.
import { admin, json, stripe, stripeConfigured, subscriptionOf, userFrom } from './_lib/server.js';

export async function POST(request: Request): Promise<Response> {
  let user;
  try {
    user = await userFrom(request); // only from their own access token, never from the request body
  } catch {
    return json(500, { error: 'not_configured' });
  }
  if (!user) return json(401, { error: 'not_signed_in' });

  const sub = await subscriptionOf(user.id);
  if (sub?.stripe_subscription_id) {
    if (!stripeConfigured()) return json(500, { error: 'not_configured' });
    try {
      await stripe().subscriptions.cancel(sub.stripe_subscription_id);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== 'resource_missing') { console.error('[delete-account] cancel', code ?? 'error'); return json(500, { error: 'cancel_failed' }); }
    }
  }

  const del = await admin().auth.admin.deleteUser(user.id);
  if (del.error) return json(500, { error: 'delete_failed' });
  return json(200, { ok: true });
}
