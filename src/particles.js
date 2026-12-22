/**
 * High-performance typed-array 2D Canvas particle engine.
 * Supports offscreen text morphing, 3D-projected shapes, alpine ridge silhouette,
 * spring-damper pointer physics, chromatic split, ambient stars, and cursor trail.
 */

function parseRgb(str, fallback) {
  const parts = (str || "").split(",").map((v) => Number(v.trim()));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return parts;
  }
  return fallback;
}

export class ParticleEngine {
  constructor(canvas, cursorCanvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });
    this.cursorCanvas = cursorCanvas;
    this.cursorCtx = cursorCanvas.getContext("2d", { alpha: true });

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.count = this._computeBudget();
    this.starCount = 110;

    this.px = new Float32Array(this.count);
    this.py = new Float32Array(this.count);
    this.vx = new Float32Array(this.count);
    this.vy = new Float32Array(this.count);
    this.tx = new Float32Array(this.count);
    this.ty = new Float32Array(this.count);
    this.tz = new Float32Array(this.count);
    this.seed = new Float32Array(this.count);

    this.sx = new Float32Array(this.starCount);
    this.sy = new Float32Array(this.starCount);
    this.sr = new Float32Array(this.starCount);
    this.sa = new Float32Array(this.starCount);

    this.trail = Array.from({ length: 18 }, () => ({ x: -200, y: -200, a: 0 }));

    this.params = {
      spring: 0.08,
      damping: 0.84,
      noise: 0.6,
      size: 1.8,
      chroma: 0.35,
      reducedMotion: false,
      particleCursor: true,
    };

    this.mode = "text";
    this.text = options.initialText || "SIGNAL";
    this.scattered = false;

    this.pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    this.palette = {
      primary: [244, 244, 247],
      secondary: [158, 178, 212],
      accent: [0, 212, 240],
      warm: [255, 62, 74],
    };

    this.time = 0;
    this.lastFrame = performance.now();
    this.fpsSamples = [];
    this.fps = 60;
    this._onFps = options.onFps || null;
    this._lastFpsEmit = 0;

    for (let i = 0; i < this.count; i++) {
      this.px[i] = Math.random() * this.width;
      this.py[i] = Math.random() * this.height;
      this.seed[i] = Math.random() * Math.PI * 2;
    }
    for (let i = 0; i < this.starCount; i++) {
      this.sx[i] = Math.random();
      this.sy[i] = Math.random();
      this.sr[i] = 0.5 + Math.random() * 1.1;
      this.sa[i] = 0.12 + Math.random() * 0.38;
    }

    this.sampleCanvas = document.createElement("canvas");
    this.sampleCtx = this.sampleCanvas.getContext("2d", { willReadFrequently: true });

    this.resize();
    this.syncPalette();
    this.setFormation(this.mode, this.text);
  }

  _computeBudget() {
    const area = window.innerWidth * window.innerHeight;
    if (window.innerWidth < 680) return 900;
    if (area > 1800000) return 2200;
    return 1650;
  }

  syncPalette() {
    const cs = getComputedStyle(document.documentElement);
    this.palette.primary = parseRgb(cs.getPropertyValue("--particle-primary"), [244, 244, 247]);
    this.palette.secondary = parseRgb(cs.getPropertyValue("--particle-secondary"), [158, 178, 212]);
    this.palette.accent = parseRgb(cs.getPropertyValue("--particle-accent"), [0, 212, 240]);
    this.palette.warm = parseRgb(cs.getPropertyValue("--particle-warm"), [255, 62, 74]);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.cursorCanvas.width = Math.floor(this.width * this.dpr);
    this.cursorCanvas.height = Math.floor(this.height * this.dpr);
    this.cursorCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (!this.scattered) {
      this.setFormation(this.mode, this.text);
    }
  }

  setPointer(x, y, active = true) {
    if (this.pointer.active) {
      this.pointer.vx = x - this.pointer.x;
      this.pointer.vy = y - this.pointer.y;
    }
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = active;
  }

  setFormation(mode, customText) {
    this.mode = mode;
    if (typeof customText === "string" && customText.trim()) {
      this.text = customText.trim().slice(0, 16);
    }
    this.scattered = false;

    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = mode === "text" ? Math.max(h * 0.28, 170) : h * 0.5;

    if (mode === "text") {
      this._assignTextTargets(this.text, cx, cy);
      return;
    }

    if (mode === "grid") {
      const cols = Math.ceil(Math.sqrt(this.count * (w / h)));
      const rows = Math.ceil(this.count / cols);
      const padX = w * 0.08;
      const padY = h * 0.14;
      const cellW = (w - padX * 2) / Math.max(cols - 1, 1);
      const cellH = (h - padY * 2) / Math.max(rows - 1, 1);
      for (let i = 0; i < this.count; i++) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        this.tx[i] = padX + c * cellW;
        this.ty[i] = padY + r * cellH;
        this.tz[i] = ((c + r) % 3) * 0.22;
      }
      return;
    }

    if (mode === "sphere") {
      const radius = Math.min(w, h) * (w < 900 ? 0.28 : 0.3);
      const offsetX = w > 900 ? cx - w * 0.16 : cx;
      const offsetY = w > 900 ? cy : h * 0.33;
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < this.count; i++) {
        const y = 1 - (i / (this.count - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = golden * i;
        this.tx[i] = offsetX + Math.cos(theta) * r * radius;
        this.ty[i] = offsetY + y * radius;
        this.tz[i] = (Math.sin(theta) * r + 1) * 0.5;
      }
      return;
    }

    if (mode === "helix") {
      const heightSpan = Math.min(h * 0.62, 460);
      const radius = Math.min(w, h) * 0.16;
      const offsetX = w > 900 ? cx - w * 0.16 : cx;
      for (let i = 0; i < this.count; i++) {
        const t = i / this.count;
        const strand = i % 2 === 0 ? 0 : Math.PI;
        const angle = t * Math.PI * 8 + strand;
        this.tx[i] = offsetX + Math.cos(angle) * radius;
        this.ty[i] = cy + (t - 0.5) * heightSpan;
        this.tz[i] = (Math.sin(angle) + 1) * 0.5;
      }
      return;
    }

    if (mode === "wave") {
      const cols = Math.floor(Math.sqrt(this.count * 1.9));
      const rows = Math.ceil(this.count / cols);
      const spanW = w * 0.88;
      const spanH = h * 0.44;
      for (let i = 0; i < this.count; i++) {
        const u = (i % cols) / Math.max(cols - 1, 1);
        const v = Math.floor(i / cols) / Math.max(rows - 1, 1);
        const x = (u - 0.5) * spanW;
        const y = (v - 0.5) * spanH + Math.sin(u * 10 + v * 5) * 42;
        this.tx[i] = cx + x;
        this.ty[i] = cy + y + 12;
        this.tz[i] = 0.5 + 0.5 * Math.cos(u * 8 + v * 4);
      }
      return;
    }

    if (mode === "spiral") {
      const maxR = Math.min(w, h) * 0.42;
      for (let i = 0; i < this.count; i++) {
        const t = i / this.count;
        const angle = t * Math.PI * 18;
        const radius = Math.sqrt(t) * maxR;
        this.tx[i] = cx + Math.cos(angle) * radius;
        this.ty[i] = cy + Math.sin(angle) * radius * 0.72;
        this.tz[i] = 1 - t * 0.6;
      }
      return;
    }

    if (mode === "ridge") {
      const layers = 6;
      const perLayer = Math.max(Math.floor(this.count / layers) - 1, 1);
      for (let i = 0; i < this.count; i++) {
        const layer = i % layers;
        const u = Math.min(Math.floor(i / layers) / perLayer, 1);
        const x = u * w;
        const base = h * (0.48 + layer * 0.082);
        const peak =
          Math.sin(u * 6.8 + layer * 0.9) * 58 +
          Math.sin(u * 15.3 + layer * 2.1) * 26 +
          Math.cos(u * 3.1 - layer * 0.4) * 44;
        const jitter = (this.seed[i] / (Math.PI * 2) - 0.5) * 14;
        this.tx[i] = x;
        this.ty[i] = base - Math.abs(peak) + jitter;
        this.tz[i] = 1 - layer / layers;
      }
    }
  }

  _assignTextTargets(label, cx, cy) {
    const sw = Math.min(Math.max(this.width, 640), 1400);
    const sh = 300;
    this.sampleCanvas.width = sw;
    this.sampleCanvas.height = sh;
    const sctx = this.sampleCtx;

    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#fff";
    sctx.textAlign = "center";
    sctx.textBaseline = "middle";

    const targetWidth = Math.min(this.width * 0.8, 920);
    let fontSize = Math.min(this.width * 0.16, 152);
    if (label.length > 8) fontSize *= 8 / label.length;
    fontSize = Math.max(fontSize, 46);
    sctx.font = `700 ${Math.round(fontSize)}px "Inter Tight", system-ui, sans-serif`;
    const measured = sctx.measureText(label).width;
    if (measured > targetWidth && measured > 0) {
      fontSize *= targetWidth / measured;
      sctx.font = `700 ${Math.round(fontSize)}px "Inter Tight", system-ui, sans-serif`;
    }

    sctx.fillText(label, sw * 0.5, sh * 0.5);

    const img = sctx.getImageData(0, 0, sw, sh).data;
    const pts = [];
    const step = this.width < 680 ? 5 : 4;
    for (let y = 0; y < sh; y += step) {
      for (let x = 0; x < sw; x += step) {
        const alpha = img[(y * sw + x) * 4 + 3];
        if (alpha > 140) {
          pts.push([x - sw * 0.5, y - sh * 0.5]);
        }
      }
    }

    if (pts.length === 0) {
      this.setFormation("spiral");
      return;
    }

    for (let i = 0; i < this.count; i++) {
      const p = pts[(i * 7 + (i % 13)) % pts.length];
      this.tx[i] = cx + p[0];
      this.ty[i] = cy + p[1];
      this.tz[i] = 0.45 + 0.55 * ((i % 17) / 16);
    }
  }

  burst(strength = 18) {
    const cx = this.width * 0.5;
    const cy = this.mode === "text" ? Math.max(this.height * 0.28, 170) : this.height * 0.5;
    for (let i = 0; i < this.count; i++) {
      const dx = this.px[i] - cx;
      const dy = this.py[i] - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const force = (strength * (0.4 + Math.random() * 0.8)) / (0.25 + dist * 0.008);
      this.vx[i] += (dx / dist) * force;
      this.vy[i] += (dy / dist) * force;
    }
  }

  toggleScatter() {
    this.scattered = !this.scattered;
    if (this.scattered) {
      for (let i = 0; i < this.count; i++) {
        this.tx[i] = Math.random() * this.width;
        this.ty[i] = Math.random() * this.height;
      }
    } else {
      this.setFormation(this.mode, this.text);
    }
    return this.scattered;
  }

  step(now) {
    const dtMs = Math.min(now - this.lastFrame, 50);
    this.lastFrame = now;
    const dt = dtMs / 16.67;
    this.time += dtMs * 0.001;

    if (dtMs > 0) {
      this.fpsSamples.push(1000 / dtMs);
      if (this.fpsSamples.length > 24) this.fpsSamples.shift();
      if (now - this._lastFpsEmit > 450) {
        let sum = 0;
        for (let i = 0; i < this.fpsSamples.length; i++) sum += this.fpsSamples[i];
        this.fps = Math.round(sum / this.fpsSamples.length);
        this._lastFpsEmit = now;
        if (this._onFps) this._onFps(this.fps, this.count, this.dpr);
      }
    }

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const [pr, pg, pb] = this.palette.primary;
    const [sr, sg, sb] = this.palette.secondary;
    const [ar, ag, ab] = this.palette.accent;
    const [wr, wg, wb] = this.palette.warm;

    ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, 0.25)`;
    for (let i = 0; i < this.starCount; i++) {
      const drift = this.params.reducedMotion ? 0 : Math.sin(this.time * 0.35 + i) * 6;
      const sx = this.sx[i] * this.width + drift;
      const sy = this.sy[i] * this.height;
      const twinkle = this.params.reducedMotion
        ? this.sa[i]
        : this.sa[i] * (0.65 + 0.35 * Math.sin(this.time * 1.4 + i * 1.9));
      ctx.globalAlpha = twinkle;
      ctx.fillRect(sx, sy, this.sr[i], this.sr[i]);
    }
    ctx.globalAlpha = 1;

    const spring = this.params.reducedMotion ? 0.2 : this.params.spring;
    const damping = this.params.damping;
    const noiseAmp = this.params.reducedMotion ? 0 : this.params.noise;
    const baseSize = this.params.size;
    const chroma = this.params.chroma;

    const ptrX = this.pointer.x;
    const ptrY = this.pointer.y;
    const ptrRadius = 118;
    const ptrRadiusSq = ptrRadius * ptrRadius;
    const t = this.time;

    const isRotating =
      (this.mode === "sphere" || this.mode === "helix") &&
      !this.scattered &&
      !this.params.reducedMotion;
    const rotShiftX = isRotating ? Math.sin(t * 0.7) * 14 : 0;

    for (let i = 0; i < this.count; i++) {
      let tx = this.tx[i];
      let ty = this.ty[i];

      if (noiseAmp > 0) {
        const s = this.seed[i];
        tx += Math.sin(t * 1.15 + s) * noiseAmp * 8 + rotShiftX * (this.tz[i] - 0.5);
        ty += Math.cos(t * 0.92 + s * 1.3) * noiseAmp * 8;
      }

      if (this.mode === "wave" && !this.scattered && !this.params.reducedMotion) {
        ty += Math.sin(t * 1.8 + tx * 0.012) * 18;
      }

      let vx = (this.vx[i] + (tx - this.px[i]) * spring * dt) * damping;
      let vy = (this.vy[i] + (ty - this.py[i]) * spring * dt) * damping;

      if (this.pointer.active) {
        const dx = this.px[i] - ptrX;
        const dy = this.py[i] - ptrY;
        const dSq = dx * dx + dy * dy;
        if (dSq > 0.01 && dSq < ptrRadiusSq) {
          const d = Math.sqrt(dSq);
          const falloff = (1 - d / ptrRadius) * 2.6;
          vx += (dx / d) * falloff * dt;
          vy += (dy / d) * falloff * dt;
        }
      }

      this.vx[i] = vx;
      this.vy[i] = vy;
      this.px[i] += vx * dt;
      this.py[i] += vy * dt;

      const x = this.px[i];
      const y = this.py[i];
      const speed = Math.abs(vx) + Math.abs(vy);
      const depth = this.tz[i];
      const sz = baseSize * (0.62 + depth * 0.65);
      const alpha = 0.28 + depth * 0.66;

      if (chroma > 0.05 && speed > 1.4 && i % 3 === 0) {
        const offset = Math.min(speed * 0.55 * chroma, 4.5);
        ctx.fillStyle = `rgba(${wr}, ${wg}, ${wb}, ${alpha * 0.42})`;
        ctx.fillRect(x - offset, y, sz, sz);
        ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${alpha * 0.42})`;
        ctx.fillRect(x + offset, y, sz, sz);
      }

      if (i % 9 === 0 && chroma > 0.2) {
        ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${alpha * 0.9})`;
      } else if (depth < 0.4) {
        ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${alpha})`;
      } else {
        ctx.fillStyle = `rgba(${pr}, ${pg}, ${pb}, ${alpha})`;
      }
      ctx.fillRect(x, y, sz, sz);
    }

    this.pointer.vx *= 0.85;
    this.pointer.vy *= 0.85;
    this._renderCursor();
  }

  _renderCursor() {
    const ctx = this.cursorCtx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.params.particleCursor || !this.pointer.active) return;

    const [pr, pg, pb] = this.palette.primary;
    const [ar, ag, ab] = this.palette.accent;

    for (let i = this.trail.length - 1; i > 0; i--) {
      this.trail[i].x = this.trail[i - 1].x;
      this.trail[i].y = this.trail[i - 1].y;
      this.trail[i].a = this.trail[i - 1].a * 0.86;
    }
    this.trail[0].x = this.pointer.x;
    this.trail[0].y = this.pointer.y;
    this.trail[0].a = 1;

    for (let i = this.trail.length - 1; i >= 1; i--) {
      const pt = this.trail[i];
      if (pt.a < 0.04) continue;
      const r = (1 - i / this.trail.length) * 3.2;
      ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${pt.a * 0.28})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, 0.72)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(this.pointer.x, this.pointer.y, 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(${pr}, ${pg}, ${pb}, 0.95)`;
    ctx.beginPath();
    ctx.arc(this.pointer.x, this.pointer.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
