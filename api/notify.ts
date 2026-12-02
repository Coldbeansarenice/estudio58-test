// POST /api/notify  { kind, id? }  →  sends the emails for something that just happened on the site (Phase 7).
// The browser only says WHAT happened; the server checks it really happened and who may trigger it,
// then sends at most once (api/_lib/email.ts keeps a log). Without Resend settings it does nothing.
//   request  id = request id   the member's own request, created in the last 15 minutes → confirmation + notice to Jean
//   reply    id = request id   admin only, after replying → email to the member
//   waitlist                   the member is on the Coaching waitlist → notice to Jean
//   invite   id = member id    admin only, after inviting → email to the member
import { admin, isAdmin, json, userFrom } from './_lib/server.js';
import { emailConfigured, memberOf, ownerEmail, sendOnce, sendRequestEmails, setOrigin } from './_lib/email.js';

export async function POST(request: Request): Promise<Response> {
  if (!emailConfigured()) return json(200, { sent: false, reason: 'not_configured' });
  setOrigin(request);
  let user;
  try { user = await userFrom(request); } catch { return json(500, { error: 'not_configured' }); }
  if (!user) return json(401, { error: 'not_signed_in' });

  let b: { kind?: string; id?: string };
  try { b = await request.json(); } catch { return json(400, { error: 'bad_request' }); }
  const id = typeof b.id === 'string' && /^[0-9a-f-]{36}$/i.test(b.id) ? b.id : null;
  const db = admin();

  try {
    switch (b.kind) {
      case 'request': {
        if (!id) return json(400, { error: 'bad_request' });
        const { data: r } = await db.from('requests').select('user_id, created_at').eq('id', id).maybeSingle();
        if (!r || r.user_id !== user.id) return json(404, { error: 'not_found' });
        if (Date.now() - new Date(r.created_at).getTime() > 15 * 60_000) return json(200, { sent: false, reason: 'too_old' });
        await sendRequestEmails(id);
        return json(200, { sent: true });
      }
      case 'reply': {
        if (!id || !(await isAdmin(user.id))) return json(403, { error: 'not_allowed' });
        const { data: r } = await db.from('requests').select('user_id, lang, subject').eq('id', id).maybeSingle();
        if (!r) return json(404, { error: 'not_found' });
        const { data: last } = await db.from('request_replies').select('id').eq('request_id', id)
          .order('created_at', { ascending: false }).limit(1).maybeSingle();
        if (!last) return json(200, { sent: false, reason: 'no_reply' });
        const m = await memberOf(r.user_id);
        const lang = r.lang === 'es' ? 'es' : 'en'; // answered in the language the member asked in
        const sent = await sendOnce('reply', last.id, m.email, lang, { name: m.name, subject: r.subject ?? '' });
        return json(200, { sent });
      }
      case 'waitlist': {
        const { data: w } = await db.from('waitlist').select('user_id').eq('user_id', user.id).maybeSingle();
        if (!w) return json(404, { error: 'not_found' });
        const sent = await sendOnce('waitlistOwner', user.id, ownerEmail(), 'en', { email: user.email ?? '', replyTo: user.email ?? '' });
        return json(200, { sent });
      }
      case 'invite': {
        if (!id || !(await isAdmin(user.id))) return json(403, { error: 'not_allowed' });
        const { data: w } = await db.from('waitlist').select('invited').eq('user_id', id).maybeSingle();
        if (!w?.invited) return json(404, { error: 'not_found' });
        const m = await memberOf(id);
        const sent = await sendOnce('waitlistInvite', `${id}:${new Date().toISOString().slice(0, 10)}`, m.email, m.lang, { name: m.name });
        return json(200, { sent });
      }
      default:
        return json(400, { error: 'bad_request' });
    }
  } catch {
    console.error('[notify] failed', b.kind);
    return json(500, { error: 'failed' });
  }
}
