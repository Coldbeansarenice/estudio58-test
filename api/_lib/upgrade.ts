// Academy/Review → Coaching for a member who already pays (HANDOFF.md section 5). Used by api/checkout.ts
// ({ tier: 'coaching', upgrade: true }); kept here because the Hobby plan allows 12 server functions.
// Owner's decision (29 Nov 2026): Coaching is not offered in Stripe's portal, because the portal can't
// check the 10-place limit; this is the only way to upgrade to it, and it checks the places first.
// The member pays the difference for the rest of the current month now, with the card saved in Stripe.
// "pending_if_incomplete": if that payment fails, Stripe does NOT change the plan, and the member keeps
// what they had. The Stripe webhook then updates the database (and sends the emails) as usual.
import type Stripe from 'stripe';
import type { User } from '@supabase/supabase-js';
import { claimCoachingPlace, isAdmin, json, priceFor, releaseCoachingPlace, stripe, type SubRow } from './server.js';

export async function upgradeToCoaching(user: User, sub: SubRow | null): Promise<Response> {
  if (await isAdmin(user.id)) return json(409, { error: 'notEligible' });
  // Only a working Academy or Review plan can be upgraded (past_due: fix the card first).
  if (!sub?.stripe_subscription_id || sub.status !== 'active' || (sub.tier !== 'academy' && sub.tier !== 'review')) {
    return json(409, { error: 'notEligible' });
  }
  // Hold the place while Stripe charges (database lock: two upgrades can't both take the last place).
  // On success the hold simply expires; the webhook records the Coaching plan within seconds.
  try {
    if (!(await claimCoachingPlace(user.id, 5))) return json(409, { error: 'coachingFull' });
  } catch {
    console.error('[upgrade] coaching hold failed');
    return json(500, { error: 'upgrade_failed' });
  }
  const release = () => releaseCoachingPlace(user.id);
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
    if (!item) { await release(); return json(409, { error: 'notEligible' }); }

    const updated: Stripe.Subscription = await s.subscriptions.update(current.id, {
      items: [{ id: item.id, price: await priceFor('coaching') }],
      proration_behavior: 'always_invoice', // charge the difference now
      payment_behavior: 'pending_if_incomplete', // ...and only switch the plan if that payment succeeds
    });
    if (updated.pending_update) { await release(); return json(402, { error: 'paymentFailed' }); }

    // Upgrading means staying: undo a cancellation that was waiting for the end of the month.
    if (updated.cancel_at_period_end || updated.cancel_at) {
      await s.subscriptions.update(current.id, updated.cancel_at_period_end ? { cancel_at_period_end: false } : { cancel_at: '' });
    }
    return json(200, { ok: true });
  } catch (e) {
    await release();
    const err = e as { type?: string; code?: string };
    // A card error on the immediate charge: the plan stays as it was.
    if (err.type === 'StripeCardError') return json(402, { error: 'paymentFailed' });
    console.error('[upgrade]', err.type ?? 'error', err.code ?? '');
    return json(500, { error: 'upgrade_failed' });
  }
}
