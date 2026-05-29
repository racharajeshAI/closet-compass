import { useEffect, useState } from 'react';
import type { Garment, WeatherNow } from '../shared/types/domain';
import { allGarments } from '../shared/storage/wardrobeDb';
import { loadConfig, type DetectConfig } from '../features/wardrobe/services/detection';
import { ErrorBoundary } from '../shared/components/ErrorBoundary';
import WardrobeManager from '../features/wardrobe/components/WardrobeManager';
import WeatherDashboard from '../features/weather/components/WeatherDashboard';
import TripPlanner from '../features/trips/components/TripPlanner';

type Tab = 'closet' | 'forecast' | 'trip';

export default function App() {
  const [tab, setTab] = useState<Tab>('closet');
  const [wardrobe, setWardrobe] = useState<Garment[]>([]);
  const [weather, setWeather] = useState<Record<string, WeatherNow>>({});
  const [config, setConfig] = useState<DetectConfig>(loadConfig());
  const [destination, setDestination] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [toastOn, setToastOn] = useState(false);
  useEffect(() => { allGarments().then(setWardrobe).catch(() => {}); }, []);

  let timer: ReturnType<typeof setTimeout>;
  function toast(m: string) { setToastMsg(m); setToastOn(true); clearTimeout(timer); timer = setTimeout(() => setToastOn(false), 2600); }
  function pickDestination(state: string) { setDestination(state); setTab('trip'); toast(`${state} set as destination`); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  const stamp = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <ErrorBoundary>
      <div className="wrap">
        <header>
          <div className="brand">
            <h1>Closet<span className="di">⟡</span>Compass</h1>
            <p>Photograph your wardrobe once. We read every garment, then dress you for the road — by city, by day, by the hour of light.</p>
          </div>
          <div className="stamp"><b>Personal Stylist · Est. 2026</b><span>{stamp}</span></div>
        </header>
        <nav aria-label="Sections">
          {([['closet', '01', 'The Closet'], ['forecast', '02', 'The Forecast'], ['trip', '03', 'The Trip']] as const).map(([id, num, label]) => (
            <button key={id} className={'tab' + (tab === id ? ' active' : '')} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
              <span className="tnum">{num}</span> {label}
            </button>
          ))}
        </nav>
        <main>
          <div style={{ display: tab === 'closet' ? 'block' : 'none' }}><WardrobeManager wardrobe={wardrobe} setWardrobe={setWardrobe} config={config} setConfig={setConfig} toast={toast} /></div>
          <div style={{ display: tab === 'forecast' ? 'block' : 'none' }}><WeatherDashboard weather={weather} setWeather={setWeather} onPickDestination={pickDestination} /></div>
          <div style={{ display: tab === 'trip' ? 'block' : 'none' }}><TripPlanner wardrobe={wardrobe} destination={destination} toast={toast} goToCloset={() => setTab('closet')} /></div>
        </main>
        <footer>
          <span>Closet <span className="di">⟡</span> Compass — your closet, weather-matched.</span>
          <span>Weather via Open-Meteo · Detection via your chosen provider</span>
        </footer>
        <div className={'toast' + (toastOn ? ' show' : '')} role="status" aria-live="polite">{toastMsg}</div>
      </div>
    </ErrorBoundary>
  );
}
