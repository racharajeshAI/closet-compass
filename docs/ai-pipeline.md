# AI / vision pipeline

The deterministic engine always decides the outfit. AI only (a) labels a garment's
type/category/warmth and (b) — in Stage 2+ — phrases explanations. AI never selects items.

## Modes
1. **Local colour extraction (always on, offline).** `extractColor` samples a downscaled
   canvas with centre-weighting and background rejection to find the dominant garment
   colour. No network, no key.
2. **Manual / off.** Colour only; the user sets type/category/warmth from dropdowns.
3. **Ollama local.** A local vision model (e.g. `qwen2.5vl`, `llava`, `moondream`) returns
   garment metadata. Private and free. Requires `OLLAMA_ORIGINS=*` so the browser can reach it.
4. **Browser Anthropic / OpenAI-compatible — developer/local only.** Direct browser calls
   with a user-supplied key. Clearly labelled; never for production.
5. **Backend AI (Stage 2, production).** The browser calls `/api/ai/analyze-garment`; the
   server holds the key and validates output.

## Prompt template (garment analysis)
> "You are a precise wardrobe cataloguer. Identify the single clothing item… Reply with
> ONLY a JSON object: `{name,type,category,color,pattern,warmth,formality,confidence}`."
Enumerations are constrained inline so the model can't invent categories.

## JSON schema (AI response)
```ts
interface GarmentAnalysisResponse {
  name: string; type: string;
  category: 'top'|'bottom'|'outerwear'|'footwear'|'headwear'|'accessory'|'dress';
  color: string; hex: string; pattern: string;
  warmth: 'hot'|'warm'|'mild'|'cool'|'cold';
  formality: string; confidence: number; // 0..1
}
```

## Validation & fallback
`detectGarment` parses the model JSON, then **validates `warmth` and `category` against the
known enums**; anything off-schema is replaced with a safe default (`mild` / `top`). Colour
and hex always come from the on-device extractor, so a bad/missing AI response still yields
a usable item. Confidence is clamped to `[0,1]` and shown in the UI. Any provider error is
caught and surfaced as a friendly toast — the upload still succeeds with colour + defaults.

## Privacy & safety guardrails
- Only the image and a fixed instruction are sent — never wardrobe history or location.
- Production calls are server-side; keys never reach the browser.
- Output is treated as untrusted: schema-validated, enum-clamped, never executed.
- EXIF (incl. GPS) is stripped before any image is processed or uploaded.

## Evaluation metrics (when backend AI lands)
Category accuracy, warmth accuracy, % off-schema responses (should trend to 0 after
validation), median latency, and user-edit rate (how often a user corrects the AI tag).
