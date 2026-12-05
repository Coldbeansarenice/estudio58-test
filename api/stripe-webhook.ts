// POST /api/stripe-webhook (called by Stripe, not by the website)
// HANDOFF.md section 14: paid access comes ONLY from webhook-confirmed Stripe subscription status.
// This is the only code that writes public.subscriptions. Stripe → Developers → Webhooks: point an
// endpoint at https://<site>/api/stripe-webhook with the events below, and put its signing secret in
// STRIPE_WEBHOOK_SECRET.
//   checkout.session.completed, customer.subscription.created, customer.subscription.updated,
//   customer.subscription.deleted, invoice.payment_failed, invoice.paid
import type Stripe from 'stripe';
import { admin, json, releaseCoachingPlace, stripe, tierOfPrice, webhookSecret, type Tier } from './_lib/server.js';
import { memberOf, sendOnce, sendRequestEmails, setOrigin } from './_lib/email.js';

const TIER_NAMES: Record<Tier, { en: string; es: string }> = {
  academy: { en: 'Academy', es: 'Academia' }, review: { en: 'Review', es: 'Análisis' }, coaching: { en: 'Coaching', es: 'Entrenamiento' },
};

type OurStatus = 'none' | 'active' | 'past_due' | 'paused' | 'canceled';
const STATUS: Record<Stripe.Subscription.Status, OurStatus> = {
  active: 'active',
  trialing: 'active',
  past_due: 'past_due', // Stripe is retrying the payment: access continues (HANDOFF.md section 5)
  unpaid: 'paused', // retries ran out: access paused until the payment is fixed
  paused: 'paused',
  incomplete: 'none', // first payment not finished
  incomplete_expired: 'none',
  canceled: 'canceled',
};

const unix = (s: number | null | undefined) => (s ? new Date(s * 1000).toISOString() : null);

/** Downgrades wait for the renewal date: the portal does this with a schedule whose next phase has the new price. */
async function pendingTierOf(sub: Stripe.Subscription): Promise<Tier | null> {
  if (!sub.schedule) return null;
  const id = typeof sub.schedule === 'string' ? sub.schedule : sub.schedule.id;
  const schedule = await stripe().subscriptionSchedules.retrieve(id, { expand: ['phases.items.price'] });
  const now = Math.floor(Date.now() / 1000);
  const next = schedule.phases.find((p) => p.start_date > now);
  const price = next?.items[0]?.price;
  return price && typeof price !== 'string' && !('deleted' in price && price.deleted) ? tierOfPrice(price as Stripe.Price) : null;
}

/** Copy Stripe's CURRENT view of a subscription into our table (re-fetched, so out-of-order events can't win). */
async function syncSubscription(subscriptionId: string) {
  const sub = await stripe().subscriptions.retrieve(subscriptionId, { expand: ['items.data.price'] });
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
  let userId = sub.metadata?.user_id;
  if (!userId) {
    const { data } = await admin().from('subscriptions').select('user_id').eq('stripe_customer_id', customerId).maybeSingle();
    userId = data?.user_id as string | undefined;
  }
  if (!userId) { console.error('[webhook] no member for subscription', sub.id); return; }

  const item = sub.items.data[0];
  const status = STATUS[sub.status] ?? 'none';
  const ended = status === 'canceled' || status === 'none';
  // Newer Stripe API versions keep the period on the item; older ones on the subscription.
  const periodEnd = (item as unknown as { current_period_end?: number })?.current_period_end
    ?? (sub as unknown as { current_period_end?: number }).current_period_end;

  const { error } = await admin().from('subscriptions').upsert({
    user_id: userId,
    tier: ended ? null : tierOfPrice(item?.price),
    status,
    period_end: ended ? null : unix(periodEnd),
    cancel_at_period_end: !ended && (sub.cancel_at_period_end || !!sub.cancel_at),
    pending_tier: ended ? null : await pendingTierOf(sub),
    stripe_customer_id: customerId,
    stripe_subscription_id: ended ? null : sub.id,
    updated_at: new Date().toISOString(),
  });
  // 23503 = the member deleted their account (api/delete-account.ts cancels first, then Stripe reports it):
  // nothing to save. Throwing would make Stripe retry for days and eventually switch the webhook off.
  if (error?.code === '23503') { console.error('[webhook] member no longer exists', sub.id); return undefined; }
  if (error) throw new Error(`subscriptions upsert: ${error.code}`);

  // Emails (Phase 7; nothing is sent until Resend is set up). Once per subscription / per invoice.
  const tier = ended ? null : tierOfPrice(item?.price);
  // The member's Coaching place is now counted from this table: the short checkout hold isn't needed.
  if (tier === 'coaching') await releaseCoachingPlace(userId);
  if (status === 'active' && tier) {
    const m = await memberOf(userId);
    await sendOnce('welcome', sub.id, m.email, m.lang, { name: m.name, tier: TIER_NAMES[tier][m.lang] });
  }
  return userId;
}

/** One-off €17.99 question: create the Ask JLM request now that it's paid. */
async function createPaidQuestion(session: Stripe.Checkout.Session) {
  const pendingId = session.metadata?.pending_question_id;
  if (!pendingId || session.payment_status !== 'paid') return;
  const db = admin();
  const { data: q } = await db.from('pending_questions').select('*').eq('id', pendingId).maybeSingle();
  if (!q) return; // already handled (Stripe can deliver an event more than once)
  const { data: created, error } = await db.from('requests').insert({
    user_id: q.user_id, type: 'question', lang: q.lang, privacy: q.privacy, subject: q.subject, body: q.body,
    video_id: q.video_id, paid_one_off: true,
  }).select('id').single();
  if (error) throw new Error(`requests insert: ${error.code}`);
  await db.from('pending_questions').delete().eq('id', pendingId);
  await sendRequestEmails(created.id);
}

export async function POST(request: Request): Promise<Response> {
  setOrigin(request);
  const secret = webhookSecret();
  const signature = request.headers.get('stripe-signature');
  if (!secret) return json(503, { error: 'not_configured' });
  if (!signature) return json(400, { error: 'bad_signature' });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await request.text(), signature, secret);
  } catch {
    return json(400, { error: 'bad_signature' });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const s = event.data.object;
        if (s.mode === 'subscription' && s.subscription) {
          await syncSubscription(typeof s.subscription === 'string' ? s.subscription : s.subscription.id);
        } else if (s.mode === 'payment') {
          await createPaidQuestion(s);
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await syncSubscription(event.data.object.id);
        break;
      case 'invoice.payment_failed':
      case 'invoice.paid': {
        const inv = event.data.object as unknown as { subscription?: string | { id: string } | null; parent?: { subscription_details?: { subscription?: string | { id: string } } } };
        const ref = inv.subscription ?? inv.parent?.subscription_details?.subscription;
        if (!ref) break;
        const userId = await syncSubscription(typeof ref === 'string' ? ref : ref.id);
        if (event.type === 'invoice.payment_failed' && userId) {
          const m = await memberOf(userId);
          const failed = event.data.object as { id: string; billing_reason?: string | null };
          // A declined upgrade (api/_lib/upgrade.ts: pending_if_incomplete) changes nothing and isn't retried:
          // say so, instead of the renewal wording ("Stripe will try again, update your card").
          const kind = failed.billing_reason === 'subscription_update' ? 'upgradeFailed' : 'paymentFailed';
          await sendOnce(kind, failed.id, m.email, m.lang, { name: m.name });
        }
        break;
      }
      default:
        break;
    }
  } catch (e) {
    // Log our own short messages ("label: code") or Stripe's error type, never provider text.
    const msg = (e as Error)?.message ?? '';
    console.error('[webhook]', event.type, /^(subscriptions|requests) /.test(msg) ? msg : (e as { type?: string })?.type ?? 'error');
    return json(500, { error: 'handler_failed' }); // Stripe retries later
  }
  return json(200, { received: true });
}
