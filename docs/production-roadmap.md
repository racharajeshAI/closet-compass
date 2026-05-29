# Production roadmap

## Phase 1 — Web hardening (this PR)
Feature-folder refactor, ErrorBoundary, loading/empty states, image-upload validation,
accessibility pass, dev-only labelling + warning for browser AI keys, upgraded
deterministic engine (feels-like / rain / snow / wind / humidity / UV), Vitest suite,
ESLint, GitHub Actions (CI + security), docs, professional README. **No backend.**
Deploy the static build to Vercel.

## Phase 2 — Backend foundation
Stand up Supabase (Auth + Postgres + Storage). Add a thin serverless API (Vercel
Functions): `/me`, `/me/preferences`, `/wardrobe/*`, `/weather/*`, `/recommend/*`,
`/ai/*`. Move all cloud AI keys server-side. Promote the engine to a shared package so
web + API share one implementation. Enable RLS on every user table.

## Phase 3 — Cloud sync
Optional, opt-in. Wardrobe metadata syncs to Postgres; images to a private Storage bucket
via signed URLs (EXIF stripped server-side). IndexedDB becomes a local mirror/offline
cache. Conflict policy: last-write-wins per item with `updated_at`.

## Phase 4 — Secure AI through backend
`/ai/analyze-garment` and `/ai/explain-outfit` run server-side with provider keys from the
secrets manager, schema-validated output, and template fallbacks. The browser dev-key
mode stays only as a clearly-labelled developer convenience. Ollama remains the key-free
local option.

## Phase 5 — iOS app
SwiftUI client on the same backend (see `ios-roadmap.md`). Sign in with Apple, Keychain
tokens, CoreLocation, PhotosPicker, TestFlight, App Store privacy labels. No business
logic re-implemented on-device.
