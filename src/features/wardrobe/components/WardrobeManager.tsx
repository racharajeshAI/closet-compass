import { useRef, useState } from 'react';
import type { Garment, Category, Warmth } from '../../../shared/types/domain';
import { CATEGORIES, WARMTHS, TYPES } from '../../../shared/lib/garmentOptions';
import { compressImage, validateImageFile } from '../../../shared/lib/image';
import { putGarment, deleteGarment } from '../../../shared/storage/wardrobeDb';
import {
  type DetectConfig, detectGarment, saveConfig, testOllama,
  looksLikeVisionModel, isBrowserKeyProvider,
} from '../services/detection';

interface Props {
  wardrobe: Garment[];
  setWardrobe: React.Dispatch<React.SetStateAction<Garment[]>>;
  config: DetectConfig;
  setConfig: (c: DetectConfig) => void;
  toast: (m: string) => void;
  skinTone?: import('../../../shared/lib/skinTone').SkinTone | null;
  onOpenSkinTone?: () => void;
  profile?: import('../../../shared/lib/profile').Profile | null;
  onCreateProfile?: () => void;
}
const WARMTH_DOT: Record<Warmth, string> = { hot: '#CDE9DC', warm: '#CDE9DC', mild: '#CDE9DC', cool: '#CDE9DC', cold: '#CDE9DC' };
const PRESETS: { name: string; base: string; model: string }[] = [
  { name: 'MiMo', base: 'https://token-plan-sgp.xiaomimimo.com/v1', model: 'mimo-v2-omni' },
  { name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'xiaomi/mimo-v2-omni' },
  { name: 'Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash' },
  { name: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { name: 'Groq', base: 'https://api.groq.com/openai/v1', model: 'meta-llama/llama-4-scout-17b-16e-instruct' },
];

export default function WardrobeManager({ wardrobe, setWardrobe, config, setConfig, toast, skinTone, onOpenSkinTone, profile, onCreateProfile }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [detecting, setDetecting] = useState<Set<string>>(new Set());
  const [showSettings, setShowSettings] = useState(false);
  const [testing, setTesting] = useState(false);
  const mark = (id: string, on: boolean) => setDetecting(p => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n; });

  async function handleFiles(files: File[]) {
    if (!profile) { toast('Create a profile first to add garments'); return; }
    let warned = false;
    for (const f of files) {
      const v = validateImageFile(f);
      if (!v.ok) { toast(v.reason || 'Unsupported file'); continue; }
      let image: string;
      try { image = await compressImage(f); } catch { toast('Could not read that image'); continue; }
      const duplicate = wardrobe.find(g => g.image === image);
      if (duplicate) { toast(`Already in your closet — that's a ${duplicate.name}`); continue; }
      const placeholderId = 'c' + Date.now() + Math.random().toString(36).slice(2, 7);
      const placeholder: Garment = { id: placeholderId, image, name: 'Reading…', type: 'unknown', category: 'top', color: '', hex: '#ddd', pattern: 'solid', warmth: 'mild', formality: 'casual', created: Date.now() };
      setWardrobe(w => [placeholder, ...w]);
      mark(placeholderId, true);
      const results = await detectGarment(image, config);
      mark(placeholderId, false);
      const items: Garment[] = results.map((r, i) => ({
        id: i === 0 ? placeholderId : 'c' + Date.now() + Math.random().toString(36).slice(2, 7) + i,
        image, name: r.name, type: r.type, category: r.category,
        color: r.color, hex: r.hex, pattern: r.pattern, warmth: r.warmth,
        formality: r.formality, aiConfidence: r.aiConfidence, created: Date.now(),
      }));
      setWardrobe(w => [...items.slice(1), ...w.map(g => (g.id === placeholderId ? items[0] : g))]);
      for (const item of items) await putGarment(item);
      const err = results.find(r => r.error);
      if (err?.error && !warned) { toast(err.error); warned = true; }
      if (items.length > 1) toast(`Found ${items.length} items in that photo`);
    }
  }
  async function patch(id: string, field: keyof Garment, value: string) {
    let updated: Garment | undefined;
    setWardrobe(w => w.map(g => { if (g.id !== id) return g; updated = { ...g, [field]: value } as Garment; return updated; }));
    if (updated) await putGarment(updated);
  }
  async function remove(id: string) {
    const el = document.querySelector(`[data-garment-id="${id}"]`);
    if (el) { el.classList.add('item-exit'); await new Promise(r => setTimeout(r, 280)); }
    setWardrobe(w => w.filter(g => g.id !== id));
    await deleteGarment(id);
    toast('Removed from your closet');
  }
  function commit(next: DetectConfig) { setConfig(next); saveConfig(next); }
  async function runTest() { setTesting(true); toast((await testOllama(config)).msg); setTesting(false); }

  const badModel = config.provider === 'ollama' && !looksLikeVisionModel(config.ollamaModel);
  const devOnly = isBrowserKeyProvider(config.provider);

  return (
    <section className="view" aria-labelledby="closet-h">
      <div className="sec-head">
        <div>
          <div className="kicker">Section One</div>
          <h2 id="closet-h">Your hanging rail</h2>
          <p>Drop in photos of anything you own. Colour is read instantly on-device; type and warmth come from your detector — and you can correct anything by hand.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {wardrobe.length > 0 && <span className="garment-count">{wardrobe.length} item{wardrobe.length !== 1 ? 's' : ''}</span>}
          <button className="btn ghost" aria-expanded={showSettings} onClick={() => setShowSettings(s => !s)}>⚙ Detection</button>
          <button className="btn ghost" onClick={onOpenSkinTone} title="Set skin tone for colour recommendations">
            {skinTone ? <span className="skin-dot" style={{ background: skinTone.hex }} /> : <span>🎭</span>}
            {skinTone ? `${skinTone.label} skin` : 'Skin tone'}
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>＋ Add garments</button>
        </div>
      </div>

      {showSettings && (
        <div className="settings">
          <div className="field">
            <label htmlFor="provider">Auto-detect engine</label>
            <select id="provider" value={config.provider} onChange={e => commit({ ...config, provider: e.target.value as DetectConfig['provider'] })}>
              <option value="backend">Built-in AI — no setup, uses the app's key (recommended)</option>
              <option value="openai">Bring your own key — any OpenAI-compatible LLM</option>
              <option value="anthropic">Bring your own Anthropic key</option>
              <option value="ollama">Local Ollama — private, runs on your machine</option>
              <option value="off">Off — colour only, tag by hand</option>
            </select>
          </div>

          {devOnly && (
            <p className="warn full" role="alert">
              ⚠ <b>Your key, your browser.</b> The key you enter is stored in this browser and
              sent directly from it. That's fine for your own personal key, but anyone using this
              device could read it — don't paste a shared or production key. The <b>Built-in AI</b>
              option above keeps a key on the server instead, so nothing is exposed here.
            </p>
          )}

          {config.provider === 'backend' && (
            <p className="hint full">The AI key lives only on the server (Vercel env var <code>AI_API_KEY</code>) and is never sent to the browser — safe for a public site. For local <code>npm run dev</code> there is no <code>/api</code>, so use <b>Local Ollama</b> while developing, or run <code>vercel dev</code>.</p>
          )}

          {config.provider === 'ollama' && <>
            <div className="field"><label htmlFor="ourl">Ollama URL</label><input id="ourl" value={config.ollamaUrl} onChange={e => commit({ ...config, ollamaUrl: e.target.value })} /></div>
            <div className="field"><label htmlFor="omodel">Vision model</label><input id="omodel" value={config.ollamaModel} placeholder="qwen2.5vl / llava / moondream" onChange={e => commit({ ...config, ollamaModel: e.target.value })} /></div>
            <div className="field" style={{ display: 'flex', alignItems: 'flex-end' }}><button className="btn ghost" disabled={testing} style={{ width: '100%', justifyContent: 'center' }} onClick={runTest}>{testing ? 'Testing…' : 'Test connection'}</button></div>
            {badModel && <p className="warn full" role="alert">⚠ "{config.ollamaModel}" doesn't look like a vision model, so it can't read images. Use <code>qwen2.5vl</code>, <code>llava</code> or <code>moondream</code>.</p>}
            <p className="hint full">Start Ollama so the browser can reach it, then pull a model: <code>OLLAMA_ORIGINS=* ollama serve</code> · <code>ollama pull {looksLikeVisionModel(config.ollamaModel) ? config.ollamaModel : 'qwen2.5vl'}</code></p>
          </>}

          {config.provider === 'anthropic' && <>
            <div className="field"><label htmlFor="akey">API key (dev only)</label><input id="akey" type="password" value={config.anthropicKey} placeholder="sk-ant-…" onChange={e => commit({ ...config, anthropicKey: e.target.value })} /></div>
            <div className="field"><label htmlFor="amodel">Model</label><input id="amodel" value={config.anthropicModel} onChange={e => commit({ ...config, anthropicModel: e.target.value })} /></div>
          </>}

          {config.provider === 'openai' && <>
            <div className="field full"><label>Quick presets</label><div className="presets">{PRESETS.map(p => <button key={p.name} type="button" className="preset" onClick={() => commit({ ...config, apiBase: p.base, apiModel: p.model })}>{p.name}</button>)}</div></div>
            <div className="field"><label htmlFor="abase">Base URL</label><input id="abase" value={config.apiBase} placeholder="https://…/v1" onChange={e => commit({ ...config, apiBase: e.target.value })} /></div>
            <div className="field"><label htmlFor="amodel2">Model (vision-capable)</label><input id="amodel2" value={config.apiModel} placeholder="e.g. google/gemini-2.5-flash" onChange={e => commit({ ...config, apiModel: e.target.value })} /></div>
            <div className="field"><label htmlFor="akey2">API key (dev only)</label><input id="akey2" type="password" value={config.apiKey} placeholder="sk-… / your key" onChange={e => commit({ ...config, apiKey: e.target.value })} /></div>
            <p className="hint full">Any OpenAI-compatible endpoint. Pick a vision model. OpenRouter works from the browser; OpenAI/Gemini/Groq need a backend or dev proxy (CORS).</p>
          </>}
        </div>
      )}

      {!profile ? (
        <div className="drop drop-gate">
          <div className="big">Create a profile first</div>
          <div className="sub">Each person gets their own closet. Add a profile to start adding garments.</div>
          <button className="btn" style={{ marginTop: 14 }} onClick={onCreateProfile}>＋ Create profile</button>
        </div>
      ) : (
        <div className={'drop' + (drag ? ' drag' : '')} role="button" tabIndex={0}
          aria-label="Add wardrobe photos"
          onClick={() => fileRef.current?.click()}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
          onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragEnter={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={e => { e.preventDefault(); setDrag(false); }}
          onDrop={e => { e.preventDefault(); setDrag(false); handleFiles([...e.dataTransfer.files]); }}>
          <span className="ico" aria-hidden="true">🧺</span>
          <div className="big">Drag photos here, or click to browse</div>
          <div className="sub">JPEG/PNG/WEBP/HEIC up to 12 MB. Saved locally on this device.</div>
          <div className="drop-actions">
            <button className="btn ghost" onClick={e => { e.stopPropagation(); cameraRef.current?.click(); }}>📷 Take a photo</button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => { handleFiles([...(e.target.files || [])]); e.currentTarget.value = ''; }} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={e => { handleFiles([...(e.target.files || [])]); e.currentTarget.value = ''; }} />
        </div>
      )}

      {wardrobe.length === 0 ? (
        <div className="empty">
          <span className="ico" aria-hidden="true">👗</span>
          <div style={{ fontFamily: '"Fraunces"', fontSize: 18, fontWeight: 600, marginBottom: 6 }}>Your rail is empty</div>
          <div style={{ fontSize: 13, maxWidth: 340, margin: '0 auto' }}>Add a few garments — even five pieces is enough to plan a trip. Photos stay on your device.</div>
          <button className="btn" style={{ marginTop: 16 }} onClick={() => fileRef.current?.click()}>＋ Add your first garment</button>
        </div>
      ) : (
        <ul className="grid" style={{ listStyle: 'none', margin: '22px 0 0', padding: 0 }}>
          {wardrobe.map((it, idx) => (
            <li className={'item item-enter reveal-item stagger-' + Math.min(idx + 1, 12)} key={it.id} data-garment-id={it.id}>
              <div className="thumb" role="img" aria-label={`${it.color} ${it.type}`} style={{ backgroundImage: `url('${it.image}')` }}>
                {detecting.has(it.id) && <div className="tag-detecting"><span className="spin" aria-hidden="true" />reading…</div>}
              </div>
              <div className="meta">
                <div className="nm">{it.name}{typeof it.aiConfidence === 'number' && <span className="conf" title="detector confidence"> · {Math.round(it.aiConfidence * 100)}%</span>}</div>
                <div className="badges">
                  <span className="bdg cat"><span className="swatch" style={{ background: it.hex }} aria-hidden="true" />{it.color}</span>
                  <span className="bdg cat"><span className="swatch" style={{ background: WARMTH_DOT[it.warmth] }} aria-hidden="true" />{it.warmth}</span>
                </div>
                <div className="editrow">
                  <label className="sr-only" htmlFor={`t-${it.id}`}>Type</label>
                  <select id={`t-${it.id}`} value={it.type} onChange={e => patch(it.id, 'type', e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select>
                  <label className="sr-only" htmlFor={`c-${it.id}`}>Category</label>
                  <select id={`c-${it.id}`} value={it.category} onChange={e => patch(it.id, 'category', e.target.value as Category)}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
                  <label className="sr-only" htmlFor={`w-${it.id}`}>Warmth</label>
                  <select id={`w-${it.id}`} value={it.warmth} onChange={e => patch(it.id, 'warmth', e.target.value as Warmth)}>{WARMTHS.map(w => <option key={w}>{w}</option>)}</select>
                </div>
                <button className="removebtn" onClick={() => remove(it.id)} aria-label={`Remove ${it.name}`}>✕ Remove garment</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
