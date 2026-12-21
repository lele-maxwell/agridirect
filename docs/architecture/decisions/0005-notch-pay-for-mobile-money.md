# 0005 – Notch Pay is the Mobile Money provider for bundles

**Status:** accepted
**Date:** 2026-12-21

## Context

The only money that passes through AgriDirect is a seller buying a listing bundle: 5 extra listings for
30 days, 1,000 XAF. It must work with both MTN MoMo and Orange Money. The options were one aggregator that
covers both operators (Notch Pay, Campay, pawaPay, CamooPay) or two direct integrations (MTN MoMo API and
Orange Money Web Payment API). See the options in
[architecture.md](../architecture.md#listing-limits-and-mobile-money-bundles).

## Decision

Use **Notch Pay** through its server-side API, with the channels `cm.mtn` and `cm.orange` and the currency
XAF. The API talks to it only from the backend, behind one internal "payment provider" interface, so the
provider can be changed later without touching the rest of the app. Direct MTN and Orange integrations are
not built.

## Why

- One contract, one set of paperwork, one webhook and one sandbox for both operators. Direct integration
  would mean two merchant sign-ups (Orange asks merchants to register at an Orange store) and two callback
  formats.
- The documentation is public and has a sandbox with test phone numbers for MTN and Orange, so the whole
  flow can be built and tested with fake numbers before any contract is signed.
- The flow fits what we need: create a payment, ask the customer's phone to confirm with their PIN, then
  learn the result from a signed webhook, with a status call as a safety net.
- Amounts are small, so a per-sale percentage costs little. The cheapest provider on paper matters less
  than the one that activates a live account first.

## Consequences

- Two secrets are needed and live only in `.env` and the server's environment, never in the repository:
  the public API key and the webhook hash key (see `.env.example` once built).
- The webhook endpoint must be public and must verify the signature on the raw request body.
- Published cost: 2.5% per successful payment plus taxes, and 1% on each withdrawal to a Mobile Money number
  (minimum withdrawal 5,000 XAF), so about 35 XAF on each 1,000 XAF bundle. How long money stays pending,
  whether payouts can be automatic and the documents needed to go live are **not stated in the public
  documentation** and must be confirmed with Notch Pay before launch. If they are unacceptable, the provider
  interface lets us move to Campay or pawaPay.
- Several details in the Notch Pay pages contradict each other (the name of the reference field in the
  response, and whether the phone goes in `data.phone` or `data.account_number`). They are settled by one
  real call against the sandbox at the start of the build; see
  [bundles-and-payments.md](../../features/bundles-and-payments.md#things-to-confirm-against-the-sandbox).
- Notch Pay is a third party that sees the payer's phone number and the amount. The privacy note for the
  app must say so.
