# Deployment

## Web (Stage 1 — static SPA)
The frontend is a static Vite build (`npm run build` → `dist/`). Any static host works.

### Vercel (recommended)
- Import the repo; framework preset **Vite**.
- Build command `npm run build`, output `dist`.
- No env vars required for the current app.
- Add security headers via `vercel.json`:
```json
{
  "headers": [{
    "source": "/(.*)",
    "headers": [
      { "key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains; preload" },
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
    ]
  }]
}
```

### Netlify / Cloudflare Pages
Build `npm run build`, publish `dist`. Add an SPA fallback (`/* -> /index.html 200` on
Netlify; Pages handles SPA automatically). Set the same headers in `_headers`.

> **Provider note:** OpenRouter works browser-direct in a deployed static build. OpenAI /
> Gemini / Groq are blocked by CORS without the dev `/llm` proxy (which exists only under
> `npm run dev`). Ollama is localhost-only. For real cloud AI in production, ship Stage 2.

## Environment variables
The current frontend needs none. `.env.example` documents the **future backend** vars,
which live only on the server. Never add `VITE_`-prefixed secrets — those are inlined into
the public bundle.

## Staging vs production
Use a Vercel Preview deployment per PR as staging; `main` → production. Promote only after
`web-ci` is green.

## Future backend deployment (Stage 2)
- Vercel Functions alongside the frontend (simplest), or FastAPI on Fly.io / Render.
- Supabase project for Auth + Postgres + Storage; service-role key only on the server.
- Secrets in the host's encrypted env store. Run migrations in CI before deploy.

## Monitoring
Add error monitoring (e.g. Sentry) wired into `ErrorBoundary.componentDidCatch` and the
backend. Track uptime on `/health`, and basic privacy-safe analytics (no PII, no image data).

## Rollback
Vercel keeps immutable deployments — roll back by promoting a previous deployment. For the
backend, keep DB migrations reversible and tag releases.
