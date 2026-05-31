import { useEffect, useState, useRef } from 'react';
import { STATES } from '../../../shared/lib/usStates';
import { codeInfo } from '../../../shared/lib/weatherCodes';
import { tempColor } from '../../../shared/lib/temperature';
import type { WeatherNow } from '../../../shared/types/domain';
import { fetchAllStates } from '../services/weatherService';

interface Props {
  weather: Record<string, WeatherNow>;
  setWeather: (w: Record<string, WeatherNow>) => void;
  onPickDestination: (name: string, lat?: number, lon?: number) => void;
}

interface CityResult {
  name: string;
  admin1?: string; // state/province
  country?: string;
  latitude: number;
  longitude: number;
  temp?: number;
  code?: number;
}

export default function WeatherDashboard({ weather, setWeather, onPickDestination }: Props) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cities, setCities] = useState<CityResult[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const searchIdRef = useRef(0);

  // Fetch weather for all states (once)
  useEffect(() => {
    if (Object.keys(weather).length >= 50) return;
    setLoading(true);
    fetchAllStates().then(setWeather)
      .catch(() => setError("Couldn't reach the weather service. Check your connection and revisit this tab."))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced city search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setCities([]);
    if (query.trim().length < 2) return;
    const q = query.trim();
    debounceRef.current = setTimeout(() => searchCities(q), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  async function searchCities(q: string) {
    const id = ++searchIdRef.current;
    setSearching(true);
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`);
      if (id !== searchIdRef.current) return; // stale
      if (!res.ok) { setCities([]); return; }
      const data = await res.json();
      const results: CityResult[] = (data.results || []).map((r: any) => ({
        name: r.name,
        admin1: r.admin1,
        country: r.country,
        latitude: r.latitude,
        longitude: r.longitude,
      }));
      // Fetch weather for each result
      if (results.length > 0) {
        const lats = results.map(r => r.latitude).join(',');
        const lons = results.map(r => r.longitude).join(',');
        const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code&temperature_unit=fahrenheit&timezone=auto`);
        if (id !== searchIdRef.current) return;
        if (wRes.ok) {
          const wData = await wRes.json();
          const arr = Array.isArray(wData) ? wData : [wData];
          arr.forEach((w: any, i: number) => {
            if (w.current) {
              results[i].temp = Math.round(w.current.temperature_2m);
              results[i].code = w.current.weather_code;
            }
          });
        }
      }
      if (id === searchIdRef.current) setCities(results);
    } catch {
      if (id === searchIdRef.current) setCities([]);
    }
    if (id === searchIdRef.current) setSearching(false);
  }

  const q = query.trim().toLowerCase();
  const shown = q.length === 0 ? [] : STATES.filter(s =>
    s.name.toLowerCase().includes(q) ||
    s.city.toLowerCase().includes(q) ||
    (s.abbr && s.abbr.toLowerCase().startsWith(q))
  );
  const hasCityResults = cities.length > 0;
  const hasQuery = q.length >= 2;
  const showStates = !hasQuery || shown.length > 0;

  return (
    <section className="view" aria-labelledby="weather-h">
      <div className="sec-head">
        <div>
          <div className="kicker">Section Two</div>
          <h2 id="weather-h">Weather anywhere</h2>
          <p>Search any city or town for live conditions, or browse the fifty states below. Select any card to set it as your trip destination.</p>
        </div>
        <label className="sr-only" htmlFor="wsearch">Search a city or state</label>
        <input id="wsearch" className="wsearch" placeholder="Search a city, town, or state…" value={query} onChange={e => setQuery(e.target.value)} />
      </div>

      {loading && <div className="wgrid" style={{ marginTop: 6 }}>{Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 14 }} />)}</div>}
      {error && <div className="note" role="alert">{error}</div>}

      {/* City search results */}
      {hasCityResults && (
        <div className="city-results">
          <div className="city-results-label">{searching ? 'Searching…' : `${cities.length} result${cities.length !== 1 ? 's' : ''} for "${query}"`}</div>
          <ul className="wgrid" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {cities.map((c, idx) => {
              const [label, emoji] = c.code != null ? codeInfo(c.code) : ['—', '🌡️'];
              const col = c.temp != null ? tempColor(c.temp) : '#888';
              const loc = [c.name, c.admin1, c.country].filter(Boolean).join(', ');
              return (
                <li key={`${c.latitude},${c.longitude}`} className={'reveal-item stagger-' + Math.min(idx + 1, 12)}>
                  <button className="wcard" onClick={() => onPickDestination(c.name, c.latitude, c.longitude)} aria-label={`${loc}, ${c.temp ?? '—'} degrees. Set as destination.`}>
                    <span className="bar" style={{ background: col }} aria-hidden="true" />
                    <span className="st">{c.name}</span><span className="city">{[c.admin1, c.country].filter(Boolean).join(', ')}</span>
                    <span className="row"><span className="tmp" style={{ color: col }}>{c.temp ?? '—'}°</span><span className="emo" aria-hidden="true">{emoji}</span></span>
                    <span className="cond">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* State cards — shown when no query (all states) or when query matches */}
      {showStates && (
        <ul className="wgrid" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {(hasQuery ? shown : STATES).map((s, idx) => {
            const w = weather[s.name];
            const [label, emoji] = w ? codeInfo(w.code) : ['—', '🌡️'];
            const col = w ? tempColor(w.temp) : '#888';
            return (
              <li key={s.name} className={'reveal-item stagger-' + Math.min(idx + 1, 12)}>
                <button className={'wcard' + (w ? '' : ' wcard--loading')} onClick={() => onPickDestination(s.name)} aria-label={`${s.name}${w ? `, ${w.temp} degrees, ${label}` : ''}. Set as destination.`}>
                  <span className="bar" style={{ background: col }} aria-hidden="true" />
                  <span className="st">{s.name}</span><span className="city">{s.city}</span>
                  <span className="row"><span className="tmp" style={{ color: col }}>{w ? `${w.temp}°` : '…'}</span><span className="emo" aria-hidden="true">{emoji}</span></span>
                  <span className="cond">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* No results */}
      {hasQuery && !hasCityResults && !searching && shown.length === 0 && (
        <div className="empty" style={{ marginTop: 16 }}>
          <span className="ico" aria-hidden="true">🔍</span>
          <div style={{ fontFamily: '"Fraunces"', fontSize: 16, fontWeight: 600, marginBottom: 4 }}>No results for "{query}"</div>
          <div style={{ fontSize: 13 }}>Try a different city name or check the spelling.</div>
        </div>
      )}
    </section>
  );
}

