import { useEffect, useState, useRef, useCallback } from 'react';
import type { Garment, WeatherNow } from '../shared/types/domain';
import { allGarments } from '../shared/storage/wardrobeDb';
import { loadConfig, type DetectConfig } from '../features/wardrobe/services/detection';
import { ErrorBoundary } from '../shared/components/ErrorBoundary';
import { loadSkinTone, saveSkinTone, clearSkinTone, type SkinTone } from '../shared/lib/skinTone';
import { loadProfiles, saveProfiles, loadActiveProfileId, saveActiveProfileId, getActiveProfile, createProfile, type Profile, type Gender } from '../shared/lib/profile';
import WardrobeManager from '../features/wardrobe/components/WardrobeManager';
import WeatherDashboard from '../features/weather/components/WeatherDashboard';
import TripPlanner from '../features/trips/components/TripPlanner';
import RestaurantSearch from '../features/restaurants/components/RestaurantSearch';
import SkinToneModal from '../features/wardrobe/components/SkinToneModal';

type Tab = 'closet' | 'forecast' | 'trip' | 'dining';

export default function App() {
  const [tab, setTab] = useState<Tab>('closet');
  const [wardrobe, setWardrobe] = useState<Garment[]>([]);
  const [weather, setWeather] = useState<Record<string, WeatherNow>>({});
  const [config, setConfig] = useState<DetectConfig>(loadConfig());
  const [destination, setDestination] = useState<string | null>(null);
  const [destCoords, setDestCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [skinTone, setSkinTone] = useState<SkinTone | null>(loadSkinTone());
  const [showSkinModal, setShowSkinModal] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastOn, setToastOn] = useState(false);
  const [tabTransition, setTabTransition] = useState(false);

  // Profile state
  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles());
  const [activeProfile, setActiveProfile] = useState<Profile | null>(() => {
    const saved = loadProfiles();
    return getActiveProfile(saved);
  });
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showCreateProfile, setShowCreateProfile] = useState(false);
  const [showProfileChooser, setShowProfileChooser] = useState(() => loadProfiles().length > 0);
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<Gender>('men');

  // iOS-style swipe-to-dismiss for bottom sheet modals
  const sheetRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);
  const handleSheetTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  }, []);
  const handleSheetTouchMove = useCallback((e: React.TouchEvent) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const diff = e.touches[0].clientY - touchStartY.current;
    if (diff > 0 && sheet.scrollTop <= 0) {
      sheet.style.transform = `translateY(${diff}px)`;
      sheet.style.transition = 'none';
    }
  }, []);
  const handleSheetTouchEnd = useCallback((e: React.TouchEvent) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const diff = e.changedTouches[0].clientY - touchStartY.current;
    sheet.style.transition = '';
    if (diff > 80) {
      setShowCreateProfile(false);
      setShowSkinModal(false);
      sheet.style.transform = '';
    } else {
      sheet.style.transform = '';
    }
  }, []);

  useEffect(() => { allGarments().then(setWardrobe).catch(() => {}); }, []);

  // Stagger reveal observer
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => entry.target.classList.add('visible'), i * 50);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    document.querySelectorAll('.reveal-item').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [tab, wardrobe, weather]);

  // Magnetic button effect
  useEffect(() => {
    const btns = document.querySelectorAll('.btn');
    const handler = (e: Event) => {
      const me = e as MouseEvent;
      const btn = me.currentTarget as HTMLElement;
      const rect = btn.getBoundingClientRect();
      const x = ((me.clientX - rect.left) / rect.width) * 100;
      const y = ((me.clientY - rect.top) / rect.height) * 100;
      btn.style.setProperty('--mx', x + '%');
      btn.style.setProperty('--my', y + '%');
    };
    btns.forEach(b => b.addEventListener('mousemove', handler));
    return () => btns.forEach(b => b.removeEventListener('mousemove', handler));
  }, [tab]);

  let timer: ReturnType<typeof setTimeout>;
  function toast(m: string) { setToastMsg(m); setToastOn(true); clearTimeout(timer); timer = setTimeout(() => setToastOn(false), 2600); }

  function pickDestination(name: string, lat?: number, lon?: number) {
    setDestination(name);
    setDestCoords(lat != null && lon != null ? { lat, lon } : null);
    switchTab('trip');
    toast(`${name} set as destination`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchTab(next: Tab) {
    if (next === tab) return;
    setTabTransition(true);
    setTimeout(() => {
      setTab(next);
      setTabTransition(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 150);
  }

  function handleCreateProfile() {
    if (!newName.trim()) return;
    const p = createProfile(newName, newGender);
    const updated = [...profiles, p];
    setProfiles(updated);
    saveProfiles(updated);
    setActiveProfile(p);
    saveActiveProfileId(p.id);
    setShowCreateProfile(false);
    setShowProfileChooser(false);
    setNewName('');
    setNewGender('men');
    toast(`Profile "${p.name}" created`);
  }

  function handleSelectProfile(p: Profile) {
    setActiveProfile(p);
    saveActiveProfileId(p.id);
    setShowProfileMenu(false);
    setShowProfileChooser(false);
  }

  function handleDeleteProfile(id: string) {
    const p = profiles.find(x => x.id === id);
    if (!p) return;
    const ok = window.confirm(`Delete "${p.name}"? All saved items and outfits for this profile will be lost.`);
    if (!ok) return;
    const updated = profiles.filter(x => x.id !== id);
    setProfiles(updated);
    saveProfiles(updated);
    if (activeProfile?.id === id) {
      const next = updated[0] || null;
      setActiveProfile(next);
      if (next) saveActiveProfileId(next.id);
      else localStorage.removeItem('***');
    }
    toast('Profile removed');
  }

  const stamp = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const noProfiles = profiles.length === 0;

  return (
    <ErrorBoundary>
      <div className="ambient-orbs"><div className="ambient-orb"></div><div className="ambient-orb"></div><div className="ambient-orb"></div></div>
      <div className="wrap">
        <header>
          <div className="brand">
            <img src="/brand-logo.svg" alt="Closet Compass" className="brand-logo-img" />
            <p>Photograph your wardrobe once. We read every garment, then dress you for the road — by city, by day, by the hour of light.</p>
          </div>
          <div className="stamp">
            <b>Personal Stylist</b>
            <span>{stamp}</span>
            <div className="profile-selector">
              <button className="profile-current" onClick={() => setShowProfileMenu(!showProfileMenu)}>
                <span className="profile-avatar">{activeProfile?.name?.charAt(0) || '?'}</span>
                <span className="profile-name">{activeProfile?.name || 'No profile'}</span>
                <span className="profile-arrow">{showProfileMenu ? '▲' : '▼'}</span>
              </button>
              {showProfileMenu && (
                <div className="profile-dropdown">
                  {profiles.map(p => (
                    <button
                      key={p.id}
                      className={'profile-option' + (p.id === activeProfile?.id ? ' active' : '')}
                      onClick={() => handleSelectProfile(p)}
                    >
                      <span className="profile-option-avatar">{p.name.charAt(0)}</span>
                      <span className="profile-option-info">
                        <span className="profile-option-name">{p.name}</span>
                        <span className="profile-option-gender">{p.gender === 'women' ? 'Female' : 'Male'}</span>
                      </span>
                      <span className="profile-option-del" onClick={e => { e.stopPropagation(); handleDeleteProfile(p.id); }} title="Delete profile">✕</span>
                    </button>
                  ))}
                  <button className="profile-option profile-option-new" onClick={() => { setShowCreateProfile(true); setShowProfileMenu(false); }}>
                    + New profile
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <nav aria-label="Sections">
          {([['closet', '01', 'The Closet', wardrobe.length], ['forecast', '02', 'The Forecast', 0], ['trip', '03', 'The Trip', 0], ['dining', '04', 'Dining', 0]] as const).map(([id, num, label, count]) => (
            <button key={id} className={'tab' + (tab === id ? ' active' : '')} aria-current={tab === id ? 'page' : undefined} onClick={() => switchTab(id)}>
              <span className="tnum">{num}</span> {label}{id === 'closet' && count > 0 && <span style={{ fontSize: 11, opacity: .6, marginLeft: 2 }}>({count})</span>}
            </button>
          ))}
        </nav>
        <main style={{ opacity: tabTransition ? 0 : 1, transform: tabTransition ? 'translateY(8px)' : 'none', transition: 'opacity .15s ease, transform .15s ease' }}>
          {/* No profiles — inline create form */}
          {noProfiles && (
            <section className="view">
              <div className="sec-head">
                <div>
                  <div className="kicker">Welcome</div>
                  <h2>Create a profile to get started</h2>
                  <p>Each person gets their own closet and outfit suggestions.</p>
                </div>
              </div>
              <div className="panel" style={{ maxWidth: 400 }}>
                <div className="field">
                  <label htmlFor="pname">Name</label>
                  <input id="pname" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. John, Caitlin" autoFocus />
                </div>
                <div className="field">
                  <label>Gender</label>
                  <div className="gender-pick">
                    <button className={newGender === 'men' ? 'active' : ''} onClick={() => setNewGender('men')}>Male</button>
                    <button className={newGender === 'women' ? 'active' : ''} onClick={() => setNewGender('women')}>Female</button>
                  </div>
                </div>
                <button className="btn" style={{ marginTop: 10 }} onClick={handleCreateProfile} disabled={!newName.trim()}>Create profile</button>
              </div>
            </section>
          )}

          {/* Profiles exist but none selected — inline chooser */}
          {!noProfiles && showProfileChooser && (
            <section className="view">
              <div className="sec-head">
                <div>
                  <div className="kicker">Welcome back</div>
                  <h2>Who's styling today?</h2>
                </div>
              </div>
              <div className="chooser-inline">
                {profiles.map(p => (
                  <button key={p.id} className="chooser-item" onClick={() => handleSelectProfile(p)}>
                    <span className="profile-option-avatar">{p.name.charAt(0)}</span>
                    <span className="chooser-info">
                      <span className="chooser-name">{p.name}</span>
                      <span className="chooser-gender">{p.gender === 'women' ? 'Female' : 'Male'}</span>
                    </span>
                  </button>
                ))}
                <button className="chooser-item chooser-item-new" onClick={() => setShowCreateProfile(true)}>
                  <span className="profile-option-avatar" style={{ background: 'transparent', border: '1.5px dashed var(--line)' }}>+</span>
                  <span className="chooser-info">
                    <span className="chooser-name">New profile</span>
                  </span>
                </button>
              </div>
            </section>
          )}

          {/* Normal app — profile selected */}
          {!showProfileChooser && !noProfiles && (
            <>
              <div style={{ display: tab === 'closet' ? 'block' : 'none' }}><WardrobeManager wardrobe={wardrobe} setWardrobe={setWardrobe} config={config} setConfig={setConfig} toast={toast} skinTone={skinTone} onOpenSkinTone={() => setShowSkinModal(true)} profile={activeProfile} onCreateProfile={() => setShowCreateProfile(true)} /></div>
              <div style={{ display: tab === 'forecast' ? 'block' : 'none' }}><WeatherDashboard weather={weather} setWeather={setWeather} onPickDestination={pickDestination} /></div>
              <div style={{ display: tab === 'trip' ? 'block' : 'none' }}><TripPlanner wardrobe={wardrobe} destination={destination} destCoords={destCoords} skinTone={skinTone} profile={activeProfile} toast={toast} goToCloset={() => switchTab('closet')} /></div>
              <div style={{ display: tab === 'dining' ? 'block' : 'none' }}><RestaurantSearch wardrobe={wardrobe} weather={Object.values(weather)[0] ? { temp: Object.values(weather)[0].temp, feelsLike: Object.values(weather)[0].temp, code: Object.values(weather)[0].code, precipProb: 0, windSpeed: 0, humidity: 0, uv: 0 } : null} skinTone={skinTone} profile={activeProfile} config={config} toast={toast} /></div>
            </>
          )}
        </main>
        <footer>
          <span><img src="/logo.svg" alt="" width="20" height="20" style={{ verticalAlign: 'middle', marginRight: 6, opacity: .7 }} />Closet <span className="di">⟡</span> Compass — your closet, weather-matched.</span>
          <span>Weather via Open-Meteo · Detection via your chosen provider</span>
        </footer>
        <div className={'toast' + (toastOn ? ' show' : '')} role="status" aria-live="polite">{toastMsg}</div>

        {/* Create profile modal — iOS bottom sheet */}
        {showCreateProfile && (
          <div className="modal-overlay" onClick={() => setShowCreateProfile(false)}>
            <div
              className="modal"
              ref={sheetRef}
              onClick={e => e.stopPropagation()}
              onTouchStart={handleSheetTouchStart}
              onTouchMove={handleSheetTouchMove}
              onTouchEnd={handleSheetTouchEnd}
            >
              <h3>New profile</h3>
              <div className="field">
                <label htmlFor="pname">Name</label>
                <input id="pname" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. John, Caitlin" autoFocus />
              </div>
              <div className="field">
                <label>Gender</label>
                <div className="gender-pick">
                  <button className={newGender === 'men' ? 'active' : ''} onClick={() => setNewGender('men')}>Male</button>
                  <button className={newGender === 'women' ? 'active' : ''} onClick={() => setNewGender('women')}>Female</button>
                </div>
              </div>
              <div className="modal-actions">
                <button className="btn ghost" onClick={() => setShowCreateProfile(false)}>Cancel</button>
                <button className="btn" onClick={handleCreateProfile} disabled={!newName.trim()}>Create</button>
              </div>
            </div>
          </div>
        )}

        {showSkinModal && (
          <SkinToneModal
            current={skinTone}
            onConfirm={tone => { setSkinTone(tone); saveSkinTone(tone); toast(`Skin tone set: ${tone.label} ${tone.undertone}`); }}
            onClear={() => { setSkinTone(null); clearSkinTone(); toast('Skin tone cleared'); }}
            onClose={() => setShowSkinModal(false)}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
