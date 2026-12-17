# Feature: Theme, components and languages (Phase 2, first item)

**Status:** draft
**Date:** 2026-12-17

The first Phase 2 item in [progress.md](../progress.md): "Theme and components from the prototype, EN/FR". It builds the base that every screen uses. It builds no screen.

## Who needs it and why

Every later screen (buyer, farmer, admin) is assembled from the same colours, type, components and translations. Building them once, exactly like the clickable prototype, keeps all screens identical to what was approved, on phone and on web.

## The source of truth

The clickable prototype (`agriDirectPrototype/`, six frames: Web and Phone for Buyer, Farmer, Admin). It is **not committed**: it is 4 MB and the repository check refuses files over 1 MB. It is one shared app (`Main.dc.html`) shown in six frames, so one design covers phone and web.

Order of precedence: the prototype, then [product-and-design.md](../product/product-and-design.md) (its design guide already matches the prototype's CSS), then the spec. Where the repository's `frontend/src/theme/colors.ts` differs from the design guide, the guide wins. Today `muted` is `#5B6B62`; the guide and the prototype use `#56665C`.

## What is built

1. **Tokens** in `frontend/src/theme/`: colours, type scale, radii, spacing, elevation, breakpoints. Values come from the design guide and are checked against the prototype CSS.
2. **Fonts**: Inter 400 to 800, bundled with the app (not loaded from Google), so the first screen and offline use look the same.
3. **Components** in `frontend/src/components/`, one file each, with tests:

| Component | Prototype class | Notes |
|---|---|---|
| Button (primary, secondary, danger, small) | `.bp` `.bs` `.bd` `.bsm` | Pill, 50 px (small 36 px). One primary per screen. |
| Input, label, help text | `.inp` `.lbl` | 48 px, 14 px corners. |
| Card | `.card` | White, 1 px `#E4EAE6`, 18 px corners. |
| Product card | `.pc` `.ph` | Photo, title, seller with check, price. Hover lift on web. |
| Status pill | `.pill` | Coloured text on neutral `#F1F4F2`. |
| Screen bar with back button | `.hdr` `.ht` `.back` | 40 px back button. |
| List row | `.mrow` | |
| Chip and filter pill | | Selected = green or light green. |
| Sheet / modal | `.sov` `.sbox` | Bottom sheet on phone, centred dialog from 760 px. |
| Toast | | White on `#14261C`, 13 px. |
| Empty state | | Dashed grey box, one line, one button. |
| Icons | `IC` paths | Line icons, 2 px stroke, dark text colour. Paths copied from the prototype. |
| App shell | | Web: top header with pill nav. Phone: slim top bar plus bottom tabs. |

4. **Languages**: i18next with EN and FR files, a language switch (globe icon), and locale formatting of dates, numbers and XAF. The French wording comes from the prototype (about 780 strings), moved into translation keys.

## What the user sees

Nothing new on its own. The result is checked on a small "kitchen sink" screen in development that shows every component in both languages at phone width and at web width, next to the prototype.

## Responsive rules (from the prototype)

- Below 760 px: phone layout. From 760 px: web layout. From 1040 px: wide layout (4-column grid, wider content, larger text).
- Page side padding 16 px phone, 32 px web. Content up to 1160 px, 1240 px when wide. Forms and farmer screens in one centred column of 620 px.
- The prototype scales text with CSS `zoom` (0.92 on phone, 1.12 when wide). React Native has no `zoom`, so the tokens carry a size scale per breakpoint instead (see open questions).

## What is stored

Only the chosen language, kept on the device (and per user after sign-in, later). No new tables.

## Works offline? How?

Yes. Fonts and icons are in the app bundle; translations are bundled JSON. No network is needed to draw any component.

## Out of scope

- Any screen (Home, Produce, listing, seller, farmer and admin screens): the next Phase 2 items.
- Real photos: supplied by the founder. Until they arrive, components show the grey `#E9EEEA` placeholder.
- The Unsplash links in the prototype are for demo only and are not shipped.
- Language in the URL (`/en`, `/fr`) for search engines: added with the public pages.
- Dark mode.

## Open questions

1. **Scaling instead of `zoom`.** Proposal: a `scale` value per breakpoint (0.92 / 1 / 1.12) that multiplies font sizes and fixed heights in the tokens. To confirm by side-by-side check against the prototype.
2. **Produce circles.** The prototype code holds tinted colour tiles with icons for the 8 categories, but the design guide forbids colourful tiles and says products are shown by photo. Proposal: photo circles (as on the prototype Home) and, when a photo fails, a line icon on grey `#E9EEEA`.
3. **Which photos go where.** Hero, 8 produce categories, listing demo photos. The founder will provide them; a short list of file names and slots is needed.
4. **French strings as keys.** The prototype stores French as an English-to-French map. Proposal: derive keys from it once, then review the French wording with the founder.
