# Mobile Application Guide

Last updated: 2026-12-21
Location: `mobile/`
Stack: Expo SDK 58, React Native 0.88, React 19.3, TypeScript, Expo Router

The mobile app is a native application separate from the Next.js website. It calls the deployed
Express API directly over HTTPS and shares no UI code with the website. There is no WebView and
no second backend.

## Active entry point

- `mobile/package.json` → `"main": "expo-router/entry"`.
- Routes live in `mobile/app/`; every file is a screen and `_layout.tsx` files define navigators.
- `mobile/App.tsx`, `mobile/index.ts` and `mobile/src/` are the original React Navigation
  prototype. They are **intentionally preserved and unused**; do not delete them.

## Structure

```
mobile/
  app/
    _layout.tsx                  Root providers, session/bootstrap gate, global banners
    index.tsx                    Entry redirect (onboarding / tabs)
    onboarding/index.tsx         First-run slides, guest and auth entry
    auth/                        login, register, forgot/reset password, email verification
    (tabs)/                      home.tsx, categories.tsx, enquiry.tsx, compare.tsx, profile.tsx
    products/index.tsx           Paginated catalogue, sorting and filters
    products/[slug].tsx          Product detail, enquiry deep link, comparison
    search/index.tsx             Debounced search with recent searches
    enquiries/index.tsx          My enquiries list (auth)
    enquiries/[id].tsx           My enquiry detail (auth + ownership)
    profile/edit.tsx             Business profile editing (PATCH /api/auth/me)
    settings/index.tsx           API status, legal placeholders, sign out
  components/
    common/                      FormField, PrimaryButton, StatePickerModal, StateViews, StatusBanners
    forms/EnquiryForm.tsx        Guest/auth enquiry form with product picker
    products/                    ProductCard, FilterModal, StockBadge
  config/env.ts                  EXPO_PUBLIC_API_URL validation and app constants
  constants/market.ts            Indian states, status labels, storage keys, product constants
  context/                       Auth, Network, Compare providers
  services/                      Thin typed API clients (api, auth, products, categories, enquiries)
  theme/tokens.ts                Colour, spacing, radius and typography tokens
  types/                         Shared TypeScript interfaces
  utils/                         Validators, INR/date/address formatters, comparison builder
  tests/                         Node-based unit tests (tsconfig.test.json → .test-build)
```

## API configuration

`EXPO_PUBLIC_API_URL` is the only backend setting bundled into the app. Copy
`mobile/.env.example` to `mobile/.env` (gitignored).

- Release (confirmed): `https://retail-cash-backend.onrender.com/api`
- Local Android emulator only: `http://10.0.2.2:5000/api`
- Local iOS simulator only: `http://localhost:5000/api`

`mobile/config/env.ts` validates the URL at startup:

- Rejects placeholders containing `<` or `>`.
- In non-development builds, requires `https://`.
- In non-development builds, rejects `localhost`, `127.0.0.1` and private LAN ranges
  (`10.x`, `192.168.x`, `172.16–31.x`).

A release build therefore cannot silently depend on a laptop, Metro, localhost or a LAN address.

## Networking and session behaviour

- `services/api/client.ts` centralises `fetch`, JSON parsing, timeouts (30 s) and error mapping.
- GET requests retry twice on transient statuses (`408`, `502`, `503`, `504`); mutations never
  retry automatically, preventing duplicate enquiries.
- Render free instances can sleep. A cold start within the timeout is handled as a slow
  response; a timeout shows a message suggesting a retry rather than clearing the session.
- 401 responses trigger a single registered unauthorized handler that clears the session and
  shows a re-authentication banner. Network/timeout failures do **not** clear a saved token.
- The JWT is stored in `expo-secure-store`. No secrets, database URIs or admin credentials exist
  in the mobile source or bundle.
- `context/NetworkContext.tsx` monitors connectivity with `@react-native-community/netinfo`;
  offline and reconnection banners are rendered globally.
- Comparison selections (maximum four products) are persisted on-device.

## Feature scope

Implemented: onboarding, guest browsing, registration, login, email verification and resend,
password recovery, catalogue browsing, categories, search, product detail, comparison, guest and
authenticated enquiries, enquiry history/detail, profile editing, settings and API health display.

Authentication action links open the web verification/reset pages or the corresponding Expo
routes through the `retailcashsupplies` scheme. The backend uses only a local mock transport in
development/test; link previews appear in backend logs, not in an inbox. Production mail delivery
is intentionally unavailable until a provider is approved and configured.

Not implemented by design: shopping cart, checkout, payments and order tracking. These require
separate stakeholder approval and are out of scope for this milestone.

## Commands

Run from the repository root (PowerShell). Binaries are invoked directly because the repository
path contains spaces and `&`, which upsets `npx`/shell wrappers.

```powershell
npm --prefix mobile start            # Expo dev server
npm --prefix mobile run android      # Open Android emulator
npm --prefix mobile run typecheck    # tsc --noEmit
npm --prefix mobile test             # typecheck tests + run unit tests
npm --prefix mobile run lint         # ESLint (flat config)
```

With the mobile directory as the working directory:

```powershell
node ".\node_modules\expo\bin\cli" config --type public
npm exec --yes --package expo-doctor -- expo-doctor
node ".\node_modules\expo\bin\cli" export --platform android --output-dir .\dist
```

## Linting

ESLint uses the Expo flat config (`eslint.config.js`) with `eslint-config-expo`. The preserved
legacy prototype and generated output are ignored. `react-hooks/set-state-in-effect` is kept as
a **warning** because data-loading effects intentionally call async loaders that set loading
state; the lint gate fails only on errors.
