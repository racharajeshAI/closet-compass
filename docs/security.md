# Security

## API key policy
- **No production AI keys in the frontend, ever.** The browser bundle is public.
- The current app ships with **no secrets**. Open-Meteo needs no key.
- Cloud detection (Anthropic / OpenAI-compatible) is a **developer/local-only** feature.
  The key is entered in the Settings panel and stored in `localStorage` *on that device*.
  The UI shows a red warning whenever a browser-key provider is selected.
- For production, cloud AI must run behind a backend (Stage 2). The frontend calls
  `/api/ai/*`; the server injects the provider key from a secrets manager.

## Why browser AI keys are dev-only
A key in `localStorage` or in a request from the browser is visible to anyone with the
device, any XSS payload, or anyone inspecting network traffic. That is acceptable for a
developer testing locally with a throwaway key, never for end users. The safe, key-free
production-grade local option is **Ollama**, which runs on the user's own machine.

## localStorage risks
`localStorage` is readable by any script on the origin and persists indefinitely. We keep
only non-sensitive UI/detection preferences there. The dev-only key is the one risky item
and is explicitly labelled as such. A future option: store the dev key in `sessionStorage`
so it clears on tab close.

## Image privacy
Uploaded photos never leave the device in Stage 1. `compressImage` re-encodes through a
canvas, which **strips EXIF metadata (including GPS)** as a side effect. Uploads are
validated for type and size (≤ 12 MB) before processing. When cloud sync arrives, images
go to a **private** Storage bucket accessed only via short-lived **signed URLs**, and EXIF
is stripped server-side as a second line of defence.

## IndexedDB privacy
The wardrobe (including base64 images) sits in IndexedDB, scoped to the origin and device.
It is not synced or shared. Clearing site data removes it. This is the most private design
for Stage 1; cloud sync is strictly opt-in in Stage 3.

## Future backend security
Auth middleware on every data route; Postgres **row-level security** so a row is only
visible to `auth.uid()`; zod request validation; signed upload URLs; rate limiting
(per-user + per-IP); structured logs with **no PII, no secrets, no prompts containing
personal data**; CORS allowlist; least-privilege service roles.

## GitHub secrets
`.env`, `.env.local`, `.env.production` are git-ignored; only `.env.example` is committed.
CI reads provider keys from **GitHub Actions secrets**, never from the repo. Recommended:
enable secret scanning, Dependabot, CodeQL (see `.github/workflows/security.yml`), branch
protection, and required PR review.

## Deployment security
HTTPS only; set a Content-Security-Policy, `Strict-Transport-Security`,
`X-Content-Type-Options: nosniff`, and `Referrer-Policy` at the host (Vercel `headers`).
Backend secrets live in the host's encrypted env store, scoped to the server runtime.
