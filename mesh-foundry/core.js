// Generated from shared/mesh-foundry.ts by `npm run lab:sync`. Do not edit.
(() => {
  const exports = {};
  const module = { exports };
  "use strict";
  // Pure deterministic core shared by the Inbox Panel avatars and the Mesh Foundry lab copy.
  // Every seed picks a field, a palette, a flow and an arbitrary Lucide icon; the lab can
  // override any seeded parameter except the icon.
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.ICONS = exports.PALETTES = exports.FIELDS = exports.TAU = void 0;
  exports.hexToRgb = hexToRgb;
  exports.hashSeed = hashSeed;
  exports.makeRng = makeRng;
  exports.clamp = clamp;
  exports.mixColor = mixColor;
  exports.sampleStops = sampleStops;
  exports.fieldForSeed = fieldForSeed;
  exports.paletteForSeed = paletteForSeed;
  exports.iconForSeed = iconForSeed;
  exports.describeSeed = describeSeed;
  exports.buildParams = buildParams;
  exports.buildFacetNodes = buildFacetNodes;
  exports.warp = warp;
  exports.colorAt = colorAt;
  exports.iconColor = iconColor;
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
  // Hand-picked Lucide icons (ISC, https://lucide.dev) with no relation to the workspace:
  // arbitrary shapes and every chess piece. Each element stays its own path so Lucide's
  // relative subpaths keep their 24×24 origin in both inline SVG and the lab canvas.
  exports.ICONS = [
      { id: "snowflake", paths: [
              "m10 20-1.25-2.5L6 18",
              "M10 4 8.75 6.5 6 6",
              "m14 20 1.25-2.5L18 18",
              "m14 4 1.25 2.5L18 6",
              "m17 21-3-6h-4",
              "m17 3-3 6 1.5 3",
              "M2 12h6.5L10 9",
              "m20 10-1.5 2 1.5 2",
              "M22 12h-6.5L14 15",
              "m4 10 1.5 2L4 14",
              "m7 21 3-6-1.5-3",
              "m7 3 3 6h4",
          ] },
      { id: "lightbulb", paths: [
              "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",
              "M9 18h6",
              "M10 22h4",
          ] },
      { id: "traffic-cone", paths: [
              "M16.05 10.966a5 2.5 0 0 1-8.1 0",
              "m16.923 14.049 4.48 2.04a1 1 0 0 1 .001 1.831l-8.574 3.9a2 2 0 0 1-1.66 0l-8.574-3.91a1 1 0 0 1 0-1.83l4.484-2.04",
              "M16.949 14.14a5 2.5 0 1 1-9.9 0L10.063 3.5a2 2 0 0 1 3.874 0z",
              "M9.194 6.57a5 2.5 0 0 0 5.61 0",
          ] },
      { id: "sigma", paths: [
              "M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2",
          ] },
      { id: "line-squiggle", paths: [
              "M7 3.5c5-2 7 2.5 3 4C1.5 10 2 15 5 16c5 2 9-10 14-7s.5 13.5-4 12c-5-2.5.5-11 6-2",
          ] },
      { id: "beaker", paths: [
              "M4.5 3h15",
              "M6 3v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V3",
              "M6 14h12",
          ] },
      { id: "anchor", paths: [
              "M12 6v16",
              "m19 13 2-1a9 9 0 0 1-18 0l2 1",
              "M9 11h6",
              "M10 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "atom", paths: [
              "M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
              "M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5",
              "M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5",
          ] },
      { id: "dice-5", paths: [
              "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2z",
              "M16 8h.01",
              "M8 8h.01",
              "M8 16h.01",
              "M16 16h.01",
              "M12 12h.01",
          ] },
      { id: "dna", paths: [
              "m10 16 1.5 1.5",
              "m14 8-1.5-1.5",
              "M15 2c-1.798 1.998-2.518 3.995-2.807 5.993",
              "m16.5 10.5 1 1",
              "m17 6-2.891-2.891",
              "M2 15c6.667-6 13.333 0 20-6",
              "m20 9 .891.891",
              "M3.109 14.109 4 15",
              "m6.5 12.5 1 1",
              "m7 18 2.891 2.891",
              "M9 22c1.798-1.998 2.518-3.995 2.807-5.993",
          ] },
      { id: "feather", paths: [
              "M14.086 18.412A2 2 0 0 1 12.67 19H5v-7.672a2 2 0 0 1 .586-1.414L11.75 3.75a6 6 0 1 1 8.49 8.49z",
              "M16 8 2 22",
              "M17.488 15H9",
          ] },
      { id: "ghost", paths: [
              "M15 10v1",
              "M7.528 20.472a1.6 1.6 0 0 1 2.277 0l1.057 1.056a1.6 1.6 0 0 0 2.276 0l1.057-1.056a1.6 1.6 0 0 1 2.277 0l1.114 1.114a1.4 1.4 0 0 0 2.414-1V10a8 8 0 0 0-16 0v10.586a1.4 1.4 0 0 0 2.414 1z",
              "M9 10v1",
          ] },
      { id: "orbit", paths: [
              "M20.341 6.484A10 10 0 0 1 10.266 21.85",
              "M3.659 17.516A10 10 0 0 1 13.74 2.152",
              "M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
              "M17 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M3 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "piano", paths: [
              "M10 13v4",
              "M14 13v4",
              "M18 13v4",
              "M2 13h20",
              "M22 11.5A3.5 3.5 0 0 0 18.5 8a3.52 3.52 0 0 1-3.173-2A7 7 0 0 0 2 9v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2z",
              "M6 13v4",
          ] },
      { id: "rocket", paths: [
              "M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5",
              "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09",
              "M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z",
              "M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05",
          ] },
      { id: "shell", paths: [
              "M14 11a2 2 0 1 1-4 0 4 4 0 0 1 8 0 6 6 0 0 1-12 0 8 8 0 0 1 16 0 10 10 0 1 1-20 0 11.93 11.93 0 0 1 2.42-7.22 2 2 0 1 1 3.16 2.44",
          ] },
      { id: "skull", paths: [
              "m12.5 17-.5-1-.5 1z",
              "M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z",
              "M14 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
              "M8 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
          ] },
      { id: "telescope", paths: [
              "m10.065 12.493-6.18 1.318a.934.934 0 0 1-1.108-.702l-.537-2.15a1.07 1.07 0 0 1 .691-1.265l13.504-4.44",
              "m13.56 11.747 4.332-.924",
              "m16 21-3.105-6.21",
              "M16.485 5.94a2 2 0 0 1 1.455-2.425l1.09-.272a1 1 0 0 1 1.212.727l1.515 6.06a1 1 0 0 1-.727 1.213l-1.09.272a2 2 0 0 1-2.425-1.455z",
              "m6.158 8.633 1.114 4.456",
              "m8 21 3.105-6.21",
              "M10 13a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "tornado", paths: [
              "M21 4H3",
              "M18 8H6",
              "M19 12H9",
              "M16 16h-6",
              "M11 20H9",
          ] },
      { id: "waves-horizontal", paths: [
              "M2 12q2.5 2 5 0t5 0 5 0 5 0",
              "M2 19q2.5 2 5 0t5 0 5 0 5 0",
              "M2 5q2.5 2 5 0t5 0 5 0 5 0",
          ] },
      { id: "ratio", paths: [
              "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-16a2 2 0 0 1 2 -2z",
              "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z",
          ] },
      { id: "audio-waveform", paths: [
              "M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2",
          ] },
      { id: "audio-lines", paths: [
              "M2 10v3",
              "M6 6v11",
              "M10 3v18",
              "M14 8v7",
              "M18 5v13",
              "M22 10v3",
          ] },
      { id: "graph-path", paths: [
              "m10.628 11.163 3.744 2.674",
              "m16.895 13.21 2.21-4.42",
              "m5.163 15.372 2.674-3.744",
              "M14 15a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M18 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M2 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M7 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "package", paths: [
              "M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z",
              "M12 22V12",
              "M3.29 7 12 12 20.71 7",
              "m7.5 4.27 9 5.15",
          ] },
      { id: "proportions", paths: [
              "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2z",
              "M12 9v11",
              "M2 9h13a2 2 0 0 1 2 2v9",
          ] },
      { id: "trending-up-down", paths: [
              "M14.828 14.828 21 21",
              "M21 16v5h-5",
              "m21 3-9 9-4-4-6 6",
              "M21 8V3h-5",
          ] },
      { id: "navigation", paths: [
              "M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z",
          ] },
      { id: "droplet", paths: [
              "M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7",
          ] },
      { id: "blend", paths: [
              "M8 9a7 7 0 1 0 14 0a7 7 0 1 0 -14 0",
              "M2 15a7 7 0 1 0 14 0a7 7 0 1 0 -14 0",
          ] },
      { id: "drafting-compass", paths: [
              "m12.99 6.74 1.93 3.44",
              "M19.136 12a10 10 0 0 1-14.271 0",
              "m21 21-2.16-3.84",
              "m3 21 8.02-14.26",
              "M10 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "omega", paths: [
              "M3 20h4.5a.5.5 0 0 0 .5-.5v-.282a.52.52 0 0 0-.247-.437 8 8 0 1 1 8.494-.001.52.52 0 0 0-.247.438v.282a.5.5 0 0 0 .5.5H21",
          ] },
      { id: "lambda", paths: [
              "M11.38 10 5 20",
              "M19 18a2 2 0 0 1-2 2c-4.87-.003-5.052-16-10-16a2 2 0 0 0-2 2",
          ] },
      { id: "phi", paths: [
              "M12 2v20",
              "M5 12a7 7 0 1 0 14 0a7 7 0 1 0 -14 0",
          ] },
      { id: "golf-ball", paths: [
              "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0",
              "M10 16h.01",
              "M13 13h.01",
              "M14 17h.01",
              "M16 10h.01",
              "M17 14h.01",
          ] },
      { id: "circle-pile", paths: [
              "M10 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M10 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M14 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M18 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M2 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M6 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "diamond", paths: [
              "M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41L13.7 2.71a2.41 2.41 0 0 0-3.41 0Z",
          ] },
      { id: "separator-horizontal", paths: [
              "m16 16-4 4-4-4",
              "M3 12h18",
              "m8 8 4-4 4 4",
          ] },
      { id: "pentagon", paths: [
              "M10.83 2.38a2 2 0 0 1 2.34 0l8 5.74a2 2 0 0 1 .73 2.25l-3.04 9.26a2 2 0 0 1-1.9 1.37H7.04a2 2 0 0 1-1.9-1.37L2.1 10.37a2 2 0 0 1 .73-2.25z",
          ] },
      { id: "galaxy", paths: [
              "M16.005 15.108a5.041 6.52 28.25 0 0-8.008-6.217 5.041 6.52 28.25 0 0 8.008 6.217A11.884 7.288-60.76 0 1 4.029 7.001",
              "M17 21h.01",
              "M7 3h.01",
              "M7.997 8.891a11.885 7.288-60.756 0 1 11.977 8.107",
              "M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
          ] },
      { id: "pi", paths: [
              "M9 4L9 20",
              "M4 7c0-1.7 1.3-3 3-3h13",
              "M18 20c-1.7 0-3-1.3-3-3V4",
          ] },
      { id: "rectangle-circle", paths: [
              "M14 4v16H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z",
              "M6 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0",
          ] },
      { id: "asterisk", paths: [
              "M12 5v14",
              "m18.065 8.496-12.125 7",
              "m5.94 8.504 12.125 7",
          ] },
      { id: "axis-3d", paths: [
              "M13.5 10.5 15 9",
              "M4 4v15a1 1 0 0 0 1 1h15",
              "M4.293 19.707 6 18",
              "m9 15 1.5-1.5",
          ] },
      { id: "binary", paths: [
              "M16 14h0a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h0a2 2 0 0 1 -2 -2v-2a2 2 0 0 1 2 -2z",
              "M8 4h0a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h0a2 2 0 0 1 -2 -2v-2a2 2 0 0 1 2 -2z",
              "M6 20h4",
              "M14 10h4",
              "M6 14h2v6",
              "M14 4h2v6",
          ] },
      { id: "circuit-board", paths: [
              "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2z",
              "M11 9h4a2 2 0 0 0 2-2V3",
              "M7 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M7 21v-4a2 2 0 0 1 2-2h4",
              "M13 15a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "command", paths: [
              "M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3",
          ] },
      { id: "component", paths: [
              "M15.536 11.293a1 1 0 0 0 0 1.414l2.376 2.377a1 1 0 0 0 1.414 0l2.377-2.377a1 1 0 0 0 0-1.414l-2.377-2.377a1 1 0 0 0-1.414 0z",
              "M2.297 11.293a1 1 0 0 0 0 1.414l2.377 2.377a1 1 0 0 0 1.414 0l2.377-2.377a1 1 0 0 0 0-1.414L6.088 8.916a1 1 0 0 0-1.414 0z",
              "M8.916 17.912a1 1 0 0 0 0 1.415l2.377 2.376a1 1 0 0 0 1.414 0l2.377-2.376a1 1 0 0 0 0-1.415l-2.377-2.376a1 1 0 0 0-1.414 0z",
              "M8.916 4.674a1 1 0 0 0 0 1.414l2.377 2.376a1 1 0 0 0 1.414 0l2.377-2.376a1 1 0 0 0 0-1.414l-2.377-2.377a1 1 0 0 0-1.414 0z",
          ] },
      { id: "cuboid", paths: [
              "M10 22v-8",
              "M2.336 8.89 10 14l11.715-7.029",
              "M22 14a2 2 0 0 1-.971 1.715l-10 6a2 2 0 0 1-2.138-.05l-6-4A2 2 0 0 1 2 16v-6a2 2 0 0 1 .971-1.715l10-6a2 2 0 0 1 2.138.05l6 4A2 2 0 0 1 22 8z",
          ] },
      { id: "cylinder", paths: [
              "M3 5a9 3 0 1 0 18 0a9 3 0 1 0 -18 0",
              "M3 5v14a9 3 0 0 0 18 0V5",
          ] },
      { id: "hexagon", paths: [
              "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16",
          ] },
      { id: "infinity", paths: [
              "M6 16c5 0 7-8 12-8a4 4 0 0 1 0 8c-5 0-7-8-12-8a4 4 0 1 0 0 8",
          ] },
      { id: "metronome", paths: [
              "M12 11.4V9.1",
              "m12 17 6.59-6.59",
              "m15.05 5.7-.218-.691a3 3 0 0 0-5.663 0L4.418 19.695A1 1 0 0 0 5.37 21h13.253a1 1 0 0 0 .951-1.31L18.45 16.2",
              "M18 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "octagon", paths: [
              "M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z",
          ] },
      { id: "pyramid", paths: [
              "M2.5 16.88a1 1 0 0 1-.32-1.43l9-13.02a1 1 0 0 1 1.64 0l9 13.01a1 1 0 0 1-.32 1.44l-8.51 4.86a2 2 0 0 1-1.98 0Z",
              "M12 2v20",
          ] },
      { id: "spool", paths: [
              "M17 13.44 4.442 17.082A2 2 0 0 0 4.982 21H19a2 2 0 0 0 .558-3.921l-1.115-.32A2 2 0 0 1 17 14.837V7.66",
              "m7 10.56 12.558-3.642A2 2 0 0 0 19.018 3H5a2 2 0 0 0-.558 3.921l1.115.32A2 2 0 0 1 7 9.163v7.178",
          ] },
      { id: "waypoints", paths: [
              "m10.586 5.414-5.172 5.172",
              "m18.586 13.414-5.172 5.172",
              "M6 12h12",
              "M10 20a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M10 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M18 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M2 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "venetian-mask", paths: [
              "M18 11c-1.5 0-2.5.5-3 2",
              "M4 6a2 2 0 0 0-2 2v4a5 5 0 0 0 5 5 8 8 0 0 1 5 2 8 8 0 0 1 5-2 5 5 0 0 0 5-5V8a2 2 0 0 0-2-2h-3a8 8 0 0 0-5 2 8 8 0 0 0-5-2z",
              "M6 11c1.5 0 2.5.5 3 2",
          ] },
      { id: "library", paths: [
              "m16 6 4 14",
              "M12 6v14",
              "M8 8v12",
              "M4 4v16",
          ] },
      { id: "chart-no-axes-column", paths: [
              "M5 21v-6",
              "M12 21V3",
              "M19 21V9",
          ] },
      { id: "layers-2", paths: [
              "M13 13.74a2 2 0 0 1-2 0L2.5 8.87a1 1 0 0 1 0-1.74L11 2.26a2 2 0 0 1 2 0l8.5 4.87a1 1 0 0 1 0 1.74z",
              "m20 14.285 1.5.845a1 1 0 0 1 0 1.74L13 21.74a2 2 0 0 1-2 0l-8.5-4.87a1 1 0 0 1 0-1.74l1.5-.845",
          ] },
      { id: "square-stack", paths: [
              "M4 10c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2",
              "M10 16c-1.1 0-2-.9-2-2v-4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2",
              "M16 14h4a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-4a2 2 0 0 1 -2 -2v-4a2 2 0 0 1 2 -2z",
          ] },
      { id: "gamepad-directional", paths: [
              "M11.146 15.854a1.207 1.207 0 0 1 1.708 0l1.56 1.56A2 2 0 0 1 15 18.828V21a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-2.172a2 2 0 0 1 .586-1.414z",
              "M18.828 15a2 2 0 0 1-1.414-.586l-1.56-1.56a1.207 1.207 0 0 1 0-1.708l1.56-1.56A2 2 0 0 1 18.828 9H21a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1z",
              "M6.586 14.414A2 2 0 0 1 5.172 15H3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h2.172a2 2 0 0 1 1.414.586l1.56 1.56a1.207 1.207 0 0 1 0 1.708z",
              "M9 3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2.172a2 2 0 0 1-.586 1.414l-1.56 1.56a1.207 1.207 0 0 1-1.708 0l-1.56-1.56A2 2 0 0 1 9 5.172z",
          ] },
      { id: "app-window-mac", paths: [
              "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2z",
              "M6 8h.01",
              "M10 8h.01",
              "M14 8h.01",
          ] },
      { id: "diff", paths: [
              "M12 3v14",
              "M5 10h14",
              "M5 21h14",
          ] },
      { id: "squares-unite", paths: [
              "M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3a1 1 0 0 0 1 1h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-3a1 1 0 0 0-1-1z",
          ] },
      { id: "chess-bishop", paths: [
              "M5 20a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z",
              "M15 18c1.5-.615 3-2.461 3-4.923C18 8.769 14.5 4.462 12 2 9.5 4.462 6 8.77 6 13.077 6 15.539 7.5 17.385 9 18",
              "m16 7-2.5 2.5",
              "M9 2h6",
          ] },
      { id: "chess-king", paths: [
              "M4 20a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z",
              "m6.7 18-1-1C4.35 15.682 3 14.09 3 12a5 5 0 0 1 4.95-5c1.584 0 2.7.455 4.05 1.818C13.35 7.455 14.466 7 16.05 7A5 5 0 0 1 21 12c0 2.082-1.359 3.673-2.7 5l-1 1",
              "M10 4h4",
              "M12 2v6.818",
          ] },
      { id: "chess-knight", paths: [
              "M5 20a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z",
              "M16.5 18c1-2 2.5-5 2.5-9a7 7 0 0 0-7-7H6.635a1 1 0 0 0-.768 1.64L7 5l-2.32 5.802a2 2 0 0 0 .95 2.526l2.87 1.456",
              "m15 5 1.425-1.425",
              "m17 8 1.53-1.53",
              "M9.713 12.185 7 18",
          ] },
      { id: "chess-pawn", paths: [
              "M5 20a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z",
              "m14.5 10 1.5 8",
              "M7 10h10",
              "m8 18 1.5-8",
              "M8 6a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
          ] },
      { id: "chess-queen", paths: [
              "m10.68 5.499-.996 4.982a.65.65 0 0 1-1.131.295L5.885 7.663",
              "m13.32 5.5.995 4.98a.65.65 0 0 0 1.131.296l2.668-3.113",
              "M20.428 8.952 17.5 18",
              "M4 20a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z",
              "M6.5 18 3.571 8.952",
              "M10 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M18 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
              "M2 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
          ] },
      { id: "chess-rook", paths: [
              "M5 20a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z",
              "M10 2v2",
              "M14 2v2",
              "m17 18-1-9",
              "M6 2v5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V2",
              "M6 4h12",
              "m7 18 1-9",
          ] },
  ];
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
  function iconForSeed(seed) {
      return exports.ICONS[Math.floor(makeRng(`${seed}::icon`)() * exports.ICONS.length)];
  }
  function describeSeed(seed) {
      return { field: fieldForSeed(seed), palette: paletteForSeed(seed), icon: iconForSeed(seed) };
  }
  function buildParams(seed, overrides = {}) {
      const seedField = fieldForSeed(seed);
      const rng = makeRng(`${seed}::params::${seedField.id}`);
      const params = {
          field: seedField,
          palette: paletteForSeed(seed),
          icon: iconForSeed(seed),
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
  /** Solid dark ink for the seeded icon: the palette's darkest stop keeps its hue compatible. */
  function iconColor(params) {
      return params.palette.rgb[0];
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
