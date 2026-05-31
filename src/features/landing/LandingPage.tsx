import { useState } from 'react';
import './landing.css';

const OCCASIONS = [
  {
    id: 'casual',
    label: 'Casual day',
    title: 'Coffee run comfort',
    weather: '72°F · sunny',
    items: ['Cream tee', 'Relaxed denim', 'White sneakers', 'Light overshirt'],
    reason: 'Easy, clean, and still put-together for a normal day out.',
  },
  {
    id: 'work',
    label: 'Work / meeting',
    title: 'Smart office fit',
    weather: '64°F · breezy',
    items: ['Oxford shirt', 'Navy trousers', 'Leather belt', 'Minimal jacket'],
    reason: 'Professional without feeling too formal or stiff.',
  },
  {
    id: 'rain',
    label: 'Rain-ready errands',
    title: 'Rain-ready style',
    weather: '58°F · rain later',
    items: ['Knit top', 'Water-resistant coat', 'Dark jeans', 'Weatherproof boots'],
    reason: 'Comfortable layers with practical shoes before the weather turns.',
  },
  {
    id: 'dinner',
    label: 'Dinner / date',
    title: 'Dinner-ready look',
    weather: '68°F · clear night',
    items: ['Black shirt', 'Tailored pants', 'Chelsea boots', 'Subtle fragrance'],
    reason: 'Simple, confident, and not trying too hard.',
  },
];

const CLOSET_ITEMS = [
  { name: 'Linen shirt', type: 'Top', worn: '2x' },
  { name: 'Navy trousers', type: 'Bottom', worn: '5x' },
  { name: 'Cream jacket', type: 'Layer', worn: '1x' },
  { name: 'White sneakers', type: 'Shoes', worn: '8x' },
];

interface Props {
  onLaunch: () => void;
}

export default function LandingPage({ onLaunch }: Props) {
  const [activeOccasion, setActiveOccasion] = useState(OCCASIONS[0]);
  const [closetQuery, setClosetQuery] = useState('');

  const filteredCloset = CLOSET_ITEMS.filter(
    item => item.name.toLowerCase().includes(closetQuery.toLowerCase()) ||
            item.type.toLowerCase().includes(closetQuery.toLowerCase())
  );

  return (
    <div className="landing">
      {/* ── Navbar ── */}
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <a href="#" className="lp-brand">
            <img src="/logo.svg" alt="Closet Compass" width="36" height="36" />
            <span className="lp-brand-text">Closet Compass</span>
          </a>
          <div className="lp-nav-links">
            <a href="#how">How it works</a>
            <a href="#closet">Closet</a>
            <a href="#demo">Demo</a>
            <button className="lp-btn lp-btn-sm" onClick={onLaunch}>Try demo</button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="lp-hero">
        <div className="lp-hero-inner">
          <h1 className="lp-hero-h1">Know what to wear before you even open your closet.</h1>
          <p className="lp-hero-sub">Closet Compass helps you pick better outfits using your own clothes, today's weather, and where you're going. No fashion degree. No endless scrolling. Just confident choices.</p>
          <div className="lp-hero-btns">
            <button className="lp-btn lp-btn-lg" onClick={onLaunch}>Start styling</button>
            <a href="#demo" className="lp-btn lp-btn-outline lp-btn-lg">See today's outfit</a>
          </div>
          <div className="lp-trust">
            <span className="lp-badge">Weather-aware</span>
            <span className="lp-badge">Beginner friendly</span>
            <span className="lp-badge">Uses your real clothes</span>
            <span className="lp-badge">Saves outfit history</span>
          </div>
        </div>
      </section>

      {/* ── Weather outfit preview ── */}
      <section className="lp-preview" id="how">
        <div className="lp-container">
          <div className="lp-section-label">How it works</div>
          <h2 className="lp-h2">Your weather. Your clothes. One perfect outfit.</h2>
          <div className="lp-preview-card">
            <div className="lp-preview-top">
              <div className="lp-preview-loc">Kent, OH</div>
              <div className="lp-preview-weather">72°F and sunny</div>
            </div>
            <div className="lp-preview-title">Coffee run comfort</div>
            <div className="lp-preview-items">
              <span className="lp-item-tag">Cream tee</span>
              <span className="lp-item-tag">Relaxed denim</span>
              <span className="lp-item-tag">White sneakers</span>
              <span className="lp-item-tag">Light overshirt</span>
            </div>
            <div className="lp-preview-reason">"Easy, clean, and still put-together for a normal day out."</div>
          </div>
        </div>
      </section>

      {/* ── Interactive demo ── */}
      <section className="lp-demo" id="demo">
        <div className="lp-container">
          <div className="lp-section-label">Try it yourself</div>
          <h2 className="lp-h2">Pick an occasion. See the outfit.</h2>
          <div className="lp-occasion-btns">
            {OCCASIONS.map(occ => (
              <button
                key={occ.id}
                className={'lp-occasion-btn' + (activeOccasion.id === occ.id ? ' active' : '')}
                onClick={() => setActiveOccasion(occ)}
              >
                {occ.label}
              </button>
            ))}
          </div>
          <div className="lp-demo-card">
            <div className="lp-demo-header">
              <div>
                <div className="lp-demo-title">{activeOccasion.title}</div>
                <div className="lp-demo-weather">{activeOccasion.weather}</div>
              </div>
            </div>
            <div className="lp-demo-items">
              {activeOccasion.items.map((item, i) => (
                <div className="lp-demo-item" key={i}>
                  <div className="lp-demo-item-icon" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
            <div className="lp-demo-reason">{activeOccasion.reason}</div>
          </div>
        </div>
      </section>

      {/* ── Feature cards ── */}
      <section className="lp-features">
        <div className="lp-container">
          <div className="lp-section-label">Features</div>
          <h2 className="lp-h2">Everything you need to dress better, daily.</h2>
          <div className="lp-feature-grid">
            <div className="lp-feature-card">
              <div className="lp-feature-icon lp-icon-weather" />
              <h3>Weather-aware outfits</h3>
              <p>Get suggestions that match today's temperature, rain, wind, and season.</p>
            </div>
            <div className="lp-feature-card">
              <div className="lp-feature-icon lp-icon-closet" />
              <h3>Build your digital closet</h3>
              <p>Upload clothing photos and keep your wardrobe organized by category, color, and use.</p>
            </div>
            <div className="lp-feature-card">
              <div className="lp-feature-icon lp-icon-plan" />
              <h3>Plan looks ahead</h3>
              <p>Save outfits for classes, work, trips, dates, events, or regular weekly routines.</p>
            </div>
            <div className="lp-feature-card">
              <div className="lp-feature-icon lp-icon-style" />
              <h3>Style without overthinking</h3>
              <p>The app explains why an outfit works, so users feel confident, not confused.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Digital closet ── */}
      <section className="lp-closet" id="closet">
        <div className="lp-container">
          <div className="lp-section-label">Your closet</div>
          <h2 className="lp-h2">Everything you own, organized and searchable.</h2>
          <div className="lp-closet-search">
            <input
              type="text"
              placeholder="Search shirt, jacket, shoes..."
              value={closetQuery}
              onChange={e => setClosetQuery(e.target.value)}
            />
          </div>
          <div className="lp-closet-grid">
            {filteredCloset.map((item, i) => (
              <div className="lp-closet-card" key={i}>
                <div className="lp-closet-thumb" />
                <div className="lp-closet-info">
                  <span className="lp-closet-name">{item.name}</span>
                  <span className="lp-closet-meta">{item.type} · worn {item.worn}</span>
                </div>
              </div>
            ))}
            {filteredCloset.length === 0 && (
              <div className="lp-closet-empty">No items match your search.</div>
            )}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="lp-cta">
        <div className="lp-container">
          <h2 className="lp-cta-h2">A smarter closet for people who just want to look good and leave on time.</h2>
          <p className="lp-cta-sub">Closet Compass makes outfit planning simple, weather-aware, and personal.</p>
          <button className="lp-btn lp-btn-lg lp-btn-gold" onClick={onLaunch}>Launch app</button>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <span className="lp-footer-brand">Closet Compass</span>
          <span className="lp-footer-note">Weather-aware outfit planning</span>
        </div>
      </footer>
    </div>
  );
}
