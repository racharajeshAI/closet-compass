import { useState, useEffect, useRef } from 'react';
import './landing.css';

type Occasion = 'casual' | 'work' | 'date' | 'rain' | 'gym';
type Temp = 'warm' | 'mild' | 'cold';

const OUTFITS: Record<string, { title: string; items: string[]; reason: string }> = {
  'casual+warm': {
    title: 'Light casual outfit',
    items: ['Light tee', 'Relaxed pants', 'White sneakers', 'Optional overshirt'],
    reason: 'Good for warm weather when you want to look clean without dressing up.',
  },
  'casual+mild': {
    title: 'Casual layer outfit',
    items: ['Long-sleeve tee', 'Chinos', 'Sneakers', 'Light jacket'],
    reason: 'Comfortable layers that work for mild weather.',
  },
  'casual+cold': {
    title: 'Layered casual outfit',
    items: ['Thermal base', 'Sweater', 'Warm jacket', 'Boots'],
    reason: 'Built around warmth first, while still looking put together.',
  },
  'work+warm': {
    title: 'Warm-weather work outfit',
    items: ['Short-sleeve button-down', 'Chinos', 'Loafers', 'No jacket needed'],
    reason: 'Professional without overheating.',
  },
  'work+mild': {
    title: 'Clean work outfit',
    items: ['Button-down shirt', 'Chinos', 'Loafers', 'Light jacket'],
    reason: 'Polished enough for work while still comfortable in mild weather.',
  },
  'work+cold': {
    title: 'Cold-weather work outfit',
    items: ['Dress shirt', 'Wool trousers', 'Leather shoes', 'Overcoat'],
    reason: 'Warm and professional for cold days.',
  },
  'date+warm': {
    title: 'Warm evening outfit',
    items: ['Linen shirt', 'Slim pants', 'Loafers', 'No layers needed'],
    reason: 'Relaxed and effortless for a warm night out.',
  },
  'date+mild': {
    title: 'Simple evening outfit',
    items: ['Dark shirt', 'Slim pants', 'Chelsea boots', 'Light jacket'],
    reason: 'Clean, confident, and easy for an evening out.',
  },
  'date+cold': {
    title: 'Cold-weather date outfit',
    items: ['Turtleneck', 'Dark jeans', 'Chelsea boots', 'Overcoat'],
    reason: 'Warm, sharp, and put together.',
  },
  'rain+warm': {
    title: 'Warm rainy outfit',
    items: ['Breathable tee', 'Waterproof jacket', 'Dark jeans', 'Water-resistant shoes'],
    reason: 'Keeps you dry without overheating.',
  },
  'rain+mild': {
    title: 'Rain-ready outfit',
    items: ['Hoodie or knit', 'Waterproof jacket', 'Dark jeans', 'Boots'],
    reason: 'Keeps you dry without making the outfit look messy.',
  },
  'rain+cold': {
    title: 'Cold rain outfit',
    items: ['Thermal layer', 'Waterproof jacket', 'Warm pants', 'Waterproof boots'],
    reason: 'Warm and dry for the worst weather.',
  },
  'gym+warm': {
    title: 'Active comfort outfit',
    items: ['Breathable tee', 'Joggers or shorts', 'Running shoes', 'Cap'],
    reason: 'Comfortable for movement and warm weather.',
  },
  'gym+mild': {
    title: 'Light active outfit',
    items: ['Long-sleeve tee', 'Joggers', 'Running shoes', 'Light hoodie'],
    reason: 'Good for movement without overheating.',
  },
  'gym+cold': {
    title: 'Cold-weather active outfit',
    items: ['Thermal base', 'Fleece', 'Track pants', 'Running shoes'],
    reason: 'Warm enough for outdoor activity in the cold.',
  },
};

const OCCASIONS: { id: Occasion; label: string }[] = [
  { id: 'casual', label: 'Casual' },
  { id: 'work', label: 'Work' },
  { id: 'date', label: 'Date night' },
  { id: 'rain', label: 'Rainy day' },
  { id: 'gym', label: 'Walk / gym' },
];

const TEMPS: { id: Temp; label: string }[] = [
  { id: 'warm', label: 'Warm' },
  { id: 'mild', label: 'Mild' },
  { id: 'cold', label: 'Cold' },
];

interface Props {
  onLaunch: () => void;
}

export default function LandingPage({ onLaunch }: Props) {
  const [occasion, setOccasion] = useState<Occasion>('casual');
  const [temp, setTemp] = useState<Temp>('warm');
  const [pickerKey, setPickerKey] = useState(0);
  const landingRef = useRef<HTMLDivElement>(null);

  const outfit = OUTFITS[`${occasion}+${temp}`] || OUTFITS['casual+warm'];

  // Scroll reveal
  useEffect(() => {
    const el = landingRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }),
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );
    el.querySelectorAll('.lp-reveal').forEach(n => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  function changeOccasion(o: Occasion) {
    if (o === occasion) return;
    setOccasion(o);
    setPickerKey(k => k + 1);
  }

  function changeTemp(t: Temp) {
    if (t === temp) return;
    setTemp(t);
    setPickerKey(k => k + 1);
  }

  return (
    <div className="landing" ref={landingRef}>
      {/* ── Navbar ── */}
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <a href="#" className="lp-brand">
            <img src="/logo.svg" alt="Closet Compass" width="32" height="32" />
            <span>Closet Compass</span>
          </a>
          <div className="lp-nav-links">
            <a href="#how">How it works</a>
            <a href="#picker">Try it</a>
            <button className="lp-btn lp-btn-sm" onClick={onLaunch}>Check outfit</button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="lp-hero">
        <div className="lp-hero-inner">
          <h1 className="lp-hero-h1">Dress for the weather, without overthinking it.</h1>
          <p className="lp-hero-sub">Closet Compass gives you a simple outfit idea based on today's weather and where you're going.</p>
          <div className="lp-hero-btns">
            <button className="lp-btn lp-btn-lg" onClick={onLaunch}>Check today's outfit</button>
            <a href="#picker" className="lp-btn lp-btn-outline lp-btn-lg">Try example</a>
          </div>
          <div className="lp-hero-card">
            <div className="lp-hero-card-loc">Kent, OH</div>
            <div className="lp-hero-card-temp">72°F</div>
            <div className="lp-hero-card-cond">Sunny</div>
            <div className="lp-hero-card-suggest">Suggested: Light casual outfit</div>
          </div>
        </div>
      </section>

      {/* ── Interactive picker ── */}
      <section className="lp-picker" id="picker">
        <div className="lp-container">
          <div className="lp-reveal">
            <div className="lp-section-label">Try it</div>
            <h2 className="lp-h2">Pick your occasion and weather.</h2>
          </div>

          <div className="lp-picker-controls lp-reveal lp-reveal-delay-1">
            <div className="lp-picker-group">
              <div className="lp-picker-label">Occasion</div>
              <div className="lp-picker-btns">
                {OCCASIONS.map(o => (
                  <button
                    key={o.id}
                    className={'lp-pill' + (occasion === o.id ? ' active' : '')}
                    onClick={() => changeOccasion(o.id)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="lp-picker-group">
              <div className="lp-picker-label">Temperature feel</div>
              <div className="lp-picker-btns">
                {TEMPS.map(t => (
                  <button
                    key={t.id}
                    className={'lp-pill' + (temp === t.id ? ' active' : '')}
                    onClick={() => changeTemp(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lp-outfit-card lp-reveal lp-reveal-delay-2" key={pickerKey} style={{ animation: 'scaleIn 0.3s cubic-bezier(0.2,0.7,0.2,1) both' }}>
            <div className="lp-outfit-title">{outfit.title}</div>
            <div className="lp-outfit-items">
              {outfit.items.map((item, i) => (
                <span className="lp-outfit-item" key={i} style={{ animationDelay: `${i * 0.05}s`, animation: 'slideRight 0.3s cubic-bezier(0.2,0.7,0.2,1) both' }}>{item}</span>
              ))}
            </div>
            <div className="lp-outfit-reason">{outfit.reason}</div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="lp-how" id="how">
        <div className="lp-container">
          <div className="lp-reveal">
            <div className="lp-section-label">How it works</div>
            <h2 className="lp-h2">Three steps. That's it.</h2>
          </div>
          <div className="lp-steps lp-reveal lp-reveal-delay-1">
            <div className="lp-step">
              <div className="lp-step-num">1</div>
              <div className="lp-step-text">Check the weather</div>
            </div>
            <div className="lp-step-arrow">→</div>
            <div className="lp-step">
              <div className="lp-step-num">2</div>
              <div className="lp-step-text">Pick your plan</div>
            </div>
            <div className="lp-step-arrow">→</div>
            <div className="lp-step">
              <div className="lp-step-num">3</div>
              <div className="lp-step-text">Get a simple outfit idea</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="lp-features">
        <div className="lp-container">
          <div className="lp-reveal">
            <div className="lp-section-label">What it does</div>
            <h2 className="lp-h2">Simple outfit help, nothing more.</h2>
          </div>
          <div className="lp-feature-grid">
            {[
              { title: 'Weather-based outfit ideas', desc: 'Suggestions change with the temperature, rain, and wind.' },
              { title: 'Occasion-aware suggestions', desc: 'Casual, work, date night — each gets a different recommendation.' },
              { title: 'Layering guidance', desc: 'Know when to add a jacket, skip the coat, or bring an umbrella.' },
              { title: 'Simple daily decision help', desc: 'One outfit idea. No scrolling. No analysis paralysis.' },
            ].map((f, i) => (
              <div className={`lp-feature-card lp-reveal lp-reveal-delay-${i + 1}`} key={i}>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="lp-cta">
        <div className="lp-container">
          <h2 className="lp-cta-h2 lp-reveal">Stop guessing what to wear.</h2>
          <p className="lp-cta-sub lp-reveal lp-reveal-delay-1">Pick your plan and get a simple outfit idea in seconds.</p>
          <div className="lp-reveal lp-reveal-delay-2">
            <button className="lp-btn lp-btn-lg lp-btn-gold" onClick={onLaunch}>Check outfit</button>
          </div>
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
