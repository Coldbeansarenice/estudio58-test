// PAYMENTS ADAPTER (Stripe Billing)
// Stripe (Phase 5) when Supabase is on AND VITE_STRIPE_PUBLISHABLE_KEY is set (pk_test_... until the
// owner approves going live); otherwise the demo below, where nothing is charged.
//   - startCheckout → api/checkout.ts creates a Checkout Session and the page goes to Stripe.
//   - openPortal → api/portal.ts opens Stripe's customer portal.
//   - payOneOffQuestion → api/one-off.ts (€17.99); the webhook creates the request once paid.
//   - Access changes ONLY in the Stripe webhook (api/stripe-webhook.ts), never on the checkout
//     redirect. The demo mirrors this: `demoWebhook` is the only place that changes a subscription,
//     and the UI has to call it explicitly ("simulate webhook").
import { demoStore } from '../demo/store';
import { coachingFull, TIER_RANK } from '../lib/access';
import type { Member, Subscription, TierId } from '../types';
import { db, type CreateRequestInput } from './database';
import { email } from './email';
import { supabase } from './supabase/client';

export type CheckoutResult =
  | { kind: 'demo'; tier: TierId }
  | { kind: 'redirect'; url: string }
  | { kind: 'refused'; reason: 'coachingFull' | 'notSignedIn' | 'alreadySubscribed' };

export type UpgradeResult = 'upgraded' | 'paymentFailed' | 'coachingFull' | 'notEligible';

export interface PaymentsAdapter {
  readonly mode: 'demo' | 'stripe-test' | 'stripe-live';
  startCheckout(memberId: string | null, tier: TierId): Promise<CheckoutResult>;
  /** Academy members: €17.99 one-off technique question. With Stripe, the question is created after payment. */
  payOneOffQuestion(input: CreateRequestInput): Promise<{ kind: 'demo' } | { kind: 'redirect'; url: string }>;
  /** Stripe customer portal. In demo mode the app shows its own stand-in. */
  openPortal(memberId: string): Promise<{ kind: 'demo' } | { kind: 'redirect'; url: string }>;
  /** Academy/Review member → Coaching (not offered in the portal: it can't check the place limit).
   *  Charges the difference for the rest of the month now; the plan only changes if that payment works. */
  upgradeToCoaching(member: Member): Promise<UpgradeResult>;
  joinWaitlist(memberId: string): Promise<void>;
  /** Admin: make Stripe's prices match Site settings (creates the plans that don't exist yet). */
  syncPrices(): Promise<'synced' | 'demo'>;
}

const monthFromNow = () => new Date(Date.now() + 30 * 86400000).toISOString();

function patchSub(memberId: string, patch: Partial<Subscription>) {
  demoStore.set((s) => ({
    members: s.members.map((m) => (m.id === memberId ? { ...m, subscription: { ...m.subscription, ...patch } } : m)),
  }));
}

/** Stand-in for Stripe webhook events. Demo only. */
export const demoWebhook = {
  checkoutCompleted(memberId: string, tier: TierId) {
    const s = demoStore.get();
    // Server re-checks places at the moment of payment.
    if (tier === 'coaching' && coachingFull(s, s.settings)) return false;
    patchSub(memberId, { tier, status: 'active', periodEnd: monthFromNow(), cancelAtPeriodEnd: false, pendingTier: null });
    const m = s.members.find((x) => x.id === memberId);
    if (m) void email.send('welcome', m.email, m.lang);
    return true;
  },
  changeTier(member: Member, tier: TierId) {
    const cur = member.subscription.tier;
    if (!cur || cur === tier) return 'none' as const;
    if (TIER_RANK[tier] > TIER_RANK[cur]) {
      const s = demoStore.get();
      if (tier === 'coaching' && coachingFull(s, s.settings)) return 'coachingFull' as const;
      patchSub(member.id, { tier, pendingTier: null }); // upgrade: now, pay the difference
      return 'upgraded' as const;
    }
    patchSub(member.id, { pendingTier: tier }); // downgrade: at renewal
    return 'downgradeScheduled' as const;
  },
  cancelAtPeriodEnd(memberId: string, cancel: boolean) { patchSub(memberId, { cancelAtPeriodEnd: cancel }); },
  paymentFailed(member: Member) {
    patchSub(member.id, { status: 'past_due' });
    void email.send('paymentFailed', member.email, member.lang);
  },
  retriesExhausted(memberId: string) { patchSub(memberId, { status: 'paused' }); },
  paymentFixed(memberId: string) { patchSub(memberId, { status: 'active', periodEnd: monthFromNow() }); },
  /** Renewal date passes: apply pending downgrade or end a cancelled plan. */
  renewalPassed(member: Member) {
    const sub = member.subscription;
    if (sub.cancelAtPeriodEnd) patchSub(member.id, { tier: null, status: 'canceled', cancelAtPeriodEnd: false, pendingTier: null, periodEnd: null });
    else patchSub(member.id, { tier: sub.pendingTier ?? sub.tier, pendingTier: null, periodEnd: monthFromNow() });
  },
};

const demoPayments: PaymentsAdapter = {
  mode: 'demo',
  async startCheckout(memberId, tier) {
    if (!memberId) return { kind: 'refused', reason: 'notSignedIn' };
    const s = db.snapshot(); // demo store, or the Supabase data (with the server's coaching count)
    const m = s.members.find((x) => x.id === memberId);
    if (m?.subscription.tier && (m.subscription.status === 'active' || m.subscription.status === 'past_due')) {
      return { kind: 'refused', reason: 'alreadySubscribed' };
    }
    // Server-side rule: refuse Coaching checkout when places are full, however the page was reached.
    if (tier === 'coaching' && coachingFull(s, s.settings)) return { kind: 'refused', reason: 'coachingFull' };
    return { kind: 'demo', tier };
  },
  async payOneOffQuestion() { return { kind: 'demo' }; },
  async openPortal() { return { kind: 'demo' }; },
  async upgradeToCoaching(member) {
    const r = demoWebhook.changeTier(member, 'coaching');
    return r === 'upgraded' || r === 'coachingFull' ? r : 'notEligible';
  },
  async joinWaitlist(memberId) { await db.joinWaitlist(memberId); },
  async syncPrices() { return 'demo'; },
};

// ---------- Stripe (server functions in /api) ----------
const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY?.trim();
const pageLang = () => (window.location.pathname.startsWith('/es') ? 'es' : 'en');

/** Calls one of our /api functions as the signed-in member. Throws on unexpected failures. */
async function callApi(path: string, body: Record<string, unknown>): Promise<{ status: number; data: { url?: string; error?: string } }> {
  const { data } = await supabase!.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { status: 401, data: { error: 'notSignedIn' } };
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ lang: pageLang(), ...body }),
  });
  const out = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  // 401 while we sent a valid login means the server couldn't check it (a server setting): show
  // "Something went wrong", not "create an account".
  if (res.status >= 500 || res.status === 401 || (res.status === 200 && !out.url)) throw new Error(`${path}: ${res.status} ${out.error ?? ''}`);
  return { status: res.status, data: out };
}

const REFUSALS = ['coachingFull', 'notSignedIn', 'alreadySubscribed'] as const;

const stripePayments: PaymentsAdapter = {
  mode: stripeKey?.startsWith('pk_live_') ? 'stripe-live' : 'stripe-test',
  async startCheckout(memberId, tier) {
    if (!memberId) return { kind: 'refused', reason: 'notSignedIn' };
    const r = await callApi('/api/checkout', { tier });
    if (r.data.url) return { kind: 'redirect', url: r.data.url };
    const reason = REFUSALS.find((x) => x === r.data.error) ?? 'notSignedIn';
    return { kind: 'refused', reason };
  },
  async payOneOffQuestion(input) {
    const r = await callApi('/api/one-off', {
      privacy: input.privacy, subject: input.subject, body: input.body, videoId: input.videoId ?? null,
    });
    if (!r.data.url) throw new Error(`one-off refused: ${r.data.error ?? r.status}`);
    return { kind: 'redirect', url: r.data.url };
  },
  async openPortal() {
    const r = await callApi('/api/portal', {});
    if (!r.data.url) throw new Error(`portal: ${r.data.error ?? r.status}`);
    return { kind: 'redirect', url: r.data.url };
  },
  async upgradeToCoaching() {
    const { data } = await supabase!.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return 'notEligible';
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ tier: 'coaching', upgrade: true }),
    });
    const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (res.ok && out.ok) return 'upgraded';
    if (out.error === 'paymentFailed' || out.error === 'coachingFull' || out.error === 'notEligible') return out.error;
    throw new Error(`upgrade: ${res.status} ${out.error ?? ''}`);
  },
  async joinWaitlist(memberId) { await db.joinWaitlist(memberId); },
  async syncPrices() {
    const { data } = await supabase!.auth.getSession();
    const res = await fetch('/api/sync-prices', { method: 'POST', headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}` } });
    if (!res.ok) throw new Error(`sync-prices: ${res.status}`);
    return 'synced';
  },
};

export const payments: PaymentsAdapter = supabase && stripeKey ? stripePayments : demoPayments;
