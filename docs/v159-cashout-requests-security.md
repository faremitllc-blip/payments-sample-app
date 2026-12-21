# v159: cash-out, payment requests, security, gasless

Run `supabase/add-v159.sql` once in the Supabase SQL editor.

## Vercel environment variables (all optional until you want the feature)
| Name | What it does |
|---|---|
| `CASHOUT_TREASURY_ADDRESS` | Your wallet address (same network as customer wallets) that receives USDC for cash-outs. Cash-out stays closed until this is set. |
| `CASHOUT_OPS_KEY` | A long random phrase (16+ characters) that counter staff type on `/ops/cashout`. |
| `CASHOUT_MIN_USDC` / `CASHOUT_MAX_USDC` | Per cash-out limits (default 5 and 500). |
| `CASHOUT_FEE_PERCENT` / `CASHOUT_FEE_MIN_USDC` | Fee (default none). |
| `GAS_SPONSORED` | Set to `1` after you switch on Circle Gas Station for your wallets, so the app says "Covered by Mondo". |
| `RECOVERY_DELAY_HOURS` | Waiting time before a guardian recovery can finish (default 48). |

## How cash-out works
1. Verified customer enters amount, partner (DMT, DBI or East Africa Bank), country, and the full name of the person collecting.
2. Mondo moves the USDC to the treasury wallet and shows a code like `MD7K-3QX9`.
3. At the counter, staff open `/ops/cashout`, look up the code, check the ID name, pay the cash and press "Mark paid".
4. Cancel before collection: customer asks, your team returns the USDC and presses "Mark refunded".
Settlement with Dahabshiil (how they get the USDC value back) is a business arrangement, not code.

## Passkeys and recovery
Passkeys confirm sends and cash-outs. Loosening any protection also needs the passkey. Guardians (2 of N) can approve a passkey reset, which only completes after the waiting time.
