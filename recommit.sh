#!/usr/bin/env bash
# Rebuilds the git history into logical, individually-described commits,
# then force-pushes. Run from the project root:  bash recommit.sh
set -e

if [ ! -d .git ]; then echo "Not a git repo. Run 'git init' first."; exit 1; fi

# start a fresh history but keep all working files
git checkout --orphan __rebuild
git reset -q                      # unstage everything (files stay in the working tree)

commit () { git add "$@"; shift; }  # placeholder (unused) — kept simple below

git add package.json package-lock.json vite.config.ts tsconfig.json tsconfig.node.json index.html .gitignore .env.example
git commit -q -m "chore: scaffold Vite + React + TypeScript project"

git add src/data.ts
git commit -q -m "feat(data): US state coordinates, WMO weather codes, shared types and colour/temp helpers"

git add src/weather.ts
git commit -q -m "feat(weather): Open-Meteo client — batched current conditions + per-session forecast extraction"

git add src/wardrobe.ts
git commit -q -m "feat(wardrobe): IndexedDB persistence, image compression, offline dominant-colour extraction and pluggable detection (Ollama / Anthropic / OpenAI-compatible)"

git add src/recommend.ts
git commit -q -m "feat(recommend): weather-aware outfit engine — 3-piece looks, item rotation, conditional outerwear"

git add src/main.tsx src/App.tsx
git commit -q -m "feat(app): shell, tab navigation and shared state"

git add src/WeatherDashboard.tsx
git commit -q -m "feat(forecast): live dashboard for all 50 states, selectable as trip destination"

git add src/WardrobeManager.tsx
git commit -q -m "feat(closet): upload, detection settings with presets + test, editable garment cards"

git add src/TripPlanner.tsx
git commit -q -m "feat(trip): route + dates to morning/afternoon/evening outfits with reasoning and gap suggestions"

git add src/index.css
git commit -q -m "style: editorial atelier theme (Fraunces + Hanken Grotesk), paper texture, responsive layout"

git add README.md
git commit -q -m "docs: setup, detection options, proxy notes and troubleshooting"

# swap the rebuilt history in as main
git branch -D main 2>/dev/null || true
git branch -m main

echo
echo "New history:"
git log --oneline
echo
echo "Review above. To publish (rewrites the single existing commit on GitHub):"
echo "    git push -f origin main"
