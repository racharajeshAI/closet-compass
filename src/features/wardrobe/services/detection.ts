// Garment detection. Colour is ALWAYS extracted on-device (offline, no network).
// Type/category/warmth come from a pluggable provider:
//   - 'ollama'    : local vision model (private, free)
//   - 'anthropic' : Anthropic direct from browser   — DEVELOPER/LOCAL ONLY (key in browser)
//   - 'openai'    : any OpenAI-compatible endpoint   — DEVELOPER/LOCAL ONLY (key in browser)
//   - 'off'       : colour only, user tags by hand
// In production, cloud providers MUST be proxied by a backend (see docs/security.md).
import type { Category, Warmth } from '../../../shared/types/domain';
import { extractColor } from '../../../shared/lib/color';

export type Provider = 'off' | 'ollama' | 'anthropic' | 'openai' | 'backend';

/** Browser-key providers are inherently dev-only: the key is visible client-side. */
export function isBrowserKeyProvider(p: Provider): boolean {
  return p === 'anthropic' || p === 'openai';
}

export interface DetectConfig {
  provider: Provider;
  ollamaUrl: string;
  ollamaModel: string;
  anthropicKey: string;
  anthropicModel: string;
  apiKey: string;
  apiModel: string;
  apiBase: string;
}
export const DEFAULT_CONFIG: DetectConfig = {
  provider: 'openai',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'qwen2.5vl',
  anthropicKey: '',
  anthropicModel: 'claude-sonnet-4-20250514',
  apiKey: 'tp-sind6h8hzs0gt897zpfm05h8o7amsh6qtup035noyfj0xeom',
  apiModel: 'mimo-v2.5-pro',
  apiBase: 'https://token-plan-sgp.xiaomimimo.com/v1',
};
const CFG_KEY = 'cc-detect-config';
export function loadConfig(): DetectConfig {
  try {
    const saved: any = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
    if (saved.provider === 'mimo') {            // migrate old MiMo-specific provider
      saved.provider = 'openai';
      saved.apiKey = saved.apiKey ?? saved.mimoKey ?? '';
      saved.apiModel = saved.apiModel ?? saved.mimoModel ?? DEFAULT_CONFIG.apiModel;
      saved.apiBase = saved.apiBase ?? saved.mimoBase ?? DEFAULT_CONFIG.apiBase;
    }
    return { ...DEFAULT_CONFIG, ...saved };
  } catch { return DEFAULT_CONFIG; }
}
export function saveConfig(c: DetectConfig) { localStorage.setItem(CFG_KEY, JSON.stringify(c)); }

const VISION_HINTS = ['vl', 'vision', 'llava', 'moondream', 'minicpm-v', 'bakllava', 'gemma3', 'gemma4', 'llama4', 'omni'];
export function looksLikeVisionModel(name: string): boolean {
  const n = (name || '').toLowerCase();
  return VISION_HINTS.some(h => n.includes(h));
}

const PROMPT = `You are a precise wardrobe cataloguer. Identify ALL visible clothing items in this image — tops, bottoms, outerwear, footwear, accessories — each as a separate entry. Reply with ONLY a JSON array, no prose:
[{"name":"short label","type":"one of: t-shirt,shirt,blouse,polo,sweater,hoodie,cardigan,jacket,blazer,coat,puffer,dress,shorts,trousers,jeans,chinos,skirt,leggings,sneakers,boots,sandals,loafers,hat,beanie,scarf,gloves","category":"one of: top,bottom,outerwear,footwear,headwear,accessory,dress","color":"primary colour","pattern":"one of: solid,striped,plaid,checked,printed,floral,graphic,denim,knit","warmth":"one of: hot,warm,mild,cool,cold","formality":"one of: loungewear,casual,smart-casual,formal","confidence":0.0}]`;

const SINGLE_PROMPT = `You are a precise wardrobe cataloguer. Identify the single clothing item in this image. Reply with ONLY a JSON object, no prose:
{"name":"short label","type":"one of: t-shirt,shirt,blouse,polo,sweater,hoodie,cardigan,jacket,blazer,coat,puffer,dress,shorts,trousers,jeans,chinos,skirt,leggings,sneakers,boots,sandals,loafers,hat,beanie,scarf,gloves","category":"one of: top,bottom,outerwear,footwear,headwear,accessory,dress","color":"primary colour","pattern":"one of: solid,striped,plaid,checked,printed,floral,graphic,denim,knit","warmth":"one of: hot,warm,mild,cool,cold","formality":"one of: loungewear,casual,smart-casual,formal","confidence":0.0}`;

async function detectOllama(dataUrl: string, cfg: DetectConfig) {
  const base64 = dataUrl.split(',')[1];
  const url = cfg.ollamaUrl.replace(/\/$/, '') + '/api/chat';
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: cfg.ollamaModel, messages: [{ role: 'user', content: PROMPT, images: [base64] }], stream: false, format: 'json' }),
    });
  } catch { throw new Error('Cannot reach Ollama — start it with OLLAMA_ORIGINS=* and restart the app'); }
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    if (/image|vision|multimodal|unsupported/i.test(t)) throw new Error(`"${cfg.ollamaModel}" can't read images — use a vision model (qwen2.5vl, llava, moondream)`);
    throw new Error(`Ollama ${res.status}: ${t.slice(0, 120)}`);
  }
  const d = await res.json();
  const raw = String(d?.message?.content ?? d?.response ?? '').replace(/```json|```/g, '').trim();
  try { const p = JSON.parse(raw); return Array.isArray(p) ? p : [p]; } catch { return [JSON.parse(raw)]; }
}

async function detectAnthropic(dataUrl: string, cfg: DetectConfig) {
  const base64 = dataUrl.split(',')[1];
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', 'x-api-key': cfg.anthropicKey,
      'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: cfg.anthropicModel, max_tokens: 400,
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } },
        { type: 'text', text: PROMPT },
      ] }],
    }),
  });
  if (!res.ok) throw new Error('Anthropic ' + res.status + ' — check your API key (dev-only mode)');
  const d = await res.json();
  const txt = (d.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('');
  const raw = txt.replace(/```json|```/g, '').trim();
  try { const p = JSON.parse(raw); return Array.isArray(p) ? p : [p]; } catch { return [JSON.parse(raw)]; }
}

async function detectOpenAI(dataUrl: string, cfg: DetectConfig) {
  const base = (cfg.apiBase || '').replace(/\/$/, '');
  let res: Response;
  try {
    res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.apiKey, 'X-Title': 'Closet Compass' },
      body: JSON.stringify({
        model: cfg.apiModel, max_tokens: 500, temperature: 0.2,
        messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: dataUrl } }] }],
      }),
    });
  } catch { throw new Error('Cannot reach the API — most likely CORS. Route it through a backend or dev proxy.'); }
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    if (/image input|support.*image|vision|multimodal/i.test(t)) throw new Error('This model rejects images — choose a vision/multimodal model id.');
    if (res.status === 401 || res.status === 403) throw new Error(`${res.status} — check your API key (dev-only mode).`);
    throw new Error(`API ${res.status}: ${t.slice(0, 140)}`);
  }
  const d = await res.json();
  const raw = String(d?.choices?.[0]?.message?.content ?? '').replace(/```json|```/g, '').trim();
  try { const p = JSON.parse(raw); return Array.isArray(p) ? p : [p]; } catch { return [JSON.parse(raw)]; }
}

export async function testOllama(cfg: DetectConfig): Promise<{ ok: boolean; msg: string }> {
  let res: Response;
  try { res = await fetch(cfg.ollamaUrl.replace(/\/$/, '') + '/api/tags'); }
  catch { return { ok: false, msg: 'Could not reach Ollama. Run OLLAMA_ORIGINS=* then restart the app.' }; }
  if (!res.ok) return { ok: false, msg: `Ollama responded ${res.status}.` };
  const d = await res.json().catch(() => ({ models: [] }));
  const names: string[] = (d.models || []).map((m: any) => m.name);
  const base = cfg.ollamaModel.split(':')[0];
  if (!names.some(n => n === cfg.ollamaModel || n.split(':')[0] === base))
    return { ok: false, msg: `Connected, but "${cfg.ollamaModel}" isn't installed. Run: ollama pull ${cfg.ollamaModel}` };
  if (!looksLikeVisionModel(cfg.ollamaModel))
    return { ok: false, msg: `"${cfg.ollamaModel}" isn't a vision model. Try qwen2.5vl or llava.` };
  return { ok: true, msg: `Connected — ${cfg.ollamaModel} is ready.` };
}

/** Production path: call our own serverless proxy. The AI key lives on the server. */
async function detectBackend(dataUrl: string) {
  let res: Response;
  try {
    res = await fetch('/api/analyze', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: dataUrl }),
    });
  } catch { throw new Error('Cannot reach the backend — is the site deployed (or running via `vercel dev`)?'); }
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`Backend ${res.status}: ${t.slice(0, 140)}`);
  }
  return res.json();
}

export interface DetectResult {
  name: string; type: string; category: Category; color: string; hex: string;
  pattern: string; warmth: Warmth; formality: string; aiConfidence?: number; aiUsed: boolean; error?: string;
}

const WARMTHS: Warmth[] = ['hot', 'warm', 'mild', 'cool', 'cold'];
const CATS: Category[] = ['top', 'bottom', 'outerwear', 'footwear', 'headwear', 'accessory', 'dress'];

function validateOne(ai: any, fallbackColor: { name: string; hex: string }): DetectResult {
  const warmth: Warmth = WARMTHS.includes(ai?.warmth) ? ai.warmth : 'mild';
  const category: Category = CATS.includes(ai?.category) ? ai.category : 'top';
  const conf = typeof ai?.confidence === 'number' ? Math.max(0, Math.min(1, ai.confidence)) : (ai ? 0.6 : undefined);
  return {
    name: typeof ai?.name === 'string' ? ai.name : `${fallbackColor.name} item`,
    type: typeof ai?.type === 'string' ? ai.type : 'unknown',
    category, color: typeof ai?.color === 'string' ? ai.color : fallbackColor.name,
    hex: fallbackColor.hex,
    pattern: typeof ai?.pattern === 'string' ? ai.pattern : 'solid',
    warmth, formality: typeof ai?.formality === 'string' ? ai.formality : 'casual',
    aiConfidence: conf, aiUsed: !!ai,
  };
}

/** Always returns usable results. Validates AI output; falls back to colour + defaults. */
export async function detectGarment(dataUrl: string, cfg: DetectConfig): Promise<DetectResult[]> {
  const color = await extractColor(dataUrl);
  let aiItems: any[] = [];
  let error: string | undefined;
  if (cfg.provider !== 'off') {
    try {
      const raw = cfg.provider === 'backend' ? await detectBackend(dataUrl)
        : cfg.provider === 'ollama' ? await detectOllama(dataUrl, cfg)
        : cfg.provider === 'openai' ? await detectOpenAI(dataUrl, cfg)
        : await detectAnthropic(dataUrl, cfg);
      aiItems = Array.isArray(raw) ? raw : [raw];
    } catch (e: any) { error = e?.message || 'detection failed'; }
  }
  if (aiItems.length === 0) aiItems = [null]; // at least one fallback
  return aiItems.map(ai => ({ ...validateOne(ai, color), error }));
}
