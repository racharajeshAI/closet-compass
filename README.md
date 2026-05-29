# Closet Compass ⟡

**Photograph your wardrobe once; get weather-matched outfits for any US trip — by day, by session.**

Closet Compass reads each garment you upload (colour on-device, type/warmth via a pluggable
vision model), pulls the live forecast for your destination, and a deterministic engine
dresses you for morning, afternoon and evening from the clothes you actually own — with the
reasoning, a colour palette, and a suggestion for whatever's missing.

> Local-first and private by default: your wardrobe never leaves your device.

## Features
- 📸 **Wardrobe** — drag-and-drop photos; instant on-device colour extraction; editable type/category/warmth; confidence shown when a model tags an item.
- 🌤️ **Forecast** — live conditions for all 50 state capitals (Open-Meteo, no API key); tap a card to set your destination.
- 🧳 **Trip planner** — origin, destination and dates → per-session outfits built from your closet, with feels-like / rain / wind / UV factored in.
- 🧠 **Deterministic engine** — explainable rules decide every outfit; AI only labels garments and (later) phrases explanations.
- 🔌 **Pluggable detection** — local Ollama (private, free), manual/off, or a developer-only browser API mode.

## Tech stack
Vite · React · TypeScript · CSS · IndexedDB (wardrobe) · Open-Meteo (weather) ·
Vitest (tests) · ESLint · GitHub Actions (CI + security).

## Architecture overview
Feature-folder structure: `app/` shell, `features/{wardrobe,weather,recommendations,trips,settings}`,
`shared/{components,lib,storage,types}`. The deterministic engine is the sole outfit
decision-maker. Full detail in [`docs/architecture.md`](docs/architecture.md).

## Local development
```bash
npm install
npm run dev        # start the app (Vite)
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm run test       # vitest
npm run build      # production build -> dist/
```

## Detection modes
| Mode | Network | Key | Use |
|---|---|---|---|
| Manual / off | none | none | colour only, tag by hand |
| **Local Ollama** | localhost | none | private & free; needs a vision model (`qwen2.5vl`, `llava`, `moondream`) |
| Anthropic (browser) | cloud | yes | **developer/local only** |
| OpenAI-compatible (browser) | cloud | yes | **developer/local only** (OpenRouter/Gemini/OpenAI/Groq) |

## ⚠️ Security note on browser API keys
Browser API-key modes are **developer/local only**. A key entered in the browser is stored
in `localStorage` on that device and sent directly from the browser — never use a
production key there. For a private, key-free setup use **Ollama**. Production cloud AI
must run behind a backend (Stage 2). See [`docs/security.md`](docs/security.md).

## Production roadmap
Phase 1 web hardening (done) → Phase 2 backend (Supabase + serverless API, keys server-side)
→ Phase 3 opt-in cloud sync → Phase 4 secure AI via backend → Phase 5 iOS.
See [`docs/production-roadmap.md`](docs/production-roadmap.md).

## Testing
Vitest unit tests cover weather normalization, feels-like buckets, rain/wind/UV rules,
the recommendation engine (jacket gating, session variety, missing-item suggestions, trip
overview) and colour naming. Run with `npm run test`.

## Deployment
Static build deployable to Vercel / Netlify / Cloudflare Pages. See
[`docs/deployment.md`](docs/deployment.md).

## Contributing
1. Branch from `main`. 2. Keep changes small and typed. 3. `npm run typecheck && npm run lint && npm run test && npm run build` must pass. 4. Open a PR — `web-ci` and `security` workflows run automatically.

## License
MIT.
