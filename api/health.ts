// GET /api/health  →  which server settings are present and working. Never returns any key or secret:
// only yes/no answers, the key KIND (test/live/secret/legacy) and its length, to spot copy/paste mistakes.
import { admin, json, stripe } from './_lib/server.js';

declare const process: { env: Record<string, string | undefined> };

const plain = (s: string) => /^[\x21-\x7e]*$/.test(s); // printable ASCII only, no spaces, no •••• or line breaks

function describe(raw: string | undefined, kinds: Record<string, string>) {
  const v = (raw ?? '').trim();
  if (!v) return { set: false };
  const kind = Object.entries(kinds).find(([prefix]) => v.startsWith(prefix))?.[1] ?? 'unexpected (not a key?)';
  return { set: true, kind, length: v.length, plainText: plain(v) };
}

export async function GET(): Promise<Response> {
  const e = process.env;
  const report: Record<string, unknown> = {
    supabaseUrl: { set: !!(e.SUPABASE_URL ?? e.VITE_SUPABASE_URL) },
    supabaseSecretKey: describe(e.SUPABASE_SECRET_KEY ?? e.SUPABASE_SERVICE_ROLE_KEY, { sb_secret_: 'secret key', eyJ: 'legacy service_role key', sb_publishable_: 'WRONG: publishable key' }),
    stripeSecretKey: describe(e.STRIPE_SECRET_KEY, { sk_test_: 'test', sk_live_: 'LIVE', rk_test_: 'restricted test', pk_: 'WRONG: publishable key', mk_: 'WRONG: key ID, not the key' }),
    stripeWebhookSecret: describe(e.STRIPE_WEBHOOK_SECRET, { whsec_: 'webhook secret' }),
  };

  try {
    const { error } = await admin().from('site_settings').select('id').limit(1);
    report.supabaseWorks = error ? `no: ${error.message}` : 'yes';
  } catch (err) {
    report.supabaseWorks = `no: ${(err as Error).message}`;
  }
  try {
    const b = await stripe().balance.retrieve();
    report.stripeWorks = `yes (${b.livemode ? 'LIVE mode' : 'test mode'})`;
  } catch (err) {
    report.stripeWorks = `no: ${(err as Error).message}`;
  }
  return json(200, report);
}
