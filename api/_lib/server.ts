// Shared helpers for the Vercel functions in /api (files starting with "_" are not endpoints).
// Server-only settings (Vercel → Settings → Environment Variables), never VITE_*:
//   SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY), SUPABASE_URL (or VITE_SUPABASE_URL),
//   STRIPE_SECRET_KEY (sk_test_... until the owner approves going live), STRIPE_WEBHOOK_SECRET.
import Stripe from 'stripe';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

declare const process: { env: Record<string, string | undefined> };
// Keys never contain spaces or line breaks, but dashboards can add them when a long key wraps on screen
// and is copied: remove them all, not just at the ends.
const env = (k: string) => process.env[k]?.replace(/\s+/g, '') || undefined;

export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export type Tier = 'academy' | 'review' | 'coaching';
export const TIERS: Tier[] = ['academy', 'review', 'coaching'];
export type Lang = 'en' | 'es';
export const asLang = (v: unknown): Lang => (v === 'es' ? 'es' : 'en');

let adminClient: SupabaseClient | null = null;
/** Supabase with the secret key: bypasses row-level security, so only use it after checking who is asking. */
export function admin(): SupabaseClient {
  const url = env('SUPABASE_URL') ?? env('VITE_SUPABASE_URL');
  const key = env('SUPABASE_SECRET_KEY') ?? env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Supabase server settings missing');
  adminClient ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return adminClient;
}

let stripeClient: Stripe | null = null;
export function stripe(): Stripe {
  const key = env('STRIPE_SECRET_KEY');
  if (!key) throw new Error('STRIPE_SECRET_KEY missing');
  stripeClient ??= new Stripe(key);
  return stripeClient;
}
export const stripeConfigured = () => !!env('STRIPE_SECRET_KEY');
export const webhookSecret = () => env('STRIPE_WEBHOOK_SECRET');

/** Who is asking: only from their own Supabase access token, never from the request body. */
export async function userFrom(request: Request): Promise<User | null> {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await admin().auth.getUser(token);
  // Log the kind of failure only: some error messages repeat the key that caused them.
  if (error) console.error('[auth] could not check the login:', error.name, error.status ?? '');
  return error ? null : data.user;
}

export const originOf = (request: Request) => new URL(request.url).origin;

export interface SubRow {
  user_id: string; tier: Tier | null; status: string; stripe_customer_id: string | null; stripe_subscription_id: string | null;
}
export async function subscriptionOf(userId: string): Promise<SubRow | null> {
  const { data } = await admin().from('subscriptions')
    .select('user_id, tier, status, stripe_customer_id, stripe_subscription_id').eq('user_id', userId).maybeSingle();
  return (data as SubRow | null) ?? null;
}
export const hasPaidAccess = (s: SubRow | null) => !!s?.tier && (s.status === 'active' || s.status === 'past_due');

export async function isAdmin(userId: string) {
  const { data } = await admin().from('user_roles').select('role').eq('user_id', userId).eq('role', 'admin').maybeSingle();
  return !!data;
}

/** Site settings (prices in cents, coaching places), as edited in /admin. */
export async function settings(): Promise<{ prices: Record<Tier | 'oneOffQuestion', number>; coachingPlaces: number }> {
  const { data } = await admin().from('site_settings').select('data').eq('id', 1).single();
  const d = (data?.data ?? {}) as { prices?: Record<string, number>; coachingPlaces?: number };
  return {
    prices: { academy: 1000, review: 3500, coaching: 10000, oneOffQuestion: 1799, ...(d.prices ?? {}) },
    coachingPlaces: typeof d.coachingPlaces === 'number' ? d.coachingPlaces : 10,
  };
}

/** Coaching places taken (active or in the payment retry period), not counting admins. */
/**
 * Claims a Coaching place for this member for a few minutes (public.claim_coaching_place, under a database
 * lock), so two people checking out at the same moment can never both take the last place. False = full.
 * The hold ends when it expires or when the webhook sees the member's Coaching plan.
 */
export async function claimCoachingPlace(userId: string, minutes: number): Promise<boolean> {
  const { data, error } = await admin().rpc('claim_coaching_place', { p_user: userId, p_minutes: minutes });
  if (error) throw new Error(`coaching hold: ${error.code}`);
  return data === true;
}

export async function releaseCoachingPlace(userId: string) {
  await admin().from('coaching_holds').delete().eq('user_id', userId);
}

/** Stripe customer for this member, created once and remembered in subscriptions.stripe_customer_id. */
export async function customerFor(user: User, sub: SubRow | null): Promise<string> {
  if (sub?.stripe_customer_id) return sub.stripe_customer_id;
  const c = await stripe().customers.create({ email: user.email, metadata: { user_id: user.id } });
  await admin().from('subscriptions').upsert({ user_id: user.id, stripe_customer_id: c.id, updated_at: new Date().toISOString() });
  return c.id;
}

// ---------- Plans and prices, created in Stripe automatically ----------
// Each kind has a fixed lookup key. If the price in /admin differs from Stripe's, a new Stripe price is
// created (existing subscribers keep the price they joined at) and the old one is archived.
type Kind = Tier | 'question';
const PRODUCTS: Record<Kind, { lookup: string; name: string; recurring: boolean; setting: Tier | 'oneOffQuestion' }> = {
  academy: { lookup: 'e58_academy_monthly', name: 'Estudio 58 · Academy', recurring: true, setting: 'academy' },
  review: { lookup: 'e58_review_monthly', name: 'Estudio 58 · Review', recurring: true, setting: 'review' },
  coaching: { lookup: 'e58_coaching_monthly', name: 'Estudio 58 · Coaching', recurring: true, setting: 'coaching' },
  question: { lookup: 'e58_question_one_off', name: 'Estudio 58 · Ask JLM question', recurring: false, setting: 'oneOffQuestion' },
};

export async function priceFor(kind: Kind): Promise<string> {
  const p = PRODUCTS[kind];
  const amount = (await settings()).prices[p.setting];
  const s = stripe();
  const existing = (await s.prices.list({ lookup_keys: [p.lookup], active: true, limit: 1 })).data[0];
  if (existing && existing.unit_amount === amount) return existing.id;
  const productId = existing
    ? (typeof existing.product === 'string' ? existing.product : existing.product.id)
    : (await s.products.create({ name: p.name, metadata: { e58: kind } })).id;
  const created = await s.prices.create({
    product: productId, currency: 'eur', unit_amount: amount,
    tax_behavior: 'inclusive', // the price is the total the customer pays (no VAT: not VAT-registered)
    lookup_key: p.lookup, transfer_lookup_key: true,
    ...(p.recurring ? { recurring: { interval: 'month' as const } } : {}),
    metadata: { e58: kind },
  });
  if (existing) await s.prices.update(existing.id, { active: false });
  return created.id;
}

/** Which plan a Stripe price belongs to (works for archived older prices too). */
export function tierOfPrice(price: Stripe.Price | string | null | undefined): Tier | null {
  if (!price || typeof price === 'string') return null;
  const k = price.metadata?.e58;
  return TIERS.includes(k as Tier) ? (k as Tier) : null;
}

/**
 * Creates a Stripe Checkout page that first asks the member to accept the Terms and to start access at once
 * (EU rule for digital content: without this express consent, a consumer can cancel within 14 days for a full
 * refund even after watching). The tick box needs a Terms URL in Stripe → Settings → Public details; if that
 * isn't set, Stripe refuses it, and the page is created with the same wording above the pay button instead.
 */
export async function createCheckout(params: Stripe.Checkout.SessionCreateParams, lang: 'en' | 'es', origin: string) {
  const terms = `${origin}/${lang}/legal/terms`;
  const accept = lang === 'es'
    ? `Acepto las [Condiciones de uso](${terms}) y pido acceso inmediato. Entiendo que, al empezar el acceso, pierdo mi derecho de desistimiento de 14 días.`
    : `I agree to the [Terms of use](${terms}) and ask for access to start straight away. I understand that once access starts I lose my 14-day right to cancel.`;
  const submit = lang === 'es'
    ? 'Al pagar, aceptas las Condiciones de uso de Estudio 58 y pides acceso inmediato, por lo que pierdes el derecho de desistimiento de 14 días.'
    : 'By paying you agree to the Estudio 58 Terms of use and ask for access straight away, so you lose the 14-day right to cancel.';
  try {
    return await stripe().checkout.sessions.create({
      ...params,
      consent_collection: { terms_of_service: 'required' },
      custom_text: { terms_of_service_acceptance: { message: accept } },
    });
  } catch (e) {
    if ((e as { type?: string }).type !== 'StripeInvalidRequestError') throw e;
    return stripe().checkout.sessions.create({ ...params, custom_text: { submit: { message: submit } } });
  }
}
