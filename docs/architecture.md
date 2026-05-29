# Architecture

## Current web architecture (Stage 1 — local-first)
Closet Compass is a client-only Vite + React + TypeScript SPA. There is no server;
everything runs in the browser.

```
src/
  app/            App shell + tab navigation, wrapped in an ErrorBoundary
  features/
    wardrobe/     upload, on-device colour, pluggable detection, editable cards
    weather/      Open-Meteo service + 50-state dashboard
    recommendations/  deterministic engine (rules/ + types)
    trips/        trip form + day/session outfit rendering
    settings/     (reserved for a future standalone settings surface)
  shared/
    components/   ErrorBoundary
    lib/          pure utils: color, temperature, weatherCodes, image, usStates, garmentOptions
    storage/      IndexedDB wardrobe wrapper
    types/        domain.ts (runtime types) + api.ts (future backend contracts)
  main.tsx        entry
```

Data flow: photos → `compressImage` (downscale + EXIF strip via canvas) → `extractColor`
(offline) + optional vision `detectGarment` → `Garment` saved to **IndexedDB**. The trip
planner fetches an Open-Meteo forecast, normalizes it (`toDays`), and the **deterministic
engine** (`planTrip` / `recommendSession`) selects outfits. The engine is the sole
decision-maker; any AI only labels garments or phrases explanations.

### Local-first mode
- Wardrobe lives in IndexedDB on the device; nothing is uploaded.
- Detection config (provider, model, dev-only keys) lives in `localStorage`.
- Works fully offline once a forecast is cached, except the live weather call.

## Future backend mode (Stage 2)
Add Supabase (Auth + Postgres with row-level security + private Storage) and a thin
serverless API (Vercel Functions to start) that holds all cloud AI keys. The browser
talks to the API; keys never reach the client. The deterministic engine is promoted to a
shared package (`packages/engine`) so the web client and the API import the same code.

```
React SPA ─ Supabase JS ─► Auth / Postgres(RLS) / Storage(signed URLs)
          └─ /api/* ─────► AI providers (server keys) · Open-Meteo cache · shared engine
```

## Future iOS architecture (Stage 3)
A SwiftUI client on the same backend. Sign in with Apple → Supabase Auth; tokens in
Keychain; CoreLocation (coarse) → `/api/weather`; PhotosPicker → signed upload →
`/api/ai/analyze-garment`; `/api/recommend/*` reuses the shared engine. Offline cache via
SwiftData. iOS is a thin client — no business logic is re-implemented in Swift.

See `production-roadmap.md` for sequencing and `security.md` for the key policy.
