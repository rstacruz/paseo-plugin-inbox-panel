// Shared palettes, Orbital scene list, seeded random and SVG helpers.

const PALETTES = [
  { name: "Midnight",     bg: "#121830", body: "#5b7dfa", shade: "#3c58ca", deep: "#232f80", light: "#bfd0ff", ink: "#090f24", accent: "#ffd166", accent2: "#ff8fb3", dark: true },
  { name: "Violet Night", bg: "#21163b", body: "#a57bf2", shade: "#7c53ce", deep: "#4b2e88", light: "#e0ccff", ink: "#120a26", accent: "#ffd166", accent2: "#67e0c8", dark: true },
  { name: "Deep Sea",     bg: "#0e2333", body: "#3fa8d8", shade: "#2679aa", deep: "#15496c", light: "#b5e7fb", ink: "#051622", accent: "#ffd166", accent2: "#ff92b2", dark: true },
  { name: "Forest Night", bg: "#10261f", body: "#4cc49a", shade: "#2e9a79", deep: "#1a5d4c", light: "#b9f2dd", ink: "#071713", accent: "#ffd166", accent2: "#ff8fa3", dark: true },
  { name: "Ember",        bg: "#2a1518", body: "#f47b60", shade: "#c9523d", deep: "#7e3126", light: "#ffc7b9", ink: "#17090b", accent: "#ffe066", accent2: "#7fd8ca", dark: true },
  { name: "Plum Night",   bg: "#28162b", body: "#e676b0", shade: "#b84b89", deep: "#782e5a", light: "#ffc5e0", ink: "#160a15", accent: "#ffe066", accent2: "#76d7d0", dark: true },
  { name: "Nebula",       bg: "#1b1030", body: "#35c4dd", shade: "#1f90a8", deep: "#11586a", light: "#b9f3ff", ink: "#070c18", accent: "#ffd166", accent2: "#ff86b3", dark: true },
  { name: "Cinder",       bg: "#181214", body: "#ff7459", shade: "#d14933", deep: "#7f2519", light: "#ffc5b8", ink: "#0f0809", accent: "#ffd166", accent2: "#72ccff", dark: true },
  { name: "Sunburst",     bg: "#1b1208", body: "#ffb23f", shade: "#d47e1f", deep: "#7d480f", light: "#ffe4b0", ink: "#120a03", accent: "#ff6f59", accent2: "#5fd7e8", dark: true },
  { name: "Orchid",       bg: "#1b1026", body: "#df7be8", shade: "#b14cbe", deep: "#6d2c79", light: "#f4c8f8", ink: "#0f0815", accent: "#ffd166", accent2: "#65e0cf", dark: true },
  { name: "Meadow Night", bg: "#111d12", body: "#8fd15a", shade: "#629c36", deep: "#36581d", light: "#d4f2b3", ink: "#0a1108", accent: "#ffd166", accent2: "#ff96b5", dark: true },
  { name: "Glacier",      bg: "#0b1a24", body: "#86dbff", shade: "#47a9d8", deep: "#246187", light: "#d7f2ff", ink: "#05121b", accent: "#ffd166", accent2: "#ff8fb3", dark: true }
];

const ORBITAL_VARIANTS = [
  { id: "ringed",  name: "Ringed",  blurb: "Big planet with a seeded ring" },
  { id: "binary",  name: "Binary",  blurb: "Giant planet and a ringed companion" },
  { id: "comet",   name: "Comet",   blurb: "Soft streak of stardust" },
  { id: "galaxy",  name: "Galaxy",  blurb: "Swirling spiral with a bright core" },
  { id: "banded",  name: "Banded",  blurb: "Gas giant with soft drifting stripes" },
  { id: "terra",   name: "Terra",   blurb: "Little living world with clouds" },
  { id: "eclipse", name: "Eclipse", blurb: "Dark planet with a glowing rim" },
  { id: "aurora",  name: "Aurora",  blurb: "Ribbons of light across a world" }
];

const SHAPES = [
  { id: "circle",  label: "Circle",  rx: 60 },
  { id: "rounded", label: "Rounded", rx: 26 },
  { id: "square",  label: "Square",  rx: 8 }
];

let uid = 0;

function ri(r, min, max) {
  return Math.floor(r() * (max - min + 1)) + min;
}

function pick(r, items) {
  return items[Math.floor(r() * items.length)];
}

function rn(v) {
  return Math.round(v * 10) / 10;
}

function hexToRgb(hex) {
  const raw = String(hex).replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16)
  ];
}

function mixHex(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const mix = A.map((value, index) => Math.max(0, Math.min(255, Math.round(value + (B[index] - value) * t))));
  return `#${mix.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed) {
  let a = hashSeed(seed) || 1;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paletteForSeed(seed) {
  const rng = makeRng(`${seed || "seed"}::palette`);
  return PALETTES[Math.floor(rng() * PALETTES.length)] || PALETTES[0];
}

function orbitalVariantForSeed(seed) {
  const rng = makeRng(`${seed || "seed"}|orbital`);
  return ORBITAL_VARIANTS[Math.floor(rng() * ORBITAL_VARIANTS.length)] || ORBITAL_VARIANTS[0];
}

function pts(list) {
  return list.map(([x, y]) => `${rn(x)},${rn(y)}`).join(" ");
}

function poly(points, fill, attrs = "") {
  return `<polygon points="${pts(points)}" fill="${fill}" ${attrs}/>`;
}

function stroked(color, width = 2) {
  return `stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;
}

function line(x1, y1, x2, y2, color, width = 2, opacity = 1) {
  return `<line x1="${rn(x1)}" y1="${rn(y1)}" x2="${rn(x2)}" y2="${rn(y2)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;
}

function pathLine(points, color, width = 1.5, opacity = 1) {
  const d = points.map(([x, y], i) => `${i ? "L" : "M"}${rn(x)} ${rn(y)}`).join(" ");
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
}

function circle(cx, cy, r, fill, attrs = "") {
  return `<circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(r)}" fill="${fill}" ${attrs}/>`;
}

function ellipse(cx, cy, rx, ry, fill, attrs = "") {
  return `<ellipse cx="${rn(cx)}" cy="${rn(cy)}" rx="${rn(rx)}" ry="${rn(ry)}" fill="${fill}" ${attrs}/>`;
}

function sparkle(cx, cy, size, color, opacity = 1) {
  const k = size * 0.3;
  return `<path d="M${rn(cx)} ${rn(cy - size)} L${rn(cx + k)} ${rn(cy - k)} L${rn(cx + size)} ${rn(cy)} L${rn(cx + k)} ${rn(cy + k)} L${rn(cx)} ${rn(cy + size)} L${rn(cx - k)} ${rn(cy + k)} L${rn(cx - size)} ${rn(cy)} L${rn(cx - k)} ${rn(cy - k)} Z" fill="${color}" opacity="${opacity}"/>`;
}

function shrinkPoly(points, factor) {
  const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  return points.map(([x, y]) => [cx + (x - cx) * factor, cy + (y - cy) * factor]);
}

function rotPoint(x, y, cx, cy, deg) {
  const a = (deg * Math.PI) / 180;
  const dx = x - cx;
  const dy = y - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
}

function ellipsePoint(cx, cy, rx, ry, angle, tilt) {
  return rotPoint(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry, cx, cy, tilt);
}

function ellipsePath(cx, cy, rx, ry, tilt, a0, a1) {
  const steps = Math.max(18, Math.ceil(Math.abs(a1 - a0) / 0.16));
  const parts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const [x, y] = ellipsePoint(cx, cy, rx, ry, a, tilt);
    parts.push(`${i ? "L" : "M"}${rn(x)} ${rn(y)}`);
  }
  if (Math.abs(Math.abs(a1 - a0) - Math.PI * 2) < 0.01) parts.push("Z");
  return parts.join(" ");
}

function renderAvatar(opts) {
  const seed = opts.seed || "seed";
  const palette = opts.palette || paletteForSeed(seed);
  const variant = opts.orbitalVariant
    ? ORBITAL_VARIANTS.find((item) => item.id === opts.orbitalVariant) || orbitalVariantForSeed(seed)
    : orbitalVariantForSeed(seed);
  const rng = makeRng(seed);
  const inner = drawOrbital(palette, rng, { ...opts, orbitalVariant: variant.id });
  const shape = SHAPES.find((item) => item.id === opts.shape) || SHAPES[0];
  const clip = `clip-${++uid}`;
  const dims = opts.size ? `width="${opts.size}" height="${opts.size}"` : `width="100%" height="100%"`;
  const aria = opts.decorative ? `aria-hidden="true"` : `role="img" aria-label="Orbital ${variant.name} avatar"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" ${dims} ${aria}>` +
    `<defs><clipPath id="${clip}"><rect x="0" y="0" width="120" height="120" rx="${shape.rx}"/></clipPath></defs>` +
    `<g clip-path="url(#${clip})"><rect width="120" height="120" fill="${palette.bg}"/>${inner}</g></svg>`;
}
