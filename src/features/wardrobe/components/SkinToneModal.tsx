import { useRef, useState, useCallback } from 'react';
import type { SkinTone } from '../../../shared/lib/skinTone';
import { extractSkinTone } from '../../../shared/lib/skinTone';

interface Props {
  current: SkinTone | null;
  onConfirm: (tone: SkinTone) => void;
  onClear: () => void;
  onClose: () => void;
}

export default function SkinToneModal({ current, onConfirm, onClear, onClose }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [detecting, setDetecting] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [detected, setDetected] = useState<SkinTone | null>(current);
  const [error, setError] = useState('');

  // iOS swipe-to-dismiss
  const sheetRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  }, []);
  const onTouchMove = useCallback((e: React.TouchEvent) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const diff = e.touches[0].clientY - touchStartY.current;
    if (diff > 0 && sheet.scrollTop <= 0) {
      sheet.style.transform = `translateY(${diff}px)`;
      sheet.style.transition = 'none';
    }
  }, []);
  const onTouchEnd = useCallback(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.style.transition = '';
    sheet.style.transform = '';
  }, []);

  async function handleFile(file: File) {
    if (!file.type.startsWith('image/')) { setError('Please upload an image'); return; }
    setError('');
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      setPreview(dataUrl);
      setDetecting(true);
      try {
        const tone = await extractSkinTone(dataUrl);
        setDetected(tone);
      } catch {
        setError('Could not detect skin tone from that photo');
      }
      setDetecting(false);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        ref={sheetRef}
        onClick={e => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <h3>Skin tone detection</h3>
        <p className="modal-desc">Upload a face photo and we'll detect your skin tone to recommend colours that flatter you best.</p>

        {!preview && !current && (
          <div className="skin-upload" onClick={() => fileRef.current?.click()}>
            <span className="ico" aria-hidden="true">📸</span>
            <div className="big">Upload a face photo</div>
            <div className="sub">A clear, well-lit selfie works best</div>
            <input ref={fileRef} type="file" accept="image/*" capture="user" hidden onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.currentTarget.value = ''; }} />
          </div>
        )}

        {preview && (
          <div className="skin-preview">
            <div className="skin-face" style={{ backgroundImage: `url('${preview}')` }} />
            {detecting ? (
              <div className="skin-detecting"><span className="spin" /> Analysing…</div>
            ) : detected && (
              <div className="skin-result">
                <div className="skin-swatch-row">
                  <span className="skin-swatch" style={{ background: detected.hex }} />
                  <span className="skin-label">{detected.label} — {detected.undertone} undertone</span>
                </div>
                <p className="skin-hint">
                  {detected.undertone === 'warm' && 'Gold, olive, rust, warm reds and earthy tones will complement your skin.'}
                  {detected.undertone === 'cool' && 'Navy, teal, berry, jewel tones and cool greys will complement your skin.'}
                  {detected.undertone === 'neutral' && 'Lucky you — most colour families work well. Neutrals, earths and brights all suit you.'}
                </p>
              </div>
            )}
            {error && <div className="skin-error">{error}</div>}
            <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => { setPreview(null); setDetected(null); fileRef.current?.click(); }}>
              Try a different photo
            </button>
            <input ref={fileRef} type="file" accept="image/*" capture="user" hidden onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.currentTarget.value = ''; }} />
          </div>
        )}

        {current && !preview && (
          <div className="skin-result" style={{ marginTop: 16 }}>
            <div className="skin-swatch-row">
              <span className="skin-swatch" style={{ background: current.hex }} />
              <span className="skin-label">{current.label} — {current.undertone} undertone</span>
            </div>
            <p className="skin-hint">
              {current.undertone === 'warm' && 'Gold, olive, rust, warm reds and earthy tones complement your skin.'}
              {current.undertone === 'cool' && 'Navy, teal, berry, jewel tones and cool greys complement your skin.'}
              {current.undertone === 'neutral' && 'Most colour families work well for you.'}
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button className="btn ghost" onClick={() => { setPreview(null); setDetected(null); fileRef.current?.click(); }}>Change photo</button>
              <button className="btn ghost" onClick={() => { onClear(); setDetected(null); }}>Clear skin tone</button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" capture="user" hidden onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.currentTarget.value = ''; }} />
          </div>
        )}

        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          {detected && (
            <button className="btn" onClick={() => { onConfirm(detected); onClose(); }}>
              ✓ Confirm skin tone
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
