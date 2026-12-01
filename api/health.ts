// GET /api/health  →  which server settings are present and working (details for the admin only:
// send the admin's login as "Authorization: Bearer <access token>").
// NEVER returns a key, a secret, or any raw error text (error messages can contain the values
// that caused them). Only yes/no answers, the key KIND (test/live/secret/legacy) and its length.
import { admin, isAdmin, json, stripe, userFrom } from './_lib/server.js';
import { mux, muxConfigured } from './_lib/mux.js';

declare const process: { env: Record<string, string | undefined> };

function describe(raw: string | undefined, kinds: Record<string, string>) {
  const original = raw ?? '';
  const v = original.replace(/\s+/g, '');
  if (!v) return { set: false };
  const kind = Object.entries(kinds).find(([prefix]) => v.startsWith(prefix))?.[1] ?? 'unexpected (not a key?)';
  return {
    set: true, kind, length: v.length,
    hadSpacesOrLineBreaks: v.length !== original.length, // removed automatically, but worth re-copying
    plainText: /^[\x21-\x7e]*$/.test(v), // false = odd characters such as •••• (a masked copy)
  };
}

/** A short, safe reason: a fixed category, never the provider's message. */
function reason(err: unknown): string {
  const e = err as { status?: number; code?: string; type?: string; name?: string };
  if (e?.name === 'TypeError') return 'no: the key contains characters that cannot be sent';
  if (e?.status === 401 || e?.type === 'StripeAuthenticationError' || e?.code === 'PGRST301') return 'no: the key was rejected';
  return 'no: could not connect';
}

export async function GET(request: Request): Promise<Response> {
  const e = process.env;
  const report: Record<string, unknown> = {
    supabaseUrl: { set: !!(e.SUPABASE_URL ?? e.VITE_SUPABASE_URL) },
    supabaseSecretKey: describe(e.SUPABASE_SECRET_KEY ?? e.SUPABASE_SERVICE_ROLE_KEY, { sb_secret_: 'secret key', eyJ: 'legacy service_role key', sb_publishable_: 'WRONG: publishable key' }),
    stripeSecretKey: describe(e.STRIPE_SECRET_KEY, { sk_test_: 'test', sk_live_: 'LIVE', rk_test_: 'restricted test', pk_: 'WRONG: publishable key', mk_: 'WRONG: key ID, not the key' }),
    stripeWebhookSecret: describe(e.STRIPE_WEBHOOK_SECRET, { whsec_: 'webhook secret' }),
    muxTokenId: describe(e.MUX_TOKEN_ID, { '': 'token id' }),
    muxTokenSecret: describe(e.MUX_TOKEN_SECRET, { '': 'token secret' }),
    muxSigningKeyId: describe(e.MUX_SIGNING_KEY_ID, { '': 'signing key id' }),
    muxSigningKeyPrivate: describe(e.MUX_SIGNING_KEY_PRIVATE, { LS0t: 'base64 private key', '-----BEGIN': 'PEM private key' }),
    muxWebhookSecret: describe(e.MUX_WEBHOOK_SECRET, { '': 'webhook secret' }),
    resendApiKey: describe(e.RESEND_API_KEY, { re_: 'Resend API key' }),
    emailFrom: { set: !!e.EMAIL_FROM?.trim(), looksLikeAddress: /\S+@\S+\.\S+/.test(e.EMAIL_FROM ?? '') },
    ownerEmail: { set: !!e.OWNER_EMAIL?.trim() },
    siteUrl: { set: !!e.SITE_URL?.trim() },
  };

  try {
    const { error } = await admin().from('site_settings').select('id').limit(1);
    report.supabaseWorks = error ? reason(error) : 'yes';
  } catch (err) {
    report.supabaseWorks = reason(err);
  }
  try {
    const b = await stripe().balance.retrieve();
    report.stripeWorks = `yes (${b.livemode ? 'LIVE mode' : 'test mode'})`;
  } catch (err) {
    report.stripeWorks = reason(err);
  }
  if (muxConfigured()) {
    try {
      await mux('GET', '/video/v1/assets?limit=1');
      report.muxWorks = 'yes';
    } catch (err) {
      report.muxWorks = /: 401$/.test((err as Error).message) ? 'no: the key was rejected' : 'no: could not connect';
    }
  } else {
    report.muxWorks = 'not set up yet';
  }
  // Details (which keys are set, their kind and length) only for the signed-in admin; everyone else gets
  // the three yes/no answers (opening the address directly shows only those; details need the token).
  let staff = false;
  try {
    const user = await userFrom(request);
    staff = !!user && (await isAdmin(user.id));
  } catch { /* not configured */ }
  if (!staff) return json(200, { supabaseWorks: report.supabaseWorks, stripeWorks: report.stripeWorks, muxWorks: report.muxWorks, details: 'admin only' });
  return json(200, report);
}
