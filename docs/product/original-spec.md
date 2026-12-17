# Original requirements brief

<!-- markdownlint-disable MD029 -->

> The founder's requirements brief (v1.0, 10 December 2026), converted from Word to Markdown on 2026-12-17. It is kept as written. Later decisions replace parts of it (phone sign-in instead of email and password, buyers without password accounts, contact by Call and WhatsApp instead of in-app offers, paid listing bundles): see [product-and-design.md](product-and-design.md) and [architecture.md](../architecture/architecture.md).

**AGRIDIRECT**

**SOFTWARE REQUIREMENTS & PROTOTYPE DEVELOPMENT BRIEF**

*A digital agricultural marketplace connecting farmers directly with buyers*

Project owner: AgriDirect Founder  
Document version: 1.0 \| Date: 10 December 2026

**PRODUCT VISION**

> Make agricultural trade more transparent, accessible and rewarding by helping farmers and cooperatives reach serious buyers, while helping buyers discover reliable produce and suppliers.

## 1. Executive summary

AgriDirect is a digital agricultural marketplace. It is intended to reduce the information and market-access gap between smallholder farmers and agricultural buyers by allowing farmers, farmer groups and cooperatives to present available produce directly to buyers, processors and exporters.

The first prototype should demonstrate the complete core journey: a farmer or cooperative registers, creates a produce listing, a buyer discovers and reviews that listing, the buyer submits an enquiry or offer, and both sides can follow the status of the discussion or order. An administrator supervises users and listings.

The product should be designed for a Cameroon-first pilot and a later expansion to other markets. The interface must be mobile-first, usable on lower-cost Android phones and reasonable mobile data connections, and structured to support English and French. Prices should support XAF (FCFA) first, while allowing other currencies to be added later.

This document defines the prototype scope, user roles, screens, workflows, data structure, technical expectations, security considerations and acceptance criteria. The engineer should treat it as the build specification and flag any decision that needs founder approval before implementing it.

## 2. The problem AgriDirect addresses

- Many smallholder farmers do not have reliable direct access to larger buyers, processors or exporters.

- Farmers may lack timely information about market prices, buyer demand, quality requirements and available selling opportunities.

- Intermediaries can hold a strong position in the value chain because farmers have limited bargaining power and limited visibility of alternative buyers.

- Buyers can struggle to discover suppliers, compare available quantities and locations, obtain consistent product information and establish traceability.

AgriDirect's role is to improve discovery, information flow and direct communication. The prototype must not claim to guarantee fair prices, product quality, delivery or payment. Those outcomes require verification processes, operating procedures and trusted partners that will be developed and tested over time.

## 3. Product objectives and success measures

| **Objective**                  | **What the prototype should demonstrate**                                                           | **Suggested pilot measure**                             |
|--------------------------------|-----------------------------------------------------------------------------------------------------|---------------------------------------------------------|
| Improve farmer market access   | Farmers can create profiles and publish available produce.                                          | Number of approved farmer profiles and active listings. |
| Help buyers source produce     | Buyers can search, filter and enquire about listings.                                               | Buyer enquiries and qualified buyer accounts.           |
| Increase transparency          | Listings show quantity, unit, location, description, indicative price if supplied, and update date. | Share of listings with complete information.            |
| Support direct negotiation     | Buyers can send offers/enquiries and farmers can respond.                                           | Offers received and response rate.                      |
| Build trust and accountability | Admin can review profiles/listings and record verification status.                                  | Listings reviewed; verification status coverage.        |
| Work in real conditions        | Responsive, lightweight, bilingual-ready interface.                                                 | Successful use on mobile; page load and error feedback. |

Do not hard-code targets before the founder and pilot partners agree on the initial geography, crop categories and number of participating farmers.

## 4. Target users and permissions

| **User role**              | **Main needs**                                                   | **Permissions in prototype**                                                                                                                 |
|----------------------------|------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------|
| Visitor                    | Understand AgriDirect and browse public marketplace content.     | View public pages and active listings; cannot submit offers until registered.                                                                |
| Farmer                     | Present produce, manage availability and receive buyer interest. | Create/edit own profile and listings; view enquiries/offers for own listings; respond to offers.                                             |
| Cooperative / farmer group | Represent a group of producers and aggregate supply.             | Create organisation profile; publish listings on behalf of group; manage group contact details. Individual member management can be phase 2. |
| Buyer                      | Find suitable produce and contact suppliers.                     | Create buyer profile; search active listings; save listings; submit enquiries/offers; track own requests/orders.                             |
| Administrator              | Maintain quality and safety of platform information.             | Review users/listings, approve/reject/suspend, manage categories, view activity and audit actions.                                           |

A user account must have one primary role at registration for the MVP. The system should be designed so that multi-role accounts can be added later without redesigning the database.

## 5. Prototype scope: what must be built now

### 5.1 Public website

- Home page with AgriDirect value proposition, clear calls to action for farmers and buyers, how-it-works section, and featured marketplace listings.

- Marketplace page with search, filters and listing cards.

- Listing detail page with complete product information, supplier profile summary and an enquiry/offer call to action.

- About page explaining the problem, mission and operating principles.

- Contact/help page with a contact form or clearly displayed official contact details supplied by the founder.

- Language selector for English and French. If full translations are not ready, build the language framework and translate the main navigation, buttons, form labels and error messages first.

### 5.2 Registration, login and profiles

- Email/password registration and login for the prototype; design the account model so phone-based verification can be added.

- During registration, user selects Farmer, Cooperative or Buyer.

- Collect only essential details: full name, email, phone, role, region, town/community and (where relevant) organisation name.

- Allow users to edit their own profile.

- Show a clear account status: pending, active, rejected or suspended. The administrator can change this status.

- Do not display private phone numbers or email addresses publicly by default. Show a contact action or controlled enquiry workflow instead.

### 5.3 Produce listings

- Farmers and cooperatives can create, save, edit and deactivate their own listings.

- Required fields: produce title, category, quantity, unit, location and at least one description or product detail.

- Optional fields: indicative asking price, currency, harvest/availability date, quality/grade, variety, packaging, minimum order quantity, photos and delivery/pick-up notes.

- Listing status: Draft, Pending review, Active, Paused, Sold/Unavailable, Rejected.

- New listings should enter Pending review until approved by an administrator during the pilot.

- A listing must show when it was last updated. Old listings should be flagged as needing confirmation or automatically expire after a configurable period.

### 5.4 Search and discovery

- Search by produce name or keyword.

- Filter by category, region/location, availability, supplier type and indicative price range where a price exists.

- Sort by newest, recently updated and (if price data exists) price.

- Provide an empty state when no results match, with a way to clear filters.

- Only Active listings are visible in public search.

### 5.5 Buyer enquiries and offers

- A logged-in buyer can send an enquiry or offer against a listing.

- Enquiry/offer form fields: requested quantity, proposed price (optional for a general enquiry), currency, message and preferred contact method.

- The farmer/cooperative receives an in-app notification and can view the request in a dashboard.

- Farmer can respond with a message, accept, decline or propose a revised price/quantity. Keep a timestamped conversation or offer history.

- Status values: New, Responded, Counter-offer, Accepted, Declined, Withdrawn, Closed.

- Acceptance means the parties have agreed in principle; it must not be presented as proof that payment or delivery has occurred.

### 5.6 Basic order tracking

- When an offer is accepted, allow the parties or administrator to create a simple order record.

- Order fields: listing, buyer, farmer/cooperative, agreed quantity, agreed unit price, currency, agreed total, fulfilment notes, status and timestamps.

- Order statuses: Awaiting confirmation, Confirmed, Preparing, Ready for collection/dispatch, In transit (optional), Completed, Cancelled, Disputed.

- The MVP is a coordination and record-keeping tool. Do not build escrow, wallet, payment collection or automated settlement unless separately approved and legally/operationally assessed.

### 5.7 Administrator dashboard

- Dashboard summary: registered farmers, buyers, cooperatives, pending listings, active listings, open enquiries/offers and orders.

- Review a new user or listing; approve, reject, request changes or suspend.

- Search and view user/listing records.

- Manage produce categories and supported regions.

- View basic activity log: who changed a listing or status and when.

- Admin-only actions must be protected by role checks on the server, not just hidden buttons in the browser.

## 6. Detailed user journeys

### Journey A — Farmer publishes produce

1. Farmer opens AgriDirect and chooses Create account.

2. Farmer selects Farmer, enters contact and location details, and submits registration.

3. System creates the account and profile; the user verifies email if email verification is enabled.

4. Farmer signs in and sees a farmer dashboard with profile completion and listing status.

5. Farmer selects Add produce and completes the listing form, including quantity and unit.

6. Farmer previews the listing and submits it for review.

7. Administrator reviews the listing and approves it, rejects it with a reason, or requests changes.

8. Once approved, the listing appears in the public marketplace and can receive buyer enquiries.

9. Farmer views enquiries, responds or makes a counter-offer, and updates availability when produce is no longer available.

### Journey B — Buyer finds and contacts a supplier

10. Buyer visits the marketplace and searches by crop/product.

11. Buyer applies filters such as region, category and quantity.

12. Buyer opens a listing and reviews supplier details, quantity, unit, location, photos and availability.

13. Buyer signs in or creates a Buyer account if not already authenticated.

14. Buyer submits an enquiry or offer with required quantity and message.

15. System records the request and notifies the farmer/cooperative in the dashboard.

16. Buyer tracks the request status and any response or counter-offer.

17. If both sides agree, an order record can be created and updated through fulfilment.

### Journey C — Administrator reviews a listing

18. Administrator signs in through a protected admin account.

19. Admin opens the Pending listings queue.

20. Admin checks that the listing has a valid category, realistic quantity/unit, location and useful description.

21. Admin approves, rejects with a reason, or requests corrections.

22. System records the decision, administrator identity and timestamp.

23. Approved listing becomes visible; rejected listing remains private to its owner and admin.

## 7. Screens and page-level requirements

| **Screen**             | **Must contain**                                                                                                   | **Key actions**                           |
|------------------------|--------------------------------------------------------------------------------------------------------------------|-------------------------------------------|
| Home                   | Brand, language selector, headline, farmer/buyer CTAs, how it works, featured listings, footer.                    | Browse marketplace; register/sign in.     |
| Marketplace            | Search bar, filters, sort, listing cards, pagination or load more.                                                 | Search, filter, open listing.             |
| Listing detail         | Title, category, images, quantity/unit, location, availability, price if supplied, supplier summary, updated date. | Enquire / make offer; save listing.       |
| Register               | Name, email, password, phone, role, location; organisation name for cooperative.                                   | Create account; validate fields.          |
| Login / reset password | Email/password, forgot password link, clear errors.                                                                | Sign in; request password reset.          |
| Farmer dashboard       | Profile status, own listings, new enquiries, listing status indicators.                                            | Add/edit/pause listing; reply to enquiry. |
| Buyer dashboard        | Saved listings, enquiries/offers, order statuses.                                                                  | Review request; withdraw; follow order.   |
| Admin dashboard        | Metrics, pending queue, users, listings, categories, activity.                                                     | Approve/reject/suspend/manage.            |
| Create/edit listing    | Produce fields, photo upload, preview, save draft and submit.                                                      | Save, submit, update.                     |
| Enquiry/offer detail   | Buyer request, message thread/history, quantities, prices, status timeline.                                        | Respond, counter, accept, decline.        |

## 8. Data model and database entities

Use a relational database (recommended: PostgreSQL). The following is the minimum logical data model. You may refine field names and relationships but must preserve the business meaning.

| **Entity**         | **Core fields / relationships**                                                                                                                                                                                                                                         |
|--------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| profiles           | id (same as auth user id), full_name, email, phone, role, region, town, organisation_name, verification_status, account_status, created_at, updated_at.                                                                                                                 |
| produce_categories | id, name_en, name_fr, slug, active, sort_order.                                                                                                                                                                                                                         |
| produce_listings   | id, owner_profile_id, title, category_id, description, quantity, unit, minimum_order_quantity, indicative_price, currency, region, town, quality_grade, variety, harvest_date, availability_date, status, reviewed_by, review_note, created_at, updated_at, expires_at. |
| listing_images     | id, listing_id, storage_path, alt_text, sort_order, uploaded_at.                                                                                                                                                                                                        |
| enquiries_offers   | id, listing_id, buyer_profile_id, seller_profile_id, request_type, quantity, unit, proposed_price, currency, message, status, created_at, updated_at.                                                                                                                   |
| offer_messages     | id, enquiry_offer_id, sender_profile_id, message, attachment_path (optional), created_at.                                                                                                                                                                               |
| orders             | id, listing_id, buyer_profile_id, seller_profile_id, enquiry_offer_id, quantity, unit, agreed_unit_price, currency, total_amount, fulfilment_notes, status, created_at, updated_at.                                                                                     |
| notifications      | id, recipient_profile_id, type, title, body, related_entity_type, related_entity_id, read_at, created_at.                                                                                                                                                               |
| admin_audit_logs   | id, admin_profile_id, action, entity_type, entity_id, before_data, after_data, created_at.                                                                                                                                                                              |

Use UUID primary keys, foreign keys, created/updated timestamps and indexes for commonly filtered fields (status, category, region, listing owner, buyer, seller and created_at). Store money as decimal/numeric values, never floating-point values. Keep the currency code with every monetary amount.

## 9. Recommended technical architecture

Recommended stack (unless you have better proposals or alternative):

- Frontend: Next.js with React and TypeScript.

- Styling: Tailwind CSS or a consistent component system with accessible responsive components.

- Backend: Next.js server-side route handlers/server actions or a separate API service if the engineer can justify the operational cost.

- Database and authentication: Supabase (PostgreSQL + Auth).

- File storage: Supabase Storage for listing images, with file type/size checks.

- Source control: GitHub repository named Agridirect, default branch main, feature branches and meaningful commits.

- Deployment: Vercel or an equivalent managed host; separate development/staging and production environments.

Keep the frontend, business logic and database access clearly separated. Do not put privileged database keys in browser code. Use environment variables and document setup in README.

## 10. API behaviour (minimum)

| **Method / endpoint (example)**      | **Purpose**                                  | **Access / expected behaviour**                                      |
|--------------------------------------|----------------------------------------------|----------------------------------------------------------------------|
| GET /api/listings                    | List active produce listings.                | Public; supports search/filter/sort/pagination.                      |
| GET /api/listings/:id                | Get one listing and public supplier summary. | Public only if listing is Active.                                    |
| POST /api/listings                   | Create listing.                              | Authenticated Farmer/Cooperative; create as Pending review or Draft. |
| PATCH /api/listings/:id              | Update own listing.                          | Owner or admin only; validate changed fields.                        |
| POST /api/listings/:id/enquiries     | Create buyer enquiry/offer.                  | Authenticated Buyer; validate quantity and listing status.           |
| GET /api/me/enquiries                | View enquiries/offers for current user.      | Authenticated; return only records involving user.                   |
| PATCH /api/enquiries/:id             | Respond/change offer status.                 | Only relevant buyer/seller; enforce allowed status transitions.      |
| GET /api/me/orders                   | View own orders.                             | Authenticated buyer/seller only.                                     |
| GET /api/admin/overview              | Dashboard counts.                            | Admin only.                                                          |
| PATCH /api/admin/listings/:id/review | Approve/reject/request changes.              | Admin only; record audit log.                                        |

All endpoints must return predictable JSON, correct HTTP status codes, validation messages and safe error responses. Never trust role, owner id, price or status values supplied by the browser without checking them on the server.

## 11. Security, privacy and trust requirements

- Enable database Row Level Security (RLS) and write explicit policies for every table.

- A farmer/cooperative can only edit its own profile and listings. A buyer can only see and manage its own enquiries and orders. Users cannot grant themselves admin status.

- Admin role must be assigned through a controlled server-side process, not a public registration field.

- Validate and sanitize all inputs on the server; use parameterized database operations.

- Restrict uploaded images by file type and size; generate safe file names and do not allow executable uploads.

- Use HTTPS in production, secure session handling, password reset flow and rate limiting for authentication and enquiry endpoints.

- Collect only information needed for the pilot. Do not expose private contact information without user consent.

- Record administrative approvals, rejections and suspensions in an audit log.

- Provide clear terms, privacy notice and a way to report suspicious listings or users before public launch.

The prototype must be security-tested before real users, private contact data or commercial transactions are onboarded. A visible interface alone is not a secure implementation.

## 12. UX, accessibility and performance

- Mobile-first design; test at common Android phone widths as well as desktop and tablet.

- Keep pages lightweight and avoid unnecessary animation, large video backgrounds and heavy dependencies.

- Compress and resize listing images; lazy-load images below the fold.

- Use readable font sizes, strong contrast, visible focus states, labels for every form control and clear validation messages.

- Use simple language and familiar agricultural terms. Avoid assuming every farmer is highly digitally literate.

- Design for intermittent/slow connectivity: show loading states, retry options and helpful offline/error messages. Do not silently lose a form submission.

- Use English and French translation keys rather than hard-coding interface text in components.

- Display dates, quantities, units and currencies consistently. Avoid ambiguous number formats.

## 13. Prototype data and demo content

Seed the prototype with clearly labelled fictional/demo records only. Example categories may include cocoa, coffee, maize, beans, plantain, cassava, rice, palm products and horticultural produce. The engineer must not invent real farmers, certifications, prices, buyer commitments or verified claims.

Example listing fields should demonstrate different units (kg, tonnes, bags, crates) and different regions. Display a visible 'Demo listing' label in development/staging so test data is not mistaken for real inventory.

Do not publish sample price figures as current market prices. If a market-price feature is added later, it must show source, market/location, date/time collected, unit and whether the value is indicative or verified.

## 14. Out of scope for the first prototype

- Integrated mobile money, bank-card payments, escrow or wallet.

- Automated logistics dispatch, fleet tracking or delivery guarantees.

- AI crop disease diagnosis, yield prediction or automated price prediction.

- Full export documentation, customs workflows and regulatory certification.

- Blockchain traceability or claims of end-to-end certified provenance.

- Complex cooperative accounting, farmer credit, insurance or input financing.

- Native Android/iOS applications; the first release is a responsive web application.

These may become later modules after user research and pilot validation.

## 15. Delivery phases and expected outputs

| **Phase**               | **Work**                                                                                          | **Deliverables / exit condition**                                               |
|-------------------------|---------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------|
| 0\. Discovery & setup   | Confirm requirements, user roles, wireframes, repo, environments and database plan.               | Approved page map, clickable/wireframe flow, project setup and README.          |
| 1\. Visual prototype    | Build responsive public pages, marketplace with demo data, listing detail and language framework. | Working frontend that can be tested on mobile and desktop.                      |
| 2\. Accounts & profiles | Authentication, role-based registration, profile editing and dashboards.                          | Farmer, buyer and cooperative accounts can sign in and see role-specific views. |
| 3\. Listings & search   | CRUD listings, image upload, categories, filters and admin review.                                | Farmer can submit listing; admin approves; public can discover active listing.  |
| 4\. Enquiries & orders  | Buyer enquiry/offer, seller response/counter-offer, order creation and status updates.            | End-to-end buyer-to-farmer transaction coordination can be demonstrated.        |
| 5\. Hardening & pilot   | RLS/security review, accessibility, performance, bilingual QA, backup and deployment.             | Staging/production deployment, test report, handover and pilot-ready checklist. |

## 16. Acceptance criteria for the prototype

24. A visitor can open the home page and browse active demo listings on a phone and desktop.

25. A visitor can search and filter listings; the results and empty state behave correctly.

26. A user can register as a Farmer, Buyer or Cooperative and sign in/out.

27. A farmer can create, edit and pause their own listing; they cannot edit another farmer's listing.

28. A new listing is not publicly visible until approved by an administrator.

29. An administrator can approve or reject a listing and the decision is recorded.

30. A buyer can submit an enquiry/offer against an active listing.

31. The seller can view and respond to an enquiry/offer; the buyer can see the updated status.

32. The parties can create and view a basic order record after an offer is accepted.

33. A user cannot access another user's private enquiries, orders or profile-edit functions by changing a URL or request.

34. The app has no exposed service-role secrets and database RLS policies are tested.

35. The main user interface is English/French-ready and the main flows are tested in both languages.

36. The engineer supplies source code, setup instructions, environment-variable list, database migrations/schema, staging URL and known-issues list.

## 17. Testing requirements

- Unit tests for validation, permissions and status transitions.

- Integration tests for registration, listing creation, review, enquiry, response and order creation.

- Role-permission tests for Visitor, Farmer, Buyer, Cooperative and Admin.

- Responsive tests on narrow mobile, tablet and desktop widths.

- Basic accessibility checks: keyboard navigation, form labels, contrast and focus.

- Security checks: RLS, IDOR attempts, unauthorized admin access, file upload validation and rate limiting.

- Failure tests: unavailable database, invalid input, duplicate submission, expired session and network interruption.

The engineer should provide a short test report showing what was tested, what passed, what failed and what remains unresolved.

## 18. Handover requirements

- GitHub repository with clean, readable source code and meaningful commit history.

- README with local setup, install/run/build commands and deployment instructions.

- Database schema/migrations and documented RLS policies.

- List of environment variables with example placeholders only; never commit real secrets.

- Staging URL and production deployment instructions.

- Admin account creation procedure; do not hard-code an admin password in source code.

- Short user guide for farmer, buyer/cooperative and administrator.

- Known bugs, technical debt, third-party services and estimated recurring costs.

- A recorded or live walkthrough of the main end-to-end workflows.
