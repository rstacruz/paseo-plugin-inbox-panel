// Mesh Foundry avatars as tiny inline SVGs. Seeded by the workspace id, each avatar picks one of
// three fields (Drift, Fold, Facet), a five-stop palette and a flow, then renders the field as 18
// vertical gradient strips. That keeps the exact Mesh Foundry look at 32 px without images or
// canvas, and works with Paseo's inline SVG icons on every platform.
// Palettes, seeds and flow follow Mesh Foundry (artefact-lab).
import type { PluginSvgIcon } from "@getpaseo/plugin/client";

const TAU = Math.PI * 2;
const SIZE = 32;
const COLUMNS = 18;
const STOPS = 8;
const CACHE_LIMIT = 256;

type Rgb = [number, number, number];

interface Palette {
  name: string;
  stops: readonly string[];
  rgb: readonly Rgb[];
}

interface Field {
  id: "drift" | "fold" | "facet";
  name: string;
}

interface Params {
  field: Field;
  palette: Palette;
  angle: number;
  p1: number;
  p2: number;
  p3: number;
  f1: number;
  f2: number;
  amp: number;
  shift: number;
  flip: number;
  cycles: number;
  ridgePhase: number;
  sharp: number;
  focusX: number;
  focusY: number;
  nodes?: Rgb[];
}

const FIELDS: readonly Field[] = [
  { id: "drift", name: "Drift" },
  { id: "fold", name: "Fold" },
  { id: "facet", name: "Facet" },
];

// Five stops each: muted and desaturated tones alongside richer colour.
const PALETTES: readonly Palette[] = [
  { name: "Afterglow", stops: ["#3d3446", "#8c6372", "#e08a78", "#f3b587", "#e9d4be"] },
  { name: "Lagoon", stops: ["#2e3b44", "#4d6b7b", "#1f9a9f", "#9ac5b9", "#cfd9c6"] },
  { name: "Iris", stops: ["#37364d", "#6b62a0", "#7e6ad4", "#bfa4d8", "#e7c8d8"] },
  { name: "Solar", stops: ["#462f45", "#985764", "#e37260", "#f0ab7d", "#ecd7b7"] },
  { name: "Forest", stops: ["#2f3d3a", "#4f6e62", "#2c9764", "#9cc0a0", "#d8dcba"] },
  { name: "Monsoon", stops: ["#2f3a52", "#4e66a0", "#4b8ed6", "#98c4e4", "#c9e2dc"] },
  { name: "Ember", stops: ["#3b333c", "#754f5c", "#c7695f", "#e99b78", "#efd0ae"] },
  { name: "Orchid", stops: ["#3a354d", "#6d5d8c", "#8c5ac9", "#cf95b8", "#edc6b7"] },
  { name: "Glacier", stops: ["#2f3f58", "#5b7596", "#4d9bd7", "#b7dce6", "#d9cfe0"] },
  { name: "Clay", stops: ["#493b41", "#8b605a", "#d58661", "#dfbf97", "#b6c3a6"] },
  { name: "Ultraviolet", stops: ["#2e3049", "#5c5a8f", "#6d52d2", "#b08cd9", "#d9a9d0"] },
  { name: "Sakura", stops: ["#493842", "#8a6574", "#d18d9d", "#efb4b2", "#f2d5c1"] },
].map((palette) => ({ ...palette, rgb: palette.stops.map(hexToRgb) }));

function hexToRgb(hex: string): Rgb {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function hashSeed(text: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: string) {
  let a = hashSeed(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value;
}

function mixColor(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function sampleStops(rgb: readonly Rgb[], t: number): Rgb {
  const value = clamp(t, 0, 1);
  const scaled = value * (rgb.length - 1);
  const index = Math.min(rgb.length - 2, Math.floor(scaled));
  const u = scaled - index;
  const f = u * u * (3 - 2 * u);
  const a = rgb[index]!;
  const b = rgb[index + 1]!;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

function fieldForSeed(seed: string) {
  return FIELDS[Math.floor(makeRng(`${seed}::field`)() * FIELDS.length)]!;
}

function paletteForSeed(seed: string) {
  return PALETTES[Math.floor(makeRng(`${seed}::palette`)() * PALETTES.length)]!;
}

function buildParams(seed: string) {
  const field = fieldForSeed(seed);
  const palette = paletteForSeed(seed);
  const rng = makeRng(`${seed}::params::${field.id}`);

  const params: Params = {
    field,
    palette,
    angle: rng() * TAU,
    p1: rng() * TAU,
    p2: rng() * TAU,
    p3: rng() * TAU,
    f1: 0.42 + rng() * 0.3,
    f2: 0.4 + rng() * 0.3,
    amp: 0.06 + rng() * 0.07,
    shift: rng(),
    flip: rng() < 0.5 ? -1 : 1,
    cycles: 0.92 + rng() * 0.14,
    ridgePhase: rng(),
    sharp: rng() < 0.5 ? 0 : 0.55 + rng() * 0.45,
    focusX: 0.3 + rng() * 0.4,
    focusY: 0.3 + rng() * 0.4,
  };

  if (field.id === "facet") params.nodes = buildFacetNodes(palette.rgb, params);
  return params;
}

function buildFacetNodes(rgb: readonly Rgb[], params: Params) {
  const angle = params.angle * 0.3;
  const ax = Math.cos(angle);
  const ay = Math.sin(angle);
  const sharp = params.sharp;
  const nodes = new Array<Rgb>(9);

  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 3; i++) {
      const x = i / 2 - 0.5;
      const y = j / 2 - 0.5;
      let d = x * ax + y * ay;
      if (params.flip < 0) d = -d;
      const wave = Math.sin(TAU * (x * 0.5 - y * 0.4) + params.p1);
      let t = 0.5 + d * (0.95 + sharp * 0.25) + 0.08 * wave;

      if (sharp > 0) {
        const ridge = Math.cos(TAU * (x * 0.36 + y * 0.56) + params.p2);
        const ripple = Math.sin(TAU * (x * 0.66 - y * 0.28) + params.p3);
        t = 0.5 + (t - 0.5) * (1 + sharp * 0.45) + sharp * (0.23 * ridge + 0.15 * ripple);
      }

      nodes[j * 3 + i] = sampleStops(rgb, clamp(t, 0, 1));
    }
  }
  return nodes;
}

function warp(params: Params, u: number, v: number): [number, number] {
  const ca = Math.cos(params.angle);
  const sa = Math.sin(params.angle);
  const x = (u - 0.5) * ca - (v - 0.5) * sa + 0.5;
  const y = (u - 0.5) * sa + (v - 0.5) * ca + 0.5;
  const wx =
    x + params.amp * Math.sin(TAU * (y * params.f1) + params.p1) + params.amp * 0.4 * Math.cos(TAU * (x * params.f2) + params.p2);
  const wy =
    y + params.amp * Math.cos(TAU * (x * params.f1) + params.p2) + params.amp * 0.4 * Math.sin(TAU * (y * params.f2) + params.p3);
  return [wx, wy];
}

function colorAt(params: Params, u: number, v: number) {
  const rgb = params.palette.rgb;
  const [wx, wy] = warp(params, u, v);

  if (params.field.id === "drift") {
    const t1 =
      0.5 +
      0.44 *
        Math.sin(TAU * (wx * 0.62 + wy * 0.42 + params.shift * 0.2) + params.p1 + 0.24 * Math.sin(TAU * (wy * 0.5) + params.p2));
    const t2 =
      0.5 +
      0.4 * Math.sin(TAU * (-wx * 0.34 + wy * 0.6 + params.shift * 0.15) + params.p3 + 0.2 * Math.cos(TAU * (wx * 0.45) + params.p1));
    const softWeight = clamp(0.18 + 0.16 * Math.sin(TAU * (wx * 0.45 + wy * 0.38) + params.p2), 0, 0.42);
    if (params.sharp === 0) return mixColor(sampleStops(rgb, t1), sampleStops(rgb, t2), softWeight);

    const seam = Math.sin(TAU * (wx * 0.55 - wy * 0.36 + params.ridgePhase) + 0.35 * Math.sin(TAU * wy * params.f2 + params.p3));
    const gate = 0.5 + 0.5 * Math.tanh(seam * (1.5 + params.sharp * 3.5));
    const crispWeight = 0.03 + gate * 0.68;
    const weight = softWeight + params.sharp * (crispWeight - softWeight);
    return mixColor(sampleStops(rgb, t1), sampleStops(rgb, t2), clamp(weight, 0, 0.71));
  }

  if (params.field.id === "fold") {
    const ax = Math.cos(params.angle * 0.35);
    const ay = Math.sin(params.angle * 0.35);
    const norm = 0.5 * (Math.abs(ax) + Math.abs(ay));
    const d = ((wx - 0.5) * ax + (wy - 0.5) * ay) / (2 * norm);
    const s = clamp(0.5 + d, 0, 1);
    const phase = (s - 0.5) * params.cycles + 0.5 + 0.09 * Math.sin(TAU * wy * params.f2 + params.p1);
    const soft = 0.5 + 0.5 * Math.cos(TAU * phase);
    if (params.sharp === 0) return sampleStops(rgb, soft);

    const frac = phase - Math.floor(phase);
    const crease = Math.abs(2 * frac - 1);
    const wave = soft + params.sharp * 0.78 * (crease - soft);
    const t = clamp(0.5 + (wave - 0.5) * (1 + params.sharp * 0.75), 0, 1);
    return sampleStops(rgb, t);
  }

  // facet: 3×3 control points, bilinear planes (triangulated when sharp)
  const z = 0.06;
  let x = clamp((wx - z) / (1 - 2 * z), 0, 1);
  let y = clamp((wy - z) / (1 - 2 * z), 0, 1);
  if (params.sharp > 0) {
    const dx = x - params.focusX;
    const dy = y - params.focusY;
    const d = Math.hypot(dx, dy);
    if (d > 1e-4) {
      const pinched = Math.pow(d, 1 / (1 + params.sharp * 0.75));
      const scale = (d + params.sharp * (pinched - d)) / d;
      x = clamp(params.focusX + dx * scale, 0, 1);
      y = clamp(params.focusY + dy * scale, 0, 1);
    }
  }
  const gx = x * 2;
  const gy = y * 2;
  const ix = Math.min(1, Math.floor(gx));
  const iy = Math.min(1, Math.floor(gy));
  const fx = gx - ix;
  const fy = gy - iy;
  const i00 = iy * 3 + ix;
  const i10 = i00 + 1;
  const i01 = i00 + 3;
  const i11 = i01 + 1;
  const nodes = params.nodes!;
  const top = mixColor(nodes[i00]!, nodes[i10]!, fx);
  const bottom = mixColor(nodes[i01]!, nodes[i11]!, fx);
  const soft = mixColor(top, bottom, fy);
  if (params.sharp === 0) return soft;

  let a: Rgb;
  let b: Rgb;
  let c: Rgb;
  let wa: number;
  let wb: number;
  let wc: number;
  if (fx >= fy) {
    a = nodes[i00]!;
    b = nodes[i10]!;
    c = nodes[i11]!;
    wa = 1 - fx;
    wb = fx - fy;
    wc = fy;
  } else {
    a = nodes[i00]!;
    b = nodes[i01]!;
    c = nodes[i11]!;
    wa = 1 - fy;
    wb = fy - fx;
    wc = fx;
  }
  return mixColor(soft, [a[0] * wa + b[0] * wb + c[0] * wc, a[1] * wa + b[1] * wb + c[1] * wc, a[2] * wa + b[2] * wb + c[2] * wc], params.sharp);
}

/** Mirrors Mesh Foundry's drawLighting: a soft white highlight and a diagonal dark falloff. */
function litColor(params: Params, u: number, v: number): Rgb {
  const rgb = colorAt(params, u, v);
  const hx = 0.22 + 0.26 * params.shift;
  const hy = 0.18 + 0.22 * (0.5 + 0.5 * Math.cos(params.p1));
  const rr = Math.hypot(u - hx, v - hy) / 0.78;
  let white = 0;
  if (rr <= 0.45) white = 0.16 + (0.035 - 0.16) * (rr / 0.45);
  else if (rr < 1) white = 0.035 * (1 - (rr - 0.45) / 0.55);
  white = clamp(white, 0, 1);
  let r = rgb[0] * (1 - white) + 255 * white;
  let g = rgb[1] * (1 - white) + 255 * white;
  let b = rgb[2] * (1 - white) + 255 * white;

  const t = (u + v) / 2;
  const black = clamp(t <= 0.72 ? (0.025 * t) / 0.72 : 0.025 + ((0.18 - 0.025) * (t - 0.72)) / 0.28, 0, 1);
  r *= 1 - black;
  g *= 1 - black;
  b *= 1 - black;
  return [r, g, b];
}

/** Short #rgb when the hex pairs allow it, else #rrggbb. */
function toHex(rgb: Rgb) {
  const [r, g, b] = rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0"));
  return "#" + (r[0] === r[1] && g[0] === g[1] && b[0] === b[1] ? r[0] + g[0] + b[0] : r + g + b);
}

function fmt(value: number) {
  return Number(value.toFixed(3)).toString();
}

function stripSvg(seed: string, id: string) {
  const params = buildParams(seed);
  const width = SIZE / COLUMNS;
  const defs: string[] = [];
  const rects: string[] = [];

  for (let i = 0; i < COLUMNS; i++) {
    const x = (i + 0.5) / COLUMNS;
    const stops: string[] = [];
    for (let j = 0; j < STOPS; j++) {
      const y = j / (STOPS - 1);
      stops.push(`<stop offset="${fmt(y)}" stop-color="${toHex(litColor(params, x, y))}"/>`);
    }
    defs.push(`<linearGradient id="${id}c${i}" x1="0" y1="0" x2="0" y2="1">${stops.join("")}</linearGradient>`);
    rects.push(
      `<rect x="${fmt((i * SIZE) / COLUMNS - 0.15)}" y="0" width="${fmt(width + 0.3)}" height="${SIZE}" fill="url(#${id}c${i})"/>`,
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><defs>${defs.join("")}</defs>${rects.join("")}</svg>`;
}

interface AvatarEntry {
  svg: string;
  icon: PluginSvgIcon;
}

const CACHE = new Map<string, AvatarEntry>();

function avatarEntry(rawSeed: string | null | undefined) {
  const seed = String(rawSeed || "seed");
  const existing = CACHE.get(seed);
  if (existing) {
    CACHE.delete(seed);
    CACHE.set(seed, existing);
    return existing;
  }
  const svg = stripSvg(seed, `ma${hashSeed(seed).toString(36)}_`);
  const entry: AvatarEntry = { svg, icon: { svg } };
  CACHE.set(seed, entry);
  if (CACHE.size > CACHE_LIMIT) {
    const oldest = CACHE.keys().next().value;
    if (oldest != null) CACHE.delete(oldest);
  }
  return entry;
}

/** Deterministic inline SVG for a workspace seed. */
export function meshAvatarSvg(seed: string | null | undefined) {
  return avatarEntry(seed).svg;
}

/** Cached `{ svg }` icon object for Paseo's `<Icon icon={...} />`. */
export function meshAvatarIcon(seed: string | null | undefined) {
  return avatarEntry(seed).icon;
}
