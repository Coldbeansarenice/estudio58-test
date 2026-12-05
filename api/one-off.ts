// POST /api/one-off  { lang, privacy, subject, body, videoId? }  →  { url } of a Stripe Checkout page (€17.99 once).
// For Academy members, whose plan has no Ask JLM questions included. The question waits in
// pending_questions; the Stripe webhook creates the real request only after the payment succeeds.
import {
  admin, asLang, createCheckout, customerFor, hasPaidAccess, json, originOf, priceFor, stripe, stripeConfigured, subscriptionOf, userFrom,
} from './_lib/server.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request): Promise<Response> {
  if (!stripeConfigured()) return json(503, { error: 'not_configured' });
  const user = await userFrom(request);
  if (!user) return json(401, { error: 'notSignedIn' });

  const b = (await request.json().catch(() => ({}))) as { lang?: string; privacy?: string; subject?: string; body?: string; videoId?: string };
  const subject = (b.subject ?? '').trim();
  const text = (b.body ?? '').trim();
  if (!subject || subject.length > 200 || !text || text.length > 5000) return json(400, { error: 'bad_request' });
  const lang = asLang(b.lang);

  const sub = await subscriptionOf(user.id);
  if (!hasPaidAccess(sub) || sub!.tier !== 'academy') return json(409, { error: 'notAllowed' });

  // Tidy up questions this member started paying for but abandoned (older than a day).
  await admin().from('pending_questions').delete().eq('user_id', user.id).lt('created_at', new Date(Date.now() - 86_400_000).toISOString());

  // Close any payment page this member still has open for an earlier question (a double click, another
  // tab), so the same question can't be paid twice. Only unpaid pages are closed; a paid one is left alone
  // (the webhook turns it into a request and removes it from pending_questions).
  const { data: earlier } = await admin().from('pending_questions').select('id, stripe_session_id').eq('user_id', user.id);
  for (const p of earlier ?? []) {
    if (!p.stripe_session_id) continue;
    try {
      const old = await stripe().checkout.sessions.retrieve(p.stripe_session_id as string);
      if (old.status !== 'open') continue;
      await stripe().checkout.sessions.expire(old.id);
      await admin().from('pending_questions').delete().eq('id', p.id);
    } catch { /* already gone at Stripe: nothing to close */ }
  }

  const { data: pending, error } = await admin().from('pending_questions').insert({
    user_id: user.id, lang, privacy: b.privacy === 'public' ? 'public' : 'private', subject, body: text,
    video_id: b.videoId && UUID.test(b.videoId) ? b.videoId : null,
  }).select('id').single();
  if (error || !pending) { console.error('[one-off] pending', error?.code); return json(500, { error: 'failed' }); }

  try {
    const origin = originOf(request);
    const session = await createCheckout({
      mode: 'payment',
      customer: await customerFor(user, sub),
      client_reference_id: user.id,
      line_items: [{ price: await priceFor('question'), quantity: 1 }],
      metadata: { pending_question_id: pending.id as string, user_id: user.id },
      payment_intent_data: { metadata: { pending_question_id: pending.id as string, user_id: user.id } },
      locale: lang,
      success_url: `${origin}/${lang}/ask?tab=mine&paid=1`,
      cancel_url: `${origin}/${lang}/ask`,
    }, lang, origin);
    await admin().from('pending_questions').update({ stripe_session_id: session.id }).eq('id', pending.id);
    return json(200, { url: session.url });
  } catch (e) {
    console.error('[one-off]', (e as { type?: string })?.type ?? 'error');
    await admin().from('pending_questions').delete().eq('id', pending.id);
    return json(500, { error: 'failed' });
  }
}
