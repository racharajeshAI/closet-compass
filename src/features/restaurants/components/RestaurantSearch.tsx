import { useState, useRef, useEffect } from 'react';
import { OCCASION_PRESETS, type RestaurantOccasion, type RestaurantVibe } from '../data/restaurantTypes';
import type { Garment, WeatherSnapshot, SkinTone } from '../../../shared/types/domain';
import type { Profile } from '../../../shared/lib/profile';
import type { DetectConfig } from '../../wardrobe/services/detection';
import { buildPools, Rotator, recommendSession } from '../../recommendations/rules/engine';
import type { OutfitSession } from '../../recommendations/types';

interface Props {
  wardrobe: Garment[];
  weather: WeatherSnapshot | null;
  skinTone?: SkinTone | null;
  profile?: Profile | null;
  config: DetectConfig;
  toast: (m: string) => void;
}

interface RestaurantDetails {
  name: string;
  city: string;
  vibe: RestaurantVibe;
  ambiance: string;
  dressCode: string;
  priceRange: string;
  insideLooks: string;
  emoji: string;
}

type Step = 'city' | 'restaurant' | 'occasion' | 'result';

export default function RestaurantSearch({ wardrobe, weather, skinTone, config, toast }: Props) {
  const [step, setStep] = useState<Step>('city');
  const [city, setCity] = useState('');
  const [cityCoords, setCityCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [citySuggestions, setCitySuggestions] = useState<any[]>([]);
  const [showCityDropdown, setShowCityDropdown] = useState(false);

  const [restaurantName, setRestaurantName] = useState('');
  const [restaurantDetails, setRestaurantDetails] = useState<RestaurantDetails | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(false);
  const [restaurantSuggestions, setRestaurantSuggestions] = useState<any[]>([]);
  const [showRestaurantDropdown, setShowRestaurantDropdown] = useState(false);
  const [searchingRestaurants, setSearchingRestaurants] = useState(false);

  const [selectedOccasion, setSelectedOccasion] = useState<RestaurantOccasion | null>(null);
  const [outfit, setOutfit] = useState<OutfitSession | null>(null);

  const cityInputRef = useRef<HTMLInputElement>(null);
  const restaurantInputRef = useRef<HTMLInputElement>(null);
  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const restaurantDropdownRef = useRef<HTMLDivElement>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target as Node)) setShowCityDropdown(false);
      if (restaurantDropdownRef.current && !restaurantDropdownRef.current.contains(e.target as Node)) setShowRestaurantDropdown(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── City search (Open-Meteo geocoding, free) ──────────────────────────────
  async function searchCities(q: string) {
    if (q.trim().length < 2) { setCitySuggestions([]); return; }
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`);
      const data = await res.json();
      setCitySuggestions(data.results || []);
      setShowCityDropdown(true);
    } catch { setCitySuggestions([]); }
  }

  function selectCity(c: any) {
    const label = c.name + (c.admin1 ? `, ${c.admin1}` : '') + (c.country ? `, ${c.country}` : '');
    setCity(label);
    setCityCoords({ lat: c.latitude, lon: c.longitude });
    setShowCityDropdown(false);
    setCitySuggestions([]);
    setRestaurantName('');
    setRestaurantDetails(null);
    setRestaurantSuggestions([]);
    setStep('restaurant');
    setTimeout(() => restaurantInputRef.current?.focus(), 100);
  }

  // ── Restaurant search (Nominatim + fallback) ──────────────────────────────
  async function searchRestaurants(q: string) {
    if (q.trim().length < 2 || !cityCoords) { setRestaurantSuggestions([]); return; }
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(async () => {
      setSearchingRestaurants(true);
      try {
        const { lat, lon } = cityCoords;
        const cityName = city.split(',')[0].trim();
        // Search for restaurants in the city
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent('restaurant ' + cityName)}&limit=20&addressdetails=1`;
        const res = await fetch(url, {
          headers: { 'Accept': 'application/json', 'User-Agent': 'ClosetCompass/1.0' },
        });
        const data = await res.json();
        
        // Filter to only restaurants and match typed text
        const query = q.toLowerCase();
        const results = (data || [])
          .filter((el: any) => {
            const name = (el.name || '').toLowerCase();
            const isRestaurant = el.type === 'restaurant' || el.class === 'amenity';
            return isRestaurant && name.includes(query);
          })
          .map((el: any) => ({
            id: el.place_id || Math.random(),
            name: el.name || q,
            cuisine: el.type || 'restaurant',
            lat: parseFloat(el.lat),
            lon: parseFloat(el.lon),
            addr: el.display_name?.split(',').slice(1, 3).join(',').trim() || '',
          }));

        // Always add the typed name as first option
        const typedOption = { id: 'typed', name: q, cuisine: 'Restaurant', lat: lat, lon: lon, addr: '' };
        const allResults = results.length > 0 ? [typedOption, ...results] : [typedOption];

        setRestaurantSuggestions(allResults);
        setShowRestaurantDropdown(true);
      } catch (err) {
        console.error('Restaurant search error:', err);
        // Fallback: just show the typed name
        setRestaurantSuggestions([{ id: 'typed', name: q, cuisine: 'Restaurant', lat: cityCoords.lat, lon: cityCoords.lon, addr: '' }]);
        setShowRestaurantDropdown(true);
      } finally {
        setSearchingRestaurants(false);
      }
    }, 350);
  }

  function selectRestaurantFromList(r: any) {
    setRestaurantName(r.name);
    setShowRestaurantDropdown(false);
    setRestaurantSuggestions([]);
    setRestaurantDetails(null);
    fetchRestaurantDetailsFor(r.name);
  }

  // ── LLM-powered restaurant details ────────────────────────────────────────
  async function fetchRestaurantDetailsFor(name: string) {
    if (!name.trim() || !city.trim()) return;
    setLoadingRestaurant(true);
    setRestaurantDetails(null);

    const prompt = `You are a restaurant style expert. I need details about this restaurant:

Restaurant: "${name}"
City: "${city}"

Reply with ONLY a JSON object (no prose):
{
  "name": "actual restaurant name",
  "vibe": "one of: fancy, trendy, casual, cozy, outdoor, fast",
  "ambiance": "2-3 sentences describing how the place looks and feels inside",
  "dressCode": "what people typically wear there",
  "priceRange": "$, $$, $$$, or $$$$",
  "insideLooks": "brief description of interior design, lighting, seating",
  "emoji": "single emoji that represents the restaurant"
}

If you don't know the specific restaurant, make a reasonable guess based on the name and city. Be specific and descriptive.`;

    try {
      let response: string;
      if (config.provider === 'ollama') {
        const res = await fetch(config.ollamaUrl.replace(/\/$/, '') + '/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: config.ollamaModel, messages: [{ role: 'user', content: prompt }], stream: false, format: 'json' }),
        });
        const data = await res.json();
        response = data.message?.content || '';
      } else if (config.provider === 'anthropic') {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': config.anthropicKey, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({ model: config.anthropicModel, max_tokens: 500, messages: [{ role: 'user', content: prompt }] }),
        });
        const data = await res.json();
        response = data.content?.[0]?.text || '';
      } else {
        const res = await fetch((config.apiBase || 'https://api.openai.com/v1').replace(/\/$/, '') + '/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
          body: JSON.stringify({ model: config.apiModel || 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: 500, temperature: 0.7 }),
        });
        const data = await res.json();
        response = data.choices?.[0]?.message?.content || '';
      }

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const d = JSON.parse(jsonMatch[0]);
        setRestaurantDetails({
          name: d.name || name,
          city,
          vibe: d.vibe || 'casual',
          ambiance: d.ambiance || '',
          dressCode: d.dressCode || '',
          priceRange: d.priceRange || '$$',
          insideLooks: d.insideLooks || '',
          emoji: d.emoji || '🍽️',
        });
        setStep('occasion');
      } else {
        toast('Could not parse restaurant details — try again');
      }
    } catch (err) {
      console.error('Restaurant LLM error:', err);
      toast('Error fetching restaurant details — check your API settings');
    } finally {
      setLoadingRestaurant(false);
    }
  }

  function fetchRestaurantDetails() { fetchRestaurantDetailsFor(restaurantName); }

  // ── Outfit generation ─────────────────────────────────────────────────────
  function generateOutfit() {
    if (!restaurantDetails || !wardrobe.length || !weather) {
      toast('Add clothes to your closet first');
      return;
    }
    const pools = buildPools(wardrobe);
    const rot: Rotators = { top: new Rotator(), bottom: new Rotator(), outer: new Rotator(), foot: new Rotator() };

    let engineOccasion: string = 'casual';
    if (selectedOccasion === 'date-night' || selectedOccasion === 'first-date' || selectedOccasion === 'anniversary') engineOccasion = 'date';
    else if (selectedOccasion === 'business-lunch') engineOccasion = 'work';
    else if (restaurantDetails.vibe === 'fancy' || restaurantDetails.vibe === 'cozy') engineOccasion = 'date';

    const result = recommendSession(weather, 'evening', '🌆', pools, rot, skinTone, engineOccasion as any);
    setOutfit(result);
    setStep('result');
    toast('Outfit picked for your dinner!');
  }

  function reset() {
    setStep('city'); setCity(''); setCityCoords(null);
    setRestaurantName(''); setRestaurantDetails(null);
    setSelectedOccasion(null); setOutfit(null);
  }

  const vibeEmoji: Record<RestaurantVibe, string> = { fancy: '✨', trendy: '🔥', casual: '😊', cozy: '🕯️', outdoor: '☀️', fast: '⚡' };

  return (
    <section className="view">
      <div className="sec-head">
        <div>
          <div className="kicker">Restaurant Outfit Picker</div>
          <h2>Where are you eating?</h2>
          <p>Tell us the city and restaurant — we'll figure out the vibe and style you.</p>
        </div>
      </div>

      <div className="panel" style={{ maxWidth: 500 }}>
        {/* ── Step 1: City ──────────────────────────────────────────────── */}
        <div className="field" style={{ position: 'relative' }}>
          <label htmlFor="city-search">City</label>
          <input
            ref={cityInputRef} id="city-search" type="text" value={city} autoComplete="off"
            placeholder="e.g. San Francisco, New York, Austin..."
            onChange={e => { setCity(e.target.value); searchCities(e.target.value); }}
            onFocus={() => citySuggestions.length > 0 && setShowCityDropdown(true)}
          />
          {showCityDropdown && citySuggestions.length > 0 && (
            <div className="restaurant-dropdown" ref={cityDropdownRef}>
              {citySuggestions.map((c, i) => (
                <button key={i} className="restaurant-option" onClick={() => selectCity(c)}>
                  <span className="restaurant-emoji">📍</span>
                  <span className="restaurant-info">
                    <span className="restaurant-name">{c.name}{c.admin1 ? `, ${c.admin1}` : ''}</span>
                    <span className="restaurant-vibe">{c.country}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Step 2: Restaurant Name ───────────────────────────────────── */}
        {step !== 'city' && (
          <div className="field" style={{ marginTop: 16, position: 'relative' }}>
            <label htmlFor="restaurant-name">Restaurant Name</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                ref={restaurantInputRef} id="restaurant-name" type="text" value={restaurantName} autoComplete="off"
                placeholder="Type restaurant name..."
                style={{ flex: 1 }}
                onChange={e => {
                  setRestaurantName(e.target.value);
                  setRestaurantDetails(null);
                  if (e.target.value.trim().length >= 2) searchRestaurants(e.target.value);
                  else { setRestaurantSuggestions([]); setShowRestaurantDropdown(false); }
                }}
                onFocus={() => { if (restaurantName.trim().length >= 2) searchRestaurants(restaurantName); }}
                onKeyDown={e => e.key === 'Enter' && fetchRestaurantDetails()}
              />
              <button className="btn" onClick={fetchRestaurantDetails} disabled={!restaurantName.trim() || loadingRestaurant} style={{ whiteSpace: 'nowrap' }}>
                {loadingRestaurant ? '⏳' : '🔍 Find Vibe'}
              </button>
            </div>
            {/* Autocomplete dropdown */}
            {showRestaurantDropdown && restaurantSuggestions.length > 0 && (
              <div className="restaurant-dropdown" ref={restaurantDropdownRef}>
                {restaurantSuggestions.map((r: any, i: number) => (
                  <button key={r.id || i} className="restaurant-option" onClick={() => selectRestaurantFromList(r)}>
                    <span className="restaurant-emoji">{r.id === 'typed' ? '✏️' : '🍽️'}</span>
                    <span className="restaurant-info">
                      <span className="restaurant-name">{r.name}</span>
                      <span className="restaurant-vibe">{r.id === 'typed' ? `Search "${r.name}"` : (r.cuisine || 'Restaurant')}{r.addr ? ` · ${r.addr}` : ''}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
            <p className="hint" style={{ marginTop: 4 }}>
              📍 {city} — <button className="link-btn" onClick={() => setStep('city')}>change city</button>
            </p>
          </div>
        )}

        {/* ── Restaurant Details Card ───────────────────────────────────── */}
        {restaurantDetails && (
          <div className="restaurant-selected" style={{ marginTop: 16 }}>
            <div className="restaurant-selected-header">
              <span className="restaurant-selected-emoji">{restaurantDetails.emoji}</span>
              <div>
                <div className="restaurant-selected-name">{restaurantDetails.name}</div>
                <div className="restaurant-selected-vibe">{vibeEmoji[restaurantDetails.vibe]} {restaurantDetails.vibe} · {restaurantDetails.priceRange}</div>
              </div>
            </div>
            <p className="restaurant-dress-hint" style={{ marginBottom: 8 }}><strong>Ambiance:</strong> {restaurantDetails.ambiance}</p>
            <p className="restaurant-dress-hint" style={{ marginBottom: 8 }}><strong>Inside looks like:</strong> {restaurantDetails.insideLooks}</p>
            <p className="restaurant-dress-hint"><strong>👗 Dress code:</strong> {restaurantDetails.dressCode}</p>
          </div>
        )}

        {/* ── Step 3: Occasion ──────────────────────────────────────────── */}
        {step === 'occasion' && restaurantDetails && (
          <div className="occasion-picker" style={{ marginTop: 16 }}>
            <label className="occasion-label">What's the occasion?</label>
            <div className="occasion-pills">
              {OCCASION_PRESETS.map(occ => (
                <button key={occ.id} className={'occasion-pill' + (selectedOccasion === occ.id ? ' active' : '')} onClick={() => { setSelectedOccasion(occ.id); setOutfit(null); }}>
                  {occ.emoji} {occ.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'occasion' && restaurantDetails && selectedOccasion && (
          <button className="btn" onClick={generateOutfit} style={{ marginTop: 16 }}>
            Style me for {restaurantDetails.name} — {OCCASION_PRESETS.find(o => o.id === selectedOccasion)?.label}
          </button>
        )}

        {/* ── Step 4: Outfit Result ─────────────────────────────────────── */}
        {step === 'result' && outfit && restaurantDetails && (
          <div className="outfit-result" style={{ marginTop: 20 }}>
            <div className="outfit-result-header">
              <span className="outfit-result-emoji">{restaurantDetails.emoji}</span>
              <div>
                <div className="outfit-result-title">
                  {restaurantDetails.name}
                  {selectedOccasion && (
                    <span className="outfit-result-occasion">
                      {' · '}{OCCASION_PRESETS.find(o => o.id === selectedOccasion)?.emoji}{' '}
                      {OCCASION_PRESETS.find(o => o.id === selectedOccasion)?.label}
                    </span>
                  )}
                </div>
                <div className="outfit-result-weather">{outfit.temp}°F · {restaurantDetails.vibe} vibe · {restaurantDetails.priceRange}</div>
              </div>
            </div>

            <div className="outfit-items">
              {outfit.itemIds.map(id => {
                const item = wardrobe.find(g => g.id === id);
                if (!item) return null;
                return (
                  <div key={id} className="outfit-item">
                    <img src={item.image} alt={item.name} />
                    <div className="outfit-item-info">
                      <span className="outfit-item-name">{item.name}</span>
                      <span className="outfit-item-type">{item.type}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="outfit-why" dangerouslySetInnerHTML={{ __html: outfit.why }} />
            <div className="outfit-suggestion">💡 <strong>{restaurantDetails.name}:</strong> {restaurantDetails.dressCode}</div>
            {outfit.suggestion && <div className="outfit-suggestion">💡 {outfit.suggestion}</div>}

            {outfit.palette.length > 0 && (
              <div className="outfit-palette">
                <span className="outfit-palette-label">Color palette:</span>
                {outfit.palette.map((hex, i) => <span key={i} className="outfit-palette-swatch" style={{ background: hex }} />)}
              </div>
            )}

            <button className="btn ghost" onClick={reset} style={{ marginTop: 16 }}>🔄 Try another restaurant</button>
          </div>
        )}
      </div>
    </section>
  );
}
