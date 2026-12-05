// Emails from the site (Phase 7), sent with Resend from the server only (the key never reaches the browser).
// Server-only settings (Vercel → Environment Variables):
//   RESEND_API_KEY   re_... (Resend → API Keys, "Sending access")
//   EMAIL_FROM       e.g. "Estudio 58 <hola@estudio58bjj.com>" (an address on a domain verified in Resend)
//   OWNER_EMAIL      Jean's inbox for new requests and waitlist sign-ups
//   SITE_URL         optional, e.g. https://estudio58bjj.com (defaults to the address the request came from)
// Without RESEND_API_KEY and EMAIL_FROM nothing is sent and nothing breaks.
// Every email is recorded in public.email_log first (unique per kind + ref + recipient), so the same email
// is never sent twice, even if Stripe or the browser repeats a call.
import { admin } from './server.js';

declare const process: { env: Record<string, string | undefined> };
// Keys: remove every space or line break (copied keys can wrap). Plain text (sender name, addresses): trim only.
const env = (k: string) => process.env[k]?.replace(/\s+/g, '') || undefined;
const plain = (k: string) => process.env[k]?.trim() || undefined;

type Lang = 'en' | 'es';
export type EmailKind =
  | 'requestReceived' | 'requestOwner' | 'reply'
  | 'waitlistOwner' | 'waitlistInvite'
  | 'welcome' | 'paymentFailed' | 'upgradeFailed';

export const emailConfigured = () => !!(env('RESEND_API_KEY') && plain('EMAIL_FROM'));
export const ownerEmail = () => env('OWNER_EMAIL');

let siteOrigin = '';
/** Remember the site address from an incoming request (used in links when SITE_URL isn't set). */
export function setOrigin(request: Request) {
  if (siteOrigin) return;
  try { siteOrigin = new URL(request.url).origin; } catch { /* ignore */ }
}
const site = () => (plain('SITE_URL') || siteOrigin || 'https://estudio58-test.vercel.app').replace(/\/+$/, '');

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

interface Content { subject: string; lines: string[]; button?: { label: string; path: string } }

/** All email texts, in both languages. Emails to Jean are in English (the admin is English only). */
function content(kind: EmailKind, lang: Lang, v: Record<string, string>): Content {
  const es = lang === 'es';
  const hi = v.name ? (es ? `Hola, ${v.name}:` : `Hi ${v.name},`) : (es ? 'Hola:' : 'Hi,');
  const wait = v.travel === 'yes'
    ? (es ? 'Jean está de viaje, así que responderá en un plazo de 6 días.' : 'Jean is travelling, so he will reply within 6 days.')
    : (es ? 'Jean responde en un plazo de 72 horas.' : 'Jean replies within 72 hours.');
  switch (kind) {
    case 'requestReceived':
      return es
        ? { subject: 'Hemos recibido tu solicitud de Ask JLM', lines: [hi, `Jean ha recibido tu solicitud «${v.subject}».`, wait, 'Te enviaremos un correo cuando responda.'], button: { label: 'Ver mis solicitudes', path: '/es/ask' } }
        : { subject: 'We received your Ask JLM request', lines: [hi, `Jean has your request "${v.subject}".`, wait, "We'll email you when he replies."], button: { label: 'See my requests', path: '/en/ask' } };
    case 'requestOwner':
      return { subject: `New Ask JLM request: ${v.type}`, lines: [`${v.who} sent a new ${v.type} request (${v.lang === 'es' ? 'Spanish' : 'English'}).`, `Subject: ${v.subject}`, v.paid === 'yes' ? 'Paid one-off question.' : ''].filter(Boolean), button: { label: 'Open the inbox', path: '/en/admin?tab=inbox' } };
    case 'reply':
      return es
        ? { subject: 'Jean ha respondido a tu solicitud', lines: [hi, `Jean ha respondido a «${v.subject}».`], button: { label: 'Ver la respuesta', path: '/es/ask' } }
        : { subject: 'Jean replied to your request', lines: [hi, `Jean has replied to "${v.subject}".`], button: { label: 'See the reply', path: '/en/ask' } };
    case 'waitlistOwner':
      return { subject: `New Coaching waitlist sign-up: ${v.email}`, lines: [`${v.email} joined the Coaching waitlist.`, 'Invite them from the admin when a place opens.'], button: { label: 'Open the admin', path: '/en/admin' } };
    case 'waitlistInvite':
      return es
        ? { subject: 'Tienes una plaza de Entrenamiento disponible', lines: [hi, 'Se ha liberado una plaza en el plan Entrenamiento y es para ti.', 'Las plazas son limitadas, así que te recomendamos reservarla pronto.'], button: { label: 'Unirme a Entrenamiento', path: '/es/membership' } }
        : { subject: 'A Coaching place is open for you', lines: [hi, 'A place has opened in the Coaching plan, and it is yours.', 'Places are limited, so we recommend taking it soon.'], button: { label: 'Join Coaching', path: '/en/membership' } };
    case 'welcome':
      return es
        ? { subject: 'Bienvenido a Estudio 58', lines: [hi, `Tu membresía ${v.tier} ya está activa.`, 'Ya puedes ver la biblioteca y los cursos.'], button: { label: 'Ir a la biblioteca', path: '/es/library' } }
        : { subject: 'Welcome to Estudio 58', lines: [hi, `Your ${v.tier} membership is now active.`, 'You can start watching the library and the courses now.'], button: { label: 'Go to the library', path: '/en/library' } };
    case 'paymentFailed':
      return es
        ? { subject: 'El pago de Estudio 58 ha fallado', lines: [hi, 'No hemos podido cobrar tu membresía. Stripe lo volverá a intentar en los próximos días y, mientras tanto, mantienes el acceso.', 'Para evitar perderlo, actualiza tu tarjeta en Mi cuenta → Gestionar suscripción.'], button: { label: 'Actualizar mi tarjeta', path: '/es/account' } }
        : { subject: 'Your Estudio 58 payment failed', lines: [hi, "We couldn't take your membership payment. Stripe will try again over the next few days, and you keep access in the meantime.", 'To avoid losing access, update your card in My account → Manage subscription.'], button: { label: 'Update my card', path: '/en/account' } };
    case 'upgradeFailed':
      return es
        ? { subject: 'No se ha podido mejorar tu plan de Estudio 58', lines: [hi, 'Tu banco ha rechazado el pago para pasar a Entrenamiento, así que no se te ha cobrado nada y tu plan sigue igual.', 'Si quieres intentarlo de nuevo, actualiza tu tarjeta en Mi cuenta → Gestionar suscripción y vuelve a pulsar «Pasar a Entrenamiento».'], button: { label: 'Ir a Mi cuenta', path: '/es/account' } }
        : { subject: "Your Estudio 58 upgrade didn't go through", lines: [hi, 'Your bank declined the payment to move to Coaching, so nothing was charged and your plan is unchanged.', 'To try again, update your card in My account → Manage subscription, then press "Upgrade to Coaching" again.'], button: { label: 'Go to My account', path: '/en/account' } };
  }
}

function render(c: Content, lang: Lang) {
  const url = c.button ? site() + c.button.path : '';
  const footer = lang === 'es' ? 'Estudio 58 · Academia online de BJJ no-gi de Jean Maltese' : "Estudio 58 · Jean Maltese's online no-gi BJJ academy";
  const text = [...c.lines, ...(c.button ? ['', `${c.button.label}: ${url}`] : []), '', footer].join('\n');
  const html = `<!doctype html><html lang="${lang}"><body style="margin:0;background:#f4f4f2;font-family:Helvetica,Arial,sans-serif;color:#111">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
<p style="font-weight:800;font-size:20px;letter-spacing:.04em;margin:0 0 24px">ESTUDIO 58</p>
<div style="background:#fff;border-radius:6px;padding:24px;font-size:16px;line-height:1.5">
${c.lines.map((l) => `<p style="margin:0 0 14px">${esc(l)}</p>`).join('\n')}
${c.button ? `<p style="margin:22px 0 0"><a href="${esc(url)}" style="display:inline-block;background:#F2B90F;color:#111;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:4px">${esc(c.button.label)}</a></p>` : ''}
</div>
<p style="font-size:12px;color:#666;margin:18px 0 0">${esc(footer)}</p>
</div></body></html>`;
  return { text, html };
}

/**
 * Send one email, at most once per (kind, ref, recipient). Returns true if it was sent now.
 * Never throws: an email problem must not break a payment, a reply or a sign-up. Never logs provider text.
 */
export async function sendOnce(kind: EmailKind, ref: string, to: string | null | undefined, lang: Lang, vars: Record<string, string> = {}): Promise<boolean> {
  if (!emailConfigured() || !to) return false;
  const db = admin();
  const { data: claimed, error } = await db.from('email_log')
    .upsert({ kind, ref, recipient: to.toLowerCase() }, { onConflict: 'kind,ref,recipient', ignoreDuplicates: true })
    .select('id');
  if (error || !claimed?.length) return false; // already sent (or the log is unavailable: don't risk duplicates)
  const c = content(kind, lang, vars);
  const { text, html } = render(c, lang);
  // The sending address has no inbox. A member who presses Reply reaches Jean; when Jean replies to a
  // notice about a member, the reply goes straight to that member.
  const toOwner = kind === 'requestOwner' || kind === 'waitlistOwner';
  const replyTo = toOwner ? vars.replyTo : ownerEmail();
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: plain('EMAIL_FROM'), to: [to], subject: c.subject, text, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (res.ok) return true;
    console.error('[email] resend status', res.status, kind);
  } catch {
    console.error('[email] resend unreachable', kind);
  }
  await db.from('email_log').delete().eq('id', claimed[0].id); // let a later retry send it
  return false;
}

const TYPE_NAMES: Record<string, string> = { question: 'technique question', review: 'footage review', call: 'coaching call', private: 'private lesson / seminar' };

/** Emails for a new Ask JLM request: confirmation to the member, notice to Jean. */
export async function sendRequestEmails(requestId: string) {
  if (!emailConfigured()) return;
  const db = admin();
  const { data: r } = await db.from('requests').select('id, user_id, type, lang, subject, paid_one_off').eq('id', requestId).maybeSingle();
  if (!r) return;
  const { data: p } = await db.from('profiles').select('email, first_name').eq('id', r.user_id).maybeSingle();
  const { data: s } = await db.from('site_settings').select('data').eq('id', 1).maybeSingle();
  const travel = (s?.data as { travelMode?: boolean } | null)?.travelMode ? 'yes' : 'no';
  const lang: Lang = r.lang === 'es' ? 'es' : 'en';
  await sendOnce('requestReceived', r.id, p?.email, lang, { name: p?.first_name ?? '', subject: r.subject ?? '', travel });
  await sendOnce('requestOwner', r.id, ownerEmail(), 'en', {
    who: p?.first_name || p?.email || 'A member', type: TYPE_NAMES[r.type] ?? r.type, lang, subject: r.subject ?? '', paid: r.paid_one_off ? 'yes' : 'no',
    replyTo: p?.email ?? '',
  });
}

/** Look up a member's email, first name and language. */
export async function memberOf(userId: string) {
  const { data } = await admin().from('profiles').select('email, first_name, lang').eq('id', userId).maybeSingle();
  return { email: data?.email as string | undefined, name: (data?.first_name as string | undefined) ?? '', lang: (data?.lang === 'es' ? 'es' : 'en') as Lang };
}
