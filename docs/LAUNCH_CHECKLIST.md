# StyleMuse beta release checklist

## Implemented in premium-checkout
- Verified email accounts, server-side secure cookies, renewal, sign-out and password recovery UI.
- Free/Premium monthly allowances and global daily AI limits, checked atomically before provider calls.
- AI photo analysis, automatic image preview, styling instructions, chat, local and private cloud look galleries.
- Sandbox Stripe customer mapping, serialized checkout creation, provider-verified subscription status, and hosted billing portal.
- Responsive layout, common controls in 15 languages, complete pricing copy in English, German and Serbian, privacy information, robots and sitemap.
- Isolated integration tests with mock providers in GitHub Actions. No production credentials are used by CI.

## Release verification
- [ ] Latest commit passes Vercel preview build and GitHub mock integration workflow.
- [ ] Preview health endpoint confirms all provider integrations available.
- [ ] Configure exact authorized Supabase redirect URLs for preview and production, including /account and /account/reset.
- [ ] Verify email confirmation, password recovery and sign-out using a real test email. Configure a production SMTP service before onboarding external customers.
- [ ] Test one real analysis and image preview on an authorized photo using existing AI credits; verify visual quality and response times on Android and iOS.
- [ ] Complete Stripe-hosted test checkout with Stripe test payment details. Verify Premium status, quota, private gallery, cancellation, failed payment behavior, and no duplicate subscriptions.
- [ ] Verify gallery isolation with two distinct test accounts. Review data retention, deletion and account export/deletion processes.
- [ ] Review remaining translations and accessibility on physical mobile devices.

## Before commercial launch
- [ ] Confirm legal business identity, jurisdiction, merchant eligibility and tax treatment; obtain approved privacy policy, terms, cancellation/refund policy and contact details.
- [ ] Confirm commercial hosting plan and operating budget. Check API costs against actual usage and proposed EUR 7.99 price; set provider budget alerts.
- [ ] Configure Stripe live account only after explicit owner authorization and successful sandbox testing. Use approved tax/Managed Payments setup as applicable; do not copy test keys into production.
- [ ] Implement and verify production entitlement and billing lifecycle (live keys are intentionally disabled by current code).
- [ ] Review dependency security, operational monitoring, backup/recovery, abuse prevention and customer support.
- [ ] Stage production release, test the exact production build, then publish to getstylemuse.app only after release checks pass.

Do not treat a successful build, mock test, or health probe as proof that a real payment, email or AI generation has completed. Never commit credentials or include them in logs. The public main deployment has not been changed by this beta branch.
