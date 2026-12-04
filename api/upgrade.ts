// POST /api/upgrade  { tier: 'coaching' }  →  { ok: true } | { error }
// An Academy or Review member moves up to Coaching from the Membership page (HANDOFF.md section 5).
// Owner's decision (29 Nov 2026): Coaching is not offered in Stripe's portal, because the portal can't
// check the 10-place limit; this is the only way to upgrade to it, and it checks the places first.
// The member pays the difference for the rest of the current month now, with the card saved in Stripe.
// "pending_if_incomplete": if that payment fails, Stripe does NOT change the plan, and the member keeps
// what they had. The Stripe webhook then updates the database (and sends the emails) as usual.
import type Stripe from 'stripe';
import {
  coachingUsed, isAdmin, json, priceFor, settings, stripe, stripeConfigured, subscriptionOf, userFrom,
} from './_lib/server.js';

export async function POST(request: Request): Promise<Response> {
  if (!stripeConfigured()) return json(503, { error: 'not_configured' });
  const user = await userFrom(request);
  if (!user) return json(401, { error: 'notSignedIn' });

  const body = (await request.json().catch(() => ({}))) as { tier?: string };
  if (body.tier !== 'coaching') return json(400, { error: 'bad_tier' });
  if (await isAdmin(user.id)) return json(409, { error: 'notEligible' });

  const sub = await subscriptionOf(user.id);
  // Only a working Academy or Review plan can be upgraded (past_due: fix the card first).
  if (!sub?.stripe_subscription_id || sub.status !== 'active' || (sub.tier !== 'academy' && sub.tier !== 'review')) {
    return json(409, { error: 'notEligible' });
  }
  if ((await coachingUsed(user.id)) >= (await settings()).coachingPlaces) return json(409, { error: 'coachingFull' });

  try {
    const s = stripe();
    let current = await s.subscriptions.retrieve(sub.stripe_subscription_id);
    // A downgrade waiting for renewal (made in the portal) lives in a subscription schedule: drop it first.
    const scheduleId = typeof current.schedule === 'string' ? current.schedule : current.schedule?.id;
    if (scheduleId) {
      await s.subscriptionSchedules.release(scheduleId);
      current = await s.subscriptions.retrieve(sub.stripe_subscription_id);
    }
    const item = current.items.data[0];
    if (!item) return json(409, { error: 'notEligible' });

    const updated: Stripe.Subscription = await s.subscriptions.update(current.id, {
      items: [{ id: item.id, price: await priceFor('coaching') }],
      proration_behavior: 'always_invoice', // charge the difference now
      payment_behavior: 'pending_if_incomplete', // ...and only switch the plan if that payment succeeds
    });
    if (updated.pending_update) return json(402, { error: 'paymentFailed' });

    // Upgrading means staying: undo a cancellation that was waiting for the end of the month.
    if (updated.cancel_at_period_end || updated.cancel_at) {
      await s.subscriptions.update(current.id, updated.cancel_at_period_end ? { cancel_at_period_end: false } : { cancel_at: '' });
    }
    return json(200, { ok: true });
  } catch (e) {
    const err = e as { type?: string; code?: string };
    // A card error on the immediate charge: the plan stays as it was.
    if (err.type === 'StripeCardError') return json(402, { error: 'paymentFailed' });
    console.error('[upgrade]', err.type ?? 'error', err.code ?? '');
    return json(500, { error: 'upgrade_failed' });
  }
}
