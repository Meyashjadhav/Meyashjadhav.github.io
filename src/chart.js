/**
 * Interactive smooth SVG area/line chart with hover crosshair,
 * crisp dot indicator, and tabular readout callbacks.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function buildSmoothPath(points) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) * 0.5;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function renderTelemetryChart(container, series, onHover) {
  container.innerHTML = "";
  const w = 820;
  const h = 240;
  const pad = { top: 20, right: 16, bottom: 28, left: 48 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const vals = series.values;
  const labels = series.labels;
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const span = Math.max(maxVal - minVal, 1);
  const yMin = minVal - span * 0.14;
  const yMax = maxVal + span * 0.12;

  const points = vals.map((v, i) => ({
    x: pad.left + (i / Math.max(vals.length - 1, 1)) * plotW,
    y: pad.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH,
    v,
    label: labels[i],
  }));

  const svg = el("svg", {
    viewBox: `0 0 ${w} ${h}`,
    class: "chart-svg",
    role: "img",
    "aria-label": `${series.subtitle} interactive chart`,
  });

  const defs = el("defs");
  const gradId = `chart-grad-${Math.random().toString(36).slice(2, 7)}`;
  const grad = el("linearGradient", { id: gradId, x1: "0", x2: "0", y1: "0", y2: "1" });
  grad.appendChild(el("stop", { offset: "0%", "stop-color": "var(--chart-line)", "stop-opacity": "0.26" }));
  grad.appendChild(el("stop", { offset: "100%", "stop-color": "var(--chart-line)", "stop-opacity": "0.0" }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  const ticks = 4;
  for (let i = 0; i <= ticks; i++) {
    const t = i / ticks;
    const y = pad.top + plotH * (1 - t);
    const val = Math.round(yMin + (yMax - yMin) * t);
    svg.appendChild(
      el("line", {
        x1: pad.left,
        x2: w - pad.right,
        y1: y,
        y2: y,
        stroke: "var(--border)",
        "stroke-dasharray": i === 0 ? "none" : "3 5",
      })
    );
    const txt = el("text", {
      x: pad.left - 10,
      y: y + 3.5,
      "text-anchor": "end",
      class: "chart-axis-text",
    });
    txt.textContent = String(val);
    svg.appendChild(txt);
  }

  const stride = Math.max(1, Math.ceil(labels.length / 8));
  points.forEach((p, i) => {
    if (i % stride !== 0 && i !== points.length - 1) return;
    const txt = el("text", {
      x: p.x,
      y: h - 6,
      "text-anchor": "middle",
      class: "chart-axis-text",
    });
    txt.textContent = p.label;
    svg.appendChild(txt);
  });

  const lineD = buildSmoothPath(points);
  const areaD = `${lineD} L ${points[points.length - 1].x} ${pad.top + plotH} L ${points[0].x} ${pad.top + plotH} Z`;

  svg.appendChild(el("path", { d: areaD, fill: `url(#${gradId})` }));
  svg.appendChild(
    el("path", {
      d: lineD,
      fill: "none",
      stroke: "var(--chart-line)",
      "stroke-width": "2.2",
      "stroke-linecap": "round",
    })
  );

  points.forEach((p) => {
    svg.appendChild(
      el("circle", {
        cx: p.x,
        cy: p.y,
        r: "2.5",
        fill: "var(--bg)",
        stroke: "var(--chart-line)",
        "stroke-width": "1.5",
        opacity: "0.65",
      })
    );
  });

  const crosshair = el("line", {
    x1: 0,
    x2: 0,
    y1: pad.top,
    y2: pad.top + plotH,
    stroke: "var(--border-strong)",
    "stroke-dasharray": "2 4",
    opacity: "0",
  });
  const activeDot = el("circle", {
    cx: 0,
    cy: 0,
    r: "5.5",
    fill: "var(--accent)",
    stroke: "var(--bg)",
    "stroke-width": "2",
    opacity: "0",
  });
  svg.appendChild(crosshair);
  svg.appendChild(activeDot);

  const hit = el("rect", {
    x: pad.left,
    y: pad.top,
    width: plotW,
    height: plotH,
    fill: "transparent",
    style: "cursor: crosshair",
  });

  function updateHover(clientX) {
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * w;
    let nearest = points[0];
    let bestDist = Infinity;
    for (const p of points) {
      const d = Math.abs(p.x - relX);
      if (d < bestDist) {
        bestDist = d;
        nearest = p;
      }
    }
    crosshair.setAttribute("x1", nearest.x);
    crosshair.setAttribute("x2", nearest.x);
    crosshair.setAttribute("opacity", "1");
    activeDot.setAttribute("cx", nearest.x);
    activeDot.setAttribute("cy", nearest.y);
    activeDot.setAttribute("opacity", "1");
    if (onHover) onHover(nearest);
  }

  function clearHover() {
    crosshair.setAttribute("opacity", "0");
    activeDot.setAttribute("opacity", "0");
    if (onHover) onHover(null);
  }

  hit.addEventListener("pointermove", (e) => updateHover(e.clientX));
  hit.addEventListener("pointerdown", (e) => updateHover(e.clientX));
  hit.addEventListener("pointerleave", clearHover);
  svg.appendChild(hit);

  container.appendChild(svg);
}
