# AgriDirect product and design documentation

> This file is the reference for the product and the design. Change it here, in the repository, when a decision changes.

Dec 17, 2026

## Overview

AgriDirect is a Cameroon-first marketplace where verified farmers and cooperatives list produce and buyers contact them directly by phone call or WhatsApp. It is an installable web app (PWA) that works on phones and desktops, in English and French, and keeps working on weak or no network.

**Vision.** Make agricultural trade more transparent, accessible and rewarding by helping farmers and cooperatives reach serious buyers, while helping buyers discover reliable produce and suppliers.

**What AgriDirect does and does not do.** It helps buyers find produce and reach the seller. It does not handle payment for produce, delivery or quality guarantees: buyer and seller agree price, payment and delivery directly. The only money that passes through the app is a seller buying a listing bundle.

### Roles

| Role | Account | What they do |
| --- | --- | --- |
| Buyer | No password account. Gives name and phone once, confirmed by SMS code, before the first Call or WhatsApp. Remembered on the device. | Browse and search produce, open listings and seller shops, build a request list, call or WhatsApp sellers, follow produce alerts, report a listing, check market prices. |
| Farmer (family farm) | Seller account: phone + password, SMS code, checked by AgriDirect before going live. | Create and manage listings, confirm availability, buy bundles for more listing space, manage profile and settings. |
| Cooperative or farmer group | Same as Farmer, plus organisation papers and certificate photo at registration. | Same as Farmer, selling on behalf of members. |
| Admin (AgriDirect operations team) | Staff account created by AgriDirect only. Work email + password + SMS code. | Review new sellers and listings, manage users, act on buyer reports, chase stale listings, manage bundles, categories, regions and platform rules. |

### Sources and precedence

- Clickable prototype (final for this round): six frames, Web and Phone for Buyer, Farmer and Admin. Every screen and flow in it is described in this file, so the build follows this file.
- Spec: the founder's requirements brief (v1.0, 10 Dec 2026): [original-spec.md](original-spec.md).
- Decisions from maxwell, 11 to 16 Dec 2026.

Where the prototype and the spec disagree, the prototype and the later decisions win. The main differences: buyers have no password account (the spec had buyer accounts); contact happens by Call and WhatsApp instead of in-app offers, counter-offers and orders; sellers sign in by phone instead of email; and paid listing bundles exist (the spec ruled out in-app payment for produce, which stays true).

All names, phone numbers, prices and figures in the prototype and in this document are demo data.

## Buyer flows

A buyer never signs up or pays in the app: they find produce, confirm their phone once, then call or WhatsApp the seller and agree everything directly.

### B1. Discover produce

1. Open AgriDirect (browser link or home-screen icon). Home shows the hero search, trust line (“Sellers checked by our team · No buyer account · Works on weak network”), the install banner, Shop by produce, Fresh listings, Why buy direct, How it works and the “Are you a farmer?” band.
2. Search by word from the hero or the Produce tab, or tap a produce circle in Shop by produce. The camera icon in the search bar opens “Search by photo: Coming soon”.
3. On Produce, narrow with pill dropdowns under the search bar: category, region, seller type (Farmers / Cooperatives & groups) and sort (Recently updated, Largest quantity, Available longest). “Clear all” resets them.
4. Matching sellers show above the produce grid with a View shop link. The result line reads “N listings · only live listings are shown”. No match shows “No listings match” with Clear filters.
5. Open a listing card to see the listing detail, or a seller name to see their public shop.

### B2. Read a listing and a seller shop

1. Listing detail shows photo, category, grade, “Updated …”, title, town and region, then Available now, Minimum order, Available until and Price (or “Ask the seller”), the description, pick-up or delivery note and the seller card with its verification badge.
2. Actions: Add to my list, Call seller, WhatsApp seller, Report this listing. A note says “Saved for offline viewing on this device”.
3. The seller shop shows avatar, name, type, town, badge, about text, active listing count, Member since, Usually replies, and all their live produce, with Call and WhatsApp.

### B3. One-time buyer verification

The first time a buyer taps Call or WhatsApp anywhere, a “Before you contact the seller” sheet opens.

1. Enter name and phone, tap Send me a code.
2. Enter the 6-digit SMS code, tap Confirm and continue. The buyer is registered silently (no password) and appears in the admin Users list as a Buyer.
3. The original Call or WhatsApp continues. The device remembers the buyer, so no other seller asks again.
4. Every contact sheet afterwards shows “Sending as \[name\] · \[phone\] · Change”. Change reopens the form.

### B4. Contact one seller

1. Tap Call: the sheet says the phone will dial the seller, their number stays hidden until now, and gives a tip on what to say. Call now dials.
2. Tap WhatsApp: the sheet shows a ready message (“Hello, I saw your listing … I would like \[QUANTITY\]. Is it still available, and what is your price?”). Open WhatsApp sends it from the buyer’s own WhatsApp.
3. Each contact is logged as a request (buyer, seller, Call or WhatsApp, time) for the seller’s stats and the admin buyer record.

### B5. Request list (“My list”) sent by WhatsApp

1. On a listing, tap + Add to my list. The button turns into “✓ In your list · View list” and the list icon in the top bar shows a count.
2. My list groups items by seller. Each item has photo, title, price, minimum order, a − / + quantity stepper with unit, and Remove.
3. Each seller group shows an estimated total from asking prices, with Call and Send on WhatsApp.
4. Send on WhatsApp opens a message listing every item and quantity for that seller and asks if all is still available and the total price. One message per seller, no checkout.
5. The list stays on the phone. A note says totals are estimates and the final price, payment and delivery are agreed with each seller.

### B6. Alerts, prices, report, install, offline

- **Notifications:** updates on produce the buyer follows, stored on the phone. “Alert me about” chips (+ / ✓ per produce) choose what to follow.
- **Market prices:** table of indicative prices per produce and market (see Open items: price source).
- **Report this listing:** pick a reason (Produce is not available; Quantity or details are wrong; Seller asked for payment in advance; Looks fake or suspicious; Something else) and Send report. It lands in admin Reports.
- **Install:** the Home banner or footer link opens the Install sheet (Tap Install, confirm “Add to Home screen”, open from the home screen).
- **Offline:** a banner says “No internet connection. Showing listings from your last visit.” Listings already opened still work.

```mermaid
---
title: Buyers confirm their phone once, then reach any seller directly
---
flowchart LR
  find["Find produce<br/>search or filter"] --> open["Open a listing<br/>or a seller shop"]
  open --> add["Add to my list<br/>any number of items"]
  add --> list["My list<br/>one message per seller"]
  open -- "Call or WhatsApp" --> ok{"Phone confirmed<br/>on this device?"}
  list -- "Send on WhatsApp" --> ok
  ok -- "no, first time" --> verify["Confirm once<br/>name, phone, SMS code<br/>registers the buyer silently, no password"]
  verify --> sheet
  ok -- yes --> sheet["Contact sheet<br/>Sending as you · Change"]
  sheet --> contact["Call or WhatsApp<br/>seller reached directly"]
  contact --> agree(["Agree directly<br/>price, payment, delivery"])
```

Each contact is logged as a request (buyer, seller, Call or WhatsApp, time) for the seller and the admin team.

The verification step appears only on a buyer’s first contact; after that every Call and WhatsApp goes straight to the contact sheet.

## Farmer and cooperative flows

A seller registers with their phone, waits for an AgriDirect check, then lists produce for free up to the listing limit (10 by default) and keeps each listing confirmed so it stays visible.

### F1. Register and verify the phone

Entry: “Sell” tab, “Start selling” on Home, or “Register my farm or cooperative” on Seller sign in.

1. **Who are you selling as?** Farmer (“I grow and sell my own produce”) or Cooperative or farmer group (“We sell on behalf of several members”).
2. **About you / About your cooperative:** round photo or farm logo (optional), name buyers will see, phone number (“we’ll send a code”; never shown on the site). A cooperative also gives the contact person and their role (President, Secretary, Manager, Treasurer).
3. **Where you farm:** region (10 regions), town or village, what you grow.
4. **Cooperative only, Cooperative papers:** type of organisation (SCOOPS, COOP-CA, GIC, Union or federation), registration number, year registered, number of members. Not shown to buyers.
5. **Cooperative only, Office and certificate:** head office address and a photo of the registration certificate.
6. **Create a password:** at least 6 letters or numbers.
7. **Verify your phone:** 6-digit SMS code, “Verify and create account”, Resend code.

A progress bar shows “Step X of Y”: 5 steps for a farmer, 7 for a cooperative.

### F2. Wait for approval, then onboarding

1. **Under review** screen: “Your account is being checked”, usually within one working day, SMS on approval. Steps shown as a short checklist. “Edit my details” lets the seller fix their info.
2. The account appears in the admin Review queue as “New seller account”.
3. On approval: “✓ Account approved” and three onboarding cards with Skip: List your produce in 2 minutes; Buyers call or WhatsApp you (number stays hidden); Keep listings fresh (10 listings are free).
4. If rejected or asked for changes, the seller gets the reason by SMS and in the app.

### F3. Sign in and the dashboard

1. Seller sign in: phone number, password, Forgot password?, Sign in. Note: “For farmers and cooperatives. Buyers don’t need an account.”
2. Dashboard: “Hello, \[name\]”, a big “+ Sell new produce” button, the listing quota line with Get more, the “still available?” card when a listing is stale, and My produce (photo, title, quantity, status word).
3. Footer line: “Need help? Call AgriDirect: \[SUPPORT NUMBER\]”.

### F4. Add or edit a listing

1. Form header shows “used/quota used”.
2. Fields: Photos (+ Add photo, compressed before upload), Produce name, Category, Quantity, Unit (crates, bags, kg, tonnes, bunches, heads), Minimum order, Available until, Location, Indicative price (optional, XAF), Description.
3. Save draft keeps it on the phone and does not use a listing space. Preview shows the listing exactly as buyers see it, with Edit and Submit for review.
4. Submit sends it to the admin queue as Pending review (while the “Review new listings” rule is on). If the rule is off it goes live at once.
5. Editing a live listing sends it back for review as “Edited listing”.
6. No network: “Your listing is saved on this device and sent when you’re back online.”

### F5. Listing lifecycle

| Status | What the seller sees | Actions on Manage listing |
| --- | --- | --- |
| Draft | Only you can see this. Submit it when it is ready. | Submit for review, Edit, Delete |
| Pending review | Waiting for the AgriDirect team. Usually reviewed within one working day. | Edit, Delete |
| Active | Live. Buyers can find this listing and contact you. | Renew for 30 days, Edit, Pause, Mark sold out, Delete |
| Needs confirmation | Not updated for the reminder period (14 days by default). | Renew, Edit, Pause, Mark sold out, Delete |
| Paused | Hidden from buyers. Resume it when you have produce again. | Resume, Mark sold out, Edit, Delete |
| Sold out | Hidden from buyers. Renew it when you have a new harvest, or delete it to free a space. | Renew, Edit, Delete |
| Changes requested | The AgriDirect team asked for changes. Edit and submit again. | Submit for review, Edit, Delete |
| Rejected | Not approved. Check the reason in your notifications, then edit and resubmit. | Submit for review, Edit, Delete |

Manage listing also shows Views, Contact taps and Last update. Delete asks “Delete ‘\[title\]’? Buyers won’t see it anymore and it frees one listing space. This can’t be undone.”

### F6. Keep listings fresh

1. After the reminder period (default 14 days, seller can pick 7, 14 or 30 in Settings) the listing becomes Needs confirmation.
2. The seller gets an SMS, WhatsApp and in-app alert, and the dashboard shows “Do you still have your \[produce\]?” with **Yes, I still have it** (back to Active, “Updated today”) and **No, it is sold** (Sold out, hidden).
3. If the seller does nothing, the listing hides automatically after the hide period (default 21 days).

### F7. Buy a bundle with Mobile Money (mock)

1. When space runs low, “Get more” on the dashboard, the “You have N free listings left” alert, or Buy a bundle in Plan & payments opens the bundle sheet.
2. Pick a bundle: Starter (+5 listings for 3 months), Grower (+15 for 3 months), Cooperative (+40 for 6 months). Prices are \[PRICE\] XAF.
3. Pay for bundle: summary (“Your space goes from 10 to 25 listings”), pay with MTN Mobile Money or Orange Money, mobile money number, Pay.
4. Approve on your phone: “Enter your PIN on your phone to confirm”. Cancel goes back.
5. Payment received: new listing total, receipt by SMS, reference (AD-xxxxxx), method and time. Add a listing now or Back to dashboard.
6. The purchase shows in Plan & payments history and in admin Bundles & payments.

This is a mock: no money is taken and the payment provider and prices are not decided.

### F8. Profile, settings, alerts, log out

- **Profile:** avatar, name, type and town, “Verified by AgriDirect”, then View my public shop, Edit profile, Plan & payments (used/quota), Settings (language), Help & support, Log out.
- **Edit profile:** photo, name, phone, region, town, about your farm. Changing name or region sends the profile back for a quick check.
- **Settings:** language (English / Français), alert channels (SMS alerts, WhatsApp alerts, In-app notifications, Keep drafts offline), reminder period (7, 14, 30 days).
- **Alerts:** confirmation reminders, views and contact taps, approvals, review status, free space left. Mark all read.
- **Log out:** sheet says drafts saved on this device stay for next time.

```mermaid
---
title: A listing stays live only while the seller keeps confirming it
---
stateDiagram-v2
  direction LR
  [*] --> Draft
  Draft --> PendingReview: Submit
  PendingReview --> Active: Approved
  PendingReview --> ChangesRequested: Admin asks changes
  ChangesRequested --> PendingReview: seller edits, resubmits
  PendingReview --> Rejected: Admin rejects
  Rejected --> PendingReview: seller edits, resubmits
  Active --> Paused: Pause
  Paused --> Active: Resume
  Active --> NeedsConfirmation: after 14 days
  NeedsConfirmation --> Active: Yes, still have it / Renew
  NeedsConfirmation --> HiddenAutomatically: no answer by day 21
  NeedsConfirmation --> SoldOut: No, it is sold
  Paused --> SoldOut: Mark sold out
  SoldOut --> Active: Renew
  PendingReview: Pending review
  ChangesRequested: Changes requested
  NeedsConfirmation: Needs confirmation
  HiddenAutomatically: Hidden automatically
  SoldOut: Sold out
```

Sold out comes back with Renew. Editing a live listing sends it back to Pending review. Day counts are the default platform rules.

Only Active and Needs confirmation listings are visible to buyers; every other state is hidden from search.

## Admin flows

The AgriDirect operations team approves every new seller and listing during the pilot, handles buyer reports, and sets the platform rules that drive the seller side. Every admin action is written to the activity log.

### A1. Sign in

Staff only. Work email, password and a 6-digit SMS code (“Sign in securely”). Admin accounts are created by AgriDirect, never through public sign-up.

### A2. Overview

“Good morning, \[name\]” with KPI tiles: Farmers, Cooperatives, Buyers, Live listings, To review, Open reports. Each tile opens the matching list. “Needs your attention” lists: Sellers and listings to review, Reports from buyers, Stale listings.

### A3. Review queue

1. Tabs filter the queue. Each item shows its kind (New seller account, New listing, Edited listing, Resubmitted listing), title, seller and place, an automatic check note (for example “No photo and no minimum order. Consider asking for changes.”) and status.
2. **Approve:** the listing goes Active or the account goes Active. The seller is notified (“\[title\] is live”).
3. **Ask changes** or **Reject:** a reason sheet opens. Pick one or more reasons, add an optional other reason, send. The seller gets the reason by SMS and in the app.
   - Ask changes reasons: Add a clear photo; Quantity or unit looks unrealistic; Add a minimum order; Wrong category.
   - Reject reasons: Not agricultural produce; Duplicate listing; Suspicious or misleading; Seller could not be verified.
4. Done items show their result and “Reason sent: …”. An empty queue says “All caught up”.

### A4. Users

1. One table of everyone registered: farmers, cooperatives and groups, and buyers who confirmed their phone. Chips: All, Farmers, Cooperatives, Buyers, Pending, Suspended. Columns: Name, Type, Phone, Town, Joined, Activity, Status.
2. **Seller record:** details, listings count, plan, and for a cooperative the papers and certificate. A pending cooperative shows “Before you verify: check the registration number and name against the official cooperative register, that the certificate photo matches, and call the contact person” with **Verify and activate**. Other actions: Suspend seller / Reactivate seller (with reasons: Several buyer reports; Asked buyers for advance payment; Fake or copied listings; Requested by the seller), Send SMS to seller.
3. **Buyer record:** phone, joined, request count, recent requests (seller, Call or WhatsApp, when). Actions: Block buyer / Unblock buyer (reasons: Spam or too many requests; Abusive messages to sellers; Fake name or number; Requested by the buyer), Send SMS to buyer. The buyer gets the reason by SMS.

### A5. Reports from buyers

Each report shows the listing or seller, report count, reason quote and status (Open, Dismissed, Listing hidden, Seller suspended). Actions: **Hide listing**, **Dismiss**, **Suspend** the seller.

### A6. More

- **Bundles & payments:** bundles sold, revenue this month (\[TOTAL\] XAF), the bundle offers, recent purchases (seller, bundle, MTN MoMo or Orange Money, date).
- **Stale listings:** listings not confirmed for the reminder period, with Remind per listing.
- **Activity log:** every approve, reject, verify, suspend, block, hide and bundle purchase with time.
- **Categories & regions:** turn produce categories on or off (Visible / Hidden), add a category, choose pilot regions.
- **Platform rules:** Free listings per seller (default 10, range 1 to 50), Ask to confirm after (default 14 days, 3 to 60), Hide unconfirmed after (default 21 days, 7 to 90), Review new listings (on during the pilot). Changing the free limit updates every seller’s dashboard.

```mermaid
---
title: No seller goes live without an AgriDirect check
---
flowchart LR
  reg["Register<br/>5 steps, coop 7"] --> review["Under review<br/>phone verified by SMS"]
  review --> queue["Admin review queue<br/>papers, certificate, call"]
  queue --> decision{Decision}
  decision -- Approve --> live(["Approved<br/>SMS, onboarding, sell"])
  decision -- "Ask changes or Reject" --> reason["Reason sent<br/>by SMS and in the app"]
  reason --> edit["Edit my details<br/>when changes are asked"]
  edit -- "back to review" --> review
```

Listings follow the same queue: Approve makes them Active; Ask changes or Reject returns them to the seller with the reason.

A rejected seller account is set to Suspended; a seller asked for changes stays Pending until they edit and the team checks again.

## Pages and screens

Web and phone are one responsive app: the same pages and data, laid out by the width of the screen. The layout switches at 760 px (phone below, web above) and widens again at 1040 px.

### App shell on web and phone

| Element | Web (760 px and wider) | Phone (below 760 px) |
| --- | --- | --- |
| Navigation | White top header: logo, nav links as pills (active = light green #DCFCE7 with green text), badge counts, then icons | Slim top app bar (logo + icons) and a fixed bottom tab bar |
| Top-bar icons | Wi-Fi (green online, grey offline), globe (EN/FR), bell with count, My list with count (buyer), avatar (seller) | Same icons, smaller (34 px instead of 38 px) |
| Sheets and dialogs | Centered modal, 22 px corners, close × button, dark overlay | Bottom sheet with a drag handle, rises from the bottom |
| Product grid | 3 columns (760 to 1039 px), 4 columns from 1040 px | 2 columns |
| Fresh listings | Full-bleed dark green band, endless carousel: 3 full cards centered, half a card fading out at each side, floating white arrows, position bar | Swipeable row, cards at 72% width, fade on the right |
| Wide tables (Prices, Users) | Columns fill the page | Sideways scroll with the first column pinned, “Swipe the table sideways” hint |
| Text scale | Whole app at 1.12 zoom from 1040 px; hero title 42 px, then 52 px | App at 0.92 zoom; hero title 27 px, page titles 22 px |

Bottom tabs and header links per role: **Buyer** Home, Produce, Prices, Sell · **Farmer** Dashboard, Add, Market, Alerts · **Admin** Overview, Review, Users, Reports, More.

### Buyer and public pages

| Page | Purpose and content | Web vs phone |
| --- | --- | --- |
| Home | Hero with headline, search, trust line; install banner; Shop by produce (round photos); Fresh listings; Why buy direct; How it works (3 steps); “Are you a farmer?” band; footer with Marketplace, For sellers, Help links | Web: hero photo fills the right 62 to 66% with a white fade, Why buy direct is photo left and text right, produce circles in one row of 8. Phone: photo behind a white fade, stacked sections, 4 circles per row |
| Produce (search) | Search, filter pills, Sellers matches, result count, product grid, empty state | Grid 3 or 4 columns on web, 2 on phone |
| Listing detail | Photo, facts, description, seller card, Add to my list, Call, WhatsApp, Report. Also used as the seller’s Preview with a banner | Web: photo and details side by side. Phone: stacked, Call and WhatsApp in a sticky bar at the bottom |
| Seller shop | Seller header, stats, about, their produce | Web: listings in a wider grid |
| My list | Items grouped by seller, steppers, estimated total, Call and Send on WhatsApp per seller, empty state | Same content, single column on phone |
| Notifications (buyer) | Produce updates, “Alert me about” chips | Same |
| Market prices | Intro, explanation, table: Produce, Price, Market, Updated, Price change, Lowest, 30-day trend | Phone: sideways scroll, pinned produce column |
| How it works / Help | For buyers, For farmers, Our promise, support by WhatsApp or email | Web: two columns |

### Seller pages

| Page | Purpose and content |
| --- | --- |
| Seller sign in | Phone, password, forgot password, sign in, register link |
| Register (steps 1 to 7) | Seller type; about you or your cooperative; where you farm; cooperative papers; office and certificate; password; phone verification |
| Under review | Status of the account check, Edit my details |
| Onboarding | Three cards with photo, title, text, Next and Skip |
| Dashboard | Greeting, Sell new produce, quota, stale card, My produce list |
| Manage listing | Photo, status with help text, Views, Contact taps, Last update, actions by status |
| Add / edit listing | Listing form, Save draft, Preview |
| Pay for bundle · Approve on your phone · Payment received | Mock Mobile Money payment in three screens |
| Alerts | Seller notifications, Mark all read |
| Profile · Edit profile · Settings · Plan & payments | Account menu and its pages |

The farmer pages keep one column of at most 620 px on every screen, so web looks like a centered phone layout with more air. This keeps the farmer side identical across devices.

### Admin pages

| Page | Purpose and content |
| --- | --- |
| Admin sign in | Work email, password, SMS code |
| Overview | KPI tiles, Needs your attention |
| Review queue | Pending sellers and listings with Approve, Ask changes, Reject |
| Users | Table of all users with type chips |
| Seller record · Buyer record | Details and actions per user |
| Reports | Buyer reports with Hide listing, Dismiss, Suspend |
| More | Bundles & payments, Stale listings, Activity log, Categories & regions, Platform rules, Log out |

Admin is used mostly on a laptop. On phone the same pages stack and tables scroll sideways.

### Sheets (modal on web, bottom sheet on phone)

| Sheet | Opens from |
| --- | --- |
| Search by photo (Coming soon) | Camera icon in search |
| Install AgriDirect | Install banner, footer |
| Before you contact the seller (name, phone, code) | First Call or WhatsApp |
| Call / WhatsApp seller | Call or WhatsApp buttons |
| Report this listing | Listing detail |
| Bundles (Get more listing space) | Dashboard, Plan & payments, alerts |
| Delete listing | Manage listing |
| Log out | Profile, admin More |
| Reason (Reject, Ask changes, Suspend, Block) | Admin review and user records |

## Design guide

AgriDirect looks calm and plain: dark green on white and grey-white, one font, round pill buttons, real produce photos, and almost no other colour. Simplicity comes first because many farmers are new to apps.

### Colours

| Token | Hex | Use |
| --- | --- | --- |
| Primary green | #14532D | Primary buttons, links, active states, logo, Fresh listings band, prices, “Active” status |
| Primary hover | #0F3F22 | Hover and pressed state of primary buttons and links |
| Light green | #DCFCE7 | Active nav pill and selected chips (text #166534), soft highlights |
| Grey-white (page) | #F6F8F7 | App background, table headers |
| White (surface) | #FFFFFF | Cards, header, sheets, inputs |
| Dark (text) | #14261C | Headings and body text |
| Secondary text | #3F4F45 | Seller names on cards, inactive nav, “Pending” status |
| Muted text | #56665C | Hints, meta lines, “Paused” and “Draft” status |
| Card border | #E4EAE6 | Card and header borders |
| Input border | #D5DED8 | Inputs, small buttons |
| Divider / soft fill | #EEF2EF, #F1F4F2 | Row dividers, back button, status pill background |
| Photo placeholder | #E9EEEA | Behind photos while loading |
| Danger | #A2321F, #9B2C1F | Delete, Reject, Sold out, Suspended, Blocked; danger button border #E2B5AC; badge counts |
| Warning text | #8A5A00 | Needs confirmation, Changes requested, Open report |
| Verified tick | #16A34A | The seller verification badge only |
| WhatsApp | #1FA855 | WhatsApp buttons only |
| Online dot | #22C55E (offline #9AA8A0) | Wi-Fi status icon |

MTN yellow (#FFCC00) and Orange (#FF7900) appear only as the payment method marks on the Pay screen.

**Colour rules.** No colourful icon tiles or blobs. Products are shown by photo, not icon. Status is coloured text on a neutral grey pill, never a yellow or red box. One strong green element per area so the main action is obvious.

### Fonts and typography

One typeface everywhere: **Inter** (Google Fonts), weights 400, 500, 600, 700 and 800, with the system sans-serif as fallback (`Inter, system-ui, sans-serif`). Inputs and buttons inherit the same font. Numbers in tables use tabular figures so columns line up.

| Style | Size (phone → web) | Weight | Letter spacing | Used for |
| --- | --- | --- | --- | --- |
| Display (hero title) | 27 → 42 → 52 px, line height 1.08 to 1.15 | 800 | −0.025 to −0.035em | Home hero headline |
| Page title (H1) | 22 → 24 px | 800 | 0 | Screen titles (My list, Market prices, Review queue) |
| Section title (H2) | 19 to 22 → 28 px (Why buy direct) | 800 | −0.01 to −0.02em | Shop by produce, Fresh listings, How it works |
| Bar title | 18 px | 700 | 0 | Back-arrow headers on inner screens |
| Card title | 13.5 → 16 px | 700 | 0 | Product card title |
| Price on card | 15 → 17 px, green | 800 | 0 | Asking price |
| Button | 15 px (16 px hero) | 700 | 0 | Pill buttons |
| Body | 14 to 15 px, line height 1.5 to 1.7 | 400 to 500 | 0 | Paragraphs, inputs, list rows |
| Label | 13 px | 600 | 0 | Form labels, small buttons, chips |
| Meta / hint | 12 px | 400 to 600 | 0 | Updated dates, seller lines, notes |
| Eyebrow | 12 px, uppercase | 700 | +0.05em | WHY BUY DIRECT, FOR SELLERS, YOUR PLAN |
| Status pill | 11 px | 600 | 0 | Status words and Demo tags |

No text below 11 px. Farmer screens use the larger end (15 px body, 50 px buttons).

### Shape, spacing and elevation

- **Corners:** buttons, chips, pills and avatars fully round (999 px); cards 18 px; inputs 14 px; list photos 12 to 16 px; sheets 22 px on web.
- **Spacing:** page side padding 16 px on phone, 32 px on web; content width up to 1160 to 1240 px; farmer and form screens in one centered column of about 620 px; grid gaps 12 px phone, 18 to 24 px web.
- **Elevation:** flat by default with a 1 px border. Product cards lift on hover (soft shadow). Web modals and carousel arrows carry the only strong shadows.

### Components

- **Buttons:** primary = solid green pill, 50 px tall, white bold text. Secondary = white pill with 1.5 px green border. Danger = white pill, red text, light red border. Small = 36 px pill with grey border. One primary button per screen.
- **Inputs:** 48 px tall, 14 px corners, label above in 13 px semibold, help text under in muted 12 px.
- **Filter pills and chips:** round dropdowns under the search bar; selected chip is green (filled) or light green.
- **Product card:** square photo, title, seller name with the green verified tick, price (or “Ask the seller”). Nothing else on the card: location, quantity, minimum order and dates live on the detail page. A small “Demo” tag marks sample data.
- **Fresh listings carousel (web):** full-width dark green band with white title, endless loop, three full cards centered and half cards fading to transparent on both sides, white round arrows floating over the edges, a thin white position bar below. On phone it is a simple swipe row.
- **Status pill:** neutral grey (#F1F4F2) pill with coloured text: green Active/Approved, dark grey Pending, brown Needs confirmation/Changes requested/Open, grey Paused/Draft/Dismissed, red Sold out/Rejected/Suspended/Blocked/Hidden.
- **Avatars and photos:** sellers have a round avatar (their photo or farm logo, or white initials on green). Listings use real produce photos, square on cards; if a photo fails to load, a simple drawn icon shows instead. Photos are compressed before upload.
- **Modals and sheets:** centered dialog with × on web; bottom sheet with a handle on phone. Same content in both.
- **Toasts:** short message in white on dark (#14261C), 13 px, 16 px corners, near the bottom after an action (“Renewed for 30 days. Buyers see it as fresh.”).
- **Empty states:** dashed grey box with one line of help and one button.
- **Icons:** simple line icons in dark text colour, about 2 px stroke. No coloured icon backgrounds.

### Language (EN / FR)

Every visible string has an English and French version; the globe icon in the top bar switches instantly and the seller Settings page has the same choice. Write short, plain sentences in both languages. Use XAF for money and spell out units (kg, bags, crates, tonnes, bunches, heads).

### Offline and installable app (PWA)

- Installed from the browser to the home screen; no Play Store. Install banner on Home, steps in the Install sheet.
- Listings the buyer opened are kept on the device and open with no network. The offline banner explains what is shown.
- Seller drafts and new listings are saved on the phone and sent when the network is back. Nothing typed is lost.
- Wi-Fi icon in the top bar shows online (green) or offline (grey).

### Simplicity rules for farmers

1. One main action per screen, as a big full-width button (“+ Sell new produce”, “Yes, I still have it”).
2. Plain words, no jargon: “Still available”, “Mark sold out”, “Pause (hide from buyers)”.
3. Few items per screen; long forms are split into numbered steps with a progress bar.
4. Every status comes with one sentence that says what it means and what to do.
5. Big touch targets: 50 px buttons, 48 px inputs, 40 px back button.
6. Their phone number is never shown; reassure them where they type it.
7. A support phone number is on the dashboard.
8. No features beyond the agreed scope.

## Open items

These are not decided yet. The prototype shows placeholders for them.

| Item | Where it shows | What is needed |
| --- | --- | --- |
| Market price source | Prices page shows \[PRICE\] and \[PRICE SOURCE\] | Pick who collects prices, which markets and how often. Each price must show source, market, date and unit |
| Bundle prices | \[PRICE\] XAF on Starter, Grower, Cooperative; \[TOTAL\] XAF admin revenue | Set prices and durations |
| Payment provider | Mock MTN Mobile Money and Orange Money flow | Choose the provider or aggregator; the real flow must confirm payment before adding listing space |
| Support contacts | \[SUPPORT NUMBER\] on the dashboard; WhatsApp and email support on Help | Official numbers and email |
| SMS and WhatsApp sending | OTP codes, approvals, reminders, reasons | Choose an SMS provider and the WhatsApp alert method |
| Search by photo | “Coming soon” sheet | Decide if and when to build it |
| Pilot regions and categories | Admin Categories & regions | Confirm the first regions and crops |
| Product photos | Demo photos from Unsplash, drawn icons as fallback | Real photos come from sellers; agree a policy for listings without a photo |
| Category fallback icons | Shown only when a photo fails to load; they use soft coloured tints | Make them neutral grey to match the colour rules |
| Admin attention tiles | Overview “Needs your attention” uses light blue and light yellow tints | Make them neutral to match the colour rules |
| Buyer request history for buyers | Requests are logged for sellers and admin only | Decide if buyers should see their own past requests |
| Terms and privacy notice | Not in the prototype | Needed before public launch (spec section 11) |
