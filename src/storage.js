/**
 * Local customization persistence + config.js / JSON exporter.
 */

const STORAGE_KEY = "personal-portfolio-overrides-v1";

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function loadConfig(defaultConfig) {
  const base = clone(defaultConfig);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return base;

    const scalarKeys = [
      "brand",
      "handle",
      "wordmark",
      "name",
      "role",
      "availability",
      "location",
      "email",
    ];
    for (const k of scalarKeys) {
      if (typeof saved[k] === "string" && saved[k].trim()) {
        base[k] = saved[k].trim();
      }
    }
    if (Array.isArray(saved.bio) && saved.bio.length > 0) {
      base.bio = saved.bio;
    }
    return base;
  } catch {
    return base;
  }
}

export function saveOverrides(overrides) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function clearOverrides() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function downloadTextFile(filename, content, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function generateConfigJs(config) {
  return `/**
 * Customized configuration exported from Personal Portfolio Live Customizer.
 * Replace src/config.js with this file to persist changes permanently.
 */

export const DEFAULT_CONFIG = ${JSON.stringify(config, null, 2)};
`;
}
