// Generated from shared/mesh-foundry.ts by `npm run lab:sync`. Do not edit.
(() => {
  const exports = {};
  const module = { exports };
  "use strict";
  // Pure deterministic core shared by the Inbox Panel avatars and the Mesh Foundry lab copy.
  // Every seed picks a field, a palette and a flow; the lab can override any seeded parameter.
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.PALETTES = exports.FIELDS = exports.TAU = void 0;
  exports.hexToRgb = hexToRgb;
  exports.hashSeed = hashSeed;
  exports.makeRng = makeRng;
  exports.clamp = clamp;
  exports.mixColor = mixColor;
  exports.sampleStops = sampleStops;
  exports.fieldForSeed = fieldForSeed;
  exports.paletteForSeed = paletteForSeed;
  exports.describeSeed = describeSeed;
  exports.buildParams = buildParams;
  exports.buildFacetNodes = buildFacetNodes;
  exports.warp = warp;
  exports.colorAt = colorAt;
  exports.litColor = litColor;
  exports.TAU = Math.PI * 2;
  exports.FIELDS = [
      { id: "drift", name: "Drift" },
      { id: "facet", name: "Facet" },
  ];
  function hexToRgb(hex) {
      const value = parseInt(hex.slice(1), 16);
      return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  }
  // Four stops each: two shades of each of two hues, with muted ends and richer centres.
  // Every pair stays at least analogous on the colour wheel; no monochrome ramps.
  exports.PALETTES = [
      { name: "Blue & Green", stops: ["#1f3a5b", "#3b82c4", "#4da881", "#bfdfcc"] },
      { name: "Indigo & Sky", stops: ["#2c3050", "#5a62bf", "#5aa7de", "#c3d9ec"] },
      { name: "Teal & Gold", stops: ["#203b3f", "#2d9294", "#d5a354", "#e9d9b5"] },
      { name: "Amber & Crimson", stops: ["#4a2536", "#b5455c", "#e5905a", "#f1d0b3"] },
      { name: "Violet & Rose", stops: ["#3b2f5c", "#7a68c7", "#c9789d", "#efc3cf"] },
      { name: "Purple & Gold", stops: ["#3c2b4f", "#7e59b8", "#d9a356", "#f0d7a7"] },
      { name: "Olive & Sage", stops: ["#3b3b2a", "#80873e", "#8fb38c", "#c5dcc3"] },
      { name: "Navy & Orange", stops: ["#29384a", "#3f7cc4", "#e28a52", "#f0cfb2"] },
      { name: "Magenta & Coral", stops: ["#45283f", "#ab4b84", "#e07e72", "#f0c0ac"] },
      { name: "Burgundy & Slate", stops: ["#442a3a", "#a84658", "#5478a8", "#c8d2df"] },
      { name: "Ultraviolet & Pink", stops: ["#2d2c4e", "#6a57c8", "#c87aa8", "#ecd0dc"] },
      { name: "Plum & Sakura", stops: ["#463442", "#a85c7b", "#e59da9", "#f3d3c6"] },
      { name: "Bright Red & Coral", stops: ["#4d161d", "#e0343f", "#ff7a59", "#ffd0bd"] },
      { name: "Bright Orange & Amber", stops: ["#52260e", "#e86614", "#ff9e3d", "#ffe0a6"] },
      { name: "Charcoal & Ice", stops: ["#181b1f", "#3f4a54", "#8fb4c7", "#dceaf0"] },
      { name: "Electric Blue & Cyan", stops: ["#11294a", "#1f6ee0", "#2ec4e6", "#c9f2fa"] },
      { name: "Emerald & Lime", stops: ["#113a2c", "#1c9a5f", "#7ed957", "#d9f5b0"] },
      { name: "Hot Pink & Peach", stops: ["#4b1438", "#e0368f", "#ff8b6b", "#ffd2ba"] },
      { name: "Sunflower & Terracotta", stops: ["#4d3310", "#e0a316", "#d96834", "#f7d7a3"] },
      { name: "Cobalt & Violet", stops: ["#1c2750", "#3d63d9", "#a478e8", "#e3d4f7"] },
  ].map((palette) => ({ ...palette, rgb: palette.stops.map(hexToRgb) }));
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
      return () => {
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
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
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
      return exports.FIELDS[Math.floor(makeRng(`${seed}::field`)() * exports.FIELDS.length)];
  }
  function paletteForSeed(seed) {
      return exports.PALETTES[Math.floor(makeRng(`${seed}::palette`)() * exports.PALETTES.length)];
  }
  function describeSeed(seed) {
      return { field: fieldForSeed(seed), palette: paletteForSeed(seed) };
  }
  function buildParams(seed, overrides = {}) {
      const seedField = fieldForSeed(seed);
      const rng = makeRng(`${seed}::params::${seedField.id}`);
      const params = {
          field: seedField,
          palette: paletteForSeed(seed),
          angle: rng() * exports.TAU,
          p1: rng() * exports.TAU,
          p2: rng() * exports.TAU,
          p3: rng() * exports.TAU,
          f1: 0.42 + rng() * 0.3,
          f2: 0.4 + rng() * 0.3,
          amp: 0.06 + rng() * 0.07,
          shift: rng(),
          flip: rng() < 0.5 ? -1 : 1,
          ridgePhase: rng(),
          sharp: rng() < 0.5 ? 0 : 0.55 + rng() * 0.45,
          focusX: 0.3 + rng() * 0.4,
          focusY: 0.3 + rng() * 0.4,
      };
      if (overrides.field) {
          const field = exports.FIELDS.find((entry) => entry.id === overrides.field);
          if (field)
              params.field = field;
      }
      if (overrides.palette) {
          const palette = exports.PALETTES.find((entry) => entry.name === overrides.palette);
          if (palette)
              params.palette = palette;
      }
      if (overrides.angle !== undefined)
          params.angle = overrides.angle;
      if (overrides.p1 !== undefined)
          params.p1 = overrides.p1;
      if (overrides.p2 !== undefined)
          params.p2 = overrides.p2;
      if (overrides.p3 !== undefined)
          params.p3 = overrides.p3;
      if (overrides.f1 !== undefined)
          params.f1 = overrides.f1;
      if (overrides.f2 !== undefined)
          params.f2 = overrides.f2;
      if (overrides.amp !== undefined)
          params.amp = overrides.amp;
      if (overrides.shift !== undefined)
          params.shift = overrides.shift;
      if (overrides.flip !== undefined)
          params.flip = overrides.flip;
      if (overrides.ridgePhase !== undefined)
          params.ridgePhase = overrides.ridgePhase;
      if (overrides.sharp !== undefined)
          params.sharp = overrides.sharp;
      if (overrides.focusX !== undefined)
          params.focusX = overrides.focusX;
      if (overrides.focusY !== undefined)
          params.focusY = overrides.focusY;
      if (params.field.id === "facet")
          params.nodes = buildFacetNodes(params.palette.rgb, params);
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
              if (params.flip < 0)
                  d = -d;
              const wave = Math.sin(exports.TAU * (x * 0.5 - y * 0.4) + params.p1);
              let t = 0.5 + d * (0.95 + sharp * 0.25) + 0.08 * wave;
              if (sharp > 0) {
                  const ridge = Math.cos(exports.TAU * (x * 0.36 + y * 0.56) + params.p2);
                  const ripple = Math.sin(exports.TAU * (x * 0.66 - y * 0.28) + params.p3);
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
      const wx = x + params.amp * Math.sin(exports.TAU * (y * params.f1) + params.p1) + params.amp * 0.4 * Math.cos(exports.TAU * (x * params.f2) + params.p2);
      const wy = y + params.amp * Math.cos(exports.TAU * (x * params.f1) + params.p2) + params.amp * 0.4 * Math.sin(exports.TAU * (y * params.f2) + params.p3);
      return [wx, wy];
  }
  function colorAt(params, u, v) {
      const rgb = params.palette.rgb;
      const [wx, wy] = warp(params, u, v);
      if (params.field.id === "drift") {
          const t1 = 0.5 +
              0.44 *
                  Math.sin(exports.TAU * (wx * 0.62 + wy * 0.42 + params.shift * 0.2) + params.p1 + 0.24 * Math.sin(exports.TAU * (wy * 0.5) + params.p2));
          const t2 = 0.5 +
              0.4 * Math.sin(exports.TAU * (-wx * 0.34 + wy * 0.6 + params.shift * 0.15) + params.p3 + 0.2 * Math.cos(exports.TAU * (wx * 0.45) + params.p1));
          const softWeight = clamp(0.18 + 0.16 * Math.sin(exports.TAU * (wx * 0.45 + wy * 0.38) + params.p2), 0, 0.42);
          if (params.sharp === 0)
              return mixColor(sampleStops(rgb, t1), sampleStops(rgb, t2), softWeight);
          const seam = Math.sin(exports.TAU * (wx * 0.55 - wy * 0.36 + params.ridgePhase) + 0.35 * Math.sin(exports.TAU * wy * params.f2 + params.p3));
          const gate = 0.5 + 0.5 * Math.tanh(seam * (1.5 + params.sharp * 3.5));
          const crispWeight = 0.03 + gate * 0.68;
          const weight = softWeight + params.sharp * (crispWeight - softWeight);
          return mixColor(sampleStops(rgb, t1), sampleStops(rgb, t2), clamp(weight, 0, 0.71));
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
      if (params.sharp === 0)
          return soft;
      let a;
      let b;
      let c;
      let wa;
      let wb;
      let wc;
      if (fx >= fy) {
          a = nodes[i00];
          b = nodes[i10];
          c = nodes[i11];
          wa = 1 - fx;
          wb = fx - fy;
          wc = fy;
      }
      else {
          a = nodes[i00];
          b = nodes[i01];
          c = nodes[i11];
          wa = 1 - fy;
          wb = fy - fx;
          wc = fx;
      }
      return mixColor(soft, [a[0] * wa + b[0] * wb + c[0] * wc, a[1] * wa + b[1] * wb + c[1] * wc, a[2] * wa + b[2] * wb + c[2] * wc], params.sharp);
  }
  /** Same lighting as Mesh Foundry's canvas overlay, evaluated per point so inline SVGs match the lab. */
  function litColor(params, u, v) {
      const rgb = colorAt(params, u, v);
      const hx = 0.22 + 0.26 * params.shift;
      const hy = 0.18 + 0.22 * (0.5 + 0.5 * Math.cos(params.p1));
      const rr = Math.hypot(u - hx, v - hy) / 0.78;
      let white = 0;
      if (rr <= 0.45)
          white = 0.16 + (0.035 - 0.16) * (rr / 0.45);
      else if (rr < 1)
          white = 0.035 * (1 - (rr - 0.45) / 0.55);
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
  globalThis.MeshFoundry = module.exports;
})();
