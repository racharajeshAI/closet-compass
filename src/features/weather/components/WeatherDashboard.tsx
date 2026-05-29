import { useEffect, useState } from 'react';
import { STATES } from '../../../shared/lib/usStates';
import { codeInfo } from '../../../shared/lib/weatherCodes';
import { tempColor } from '../../../shared/lib/temperature';
import type { WeatherNow } from '../../../shared/types/domain';
import { fetchAllStates } from '../services/weatherService';

interface Props {
  weather: Record<string, WeatherNow>;
  setWeather: (w: Record<string, WeatherNow>) => void;
  onPickDestination: (state: string) => void;
}
export default function WeatherDashboard({ weather, setWeather, onPickDestination }: Props) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (Object.keys(weather).length) return;
    setLoading(true);
    fetchAllStates().then(setWeather)
      .catch(() => setError("Couldn't reach the weather service. Check your connection and revisit this tab."))
      .finally(() => setLoading(false));
    // run once on mount; refetch is user-driven via revisiting the tab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const shown = STATES.filter(s => s.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <section className="view" aria-labelledby="weather-h">
      <div className="sec-head">
        <div>
          <div className="kicker">Section Two</div>
          <h2 id="weather-h">Across the fifty states</h2>
          <p>Live conditions at every state capital. Select any card to set it as your trip destination.</p>
        </div>
        <label className="sr-only" htmlFor="wsearch">Search a state</label>
        <input id="wsearch" className="wsearch" placeholder="Search a state…" value={query} onChange={e => setQuery(e.target.value)} />
      </div>
      {loading && <div className="wgrid" style={{ marginTop: 6 }}>{Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 14 }} />)}</div>}
      {error && <div className="note" role="alert">{error}</div>}
      <ul className="wgrid" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {shown.map((s, idx) => {
          const w = weather[s.name]; if (!w) return null;
          const [label, emoji] = codeInfo(w.code); const col = tempColor(w.temp);
          return (
            <li key={s.name} className={'reveal-item stagger-' + Math.min(idx + 1, 12)}>
              <button className="wcard" onClick={() => onPickDestination(s.name)} aria-label={`${s.name}, ${w.temp} degrees, ${label}. Set as destination.`}>
                <span className="bar" style={{ background: col }} aria-hidden="true" />
                <span className="st">{s.name}</span><span className="city">{s.city}</span>
                <span className="row"><span className="tmp" style={{ color: col }}>{w.temp}°</span><span className="emo" aria-hidden="true">{emoji}</span></span>
                <span className="cond">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
