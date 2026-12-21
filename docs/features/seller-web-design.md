# Feature: Seller and admin screens like the prototype, on web and phone

**Status:** approved
**Date:** 2026-12-18

From the owner's review of the running app: the phone screens are good, but the web screens are not what the prototype shows, the navigation does not change when a seller is signed in, the content column is too narrow on a big screen, and the product page should be the prototype's "Manage listing". Source: the prototype's "Web · Farmer" and "Phone · Farmer" frames, read screen by screen.

## What the prototype shows for a signed-in seller (and what we have)

| Prototype | Today |
|---|---|
| Navigation becomes **Dashboard, Add, Market, Alerts (with a count)**, and an **avatar with the shop's initials** ("GV") next to the bell and language | The buyer navigation (Home, Produce, Prices, Sell) stays, and nothing says you are signed in |
| Dashboard: "Hello, [shop name]", a big **Sell new produce** button, "You can add N more produce. Get more", the "Still available?" card, **My produce** as rows (photo, title, quantity, status word, arrow) | "My account", the photo box, Add produce, a "Buyer requests" card and produce cards with four buttons each |
| **Manage listing** page: photo, title, "150 crates until 24 Dec", status pill, a line saying what the status means, **Views / Contact taps / Last update**, then Still available (renew), Edit details, Pause, Mark sold out, Delete | The listing page is the buyer's; managing is done with buttons on the dashboard list |
| **Alerts** list: confirm a listing, views and WhatsApp taps, approved, waiting, free listings left | A "coming soon" page |
| Content column about 640 px wide on a 1280 px frame | 480 px on every screen |

The owner wants the web to use the screen better than the prototype's single column, so the plan below goes wider where it helps.

## What we build, in order (each step is its own commits)
1. **Seller navigation.** When the signed-in person is a farmer or cooperative (waiting or approved), the web header and the phone's bottom tabs show **Dashboard, Add, Market, Alerts** and an **avatar with the shop's initials**; the avatar opens the account (log out is there). Market is the buyer's Produce page. Buyers, signed-out visitors and admins keep what they have. A short "Signed in as [shop]" toast shows after signing in.
2. **Wider web.** The Sell pages stop at 480 px on a screen wider than a phone: forms and lists use up to about 960 px, and the dashboard is **two columns** on web (left: Hello, Sell new produce, quota, "still available?" card, Buyer requests, shop photo; right: My produce). Phones stay one column.
3. **Dashboard like the prototype.** "Hello, [shop name]", My produce as rows with a photo thumbnail, title, quantity, status word and an arrow. The account card (name, phone, status, log out) moves to the bottom.
4. **Manage listing page** (`/sell/<id>`): as in the prototype, with the actions. **Contact taps** is the number of Call and WhatsApp requests for that listing (we already log them). **Last update** is the listing's last change. A listing the seller edits keeps its current edit screen.
5. **Views and Alerts (decide before building).** "Views" needs a new counter of listing page opens, and Alerts needs a list of events. Both are new features with their own notes; see the open questions.

## Admin screens (from the owner's screenshots of "Web · Admin")

| Prototype | Today |
|---|---|
| Header navigation **Overview, Review (red count), Users, Reports (red count), More**; bell with a count, online, language; no buyer navigation | One "Review queue" page with a Section picker (Overview, Sellers, Listings, Reports, Stale listings, Buyer requests, Users, Activity) under the buyer navigation |
| **Overview**: a full-width dark green band with "AGRIDIRECT OPERATIONS", "Good morning, [name]" and the six tiles in one row (translucent on the band); below, **Needs your attention** as three cards with a big number, a title, a line and an arrow (Sellers and listings to review, Reports from buyers, Stale listings) | Six grey tiles in a grid and a list of lines |
| **Review**: "Review queue", chips All (n), Sellers, Listings; cards in **two columns** with the kind ("New listing", "New seller account"), "Waiting", the details, a one-line check note, and Approve, Ask changes, Reject | The same actions in one narrow column behind a picker |
| **Users**: search, chips, and a **table** (avatar initials and name, type, phone, town, joined, activity, status) | Cards in one narrow column |
| **Reports**: cards in two columns | One narrow column |
| **More**: a list with counts and arrows (Market prices, Post an update, Bundles and payments, Stale listings, Activity log, Categories and regions, Platform rules) and **Log out** | Not there |

Built from this (all six done, see "Admin screens built" below), in order, after the seller steps: (6) the admin header navigation with counts and the page frame at full width; (7) the Overview band and attention cards; (8) Review with the All / Sellers / Listings chips in two columns; (9) Users as a table on web (cards on phone); (10) Reports in two columns; (11) More, listing only what exists (Stale listings, Buyer requests, Activity log) and Log out. The prototype's Market prices, Post an update, Bundles and payments, Categories and regions and Platform rules are other roadmap items and are not drawn until they are built. "Good morning, [name]" uses the name from the sign-in when there is one and plain "Good morning" when there is not.

## Photos for produce
Sellers can already add up to 5 photos to each listing (the Photos strip in Add produce and in editing, compressed before upload; they wait in the outbox when offline, `docs/features/phase-3-sign-in-and-contact.md` step 4). This stays. The rows and the Manage page show the first photo.

## Rules
- Same tokens and rules as the Design guide: no colourful tiles, status as coloured text, pill buttons, farmer screens very simple.
- Seller navigation is for the seller's own view only; the public pages keep the buyer navigation for everyone else.
- Nothing here changes who can see what: the API still takes the user from the token.

## Out of scope
The admin frames (their own sidebar layout), a bundles page, and a second language pass beyond the new texts.

## Open questions
- **Views:** count page opens per listing (a small new counter, shown only to the seller and admins), or leave "Views" out of the Manage page for now?
- **Alerts:** build the Alerts list now from what the app already knows (confirm a listing, waiting for review, approved, free listings left, team reminders), without history and push messages, or keep the tab out until Web Push exists?

## Admin screens built

The admin pages are now routes with their own header (Overview, Review with a red count, Users, Reports
with a red count, More) and, on a phone, the same five as bottom tabs. Overview is the dark green band
with the six numbers plus "Needs your attention" cards; Review shows waiting sellers and listings in two
columns with All, Sellers and Listings chips; Users is a table on web (tap a row for Suspend or Block)
and cards on a phone; Reports is two columns; More lists Stale listings, Buyer requests and the Activity
log, with Log out. The greeting has no name because the sign-in token carries only the phone and role.
Not drawn because they are not built yet: Market prices, Post an update, Bundles and payments,
Categories and regions, Platform rules.

## Greeting built

An approved or waiting seller's dashboard title is "Hello, [shop name]" (a buyer still sees "My account";
a waiting seller keeps "Your account is being checked"). After each sign-in a short note says
"Signed in as [shop name]", once, and it does not repeat when moving between pages. Tested in the browser
(English and French). Not tried: phone-sized screen by eye.

## Admin changes after the owner's second look

Users: the search box and the filter chips share one row, with a "N shown" line, a grey status pill, and a
click on a row opens the person's own page (`/admin/users/<id>`): avatar, name, type and town, the
facts (contact person, phone, member since, listings or requests) and Suspend or Block, which asks for a
reason. More lists all eight prototype entries; the built ones open and the rest say "Soon" (Market
prices, Post an update, Bundles and payments, Categories and regions, Platform rules). The Overview band
is the darker green-black of the prototype. Not drawn on the user page: the Plan and Reports rows and
Send SMS (bundles, per-user report counts and the SMS provider are not built).
