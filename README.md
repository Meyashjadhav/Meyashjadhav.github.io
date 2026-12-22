# Personal Portfolio

An interactive, zero-dependency personal portfolio inspired by deep-space transmission minimalism (`uixmat.dev`) and upgraded into a complete 6-station website with live customization, writing reader, printable resume, Web Audio synthesis, and real-time particle morphing.

## Folder Structure
```text
Personal portfolio/
├── index.html          # Semantic 6-station app shell & native dialogs
├── styles.css          # oklch design tokens, 4 themes, glass UI & @media print resume CSS
├── package.json        # Convenience start script
├── start.command       # One-click macOS launcher (opens http://localhost:4173)
├── robots.txt          # SEO robots file
├── sitemap.xml         # SEO sitemap template
├── assets/
│   ├── favicon.svg     # Vector favicon
│   └── og-preview.svg  # OpenGraph preview card
└── src/
    ├── config.js       # Single-file configuration (edit directly or via live customizer)
    ├── storage.js      # localStorage persistence & config.js / JSON download helper
    ├── particles.js    # Float32Array 2D particle engine + text morphing + 3D shapes + ridge
    ├── audio.js        # Procedural Web Audio API carrier synth + FFT oscilloscope
    ├── chart.js        # Interactive smooth Bézier SVG telemetry chart
    └── main.js         # App controller: routing, modals, customizer, palette, gestures
```

## Stations
1. **01 · Home** — Particle wordmark, word-by-word reveal bio, Resume/Work/Lab buttons, availability beacon.
2. **02 · Work** — Swiss Grid case studies with category filtering and detail drawer.
3. **03 · Notes** — Field notes & essays index with tag filter and clean reader modal.
4. **04 · Lab** — 100% local Particle Morph Synth (type any word + 6 formations + Spring/Turbulence/Size/Chromatic sliders + Shockwave/Scatter).
5. **05 · Signal** — Interactive smooth SVG chart (`7D`, `30D`, `90D`) over an alpine ridge particle backdrop.
6. **06 · Comms** — Copy email, validated contact form (`mailto:` or copy formatted), social links, Live Customizer, Printable Resume, and JSON export.

## Quick Start
Double-click `start.command` on macOS, or run:
```bash
cd "/Users/meyashjadhav/.gemini/antigravity/scratch/Personal portfolio"
python3 -m http.server 4173
```
Then visit `http://localhost:4173`.

## Customize Without Touching Code
Press **`E`** (or click the pencil icon in the top bar) to edit your name, role, wordmark, email, location, availability, and bio live. Changes save to `localStorage`, and clicking **Download config.js ↓** lets you permanently replace `src/config.js`.

## Keyboard Shortcuts
- `1`–`6` : Jump to stations
- `←` / `→` or `[` / `]` : Previous / next station (or swipe on touchscreens)
- `⌘K` / `Ctrl+K` : Open Command Palette (jump, theme, morph text, resume, customizer)
- `E` : Open Live Profile Customizer
- `R` : Open Printable Resume / PDF view
- `M` : Toggle synthesized Web Audio sound
- `T` : Cycle themes (`void`, `aurora`, `amber`, `glacier`)
- `C` : Toggle custom particle cursor vs native cursor
- `F` : Toggle live FPS / telemetry HUD

## Deploy Anywhere
Because it uses pure static HTML/CSS/ES Modules with zero build step, deploy the folder directly to **GitHub Pages**, **Netlify**, **Vercel**, or **Cloudflare Pages**.
