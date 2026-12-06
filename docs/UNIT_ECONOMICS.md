# StyleMuse launch economics — 6 December 2026
Prices and monthly quotas are sourced from app/lib/plan-catalog.ts. The user approved prices; Advanced quotas are provisional. Do not silently lower promised quotas or publish a live price without approval.
Paddle publishes standard pricing of 5% + US$0.50 per transaction and invites custom quotes for products below US$10. Actual account rate, exchange and tax treatment have not been confirmed. OpenAI image requests are token-priced (input and output); the configured default is gpt-image-2 with high quality unless the environment specifies medium. Actual usage varies. See https://www.paddle.com/pricing and https://developers.openai.com/api/docs/pricing and https://developers.openai.com/api/docs/guides/image-generation.
## Illustrative scenario, not actual supplier quote
Assume 20% consumption tax included, 5% of gross plus an illustrative EUR 0.50 per charge (USD/EUR conversion ignored), no refund or exchange fees. Net before service costs = gross / 1.20 − 0.05 × gross − 0.50. Annual net divided by 12.
| Tier | Gross/month | Annual gross | Approx net/month monthly billing | Approx net/month annual billing | Monthly analysis/image/chat |
|---|---:|---:|---:|---:|---|
| Starter | 1.99 | 19.90 | 1.06 | 1.26 | 1/1/3 |
| Pro | 7.99 | 79.90 | 5.76 | 5.17 | 30/8/100 |
| Advanced | 14.99 | 84.99 | 11.24 | 5.51 | 40/10/120 |
Annual Advanced adds only about EUR 0.33/month net versus annual Pro, yet has 2 extra image generations, 10 analyses and 20 messages each month. Incremental full-usage cost must fit that margin. It may cannibalize Pro. No price change made.
## Measure actual costs before launch
- Numeric server-only AI usage logging records feature/model/quality and available input/output token totals and modality breakdown; no photos, prompts, IDs or PII in these logs. Read actual model rates and calculate sample costs from usage, not assumptions. Validate output usage and provider invoice totals; account for requests that fail after processing.
- Determine actual provider fees, tax inclusion and conversion. Request Paddle's low-value pricing quote after eligibility response. Compare the marginal and full usage contribution against Vercel, Supabase, email, refunds, support, business taxes and marketing.
- Vercel Hobby is restricted to non-commercial personal use (https://vercel.com/docs/plans/hobby). Team API did not disclose plan; owner must verify dashboard and authorize any paid hosting before launch.
- No new AI calls were made for this work; no claim of profitability.
