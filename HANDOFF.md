# Estudio 58 — HANDOFF

> Read this file first at the start of every session. Update it at the end of every phase.
> Items marked **[OPEN]** are not decided yet. Ask the owner before building them.
> Version 2 (26 Nov 2026), status updated 27 Nov 2026 (Phase 3): merges the owner's original brief with the useful parts of a Lovable-generated brief.

## 1. The product in one line

Estudio 58 is a premium, bilingual (English / Spanish) online no-gi Brazilian Jiu-Jitsu academy by Jean Maltese (@jeanlucajj), with structured video courses, footage reviews and online coaching, sold as three monthly membership tiers.

## 2. Core rule

**Open, find, watch, ask.** Nothing on screen exists unless it helps a member find a technique, watch it, or ask Jean something.

It must feel like a premium international sports education brand, not a martial arts gym website and not a generic SaaS template.

## 3. The coach

- **Name on site:** Jean Maltese. Instagram: https://www.instagram.com/jeanlucajj/ (IBJJF profile: https://ibjjf.com/athletes/jean-maltese)
- Venezuelan. Competitive no-gi black belt.
- **Achievements** (editable in /admin; never add, invent or embellish):
  - 2026 European No-Gi Champion
  - 2025 European No-Gi Silver Medallist
  - 2024 European No-Gi Silver Medallist
  - 2024 ADCC Trials Medallist
  - Polaris Champion and Polaris veteran
  - Multiple-time National Champion
- Bio, training philosophy and portrait: **[OPEN]** owner to supply.

## 4. Who it is for

- All levels: beginners, hobbyists, competitors and coaches.
- Main growth market: the Spanish-speaking BJJ community, which is under-served today. English is the second audience.
- Visitors arrive mostly from Jean's Instagram, where free clips are posted.

## 5. Membership tiers (EUR, monthly, Stripe Billing)

Prices are the total the customer pays. No VAT is added: Jean is not VAT-registered (owner decision, 30 Nov 2026).

| Tier | Price | Includes |
|---|---|---|
| 1. **Academy / Academia** | **€10 / month** | Full video library and all courses, in both languages. No Ask JLM questions included. |
| 2. **Review / Análisis** | **€35 / month** | Academy + **2 footage reviews a month** + **2 Ask JLM questions a month** |
| 3. **Coaching / Entrenamiento** | **€70 / month** | Academy and Review + **5 footage reviews a month** + **5 Ask JLM questions a month** + online coaching: **1 call a week**, at a pre-arranged time, **max 45 minutes**, on any video-call app |
| One-off question (Academy members) | **€17.99** each | One Ask JLM technique question, paid by card at the time of asking |

Prices are approved by the owner (26 Nov 2026) and can be edited in /admin.

**Coaching places are limited to 10.**
- /admin shows places used (e.g. "7 / 10"), and the limit is editable.
- When all 10 are taken, the Coaching card shows "Full: join the waitlist" (EN) / "Completo: únete a la lista de espera" (ES). Waitlist sign-ups need an account but no payment. Jean gets an email for each one and invites people from /admin when a place opens.
- The server refuses Coaching checkout when places are full, even if someone gets to the checkout page directly.

**Footage review fine print** (shown under the review form and on the membership page, EN/ES):
- Each review covers one match, or up to 10 minutes of footage.
- Unused reviews and questions don't carry over to the next month.
- Reviews are answered within 72 hours (6 days when Jean is travelling).

Rules:

- **Everything is behind the paywall.** Visitors who aren't signed in see only public pages: home, about, membership, FAQ and legal. There are no free videos on the site.
- One account can switch tiers (upgrade or downgrade) through the Stripe customer portal. Upgrades apply immediately, and the member pays only the difference for the rest of the month (Stripe's default). Downgrades apply at the next renewal. Upgrading to Coaching is only possible while a place is free. *(Proposed default; owner can change.)*
- Cancelling keeps access until the end of the paid month.
- A failed payment keeps access during Stripe's retry period, then access is paused until the payment is fixed.
- Changing language never needs a new subscription.
- Prices and question limits are editable in /admin and treated as provisional until the owner approves them.
- No annual plan at launch (it may come later with discounts).
- VAT: none (owner decision, 30 Nov 2026). Jean is based in Ireland and not VAT-registered, so the site never mentions VAT and Stripe adds none. Irish registration is needed once turnover passes the threshold for services (€42,500 a **year** in 2025; check the current figure). **[OPEN, accountant]** Confirm this, and whether EU OSS rules for digital sales to other EU countries change it.
- Live coaching calls happen **outside the site** in version 1. The site handles scheduling requests only.

## 6. Languages

- Two complete languages: **English (`/en`)** and **Spanish (`/es`)**. All routes are localised.
- **Language on first visit:** detect the browser language. Spanish browsers get `/es`; everything else gets `/en`. **English is the default.** There is no splash page.
- The choice is saved in localStorage and in the member's profile. Returning visitors land in their language.
- An EN/ES switcher sits in the navigation and in account settings.
- Every visible piece of text is translated: navigation, buttons, forms, validation and error messages, emails, notifications, legal pages, Ask JLM, and /admin. **Exception (owner, 28 Nov 2026): /admin is English only.** It has no language switch, and `/es/admin` opens `/en/admin`. Use a central i18n system (i18next). Write neutral international Spanish that works for both Spain and Latin America.
- **Videos are recorded twice, once in each language.** Each video record has an English version and a Spanish version, each with its own title, description and video file.
  - A language's library shows only that language's version.
  - If one version is missing, that video is hidden from that language's library. Never show an English video in the Spanish library, or the reverse.
- Courses work the same way: one course record, with an English lesson list and a Spanish lesson list.

## 7. Content

- **No-gi only** for now. No Gi/No-Gi filter or label until gi content exists.
- Short lessons, 2 to 5 minutes each, organised into **courses** (ordered modules and lessons).
- First batch: about 1 hour per language, so roughly 2 hours of recording.
- Library categories: Guard Passing, Guard Retention, Open Guard, Half Guard, Takedowns and Wrestling, Submissions, Leg Locks, Back Control, Escapes and Defence, Positional Control, Competition Strategy, Sparring Breakdowns, Training Concepts. (Editable in /admin.)
- Filters: category, level (beginner / intermediate / advanced), content type, duration, recently added.
- Content types: technique, course lesson, competition analysis, sparring breakdown, Q&A answer video.
- Each video has: EN title and description, ES title and description, category, level, content type, thumbnail, draft/published status, and a "featured" flag.
- Upload frequency after launch: **[OPEN]**

## 8. Ask JLM (one section for all requests)

Members-only. The form has one **request type** selector:

| Type | Who can send | Limit |
|---|---|---|
| Technique question | Review, Coaching; Academy pays €17.99 per question | 2 a month (Review), 5 a month (Coaching) |
| Footage review | Review, Coaching | 2 a month (Review), 5 a month (Coaching) |
| Online coaching call scheduling | Coaching tier | 1 call a week, max 45 minutes |
| Private lesson / seminar enquiry | All members | No limit; price agreed and paid outside the site |

- When a member reaches their monthly limit, the form shows how many they have left and when it resets. Tier 1 members see the one-off €17.99 option instead.

Rules:

- A question can be linked to a specific video ("Ask JLM about this technique" button on each video page).
- The member chooses **Private** (seen only by them and Jean) or **Public** (shared with other members after Jean approves it).
- Footage reviews: the member pastes a link (YouTube unlisted, Google Drive, Instagram, etc.). No uploads from members in version 1.
- Jean answers from /admin with **written text, a short video reply, or a link to an existing lesson**.
- Statuses: new, in progress, answered, declined. The member gets an email and an in-app notice when Jean replies.
- Answers are given in the language the question was asked in.
- **Reply promise: within 72 hours.** A visible notice says answers are asynchronous.
- **Travel mode:** a switch in /admin. When it's on, the site says "Jean is travelling: replies within 6 days" (EN/ES) on Ask JLM and in confirmation emails, until it's switched off.
- Members can browse approved public questions in their language. They can't comment or vote in version 1.
- No live chat and no in-site video calls in version 1.

## 9. Pages

| Page | Who | Contents |
|---|---|---|
| Home | Everyone | Cinematic hero (photo or short video, dark overlay), headline, achievements, what members get, the 3 tiers, about Jean, FAQ, footer |
| About Jean | Everyone | Large portrait, achievements, bio, philosophy, Instagram |
| Membership | Everyone | The 3 tiers compared, with a clear recurring-billing notice before checkout |
| Sign up / log in | Everyone | Email + password, email verification, password reset |
| Dashboard | Members | Welcome, Continue Watching, New, Recommended for your level, Browse by position, Saved, Recent answers from Jean, membership status |
| Library | Members | Search and filters, video cards (thumbnail, title, duration, category, level) |
| Video page | Members | Player (speed control, full screen, resume), title, description, mark complete, save, related videos, "Ask JLM about this" |
| Courses | Members | Course list; course page with cover, description, level, total time, lesson count, ordered lessons, progress, Start/Continue |
| Ask JLM | Members | New request, my requests and their status, public answers |
| My account | Members | Name, language, belt and training interests, subscription (Stripe portal), saved videos, progress, my requests, delete account, log out |
| Admin `/admin` | Jean only | See section 10 |
| Terms, privacy, cancellation info | Everyone | Placeholder legal pages, to be checked by a professional |

Onboarding after signup (optional, skippable): first name, belt, training interests. The member is then sent to checkout, or to the dashboard if already subscribed.

## 10. Admin (`/admin`, desktop-first, non-technical)

No fields that ask for codes or technical numbers.

- **Overview** (real data only): active members per tier, monthly recurring revenue, requests waiting, published and draft videos, new members.
- **Videos:** upload EN and ES files, thumbnails, titles and descriptions in both languages, category, level, type, draft/publish, featured, safe delete.
- **Courses:** create, translate, add/remove/reorder lessons by dragging, publish.
- **Ask JLM inbox:** filter by type, language, status, privacy and tier. Reply with text, video or a lesson link. Approve public questions.
- **Members:** profile, tier, status, language, joined date. Never shows card details.
- **Site settings:** logo, hero images, bio, achievements, social links, FAQ, tier prices and limits (synced with Stripe), one-off question price, **travel mode switch**, announcements.

## 11. The look (to explore in Phase 1)

- **References:** Submeta (course structure), Nomadic Grappling Online (athlete subscription and community), BJJ Fanatics (premium instructional presentation), Netflix (browsing rows, continue watching), Nike (minimal athletic branding). Use them for inspiration; don't copy them.
- **Base:** dark and cinematic. Near-black `#0A0A0A`, surfaces `#191919` / `#202020`, text `#F5F5F5` / `#A3A3A3`.
- **Accent: chosen direction A, "Gold lead"** (inspired by the Venezuelan flag, used with restraint):
  - Gold `#F2B90F` is the only main accent: primary buttons, active states, highlights. Text on gold is near-black `#0A0A0A`.
  - Blue `#00247D` and red `#CF142B` appear only in a thin yellow-blue-red tricolour stripe (under the logo, in the footer, and as a small detail on achievement cards).
  - Red can also be used for error messages.
- **Type:** Barlow Condensed or Oswald for headings (bold, editorial, uppercase); Inter for body text.
- Cinematic sports photography, strong hierarchy, generous spacing, subtle transitions.
- **Avoid:** heavy gradients, big rounded "bubble" cards, generic SaaS illustrations, unnecessary animation.
- Logo: a typographic "ESTUDIO 58" wordmark for now, to be replaced later by the official logo.
- Placeholder photos must never be presented as Jean.
- Mobile-first (one-handed navigation on phones), and excellent on laptop and tablet. The owner checks on both.

## 12. Text and tone

- Direct, coach-to-athlete, confident, no hype.
- Hero (EN): "TRAIN WITH PURPOSE. MASTER YOUR JIU JITSU." (ES): "ENTRENA CON PROPÓSITO. DOMINA TU JIU JITSU." *(Provisional.)*
- Include a training disclaimer: practise techniques responsibly, with qualified supervision.

## 13. Do NOT build (version 1)

Merch, a native app, live streaming, public social feeds, comments or likes on videos, points/badges/leaderboards, multiple instructor accounts, ads, free videos on the site, fake testimonials, fake member counts or fake statistics.

## 14. Technical setup

| Piece | Service |
|---|---|
| Website | React + Vite + TypeScript + Tailwind, installable as a PWA |
| AI builder | Claude Code (claude.ai/code), working in the GitHub repo |
| Code | GitHub |
| Hosting | Vercel |
| Database and logins | Supabase (Postgres, Auth, row-level security) |
| Payments | Stripe Billing: 3 prices, Checkout, customer portal, webhooks |
| Video | **Mux** (proposed; see the cost note in section 16), behind an adapter so Bunny Stream can be swapped in |
| Emails | Resend |
| Domain | **estudio58bjj.com**, bought on Cloudflare (registered for 2 years) |

Non-negotiable rules:

- Every outside service sits behind its own small adapter file.
- **Paid access comes only from webhook-confirmed Stripe subscription status.** Never unlock content from a checkout redirect or a value in the browser.
- Tier limits (questions, reviews) are enforced on the server.
- Premium video plays only through short-lived signed links created on the server. Raw video URLs are never sent to the browser in database responses.
- Row-level security on every table with user data or restricted content. Members can only change their own profile, bookmarks, progress and requests. Private requests are never visible to other members.
- Admin roles are assigned on the server only.
- Secret keys live in service dashboards or Vercel environment variables, never in code or chat.
- Stripe stays in **test mode** until the owner explicitly approves going live.
- Real data only: no fabricated stats or activity. Demo/sample records are clearly labelled and removed before launch.
- If a service isn't connected yet, show a clearly labelled demo state instead of pretending it works.
- Every button does something. No dead links.
- GDPR: cookie consent for non-essential tracking only, account deletion, data export on request, private member pages not indexed. Localised titles, meta descriptions, hreflang and Open Graph tags on public pages.

Tables (live in Supabase since Phase 3; full schema in `supabase/migrations/20261127_estudio58_core.sql`): profiles, user_roles, subscriptions, waitlist, categories, videos, video_versions, video_assets (playback ids, admin only), courses, course_versions, course_lessons, watch_progress, bookmarks, requests (Ask JLM), request_replies, notifications, site_settings.

## 15. Plan and dates (target: ready mid-January 2027)

| Week | Phase |
|---|---|
| 26 Nov–30 Nov | Phase 0: finish this brief and answer the open items. Create the GitHub repo. |
| 1–7 Dec | Phase 1: clickable fake with demo data, all pages in EN/ES, Gold lead design. Phase 2: online on Vercel. |
| 8–14 Dec | Phase 3: Supabase database and logins. Phase 4: admin (videos, courses). |
| 15–21 Dec | Phase 5: Stripe, 3 tiers, test mode, customer portal. |
| 22 Dec–4 Jan | Holiday buffer. **Record the first ~2 hours (EN + ES).** Owner writes bio and FAQ answers. |
| 5–9 Jan | Phase 6: Mux video, upload the first batch. Phase 7: Ask JLM and emails. |
| 10–14 Jan | Phase 8: homepage polish and real content. Phase 9: connect the domain, legal pages. Phase 10: QA test pass, fix issues. |
| ~15 Jan | Owner approves, Stripe goes live, one real purchase and refund, **launch**. |

## 16. Running costs (estimate)

- Video (Mux): storage about $0.003 per minute per month at 1080p, so 2 hours stored costs well under $1. Mux includes 100,000 free delivery minutes a month plus a $20 monthly usage credit on pay-as-you-go, which covers roughly 300+ members watching several hours a month. Bunny Stream would cost about the same or slightly more at this size (pay per GB, about $0.01 per GB delivered).
- Supabase: free, then about $25 a month once real members exist (needed for backups).
- Vercel, Resend: free tiers at launch.
- Stripe: about 1.5% + €0.25 per EU card payment, plus Billing fees.
- Domain: paid for 2 years.

## 17. Status

- Phase 0: in progress (v2 of this brief, 26 Nov 2026). GitHub repo: Coldbeansarenice/estudio58-test. Phase 3 was merged into main (pull request #1, 28 Nov 2026). Phase 4 was merged (pull request #2, 28 Nov 2026). Phase 5 is on the branch `phase-5-stripe`.
- **Phase 1: built (26 Nov 2026).** Clickable demo with fake in-memory data, every page in EN/ES (i18next, browser detection, English default), Gold lead design, mobile-first, installable PWA. Each outside service sits behind its own adapter in `src/adapters/` (all in demo mode). See README.md for how to run it and the demo accounts.
  - Checked: TypeScript, every translation key present in both languages, every page crawled in both languages for each demo account, phone and laptop layouts, language redirect, deep links, PWA manifest and service worker.
  - Not yet checked: a real `npm install && npm run build` (the build machine used for Phase 1 had no package access). Do this first in Phase 2.
  - Proposed in Phase 1, owner to confirm: localised paths keep English slugs (`/es/library`, not `/es/biblioteca`); the draft FAQ is built only from facts in this brief.
- **Phase 2: done.** Live on Vercel at https://estudio58-test.vercel.app (production = `main`; every branch gets a preview link).
- **Phase 3: done and live (merged 28 Nov 2026).** Supabase database and logins. Vercel builds it without errors (its build runs the full TypeScript check).
  - **Database:** set up and applied by the owner. The schema is in `supabase/migrations/20261127_estudio58_core.sql`. **Don't run it again.** If the Supabase CLI is used later, first mark it as already applied (`supabase migration repair --status applied 20261127`), or `supabase db push` will try to run it a second time.
  - **Switch:** the site uses Supabase when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set, and stays in the full demo (DEMO bar, fake accounts) when either is missing. Code: `src/adapters/supabase/` (`client.ts`, `data.ts`, `auth.ts`, `database.ts`). Pages didn't change how they call the adapters.
  - **Real with Supabase:** email + password sign-up with email verification, log in, log out, password reset (email link → "Choose a new password" page), profiles (name, language, belt, interests), watch progress, bookmarks, Ask JLM requests (new ones **only** through `create_request()`, so tier limits are checked on the server), coaching waitlist, notices, and the coaching places count (`coaching_places_used()`). The /admin inbox, settings, categories, videos and courses save to the tables too; row-level security refuses these for anyone who isn't an admin.
  - **Subscriptions are read-only from the website.** Paid access is read from the `subscriptions` table; only the server (the Stripe webhook, Phase 5) will write it. With Supabase on, the checkout and portal stand-ins say payments aren't connected instead of simulating them.
  - **Delete account:** goes through a Vercel function, `api/delete-account.ts`, because deleting a login needs the secret key. It needs `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) set in Vercel. It doesn't work under plain `npm run dev`, which doesn't run `/api` functions (use `vercel dev`).
  - **Owner steps in the Supabase dashboard:** Authentication → Sign In / Providers → Email: keep "Confirm email" on. Authentication → URL Configuration: set the Site URL to the live address, and add the redirect URLs `https://estudio58bjj.com/**`, the Vercel preview address with `/**`, and `http://localhost:5173/**`. Without these, confirmation and reset links won't come back to the site. Make Jean an admin from the SQL editor (server only): `insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where email = '<Jean's email>';`
  - **To test member pages before Stripe:** a test account only gets access once its `subscriptions` row says so. Set it in the SQL editor, e.g. `update public.subscriptions set tier = 'review', status = 'active' where user_id = '<id>';`. Undo it before launch.
  - Checked: Vercel build (TypeScript included), and on the live database sign-up, email confirmation, log in, log out, password reset, profile save and the admin role. Not yet tested: Ask JLM limits, progress and bookmarks (no videos yet), delete account.
  - Still demo, on purpose: payments (Phase 5; one-off €17.99 questions are refused until the webhook can create them), video playback and uploads (Phase 6), and emails from the site such as Ask JLM and waitlist emails (Phase 7). Supabase sends the confirmation and reset emails itself. Its templates are English by default. **[OPEN]** Translate them in Authentication → Emails (the member's language is saved as `lang` in their sign-up data).
  - **Tested on the Vercel preview (28 Nov 2026):** sign-up, email confirmation, profile save, and the admin role for Jean's account (set in `user_roles`). Fixed after testing: the phone menu was see-through, the admin couldn't find Log out on a phone (there is now an account icon in the top bar and a Log out button on the Admin page), and the admin area is English only. Vercel: the `VITE_SUPABASE_*` settings must be on Preview as well as Production. `SUPABASE_SECRET_KEY` is still Production only, so add it to Preview before testing account deletion.
  - Content: the database starts with no videos or courses, and an empty FAQ (the draft FAQ was demo data only). Add them in /admin. The achievements text in `site_settings` was shortened slightly in the migration (e.g. "Polaris Champion and veteran"). Check it in /admin → Site settings.
- Stripe account: set up and verified by the owner. Use test mode only.
- Domain estudio58bjj.com: purchased on Cloudflare; live on Vercel since 1 Dec 2026 (see TOMORROW step 6).
- **Phase 4: done and live (merged 28 Nov 2026).** Admin for videos and courses. Tested by the owner on the preview: thumbnail and cover uploads.
  - Thumbnails and course covers upload from /admin into Supabase Storage (bucket `media`: public to view, admin-only upload, JPG/PNG/WebP up to 5 MB; `supabase/migrations/20261128_media_storage.sql`, already applied). Paths are saved in `videos.thumbnail_path` and `courses.cover_path`; without an image, the drawn placeholder (labelled "Demo") stays.
  - Video length is read from the chosen video file in the browser. The file itself is still not uploaded until Mux (Phase 6).
  - Changing language in My account also updates the language Supabase uses for that member's emails.
  - Creating, translating, reordering, publishing and deleting videos and courses already save to the database (since Phase 3).
  - Still open: the site images in /admin → Site settings (logo, hero, portrait) are not stored yet (Phase 8).
- **Emails in Spanish:** Supabase only allows editing its email templates once custom SMTP is set up. Decision (owner, 28 Nov 2026): do this with Resend in Phase 7, then make the "Confirm sign up" and "Reset password" templates bilingual using `{{ if eq .Data.lang "es" }}`. Supabase's built-in sender also allows only a few emails an hour, so this must be done before launch.
- Note: a Cloudflare "Workers Builds" check on GitHub fails on every commit. It is not used for hosting (Vercel is), so it can be disconnected in Cloudflare.
- **Phase 5: built (29 Nov 2026), on branch `phase-5-stripe`. Stripe in TEST mode only.**
  - **How it works:** `api/checkout.ts` (monthly plan), `api/portal.ts` (Stripe customer portal), `api/one-off.ts` (€17.99 question for Academy members) and `api/stripe-webhook.ts`, the ONLY code that writes `subscriptions` (it re-reads the subscription from Stripe on every event, so events arriving out of order can't leave a wrong status). The site switches to Stripe when `VITE_STRIPE_PUBLISHABLE_KEY` is set (and Supabase is on).
  - **Plans and prices are created in Stripe automatically** on first use, from the prices in /admin (lookup keys `e58_academy_monthly`, `e58_review_monthly`, `e58_coaching_monthly`, `e58_question_one_off`; EUR, the total the customer pays). When a price changes in /admin, a new Stripe price replaces it for new purchases; existing members keep the price they joined at.
  - **Status mapping:** active/trialing → access; past_due → access during Stripe's retries; unpaid/paused → access paused; canceled → no plan. Cancelling keeps access until the period end. Downgrades made in the portal wait for renewal (shown as the pending plan).
  - **Coaching places:** checkout is refused when full. **[OPEN]** Stripe's portal can't check the 10-place limit, so a member could upgrade to Coaching from the portal even when full. Options: leave Coaching out of the portal's plan switching, or accept it at this size.
  - **One-off questions:** the question waits in `pending_questions` (server-only table, `supabase/migrations/20261129_pending_questions.sql`, applied) and becomes a request only after payment.
  - **Delete account** now cancels the Stripe subscription first.
  - **Stripe Tax:** removed (not VAT-registered). Add it back only if Jean registers for VAT.
  - **The Stripe connection available to Claude is a LIVE account named "Instagram", not a test one, so nothing was created through it.** Everything runs from the site with the test keys.
  - **Owner steps (Stripe dashboard, in test mode / sandbox):** (1) Developers → API keys: put `pk_test_...` in Vercel as `VITE_STRIPE_PUBLISHABLE_KEY` (all environments) and `sk_test_...` as `STRIPE_SECRET_KEY` (secret; Production and Preview). (2) Developers → Webhooks → Add endpoint `https://estudio58-test.vercel.app/api/stripe-webhook` with the events listed at the top of `api/stripe-webhook.ts`; put its signing secret in Vercel as `STRIPE_WEBHOOK_SECRET`. (3) After the first test purchase (which creates the products), Settings → Billing → Customer portal: allow cancel at period end, plan switching between the three plans, upgrades charged immediately (prorated), downgrades at the end of the period; then save.
  - Test card: 4242 4242 4242 4242, any future date, any CVC. Failing card: 4000 0000 0000 0341.
- **Phase 5 status (29 Nov 2026): merged and live, Stripe TEST mode.** First test purchase worked: test account on Academy, active, saved by the webhook within seconds. Webhook endpoint `estudio58-site` created in Stripe (Sandbox, account "Instagram", 6 events). Vercel (Production): `VITE_STRIPE_PUBLISHABLE_KEY` (pk_test), `STRIPE_SECRET_KEY` (a new sk_test key; the 2022 key could not be shown again), `STRIPE_WEBHOOK_SECRET`.
  - Fixed after merging: `/api` imports need the `.js` extension on Vercel (`./_lib/server.js`); server keys are now cleaned of spaces/line breaks (a wrapped key had been copied with a line break).
  - Saving Admin → Site settings also calls `/api/sync-prices` (admin only), which creates or updates all four Stripe prices from the saved prices.
  - `GET /api/health` reports whether each server key is set, its kind, and whether Supabase and Stripe accept it. It never returns keys or raw error text.
  - **Incident (29 Nov 2026):** the first version of `/api/health` returned a raw error that contained the Supabase secret key, for a few minutes. That key was deleted in Supabase and replaced (new secret key named `vercel`), and the endpoint was fixed the same evening. Rule: never return or log provider error text from server code.
  - **Customer portal configured (Stripe test mode, 29 Nov 2026):** cancel at the end of the billing period (with the optional reason survey); update card; invoices; members cannot change their email there (the login email lives on the site). Plan switching between **Academy and Review only**. **Decision (owner, 29 Nov 2026): Coaching is bought only from the Membership page**, which enforces the 10-place limit. Upgrades are prorated and charged immediately; downgrades apply at the end of the billing period. Saving Site settings also points the portal at the current prices (`api/sync-prices.ts`).
  - **Prices (owner decision, 30 Nov 2026):** €10 / €35 / €70 a month, €17.99 for a one-off question. Saved in the database; the owner presses **Save** once in /admin → Site settings so Stripe and the portal switch to them. All VAT wording was removed from the site.
  - Still to test (needs the owner, test mode): Manage subscription (upgrade Academy → Review, downgrade, cancel), a one-off question with an Academy account, and a failed payment (card 4000 0000 0000 0341).
- **Intellectual property (owner, 29 Nov 2026):** all content is Jean Maltese's alone; members get a personal licence to watch only; distribution may lead to account closure and legal action. Added as a notice on the library and every video page (EN/ES) and as a section in the Terms of use. **[OPEN, professional]** Check the wording, and confirm that the content, name and logo are owned by Jean personally (not a company) before launch.
- **Phase 6: built (29–30 Nov 2026, overnight), NOT yet connected.** Mux video. Off until `VITE_VIDEO_PROVIDER=mux` is set, so merging it changes nothing for members.
  - Admin uploads go straight from the browser to Mux (`api/mux-upload.ts`, with upload progress); the file never passes through our server. New videos get their real id up front, so a file can upload before the first save (a draft row is created for it).
  - `api/mux-webhook.ts` saves the finished video (asset id and signed playback id in `video_assets`) and deletes the previous file when one is replaced. Deleting a video in /admin also deletes its Mux files (`api/mux-delete.ts`).
  - **Playback:** `api/playback.ts` checks the member's plan (or admin), then signs 4-hour tokens (video, thumbnail, storyboard). Videos use a SIGNED playback policy, so they can't be played from a copied link. The player is Mux Player (speed, full screen, resume from the saved position, progress saved every 5 s, complete at 95%), loaded only when a video plays. Viewer tracking and cookies are off.
  - Members see "being prepared" or "coming soon" until a language's file is ready; admins see Uploading x% / Processing / Video ready per language.
  - `/api/health` also reports the Mux settings and whether Mux accepts them.
  - **Owner steps (Mux dashboard → Settings, then Vercel → Environment Variables, Production):** (1) Access Tokens → Generate new token, permissions **Mux Video: Read and Write** → `MUX_TOKEN_ID` and `MUX_TOKEN_SECRET` (Secret). (2) Signing Keys → Generate new key (Video) → `MUX_SIGNING_KEY_ID` and the base64 private key as `MUX_SIGNING_KEY_PRIVATE` (Secret). (3) Webhooks → Create new webhook, URL `https://estudio58bjj.com/api/mux-webhook` → its signing secret as `MUX_WEBHOOK_SECRET` (Secret). (4) `VITE_VIDEO_PROVIDER` = `mux` (Config, all environments). Redeploy, then open `/api/health` and look for `"muxWorks":"yes"`. Mux bills pay-as-you-go (see section 16); add a card in Mux if it asks.
  - Not done yet: subtitles (the `subtitles_path` column is ready), and a cancelled editor can leave an empty draft row behind, which can be deleted in /admin.
- **Phase 6 merged (30 Nov 2026, PR 4).** Mux webhook created (Mux → Settings → Webhooks, pointing at `/api/mux-webhook`, on). Prices set to €10 / €35 / €70 and €17.99, and VAT wording removed, in the same PR.
  - **Mux settings still wrong or missing (checked 30 Nov 2026 with /api/health):** the access token's two values were saved in Vercel under the signing key names (`MUX_SIGNING_KEY_ID`, `MUX_SIGNING_KEY_PRIVATE`); no signing key exists in Mux yet; `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET`, `MUX_WEBHOOK_SECRET` and `VITE_VIDEO_PROVIDER` are not set. Fix (owner): delete those two Vercel entries; in Mux create a NEW access token (Video Read + Write; the old secret can't be shown again, then revoke the old "vercel" token) → `MUX_TOKEN_ID` / `MUX_TOKEN_SECRET`; create a signing key → `MUX_SIGNING_KEY_ID` / `MUX_SIGNING_KEY_PRIVATE` (the long value starting `LS0t`); webhook secret → `MUX_WEBHOOK_SECRET`; `VITE_VIDEO_PROVIDER` = `mux`; all for All Environments; redeploy. /api/health then shows muxWorks yes and the private key as "base64 private key".
- **Phase 7: built (30 Nov 2026), NOT yet connected.** Emails through Resend, sent only by the server. Off until `RESEND_API_KEY` and `EMAIL_FROM` are set (then nothing else changes for members).
  - **What is sent (EN/ES, in the member's language; emails to Jean in English):** request received (member) + new request (Jean), including paid one-off questions; Jean replied (in the language the member asked in); new Coaching waitlist sign-up (Jean); Coaching place invite (member); welcome when a plan becomes active; payment failed (with a link to update the card). Travel mode changes the reply time in the confirmation (6 days instead of 72 hours).
  - **How it works:** `api/_lib/email.ts` (texts, layout, Resend call), `api/notify.ts` (the site says what happened; the server checks it is true and who may trigger it), and `api/stripe-webhook.ts` (welcome, payment failed, paid questions). Each email is recorded in `public.email_log` (migration `20261130_email_log.sql`, applied), unique per kind + reference + recipient, so nothing is sent twice. Provider error text is never returned or logged. Note: when switched on, members who are already active (test accounts) may get one welcome email on their next subscription event.
  - **Supabase emails in Spanish:** `supabase/templates/confirm-signup.html` and `reset-password.html` (subjects in the comment at the top) switch language with `{{ if eq .Data.lang "es" }}`. Paste them in Supabase → Authentication → Emails after custom SMTP is on.
  - **Owner steps:** (1) Resend account; add and verify the sending domain (DNS records at the domain registrar). (2) Resend → API Keys → create (Sending access) → Vercel `RESEND_API_KEY`. (3) Vercel `EMAIL_FROM` (e.g. `Estudio 58 <hola@estudio58bjj.com>`), `OWNER_EMAIL`, optional `SITE_URL`. Redeploy; /api/health shows them. (4) Supabase → Authentication → Emails → SMTP Settings: host `smtp.resend.com`, port 465, user `resend`, password = a Resend API key, sender = the same address. (5) Paste the two templates. **[OPEN, owner]** Needs a domain of Jean's own: Resend can't send from a gmail address.
- **Mux status (checked 30 Nov 2026, late):** access token and webhook secret saved and working (/api/health: muxWorks yes); `VITE_VIDEO_PROVIDER=mux` is on, so the site now uses Mux. **Still missing: `MUX_SIGNING_KEY_ID` and `MUX_SIGNING_KEY_PRIVATE`** (not in Vercel). Until they are added, uploads work but videos can't play (members see an error on video pages). Clean-up in Mux: revoke unused tokens ("vercel", "vercel2") and delete unused signing keys, keeping only the newest ones that are in Vercel.
- **Review of all phases (30 Nov 2026) and fixes (in the Phase 7 upload):**
  - Fixed: replacing a video blanked the current one for members while the new file processed, and an older upload finishing late could overwrite a newer one (and the newer file got deleted). Now `video_assets.pending_upload_id` (migration `20261130_video_pending_upload.sql`, applied) tracks the newest upload; the webhook ignores and deletes stale or orphaned files, and ignores duplicate events.
  - Fixed: after a member deleted their account, Stripe's "subscription deleted" event failed every time (the member no longer exists), so Stripe would retry for days and could switch the webhook off. Now it is acknowledged.
  - Fixed: a member could open checkout in two tabs and pay for two plans. Starting a checkout now closes any other open checkout for that member.
  - Fixed: abandoned one-off question payments left rows behind; they are tidied up after a day.
  - Fixed: some server logs could include provider error text (Stripe, database). Now only error codes or types are logged.
  - Checked, fine: database security (row-level security on every table; the functions the Supabase checker flags only answer about the signed-in member, and the Coaching places count is public on purpose); admin-only endpoints check the admin role on the server; playback checks a paid plan and that the video is published; Mux and Stripe webhooks verify signatures; checkout refuses admins, existing members and full Coaching.
  - **Known limits [OPEN]:** (a) two people buying the last Coaching place in the same minute could both get it (rare; check the count in /admin); (b) a price change applies to new members only: existing members keep their old price (Stripe's normal behaviour); (c) Supabase "leaked password protection" is off (a paid-plan setting; turn it on when upgrading); (d) the client pages were checked by testing in earlier phases, not re-read line by line in this review.
- **Phase 7 + review fixes are on main (30 Nov 2026, uploaded straight to main, commit aea8338).** Vercel build passed and is live.
- **Tested live (30 Nov 2026, night):** every /api endpoint refuses signed-out callers and fake webhook calls; /api/notify does nothing while email is off. **Mux end to end with a generated 3-second test clip:** upload from the site → Mux → signed webhook → database ("ready"). **Replacement:** the old video kept playing while the new file processed, then swapped, and Mux deleted the old file. **Delete:** removed the file at Mux. The test video was then deleted from the database and Mux. Playback answers "not set up" until the signing key is added.
- **Second review (30 Nov 2026, night), fixes in folder `estudio58-review-fixes-upload`:**
  - The admin overview showed an empty "Demo email outbox" in real mode: now only in demo mode.
  - The video editor stayed on "Processing" until reopened: it now checks every 8 seconds and turns to "Video ready" by itself.
  - `/api/health` was public and showed which keys are set: now only yes/no answers unless the admin's login is sent.
  - The database accepted Ask JLM requests and profile names of any length when called directly (the form limits them): length limits added (migration `20261130_request_lengths.sql`, applied).
  - Checked, fine: members can only change their own name, belt, interests and language (not their email, which server emails use); public site settings hold only public content; members see other members' requests only when public and approved by Jean, and never their profiles; Ask JLM limits come from /admin settings and are enforced in the database.
- **Review, 2 Dec 2026 (after pull request #6):** live pages EN/ES load on estudio58bjj.com; http and www redirect (308) to https://estudio58bjj.com; every endpoint refuses signed-out calls; Stripe and Mux webhooks reject unsigned/fake messages; /api/health signed out shows only yes/no (Supabase, Stripe test, Mux all yes); /api/notify now asks for a login (so RESEND_API_KEY and EMAIL_FROM are live). Database: the 9 applied migrations are all covered by the 6 files (lock helpers and grants are inside `20261127_estudio58_core.sql`, profile limits inside `20261130_request_lengths.sql`); security advisors show only the known items (guarded SECURITY DEFINER helpers, public Coaching-places count by design, leaked-password protection = paid plan). Email templates use `.Data.lang`, which sign-up sets and My account updates. **Found:** (1) three stale copies on GitHub main outside `src/` from the 28 Nov upload (`App.tsx`, `components/Layout.tsx`, `pages/admin/Admin.tsx`); not built (tsconfig includes `src` only) but confusing: delete on GitHub. (2) `.env.example` was never uploaded, and GitHub's `.gitignore` lacks `.DS_Store`/`.vercel`: both in `estudio58-cleanup-upload`. (3) The Stripe webhook answered `not_configured` to a message without a signature; now `bad_signature` (400), and `not_configured` (503) only when the secret is missing. (4) This Mac had a stale negative DNS cache for estudio58bjj.com; public resolvers (1.1.1.1, 8.8.8.8, 9.9.9.9) answer correctly, so visitors are not affected.
- **Emails live, 2 Dec 2026:** pull request #6 (reply-to) merged by Claude; Vercel deploy of main succeeded. Jean added `RESEND_API_KEY`, `OWNER_EMAIL` and the Supabase custom SMTP (checked: on, `hola@estudio58bjj.com` / Estudio 58, smtp.resend.com:465, user `resend`, password stored). Claude pasted both bilingual templates into Supabase (Confirm sign up, Reset password; subjects with `.Data.lang`), confirmed after reload. Test: password reset for the test member on https://estudio58bjj.com/en/reset-password → Resend log **Delivered**, from "Estudio 58" <hola@estudio58bjj.com>, subject "Reset your Estudio 58 password". **Open:** (1) server emails (request, reply, waitlist, invite, welcome, payment failed) not yet tested live: they need a member action (send an Ask JLM request with the test member, reply as admin). (2) Spanish template not yet seen live (the test member's language is English: switch it to ES in My account and repeat a reset). (3) Resend insight: the reset/confirm button links to wmsiztzwstbtdspbzali.supabase.co, not the sending domain (deliverability). Fix later with a `/auth/confirm` route using `{{ .TokenHash }}` (verifyOtp) so links stay on estudio58bjj.com, or a Supabase custom domain (paid). (4) A Cloudflare Workers project `estudio58-test` builds and deploys every push to main (GitHub check "Workers Builds"): a second copy of the site whose /api cannot work. Delete it in Cloudflare → Workers & Pages unless Jean wants it. (5) Resend click/open tracking needs a tracking subdomain, so it is effectively off.
- **Email bugs found and fixed, 2 Dec 2026 (evening):** a real Ask JLM request from the test member sent no email. Two causes: (1) the server role had no SELECT/INSERT/DELETE on `email_log` (the table was created after the 27 Nov grants), so the send-once claim failed silently: fixed with migration `20261202_email_log_grants.sql` (applied); (2) Vercel `OWNER_EMAIL` contained the Resend "supabase" API key instead of an address, so Resend answered 422: set to the admin inbox (Config) and production redeployed. **Retest passed end to end** (browser → /api/notify → Resend): member got "Hemos recibido tu solicitud de Ask JLM" (reply-to = owner), owner got "New Ask JLM request: private lesson / seminar" (reply-to = member), and the Spanish reset "Restablece tu contraseña de Estudio 58" was delivered. Test member language is now Español; two test requests ("Prueba de correo", "Prueba de correo 2") to delete before launch. **Jean to do:** (a) the "supabase" Resend key was saved as a readable value, so replace it: Resend → API Keys → create `supabase-2` (Sending access) → Supabase → Authentication → Emails → SMTP Settings → paste as Password → Save → then delete the old `supabase` key in Resend; (b) `RESEND_API_KEY` in Vercel is a Config (readable) variable: delete it and add it again as **Secret** (same `estudio58-site` key, or a new one), then redeploy; (c) reply test: log in as admin, reply to "Prueba de correo 2" → member should get "Jean ha respondido a tu solicitud".
- **Status at end of 2 Dec 2026 (Claude, unattended):** pull request #7 merged and live (`.env.example`, `.gitignore`, Stripe webhook label, `email_log` grants migration, three stale top-level copies removed); live check: Stripe webhook answers `bad_signature` to unsigned messages, /api/health all yes. Downloads cleaned: 18 old upload/fix folders, the GitHub CLI download and an old Mux key file moved to the Trash (folder `estudio58-clutter-2026-12-02`); only `Downloads/estudio58` remains for the project. **Found:** the Cloudflare Workers project serves a public copy at https://estudio58-test.maltesejl.workers.dev with no server functions (/api returns the page): delete it (Cloudflare → Workers & Pages → estudio58-test → Settings → Delete) unless wanted. **Not done on purpose:** keeping email links on estudio58bjj.com (needs a `/auth/confirm` route with `verifyOtp` + template change; must be tested by clicking real emails, so do it together). **Jean, next session, in order:** (1) replace the two readable Resend keys (supabase-2 into Supabase SMTP, estudio58-site-2 as a Secret `RESEND_API_KEY`, redeploy, delete old keys); (2) admin reply test on "Prueba de correo 2"; (3) decide on the Workers copy; (4) remaining Stripe tests (plan switch/cancel, €17.99 question, failed payment 4000 0000 0000 0341: this also tests the welcome and payment-failed emails); (5) rename Stripe account/descriptor from "Instagram"; (6) content upload, delete test video/requests/accounts; (7) legal review; (8) Stripe live switch; (9) Supabase paid plan (leaked-password protection, backups).
- **4 Dec 2026:** new Resend keys confirmed in use (supabase-2 sent a reset, estudio58-site-2 sent the request emails, all delivered); `RESEND_API_KEY` is a Secret; old `supabase` and `estudio58-site` keys **deleted** by Claude (Jean's OK). Cloudflare Worker `estudio58-test` (public copy at estudio58-test.maltesejl.workers.dev) **deleted** (now 404); estudio58bjj.com and the vercel.app address still 200. The GitHub check "Workers Builds" may still appear until the Cloudflare GitHub app is removed from the repo (GitHub → Settings → Integrations → Applications), harmless. Stripe: dashboard name is now "Estudio58"; statement descriptor is "JEAN MALTESE" (prefix "JEAN M") and the public business name is empty: set Public business name = Estudio 58 and, if wanted, statement descriptor = ESTUDIO 58 (Stripe → Settings → Public details). Test member was correctly refused /admin. Third test request "Prueba de clave nueva" to delete before launch. Admin reply test **passed**: Claude replied to "Prueba de correo 2" from the admin inbox → member got "Jean ha respondido a tu solicitud" (Spanish), delivered. Gmail check (read only): all 8 Estudio 58 emails sit in the inbox ("Recibidos"), none in spam, text correct in EN and ES. Emails still untested live: welcome, payment failed (both come with the remaining Stripe tests), waitlist and invite (need a full Coaching plan, or temporarily setting Coaching places to 0 in Site settings).
- **4 Dec 2026 (afternoon), Stripe tests + fixes:** Test 1 paid €17.99 question PASSED (webhook → paid request, both emails). Test 2 plan switch Academy → Review in the portal PASSED (welcome email sent; it followed the member's language at that moment). Test 3 could not run: the portal deliberately offers only Academy/Review (owner decision 29 Nov), so there was no way to reach Coaching, and Stripe Link was added instead of the test card. Test 4 cancel at period end PASSED (site shows cancel_at_period_end). **Gap found and fixed (pull request #9, merged, live):** existing Academy/Review members had NO way to move up to Coaching (checkout refused them, portal doesn't list Coaching). New: Membership page shows "Upgrade to Coaching" for them → confirm box → `/api/checkout` with `upgrade: true` (`api/_lib/upgrade.ts`): checks places, releases a pending portal downgrade, charges the prorated difference now (`proration_behavior: always_invoice`, `payment_behavior: pending_if_incomplete`, so a declined card changes nothing), undoes a pending cancellation. **Vercel Hobby allows max 12 server functions; the project is at 12**, so new endpoints must go inside an existing function or need the Pro plan. Also: one-off payment closes the member's earlier unpaid payment pages (double click = two pages seen in the logs). **Email links fixed:** new page `/:lang/auth/confirm` (verifyOtp with token_hash); both Supabase templates now link to `{{ .SiteURL }}/<lang>/auth/confirm?token_hash=…&type=…&next={{ .RedirectTo }}` (pasted and confirmed). Tested live: reset email button → estudio58bjj.com/en/auth/confirm → "Choose a new password" form (password not changed). Invalid link shows a clear error. Sign-up confirmation uses the same page (type=signup) but was not tested live (needs a new account). **Still to test (Jean):** (a) failed payment: My account → Manage subscription → add card 4000 0000 0000 0341 (Card, not Link) and make it default → Membership → Upgrade to Coaching → expect "card declined", plan stays Review, "payment failed" email; (b) a successful upgrade with a working card (4242…) → plan becomes Coaching, cancellation undone; (c) a sign-up with a new address to see the confirmation link. Test member is currently Review with cancel at period end.
- **5 Dec 2026, Stripe tests finished:** (A) failed upgrade with card 0341: charge €28.44 declined, plan stayed Review, cancellation unchanged, "payment failed" email delivered; Stripe then **voided** that invoice (no later surprise charge). (B) successful upgrade with 4242: plan Coaching, end-of-month cancellation undone, renewal date unchanged (29 Dec), charged €28.43 (difference for the 24 days left), Coaching places 1 of 10 used. Fixed today: (1) "Change plan" on Membership gave a 404 (in-app links with #section were matched as part of the page name; old bug since Phase 1) → router ignores #section (pull request #11); (2) signed-in members had no way to reach the Membership page (member menu has no Membership link; Manage subscription goes to Stripe) → My account shows "Upgrade to Coaching" (Academy/Review) or "See plans" (pull request #12). Follow-ups done the same day (pull request #13): a declined upgrade (invoice billing_reason `subscription_update`) now sends its own email `upgradeFailed` (EN/ES: nothing charged, plan unchanged, update card and press Upgrade again) instead of the renewal wording; failed renewals keep `paymentFailed`. Signed-in members (not admin) now have Membership in the desktop menu; on phones they reach it from Account (Upgrade to Coaching / See plans) and the footer.
- **TOMORROW: what is left to finish the project**
  - **Needs Jean (in this order):**
    1. ~~Mux signing key~~ (done 1 Dec, see step 0): Mux → Settings → Signing Keys → Generate key → Vercel `MUX_SIGNING_KEY_ID` and `MUX_SIGNING_KEY_PRIVATE` (check both appear in the list) → Redeploy. Then in Mux revoke unused tokens and delete unused signing keys.
    2. ~~Upload `estudio58-review-fixes-upload`~~ (done 1 Dec: pull request #5 merged; live check: /api/health shows only yes/no without login and full details for the admin; demo outbox hidden in real mode) (as a pull request this time, so Vercel checks it before it goes live).
    3. Real video test: in /admin upload a short real video (EN), publish it, then watch it with the test member account: plays, resume works, marked complete near the end.
    4. Remaining Stripe test-mode checks: switch plan and cancel in "Manage subscription"; one-off €17.99 question with an Academy account; failed payment with card 4000 0000 0000 0341.
    5. **Stripe account name:** the Stripe account is called "Instagram". Before going live, set the business name and the card statement descriptor to Estudio 58 (Stripe → Settings → Business), or members will see "Instagram" on their bank statement.
    0. **Mux rebuilt 1 Dec 2026:** the original Mux environment was deleted, so its access token stopped working (`/api/health` showed "the key was rejected"). A new environment, also named Estudio58 (id `edamsq`), is empty. Claude created its webhook at https://estudio58bjj.com/api/mux-webhook. Jean must create a new access token (Video Read and Write) and signing key there, and replace `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET`, `MUX_WEBHOOK_SECRET` and add `MUX_SIGNING_KEY_ID`, `MUX_SIGNING_KEY_PRIVATE` in Vercel, then redeploy. No videos were lost (none had been uploaded for real). **Done the same evening:** all five values in Vercel and redeployed; `/api/health` muxWorks yes. Real test passed: Jean uploaded a video in EN (76 s) and ES (111 s), both came back ready through the webhook and were published; Claude played both (signed token 200, no errors), progress saved (21 s) and the Spanish version resumed from it. Note: progress is stored per video, not per language, so switching language resumes at the same second even if the two files differ in length. Test video id 9c95cd52-… (title "Test"/"Prueba"): delete before launch.
    6. ~~Domain~~ **Done 1 Dec 2026:** estudio58bjj.com is live on Vercel (Cloudflare DNS: CNAME `@` and `www` → Vercel, both **DNS only / grey cloud**; www redirects 308 to estudio58bjj.com; SSL issued). Supabase Site URL = https://estudio58bjj.com and `https://estudio58bjj.com/**` added to redirect URLs (the vercel.app entries kept). The Stripe (test) and the Stripe test webhook stays on https://estudio58-test.vercel.app, which keeps working; create the live Stripe webhook on https://estudio58bjj.com/api/stripe-webhook at go-live (step 10). The Mux webhook is already on the new domain (see step 0).
    7. Phase 7 emails. **Done by Claude 1 Dec 2026:** Resend account (signed up with GitHub); domain estudio58bjj.com added, region Ireland (eu-west-1), click/open tracking off; DNS records added in Cloudflare by hand (no Resend access to Cloudflare): TXT `resend._domainkey` (DKIM), CNAME `send` → send.forge.rmta.net and CNAME `rsend` → rsend-euw1.forge.rmta.net (both DNS only), TXT `_dmarc` = `v=DMARC1; p=none;`. Receiving (MX) was **not** added, so nobody can receive mail at @estudio58bjj.com; emails now carry a reply-to (member emails → OWNER_EMAIL; notices to Jean → the member), upload `estudio58-email-replyto-upload`. Domain status: **Verified**. Vercel: `SITE_URL` = https://estudio58bjj.com and `EMAIL_FROM` = `Estudio 58 <hola@estudio58bjj.com>` added (Config, Production). Supabase minimum password length raised from 6 to 8. **Left for Jean:** (a) Resend → API Keys → Create (Sending access, domain estudio58bjj.com) → Vercel `RESEND_API_KEY` (Secret, Production); (b) Vercel `OWNER_EMAIL` = Jean's inbox (Config); (c) redeploy; (d) Supabase → Authentication → Emails → SMTP Settings → enable custom SMTP: host `smtp.resend.com`, port 465, username `resend`, password = a Resend API key, sender email `hola@estudio58bjj.com`, sender name `Estudio 58`; (e) then Claude pastes the two bilingual templates and tests every email (request, reply, waitlist, invite, welcome, payment failed, sign-up, password reset) in EN and ES.
    8. Content: upload the first batch of videos and courses; delete the test video, the test course and test accounts before launch.
    9. Legal: have the terms, privacy policy and IP notice reviewed; list Supabase, Stripe, Mux, Resend and Vercel as processors in the privacy policy; confirm ownership is personal (not a company).
    10. Go live with payments (only when approved): live Stripe keys, a live webhook, the live customer portal settings (repeat the test-mode configuration), then press Save in Site settings once so live prices are created.
    11. Supabase plan: on upgrade turn on leaked-password protection and daily backups; ~~check minimum password length is 8~~ (set to 8 on 1 Dec).
  - **Claude can do once those are in:** verify playback and the member player; test all emails; consider chunked/resumable uploads if very large video files fail to upload (one upload per file today); refresh the video token if a page stays open more than 4 hours (today the member reloads); decide with Jean whether private-lesson requests need a monthly cap (no limit today); optional: refuse the 11th Coaching place in the webhook to close the same-minute race.
