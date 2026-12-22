# Feature: Market prices

**Status:** approved
**Date:** 2026-12-21

## Who needs it and why

Buyers and farmers want a rough idea of what produce costs. The price source is still an open decision
(`docs/architecture/architecture.md`), so for the pilot the team types the prices in by hand. Each price
shows its market, unit and date, so nobody takes it for a live feed.

## What the user does (step by step)

1. **Admin:** More > Market prices is one table: Produce (with its unit), Market, Current price, Updated and
   New price. Every row is editable: unit, market and the new price. The admin fills **Price source** (for
   example "Ministry of Trade market survey"), types the new price only where it changed, and presses
   **Publish prices**. Only changed rows are sent. The date and time and the change since the last price
   fill in by themselves after the save. The "n / 8 set" count stays on the More row.
2. **Admin, a new product:** the card "Add another product" (name, unit, market, price) creates the
   category and its first price together, using the same source.
3. **Everyone:** the Prices page (nav "Prices") shows each priced produce with price, market, date, source
   and the change against the price before the last edit (up in dark red text, down in green, none if equal).

## What is shown (screens, in English and French)

- Admin list and inline form; messages "Price saved", "Enter a price above 0", "Could not save".
- Public page: intro line "Indicative prices set by the AgriDirect team. Always agree the price with the seller."
  and the table; produce without a price are left out; an empty state when none are set.

## What is stored

New table `market_prices` (migration 0016): one row per category (`category_id`, `price`, `unit`, `market`,
`previous_price`, `source`, `updated_at`; migrations 0016 and 0019). Saving moves the old price to `previous_price` when the price changed.
Every save or clear is written to the activity log. The API takes the admin from the token.

## Works offline? How?

The last table is cached by the app like other lists. Admin screens need the network.

## Out of scope

- Lowest price, 30-day trend and automatic price sources (need history or a chosen source).
- Several markets per produce, and removing a price (type a new one to correct it).

## Open questions

- The real price source and collection schedule (kept as a later decision).

## Price history, "Lowest" and the trend line

Every price the team publishes is kept in `market_price_history` (a price equal to the last one is not
stored twice). The public list (`GET /api/v1/prices`) now also returns, per produce:

- `lowest`: the lowest price of the last 30 days, the current price included.
- `trend`: the last 12 published prices, oldest first, drawn as a small line on the Market prices page.

The page is a table: produce, price, market, updated, price change (one decimal), lowest, trend. On a phone
the table scrolls sideways. A tap on a row opens the listings for that produce.
