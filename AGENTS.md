# Rules for working on AgriDirect

Read this file before changing anything. It applies to people and to AI coding helpers.
Keep it short: if a rule is only about one folder, put it in that folder's `README.md`.

## 1. Before writing code

1. **Design first.** A new feature needs a short note in `docs/` (copy `docs/templates/feature.md`). If the request is vague, stop and ask.
2. **Check the roadmap.** Open `docs/progress.md` and work on the next unchecked item. Tick it when done.
3. **Big choices are written down.** A choice about stack, data or architecture gets a decision note in `docs/architecture/decisions/` (copy `docs/templates/decision.md`).
4. **No extra features.** Build what the docs describe, nothing more.

## 2. Product rules (never break these)

- **Accounts only for farmers, cooperatives and admins.** Buyers have no password: on their first Call or Send request they give name and phone and confirm one code; the device stays signed in (Keycloak offline token). On a new device, phone + code restores their name and history.
- **Contact happens outside the app**: WhatsApp or a phone call. Every request is logged for the seller and admins.
- **No seller goes live without an admin check.** Listings are reviewed before they are public.
- **Listings carry** "available until" and "minimum order", and sellers are asked to confirm availability after a set time.
- **Listing limit per seller**; more listings need a paid bundle (Mobile Money).
- **Never show** a private phone number or email publicly.
- **Works offline and on 3G.** Installable PWA, English and French everywhere.

## 3. Design rules

- Dark green `#14532D`, light green `#DCFCE7`, grey-white `#F6F8F7`, text `#14261C`, font Inter, pill buttons.
- Minimal colour: **no colourful icon tiles or blobs**. Status as coloured text on neutral grey.
- **Farmer screens are very simple**: big buttons, plain words, few items per screen.
- Product cards: photo, title, seller name with check, price. Details go on the listing page.
- Full guide: `docs/product/product-and-design.md` ("Design guide").

## 4. How the code is organised

- `frontend/` talks to `backend/` only through the HTTP API, and to Keycloak only for sign-in.
- API layers, in this order: **route → handler → service → repository → database**. Handlers stay thin. SQL lives only in repositories.
- The API takes the user and role from the Keycloak token, never from the request body.
- App: screens assemble components; data access goes through hooks; nothing in a screen calls the API directly.
- One file does one job. Split a file when it passes about 300 lines.

## 5. Safety

- The repository is **public**. Never commit passwords, keys, tokens, real phone numbers or personal data. Use `.env` (ignored by git); copy `.env.example`.
- Validate every input on the server, even if the app already checked it.
- Images are built in GitHub Actions, never on the server.

## 6. Git

- Branches: `feat/short-name`, `fix/short-name`, `docs/short-name`, `chore/short-name`, cut from `develop`.
- Pull requests go to `develop`. Only `develop` goes to `main`, through a pull request; each merge into `main` is a release and a deploy (see `docs/architecture/ci-cd.md`).
- Commits use Conventional Commits: `type(scope): what changed`, e.g. `feat(app): add produce filters`.
  Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `style`, `revert`.
- Small pull requests, one topic each, using the PR template.

## 7. Before saying "done"

- App: `npm run lint`, `npm run typecheck`, `npm test` pass.
- API: `cargo fmt`, `cargo clippy` and `cargo test` pass.
- Keycloak extension: `mvn verify` passes.
- `docs/progress.md` is updated.
