// Soft-gradient Orbital variants: Ringed, Crescent and Binary.
// Big planets, soft gradients, seeded rings, moons and textures. No faces.

const ORBITAL_MOON_STYLES = ["orb", "cratered", "crescent", "ringed", "striped", "star", "twins"];
const ORBITAL_TEXTURE_STYLES = ["bands", "bands", "spots", "swirl", "craters", "clouds", "patches", "speckles", "plain"];
let orbitalRingSerial = 0;

function quadPoint(p0, p1, p2, t) {
  const mt = 1 - t;
  return [
    mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
    mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
  ];
}

function smoothOpenPath(points) {
  let d = `M ${rn(points[0][0])} ${rn(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i][0] + points[i + 1][0]) / 2;
    const my = (points[i][1] + points[i + 1][1]) / 2;
    d += ` Q ${rn(points[i][0])} ${rn(points[i][1])} ${rn(mx)} ${rn(my)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${rn(last[0])} ${rn(last[1])}`;
  return d;
}

function orbBlobPath(cx, cy, rx, ry, r, lobes = 8) {
  const points = [];
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const k = 0.72 + r() * 0.46;
    points.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const prev = points[lobes - 1];
  let d = `M ${rn((prev[0] + points[0][0]) / 2)} ${rn((prev[1] + points[0][1]) / 2)}`;
  for (let i = 0; i < lobes; i++) {
    const cur = points[i];
    const next = points[(i + 1) % lobes];
    d += ` Q ${rn(cur[0])} ${rn(cur[1])} ${rn((cur[0] + next[0]) / 2)} ${rn((cur[1] + next[1]) / 2)}`;
  }
  return d + " Z";
}

function orbitalGrads() {
  const prefix = `orb${++uid}`;
  const defs = [];
  const stops = (list) => list.map(([offset, color, opacity]) =>
    `<stop offset="${offset}" stop-color="${color}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`
  ).join("");
  const url = (name) => `url(#${prefix}-${name})`;
  return {
    url,
    linear(name, attrs, list) {
      const id = `${prefix}-${name}`;
      defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${attrs}>${stops(list)}</linearGradient>`);
      return url(name);
    },
    radial(name, attrs, list, units = "objectBoundingBox") {
      const id = `${prefix}-${name}`;
      defs.push(`<radialGradient id="${id}" gradientUnits="${units}" ${attrs}>${stops(list)}</radialGradient>`);
      return url(name);
    },
    raw(xml) {
      defs.push(xml);
      return this;
    },
    defs() {
      return `<defs>${defs.join("")}</defs>`;
    }
  };
}

function registerOrbGradients(p, g) {
  g.radial("orb", 'cx="0.36" cy="0.32" r="0.8" fx="0.27" fy="0.23"', [
    [0, mixHex(p.light, "#ffffff", 0.6)],
    [0.28, p.light],
    [0.54, p.body],
    [0.82, p.shade],
    [1, mixHex(p.shade, p.deep, 0.7)]
  ]);
  g.radial("accent2", 'cx="0.36" cy="0.32" r="0.8" fx="0.27" fy="0.23"', [
    [0, mixHex(p.accent2, "#ffffff", 0.65)],
    [0.4, p.accent2],
    [0.8, mixHex(p.accent2, p.deep, 0.32)],
    [1, mixHex(p.accent2, p.ink, 0.35)]
  ]);
  g.radial("accent", 'cx="0.36" cy="0.32" r="0.8" fx="0.27" fy="0.23"', [
    [0, mixHex(p.accent, "#ffffff", 0.66)],
    [0.4, p.accent],
    [0.82, mixHex(p.accent, "#c8652c", 0.32)],
    [1, mixHex(p.accent, "#9a4a22", 0.42)]
  ]);
}

function orbitalBackdrop(p, g, deepen = 0.22, cosmic = false) {
  let center;
  let mid;
  let edge;
  if (p.dark) {
    center = mixHex(p.bg, p.body, 0.28);
    mid = mixHex(p.bg, p.deep, 0.32);
    edge = mixHex(p.bg, "#05070f", 0.35);
  } else if (cosmic) {
    center = mixHex(p.bg, p.light, 0.35);
    mid = mixHex(p.bg, p.deep, 0.48);
    edge = mixHex(p.bg, p.deep, 0.78);
  } else {
    center = mixHex(p.bg, "#ffffff", 0.55);
    mid = p.bg;
    edge = mixHex(p.bg, p.body, deepen);
  }
  g.radial("bg", 'cx="60" cy="58" r="96"', [
    [0, center],
    [0.52, mid],
    [1, edge]
  ], "userSpaceOnUse");
  return `<rect x="0" y="0" width="120" height="120" fill="${g.url("bg")}"/>`;
}

function orbitalStars(p, r, count, cosmic = false, clearRadius = 0) {
  const isCosmic = cosmic || !!p.dark;
  const colors = isCosmic
    ? ["#ffffff", p.light, p.accent, p.accent2]
    : [p.accent, p.accent2, mixHex(p.accent, "#ffffff", 0.3), mixHex(p.shade, p.body, 0.5)];
  let s = "";
  let made = 0;
  let guard = 0;
  while (made < count && guard < count * 30) {
    guard++;
    const x = 7 + r() * 106;
    const y = 7 + r() * 106;
    const color = colors[Math.floor(r() * colors.length)];
    const spark = r() < 0.24;
    const size = 2.0 + r() * 1.8;
    const dotSize = 0.9 + r() * 1.3;
    if (clearRadius && Math.hypot(x - 60, y - 60) < clearRadius) continue;
    if (spark) {
      s += circle(x, y, size * 1.8, color, `opacity="${isCosmic ? 0.17 : 0.11}"`);
      s += sparkle(x, y, size, color, isCosmic ? 0.92 : 0.82);
    } else {
      s += circle(x, y, dotSize, color, `opacity="${isCosmic ? 0.78 : 0.5}"`);
    }
    made++;
  }
  return s;
}

function orbitalSparkles(p, r, count = 2, cosmic = false, clearRadius = 44) {
  const isCosmic = cosmic || !!p.dark;
  let s = "";
  let made = 0;
  let guard = 0;
  while (made < count && guard < 120) {
    guard++;
    const x = 11 + r() * 98;
    const y = 11 + r() * 98;
    if (Math.hypot(x - 60, y - 60) < clearRadius) continue;
    const color = made % 2 ? p.accent2 : p.accent;
    const size = 2.5 + r() * 1.8;
    s += circle(x, y, size * 2.1, color, `opacity="${isCosmic ? 0.18 : 0.14}"`);
    s += sparkle(x, y, size, color, isCosmic ? 0.95 : 0.88);
    made++;
  }
  return s;
}

function orbHighlight(cx, cy, R, strength = 0.58) {
  const hx = cx - R * 0.32;
  const hy = cy - R * 0.4;
  return `<ellipse cx="${rn(hx)}" cy="${rn(hy)}" rx="${rn(R * 0.42)}" ry="${rn(R * 0.25)}" transform="rotate(-28 ${rn(hx)} ${rn(hy)})" fill="#ffffff" opacity="${strength}"/>` +
    `<circle cx="${rn(cx - R * 0.08)}" cy="${rn(cy - R * 0.6)}" r="${rn(R * 0.09)}" fill="#ffffff" opacity="${Math.min(0.9, strength + 0.22)}"/>` +
    `<ellipse cx="${rn(cx + R * 0.18)}" cy="${rn(cy + R * 0.64)}" rx="${rn(R * 0.44)}" ry="${rn(R * 0.13)}" fill="#ffffff" opacity="0.18"/>`;
}

function orbitalRingSystem(cx, cy, rx, ry, tilt, width, p, g, r, style) {
  const serial = ++orbitalRingSerial;
  const swap = r() < 0.5;
  const one = mixHex(swap ? p.accent2 : p.accent, p.light, r() * 0.32);
  const two = swap ? p.accent : p.accent2;
  const mainGrad = g.linear(`ring${serial}`, `x1="${rn(cx - rx)}" y1="${rn(cy - ry)}" x2="${rn(cx + rx)}" y2="${rn(cy + ry)}"`, [
    [0, mixHex(one, "#ffffff", 0.68)],
    [0.3, one],
    [0.64, two],
    [1, mixHex(two, p.deep, 0.42)]
  ]);
  const hiGrad = g.linear(`ringHi${serial}`, `x1="${rn(cx - rx)}" y1="${rn(cy - ry)}" x2="${rn(cx + rx)}" y2="${rn(cy + ry)}"`, [
    [0, "#ffffff", 0.88],
    [0.45, p.light, 0.48],
    [1, p.light, 0]
  ]);
  const lightGrad = g.linear(`ringLt${serial}`, `x1="${rn(cx - rx)}" y1="${rn(cy - ry)}" x2="${rn(cx + rx)}" y2="${rn(cy + ry)}"`, [
    [0, mixHex(p.light, "#ffffff", 0.4), 0.92],
    [0.58, mixHex(one, p.light, 0.35), 0.7],
    [1, two, 0.32]
  ]);
  const gap = Math.max(1.8, rx * 0.09);
  let back = "";
  let front = "";
  const arc = (isBack, rx2, ry2, tilt2) =>
    ellipsePath(cx, cy, rx2, ry2, tilt2, isBack ? Math.PI : 0, isBack ? Math.PI * 2 : Math.PI);
  const layer = (rx2, ry2, tilt2, stroke, sw, opacity = 1, dash = "") => {
    const attrs = `fill="none" stroke="${stroke}" stroke-width="${rn(sw)}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}${opacity === 1 ? "" : ` opacity="${opacity}"`}`;
    back += `<path d="${arc(true, rx2, ry2, tilt2)}" ${attrs}/>`;
    front += `<path d="${arc(false, rx2, ry2, tilt2)}" ${attrs}/>`;
  };
  const frontHi = (rx2, ry2, tilt2, sw, shift = 0) => {
    front += `<path d="${arc(false, rx2, ry2, tilt2)}" fill="none" stroke="${hiGrad}" stroke-width="${rn(sw)}" stroke-linecap="round" opacity="0.8"${shift ? ` transform="translate(0 ${rn(shift)})"` : ""}/>`;
  };
  const scaleRy = (rx2) => ry * (rx2 / rx);

  if (style === "double") {
    const outRx = rx + gap;
    layer(rx, ry, tilt, mainGrad, width + 4, 0.1);
    layer(rx, ry, tilt, mainGrad, width * 0.72);
    layer(outRx, scaleRy(outRx), tilt, lightGrad, Math.max(1.4, width * 0.34), 0.9);
    frontHi(rx, ry, tilt, width * 0.26, -width * 0.14);
  } else if (style === "triple") {
    const outRx = rx + gap;
    const inRx = rx - gap * 0.85;
    layer(rx, ry, tilt, mainGrad, width + 4, 0.08);
    layer(inRx, scaleRy(inRx), tilt, lightGrad, Math.max(1.1, width * 0.24), 0.82);
    layer(rx, ry, tilt, mainGrad, width * 0.5);
    layer(outRx, scaleRy(outRx), tilt, lightGrad, Math.max(1.2, width * 0.28), 0.9);
    frontHi(rx, ry, tilt, width * 0.22, -width * 0.1);
  } else if (style === "dashed") {
    const dash = `${rn(4.8 + r() * 3.2)} ${rn(3.2 + r() * 2.2)}`;
    layer(rx, ry, tilt, mainGrad, width + 4, 0.09);
    layer(rx, ry, tilt, lightGrad, 1.1, 0.32);
    layer(rx, ry, tilt, mainGrad, Math.max(3.6, width * 0.78), 1, dash);
  } else if (style === "pebbles") {
    const count = Math.max(14, Math.round(28 * (rx / 46)));
    const colors = [mixHex(p.light, "#ffffff", 0.3), one, two, p.light];
    layer(rx, ry, tilt, mainGrad, 1.2, 0.24);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.06;
      const offset = (r() - 0.5) * width * 0.55;
      const rx2 = rx + offset;
      const [px, py] = ellipsePoint(cx, cy, rx2, scaleRy(rx2), angle, tilt);
      const br = Math.max(0.8, width * (0.2 + r() * 0.3));
      const color = colors[ri(r, 0, colors.length - 1)];
      const bead = circle(px, py, br, color, `opacity="${(0.55 + r() * 0.38).toFixed(2)}"`);
      if (angle < Math.PI) front += bead;
      else back += bead;
    }
  } else if (style === "halo") {
    const hazeRx = rx + gap * 0.8;
    layer(hazeRx, scaleRy(hazeRx), tilt, mainGrad, Math.max(width * 1.8, width + 4), 0.14);
    layer(rx + gap * 0.55, scaleRy(rx + gap * 0.55), tilt, lightGrad, 1.0, 0.55);
    layer(rx - gap * 0.55, scaleRy(rx - gap * 0.55), tilt, hiGrad, 0.9, 0.38);
    layer(rx, ry, tilt, mainGrad, Math.max(1.8, width * 0.58));
    frontHi(rx, ry, tilt, width * 0.24, -width * 0.1);
  } else {
    layer(rx, ry, tilt, mainGrad, width + 5, 0.11);
    layer(rx, ry, tilt, mainGrad, width);
    frontHi(rx, ry, tilt, width * 0.32, -width * 0.16);
  }
  return { back, front };
}

function moonBody(cx, cy, radius, p, g, r, style) {
  const basePool = [p.accent, p.accent2, mixHex(p.light, p.body, 0.32), mixHex(p.accent, p.light, 0.38)];
  const base = pick(r, basePool);
  const gid = `moong-${++uid}`;
  g.raw(`<radialGradient id="${gid}" cx="0.36" cy="0.32" r="0.82" fx="0.27" fy="0.23"><stop offset="0" stop-color="${mixHex(base, "#ffffff", 0.7)}"/><stop offset="0.46" stop-color="${base}"/><stop offset="0.82" stop-color="${mixHex(base, p.deep, 0.38)}"/><stop offset="1" stop-color="${mixHex(base, p.ink, 0.38)}"/></radialGradient>`);
  const fill = `url(#${gid})`;
  const glow = circle(cx, cy, radius * 1.9, base, `opacity="0.16"`);
  const glint = circle(cx - radius * 0.3, cy - radius * 0.34, radius * 0.18, "#ffffff", `opacity="0.65"`);

  if (style === "star") {
    const bright = mixHex(base, "#ffffff", 0.35);
    return `<circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(radius * 2.0)}" fill="${base}" opacity="0.22"/>` +
      sparkle(cx, cy, radius * 1.5, bright, 0.95) +
      sparkle(cx, cy, radius * 0.8, "#ffffff", 0.85);
  }
  if (style === "crescent") {
    const a = r() * Math.PI * 2;
    const cutX = cx + Math.cos(a) * radius * 0.62;
    const cutY = cy + Math.sin(a) * radius * 0.62;
    const maskId = `moonm-${++uid}`;
    g.raw(`<mask id="${maskId}" maskUnits="userSpaceOnUse" x="${rn(cx - radius * 1.3)}" y="${rn(cy - radius * 1.3)}" width="${rn(radius * 2.6)}" height="${rn(radius * 2.6)}"><circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(radius)}" fill="#fff"/><circle cx="${rn(cutX)}" cy="${rn(cutY)}" r="${rn(radius * 0.92)}" fill="#000"/></mask>`);
    return glow + `<g mask="url(#${maskId})">${circle(cx, cy, radius, fill)}${glint}</g>`;
  }
  if (style === "ringed") {
    const tiltM = -24 + r() * 30;
    const rxM = radius * 1.75;
    const ryM = radius * (0.45 + r() * 0.18);
    const ringCol = mixHex(p.accent, "#ffffff", 0.35);
    const sw = Math.max(0.9, radius * 0.2);
    const backR = `<ellipse cx="${rn(cx)}" cy="${rn(cy)}" rx="${rn(rxM)}" ry="${rn(ryM)}" transform="rotate(${rn(tiltM)} ${rn(cx)} ${rn(cy)})" fill="none" stroke="${ringCol}" stroke-width="${rn(sw)}" opacity="0.85"/>`;
    const frontR = `<path d="${ellipsePath(cx, cy, rxM, ryM, tiltM, 0, Math.PI)}" fill="none" stroke="${ringCol}" stroke-width="${rn(sw)}" stroke-linecap="round"/>`;
    return glow + backR + circle(cx, cy, radius, fill) + glint + frontR;
  }
  if (style === "striped") {
    const clipMoon = `moonc-${++uid}`;
    g.raw(`<clipPath id="${clipMoon}"><circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(radius)}"/></clipPath>`);
    const tiltM = ri(r, -22, 22);
    const count = 1 + ri(r, 0, 1);
    let bands = "";
    for (let i = 0; i < count; i++) {
      const yOff = (i === 0 ? 0 : (r() < 0.5 ? -1 : 1) * radius * 0.45) + (r() - 0.5) * radius * 0.2;
      bands += `<ellipse cx="${rn(cx)}" cy="${rn(cy + yOff)}" rx="${rn(radius * 1.05)}" ry="${rn(radius * (0.11 + r() * 0.09))}" transform="rotate(${tiltM} ${rn(cx)} ${rn(cy)})" fill="${mixHex(base, p.deep, 0.35)}" opacity="0.35"/>`;
    }
    return glow + circle(cx, cy, radius, fill) + `<g clip-path="url(#${clipMoon})">${bands}</g>` + glint;
  }
  if (style === "cratered") {
    const count = 2 + ri(r, 0, 2);
    let craters = "";
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const d = r() * radius * 0.55;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      const rr = Math.max(0.45, radius * (0.12 + r() * 0.12));
      craters += circle(x, y, rr, mixHex(base, p.deep, 0.45), `opacity="0.4"`);
    }
    return glow + circle(cx, cy, radius, fill) + craters + glint;
  }
  return glow + circle(cx, cy, radius, fill) + glint;
}

function orbitalMoon(cx, cy, radius, p, g, r, style) {
  const chosen = style || pick(r, ORBITAL_MOON_STYLES);
  if (chosen === "twins") {
    const s1 = pick(r, ["orb", "cratered", "striped"]);
    const s2 = pick(r, ["orb", "cratered", "striped", "ringed"]);
    const off = radius * 0.82;
    return moonBody(cx - off, cy + radius * 0.12, radius * 0.66, p, g, r, s1) +
      moonBody(cx + off, cy - radius * 0.18, radius * 0.52, p, g, r, s2);
  }
  return moonBody(cx, cy, radius, p, g, r, chosen);
}

function orbitalTexture(cx, cy, R, p, r, kind, strength = 1) {
  const chosen = kind || pick(r, ORBITAL_TEXTURE_STYLES);
  const op = (v) => Math.max(0, Math.min(1, v * strength)).toFixed(2);
  let s = "";

  if (chosen === "bands") {
    const count = 2 + ri(r, 0, 2);
    for (let i = 0; i < count; i++) {
      const frac = -0.72 + ((i + 0.5 + (r() - 0.5) * 0.45) / count) * 1.44;
      const y = cy + frac * R;
      const rx = R * (0.84 + r() * 0.28);
      const ry = R * (0.07 + r() * 0.09);
      const rot = ri(r, -22, 20);
      const color = pick(r, [p.light, p.deep, p.light, mixHex(p.accent, p.light, 0.4)]);
      const opacity = 0.13 + r() * 0.15;
      s += `<ellipse cx="${rn(cx + (r() - 0.5) * R * 0.24)}" cy="${rn(y)}" rx="${rn(rx)}" ry="${rn(ry)}" transform="rotate(${rot} ${rn(cx)} ${rn(y)})" fill="${color}" opacity="${op(opacity)}"/>`;
    }
  } else if (chosen === "spots") {
    const count = 4 + ri(r, 0, 3);
    for (let i = 0; i < count; i++) {
      const angle = r() * Math.PI * 2;
      const dist = Math.sqrt(r()) * R * 0.64;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;
      const big = i === 0 ? 1.5 : 1;
      const rx = R * (0.06 + r() * 0.08) * big;
      const ry = rx * (0.68 + r() * 0.46);
      const rot = ri(r, 0, 180);
      const color = pick(r, [p.light, p.deep, mixHex(p.accent, p.light, 0.35)]);
      s += `<ellipse cx="${rn(x)}" cy="${rn(y)}" rx="${rn(rx)}" ry="${rn(ry)}" transform="rotate(${rot} ${rn(x)} ${rn(y)})" fill="${color}" opacity="${op(0.17 + r() * 0.12)}"/>`;
    }
  } else if (chosen === "swirl") {
    const a = r() * Math.PI * 2;
    const dist = R * (0.1 + r() * 0.28);
    const sx = cx + Math.cos(a) * dist;
    const sy = cy + Math.sin(a) * dist;
    const spin = r() * Math.PI * 2;
    const turns = 1.6 + r() * 0.7;
    const maxR = R * (0.38 + r() * 0.16);
    const points = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const ang = spin + t * Math.PI * 2 * turns;
      const rad = maxR * (0.12 + 0.88 * t);
      points.push([sx + Math.cos(ang) * rad, sy + Math.sin(ang) * rad * 0.72]);
    }
    const d = smoothOpenPath(points);
    s += `<path d="${d}" fill="none" stroke="${p.deep}" stroke-width="${rn(R * 0.18)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op(0.13)}"/>`;
    s += `<path d="${d}" fill="none" stroke="${p.light}" stroke-width="${rn(R * 0.07)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op(0.32)}"/>`;
    s += circle(sx, sy, R * 0.09, p.deep, `opacity="${op(0.2)}"`);
    s += circle(sx - R * 0.025, sy - R * 0.025, R * 0.035, p.light, `opacity="${op(0.32)}"`);
  } else if (chosen === "craters") {
    const count = 4 + ri(r, 0, 3);
    for (let i = 0; i < count; i++) {
      const angle = r() * Math.PI * 2;
      const dist = Math.sqrt(r()) * R * 0.7;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;
      const rad = R * (0.045 + r() * 0.075) * (i === 0 ? 1.4 : 1);
      s += circle(x, y, rad, mixHex(p.deep, p.shade, 0.3), `opacity="${op(0.18 + r() * 0.07)}"`);
      s += circle(x, y, rad, "none", `stroke="${p.light}" stroke-width="${rn(Math.max(0.7, rad * 0.16))}" opacity="${op(0.24)}"`);
      s += circle(x - rad * 0.28, y - rad * 0.28, rad * 0.36, p.light, `opacity="${op(0.28)}"`);
    }
  } else if (chosen === "clouds") {
    const count = 3 + ri(r, 0, 2);
    for (let i = 0; i < count; i++) {
      const x = cx + (r() - 0.5) * R * 1.1;
      const y = cy + (r() - 0.5) * R * 1.25;
      const rx = R * (0.25 + r() * 0.22);
      const ry = R * (0.035 + r() * 0.035);
      const rot = ri(r, -24, 24);
      s += `<ellipse cx="${rn(x + R * 0.04)}" cy="${rn(y + R * 0.025)}" rx="${rn(rx)}" ry="${rn(ry)}" transform="rotate(${rot} ${rn(x)} ${rn(y)})" fill="${p.deep}" opacity="${op(0.06)}"/>`;
      s += `<ellipse cx="${rn(x)}" cy="${rn(y)}" rx="${rn(rx)}" ry="${rn(ry)}" transform="rotate(${rot} ${rn(x)} ${rn(y)})" fill="${mixHex(p.light, "#ffffff", 0.5)}" opacity="${op(0.2 + r() * 0.13)}"/>`;
    }
  } else if (chosen === "patches") {
    const count = 3 + ri(r, 0, 2);
    for (let i = 0; i < count; i++) {
      const angle = r() * Math.PI * 2;
      const dist = R * (0.16 + r() * 0.32);
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;
      const brx = R * (0.15 + r() * 0.16);
      const bry = brx * (0.58 + r() * 0.35);
      const rot = (angle * 180) / Math.PI + (r() - 0.5) * 40;
      const color = pick(r, [mixHex(p.light, p.accent, 0.4), mixHex(p.light, "#ffffff", 0.25), mixHex(p.accent2, p.light, 0.45)]);
      const d = orbBlobPath(x, y, brx, bry, r, 7 + ri(r, 0, 2));
      s += `<path d="${d}" fill="${color}" opacity="${op(0.28 + r() * 0.2)}" transform="rotate(${rn(rot)} ${rn(x)} ${rn(y)})"/>`;
    }
  } else if (chosen === "speckles") {
    const count = 8 + ri(r, 0, 6);
    for (let i = 0; i < count; i++) {
      const angle = r() * Math.PI * 2;
      const dist = Math.sqrt(r()) * R * 0.78;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;
      const size = R * (0.012 + r() * 0.024) * (i === 0 ? 1.8 : 1);
      const color = pick(r, [p.light, p.accent, p.accent2, mixHex(p.light, "#ffffff", 0.4)]);
      if (i === 0) {
        s += sparkle(x, y, size * 2.4, color, op(0.62));
      } else {
        s += circle(x, y, size, color, `opacity="${op(0.3 + r() * 0.28)}"`);
      }
    }
  } else {
    s += `<ellipse cx="${rn(cx - R * 0.08)}" cy="${rn(cy + R * 0.14)}" rx="${rn(R * 0.86)}" ry="${rn(R * 0.28)}" transform="rotate(-14 ${rn(cx)} ${rn(cy)})" fill="${p.light}" opacity="${op(0.08)}"/>`;
    s += `<ellipse cx="${rn(cx + R * 0.2)}" cy="${rn(cy - R * 0.12)}" rx="${rn(R * 0.55)}" ry="${rn(R * 0.2)}" transform="rotate(-24 ${rn(cx)} ${rn(cy)})" fill="${p.deep}" opacity="${op(0.06)}"/>`;
  }
  return s;
}

function orbitalRinged(p, r) {
  const g = orbitalGrads();
  registerOrbGradients(p, g);
  const cosmic = !!p.dark;
  const cx = 60 + (r() - 0.5) * 0.8;
  const cy = 60 + (r() - 0.5) * 0.8;
  const R = 41.5 + r();
  const tilt = ri(r, -18, 14);
  const ringRx = R + 4 + ri(r, 0, 2);
  const ringRy = Math.max(9, ringRx * (0.22 + r() * 0.07));
  const ringW = 4.2 + r() * 1.3;
  const ringStyle = pick(r, ["single", "double", "triple", "dashed", "pebbles", "halo"]);
  const moons = 1 + ri(r, 0, 2);
  const texture = pick(r, ORBITAL_TEXTURE_STYLES);

  const glow = g.radial("glow", `cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R + 24)}"`, [
    [0, mixHex(p.accent, "#ffffff", 0.42), 0.34],
    [0.52, p.light, 0.24],
    [1, p.light, 0]
  ], "userSpaceOnUse");

  let s = orbitalBackdrop(p, g, 0.2);
  s += orbitalStars(p, r, 8 + ri(r, 0, 4), cosmic, R + 2);
  s += circle(cx, cy, R + 24, glow);

  const ring = orbitalRingSystem(cx, cy, ringRx, ringRy, tilt, ringW, p, g, r, ringStyle);
  s += ring.back;

  const clip = `orb${++uid}-planet`;
  g.raw(`<clipPath id="${clip}"><circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R)}"/></clipPath>`);
  s += circle(cx, cy, R, g.url("orb"));
  s += `<g clip-path="url(#${clip})">`;
  s += orbitalTexture(cx, cy, R, p, r, texture, 0.95);
  s += `<path d="${ellipsePath(cx, cy, ringRx, ringRy, tilt, 0, Math.PI * 2)}" fill="none" stroke="${p.deep}" stroke-width="${rn(ringW + 1.5)}" opacity="0.12"/>`;
  s += `</g>`;
  s += orbHighlight(cx, cy, R, 0.46);
  s += ring.front;

  const moonStyles = ORBITAL_MOON_STYLES;
  const moonStart = ri(r, 0, moonStyles.length - 1);
  for (let i = 0; i < moons; i++) {
    const angle = Math.PI * (0.14 + (0.72 * (i + 0.5)) / moons + (r() - 0.5) * 0.06);
    const [mx, my] = ellipsePoint(cx, cy, ringRx, ringRy, angle, tilt);
    const mr = 3.2 + r() * 2.0;
    const style = moonStyles[(moonStart + i * 2 + ri(r, 0, 1)) % moonStyles.length];
    s += orbitalMoon(mx, my, mr, p, g, r, style);
  }
  s += orbitalSparkles(p, r, 2, cosmic, R + 3);
  return g.defs() + s;
}

function orbitalBinary(p, r) {
  const g = orbitalGrads();
  registerOrbGradients(p, g);
  const cosmic = !!p.dark;
  const RA = 39 + r() * 1.5;
  const RB = 13 + ri(r, 0, 2);
  const ax = 51 + (r() - 0.5) * 1.2;
  const ay = 64 + (r() - 0.5) * 1.2;
  const bx = 92 + (r() - 0.5) * 1.4;
  const by = 34 + (r() - 0.5) * 1.6;
  const tilt = ri(r, -22, -12);
  const orbitCx = 60;
  const orbitCy = 57;
  const orbitRx = 45 + ri(r, 0, 2);
  const orbitRy = 16 + ri(r, 0, 2);
  const bRingRx = Math.min(20, RB + 4 + ri(r, 0, 2));
  const bRingRy = bRingRx * (0.28 + r() * 0.08);
  const bTilt = -22 + (r() - 0.5) * 14;
  const bRingStyle = pick(r, ["single", "double", "triple", "dashed", "pebbles", "halo"]);
  const secondaryFill = r() < 0.5 ? g.url("accent2") : g.url("accent");
  const texture = pick(r, ORBITAL_TEXTURE_STYLES);

  const orbitGrad = g.linear("orbit", `x1="${rn(orbitCx - orbitRx)}" y1="${rn(orbitCy - orbitRy)}" x2="${rn(orbitCx + orbitRx)}" y2="${rn(orbitCy + orbitRy)}"`, [
    [0, p.light, 0.15],
    [0.28, mixHex(p.accent, "#ffffff", 0.4), 0.85],
    [0.68, p.accent2, 0.8],
    [1, p.light, 0.15]
  ]);
  const orbitHi = g.linear("orbitHi", `x1="${rn(orbitCx - orbitRx)}" y1="${rn(orbitCy - orbitRy)}" x2="${rn(orbitCx + orbitRx)}" y2="${rn(orbitCy + orbitRy)}"`, [
    [0, "#ffffff", 0.7],
    [0.5, p.light, 0.4],
    [1, "#ffffff", 0]
  ]);
  const glowA = g.radial("glowA", `cx="${rn(ax)}" cy="${rn(ay)}" r="${rn(RA + 16)}"`, [
    [0, mixHex(p.body, "#ffffff", 0.35), 0.3],
    [0.56, p.light, 0.18],
    [1, p.light, 0]
  ], "userSpaceOnUse");
  const glowB = g.radial("glowB", `cx="${rn(bx)}" cy="${rn(by)}" r="${rn(RB + 16)}"`, [
    [0, mixHex(p.accent2, "#ffffff", 0.35), 0.28],
    [0.56, p.accent2, 0.15],
    [1, p.accent2, 0]
  ], "userSpaceOnUse");

  let s = orbitalBackdrop(p, g, 0.2);
  s += orbitalStars(p, r, 11 + ri(r, 0, 3), cosmic, 38);
  s += circle(ax, ay, RA + 16, glowA);
  s += circle(bx, by, RB + 16, glowB);

  const orbitPath = ellipsePath(orbitCx, orbitCy, orbitRx, orbitRy, tilt, 0, Math.PI * 2);
  s += `<path d="${orbitPath}" fill="none" stroke="${orbitGrad}" stroke-width="7" opacity="0.2" stroke-linecap="round"/>`;
  s += `<path d="${orbitPath}" fill="none" stroke="${orbitGrad}" stroke-width="2.4" stroke-linecap="round"/>`;
  s += `<path d="${orbitPath}" fill="none" stroke="${orbitHi}" stroke-width="1" stroke-linecap="round"/>`;

  const bRing = orbitalRingSystem(bx, by, bRingRx, bRingRy, bTilt, 2.6, p, g, r, bRingStyle);
  s += bRing.back;
  s += circle(bx, by, RB, secondaryFill);
  s += orbHighlight(bx, by, RB, 0.56);
  s += bRing.front;

  const clip = `orb${++uid}-planet`;
  g.raw(`<clipPath id="${clip}"><circle cx="${rn(ax)}" cy="${rn(ay)}" r="${rn(RA)}"/></clipPath>`);
  s += circle(ax, ay, RA, g.url("orb"));
  s += `<g clip-path="url(#${clip})">${orbitalTexture(ax, ay, RA, p, r, texture, 0.95)}</g>`;
  s += orbHighlight(ax, ay, RA, 0.46);

  let satAngle = (r() - 0.5) * 0.55;
  let [sx, sy] = ellipsePoint(orbitCx, orbitCy, orbitRx, orbitRy, satAngle, tilt);
  if (Math.hypot(sx - ax, sy - ay) < RA + 6) {
    satAngle = 0;
    [sx, sy] = ellipsePoint(orbitCx, orbitCy, orbitRx, orbitRy, satAngle, tilt);
  }
  const sr = 2.8 + r() * 1.0;
  const satStyle = pick(r, ORBITAL_MOON_STYLES);
  s += orbitalMoon(sx, sy, sr, p, g, r, satStyle);

  s += orbitalSparkles(p, r, 2, cosmic, 42);
  return g.defs() + s;
}
