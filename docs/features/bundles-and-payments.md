# Feature: Bundles and Mobile Money payments

**Status:** built and working in the Notch Pay sandbox (2026-12-22); live keys, a real webhook check and the
items under "Not built yet" are still to do
**Date:** 2026-12-21

## Built and checked on 2026-12-22

- **Seller:** "Get more space" on the dashboard opens a sheet (offer, MTN or Orange, number, Pay), then a
  "Check your phone" screen, then "Done: 5 more listings, valid until …". The limit line shows the new total
  and "Extra space until …". A bad number is refused in plain words before anything is sent.
- **Admin:** More > Bundles & payments (totals and the list of purchases) and three more numbers in Platform
  rules (listings, price, days).
- **Checked in a browser against the sandbox** with the fake MTN success number: the payment was created,
  the prompt "sent", the purchase settled by the app's own status check (no webhook was possible), the limit
  went from 10 to 15 and the admin list showed it as Paid. The database kept only the last three digits.
- **Real webhook (2026-12-22, through a temporary tunnel):** Notch Pay sent `payment.created`,
  `payment.processing` and `payment.complete` with header `x-notch-signature`; our HMAC-SHA256 check over the
  raw body with the hash key accepted them, and the reference is read from `data.reference`. A purchase
  settled to `paid` from the webhook alone, within 14 seconds, with no app open. The tunnel was stopped and the
  test rows removed afterwards.
- **Tests:** the limit rules, phone and operator checks, signature check, status decisions and webhook
  parsing run without a network (backend 94 tests, app 73 tests).
- **How a payment settles:** (1) the webhook, if Notch Pay can reach us, then a check with Notch Pay;
  (2) the app's status polling, which asks Notch Pay at most every 15 seconds while the seller waits;
  (3) the safety-net job every 30 seconds for purchases older than 2 minutes. All three end in the same
  step, so a bundle is added once.

### Not built yet

1. The "Paid but not added" list: a paid purchase and its bundle are the same row, so there is nothing
   to list. A confirmation with a wrong amount is logged for the team instead.
2. Failure cases seen from a real operator: the sandbox completed even the "insufficient funds" test
   number, so refused and failed payments are covered by the status decision tests only.
3. Live keys and a real small payment.

## The four packs (decided 2026-12-22)

A seller picks one of four packs. Bigger packs cost less per listing. All last the same number of days (30).

| Pack | Listings | Price | Saving | Per listing |
| --- | --- | --- | --- | --- |
| Small | 5 | 1,000 XAF | none | 200 XAF |
| Medium | 15 | 2,700 XAF | 10% | 180 XAF |
| Large | 30 | 4,800 XAF | 20% | 160 XAF |
| Cooperative | 60 | 8,400 XAF | 30% | 140 XAF |

- The packs replace the "any multiple of 5" stepper. Packs add up: a seller who needs 45 buys Medium and Large.
- The team changes the listings and the price of each pack in Platform rules. There are always four packs.
- The saving is **worked out**, never typed: the pack's price against the same number of listings at the Small
  pack's price, rounded down. So the app cannot show a discount that is not real.
- The server refuses packs that are not in growing order (listings and price), or where a bigger pack costs
  more per listing than a smaller one.
- The app sends the listings and the price the seller saw. If no pack matches them any more (the team changed the
  prices meanwhile), the purchase is refused with `price_changed` before any payment, and the app shows the new
  packs. The amount asked for always comes from the server's own table.
- Medium is selected when the sheet opens; the seller can pick any other pack.

Built and checked in the sandbox on 2026-12-22: the Large pack was paid (4,800 XAF, 30 listings added); a price
changed while the sheet was open was refused with no payment started; bad packs were refused in Platform rules.

## When a bundle ends (decided 2026-12-22)

- **Three days before the end** an Alerts line says when the extra space ends and how many live listings will be
  paused, with a "Get more space" button.
- **When it ends** (checked every minute, no grace period): if the seller has more **live** listings than the
  limit that is left, the **newest** ones above it are paused. Nothing is deleted. An Alerts line says how many.
- Only a bundle ending pauses listings. Lowering the free limit in Platform rules never does.
- These listings are marked `paused_for_space`, apart from listings the seller paused. **When a new bundle is
  paid**, they come back by themselves, oldest first, up to the new limit. A listing whose date has passed stays
  paused until the seller renews it. A listing that comes back after a long pause asks "still available?" at once.
- The seller may choose other listings: pause or delete a live one, then tap Resume on another. Resume and Renew
  are refused while every live place is used, and a listing the team approves then waits as `paused_for_space`.
- A running bundle shows as an "Extra space is active" line in Alerts.
- Like the other alerts, these lines are worked out from the data and not stored.

## Who needs it and why

Every seller gets **10 free listings with no time limit** (the number is set in Platform rules). A seller who
needs more can buy a **bundle** (one of the four packs above, from 1,000 XAF), paid with MTN MoMo or Orange Money.
The bundle is the only thing sold in the app. Buyers never pay through AgriDirect, and the app never touches
the payment for produce.

The packs and the 30 days are settings in Platform rules, not fixed in the code.

## The rules in plain words

- A seller's limit is **10 free + the listings of each bundle that is still valid**.
- One purchase is one pack. The price comes from the server's pack table, so the amount cannot be changed by the
  person paying.
- A seller can buy more than one bundle. Each one runs for its own 30 days from the moment the payment is
  confirmed, and each adds its listings while it runs.
- Buying again before a bundle ends starts a **new** 30-day bundle; it does not extend the old one.
- A bundle is added only after the payment is confirmed. A payment that is pending, failed, cancelled or
  expired adds nothing.
- The seller's own limit set by the team (the per-seller override) still wins over all of this.
- **The fee comes out of the pack price.** The seller pays exactly the price shown, nothing is added, and
  Notch Pay keeps its fee before paying AgriDirect (decided 2026-12-21). The app and the admin list show the
  price paid (gross). The amount AgriDirect receives after the fee is not known by the app; it is checked
  against Notch Pay's own statements.

## What the user does (step by step)

**Seller buys a bundle**

1. The seller reaches the limit (or taps "Get more" on the dashboard, or the free-listings-left line). A
   sheet shows the four packs.
2. The seller chooses a pack,
   then **MTN MoMo** or **Orange Money** (shown with their real logos), and types the number that will pay (a Cameroon number;
   the app checks it looks right before sending).
3. The seller taps **Pay 1,000 XAF**. The screen says "Check your phone and enter your PIN". It shows a
   waiting state for up to two minutes.
4. On the phone the seller approves the payment with their Mobile Money PIN. This step happens in the
   operator's own prompt, outside the app.
5. The screen changes to "Done: 5 more listings until 20 Jan". The dashboard count updates. An Alerts line
   confirms the same ("Your bundle is active until …").
6. If the seller closes the app after step 3, nothing is lost: the result still arrives by webhook, the bundle
   is added, and the Alerts line is there next time.

**Seller when a bundle is ending**

1. Three days before the end an Alerts line says "Your bundle ends on …". On the day it ends, the limit drops
   back by that bundle's listings. If the seller now has more live listings than the limit, the **newest listings above the limit
   are paused** (hidden from buyers, never deleted). The seller can pause others themselves, or buy another
   bundle, and the paused ones can be turned back on.

**Admin**

1. More > Bundles & payments lists every purchase: seller, date, amount, operator, status (confirmed, pending,
   failed, expired), and the end date. A line at the top shows the total confirmed and the number of active
   bundles. A short "Paid but not added" list (should always be empty) shows anything that needs attention.
2. The four packs (listings and price) and the number of days are changed in Platform rules.

## What is shown (screens, in English and French)

- Seller: the bundle sheet (offer, operator choice, phone, Pay button), the waiting screen, the success and
  failure screens, the dashboard line "You have N of M listings left (bundle until …)", Alerts lines for
  "Bundle active" and "Bundle ends soon", and the "paused because the bundle ended" note on a listing.
- Admin: the Bundles & payments list and totals.
- Failure messages in plain words for each case in the table below.

## How the payment works, step by step (the flow)

![The eight steps of a bundle payment between the seller's app, the AgriDirect API, Notch Pay and the seller's phone](img/bundle-payment-flow.svg)

The same flow as text (this version is easier to change):

```mermaid
sequenceDiagram
  autonumber
  participant S as Seller (app)
  participant A as AgriDirect API
  participant N as Notch Pay
  participant P as Seller's phone (MTN or Orange)
  S->>A: Buy a bundle (operator, phone), with the seller's sign-in token
  A->>A: Check the seller, the amount from Platform rules, and the phone format
  A->>A: Save a purchase with status "pending" and our own unique reference
  A->>N: POST /payments (amount, XAF, reference, customer)
  N-->>A: Payment created (status pending)
  A->>N: PUT /payments/{notch reference} (channel cm.mtn or cm.orange, phone)
  N-->>A: Accepted (status processing)
  A-->>S: "Check your phone" (purchase id)
  N->>P: Prompt to confirm with PIN
  P-->>N: Seller approves (or refuses, or does nothing)
  N->>A: Webhook payment.complete (signed)
  A->>A: Verify the signature, answer 200 at once, then check the payment with GET /payments/{notch reference}
  A->>A: Check amount and reference match, mark paid, create the bundle (30 days)
  A-->>N: 200 OK
  S->>A: Asks "how did it go?" every few seconds
  A-->>S: Confirmed: 5 more listings until 20 Jan
```

### The same steps, explained

1. **Start.** The seller's request carries the sign-in token, so the API knows who is buying. The price, the
   number of listings and the days come from **Platform rules on the server**, never from the app, so the
   amount cannot be changed by the person paying.
2. **Our own record first.** Before asking Notch Pay for anything, the API saves a purchase row with status
   `pending` and a unique reference of our own (for example `bndl_<uuid>`). This is what makes a repeated
   webhook harmless and what lets us find the payment later.
3. **Create, then process.** Notch Pay's flow has two calls. The first (`POST /payments`) creates the payment
   (it is `pending`) and returns Notch Pay's own reference (`trx.…`), which we store as `provider_ref`: the
   payment can only be looked up with that one, not with ours. The second (`PUT /payments/{provider_ref}`) names the channel (`cm.mtn` or `cm.orange`) and the phone, which sends the prompt to the
   customer's phone (the payment becomes `processing`).
4. **The seller approves on the phone.** This is the operator's own screen or USSD prompt. It takes about
   5 to 20 seconds for MTN and 10 to 30 for Orange according to the documentation. The app only shows a
   waiting screen; it never sees the PIN.
5. **The webhook is the answer.** Notch Pay calls our public endpoint with `payment.complete`,
   `payment.failed`, `payment.canceled` or `payment.expired`. The API **verifies the signature** (below)
   before it believes anything in the message.
6. **Double check, then add the bundle.** After the signature is valid, the API still asks Notch Pay for the
   payment (`GET /payments/{notch reference}`) and only continues if the status there is `complete`, the amount is
   exactly what we asked for and the reference is one of ours. Then, in one database transaction, it marks
   the purchase paid and creates the bundle with its start and end date.
7. **The app learns the result.** While the waiting screen is open the app asks the API for the purchase's
   status every few seconds. The API only reads our own database, so this is cheap. When the status changes
   the screen changes.
8. **Safety net.** A background job (the API already runs scheduled jobs with a lock) looks at purchases that
   are still `pending` after 2 minutes and asks Notch Pay for their status. So a missed or late webhook, or a
   slow network, never loses a paid bundle. Purchases still unpaid after 10 minutes become `expired`.

### Payment status of a purchase

```mermaid
stateDiagram-v2
  [*] --> pending: seller taps Pay
  pending --> processing: phone prompt sent
  processing --> paid: webhook or status check says complete
  processing --> failed: refused, no money, wrong number
  processing --> expired: nothing after 10 minutes
  pending --> expired: nothing after 10 minutes
  paid --> [*]: bundle created, valid 30 days
  failed --> [*]
  expired --> [*]
```

A purchase never goes backwards. A `paid` purchase is created exactly once, even if the webhook arrives
several times.

### How the webhook is made safe

- **Signature.** Notch Pay signs the message with HMAC-SHA256 and sends the result in the `X-Notch-Signature`
  header. The API computes the same value over the **raw request body, unchanged**, with the webhook hash key,
  and compares the two in constant time. A message that does not match is refused and logged, and nothing
  changes. (Parsing the JSON first and signing the result would break the check, so the raw bytes are kept.)
- **Repeats.** Notch Pay retries a webhook several times if we do not answer 200, so each event id is stored
  once; a repeated event is answered 200 and ignored.
- **Fast answer.** Notch Pay wants a 2xx within **5 seconds**. The endpoint stores the event, answers 200, and
  does the re-check against Notch Pay afterwards (in a background task); it never waits for the seller. If the
  re-check fails, the safety-net job tries again.
- **Never trust the message alone.** The status check in step 6 means a forged or out-of-date message cannot
  add a bundle.

### What can go wrong, and what the seller sees

| Case | What happens | What the seller sees |
| --- | --- | --- |
| Wrong or unregistered number | Notch Pay refuses at once | "This number is not registered for Mobile Money. Check it and try again." |
| Not enough money | Payment fails | "Not enough balance. Nothing was charged." |
| Seller refuses or ignores the prompt | Cancelled or expires | "The payment was not approved. Nothing was charged." with a Try again button |
| Phone off, no network | Times out | "We did not get an answer. If money left your account, it appears in Alerts within a few minutes; if not, try again." |
| App closed during payment | Webhook still arrives | Next time: Alerts line "Your bundle is active" |
| Webhook lost | The safety-net job asks Notch Pay | Same as above, a few minutes later |
| Webhook sent twice | Second one ignored | Nothing, one bundle only |
| Seller taps Pay twice | Second tap is refused while a purchase is pending | "A payment is already waiting for your approval." |
| Operator or Notch Pay down | The API cannot reach it | "Payments are not available now. Try again later." Nothing is charged. |
| Amount in the message is wrong | Refused and logged for the team | The purchase stays unconfirmed; the team sees it |

If money was taken but no bundle was added (the one case that should never happen), the admin's "Paid but not
added" list shows it, and the team adds the bundle by hand or refunds through Notch Pay. Refunds are never
automatic and take 5 to 7 business days according to Notch Pay.

## What is stored

New tables (one migration when built; money is whole XAF):

- `bundle_purchases`: `id`, `seller_id`, `reference` (unique, ours), `provider` (`notchpay`), `channel`
  (`cm.mtn` or `cm.orange`), `amount`, `slots`, `days`, `status` (`pending`, `processing`, `paid`, `failed`,
  `expired`), `provider_ref`, `phone_last3` (only the last three digits, for support), `created_at`,
  `paid_at`, `starts_at`, `ends_at`.
- `payment_events`: `event_id` (unique), `type`, `received_at`, `purchase_id`. Used to ignore repeats and to
  show the team what arrived. The raw body is not kept.
- `bundle_packs`: `position` (1 to 4), `slots`, `price`. Platform rules keeps `bundle_days` (default 30); the
  first version's `bundle_slots` and `bundle_price` are gone. The activity log records a bundle purchase and any manual fix by the team.

The seller's **limit** is worked out when needed: the free limit (or the per-seller override), plus the sum of
`slots` of purchases that are `paid` and not yet past `ends_at`. Nothing is stored for the limit itself, so it
can never be out of step with the purchases.

The full phone number is **never stored** and never written to the log. Notch Pay receives it to send the
prompt; our database keeps only the last three digits. The API keys and the webhook hash key are secrets:
they live in `.env` and the server environment, never in the repository, and they are never sent to the app.

## API (when built)

| Call | Who | What it does |
| --- | --- | --- |
| `GET /api/v1/bundles/offer` | Seller | The four packs (slots, price) and the days |
| `POST /api/v1/bundles/purchases` | Seller | Starts a purchase (operator, phone, and the `slots` and `price` of the pack seen). Refused if one is already waiting, or with `price_changed` if no pack matches |
| `GET /api/v1/bundles/purchases/{id}` | Seller | The status of one of the seller's own purchases |
| `POST /api/v1/webhooks/notchpay` | Notch Pay | Signed webhook; no sign-in, the signature is the proof |
| `GET /api/v1/admin/bundles` | Admin | All purchases and the totals |

The layers stay as in the rest of the API: route, handler, service, repository. The provider sits behind a
small interface (`create`, `charge`, `verify`, `check_signature`) in its own file, with a fake used in tests.

## Testing without real money

- The Notch Pay **sandbox** is used for everything until go-live: test keys (they start with `pk_test_`) and
  test phone numbers, which are published fake numbers. Never a real number.
  - MTN success `+237670000000`, insufficient funds `…001`, failure `…002`, timeout `…003`, cancelled `…004`.
  - Orange success `+237690000000` (the same pattern, only the success number is documented).
- Notch Pay warns that its fraud detection is also on in the sandbox: use a different test number for
  different tests rather than one number for everything.
- Unit tests cover the rules with no network: the limit calculation, the 30-day end date, the signature check
  (good, wrong, changed body), the repeated event, the amount mismatch, the status steps.
- A browser test with a fake provider covers the screens: waiting, success, failure and app closed.
- One real small payment on the live account is the last step before launch.

## Confirmed against the sandbox (2026-12-22, one real call each, test number `+237670000000`)

1. `POST /payments` returns `transaction.reference` (Notch Pay's, `trx.test_…`) and `transaction.trxref` and
   `merchant_reference` (ours). Status `pending`. The call is authorised with the **public key** in the
   `Authorization` header.
2. The charge is a **`PUT /payments/{notch reference}`**, not a POST (a POST answers 403), with
   `{"channel": "cm.mtn", "data": {"phone": "+237…"}}`. It answers 202, status `processing`, action `confirm`.
3. `GET /payments/{notch reference}` works with the public key and also with the private key in `X-Grant`;
   looking up with **our** reference answers 404. With the MTN success number the sandbox moves the payment to
   `complete` by itself within about 6 seconds.
4. The payment object has `fees: []` and no net amount (the fee is only seen in Notch Pay's balance).

## Still to confirm

1. The status code Notch Pay expects for a refused webhook (we answer 401).
2. How the live keys are named, and whether the live address differs.

## Where the money goes and how AgriDirect is paid (from Notch Pay's pages, read 2026-12-21)

![The path of 1,000 XAF from the seller's wallet to the Notch Pay balance and then to AgriDirect's Mobile Money number](img/bundle-money-path.svg)

1. **Fee on a payment:** 2.5% per successful payment for MTN and Orange in Cameroon, none on failed payments,
   rounded up to the next franc, **taxes added on top** (pricing page). On 1,000 XAF the fee is 25 XAF before
   taxes, so about 975 XAF reaches the Notch Pay balance. A dashboard setting can pass the fee to the payer
   instead; we do not use it (the seller pays exactly 1,000).
2. **Where it lands:** in AgriDirect's **Notch Pay balance** (per currency, XAF). The balance has `available`
   and `pending`; pending money cannot be withdrawn yet. The pages do not say how long money stays pending.
3. **How AgriDirect is paid:** by a **transfer** from the Notch Pay balance to a Mobile Money number (MTN or
   Orange). The transfer costs **1% of the amount, debited on top**, and the **minimum withdrawal is 5,000 XAF**,
   so about six bundle sales are needed before the first withdrawal. Bank transfers are listed as "coming soon".
   Payout accounts are created only in the Notch Pay dashboard, not through the API.
4. **Overall cost:** about 2.5% in, 1% out, plus taxes: roughly 35 XAF on each 1,000 XAF, so about 965 XAF
   ends up with AgriDirect. This is arithmetic on the published rates, not a Notch Pay statement.
5. **What the app can see:** the payment object has no fee or net field, so the app shows the gross 1,000 XAF.
   The net is read from Notch Pay's balance and statements.
6. **Notch Pay "Sync"** (split payments and payouts to connected accounts) is for marketplaces that pay their own
   sellers. AgriDirect does not pay sellers, so it is **not used**.

## To confirm with Notch Pay before launch (not in the public pages)

- How long money stays pending before it is available to withdraw, and whether payouts can be automatic.
- The exact taxes added to the 2.5% fee, and whether the withdrawal fee also carries tax.
- Whether a Cameroon payout account must be in the name of a registered business, and which documents are
  needed (the pages list identity, proof of address, registration number, registration documents and tax ID).

## Works offline? How?

Paying needs a connection: the app says so plainly if it is offline and keeps the Pay button off. The result
of a started payment does not need the app to stay open (the webhook does the work). Everything else about
bundles (the offer, the limit) is cached like other seller data.

## Out of scope

- Automatic refunds and invoices or receipts (the confirmation line in Alerts is the record for now).
- Card payments, other operators, other countries, other currencies.
- Subscriptions that renew by themselves: every bundle is bought on purpose.
- Coupons and time-limited promotions (the pack discount is the only one).
- Paying for produce between buyer and seller.
- SMS receipts (waits for the SMS provider).

## Open questions

1. Should the three-days-before warning also go by SMS once the SMS provider exists?
2. The free limit (10, or 5?) is a Platform rules number and can be changed at any time; the starting value is
   still to be confirmed.
