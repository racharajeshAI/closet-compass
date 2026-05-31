import { useEffect, useRef, useState } from 'react';
import { STATES } from '../../../shared/lib/usStates';
import { codeInfo } from '../../../shared/lib/weatherCodes';
import { tempColor, bucketFor } from '../../../shared/lib/temperature';
import type { Garment, DayForecast, WeatherSnapshot } from '../../../shared/types/domain';
import { fetchForecast, toDays, isoDate } from '../../weather/services/weatherService';
import { planTrip, recommendSession, buildPools, Rotator, type Pools, type Rotators } from '../../recommendations/rules/engine';
import type { TripPlan, Occasion } from '../../recommendations/types';
import type { SavedTrip, TripLeg } from '../../../shared/storage/tripsDb';
import type { SkinTone } from '../../../shared/lib/skinTone';
import type { Profile } from '../../../shared/lib/profile';
import { allTrips, putTrip, deleteTrip } from '../../../shared/storage/wardrobeDb';
import LocationSearch from './LocationSearch';
import ShopSuggestions from '../../recommendations/components/ShopSuggestions';

interface Props {
  wardrobe: Garment[];
  destination: string | null;
  destCoords?: { lat: number; lon: number } | null;
  skinTone?: SkinTone | null;
  profile?: Profile | null;
  toast: (m: string) => void;
  goToCloset: () => void;
}

type View = 'list' | 'new' | { trip: SavedTrip };

const today = new Date();
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };

function emptyLeg(i: number): TripLeg {
  const s = addDays(today, i * 3);
  return {
    id: 'l' + Date.now() + i,
    from: 'Ohio',
    to: 'Wyoming',
    start: iso(s),
    end: iso(addDays(s, 3)),
  };
}

export default function TripPlanner({ wardrobe, destination, destCoords, skinTone, profile, toast, goToCloset }: Props) {
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [view, setView] = useState<View>('list');
  const [tripName, setTripName] = useState('');
  const [legs, setLegs] = useState<TripLeg[]>([emptyLeg(0)]);
  const [building, setBuilding] = useState(false);
  const [progress, setProgress] = useState('');
  const [occasion, setOccasion] = useState<Occasion>('casual');
  // Per-session occasion overrides: key = "date-session"
  const [sessionOccasions, setSessionOccasions] = useState<Record<string, Occasion>>({});

  function getSessionOccasion(date: string, session: string): Occasion {
    return sessionOccasions[`${date}-${session}`] || occasion;
  }

  function setSessionOccasion(date: string, session: string, occ: Occasion) {
    setSessionOccasions(prev => ({ ...prev, [`${date}-${session}`]: occ }));
  }

  function reRecommendSession(date: string, session: string, emoji: string, w: WeatherSnapshot, newOccasion: Occasion) {
    if (!wardrobe.length) return null;
    const pools = buildPools(wardrobe);
    const rot: Rotators = { top: new Rotator(), bottom: new Rotator(), outer: new Rotator(), foot: new Rotator() };
    return recommendSession(w, session, emoji, pools, rot, skinTone, newOccasion);
  }

  useEffect(() => { allTrips().then(setTrips).catch(() => {}); }, []);
  useEffect(() => {
    if (destination) {
      setLegs(prev => prev.map((l, i) => i === 0 ? { ...l, to: destination } : l));
      setView('new');
      // Cache coords for city destinations
      if (destCoords) coordsCache.current.set(destination, destCoords);
    }
  }, [destination, destCoords]);

  function addLeg() {
    const last = legs[legs.length - 1];
    const s = last ? addDays(new Date(last.end + 'T12:00'), 0) : today;
    setLegs([...legs, {
      id: 'l' + Date.now(),
      from: last?.to || 'Ohio',
      to: 'Arizona',
      start: iso(s),
      end: iso(addDays(s, 3)),
    }]);
  }

  function removeLeg(id: string) {
    if (legs.length <= 1) return;
    setLegs(legs.filter(l => l.id !== id));
  }

  function patchLeg(id: string, field: keyof TripLeg, value: string) {
    setLegs(legs.map(l => l.id === id ? { ...l, [field]: value } : l));
  }

  // Coords cache for city lookups during build
  const coordsCache = useRef<Map<string, { lat: number; lon: number }>>(new Map());

  async function resolveCoords(to: string): Promise<{ lat: number; lon: number } | null> {
    // Check if it's a known state capital
    const st = STATES.find(x => x.name === to);
    if (st) return { lat: st.lat, lon: st.lon };
    // Check cache
    const cached = coordsCache.current.get(to);
    if (cached) return cached;
    // Geocode via Open-Meteo
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(to)}&count=1&language=en&format=json`);
      const data = await res.json();
      const r = data.results?.[0];
      if (r) {
        const coords = { lat: r.latitude, lon: r.longitude };
        coordsCache.current.set(to, coords);
        return coords;
      }
    } catch { /* ignore */ }
    return null;
  }

  async function buildTrip() {
    if (!wardrobe.length) { toast('Add a few garments first ⟡'); goToCloset(); return; }
    setBuilding(true);
    const built: TripLeg[] = [];

    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i];
      setProgress(`Leg ${i + 1}/${legs.length}: ${leg.from} → ${leg.to}…`);
      const coords = await resolveCoords(leg.to);
      if (!coords) { toast(`Couldn't find location: ${leg.to}`); setBuilding(false); return; }

      let s = leg.start, e = leg.end;
      if (e < s) [s, e] = [e, s];
      const startD = new Date(s + 'T00:00'); let endD = new Date(e + 'T00:00');
      const maxEnd = new Date(startD); maxEnd.setDate(maxEnd.getDate() + 6);
      let note = '';
      if (endD > maxEnd) { endD = maxEnd; note = 'Showing the first 7 days. '; }

      let fc;
      try { fc = await fetchForecast(coords.lat, coords.lon, iso(startD), iso(endD)); }
      catch {
        try {
          const a = new Date(); const b = new Date(); b.setDate(b.getDate() + Math.min(6, Math.round((endD.getTime() - startD.getTime()) / 864e5)));
          fc = await fetchForecast(coords.lat, coords.lon, iso(a), iso(b));
          note += `Using nearest available forecast for ${leg.to}. `;
        } catch { note += `Couldn't load forecast for ${leg.to}. `; fc = null; }
      }

      if (fc) {
        const days = toDays(fc);
        const plan = planTrip(wardrobe, days, leg.from, leg.to, skinTone, occasion);
        built.push({ ...leg, plan, days, note });
      } else {
        built.push({ ...leg, note });
      }
    }

    const saved: SavedTrip = {
      id: 't' + Date.now() + Math.random().toString(36).slice(2, 7),
      name: tripName || `${legs[0]?.from || '?'} → ${legs.map(l => l.to || '?').join(' → ')}`,
      legs: built,
      created: Date.now(),
    };
    try { await putTrip(saved); } catch { /* db error */ }
    setTrips(prev => [saved, ...prev]);
    setView({ trip: saved });
    setBuilding(false);
    setProgress('');
  }

  function removeTrip(id: string) {
    deleteTrip(id).catch(() => {});
    setTrips(prev => prev.filter(t => t.id !== id));
    setView('list');
    toast('Trip removed');
  }

  const byId = (id: string) => wardrobe.find(w => w.id === id);

  // Re-observe reveal items when viewing a trip
  useEffect(() => {
    if (view === 'list' || view === 'new') return;
    const timer = setTimeout(() => {
      try {
        const observer = new IntersectionObserver((entries) => {
          entries.forEach((entry, i) => {
            if (entry.isIntersecting) setTimeout(() => entry.target.classList.add('visible'), i * 50);
          });
        }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
        document.querySelectorAll('.reveal-item').forEach(el => observer.observe(el));
        return () => observer.disconnect();
      } catch { /* observer not supported */ }
    }, 100);
    return () => clearTimeout(timer);
  }, [view]);

  // ── Trip list ──
  if (view === 'list') {
    return (
      <section className="view" aria-labelledby="trip-h">
        <div className="sec-head">
          <div>
            <div className="kicker">Section Three</div>
            <h2 id="trip-h">Your trips</h2>
            <p>Multi-stop journeys — each leg gets its own forecast, packing list and daily outfits.</p>
          </div>
          <button className="btn" onClick={() => { setView('new'); setTripName(''); setLegs([emptyLeg(0)]); }}>＋ New trip</button>
        </div>
        {trips.length === 0 ? (
          <div className="empty">
            <span className="ico" aria-hidden="true">✈️</span>
            <div style={{ fontFamily: '"Fraunces"', fontSize: 18, fontWeight: 600, marginBottom: 6 }}>No trips yet</div>
            <div style={{ fontSize: 13, maxWidth: 340, margin: '0 auto' }}>Plan your first multi-stop trip — we'll pack your closet around every leg.</div>
            <button className="btn" style={{ marginTop: 16 }} onClick={() => setView('new')}>＋ Plan your first trip</button>
          </div>
        ) : (
          <div className="trip-list">
            {trips.map((t, i) => {
              const legs = t.legs || [];
              const allFeels = legs.filter(l => l.plan && l.days).flatMap(l => l.days!.flatMap(d => d.sessions.map(s => s.feelsLike)));
              const hi = allFeels.length ? Math.max(...allFeels) : 0;
              const lo = allFeels.length ? Math.min(...allFeels) : 0;
              const totalItems = legs.reduce((n, l) => n + (l.plan?.packItems.length || 0), 0);
              const firstStart = legs[0]?.start || iso(today);
              const lastEnd = legs[legs.length - 1]?.end || firstStart;
              return (
                <div className="trip-card reveal-item" key={t.id} style={{ animationDelay: `${i * .06}s` }} onClick={() => setView({ trip: t })}>
                  <div className="trip-card-head">
                    <div className="trip-route">{t.name || 'Untitled trip'}</div>
                    <button className="trip-del" onClick={e => { e.stopPropagation(); removeTrip(t.id); }} aria-label="Remove trip">✕</button>
                  </div>
                  <div className="trip-legs-preview">
                    {legs.map((l, j) => (
                      <span key={j} className="trip-leg-tag">{l.from} → {l.to}</span>
                    ))}
                  </div>
                  <div className="trip-dates">
                    {legs.length} leg{legs.length !== 1 ? 's' : ''} · {new Date(firstStart + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(lastEnd + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                  <div className="trip-summary">
                    {allFeels.length > 0 && <>{lo}–{hi}°F · </>}
                    {totalItems} item{totalItems !== 1 ? 's' : ''} to pack
                  </div>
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
            <h2 id="trip-h">Plan a trip</h2>
            <p>Add legs for each stop. We'll pull the forecast for each destination and plan your outfits.</p>
          </div>
          <button className="btn ghost" onClick={() => setView('list')}>← Back to trips</button>
        </div>
        <div className="panel">
          <div className="field" style={{ marginBottom: 18 }}>
            <label htmlFor="tname">Trip name (optional)</label>
            <input id="tname" value={tripName} placeholder="e.g. West Coast Road Trip" onChange={e => setTripName(e.target.value)} />
          </div>

          {legs.map((leg, i) => (
            <div className="leg-card" key={leg.id}>
              <div className="leg-header">
                <span className="leg-num">Leg {i + 1}</span>
                {legs.length > 1 && <button className="leg-remove" onClick={() => removeLeg(leg.id)} aria-label="Remove leg">✕</button>}
              </div>
              <div className="form">
                <div className="field"><LocationSearch label="From" value={leg.from} onChange={(name, coords) => { patchLeg(leg.id, 'from', name); if (coords) coordsCache.current.set(name, coords); }} /></div>
                <div className="field"><LocationSearch label="To" value={leg.to} onChange={(name, coords) => { patchLeg(leg.id, 'to', name); if (coords) coordsCache.current.set(name, coords); }} /></div>
                <div className="field"><label>Depart</label><input type="date" value={leg.start} onChange={e => patchLeg(leg.id, 'start', e.target.value)} /></div>
                <div className="field"><label>Return</label><input type="date" value={leg.end} onChange={e => patchLeg(leg.id, 'end', e.target.value)} /></div>
              </div>
            </div>
          ))}

          <div className="occasion-picker" style={{ marginTop: 18, marginBottom: 14 }}>
            <label className="occasion-label">What are you dressing for?</label>
            <div className="occasion-pills">
              {([['casual','Casual'],['work','Work'],['date','Date night'],['gym','Walk / gym'],['rain','Rainy day'],['travel','Travel'],['trek','Trek / hiking']] as const).map(([id,label]) => (
                <button key={id} className={'occasion-pill' + (occasion === id ? ' active' : '')} onClick={() => setOccasion(id)}>{label}</button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button className="btn ghost" onClick={addLeg}>＋ Add another leg</button>
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} disabled={building} onClick={buildTrip}>
              {building ? progress : '⟡ Style my trip'}
            </button>
          </div>
        </div>
        {building && <div style={{ marginTop: 26 }}><div className="skeleton" style={{ height: 80, borderRadius: 14 }} /></div>}
      </section>
    );
  }

  // ── Trip detail ──
  const active = view.trip;
  const aLegs = active.legs || [];

  return (
    <section className="view" aria-labelledby="trip-h">
      <div className="sec-head">
        <div>
          <div className="kicker">Section Three</div>
          <h2 id="trip-h">{active.name || 'Untitled trip'}</h2>
          <p>{aLegs.length} leg{aLegs.length !== 1 ? 's' : ''} · {new Date((aLegs[0]?.start || iso(today)) + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date((aLegs[aLegs.length - 1]?.end || iso(today)) + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn ghost" onClick={() => setView('list')}>← All trips</button>
        </div>
      </div>

      <div className="occasion-picker" style={{ marginBottom: 20 }}>
        <label className="occasion-label">What are you dressing for?</label>
        <div className="occasion-pills">
          {([['casual','Casual'],['work','Work'],['date','Date night'],['gym','Walk / gym'],['rain','Rainy day'],['travel','Travel'],['trek','Trek / hiking']] as const).map(([id,label]) => (
            <button key={id} className={'occasion-pill' + (occasion === id ? ' active' : '')} onClick={() => setOccasion(id)}>{label}</button>
          ))}
        </div>
      </div>

      {aLegs.map((leg, li) => (
        <div key={leg.id} className="leg-section">
          <div className="leg-divider">
            <span className="leg-badge">Leg {li + 1}</span>
            <span className="leg-route-text">{leg.from} → {leg.to}</span>
            <span className="leg-date-range">{new Date(leg.start + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(leg.end + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
          </div>

          {leg.plan && (
            <>
              <div className="overview"><div className="ov-k">{leg.from} → {leg.to}</div><p>{leg.plan.overview}</p></div>

              {leg.plan.packItems.length > 0 && (
                <div className="pack">
                  <h4>What to pack for this leg</h4>
                  <div className="pack-grid">
                    {leg.plan.packItems.map((p, i) => (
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
                  {leg.plan.extras.length > 0 && (
                    <>
                      <h4 style={{ marginTop: 18 }}>Don't forget</h4>
                      <div className="chips">
                        {leg.plan.extras.map((e, i) => <span className="chip" key={i} style={{ animationDelay: `${i * .06}s` }}>✓ {e}</span>)}
                      </div>
                    </>
                  )}
                </div>
              )}

              {leg.plan && (() => {
                const cats = ['top','bottom','outerwear','footwear'] as const;
                const gaps = cats.filter(c => !leg.plan!.packItems.some(p => p.category === c));
                return <ShopSuggestions gaps={gaps} gender={profile?.gender} />;
              })()}

              {(leg.days || []).map(day => {
                const pd = leg.plan!.days.find(x => x.date === day.date);
                return (
                  <div className="day" key={day.date}>
                    <div className="dhead"><h3>{day.label}</h3><span className="dmeta">{day.sessions.map(s => `${s.emoji} ${s.feelsLike}°`).join('   ')}</span></div>
                    <div className="sessions">
                      {day.sessions.map(fs => {
                        const ps = pd?.sessions.find(x => x.session === fs.session);
                        const [label, emoji] = codeInfo(fs.code); const col = tempColor(fs.feelsLike);
                        const currentOccasion = getSessionOccasion(day.date, fs.session);
                        const override = sessionOccasions[`${day.date}-${fs.session}`];
                        // If there's an override, re-recommend for this session
                        const overridePlan = override ? reRecommendSession(day.date, fs.session, fs.emoji, fs, override) : null;
                        const activePlan = overridePlan || ps;
                        const items = (activePlan?.itemIds || []).map(byId).filter(Boolean) as Garment[];
                        return (
                          <div className="ses reveal-item" key={fs.session} style={{ animationDelay: `${(day.sessions.indexOf(fs)) * .1}s` }}>
                            <div className="top" style={{ background: col }}>
                              <div className="s-name">{fs.emoji} {fs.session}</div>
                              <div className="s-tmp"><b>{fs.feelsLike}°</b><span>{emoji} {label}</span></div>
                            </div>
                            <div className="body">
                              <div className="ses-occasion">
                                {([['casual','Casual'],['work','Work'],['date','Date'],['gym','Gym'],['rain','Rain'],['travel','Travel'],['trek','Trek']] as const).map(([id,lbl]) => (
                                  <button key={id} className={'ses-occ-pill' + (currentOccasion === id ? ' active' : '')} onClick={() => { setSessionOccasion(day.date, fs.session, id); }}>{lbl}</button>
                                ))}
                              </div>
                              {activePlan && activePlan.factors.length > 0 && <div className="factors">{activePlan.factors.map((f, i) => <span className="factor" key={i}>{f}</span>)}</div>}
                              <div className="outfit">
                                {items.length ? items.map(it => (
                                  <div className="oi" key={it.id}><div className="ph" role="img" aria-label={`${it.color} ${it.type}`} style={{ backgroundImage: `url('${it.image}')` }} /><div className="lbl">{it.type}</div></div>
                                )) : <div className="nomatch">No close match on the rail — see the suggestion below.</div>}
                              </div>
                              <div className="why" dangerouslySetInnerHTML={{ __html: activePlan?.why || `A ${bucketFor(fs.feelsLike)} look.` }} />
                              {activePlan && activePlan.harmony != null && <div className="harmony" title="Color coordination score"><span className="harmony-dot" style={{ background: activePlan.harmony >= 70 ? '#CDE9DC' : activePlan.harmony >= 40 ? '#999' : '#666' }} />{activePlan.harmony >= 70 ? 'Color-coordinated' : activePlan.harmony >= 40 ? 'Decent match' : 'Bold mix'} · {activePlan.harmony}%</div>}
                              {activePlan && activePlan.reuse && activePlan.reuse.length > 0 && <div className="reuse-warn">↻ {activePlan.reuse.map(r => r.name).join(', ')} {activePlan.reuse.length > 1 ? 'are' : 'is'} getting a lot of use — consider adding variety.</div>}
                              {activePlan && <div className="colors">{activePlan.colors}<span className="pal">{activePlan.palette.map((h, i) => <i key={i} style={{ background: h }} />)}</span></div>}
                              <div className="suggest"><b>If you'd rather not / don't have it</b>{activePlan?.suggestion}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </>
          )}
          {leg.note && <div className="note">{leg.note}</div>}
        </div>
      ))}
    </section>
  );
}
