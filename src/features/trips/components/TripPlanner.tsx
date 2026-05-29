import { useEffect, useState } from 'react';
import { STATES } from '../../../shared/lib/usStates';
import { codeInfo } from '../../../shared/lib/weatherCodes';
import { tempColor, bucketFor } from '../../../shared/lib/temperature';
import type { Garment, DayForecast } from '../../../shared/types/domain';
import { fetchForecast, toDays, isoDate } from '../../weather/services/weatherService';
import { planTrip } from '../../recommendations/rules/engine';
import type { TripPlan } from '../../recommendations/types';

interface Props {
  wardrobe: Garment[];
  destination: string | null;
  toast: (m: string) => void;
  goToCloset: () => void;
}
export default function TripPlanner({ wardrobe, destination, toast, goToCloset }: Props) {
  const today = new Date(); const soon = new Date(); soon.setDate(soon.getDate() + 3);
  const [from, setFrom] = useState('Ohio');
  const [to, setTo] = useState(destination || 'Wyoming');
  const [start, setStart] = useState(isoDate(today));
  const [end, setEnd] = useState(isoDate(soon));
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<TripPlan | null>(null);
  const [days, setDays] = useState<DayForecast[]>([]);
  const [note, setNote] = useState('');
  useEffect(() => { if (destination) setTo(destination); }, [destination]);

  async function run() {
    if (!wardrobe.length) { toast('Add a few garments first ⟡'); goToCloset(); return; }
    let s = start, e = end; if (e < s) [s, e] = [e, s];
    setLoading(true); setPlan(null); setNote('');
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
    const d = toDays(fc); setDays(d); setPlan(planTrip(wardrobe, d, from, to)); setNote(localNote); setLoading(false);
  }
  const byId = (id: string) => wardrobe.find(w => w.id === id);

  // Re-observe reveal items when plan loads
  useEffect(() => {
    if (!plan) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) setTimeout(() => entry.target.classList.add('visible'), i * 50);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    document.querySelectorAll('.reveal-item').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [plan]);

  return (
    <section className="view" aria-labelledby="trip-h">
      <div className="sec-head">
        <div>
          <div className="kicker">Section Three</div>
          <h2 id="trip-h">Pack for the journey</h2>
          <p>Pick where and when. We pull the forecast — feels-like, rain, wind, UV — and lay out morning, afternoon and evening looks from <i>your</i> closet.</p>
        </div>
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
      {plan && (
        <>
          <div className="overview"><div className="ov-k">{from} → {to}</div><p>{plan.overview}</p></div>
          {/* Smart packing list — garments with photos + weather extras */}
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
          {note && <div className="note">{note}</div>}
        </>
      )}
    </section>
  );
}
