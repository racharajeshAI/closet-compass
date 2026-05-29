import { useEffect, useState } from 'react';
import { STATES } from '../../../shared/lib/usStates';
import { codeInfo } from '../../../shared/lib/weatherCodes';
import { tempColor, bucketFor } from '../../../shared/lib/temperature';
import type { Garment, DayForecast } from '../../../shared/types/domain';
import { fetchForecast, toDays, isoDate } from '../../weather/services/weatherService';
import { planTrip } from '../../recommendations/rules/engine';
import type { TripPlan } from '../../recommendations/types';
import type { SavedTrip } from '../../../shared/storage/tripsDb';
import { allTrips, putTrip, deleteTrip } from '../../../shared/storage/wardrobeDb';

interface Props {
  wardrobe: Garment[];
  destination: string | null;
  toast: (m: string) => void;
  goToCloset: () => void;
}

type View = 'list' | 'new' | { trip: SavedTrip };

export default function TripPlanner({ wardrobe, destination, toast, goToCloset }: Props) {
  const today = new Date(); const soon = new Date(); soon.setDate(soon.getDate() + 3);
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [view, setView] = useState<View>('list');
  const [from, setFrom] = useState('Ohio');
  const [to, setTo] = useState(destination || 'Wyoming');
  const [start, setStart] = useState(isoDate(today));
  const [end, setEnd] = useState(isoDate(soon));
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => { allTrips().then(setTrips).catch(() => {}); }, []);
  useEffect(() => { if (destination) { setTo(destination); setView('new'); } }, [destination]);

  async function run() {
    if (!wardrobe.length) { toast('Add a few garments first ⟡'); goToCloset(); return; }
    let s = start, e = end; if (e < s) [s, e] = [e, s];
    setLoading(true); setNote('');
    const st = STATES.find(x => x.name === to)!;
    const startD = new Date(s + 'T00:00'); let endD = new Date(e + 'T00:00');
    const maxEnd = new Date(startD); maxEnd.setDate(maxEnd.getDate() + 6);
    let localNote = '';
    if (endD > maxEnd) { endD = maxEnd; localNote = 'Showing the first 7 days for clarity. '; }
    let fc;
    try { fc = await fetchForecast(st.lat, st.lon, isoDate(startD), isoDate(endD)); }
    catch {
      try {
        const a = new Date(); const b = new Date(); b.setDate(b.getDate() + Math.min(6, Math.round((endD.getTime() - startD.getTime()) / 864e5)));
        fc = await fetchForecast(st.lat, st.lon, isoDate(a), isoDate(b));
        localNote += `Your dates are outside the live forecast window, so this uses the nearest available forecast for ${to} as a seasonal guide. `;
      } catch { setNote(`Couldn't load a forecast for ${to} on those dates. Try dates within the next two weeks.`); setLoading(false); return; }
    }
    const days = toDays(fc);
    const plan = planTrip(wardrobe, days, from, to);
    const saved: SavedTrip = {
      id: 't' + Date.now() + Math.random().toString(36).slice(2, 7),
      from, to, start: s, end: e, created: Date.now(), plan, days, note: localNote,
    };
    await putTrip(saved);
    setTrips(prev => [saved, ...prev]);
    setView({ trip: saved });
    setLoading(false);
  }

  function removeTrip(id: string) {
    deleteTrip(id);
    setTrips(prev => prev.filter(t => t.id !== id));
    setView('list');
    toast('Trip removed');
  }

  const byId = (id: string) => wardrobe.find(w => w.id === id);

  // Re-observe reveal items when viewing a trip
  useEffect(() => {
    if (view === 'list' || view === 'new') return;
    const timer = setTimeout(() => {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, i) => {
          if (entry.isIntersecting) setTimeout(() => entry.target.classList.add('visible'), i * 50);
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
      document.querySelectorAll('.reveal-item').forEach(el => observer.observe(el));
      return () => observer.disconnect();
    }, 100);
    return () => clearTimeout(timer);
  }, [view]);

  // ── Trip list view ──
  if (view === 'list') {
    return (
      <section className="view" aria-labelledby="trip-h">
        <div className="sec-head">
          <div>
            <div className="kicker">Section Three</div>
            <h2 id="trip-h">Your trips</h2>
            <p>Plan outfits for every destination. Each trip gets its own forecast, packing list and daily looks from your closet.</p>
          </div>
          <button className="btn" onClick={() => { setView('new'); setTo(destination || 'Wyoming'); setFrom('Ohio'); setStart(isoDate(today)); setEnd(isoDate(soon)); }}>＋ New trip</button>
        </div>
        {trips.length === 0 ? (
          <div className="empty">
            <span className="ico" aria-hidden="true">✈️</span>
            <div style={{ fontFamily: '"Fraunces"', fontSize: 18, fontWeight: 600, marginBottom: 6 }}>No trips yet</div>
            <div style={{ fontSize: 13, maxWidth: 340, margin: '0 auto' }}>Plan your first trip and we'll pack your closet around the forecast.</div>
            <button className="btn" style={{ marginTop: 16 }} onClick={() => setView('new')}>＋ Plan your first trip</button>
          </div>
        ) : (
          <div className="trip-list">
            {trips.map((t, i) => {
              const hi = Math.max(...t.days.flatMap(d => d.sessions.map(s => s.feelsLike)));
              const lo = Math.min(...t.days.flatMap(d => d.sessions.map(s => s.feelsLike)));
              const itemCount = t.plan.packItems.length;
              return (
                <div className="trip-card reveal-item" key={t.id} style={{ animationDelay: `${i * .06}s` }} onClick={() => setView({ trip: t })}>
                  <div className="trip-card-head">
                    <div className="trip-route">{t.from} → {t.to}</div>
                    <button className="trip-del" onClick={e => { e.stopPropagation(); removeTrip(t.id); }} aria-label="Remove trip">✕</button>
                  </div>
                  <div className="trip-dates">{new Date(t.start + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(t.end + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                  <div className="trip-summary">
                    <span>{lo}–{hi}°F</span>
                    <span>·</span>
                    <span>{itemCount} item{itemCount !== 1 ? 's' : ''} to pack</span>
                    <span>·</span>
                    <span>{t.days.length} day{t.days.length !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="trip-preview">{t.plan.overview.slice(0, 100)}{t.plan.overview.length > 100 ? '…' : ''}</div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // ── New trip form ──
  if (view === 'new') {
    return (
      <section className="view" aria-labelledby="trip-h">
        <div className="sec-head">
          <div>
            <div className="kicker">Section Three</div>
            <h2 id="trip-h">Plan a new trip</h2>
            <p>Pick where and when. We'll pull the forecast and style your packing list.</p>
          </div>
          <button className="btn ghost" onClick={() => setView('list')}>← Back to trips</button>
        </div>
        <div className="panel">
          <div className="form">
            <div className="field"><label htmlFor="from">Travelling from</label><select id="from" value={from} onChange={e => setFrom(e.target.value)}>{STATES.map(s => <option key={s.name}>{s.name}</option>)}</select></div>
            <div className="field"><label htmlFor="to">Travelling to</label><select id="to" value={to} onChange={e => setTo(e.target.value)}>{STATES.map(s => <option key={s.name}>{s.name}</option>)}</select></div>
            <div className="field"><label htmlFor="sd">Depart</label><input id="sd" type="date" value={start} onChange={e => setStart(e.target.value)} /></div>
            <div className="field"><label htmlFor="ed">Return</label><input id="ed" type="date" value={end} onChange={e => setEnd(e.target.value)} /></div>
            <div className="field full"><button className="btn" style={{ width: '100%', justifyContent: 'center' }} disabled={loading} onClick={run}>{loading ? 'Reading the skies…' : '⟡ Style my trip'}</button></div>
          </div>
        </div>
        {loading && <div style={{ marginTop: 26 }}><div className="skeleton" style={{ height: 80, borderRadius: 14, marginBottom: 16 }} /><div className="skeleton" style={{ height: 60, borderRadius: 14, marginBottom: 16 }} /><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 18 }}>{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 220, borderRadius: 18 }} />)}</div></div>}
        {note && <div className="note" style={{ marginTop: 16 }}>{note}</div>}
      </section>
    );
  }

  // ── Trip detail view ──
  const active = view.trip;
  const plan = active.plan;
  const days = active.days;

  return (
    <section className="view" aria-labelledby="trip-h">
      <div className="sec-head">
        <div>
          <div className="kicker">Section Three</div>
          <h2 id="trip-h">{active.from} → {active.to}</h2>
          <p>{new Date(active.start + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} – {new Date(active.end + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn ghost" onClick={() => setView('list')}>← All trips</button>
          <button className="btn" onClick={() => { setView('new'); setTo(active.to); setFrom(active.from); setStart(active.start); setEnd(active.end); }}>⟳ Re-plan</button>
        </div>
      </div>

      <div className="overview"><div className="ov-k">{active.from} → {active.to}</div><p>{plan.overview}</p></div>

      {plan.packItems.length > 0 && (
        <div className="pack">
          <h4>What to pack</h4>
          <div className="pack-grid">
            {plan.packItems.map((p, i) => (
              <div className="pack-card reveal-item" key={p.id} style={{ animationDelay: `${i * .06}s` }}>
                <div className="pack-thumb" style={{ backgroundImage: `url('${p.image}')` }} />
                <div className="pack-info">
                  <span className="pack-name">{p.name}</span>
                  <span className="pack-meta">
                    <span className="pack-color"><span className="swatch" style={{ background: p.hex }} />{p.color}</span>
                    <span className="pack-warmth">{p.warmth}</span>
                  </span>
                  <span className="pack-usage">Worn {p.totalSessions}× across {p.daysUsed} day{p.daysUsed !== 1 ? 's' : ''}</span>
                </div>
              </div>
            ))}
          </div>
          {plan.extras.length > 0 && (
            <>
              <h4 style={{ marginTop: 18 }}>Don't forget</h4>
              <div className="chips">
                {plan.extras.map((e, i) => <span className="chip" key={i} style={{ animationDelay: `${i * .06}s` }}>✓ {e}</span>)}
              </div>
            </>
          )}
        </div>
      )}

      {days.map(day => {
        const pd = plan.days.find(x => x.date === day.date);
        return (
          <div className="day" key={day.date}>
            <div className="dhead"><h3>{day.label}</h3><span className="dmeta">{day.sessions.map(s => `${s.emoji} ${s.feelsLike}°`).join('   ')}</span></div>
            <div className="sessions">
              {day.sessions.map(fs => {
                const ps = pd?.sessions.find(x => x.session === fs.session);
                const [label, emoji] = codeInfo(fs.code); const col = tempColor(fs.feelsLike);
                const items = (ps?.itemIds || []).map(byId).filter(Boolean) as Garment[];
                return (
                  <div className="ses reveal-item" key={fs.session} style={{ animationDelay: `${(day.sessions.indexOf(fs)) * .1}s` }}>
                    <div className="top" style={{ background: col }}>
                      <div className="s-name">{fs.emoji} {fs.session}</div>
                      <div className="s-tmp"><b>{fs.feelsLike}°</b><span>{emoji} {label}</span></div>
                    </div>
                    <div className="body">
                      {ps && ps.factors.length > 0 && <div className="factors">{ps.factors.map((f, i) => <span className="factor" key={i}>{f}</span>)}</div>}
                      <div className="outfit">
                        {items.length ? items.map(it => (
                          <div className="oi" key={it.id}><div className="ph" role="img" aria-label={`${it.color} ${it.type}`} style={{ backgroundImage: `url('${it.image}')` }} /><div className="lbl">{it.type}</div></div>
                        )) : <div className="nomatch">No close match on the rail — see the suggestion below.</div>}
                      </div>
                      <div className="why" dangerouslySetInnerHTML={{ __html: ps?.why || `A ${bucketFor(fs.feelsLike)} look.` }} />
                      {ps && ps.harmony != null && <div className="harmony" title="Color coordination score"><span className="harmony-dot" style={{ background: ps.harmony >= 70 ? '#CDE9DC' : ps.harmony >= 40 ? '#999' : '#666' }} />{ps.harmony >= 70 ? 'Color-coordinated' : ps.harmony >= 40 ? 'Decent match' : 'Bold mix'} · {ps.harmony}%</div>}
                      {ps && ps.reuse && ps.reuse.length > 0 && <div className="reuse-warn">↻ {ps.reuse.map(r => r.name).join(', ')} {ps.reuse.length > 1 ? 'are' : 'is'} getting a lot of use — consider adding variety to your wardrobe.</div>}
                      {ps && <div className="colors">{ps.colors}<span className="pal">{ps.palette.map((h, i) => <i key={i} style={{ background: h }} />)}</span></div>}
                      <div className="suggest"><b>If you'd rather not / don't have it</b>{ps?.suggestion}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      {active.note && <div className="note">{active.note}</div>}
    </section>
  );
}
