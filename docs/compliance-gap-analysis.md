# Mondo against the "Remitly-like app" checklist

Source: SDK.finance, "How to build a Remitly-like money transfer app" (a vendor article, so treat its cost and timeline claims as marketing). Its core points: a nine-step transaction flow, ten feature groups, six architecture layers, and licensing and partner choices. This file checks Mondo against each.

Status: **Done** (in the product), **Added** (built in v151), **Partial**, **Missing - code**, **Missing - not code** (needs a licence, a contract or a legal decision).

## The nine-step flow

| # | Step | Status | What exists, and what is needed |
|---|------|--------|----------------------------------|
| 1 | Create and verify sender | Partial → Added | Supabase sign-up, Bridge identity check for bank accounts. Sending USDC did not depend on verification. **Added:** limits by identity level (basic and verified). Still needed: a verification gate for larger amounts, and re-verification rules. |
| 2 | Capture recipient, apply corridor rules | Partial → Added | Only a typed wallet address. **Added:** saved recipients (address book). Missing - not code: corridor fields for bank accounts, mobile wallets and cash pickup need a payout partner. |
| 3 | Rate, fee and delivery estimate | Partial | Reference rates page (Frankfurter). No binding quote with an expiry window. **Added:** expected arrival and tracking lines in the review step. Needed once there is a local payout: a quote with rate, fee and expiry. |
| 4 | Funding and payout methods | Partial | Funding: open banking (EUR), ACH, card, virtual bank accounts. Payout: USDC wallet only. Missing - not code: local payout (bank, mobile money, cash) and the contract that goes with it. |
| 5 | Authorize or collect funds | Done | Providers collect and confirm payments. Card data stays with the provider. |
| 6 | Fraud, AML and sanctions checks | Missing → Added (part) | **Added:** sanctions screening of destination addresses (needs `SANCTIONS_API_KEY`; a manual blocklist works without it), daily and 30-day limits, audit trail. Still missing - code: velocity and structuring rules, review queue for held payments, travel-rule data. Missing - not code: AML programme, compliance officer, suspicious activity reporting. |
| 7 | Record in ledger, route to payout | Partial | Circle holds balances; `currency_pockets` tracks set-aside amounts. **Added:** append-only audit log of sends, blocks and failures. There is no double-entry ledger. |
| 8 | Confirm delivery, update sender | Partial | Activity page shows status. No email, SMS or push messages. Only one webhook (card). Needed: delivery emails and Circle transfer webhooks. |
| 9 | Reconcile partner reports, settle | Missing - code | No daily comparison of Mondo records with Circle, Bridge and bank-provider statements. Needed before real volume. |

## The ten feature groups

1. Onboarding and KYC with risk tiers: **Partial → Added** (tiers by limits).
2. Recipient management: **Added** (saved recipients). Corridor-specific fields: missing - not code.
3. Quotes, FX, fees, limits: **Partial → Added** (limits). Binding quotes: missing.
4. Funding methods: **Done** (several).
5. Payouts and routing: **Missing - not code** (single route, USDC wallet).
6. Lifecycle and tracking: **Partial**.
7. Ledger, settlement, reconciliation: **Partial**.
8. Fraud, AML, sanctions: **Partial → Added** (see step 6).
9. Treasury and prefunding: **Missing - not code** (relies on Circle and Bridge).
10. Localisation, notifications, support, cancel and refund: **Partial.** Terms and privacy pages exist. **Added:** limits, safety checks and complaints paragraph in the Terms. Missing: notifications, a refund and cancellation path, a support inbox.

## Architecture and failure modes

| Item | Status |
|------|--------|
| Idempotency (duplicate payment protection) | **Done** (`requestId` on transfers) |
| Rate limiting | **Done** |
| Immutable audit trail | **Added** (database trigger blocks edits and deletes) |
| Encryption in transit and at rest, access control | **Done** via Vercel, Supabase (row level security on, no browser access) |
| Card tokenisation, PCI scope | **Done** (card data handled by the card provider) |
| Two-factor sign-in | **Missing - code** |
| Monitoring and alerts on failures | **Missing - code** |
| Tested backups and disaster recovery | **Check** Supabase backup plan and run a restore test |
| Stale quotes, partner timeouts, underfunded corridors | Not applicable until local payouts exist |
| Sanctions holds | **Added** (block and log) |
| Reconciliation breaks | **Missing - code** |

## Licensing and partners (the biggest gap, and not a code problem)

The article's main warning: outsourcing does not transfer regulatory responsibility. Decide, with a lawyer, which company is the regulated party for each service.

- Today Mondo works through partners (Bridge for bank accounts, Circle for wallets, Salt Edge, finAPI, TrueLayer, OwlPay and getMondo for pay-ins). The Terms say so. Confirm in writing which of them carries which licence, and that Mondo's own activity (sending money for customers) is covered by their licence or by one of your own.
- In the US a money transmitter generally needs FinCEN registration and state licences, or a licensed partner. In the UK and EU, a payment or e-money institution licence, or an agent or partner arrangement.
- Needed documents: AML and sanctions policy, a named compliance officer, staff training, an independent review, complaints procedure, safeguarding arrangements, consumer disclosures before payment (fees, rate, what the recipient gets, cancellation and error rights), a data protection record.
- Contracts: payout partners (for example mobile money in Kenya, or a partner such as Dahabshiil International), a safeguarding bank, a sanctions and KYC provider.

## What changed in v151

- `supabase/add-compliance.sql` (run once): append-only `audit_log`, and `recipients`.
- `server/utils/compliance.ts`: limits, sanctions screening, audit.
- `server/api/transfer.post.ts`: screens, applies limits, writes the audit trail.
- `server/api/limits.get.ts`, `recipients.get.ts`, `recipients.post.ts`, `recipients/remove.post.ts`.
- `pages/send.vue`: limit bar, saved recipients, save option, fuller review step.
- `pages/terms.vue`: limits, safety checks and complaints paragraph.

Settings to add in Vercel (all optional; defaults are small):

| Setting | Default | Meaning |
|---------|---------|---------|
| `LIMIT_DAILY_BASIC_USDC` | 50 | Daily limit, not yet verified |
| `LIMIT_MONTHLY_BASIC_USDC` | 150 | 30-day limit, not yet verified |
| `LIMIT_DAILY_VERIFIED_USDC` | 500 | Daily limit, verified |
| `LIMIT_MONTHLY_VERIFIED_USDC` | 2000 | 30-day limit, verified |
| `ANCHAIN_API_KEY` | none | AnChain.AI key (free key at anchain.ai/data). Preferred provider when set. An unanswered or unreadable check stops the transfer |
| `ANCHAIN_BLOCK_SCORE` | 80 | AnChain risk score at or above which a transfer is blocked |
| `ANCHAIN_FLAG_SCORE` | 51 | Score at or above which a transfer is allowed but flagged in the audit trail |
| `SANCTIONS_API_KEY` | none | Free Chainalysis sanctions API key. Used only if no AnChain key is set |
| `BLOCKED_ADDRESSES` | none | Comma-separated wallet addresses to refuse |

These defaults are placeholders. Your compliance programme must set the real limits.

## Suggested next steps, in order

1. Run `add-compliance.sql`, set the limits, get a Chainalysis key.
2. Talk to a financial regulatory lawyer about the licensing model before scaling past test amounts.
3. Delivery and status emails, and Circle webhooks.
4. Daily reconciliation job.
5. Two-factor sign-in.
6. A local payout partner and, with it, binding quotes with an expiry.
