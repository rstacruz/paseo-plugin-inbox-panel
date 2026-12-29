// Procedural mesh-gradient avatars. Every seed picks a field, a palette and a flow.

const TAU = Math.PI * 2;

const SHAPES = [
  { id: "rounded", label: "Rounded" },
  { id: "circle", label: "Circle" },
  { id: "square", label: "Square" }
];

const FIELDS = [
  { id: "drift", name: "Drift" },
  { id: "fold", name: "Fold" },
  { id: "facet", name: "Facet" }
];

// Five stops each: muted and desaturated tones alongside richer colour.
// Every palette spans at least analogous hues; no monochrome ramps.
const PALETTES = [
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
  { name: "Sakura", stops: ["#493842", "#8a6574", "#d18d9d", "#efb4b2", "#f2d5c1"] }
].map((palette) => ({
  ...palette,
  rgb: palette.stops.map(hexToRgb)
}));

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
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

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function mixColor(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}

function sampleStops(rgb, t) {
  const value = clamp(t, 0, 1);
  const scaled = value * (rgb.length - 1);
  const index = Math.min(rgb.length - 2, Math.floor(scaled));
  const f = smooth(scaled - index);
  const a = rgb[index];
  const b = rgb[index + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

function fieldForSeed(seed) {
  const rng = makeRng(`${seed}::field`);
  return FIELDS[Math.floor(rng() * FIELDS.length)];
}

function paletteForSeed(seed) {
  const rng = makeRng(`${seed}::palette`);
  return PALETTES[Math.floor(rng() * PALETTES.length)];
}

function describeSeed(seed) {
  return { field: fieldForSeed(seed), palette: paletteForSeed(seed) };
}

function buildParams(seed) {
  const field = fieldForSeed(seed);
  const palette = paletteForSeed(seed);
  const rng = makeRng(`${seed}::params::${field.id}`);

  const params = {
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
    focusY: 0.3 + rng() * 0.4
  };

  if (field.id === "facet") params.nodes = buildFacetNodes(palette.rgb, params);

  return params;
}

function buildFacetNodes(rgb, params) {
  const angle = params.angle * 0.3;
  const ax = Math.cos(angle);
  const ay = Math.sin(angle);
  const sharp = params.sharp;
  const nodes = new Array(9);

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

function warp(params, u, v) {
  const ca = Math.cos(params.angle);
  const sa = Math.sin(params.angle);
  const x = (u - 0.5) * ca - (v - 0.5) * sa + 0.5;
  const y = (u - 0.5) * sa + (v - 0.5) * ca + 0.5;
  const wx =
    x +
    params.amp * Math.sin(TAU * (y * params.f1) + params.p1) +
    params.amp * 0.4 * Math.cos(TAU * (x * params.f2) + params.p2);
  const wy =
    y +
    params.amp * Math.cos(TAU * (x * params.f1) + params.p2) +
    params.amp * 0.4 * Math.sin(TAU * (y * params.f2) + params.p3);
  return [wx, wy];
}

function colorAt(params, u, v) {
  const rgb = params.palette.rgb;
  const [wx, wy] = warp(params, u, v);

  if (params.field.id === "drift") {
    const t1 =
      0.5 +
      0.44 *
        Math.sin(
          TAU * (wx * 0.62 + wy * 0.42 + params.shift * 0.2) +
            params.p1 +
            0.24 * Math.sin(TAU * (wy * 0.5) + params.p2)
        );
    const t2 =
      0.5 +
      0.4 *
        Math.sin(
          TAU * (-wx * 0.34 + wy * 0.6 + params.shift * 0.15) +
            params.p3 +
            0.2 * Math.cos(TAU * (wx * 0.45) + params.p1)
        );
    const softWeight = clamp(0.18 + 0.16 * Math.sin(TAU * (wx * 0.45 + wy * 0.38) + params.p2), 0, 0.42);
    if (params.sharp === 0) return mixColor(sampleStops(rgb, t1), sampleStops(rgb, t2), softWeight);

    const seam = Math.sin(
      TAU * (wx * 0.55 - wy * 0.36 + params.ridgePhase) +
        0.35 * Math.sin(TAU * wy * params.f2 + params.p3)
    );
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
  const nodes = params.nodes;
  const top = mixColor(nodes[i00], nodes[i10], fx);
  const bottom = mixColor(nodes[i01], nodes[i11], fx);
  const soft = mixColor(top, bottom, fy);
  if (params.sharp === 0) return soft;

  let a; let b; let c; let wa; let wb; let wc;
  if (fx >= fy) {
    a = nodes[i00]; b = nodes[i10]; c = nodes[i11];
    wa = 1 - fx; wb = fx - fy; wc = fy;
  } else {
    a = nodes[i00]; b = nodes[i01]; c = nodes[i11];
    wa = 1 - fy; wb = fy - fx; wc = fx;
  }
  const crisp = [
    a[0] * wa + b[0] * wb + c[0] * wc,
    a[1] * wa + b[1] * wb + c[1] * wc,
    a[2] * wa + b[2] * wb + c[2] * wc
  ];
  return mixColor(soft, crisp, params.sharp);
}

function traceRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function traceShape(ctx, size, shape) {
  const pad = size * 0.025;
  const inner = size - pad * 2;
  ctx.beginPath();
  if (shape === "circle") {
    ctx.arc(size / 2, size / 2, inner / 2, 0, TAU);
  } else if (shape === "square") {
    traceRoundedRect(ctx, pad, pad, inner, inner, size * 0.06);
  } else {
    traceRoundedRect(ctx, pad, pad, inner, inner, size * 0.25);
  }
}

function drawLighting(ctx, size, params) {
  const hx = (0.22 + 0.26 * params.shift) * size;
  const hy = (0.18 + 0.22 * (0.5 + 0.5 * Math.cos(params.p1))) * size;

  let gradient = ctx.createRadialGradient(hx, hy, 0, hx, hy, size * 0.78);
  gradient.addColorStop(0, "rgba(255,255,255,0.16)");
  gradient.addColorStop(0.45, "rgba(255,255,255,0.035)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(0.72, "rgba(0,0,0,0.025)");
  gradient.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
}

function drawGrain(ctx, size, seed) {
  const tile = document.createElement("canvas");
  tile.width = 128;
  tile.height = 128;
  const tileCtx = tile.getContext("2d");
  const image = tileCtx.createImageData(128, 128);
  const data = image.data;
  const rng = makeRng(`${seed}::grain`);

  for (let i = 0; i < 128 * 128; i++) {
    const value = 128 + Math.floor(rng() * 128);
    const offset = i * 4;
    data[offset] = value;
    data[offset + 1] = value;
    data[offset + 2] = value;
    data[offset + 3] = Math.floor(rng() * 10);
  }

  tileCtx.putImageData(image, 0, 0);

  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = 0.38;
  ctx.fillStyle = ctx.createPattern(tile, "repeat");
  ctx.fillRect(0, 0, size, size);
  ctx.restore();
}

function renderAvatar(canvas, options) {
  const seed = String((options && options.seed) || "seed");
  const shape = (options && options.shape) || "rounded";
  const size = (options && options.size) || 720;
  const fieldRes = (options && options.fieldRes) || (size <= 260 ? 112 : size <= 700 ? 288 : 512);
  const params = buildParams(seed);

  const fieldCanvas = document.createElement("canvas");
  fieldCanvas.width = fieldRes;
  fieldCanvas.height = fieldRes;
  const fieldCtx = fieldCanvas.getContext("2d");
  const image = fieldCtx.createImageData(fieldRes, fieldRes);
  const data = image.data;
  let offset = 0;

  for (let y = 0; y < fieldRes; y++) {
    const v = (y + 0.5) / fieldRes;
    for (let x = 0; x < fieldRes; x++) {
      const u = (x + 0.5) / fieldRes;
      const color = colorAt(params, u, v);
      data[offset] = clamp(color[0], 0, 255);
      data[offset + 1] = clamp(color[1], 0, 255);
      data[offset + 2] = clamp(color[2], 0, 255);
      data[offset + 3] = 255;
      offset += 4;
    }
  }

  fieldCtx.putImageData(image, 0, 0);

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  traceShape(ctx, size, shape);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(fieldCanvas, 0, 0, size, size);
  drawLighting(ctx, size, params);
  drawGrain(ctx, size, seed);
  ctx.restore();

  return params;
}
