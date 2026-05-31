import { useState, useRef, useEffect } from 'react';
import { STATES } from '../../../shared/lib/usStates';

interface Props {
  value: string;
  onChange: (name: string, coords?: { lat: number; lon: number }) => void;
  label?: string;
  placeholder?: string;
}

interface Result {
  name: string;
  sub?: string;
  lat: number;
  lon: number;
}

const coordsCache = new Map<string, { lat: number; lon: number }>();

export default function LocationSearch({ value, onChange, label = 'Location', placeholder = 'Search city or state…' }: Props) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<Result[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const searchIdRef = useRef(0);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Sync external value changes
  useEffect(() => { setQuery(value); }, [value]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function filterLocal(q: string): Result[] {
    const lq = q.toLowerCase();
    return STATES
      .filter(s => s.name.toLowerCase().includes(lq) || s.city.toLowerCase().includes(lq) || (s.abbr && s.abbr.toLowerCase().startsWith(lq)))
      .slice(0, 5)
      .map(s => ({ name: s.name, sub: s.city, lat: s.lat, lon: s.lon }));
  }

  function handleInput(v: string) {
    setQuery(v);
    setOpen(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    searchIdRef.current++;

    if (v.trim().length < 1) { setResults([]); return; }

    // Show local results immediately
    const local = filterLocal(v.trim());
    setResults(local);

    // Debounced geocoding search
    if (v.trim().length >= 2) {
      const id = searchIdRef.current;
      debounceRef.current = setTimeout(async () => {
        setSearching(true);
        try {
          const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(v.trim())}&count=5&language=en&format=json`);
          if (id !== searchIdRef.current) return;
          if (res.ok) {
            const data = await res.json();
            const remote: Result[] = (data.results || []).map((r: any) => ({
              name: r.name,
              sub: [r.admin1, r.country].filter(Boolean).join(', '),
              lat: r.latitude,
              lon: r.longitude,
            }));
            // Merge: local first, then remote (dedup by name)
            const seen = new Set(local.map(r => r.name.toLowerCase()));
            const merged = [...local, ...remote.filter(r => !seen.has(r.name.toLowerCase()))].slice(0, 8);
            if (id === searchIdRef.current) setResults(merged);
          }
        } catch { /* ignore */ }
        if (id === searchIdRef.current) setSearching(false);
      }, 250);
    }
  }

  function pick(r: Result) {
    setQuery(r.name);
    setOpen(false);
    setResults([]);
    coordsCache.set(r.name, { lat: r.lat, lon: r.lon });
    onChange(r.name, { lat: r.lat, lon: r.lon });
  }

  function handleBlur() {
    // Commit whatever is typed after a short delay (so click registers first)
    setTimeout(() => {
      setOpen(false);
      if (query !== value) onChange(query, coordsCache.get(query));
    }, 150);
  }

  return (
    <div className="loc-search" ref={wrapperRef}>
      {label && <label>{label}</label>}
      <input
        type="text"
        value={query}
        placeholder={placeholder}
        onChange={e => handleInput(e.target.value)}
        onFocus={() => { if (results.length > 0) setOpen(true); }}
        onBlur={handleBlur}
        autoComplete="off"
      />
      {open && results.length > 0 && (
        <ul className="loc-dropdown">
          {results.map((r, i) => (
            <li key={`${r.name}-${i}`} onMouseDown={() => pick(r)}>
              <span className="loc-name">{r.name}</span>
              {r.sub && <span className="loc-sub">{r.sub}</span>}
            </li>
          ))}
          {searching && <li className="loc-searching">Searching…</li>}
        </ul>
      )}
    </div>
  );
}
