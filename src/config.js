/**
 * Single source of truth for your Personal Portfolio.
 * You can edit this file directly OR press `E` inside the running site
 * to customize live and download an updated config.js.
 */

export const DEFAULT_CONFIG = {
  brand: "YASHODIP",
  handle: "@Meyashjadhav",
  wordmark: "YASHODIP",
  name: "Yashodip Jadhav",
  role: "Design Engineer & Developer",
  eyebrow: "01 · CARRIER LOCKED",
  availability: "Available for select collaborations",
  location: "INDIA · UTC+5:30",
  email: "hello@yourdomain.dev",
  contactLead:
    "Building crisp interfaces, interactive data visualizations, design systems, and developer tools. Send a note for product engineering, prototyping, or collaboration.",

  bio: [
    [
      { text: "Design engineer and developer crafting resilient software and expressive web interfaces." },
    ],
    [
      { text: "I build interactive UI systems, visual experiments, and full-stack tools on the web. Explore my open-source work and live signals on " },
      { label: "GitHub", href: "https://github.com/Meyashjadhav" },
      { text: "." },
    ],
  ],

  themes: ["void", "aurora", "amber", "glacier"],

  stations: [
    { id: "home", idx: "01", label: "Home", freq: "1420.4", mode: "text" },
    { id: "work", idx: "02", label: "Work", freq: "1421.8", mode: "grid" },
    { id: "notes", idx: "03", label: "Notes", freq: "1423.1", mode: "wave" },
    { id: "lab", idx: "04", label: "Lab", freq: "1424.9", mode: "sphere" },
    { id: "telemetry", idx: "05", label: "Signal", freq: "1426.5", mode: "ridge" },
    { id: "contact", idx: "06", label: "Comms", freq: "1428.9", mode: "spiral" },
  ],

  projects: [
    {
      id: "kinetic-charts",
      year: "2026",
      category: "UI Systems",
      title: "Kinetic Charts",
      summary:
        "Composable, accessible React & SVG data-visualization primitives with spring tooltips, responsive scales, and zero layout shift.",
      metrics: [
        { label: "BUNDLE", value: "8.4 KB" },
        { label: "STARS", value: "4.2k" },
        { label: "FPS", value: "60" },
      ],
      tags: ["TypeScript", "React", "SVG", "d3-scale"],
      highlights: [
        "Keyboard-navigable crosshair tooltips with screen-reader announcements.",
        "Theme-driven oklch palettes that automatically adapt to dark and light surfaces.",
        "Sub-millisecond path updates using cubic Bézier smoothing.",
      ],
      url: "https://github.com",
    },
    {
      id: "particle-type",
      year: "2026",
      category: "Experiments",
      title: "Particle Type Engine",
      summary:
        "Typed-array 2D canvas simulation that rasterizes live glyphs into spring-damper particle fields with 3D-projected morph targets.",
      metrics: [
        { label: "PARTICLES", value: "2,200+" },
        { label: "DEPS", value: "0" },
        { label: "LATENCY", value: "<2ms" },
      ],
      tags: ["Canvas 2D", "Float32Array", "Physics", "ES Modules"],
      highlights: [
        "Runs entirely client-side with zero WebGL shader compilation stutter.",
        "Adaptive particle density scales smoothly across Retina laptops and mobile devices.",
        "Instant text-to-particle morphing directly from an offscreen sampling buffer.",
      ],
      url: "https://github.com",
    },
    {
      id: "radio-synth",
      year: "2025",
      category: "Experiments",
      title: "Carrier Web Synth",
      summary:
        "Procedural Web Audio radio engine generating carrier drones, bandpass static bursts, FM tuning sweeps, and live FFT waveforms.",
      metrics: [
        { label: "AUDIO FILES", value: "0" },
        { label: "FFT SIZE", value: "256" },
        { label: "CPU", value: "<1%" },
      ],
      tags: ["Web Audio API", "DSP", "Oscillators", "AnalyserNode"],
      highlights: [
        "Strict autoplay-safe activation gated by a single user toggle.",
        "Real-time frequency spectrum drives the footer oscilloscope canvas.",
        "Smooth gain ramping prevents pops and clicks when muting or switching stations.",
      ],
      url: "https://github.com",
    },
    {
      id: "command-kit",
      year: "2025",
      category: "Tools",
      title: "Command Kit",
      summary:
        "Fast, fuzzy-searchable command palette architecture with roving keyboard focus, shortcut hints, and contextual action groups.",
      metrics: [
        { label: "SEARCH", value: "0.3ms" },
        { label: "SHORTCUTS", value: "16" },
        { label: "A11Y", value: "AAA" },
      ],
      tags: ["Dialog API", "Keyboard UX", "Fuzzy Search", "ARIA"],
      highlights: [
        "Native <dialog> focus trapping with Escape and backdrop dismissal.",
        "Supports live navigation, theme switching, audio toggling, and morph prompts.",
        "Works cleanly alongside single-key global hotkeys without input conflicts.",
      ],
      url: "https://github.com",
    },
    {
      id: "swiss-layout",
      year: "2025",
      category: "UI Systems",
      title: "Modular Grid Spec",
      summary:
        "Josef Müller-Brockmann inspired responsive grid tokens with fluid clamp typography, tabular numerals, and optical baseline rhythm.",
      metrics: [
        { label: "BREAKPOINTS", value: "3" },
        { label: "CLS", value: "0.00" },
        { label: "TOKENS", value: "32" },
      ],
      tags: ["CSS Grid", "oklch", "Typography", "Design Tokens"],
      highlights: [
        "Balanced whitespace ratios keep copy crisp across 360px phones and 5K displays.",
        "Automatic reduced-motion fallbacks preserve hierarchy without animation.",
        "Liquid-glass hairline borders tuned for both dark and glacier light themes.",
      ],
      url: "https://github.com",
    },
    {
      id: "ridge-atlas",
      year: "2024",
      category: "Tools",
      title: "Ridge Telemetry",
      summary:
        "Offline-first elevation and condition visualizer blending procedural mountain ridge profiles with clean daily trend charts.",
      metrics: [
        { label: "PEAK", value: "2,914m" },
        { label: "SERIES", value: "3" },
        { label: "OFFLINE", value: "100%" },
      ],
      tags: ["Data Viz", "Procedural Noise", "PWA", "Canvas"],
      highlights: [
        "Dual-mode ridge rendering: ambient background silhouette + interactive sparkline.",
        "Instant range switching across 7D, 30D, and 90D windows with KPI deltas.",
        "Self-contained dataset ready to swap with any live JSON endpoint.",
      ],
      url: "https://github.com",
    },
  ],

  notes: [
    {
      id: "particles-without-webgl",
      date: "2026-11-12",
      category: "Engineering",
      readTime: "4 min",
      title: "Why 2D Canvas Beats WebGL for Minimal Particle Typography",
      summary:
        "Skipping shader compilation and 400 KB of 3D dependencies while keeping crisp 60fps interaction on every device.",
      body: [
        "Most portfolios reach for Three.js before deciding whether the interaction truly needs a perspective camera, PBR materials, or custom fragment shaders. For crisp particle typography and geometric morphs, a typed-array 2D Canvas loop often feels sharper and loads instantly.",
        "By storing positions, velocities, and targets inside Float32Arrays, garbage collection pauses stay near zero. Drawing tiny rectangles with fillRect instead of hundreds of stroked arcs cuts per-frame raster cost dramatically on high-DPI Retina panels.",
        "The other win is reliability: no WebGL context loss on backgrounded tabs, predictable fallback behavior when prefers-reduced-motion is enabled, and clean CSS variable integration so switching themes immediately repaints every particle.",
      ],
    },
    {
      id: "oklch-dark-surfaces",
      date: "2026-09-28",
      category: "Design",
      readTime: "3 min",
      title: "Tuning Dark Surfaces & Hairline Glass With oklch",
      summary:
        "How perceptual lightness prevents muddy grays, harsh contrast jumps, and glowing borders across dark and light modes.",
      body: [
        "Pure #000 backgrounds paired with pure #fff text create halation on OLED displays. Nudging the surface slightly upward in perceptual lightness while softening body copy to around 72% lightness creates calm reading hierarchy without feeling dim.",
        "Liquid-glass pills work best when they stay quiet: a low-opacity tinted surface, a 1px translucent outer border, and a razor-thin inset top highlight that mimics directional light. If everything glows, nothing feels tactile.",
        "Always pair dark aesthetics with a genuine light theme. Testing contrast across both Void dark and Glacier light exposes weak borders, low-alpha labels, and lazy visual hierarchy immediately.",
      ],
    },
    {
      id: "web-audio-tactility",
      date: "2026-07-15",
      category: "Craft",
      readTime: "5 min",
      title: "Zero-Asset Audio Design Using the Web Audio API",
      summary:
        "Synthesizing subtle tuning sweeps, pink-tilted static, and responsive feedback with zero MP3 downloads.",
      body: [
        "Ambient audio should always be opt-in and muted on first load. When a visitor chooses to enable sound, procedural Web Audio synthesis delivers richer feedback than static audio clips because every station change can shift harmonic pitch and filter resonance dynamically.",
        "A tiny bandpass-filtered noise bed shaped through an exponential gain ramp mimics analog radio carrier static. Pairing that with an AnalyserNode lets your footer oscilloscope react truthfully to the exact audio leaving the speakers.",
        "Smooth gain ramping with setTargetAtTime avoids the clicks and pops that happen when abruptly starting or stopping oscillators.",
      ],
    },
    {
      id: "command-palettes",
      date: "2026-05-03",
      category: "UX",
      readTime: "3 min",
      title: "Creative Portfolios Still Need Boring Navigation",
      summary:
        "Why a command palette, clear section tabs, and hash deep links turn experimental art into a usable site.",
      body: [
        "Experimental sites look unforgettable in screenshots but sometimes trap visitors behind mystery gestures. Great interaction design combines wonder on the first frame with effortless wayfinding one second later.",
        "Pairing cinematic transitions with plain station tabs, arrow keys, URL hash routing (#work, #notes, #lab), and a Cmd+K command palette means recruiters, engineers, and designers all reach what they need immediately.",
      ],
    },
  ],

  resume: {
    summary:
      "Design engineer focused on high-craft web products, design systems, interactive data visualization, and creative front-end tooling.",
    experience: [
      {
        role: "Senior Design Engineer",
        company: "Your Studio / Company",
        period: "2024 — Present",
        points: [
          "Led architecture of the modular UI component library used across web and mobile apps.",
          "Shipped interactive analytics views and keyboard-first workflows reducing task time by 35%.",
          "Partnered across design and engineering to maintain 60fps interaction budgets and AA/AAA contrast.",
        ],
      },
      {
        role: "Product Engineer",
        company: "Previous Company",
        period: "2022 — 2024",
        points: [
          "Built developer documentation, interactive sandboxes, and real-time visualization dashboards.",
          "Standardized design tokens in CSS custom properties supporting multi-brand dark and light themes.",
        ],
      },
    ],
    skills: [
      "TypeScript",
      "JavaScript (ES Modules)",
      "React / Next.js",
      "HTML & Modern CSS (oklch / Grid)",
      "Canvas 2D & Physics",
      "Web Audio API",
      "SVG & Data Visualization",
      "Design Systems & Accessibility",
      "Performance Profiling",
    ],
    education: {
      degree: "B.S. in Computer Science / Design",
      school: "Your University",
      period: "2018 — 2022",
    },
  },

  telemetry: {
    title: "Signal & Elevation",
    metrics: [
      { label: "Frame Stability", value: "99.4%", note: "Steady 60fps target" },
      { label: "Peak Elevation", value: "2,914 m", note: "Ridge silhouette scale" },
      { label: "Particle Budget", value: "Adaptive", note: "Auto-tuned per viewport" },
      { label: "External Audio", value: "0 KB", note: "Pure Web Audio synth" },
    ],
    ranges: {
      "7D": {
        subtitle: "SIGNAL STRENGTH · LAST 7 DAYS",
        unit: "dBm",
        delta: "+4.2% vs prior week",
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        values: [64, 71, 68, 79, 84, 81, 91],
      },
      "30D": {
        subtitle: "ACTIVITY OUTPUT · LAST 30 DAYS",
        unit: "pts",
        delta: "+18.6% trend",
        labels: [
          "01", "03", "05", "07", "09", "11", "13", "15",
          "17", "19", "21", "23", "25", "27", "29",
        ],
        values: [42, 48, 45, 56, 61, 58, 67, 73, 69, 77, 74, 82, 86, 84, 93],
      },
      "90D": {
        subtitle: "ELEVATION PROFILE · SAMPLE TRAVERSE",
        unit: "m",
        delta: "+1,140m net climb",
        labels: [
          "W1", "W2", "W3", "W4", "W5", "W6",
          "W7", "W8", "W9", "W10", "W11", "W12",
        ],
        values: [1480, 1620, 1590, 1840, 2090, 1980, 2260, 2410, 2320, 2610, 2790, 2914],
      },
    },
  },

  socials: [
    { label: "GitHub", handle: "@Meyashjadhav", href: "https://github.com/Meyashjadhav" },
    { label: "X / Twitter", handle: "@yourhandle", href: "https://x.com" },
    { label: "LinkedIn", handle: "in/yourhandle", href: "https://linkedin.com" },
    { label: "Notes / Blog", handle: "articles", href: "#notes" },
  ],
};
