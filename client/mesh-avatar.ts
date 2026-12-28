// Mesh Foundry avatars as inline SVGs. Seeded by the workspace id, each avatar picks one of two
// fields (Drift or Facet), a four-stop duotone palette, a flow and an arbitrary Lucide icon,
// then renders the field as 18 vertical gradient strips with the icon in the palette's dark
// end colour. That keeps the Mesh Foundry look at 32 px without images or canvas, and works
// with Paseo's inline SVG icons on every platform. The shared core lives in
// shared/mesh-foundry.ts and is generated into mesh-foundry/core.js for the lab.
import type { PluginSvgIcon } from "@getpaseo/plugin/client";
import { buildParams, clamp, hashSeed, iconColor, litColor, type Rgb } from "../shared/mesh-foundry";

const SIZE = 32;
const COLUMNS = 18;
const STOPS = 8;
const ICON_RATIO = 0.5;
const ICON_STROKE = 2.2;
const CACHE_LIMIT = 256;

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

  const iconScale = (SIZE * ICON_RATIO) / 24;
  const iconOffset = (SIZE - 24 * iconScale) / 2;
  const iconPaths = params.icon.paths.map((path) => `<path d="${path}"/>`).join("");
  const icon = `<g transform="translate(${fmt(iconOffset)} ${fmt(iconOffset)}) scale(${fmt(iconScale)})" fill="none" stroke="${toHex(iconColor(params))}" stroke-width="${ICON_STROKE}" stroke-linecap="round" stroke-linejoin="round">${iconPaths}</g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><defs>${defs.join("")}</defs>${rects.join("")}${icon}</svg>`;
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
  const entry = { svg, icon: { svg } };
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
