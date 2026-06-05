import { useState, useRef, useEffect } from 'react';
import {
  RESTAURANT_TYPES,
  OCCASION_PRESETS,
  getOutfitGuidance,
  type RestaurantType,
  type RestaurantOccasion,
  type RestaurantVibe,
} from '../data/restaurantTypes';
import type { Garment, WeatherSnapshot, SkinTone } from '../../../shared/types/domain';
import type { Profile } from '../../../shared/lib/profile';
import { buildPools, Rotator, recommendSession } from '../../recommendations/rules/engine';
import type { OutfitSession } from '../../recommendations/types';

interface Props {
  wardrobe: Garment[];
  weather: WeatherSnapshot | null;
  skinTone?: SkinTone | null;
  profile?: Profile | null;
  toast: (m: string) => void;
}

export default function RestaurantSearch({ wardrobe, weather, skinTone, profile, toast }: Props) {
  const [query, setQuery] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState<RestaurantType | null>(null);
  const [selectedOccasion, setSelectedOccasion] = useState<RestaurantOccasion | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [outfit, setOutfit] = useState<OutfitSession | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Filter restaurants based on query
  const filtered = query.trim()
    ? RESTAURANT_TYPES.filter(r =>
        r.name.toLowerCase().includes(query.toLowerCase()) ||
        r.vibe.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8)
    : RESTAURANT_TYPES.slice(0, 8);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  function selectRestaurant(r: RestaurantType) {
    setSelectedRestaurant(r);
    setQuery(r.name);
    setShowDropdown(false);
    setOutfit(null);
  }

  function generateOutfit() {
    if (!selectedRestaurant || !wardrobe.length || !weather) {
      toast('Add clothes to your closet and set a destination first');
      return;
    }

    const { formality } = getOutfitGuidance(selectedRestaurant.vibe, selectedOccasion);
    const pools = buildPools(wardrobe);
    const rot: Rotators = {
      top: new Rotator(),
      bottom: new Rotator(),
      outer: new Rotator(),
      foot: new Rotator(),
    };

    // Use 'date' occasion for fancy/cozy, 'casual' for others
    const occasionMap: Record<RestaurantVibe, string> = {
      fancy: 'date',
      trendy: 'casual',
      casual: 'casual',
      cozy: 'date',
      outdoor: 'casual',
      fast: 'casual',
    };
    const sessionOccasion = (selectedOccasion === 'date-night' || selectedOccasion === 'first-date' || selectedOccasion === 'anniversary')
      ? 'date'
      : selectedOccasion === 'business-lunch'
        ? 'work'
        : (occasionMap[selectedRestaurant.vibe] as any) || 'casual';

    const result = recommendSession(
      weather,
      'evening',
      '🌆',
      pools,
      rot,
      skinTone,
      sessionOccasion as any,
    );

    setOutfit(result);
    toast('Outfit picked for your dinner!');
  }

  const vibeEmoji: Record<RestaurantVibe, string> = {
    fancy: '✨',
    trendy: '🔥',
    casual: '😊',
    cozy: '🕯️',
    outdoor: '☀️',
    fast: '⚡',
  };

  return (
    <section className="view">
      <div className="sec-head">
        <div>
          <div className="kicker">Restaurant Outfit Picker</div>
          <h2>Where are you eating?</h2>
          <p>Search for a restaurant type, pick the occasion, and we'll style you.</p>
        </div>
      </div>

      {/* Restaurant Search */}
      <div className="panel" style={{ maxWidth: 500 }}>
        <div className="field" style={{ position: 'relative' }}>
          <label htmlFor="restaurant-search">Restaurant Type</label>
          <input
            ref={inputRef}
            id="restaurant-search"
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setShowDropdown(true);
              setSelectedRestaurant(null);
              setOutfit(null);
            }}
            onFocus={() => setShowDropdown(true)}
            placeholder="Search: sushi, steakhouse, Italian..."
            autoComplete="off"
          />
          {showDropdown && filtered.length > 0 && (
            <div className="restaurant-dropdown" ref={dropdownRef}>
              {filtered.map(r => (
                <button
                  key={r.id}
                  className="restaurant-option"
                  onClick={() => selectRestaurant(r)}
                >
                  <span className="restaurant-emoji">{r.emoji}</span>
                  <span className="restaurant-info">
                    <span className="restaurant-name">{r.name}</span>
                    <span className="restaurant-vibe">{vibeEmoji[r.vibe]} {r.vibe}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected Restaurant Info */}
        {selectedRestaurant && (
          <div className="restaurant-selected">
            <div className="restaurant-selected-header">
              <span className="restaurant-selected-emoji">{selectedRestaurant.emoji}</span>
              <div>
                <div className="restaurant-selected-name">{selectedRestaurant.name}</div>
                <div className="restaurant-selected-vibe">
                  {vibeEmoji[selectedRestaurant.vibe]} {selectedRestaurant.vibe} vibe
                </div>
              </div>
            </div>
            <p className="restaurant-dress-hint">{selectedRestaurant.dressHint}</p>
          </div>
        )}

        {/* Occasion Picker */}
        {selectedRestaurant && (
          <div className="occasion-picker">
            <label className="occasion-label">What's the occasion?</label>
            <div className="occasion-pills">
              {OCCASION_PRESETS.map(occ => (
                <button
                  key={occ.id}
                  className={'occasion-pill' + (selectedOccasion === occ.id ? ' active' : '')}
                  onClick={() => {
                    setSelectedOccasion(occ.id);
                    setOutfit(null);
                  }}
                >
                  {occ.emoji} {occ.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Generate Button */}
        {selectedRestaurant && (
          <button
            className="btn"
            onClick={generateOutfit}
            style={{ marginTop: 16 }}
          >
            {selectedOccasion ? `Style me for ${OCCASION_PRESETS.find(o => o.id === selectedOccasion)?.label}` : 'Style me for this restaurant'}
          </button>
        )}

        {/* Outfit Result */}
        {outfit && selectedRestaurant && (
          <div className="outfit-result" style={{ marginTop: 20 }}>
            <div className="outfit-result-header">
              <span className="outfit-result-emoji">🌆</span>
              <div>
                <div className="outfit-result-title">
                  {selectedRestaurant.emoji} {selectedRestaurant.name}
                  {selectedOccasion && (
                    <span className="outfit-result-occasion">
                      {' · '}{OCCASION_PRESETS.find(o => o.id === selectedOccasion)?.emoji}{' '}
                      {OCCASION_PRESETS.find(o => o.id === selectedOccasion)?.label}
                    </span>
                  )}
                </div>
                <div className="outfit-result-weather">
                  {outfit.temp}°F · {outfit.factors.join(' · ')}
                </div>
              </div>
            </div>

            {/* Outfit Items */}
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

            {/* Why & Suggestion */}
            <div className="outfit-why" dangerouslySetInnerHTML={{ __html: outfit.why }} />
            {outfit.suggestion && (
              <div className="outfit-suggestion">💡 {outfit.suggestion}</div>
            )}

            {/* Color Palette */}
            {outfit.palette.length > 0 && (
              <div className="outfit-palette">
                <span className="outfit-palette-label">Color palette:</span>
                {outfit.palette.map((hex, i) => (
                  <span key={i} className="outfit-palette-swatch" style={{ background: hex }} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
