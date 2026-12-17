# frontend/ – the AgriDirect app

Expo + React Native + TypeScript. Shipped first as a PWA (installable website) for phones and computers; the same code can be built for Android (Play Store) later.
For now `frontend/` holds a one-screen starter (`src/app/Home.tsx`) so the checks and the Docker image have something to run. Real screens follow the prototype and `docs/product/product-and-design.md`.

## Commands

```sh
npm ci                # install exactly what package-lock.json lists
npm run web           # open the app in your browser
npm run typecheck     # TypeScript
npm run lint          # ESLint
npm run format:check  # Prettier (npm run format to fix)
npm test              # Jest
npm run build:web     # build the PWA into dist/
```

Node version: see `.nvmrc`. The Docker image serves `dist/` with Caddy (`Caddyfile`) on port 8080.

## Folders

```text
frontend/
├── src/
│   ├── app/          screens and navigation (Expo Router later: one file = one screen)
│   ├── components/   reusable pieces of interface (pill buttons, listing cards, sheets)
│   ├── features/     one folder per feature (listings, contact requests, bundles, admin review)
│   ├── hooks/        data access used by screens
│   ├── api/          calls to the backend
│   ├── db/           local storage for offline use (IndexedDB on web)
│   ├── sync/         the offline outbox
│   ├── theme/        colours, fonts, spacing
│   └── i18n/         English and French texts
├── public/           manifest.json and other files copied as they are
├── assets/           icons, fonts and images
└── tests/
```

## Rules for this folder

- Install packages with `npx expo install <package>`, not `npm install <package>`.
- Expo changes often: check the docs for the Expo version in `package.json` before using an API.
- Never edit `ios/` or `android/` by hand; they are generated.
- Screens never call the API directly: screen → hook → `src/api/` or `src/db/`.
- Every text shown to people has an English and a French version.
- Farmer screens stay very simple: big buttons, plain words, few items per screen.
- Before "done": lint, typecheck and tests pass.
