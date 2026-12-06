# StyleMuse release record — 5 December 2026

## Tested baseline
- Vercel actual-service smoke: deployment dpl_DRyNCfnWr6bad3XgmENgYwBjVMnY, commit edaa0359b3d7d2cb3452d34ecdadfa9c6b8a5946, READY. Verified actual Supabase login, actual AI analysis and image generation using an original synthetic illustration, real quota enforcement, Stripe sandbox hosted Checkout session creation and reuse, separate API sandbox subscription and Premium entitlement, private gallery upload/read/delete, anonymous denial, export, billing portal, and cleanup.
- GitHub Actions run 47450835007: HTTPS mobile Chromium (Pixel 7 emulation) and mocked API checks passed. Run 47451648614 also passed after compressed photo storage and before/after slider were added.
- Database RLS verified; anonymous and authenticated roles have no direct access to private usage, billing, looks, or erasure requests. Service role is server-only.
- Draft release PR: https://github.com/smileslime2282/StyleMuse/pull/1
- Last verified hosted mobile baseline: https://stylemuse-public-mvp-fixed-lve5w3ung-stylemuse.vercel.app
- Stable preview: https://stylemuse-public-mvp-fixed-git-premium-checkout-stylemuse.vercel.app

## Latest source additions
- More reliable cross-browser photo compression; smaller local gallery storage.
- Optional automatic try-on; alternate style selection and before/after slider; additional images consume credits.
- Pricing copy in all 15 supported languages, with localized test and live billing disclosures. Some secondary interface and legal text still need translation and native-speaker review.
- Clear browser looks, remove all cloud looks, and verified account deletion request/withdrawal controls. Request status is not completed erasure.
- Actual preview-only Auth confirmation/password-recovery test passed on commit `4786e16c827fdc5ec0ee18b163adb84fb04a9367` (deployment `dpl_Dp7zuHRbQjCJsELhUqDDBr3tU5Uq`). It generated isolated test tokens and verified confirmation, login, refresh, password recovery, old-password rejection, logout and cleanup. It did not send emails or test browser redirects.
- New GitHub commits may be ahead of the hosted preview until the deployment limit resets. Check the exact latest commit and new CI results before deployment.

## Release verification
- [ ] Latest exact commit passes GitHub Actions and Vercel preview build.
- [x] Actual provider integration smoke on tested baseline.
- [x] Mobile browser test with isolated mock providers on tested baseline.
- [x] Actual Auth token confirmation/recovery smoke on commit 4786e16: isolated preview only; not part of the normal build command.
- [ ] Configure production email delivery and exact redirect URLs.
- [ ] Real hosted Checkout payment completion using official Stripe test details; test cancellation and failed-payment behavior. Existing smoke tested Checkout session creation and a separate API-created sandbox subscription, not hosted payment completion.
- [ ] Verify on physical Android and iOS, including real portrait quality, visual comparison alignment and speed.
- [ ] Review remaining translations and accessibility.
- [ ] Establish owner-operated deletion request review and support process; confirm data retention, storage removal and billing record requirements before erasure.

## Owner setup, after free deployment limit resets
1. Auth URL configuration: https://supabase.com/dashboard/project/tioftqpyevxiayhggdso/auth/url-configuration . Site URL should be https://getstylemuse.app once the public production account pages are ready. Add exact authorized URLs for https://getstylemuse.app/account, https://getstylemuse.app/account/reset, https://www.getstylemuse.app/account, https://www.getstylemuse.app/account/reset, and the stable preview's /account and /account/reset paths. Do not allow arbitrary external redirect hosts.
2. SMTP: https://supabase.com/docs/guides/auth/auth-smtp . Default Supabase mail is restricted to project team members, so public onboarding requires a verified sender and custom SMTP provider. Keep secrets in provider dashboard, not chat or GitHub. Test both email confirmation and recovery end-to-end.
3. Vercel: https://vercel.com/pricing . Hobby is non-commercial; approve eligible commercial hosting and a budget before selling. Use consolidated commits to conserve deployment quota.
4. Stripe: keep Sandbox until the owner approves actual billing. Verify product eligibility, legal merchant identity and jurisdiction, tax treatment, and correct tax-inclusive live price. The source includes a guarded live Managed Payments path, not a verified live integration.
5. Confirm final legal identity, contact details, privacy policy, terms, cancellation/refund policy and any applicable registrations. Do not invent identity or address.
6. Review provider API billing and set budget alerts. Proposed EUR 1.99/month Starter (1 analysis, 1 image, 3 chat messages) and EUR 7.99/month Premium (30/8/100); no AI credits without a plan; global daily 100/20/200. These are count limits, not fixed monetary guarantees. Verify actual model usage costs (https://developers.openai.com/api/docs/pricing) and margins before accepting customers.
7. Stage exact production build, verify production environment and account/email routes; publish getstylemuse.app only after release gates pass. Do not enable live billing without explicit owner approval.

## Privacy request operator workflow (not automated deletion)
- Read pending `public.sm_privacy_requests` rows in the Supabase dashboard; requests are environment-specific and may be withdrawn while pending.
- Verify request ownership, move to reviewing only after review begins, contact the user through the approved support process, and check both preview and production data because auth identity is shared.
- Check active subscriptions and open checkout sessions; ensure cancellation and legally required records are handled appropriately before account deletion. Do not charge or refund without authorization.
- Delete all applicable private images via Storage API before deleting the auth account. Never delete storage object rows directly. Revoke sessions and verify data is removed; review lawful retention of payment records and usage data. Browser-only data must be cleared on the device.
- Document the disposition securely and communicate the outcome. A request submission alone does not erase the account. Establish processing deadlines and contacts under the applicable law.

The main production domain remains unchanged; the old public deployment does not inherit the new server-side quota protection. Do not represent a successful build, mock test or smoke test as evidence of actual email delivery, a real payment, or real-world hairstyle accuracy. Never commit credentials or expose tokens in logs.

## 5 December — latest verification and launch preparation
- Commit `7a74db4d290d506c33ef18d3aa04aeb5211d31f3`: GitHub Actions run 47570447395 passed; Vercel deployment dpl_HbdhzyzZ7121Qmqo4t1oRbbP5d3D is READY. Hosted `/api/health` returned true for all nine provider checks and false for live billing. These health checks are not a full real-user payment or email delivery test.
- Supabase security advisor: server-only tables have RLS enabled without public policies intentionally. Leaked-password protection is disabled; review Supabase plan availability before activating. Do not grant public access to these tables.
- Latest source adds visible credits before AI requests, blocks unpaid and exhausted accounts in the studio, refreshes remaining credits after requests, and handles expired email-link errors. Verify the new exact commit in CI before release.
- SMTP provider, legal merchant identity, commercial hosting approval, and actual payment and physical-device tests remain launch gates. No live charges or production promotion are authorized by a successful build alone.

## 6 December — provider regression investigation
- Commit `4786e16c827fdc5ec0ee18b163adb84fb04a9367` passed GitHub Actions run 47571079669 and preview deployment dpl_foqz28V9K426zFTYHnU6BTX3FYUS. The actual provider smoke on dpl_CPufYKdqMBuy5jxwDkes9dPmxfnN passed all service health checks and actual login, then failed at sandbox hosted checkout HTTP 502; isolated cleanup passed. The latest actual AI image generation was not reached. Do not mark the commercial release ready.
- Added non-sensitive, stage-only checkout diagnostics and a portrait dimension assertion to the explicit smoke test; rerun in sandbox before releasing.

## 6 December — support contact and final provider results
- Owner supplied getstylemuse@gmail.com as the StyleMuse contact address. Added to studio, account, pricing and privacy notice; mailbox delivery and ownership not independently tested. Public production remains unchanged.
- Actual provider test on commit e2bd09daa5e7ef5d92a3696cb4839b90b5982a45 (deployment dpl_5rsefHSXJkFs259BQLDMMjRK1GH9) verified real AI portrait 1024x1536, quota, private gallery, test subscription and portal; hosted Checkout rejected with Stripe HTTP 400, invalid_request_error, tax category. Do not enable live billing.
- Recommended next: create Resend account with business contact email, verify sending domain, connect Supabase via https://supabase.com/partners/resend, configure exact auth redirect URLs, and test email confirmation/recovery with actual inbox. Do not store credentials in GitHub or share them in chat.

## 6 December — email delivery and pricing update
- Owner verified mail.getstylemuse.app on Resend in Ireland; configured Supabase SMTP via the official integration with sender team@mail.getstylemuse.app. The owner reported receiving an actual signup confirmation email. Confirm-link navigation and real password recovery delivery still need testing. Existing redirect allowlist contains the two production hosts and stable preview account/reset paths.
- Starter changed from EUR 2.00 to EUR 1.99/month by owner request. New tax-inclusive Stripe sandbox recurring price: price_1UjhsH93G5IAnBrzUGVGoPJJ. Premium remains EUR 7.99/month. No live price or billing switch changed. Prior hosted Checkout tax error remains an independent release blocker.

- Exact price commit a76a47c01d94c1ed33231ef2277421b79934be31 passed CI 47670496167 and hosted preview dpl_4qwyB3g9RPp73h95vYHSSbgrJQTZ. All nine health probes true; live billing disabled. Added opt-in checkout-only test to isolate Stripe regression without consuming additional AI credits. The test only runs with standard Stripe sandbox preview keys.

- Checkout-only investigation identified the actual Stripe sandbox error: Managed Payments was enabled by account default, and the product lacked an eligible product tax code. Standard sandbox Checkout now explicitly opts out per session; the guarded live Managed Payments path still opts in and remains disabled. No product tax classification or real tax/account setting changed. Retest exact code before release.

## 6 December — Paddle sandbox migration preparation
- Owner supplied sandbox Starter price pri_01m963mx9qr9ezn2w9svcynr3m (EUR 1.99) and Premium price pri_01m9646zxkrcpft7yzpj30mer2 (EUR 7.99). Server-side preview-only catalog verification is prepared at /api/paddle/health. It checks active prices, exact EUR minor-unit amounts, monthly recurrence, inclusive tax, quantity 1 and no trial; no secrets or provider records are returned. Existing Stripe flows remain unchanged. No Paddle checkout is enabled.
- Next: create least-privilege sandbox API key (initially price read; for full integration customer read/write, transaction read/write, subscription read, customer portal session write) and enter it directly in Vercel Preview environment variable PADDLE_API_KEY. Never share secret keys in chat or commit them. Create separate sandbox client token and webhook destination during checkout/entitlement implementation. Verify server-created transaction ownership, webhook authenticity, renewal/cancellation and duplicate checkout before switching provider. Live onboarding, merchant eligibility and commercial hosting remain separate gates.
- References: https://developer.paddle.com/api-reference/about/permissions/ and https://developer.paddle.com/build/go-live-checklist/.

## Paddle preview notification inbox
- Verified actual sandbox catalog via /api/paddle/health: both prices valid. Added preview-only /api/paddle/webhook with timestamp and raw-body HMAC verification, idempotent minimal event receipt storage in sm_paddle_preview_events (RLS enabled, service-role only), and no subscription/credit changes. PADDLE_WEBHOOK_SECRET must be set as sensitive Preview-only. Full checkout, entitlement reconciliation, receipt lifecycle cleanup and browser end-to-end testing remain disabled/pending. Vercel Preview is protected; configure an authorized automation bypass for Paddle without exposing secrets or weakening all preview protection. Never use a production URL for sandbox notifications.

## Three-tier Paddle sandbox pricing
- Preview-only pricing uses @paddle/paddle-js, explicit PADDLE_ENVIRONMENT=sandbox and test_ token; country from Vercel header, omitted when unavailable; displays Paddle formattedTotals.total for each exact price and checks billing interval. Checkout uses one-page overlay and /welcome success URL. Existing Starter monthly and Premium monthly (displayed as Pro) are configured. Missing yearly and Advanced price IDs intentionally fail closed. No entitlements are granted by redirect or client events. Need catalog write permissions/owner-approved amounts for four missing price IDs; confirm Advanced benefits. Set default payment link to https://stylemuse-public-mvp-fixed-git-premium-checkout-stylemuse.vercel.app/checkout/paddle in sandbox, or an owner-controlled preview custom domain pointing to the same route. Payment methods, tax and balance settings untouched; review in Paddle dashboard. Sandbox browser completion and webhook receipt remain release gates. Production remains unchanged.

## Owner-approved pricing — 6 December 2026
- Starter EUR 1.99/month and 19.90/year; Pro EUR 7.99/month and 79.90/year; Advanced EUR 14.99/month and 149.90/year. Tax-inclusive base prices, quantity 1, no trial. Existing two monthly prices preserved. Four new sandbox price IDs remain pending catalog creation; Advanced benefits and server-side fulfillment remain pending. The server verifies each configured price's exact approved amount, active status, currency, billing interval, internal tax, quantity and absence of trial before exposing it to Paddle.js. /api/paddle/catalog returns only readiness booleans. Display remains exclusively Paddle formatted totals, never these raw amounts. No live/account-wide changes.

- Owner correction: Advanced yearly price is EUR 84.99 (price pri_01m969hq9ym3er0cfkb7xzgqt0), superseding EUR 149.90. Updated server-side catalog validation to 8499 minor units. No other prices or account settings changed.

## Checkout launch fix
- Guest checkout previously passed customer.address without an email or id when Vercel resolved a country. Paddle rejects this object (https://developer.paddle.com/build/checkout/prefill-checkout-properties/). Guest now omits customer entirely; signed-in user retains verified email and optional country. PricePreview still uses detected country. Checkout error event displays a sanitized provider code, never customer data. Browser checkout completion still requires sandbox verification.

## Paddle account-bound checkout and fulfillment gate
- New private sandbox-only customer/checkout tables, RLS and service-role access verified. A partial unique index reserves at most one checkout per user; reuse existing matching draft, close canceled attempts, keep uncertain requests locked. Signed-in checkout creates transaction server-side for a verified email and server-approved price ID. Guest test checkout remains unlinked. Never claim an existing subscription by email. Validate original transaction, associated customer, subscription, exact item and paid billing period; reject refunded/chargeback transactions conservatively. Portal session uses verified owned customer and only sandbox portal host. Stripe checkout blocked when Paddle preview is selected. Advanced provisional monthly quotas 40 analyses / 10 previews / 120 messages, within existing global ceilings; no unlimited AI. Explicit PADDLE_FULFILLMENT_ENABLED remains false/unset until real sandbox end-to-end verification and refund/renewal tests. Read-only settings status endpoint checks current permissions; no account settings changed. Production and live billing untouched. Manual support needed for uncertain reserved requests or legacy guest subscriptions. Current provider-side upgrades/downgrades intentionally fail closed until explicit reconciliation support is reviewed.

- Added separate isolated Paddle API test fixtures and verified-status welcome screen. Preserve Premium naming for existing Stripe-only test/production behavior. Explicit real Paddle smoke script creates one synthetic verified account and unpaid server-owned transaction, checks exact price, repeat protection, cancellation and synthetic signed receipt, then archives/deletes test records. Browser-hosted completion, actual Paddle webhook delivery and paid/renewed subscription validation remain separate release gates. No live charges.

## Pre-launch review pages — 6 December
Owner has emailed Paddle regarding eligibility as an unregistered individual, temporarily working in Germany. Receipt is not approval. Added draft terms, refunds, contact/cancellation, expanded privacy, footer navigation and three-tier proposed pricing (disabled purchase buttons), shared catalog used by price validation and quotas, legal canonical/sitemap entries. Sandbox stays provider-formatted only. Preview remains noindex. Fulfillment flag was enabled in preview following completed linked payment and activated subscription webhook; actual credit activation and renewal/refund lifecycle remain to be checked. Operator identity/address, country of establishment, registration/immigration/tax status, retention schedules, provider agreements, data transfers and mandatory consumer rights still require confirmation/review. No invented business identity; do not submit domain for approval until legal details and actual live catalog verified. Advanced annual 84.99 and provisional limits require cost review. Production unchanged. References: https://developer.paddle.com/build/go-live-checklist/ ; https://www.paddle.com/help/start/account-verification/what-is-domain-verification ; https://www.paddle.com/legal/refund-policy ; https://www.paddle.com/legal/buyer-terms ; https://commission.europa.eu/law/law-topic/data-protection/information-individuals_en .

## Additional release security checks
- Signed-in checkout only (no unlinked guest payments). Hold UI open until Paddle closes/completes/errors; refresh expired authenticated session through existing helper. Paid-period proof shared with read-only real sandbox audit checks exact ownership, active period, zero unpaid balance, captured positive payment and adjustment state; fail closed for unpaid, refunds, credits, disputes, expired or changed-price periods. Test mocks expanded. No existing subscription changed, no money charged, no AI calls in audit. Live stays disabled.

## Final paid sandbox audit and economics
- Read-only actual sandbox proof: one linked checkout, one completed transaction, one active subscription, one verified captured payment, one verified paid period, one actual completion receipt, zero failures. Code commit 01c840e94eae94a32c8a6afad9c7d67dcb83bd78 verified with isolated integration and mobile tests. No payment, modification or AI request was made in the audit.
- Added numeric AI usage telemetry (no personal content) and payment-proof renewal/ownership/expired-period tests. See docs/UNIT_ECONOMICS.md. Actual Paddle rate, model cost samples, Vercel plan, and legal operator details remain unconfirmed. Commercial launch disabled. Actual Paddle renewal/refund and portal clicks still need testing without altering owner's subscription. Production still uses older deployment; avoid granting public AI access before secure release. Do not use Sandbox credentials in live environment.

## Studio polish — 6 December
Structured AI plan schema and validated output, better hairstyle feasibility and hair-only edit prompts; JPEG dimensions checked before reserving credits; no quality downgrade or model change. Camera smoothing adapts to motion, caps landmark work at about 24 fps and suppresses large-angle overlays, with manual opacity. Instant in-flight locks prevent duplicate local clicks; copy salon request, local-language presets and key messages across 15 locales, mobile keyboard/log scrolling and reduced-motion support. Physical camera and new real AI outputs still need visual testing. No new paid AI request or campaign activated.

- Pricing control labels and plan allowances localized across all 15 studio locales, using persisted selected language. Some explanatory copy and legal policies remain English; no claim of full translation. Launch marketing scripts and captions prepared in docs/LAUNCH_MARKETING.md; no ads published or paid spend.

- CI regression caught an old four-byte fake JPEG fixture (now rejected correctly). Replaced it with the existing actual JPEG fixture and retained explicit malformed-photo rejection checks. No change to payment or credit policies.

## Studio refinement
- Added local advisory photo resolution/exposure checks (no upload, no face detection, no credit use); users may proceed after advisory warnings. Added direct custom hairstyle previews after analysis with the existing image quota and exact request; expanded short hairstyle presets. Added fine adjustment to the experimental hair overlay, track-ended and pagehide cleanup, and a camera start lock. Checkout now checks refreshed account sessions without requiring users to sign in again if the refresh token is still valid. Added localized labels for these features in all 15 interface languages. These are preview changes only; no real charge or new real AI call. Camera is still not full 360-degree reconstruction; physical-device validation remains pending.

## Studio performance, contextual chat and security
- Lazy-loaded LiveMirror component; vision models continue loading only after explicit camera start. Chat has optional recommendation text context (off by default and reset on new result), local conversation clearing, quick question prompts, bounded history, invalid input rejection before quota reservation and retryable draft recovery. New labels in 15 supported UI languages. Chat never sends the photo. Added API no-store and preview X-Robots-Tag protection; kept checkout-compatible CSP unchanged. Actual page load timings and real camera behavior still need physical-device measurements. No paid calls or production changes.
