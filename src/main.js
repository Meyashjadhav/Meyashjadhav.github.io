import { DEFAULT_CONFIG } from "./config.js";
import {
  loadConfig,
  saveOverrides,
  clearOverrides,
  downloadTextFile,
  generateConfigJs,
} from "./storage.js";
import { SignalAudio } from "./audio.js";
import { ParticleEngine } from "./particles.js";
import { renderTelemetryChart } from "./chart.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

let config = loadConfig(DEFAULT_CONFIG);

const app = $("#app");
const audio = new SignalAudio();

const state = {
  stationIdx: 0,
  themeIdx: 0,
  activeWorkFilter: "All",
  activeNoteFilter: "All",
  activeRange: Object.keys(config.telemetry.ranges)[0],
  hudVisible: false,
  cmdSelected: 0,
  cmdMatches: [],
  labShape: "sphere",
  activeNote: null,
};

const particleEngine = new ParticleEngine(
  $("#particle-canvas"),
  $("#cursor-canvas"),
  {
    initialText: config.wordmark,
    onFps: (fps, count, dpr) => {
      $("#hud-fps").textContent = String(fps);
      $("#perf-fps").textContent = String(fps);
      $("#perf-pts").textContent = String(count);
      $("#perf-dpr").textContent = dpr.toFixed(1);
      $("#perf-aud").textContent = audio.getPeakDb();
    },
  }
);

const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
function syncReducedMotion() {
  particleEngine.params.reducedMotion = motionMq.matches;
  app.dataset.reducedMotion = String(motionMq.matches);
}
syncReducedMotion();
motionMq.addEventListener?.("change", syncReducedMotion);

/* --------------------------------------------------------------------------
   Toast
   -------------------------------------------------------------------------- */
let toastTimer = null;
function showToast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2200);
}

/* --------------------------------------------------------------------------
   Bio Helper
   -------------------------------------------------------------------------- */
function bioToPlainText(para) {
  return para.map((seg) => (seg.href ? seg.label : seg.text)).join("");
}

function hydrateIdentity() {
  document.title = `${config.name} — ${config.role}`;
  $("#brand-name").textContent = config.brand;
  $("#home-eyebrow").textContent = config.eyebrow;
  $("#home-headline").textContent = `${config.name} — ${config.role}`;
  $("#availability-text").textContent = config.availability;
  $("#location-readout").textContent = config.location;
  $("#footer-handle").textContent = config.handle;
  $("#contact-lead").textContent = config.contactLead;
  $("#contact-email").textContent = config.email;
  $("#telemetry-title").textContent = config.telemetry.title;

  const bioRoot = $("#home-bio");
  bioRoot.innerHTML = "";
  let wordIdx = 1;
  for (const para of config.bio) {
    const p = document.createElement("p");
    for (const seg of para) {
      if (seg.href) {
        const a = document.createElement("a");
        a.className = "tx-link";
        a.href = seg.href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        const tokens = seg.label.split(" ");
        tokens.forEach((tok, idx) => {
          const span = document.createElement("span");
          span.className = "tx-word";
          span.style.setProperty("--i", String(wordIdx++));
          span.textContent = tok;
          a.appendChild(span);
          if (idx < tokens.length - 1) a.appendChild(document.createTextNode(" "));
        });
        p.appendChild(a);
      } else {
        const parts = seg.text.split(/(\s+)/);
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            p.appendChild(document.createTextNode(part));
          } else {
            const span = document.createElement("span");
            span.className = "tx-word";
            span.style.setProperty("--i", String(wordIdx++));
            span.textContent = part;
            p.appendChild(span);
          }
        }
      }
    }
    bioRoot.appendChild(p);
  }

  const nav = $("#station-nav");
  const dots = $("#station-dots");
  nav.innerHTML = "";
  dots.innerHTML = "";
  config.stations.forEach((st, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tx-nav-item";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", idx === state.stationIdx ? "true" : "false");
    btn.dataset.stationIdx = String(idx);
    btn.innerHTML = `<span class="tx-nav-idx">${st.idx}</span><span>${st.label}</span>`;
    btn.addEventListener("click", () => goToStation(idx));
    nav.appendChild(btn);

    const dot = document.createElement("span");
    dot.className = "station-dot" + (idx === state.stationIdx ? " is-active" : "");
    dots.appendChild(dot);
  });

  const socialGrid = $("#social-grid");
  socialGrid.innerHTML = "";
  for (const s of config.socials) {
    const a = document.createElement("a");
    a.className = "social-link tx-glitch-hover";
    a.href = s.href;
    if (!s.href.startsWith("#")) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    } else {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const target = s.href.slice(1);
        const idx = config.stations.findIndex((st) => st.id === target);
        if (idx >= 0) goToStation(idx);
      });
    }
    a.innerHTML = `<strong>${s.label}</strong><span>${s.handle} ↗</span>`;
    socialGrid.appendChild(a);
  }

  const strip = $("#metrics-strip");
  strip.innerHTML = "";
  for (const m of config.telemetry.metrics) {
    const div = document.createElement("div");
    div.className = "metric-tile";
    div.innerHTML = `
      <div class="metric-label font-mono">${m.label}</div>
      <div class="metric-value">${m.value}</div>
      <div class="metric-note">${m.note}</div>
    `;
    strip.appendChild(div);
  }

  renderResume();
}

/* --------------------------------------------------------------------------
   Station Router + Hash Sync
   -------------------------------------------------------------------------- */
function goToStation(index, { syncHash = true, sound = true } = {}) {
  const total = config.stations.length;
  const nextIdx = ((index % total) + total) % total;
  state.stationIdx = nextIdx;
  const station = config.stations[nextIdx];

  $$(".station").forEach((el) => {
    const active = el.dataset.station === station.id;
    el.hidden = !active;
    if (active) {
      el.dataset.revealed = "false";
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.dataset.revealed = "true";
        });
      });
    } else {
      el.dataset.revealed = "false";
    }
  });

  $$(".tx-nav-item").forEach((btn, idx) => {
    btn.setAttribute("aria-selected", idx === nextIdx ? "true" : "false");
  });
  $$(".station-dot").forEach((dot, idx) => {
    dot.classList.toggle("is-active", idx === nextIdx);
  });
  $("#freq-pill .freq-val").textContent = station.freq;

  if (station.id === "lab") {
    $$(".shape-row .chip").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.shape === state.labShape);
    });
    particleEngine.setFormation(state.labShape, $("#morph-input").value.trim() || config.wordmark);
  } else {
    particleEngine.setFormation(station.mode, config.wordmark);
  }

  if (syncHash) {
    history.replaceState(null, "", `#${station.id}`);
  }
  if (sound) {
    audio.playTune(nextIdx);
  }
  $("#station-stage").scrollTop = 0;
}

/* --------------------------------------------------------------------------
   02: Work Grid & Drawer
   -------------------------------------------------------------------------- */
function renderWork() {
  const categories = ["All", ...new Set(config.projects.map((p) => p.category))];
  const filterRow = $("#work-filters");
  filterRow.innerHTML = "";
  for (const cat of categories) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = cat;
    btn.setAttribute("aria-pressed", String(state.activeWorkFilter === cat));
    btn.addEventListener("click", () => {
      state.activeWorkFilter = cat;
      audio.playTick();
      renderWork();
    });
    filterRow.appendChild(btn);
  }

  const grid = $("#work-grid");
  grid.innerHTML = "";
  const items =
    state.activeWorkFilter === "All"
      ? config.projects
      : config.projects.filter((p) => p.category === state.activeWorkFilter);

  for (const proj of items) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "work-card tx-glitch-hover";
    card.innerHTML = `
      <div class="work-card-top font-mono">
        <span>${proj.category}</span>
        <span>${proj.year}</span>
      </div>
      <h3 class="work-card-title">${proj.title}</h3>
      <p class="work-card-desc">${proj.summary}</p>
      <div class="tag-row">
        ${proj.tags.slice(0, 3).map((t) => `<span class="tag">${t}</span>`).join("")}
      </div>
      <div class="work-card-foot font-mono">
        <span>${proj.metrics[0].label}: ${proj.metrics[0].value}</span>
        <span>Inspect ↗</span>
      </div>
    `;
    card.addEventListener("click", () => openProjectDialog(proj));
    grid.appendChild(card);
  }
}

function openProjectDialog(proj) {
  audio.playTick();
  $("#proj-meta").textContent = `${proj.year} · ${proj.category}`;
  $("#proj-title").textContent = proj.title;
  $("#proj-summary").textContent = proj.summary;
  $("#proj-link").href = proj.url;
  $("#proj-metrics").innerHTML = proj.metrics
    .map((m) => `<div class="proj-metric"><strong>${m.value}</strong><span>${m.label}</span></div>`)
    .join("");
  $("#proj-tags").innerHTML = proj.tags.map((t) => `<span class="tag">${t}</span>`).join("");
  $("#proj-highlights").innerHTML = proj.highlights.map((h) => `<li>${h}</li>`).join("");

  const dlg = $("#project-dialog");
  if (!dlg.open) dlg.showModal();
}

/* --------------------------------------------------------------------------
   03: Notes & Article Reader
   -------------------------------------------------------------------------- */
function renderNotes() {
  const categories = ["All", ...new Set(config.notes.map((n) => n.category))];
  const filterRow = $("#notes-filters");
  filterRow.innerHTML = "";
  for (const cat of categories) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = cat;
    btn.setAttribute("aria-pressed", String(state.activeNoteFilter === cat));
    btn.addEventListener("click", () => {
      state.activeNoteFilter = cat;
      audio.playTick();
      renderNotes();
    });
    filterRow.appendChild(btn);
  }

  const list = $("#notes-list");
  list.innerHTML = "";
  const items =
    state.activeNoteFilter === "All"
      ? config.notes
      : config.notes.filter((n) => n.category === state.activeNoteFilter);

  for (const note of items) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "note-row tx-glitch-hover";
    row.innerHTML = `
      <span class="note-row-date font-mono">${note.date}</span>
      <div>
        <h3 class="note-row-title">${note.title}</h3>
        <p class="note-row-summary">${note.summary}</p>
      </div>
      <span class="note-row-meta font-mono">${note.category} · ${note.readTime} →</span>
    `;
    row.addEventListener("click", () => openNoteDialog(note));
    list.appendChild(row);
  }
}

function openNoteDialog(note) {
  audio.playTick();
  state.activeNote = note;
  $("#note-modal-meta").textContent = `${note.date} · ${note.category} · ${note.readTime}`;
  $("#note-modal-title").textContent = note.title;
  $("#note-modal-summary").textContent = note.summary;
  $("#note-modal-body").innerHTML = note.body.map((p) => `<p>${p}</p>`).join("");
  const dlg = $("#note-dialog");
  if (!dlg.open) dlg.showModal();
}

/* --------------------------------------------------------------------------
   04: Particle Lab
   -------------------------------------------------------------------------- */
function initLabControls() {
  const shapeBtns = $$(".shape-row .chip");
  const syncShapeChips = () => {
    shapeBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.shape === state.labShape));
  };
  syncShapeChips();

  shapeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.labShape = btn.dataset.shape;
      syncShapeChips();
      audio.playTick();
      const custom = $("#morph-input").value.trim() || config.wordmark;
      particleEngine.setFormation(state.labShape, custom);
    });
  });

  $("#morph-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = $("#morph-input").value.trim();
    if (!val) return;
    state.labShape = "text";
    syncShapeChips();
    particleEngine.setFormation("text", val.toUpperCase());
    particleEngine.burst(7);
    audio.playTune(3);
    showToast(`Morphed carrier → "${val.toUpperCase()}"`);
  });

  const bindRange = (id, outId, key, format) => {
    const input = $(id);
    const out = $(outId);
    input.addEventListener("input", () => {
      const val = Number(input.value);
      particleEngine.params[key] = val;
      out.textContent = format(val);
    });
  };
  bindRange("#ctrl-spring", "#val-spring", "spring", (v) => v.toFixed(2));
  bindRange("#ctrl-noise", "#val-noise", "noise", (v) => v.toFixed(2));
  bindRange("#ctrl-size", "#val-size", "size", (v) => v.toFixed(1));
  bindRange("#ctrl-chroma", "#val-chroma", "chroma", (v) => v.toFixed(2));

  $("#burst-btn").addEventListener("click", () => {
    particleEngine.burst(22);
    audio.playTick();
  });

  $("#scatter-btn").addEventListener("click", (e) => {
    const scattered = particleEngine.toggleScatter();
    e.currentTarget.textContent = scattered ? "Reassemble" : "Scatter";
    audio.playTick();
  });

  $("#reset-lab-btn").addEventListener("click", () => {
    particleEngine.params.spring = 0.08;
    particleEngine.params.noise = 0.6;
    particleEngine.params.size = 1.8;
    particleEngine.params.chroma = 0.35;
    $("#ctrl-spring").value = "0.08";
    $("#val-spring").textContent = "0.08";
    $("#ctrl-noise").value = "0.60";
    $("#val-noise").textContent = "0.60";
    $("#ctrl-size").value = "1.8";
    $("#val-size").textContent = "1.8";
    $("#ctrl-chroma").value = "0.35";
    $("#val-chroma").textContent = "0.35";
    state.labShape = "sphere";
    syncShapeChips();
    particleEngine.setFormation("sphere");
    audio.playTick();
    showToast("Tuning reset");
  });
}

/* --------------------------------------------------------------------------
   05: Telemetry Chart
   -------------------------------------------------------------------------- */
function renderTelemetry() {
  const rangesEl = $("#chart-ranges");
  rangesEl.innerHTML = "";
  for (const key of Object.keys(config.telemetry.ranges)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = key;
    btn.setAttribute("aria-pressed", String(state.activeRange === key));
    btn.addEventListener("click", () => {
      state.activeRange = key;
      audio.playTick();
      renderTelemetry();
    });
    rangesEl.appendChild(btn);
  }

  const series = config.telemetry.ranges[state.activeRange];
  const latest = series.values[series.values.length - 1];
  $("#chart-subtitle").textContent = series.subtitle;
  $("#chart-kpi").textContent = `${latest.toLocaleString()} ${series.unit}`;
  $("#chart-delta").textContent = series.delta;
  $("#chart-hover-readout").textContent = "Hover to inspect";

  renderTelemetryChart($("#telemetry-chart"), series, (point) => {
    if (!point) {
      $("#chart-hover-readout").textContent = "Hover to inspect";
      $("#chart-kpi").textContent = `${latest.toLocaleString()} ${series.unit}`;
      return;
    }
    $("#chart-hover-readout").textContent = `${point.label} · ${point.v.toLocaleString()} ${series.unit}`;
    $("#chart-kpi").textContent = `${point.v.toLocaleString()} ${series.unit}`;
  });
}

/* --------------------------------------------------------------------------
   Resume Dialog (Printable PDF)
   -------------------------------------------------------------------------- */
function renderResume() {
  const r = config.resume;
  const el = $("#resume-content");
  el.innerHTML = `
    <div class="resume-head">
      <div>
        <h3 id="resume-name">${config.name}</h3>
        <p>${config.role} · ${config.location}</p>
      </div>
      <div class="font-mono muted-xs" style="text-align:right">
        <div>${config.email}</div>
        <div>${config.handle}</div>
      </div>
    </div>

    <div class="resume-block">
      <h4>SUMMARY</h4>
      <p class="proj-summary">${r.summary}</p>
    </div>

    <div class="resume-block">
      <h4>EXPERIENCE</h4>
      ${r.experience
        .map(
          (exp) => `
        <div class="resume-role">
          <div class="resume-role-head">
            <span>${exp.role} — ${exp.company}</span>
            <span class="resume-role-meta">${exp.period}</span>
          </div>
          <ul>${exp.points.map((pt) => `<li>${pt}</li>`).join("")}</ul>
        </div>
      `
        )
        .join("")}
    </div>

    <div class="resume-block">
      <h4>SKILLS</h4>
      <div class="tag-row">${r.skills.map((s) => `<span class="tag">${s}</span>`).join("")}</div>
    </div>

    <div class="resume-block">
      <h4>EDUCATION</h4>
      <div class="resume-role-head">
        <span>${r.education.degree} — ${r.education.school}</span>
        <span class="resume-role-meta">${r.education.period}</span>
      </div>
    </div>
  `;
}

function openResume() {
  audio.playTick();
  renderResume();
  const dlg = $("#resume-dialog");
  if (!dlg.open) dlg.showModal();
}

/* --------------------------------------------------------------------------
   Live Profile Customizer (E)
   -------------------------------------------------------------------------- */
function openEditor() {
  audio.playTick();
  $("#ed-name").value = config.name;
  $("#ed-role").value = config.role;
  $("#ed-brand").value = config.brand;
  $("#ed-wordmark").value = config.wordmark;
  $("#ed-handle").value = config.handle;
  $("#ed-email").value = config.email;
  $("#ed-location").value = config.location;
  $("#ed-availability").value = config.availability;
  $("#ed-bio1").value = config.bio[0] ? bioToPlainText(config.bio[0]) : "";
  $("#ed-bio2").value = config.bio[1] ? bioToPlainText(config.bio[1]) : "";
  const dlg = $("#editor-dialog");
  if (!dlg.open) dlg.showModal();
}

function initEditor() {
  $("#editor-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const bio = [];
    const b1 = $("#ed-bio1").value.trim();
    const b2 = $("#ed-bio2").value.trim();
    if (b1) bio.push([{ text: b1 }]);
    if (b2) bio.push([{ text: b2 }]);

    const overrides = {
      name: $("#ed-name").value.trim() || config.name,
      role: $("#ed-role").value.trim() || config.role,
      brand: $("#ed-brand").value.trim() || config.brand,
      wordmark: ($("#ed-wordmark").value.trim() || config.wordmark).slice(0, 16),
      handle: $("#ed-handle").value.trim() || config.handle,
      email: $("#ed-email").value.trim() || config.email,
      location: $("#ed-location").value.trim() || config.location,
      availability: $("#ed-availability").value.trim() || config.availability,
      bio: bio.length ? bio : config.bio,
    };

    Object.assign(config, overrides);
    saveOverrides(overrides);
    hydrateIdentity();
    if (config.stations[state.stationIdx].id === "home") {
      particleEngine.setFormation("text", config.wordmark);
      particleEngine.burst(10);
      const homeEl = $('.station[data-station="home"]');
      homeEl.dataset.revealed = "true";
    }
    $("#editor-dialog").close();
    audio.playTune(0);
    showToast("Profile updated & saved locally");
  });

  $("#export-config-js-btn").addEventListener("click", () => {
    downloadTextFile("config.js", generateConfigJs(config), "text/javascript");
    showToast("Downloaded config.js");
  });

  $("#reset-profile-btn").addEventListener("click", () => {
    clearOverrides();
    config = loadConfig(DEFAULT_CONFIG);
    hydrateIdentity();
    if (config.stations[state.stationIdx].id === "home") {
      particleEngine.setFormation("text", config.wordmark);
      $('.station[data-station="home"]').dataset.revealed = "true";
    }
    $("#editor-dialog").close();
    showToast("Reset to default config");
  });
}

/* --------------------------------------------------------------------------
   Contact Form
   -------------------------------------------------------------------------- */
function initContactForm() {
  const buildText = () => {
    const name = $("#msg-name").value.trim();
    const email = $("#msg-email").value.trim();
    const message = $("#msg-body").value.trim();
    return { name, email, message };
  };

  $("#contact-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const { name, email, message } = buildText();
    if (!name || !email || !message) {
      showToast("Please fill in name, email, and message");
      return;
    }
    const subject = encodeURIComponent(`Portfolio inquiry from ${name}`);
    const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    window.location.href = `mailto:${config.email}?subject=${subject}&body=${body}`;
    showToast("Opening your mail app…");
  });

  $("#copy-msg-btn").addEventListener("click", async () => {
    const { name, email, message } = buildText();
    if (!message) {
      showToast("Write a message first");
      return;
    }
    const formatted = `To: ${config.email}\nFrom: ${name || "Visitor"} <${email || "n/a"}>\n\n${message}`;
    try {
      await navigator.clipboard.writeText(formatted);
      showToast("Copied formatted message");
    } catch {
      showToast("Copy blocked by browser");
    }
  });
}

/* --------------------------------------------------------------------------
   Toggles
   -------------------------------------------------------------------------- */
function cycleTheme(targetName) {
  if (targetName) {
    const found = config.themes.indexOf(targetName);
    state.themeIdx = found >= 0 ? found : 0;
  } else {
    state.themeIdx = (state.themeIdx + 1) % config.themes.length;
  }
  const theme = config.themes[state.themeIdx];
  document.documentElement.dataset.theme = theme;
  particleEngine.syncPalette();
  audio.playTick();
  showToast(`Theme: ${theme}`);
}

async function toggleSound() {
  const on = await audio.toggle();
  $("#sound-btn").setAttribute("aria-pressed", String(on));
  $("#sound-wave-off").toggleAttribute("hidden", on);
  $("#sound-wave-on").toggleAttribute("hidden", !on);
  showToast(on ? "Carrier audio ON" : "Carrier audio MUTED");
}

function toggleCursor() {
  const next = !particleEngine.params.particleCursor;
  particleEngine.params.particleCursor = next;
  app.dataset.cursor = next ? "particle" : "native";
  $("#cursor-toggle-btn").setAttribute("aria-pressed", String(next));
  showToast(next ? "Particle cursor ON" : "Native cursor ON");
}

function toggleHud() {
  state.hudVisible = !state.hudVisible;
  $("#perf-hud").hidden = !state.hudVisible;
  audio.playTick();
}

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(config.email);
    showToast(`Copied ${config.email}`);
  } catch {
    showToast(config.email);
  }
  audio.playTick();
}

/* --------------------------------------------------------------------------
   Command Palette
   -------------------------------------------------------------------------- */
function getCommands() {
  const stationCmds = config.stations.map((st, idx) => ({
    label: `Go to ${st.label}`,
    hint: `${st.idx} · ${st.freq} MHz`,
    run: () => goToStation(idx),
  }));
  const themeCmds = config.themes.map((t) => ({
    label: `Switch theme → ${t}`,
    hint: "Theme",
    run: () => cycleTheme(t),
  }));
  return [
    ...stationCmds,
    { label: "Customize profile live", hint: "E", run: openEditor },
    { label: "View printable resume / PDF", hint: "R", run: openResume },
    ...themeCmds,
    { label: "Toggle synthesized audio", hint: "M", run: toggleSound },
    { label: "Toggle particle cursor", hint: "C", run: toggleCursor },
    { label: "Toggle live performance HUD", hint: "F", run: toggleHud },
    { label: "Trigger shockwave burst", hint: "FX", run: () => particleEngine.burst(22) },
    { label: "Copy email address", hint: config.email, run: copyEmail },
    {
      label: "Export profile JSON",
      hint: "Download",
      run: () => {
        downloadTextFile("personal-portfolio.json", JSON.stringify(config, null, 2), "application/json");
        showToast("Exported personal-portfolio.json");
      },
    },
  ];
}

function openPalette() {
  const dlg = $("#cmd-dialog");
  const input = $("#cmd-input");
  input.value = "";
  state.cmdSelected = 0;
  renderPaletteList("");
  if (!dlg.open) dlg.showModal();
  input.focus();
}

function renderPaletteList(query) {
  const q = query.trim().toLowerCase();
  const matches = getCommands().filter(
    (c) => !q || c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
  );
  if (q && query.trim().length <= 16) {
    matches.push({
      label: `Morph particles → "${query.trim().toUpperCase()}"`,
      hint: "Lab",
      run: () => {
        state.labShape = "text";
        $("#morph-input").value = query.trim().toUpperCase();
        const labIdx = config.stations.findIndex((s) => s.id === "lab");
        goToStation(labIdx >= 0 ? labIdx : 3);
        particleEngine.setFormation("text", query.trim().toUpperCase());
        particleEngine.burst(8);
      },
    });
  }
  state.cmdMatches = matches;
  if (state.cmdSelected >= matches.length) state.cmdSelected = 0;

  const list = $("#cmd-list");
  list.innerHTML = "";
  matches.forEach((cmd, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cmd-item" + (idx === state.cmdSelected ? " is-selected" : "");
    btn.setAttribute("role", "option");
    btn.innerHTML = `<span>${cmd.label}</span><small>${cmd.hint}</small>`;
    btn.addEventListener("click", () => {
      $("#cmd-dialog").close();
      cmd.run();
    });
    list.appendChild(btn);
  });
}

/* --------------------------------------------------------------------------
   Footer Waveform
   -------------------------------------------------------------------------- */
const waveCanvas = $("#wave-canvas");
const waveCtx = waveCanvas.getContext("2d");

function drawWaveform(timeSec) {
  const w = waveCanvas.width;
  const h = waveCanvas.height;
  waveCtx.clearRect(0, 0, w, h);
  const samples = audio.getWaveform(timeSec);
  const stroke = getComputedStyle(document.documentElement).getPropertyValue("--fg").trim() || "#f4f4f5";
  waveCtx.strokeStyle = stroke;
  waveCtx.globalAlpha = audio.enabled ? 0.92 : 0.48;
  waveCtx.lineWidth = 2;
  waveCtx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const x = (i / (samples.length - 1)) * w;
    const v = (samples[i] - 128) / 128;
    const y = h * 0.5 + v * (h * 0.44);
    if (i === 0) waveCtx.moveTo(x, y);
    else waveCtx.lineTo(x, y);
  }
  waveCtx.stroke();
  waveCtx.globalAlpha = 1;
}

/* --------------------------------------------------------------------------
   Events & Gestures
   -------------------------------------------------------------------------- */
function bindEvents() {
  window.addEventListener("resize", () => particleEngine.resize());
  window.addEventListener("pointermove", (e) => particleEngine.setPointer(e.clientX, e.clientY, true));
  window.addEventListener("pointerleave", () => particleEngine.setPointer(-9999, -9999, false));

  $("#brand-btn").addEventListener("click", () => goToStation(0));
  $("#edit-btn").addEventListener("click", openEditor);
  $("#contact-edit-btn").addEventListener("click", openEditor);
  $("#home-resume-btn").addEventListener("click", openResume);
  $("#contact-resume-btn").addEventListener("click", openResume);
  $("#print-resume-btn").addEventListener("click", () => window.print());
  $("#sound-btn").addEventListener("click", toggleSound);
  $("#theme-btn").addEventListener("click", () => cycleTheme());
  $("#palette-btn").addEventListener("click", openPalette);
  $("#prev-btn").addEventListener("click", () => goToStation(state.stationIdx - 1));
  $("#next-btn").addEventListener("click", () => goToStation(state.stationIdx + 1));
  $("#hud-toggle-btn").addEventListener("click", toggleHud);
  $("#cursor-toggle-btn").addEventListener("click", toggleCursor);
  $("#copy-email-btn").addEventListener("click", copyEmail);
  $("#download-config-btn").addEventListener("click", () => {
    downloadTextFile("personal-portfolio.json", JSON.stringify(config, null, 2), "application/json");
    showToast("Exported personal-portfolio.json");
  });
  $("#home-replay-btn").addEventListener("click", () => {
    particleEngine.burst(18);
    audio.playTick();
  });

  $("#copy-note-btn").addEventListener("click", async () => {
    if (!state.activeNote) return;
    const text = `${state.activeNote.title}\n\n${state.activeNote.body.join("\n\n")}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied note text");
    } catch {
      showToast("Copy blocked by browser");
    }
  });

  $$("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = config.stations.findIndex((s) => s.id === btn.dataset.go);
      if (idx >= 0) goToStation(idx);
    });
  });

  $$("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.close)?.close();
    });
  });

  $$("dialog").forEach((dlg) => {
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  const cmdInput = $("#cmd-input");
  cmdInput.addEventListener("input", () => {
    state.cmdSelected = 0;
    renderPaletteList(cmdInput.value);
  });
  cmdInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      state.cmdSelected = (state.cmdSelected + 1) % Math.max(state.cmdMatches.length, 1);
      renderPaletteList(cmdInput.value);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      state.cmdSelected =
        (state.cmdSelected - 1 + Math.max(state.cmdMatches.length, 1)) %
        Math.max(state.cmdMatches.length, 1);
      renderPaletteList(cmdInput.value);
    } else if (e.key === "Enter" && state.cmdMatches[state.cmdSelected]) {
      e.preventDefault();
      const chosen = state.cmdMatches[state.cmdSelected];
      $("#cmd-dialog").close();
      chosen.run();
    }
  });

  // Gentle mobile horizontal swipe between stations
  let touchStartX = null;
  let touchStartY = null;
  $("#station-stage").addEventListener(
    "touchstart",
    (e) => {
      if (e.target.closest("input, textarea, .chart-wrap")) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );
  $("#station-stage").addEventListener(
    "touchend",
    (e) => {
      if (touchStartX === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        goToStation(dx < 0 ? state.stationIdx + 1 : state.stationIdx - 1);
      }
    },
    { passive: true }
  );

  // Global keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      const dlg = $("#cmd-dialog");
      if (dlg.open) dlg.close();
      else openPalette();
      return;
    }

    const anyModalOpen = $$("dialog").some((d) => d.open);
    const tag = document.activeElement?.tagName;
    if (anyModalOpen || tag === "INPUT" || tag === "TEXTAREA") return;

    const k = e.key.toLowerCase();
    if (e.key === "ArrowRight" || e.key === "]") {
      goToStation(state.stationIdx + 1);
    } else if (e.key === "ArrowLeft" || e.key === "[") {
      goToStation(state.stationIdx - 1);
    } else if (e.key >= "1" && e.key <= String(config.stations.length)) {
      goToStation(Number(e.key) - 1);
    } else if (k === "m") {
      toggleSound();
    } else if (k === "t") {
      cycleTheme();
    } else if (k === "c") {
      toggleCursor();
    } else if (k === "f") {
      toggleHud();
    } else if (k === "e") {
      openEditor();
    } else if (k === "r") {
      openResume();
    }
  });

  const tickClock = () => {
    $("#local-clock").textContent = new Date().toISOString().slice(11, 19) + " UTC";
  };
  tickClock();
  setInterval(tickClock, 1000);
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */
hydrateIdentity();
renderWork();
renderNotes();
renderTelemetry();
initLabControls();
initEditor();
initContactForm();
bindEvents();

const initHash = location.hash.replace("#", "").toLowerCase();
const initIdx = config.stations.findIndex((s) => s.id === initHash);
goToStation(initIdx >= 0 ? initIdx : 0, { syncHash: false, sound: false });

function loop(now) {
  particleEngine.step(now);
  drawWaveform(now * 0.001);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
