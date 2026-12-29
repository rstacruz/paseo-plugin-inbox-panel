// Soft-gradient Orbital variants: Comet, Galaxy, Banded, Terra, Eclipse, Aurora.

function orbitalComet(p, r) {
  const g = orbitalGrads();
  const cosmic = !!p.dark;
  const hx = 37 + ri(r, 0, 2);
  const hy = 80 - ri(r, 0, 2);
  const R = 30 + ri(r, 0, 3);
  const tipX = 104 + ri(r, 0, 4);
  const tipY = 17 + ri(r, 0, 7);
  const dx = tipX - hx;
  const dy = tipY - hy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const vx = -uy;
  const vy = ux;
  const bend = (r() - 0.5) * 24;
  const midX = (hx + tipX) / 2;
  const midY = (hy + tipY) / 2;
  const wisp = r() < 0.68;
  const texture = pick(r, ["craters", "bands", "speckles", "plain"]);
  const hasMoon = r() < 0.55;

  const headGrad = g.radial("head", 'cx="0.36" cy="0.32" r="0.82" fx="0.27" fy="0.23"', [
    [0, mixHex(p.light, "#ffffff", 0.65)],
    [0.3, p.light],
    [0.58, p.body],
    [0.86, p.shade],
    [1, mixHex(p.shade, p.deep, 0.72)]
  ]);
  const tailSoft = g.linear("tailSoft", `x1="${rn(hx)}" y1="${rn(hy)}" x2="${rn(tipX)}" y2="${rn(tipY)}"`, [
    [0, mixHex(p.body, "#ffffff", 0.55), 0.8],
    [0.28, mixHex(p.body, "#ffffff", 0.25), 0.62],
    [0.6, p.accent2, 0.36],
    [1, p.accent2, 0]
  ]);
  const tailMain = g.linear("tailMain", `x1="${rn(hx)}" y1="${rn(hy)}" x2="${rn(tipX)}" y2="${rn(tipY)}"`, [
    [0, "#ffffff", 0.95],
    [0.22, p.light, 0.85],
    [0.55, p.body, 0.58],
    [0.82, p.accent2, 0.26],
    [1, p.accent2, 0]
  ]);
  const tailCore = g.linear("tailCore", `x1="${rn(hx)}" y1="${rn(hy)}" x2="${rn(tipX)}" y2="${rn(tipY)}"`, [
    [0, "#ffffff", 0.95],
    [0.45, p.light, 0.58],
    [0.8, p.light, 0.14],
    [1, p.light, 0]
  ]);
  const glow = g.radial("glow", `cx="${rn(hx)}" cy="${rn(hy)}" r="${rn(R + 22)}"`, [
    [0, mixHex(p.light, "#ffffff", 0.35), 0.46],
    [0.46, p.body, 0.22],
    [1, p.body, 0]
  ], "userSpaceOnUse");

  let s = orbitalBackdrop(p, g, 0.26);
  s += orbitalStars(p, r, 11 + ri(r, 0, 4), cosmic);
  s += circle(hx, hy, R + 22, glow);

  const softC = [midX + vx * (bend + 6), midY + vy * (bend + 6)];
  const mainC = [midX + vx * bend, midY + vy * bend];
  const coreC = [midX + vx * (bend - 2), midY + vy * (bend - 2)];
  const tailPath = (c) => `M ${rn(hx)} ${rn(hy)} Q ${rn(c[0])} ${rn(c[1])} ${rn(tipX)} ${rn(tipY)}`;

  s += `<path d="${tailPath(softC)}" fill="none" stroke="${tailSoft}" stroke-width="${rn(R * 0.82)}" stroke-linecap="round"/>`;
  s += `<path d="${tailPath(mainC)}" fill="none" stroke="${tailMain}" stroke-width="${rn(R * 0.42)}" stroke-linecap="round"/>`;
  if (wisp) {
    const wispEnd = quadPoint([hx, hy], mainC, [tipX, tipY], 0.88);
    const wx = wispEnd[0] - vx * 11;
    const wy = wispEnd[1] - vy * 11;
    const wc = [midX - vx * (bend * 0.6 + 16), midY - vy * (bend * 0.6 + 16)];
    s += `<path d="M ${rn(hx)} ${rn(hy)} Q ${rn(wc[0])} ${rn(wc[1])} ${rn(wx)} ${rn(wy)}" fill="none" stroke="${tailMain}" stroke-width="${rn(R * 0.22)}" stroke-linecap="round" opacity="0.55"/>`;
  }
  s += `<path d="${tailPath(coreC)}" fill="none" stroke="${tailCore}" stroke-width="${rn(R * 0.15)}" stroke-linecap="round"/>`;

  const dustPts = [0.34, 0.55, 0.72];
  for (let i = 0; i < dustPts.length; i++) {
    if (i > 0 && r() < 0.25) continue;
    const [px, py] = quadPoint([hx, hy], mainC, [tipX, tipY], dustPts[i]);
    const off = (r() - 0.5) * R * 0.42;
    const dxp = px + vx * off;
    const dyp = py + vy * off;
    const size = 1.3 + r() * 1.4;
    if (r() < 0.5) s += sparkle(dxp, dyp, size + 0.7, p.light, 0.85);
    else s += circle(dxp, dyp, size, "#ffffff", `opacity="0.65"`);
  }

  const headClip = `orb${++uid}-comet`;
  g.raw(`<clipPath id="${headClip}"><circle cx="${hx}" cy="${hy}" r="${R}"/></clipPath>`);
  s += circle(hx, hy, R, headGrad);
  s += `<g clip-path="url(#${headClip})">${orbitalTexture(hx, hy, R, p, r, texture, 0.85)}</g>`;
  s += orbHighlight(hx, hy, R, 0.54);

  if (hasMoon) {
    const mx = 88 + ri(r, 0, 8);
    const my = 90 + ri(r, 0, 8);
    const mr = 3.2 + r() * 1.6;
    s += orbitalMoon(mx, my, mr, p, g, r, pick(r, ORBITAL_MOON_STYLES));
  }

  const sp1 = [84 + ri(r, 0, 10), 89 + ri(r, 0, 8)];
  const sp2 = [14 + ri(r, 0, 7), 31 + ri(r, 0, 10)];
  s += circle(sp1[0], sp1[1], 7.5, p.accent, `opacity="0.16"`);
  s += sparkle(sp1[0], sp1[1], 3.6, p.accent, 0.9);
  s += sparkle(sp2[0], sp2[1], 2.6, p.accent2, 0.85);
  return g.defs() + s;
}

function orbitalGalaxy(p, r) {
  const g = orbitalGrads();
  const register = (name, cx, cy, rOuter, stops) => {
    g.radial(name, `cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(rOuter)}"`, stops, "userSpaceOnUse");
    return g.url(name);
  };
  const cx = 60 + (r() - 0.5) * 2;
  const cy = 60 + (r() - 0.5) * 2;
  const coreR = 6.5 + r() * 3.2;
  const rotation = r() * Math.PI * 2;
  const sweep = Math.PI * (1.58 + r() * 0.38);
  const rOuter = 42 + ri(r, 0, 3);
  const yScale = 0.82 + r() * 0.14;
  const armCount = r() < 0.38 ? 3 : 2;
  const secondary = r() < 0.62 ? 2 : 0;
  const hasMini = r() < 0.56;

  const coreGrad = g.radial("core", 'cx="0.36" cy="0.32" r="0.82" fx="0.27" fy="0.23"', [
    [0, "#ffffff"],
    [0.35, mixHex(p.accent, "#ffffff", 0.55)],
    [0.7, p.accent],
    [0.92, mixHex(p.accent, p.body, 0.45)],
    [1, mixHex(p.accent, p.body, 0.75)]
  ]);
  const halo = register("halo", cx, cy, rOuter + 8, [
    [0, mixHex(p.accent, "#ffffff", 0.55), 0.5],
    [0.35, mixHex(p.accent, "#ffffff", 0.2), 0.26],
    [0.7, p.body, 0.11],
    [1, p.body, 0]
  ]);
  const armGrad = register("arm", cx, cy, rOuter + 7, [
    [0, "#ffffff", 0.95],
    [0.16, mixHex(p.light, "#ffffff", 0.4), 0.85],
    [0.38, p.light, 0.78],
    [0.62, p.body, 0.58],
    [0.85, p.accent2, 0.4],
    [1, p.accent2, 0]
  ]);
  const armGradFaint = register("armFaint", cx, cy, rOuter + 2, [
    [0, p.light, 0.55],
    [0.4, p.accent2, 0.36],
    [0.8, p.accent2, 0.15],
    [1, p.accent2, 0]
  ]);
  const armHi = register("armHi", cx, cy, rOuter, [
    [0, "#ffffff", 0.72],
    [0.3, p.light, 0.44],
    [0.7, p.light, 0.15],
    [1, p.light, 0]
  ]);

  function spiralRibbon(a0, rEnd, wMax, sweepAmt, dir) {
    const steps = 32;
    const centers = [];
    const widths = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = a0 + dir * sweepAmt * t;
      const rad = 4 + (rEnd - 4) * Math.pow(t, 0.9);
      centers.push([cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad * yScale]);
      widths.push(0.5 + wMax * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.65)), 0.9));
    }
    const left = [];
    const right = [];
    for (let i = 0; i <= steps; i++) {
      const prev = centers[Math.max(0, i - 1)];
      const next = centers[Math.min(steps, i + 1)];
      let tx = next[0] - prev[0];
      let ty = next[1] - prev[1];
      const mag = Math.hypot(tx, ty) || 1;
      tx /= mag;
      ty /= mag;
      const nx = -ty;
      const ny = tx;
      const w = widths[i];
      left.push([centers[i][0] + nx * w, centers[i][1] + ny * w]);
      right.push([centers[i][0] - nx * w, centers[i][1] - ny * w]);
    }
    return left.concat(right.reverse()).map(([x, y]) => `${rn(x)},${rn(y)}`).join(" ");
  }

  let s = orbitalBackdrop(p, g, 0.22, true);
  s += orbitalStars(p, r, 15 + ri(r, 0, 5), true);
  s += circle(cx, cy, rOuter + 8, halo);

  const ribbonPath = (a0, rEnd, wMax, sweepAmt, dir, fill, opacity = 1) => {
    const points = spiralRibbon(a0, rEnd, wMax, sweepAmt, dir);
    return `<polygon points="${points}" fill="${fill}"${opacity === 1 ? "" : ` opacity="${opacity}"`}/>`;
  };

  if (secondary) {
    for (let i = 0; i < secondary; i++) {
      const a0 = rotation + Math.PI / 2 + Math.PI * i + (r() - 0.5) * 0.3;
      s += ribbonPath(a0, rOuter * (0.62 + r() * 0.16), 3.8 + r() * 1.2, sweep * (0.6 + r() * 0.14), 1, armGradFaint, 0.85);
    }
  }
  for (let i = 0; i < armCount; i++) {
    const a0 = rotation + (Math.PI * 2 * i) / armCount;
    s += ribbonPath(a0, rOuter, 7.6 + r() * 2.0, sweep * (0.92 + r() * 0.08), 1, armGrad);
  }
  for (let i = 0; i < armCount; i++) {
    const a0 = rotation + (Math.PI * 2 * i) / armCount - 0.08;
    s += ribbonPath(a0, rOuter * 0.83, 2.1 + r() * 0.6, sweep * 0.92, 1, armHi, 0.8);
  }

  s += circle(cx, cy, coreR * 2.8, halo);
  s += circle(cx, cy, coreR, coreGrad);
  s += orbHighlight(cx, cy, coreR, 0.62);

  if (hasMini) {
    const corners = [
      [24 + r() * 4, 24 + r() * 4],
      [92 + r() * 4, 22 + r() * 4],
      [24 + r() * 4, 92 + r() * 4],
      [92 + r() * 4, 92 + r() * 4]
    ];
    const c = corners[ri(r, 0, corners.length - 1)];
    const mr = 4.2 + r() * 1.6;
    s += orbitalMoon(c[0], c[1], mr, p, g, r, pick(r, ["orb", "cratered", "ringed", "striped", "star", "twins", "crescent"]));
  }

  const sp1 = [26 + ri(r, 0, 8), 18 + ri(r, 0, 8)];
  const sp2 = [92 + ri(r, 0, 8), 92 + ri(r, 0, 8)];
  s += circle(sp1[0], sp1[1], 8, p.accent, `opacity="0.16"`);
  s += sparkle(sp1[0], sp1[1], 4, p.accent, 0.9);
  s += sparkle(sp2[0], sp2[1], 2.8, p.accent2, 0.85);
  return g.defs() + s;
}

function orbitalBanded(p, r) {
  const g = orbitalGrads();
  registerOrbGradients(p, g);
  const cosmic = !!p.dark;
  const cx = 60 + (r() - 0.5) * 0.8;
  const cy = 60 + (r() - 0.5) * 0.8;
  const R = 41.5 + r();
  const tilt = ri(r, -18, 18);
  const bandCount = 4 + ri(r, 0, 2);
  const bandMode = pick(r, ["zones", "zones", "ribbons"]);
  const stormType = pick(r, ["oval", "swirl", "spots", "clouds"]);
  const swap = r() < 0.5;
  const bandA = swap ? p.accent : p.accent2;
  const bandB = swap ? p.accent2 : p.accent;
  const moons = 1 + ri(r, 0, 1);
  const orbitTilt = tilt + 60 + (r() - 0.5) * 24;
  const orbitRx = R + 7 + r() * 2;
  const orbitRy = R * (0.22 + r() * 0.06);

  const glow = g.radial("glow", `cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R + 22)}"`, [
    [0, mixHex(bandA, "#ffffff", 0.42), 0.34],
    [0.55, p.light, 0.22],
    [1, p.light, 0]
  ], "userSpaceOnUse");
  const zoneGrad = g.linear("zone", `x1="${rn(cx - R)}" y1="${rn(cy - R * 0.75)}" x2="${rn(cx + R)}" y2="${rn(cy + R * 0.75)}"`, [
    [0, mixHex(bandA, "#ffffff", 0.45), 0.72],
    [0.45, bandA, 0.45],
    [1, mixHex(bandA, p.deep, 0.35), 0.3]
  ]);
  const zoneGrad2 = g.linear("zone2", `x1="${rn(cx - R)}" y1="${rn(cy + R * 0.75)}" x2="${rn(cx + R)}" y2="${rn(cy - R * 0.75)}"`, [
    [0, mixHex(bandB, "#ffffff", 0.4), 0.6],
    [0.5, bandB, 0.36],
    [1, mixHex(bandB, p.deep, 0.4), 0.25]
  ]);
  const orbitGrad = g.linear("orbit", `x1="${rn(cx - orbitRx)}" y1="${rn(cy - orbitRy)}" x2="${rn(cx + orbitRx)}" y2="${rn(cy + orbitRy)}"`, [
    [0, p.light, 0.2],
    [0.3, bandA, 0.75],
    [0.7, bandB, 0.7],
    [1, p.light, 0.2]
  ]);

  let s = orbitalBackdrop(p, g, 0.2);
  s += orbitalStars(p, r, 9 + ri(r, 0, 4), cosmic, R + 2);
  s += circle(cx, cy, R + 22, glow);

  const orbitPath = ellipsePath(cx, cy, orbitRx, orbitRy, orbitTilt, 0, Math.PI * 2);
  s += `<path d="${orbitPath}" fill="none" stroke="${orbitGrad}" stroke-width="1.8" stroke-linecap="round"/>`;

  const clip = `orb${++uid}-planet`;
  g.raw(`<clipPath id="${clip}"><circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R)}"/></clipPath>`);
  s += circle(cx, cy, R, g.url("orb"));
  s += `<g clip-path="url(#${clip})">`;
  if (bandMode === "ribbons") {
    for (let i = 0; i < bandCount; i++) {
      const yBase = cy + (-0.68 + (i / Math.max(1, bandCount - 1)) * 1.36) * R + (r() - 0.5) * R * 0.06;
      const amp = R * (0.02 + r() * 0.04);
      const phase = r() * Math.PI * 2;
      const cycles = 1.1 + r() * 1.1;
      const pts = [];
      for (let j = 0; j <= 20; j++) {
        const t = j / 20;
        const x = cx - R * 1.08 + t * R * 2.16;
        const y = yBase + Math.sin(phase + t * Math.PI * 2 * cycles) * amp;
        pts.push([x, y]);
      }
      const fill = i % 3 === 0 ? zoneGrad : i % 3 === 1 ? zoneGrad2 : p.light;
      const width = R * (i % 3 === 2 ? 0.045 : 0.08 + r() * 0.05);
      const opacity = i % 3 === 2 ? 0.16 + r() * 0.12 : 0.3 + r() * 0.14;
      s += `<path d="${smoothOpenPath(pts)}" fill="none" stroke="${fill}" stroke-width="${rn(width)}" stroke-linecap="round" opacity="${opacity.toFixed(2)}"/>`;
    }
  } else {
    for (let i = 0; i < bandCount; i++) {
      const frac = -0.74 + ((i + 0.5) / bandCount) * 1.48 + (r() - 0.5) * 0.12;
      const y = cy + frac * R;
      const rx = R * (0.92 + r() * 0.24);
      const ry = R * (0.07 + r() * 0.09);
      const rot = tilt + ri(r, -6, 6);
      const fill = i % 3 === 0 ? zoneGrad : i % 3 === 1 ? (r() < 0.5 ? p.light : zoneGrad2) : p.deep;
      const opacity = i % 3 === 0 || i % 3 === 1 ? 0.28 + r() * 0.15 : 0.08 + r() * 0.08;
      s += `<ellipse cx="${rn(cx + (r() - 0.5) * R * 0.12)}" cy="${rn(y)}" rx="${rn(rx)}" ry="${rn(ry)}" transform="rotate(${rot} ${rn(cx)} ${rn(y)})" fill="${fill}" opacity="${opacity.toFixed(2)}"/>`;
    }
  }
  if (stormType === "oval") {
    const side = r() < 0.5 ? -1 : 1;
    const sx = cx + side * R * (0.14 + r() * 0.3);
    const sy = cy + R * (0.06 + r() * 0.28);
    const srx = R * (0.17 + r() * 0.09);
    const sry = srx * (0.55 + r() * 0.18);
    const rot = ri(r, -18, 18);
    s += `<ellipse cx="${rn(sx)}" cy="${rn(sy)}" rx="${rn(srx)}" ry="${rn(sry)}" transform="rotate(${rot} ${rn(sx)} ${rn(sy)})" fill="${bandA}" opacity="0.62"/>`;
    s += `<ellipse cx="${rn(sx - srx * 0.15)}" cy="${rn(sy - sry * 0.12)}" rx="${rn(srx * 0.58)}" ry="${rn(sry * 0.55)}" transform="rotate(${rot} ${rn(sx)} ${rn(sy)})" fill="${p.light}" opacity="0.44"/>`;
    s += `<ellipse cx="${rn(sx)}" cy="${rn(sy)}" rx="${rn(srx)}" ry="${rn(sry)}" transform="rotate(${rot} ${rn(sx)} ${rn(sy)})" fill="none" stroke="${p.light}" stroke-width="1.4" opacity="0.5"/>`;
  } else if (stormType === "swirl") {
    s += orbitalTexture(cx, cy, R, p, r, "swirl", 0.85);
  } else if (stormType === "spots") {
    s += orbitalTexture(cx, cy, R, p, r, "spots", 0.72);
  } else {
    s += orbitalTexture(cx, cy, R, p, r, "clouds", 0.8);
  }
  s += `</g>`;
  s += orbHighlight(cx, cy, R, 0.44);

  for (let i = 0; i < moons; i++) {
    const angle = i === 0 ? 0.04 : 0.96;
    const [mx, my] = ellipsePoint(cx, cy, orbitRx, orbitRy, angle * Math.PI, orbitTilt);
    const mr = 3.0 + r() * 1.7;
    s += orbitalMoon(mx, my, mr, p, g, r, pick(r, ORBITAL_MOON_STYLES));
  }

  s += orbitalSparkles(p, r, 2, cosmic, R + 3);
  return g.defs() + s;
}

function orbitalTerra(p, r) {
  const g = orbitalGrads();
  registerOrbGradients(p, g);
  const cosmic = !!p.dark;
  const cx = 60 + (r() - 0.5) * 0.8;
  const cy = 60 + (r() - 0.5) * 0.8;
  const R = 41.5 + r();
  const rotation = r() * Math.PI * 2;
  const terrainType = pick(r, ["continents", "continents", "archipelago"]);
  const blobCount = terrainType === "archipelago" ? 6 + ri(r, 0, 2) : 3 + ri(r, 0, 1);
  const cloudCount = 2 + ri(r, 0, 2);
  const landMix = 0.25 + r() * 0.32;

  const landGrad = g.linear("land", `x1="${rn(cx - R)}" y1="${rn(cy - R)}" x2="${rn(cx + R)}" y2="${rn(cy + R)}"`, [
    [0, mixHex(p.light, p.accent, landMix * 0.7)],
    [0.48, mixHex(p.light, p.accent, landMix)],
    [1, mixHex(p.body, p.accent, landMix * 1.1)]
  ]);
  const cloudGrad = g.linear("cloud", `x1="${rn(cx - R)}" y1="${rn(cy - R * 0.4)}" x2="${rn(cx + R)}" y2="${rn(cy + R * 0.4)}"`, [
    [0, "#ffffff", 0.72],
    [0.55, mixHex(p.light, "#ffffff", 0.6), 0.48],
    [1, p.light, 0.18]
  ]);
  const glow = g.radial("glow", `cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R + 20)}"`, [
    [0, mixHex(p.light, "#ffffff", 0.4), 0.34],
    [0.55, p.light, 0.2],
    [1, p.light, 0]
  ], "userSpaceOnUse");

  let s = orbitalBackdrop(p, g, 0.18);
  s += orbitalStars(p, r, 9 + ri(r, 0, 4), cosmic, R + 2);
  s += circle(cx, cy, R + 20, glow);

  const clip = `orb${++uid}-terra`;
  g.raw(`<clipPath id="${clip}"><circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R)}"/></clipPath>`);
  s += circle(cx, cy, R, g.url("orb"));
  s += `<g clip-path="url(#${clip})">`;
  for (let i = 0; i < blobCount; i++) {
    const angle = rotation + (Math.PI * 2 * i) / blobCount + (r() - 0.5) * (terrainType === "archipelago" ? 0.7 : 0.5);
    const dist = R * (terrainType === "archipelago" ? 0.18 + r() * 0.44 : 0.25 + r() * 0.23);
    const bx = cx + Math.cos(angle) * dist;
    const by = cy + Math.sin(angle) * dist;
    const brx = R * (terrainType === "archipelago" ? 0.09 + r() * 0.11 : 0.2 + r() * 0.17);
    const bry = brx * (0.55 + r() * 0.36);
    const rot = (angle * 180) / Math.PI + (r() - 0.5) * 42;
    const d = orbBlobPath(bx, by, brx, bry, r, 8 + ri(r, 0, 2));
    s += `<path d="${d}" fill="${g.url("land")}" opacity="${(0.74 + r() * 0.2).toFixed(2)}" transform="rotate(${rn(rot)} ${rn(bx)} ${rn(by)})"/>`;
  }
  s += `<ellipse cx="${rn(cx + R * 0.24)}" cy="${rn(cy + R * 0.34)}" rx="${rn(R * 0.92)}" ry="${rn(R * 0.52)}" fill="${p.deep}" opacity="0.12"/>`;
  for (let i = 0; i < cloudCount; i++) {
    const cxp = cx + (r() - 0.5) * R * 1.1;
    const cyp = cy + (r() - 0.5) * R * 1.15;
    const crx = R * (0.2 + r() * 0.22);
    const cry = R * (0.04 + r() * 0.035);
    const rot = ri(r, -26, 26);
    s += `<ellipse cx="${rn(cxp)}" cy="${rn(cyp)}" rx="${rn(crx)}" ry="${rn(cry)}" transform="rotate(${rot} ${rn(cxp)} ${rn(cyp)})" fill="${g.url("cloud")}"/>`;
    if (r() < 0.55) {
      const cx2 = cxp + (r() - 0.5) * crx * 0.5;
      const cy2 = cyp + (r() < 0.5 ? -1 : 1) * cry * 1.3;
      s += `<ellipse cx="${rn(cx2)}" cy="${rn(cy2)}" rx="${rn(crx * 0.62)}" ry="${rn(cry * 0.8)}" transform="rotate(${rot} ${rn(cx2)} ${rn(cy2)})" fill="${g.url("cloud")}" opacity="0.75"/>`;
    }
  }
  s += `</g>`;
  s += `<circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R + 1.4)}" fill="none" stroke="${mixHex(p.light, "#ffffff", 0.4)}" stroke-width="2" opacity="0.46"/>`;
  s += orbHighlight(cx, cy, R, 0.42);

  const corners = [
    [22 + r() * 4, 22 + r() * 4],
    [94 + r() * 4, 22 + r() * 4],
    [94 + r() * 4, 94 + r() * 4],
    [22 + r() * 4, 94 + r() * 4]
  ];
  const mc = corners[ri(r, 0, corners.length - 1)];
  const mr = 4.0 + r() * 1.7;
  s += orbitalMoon(mc[0], mc[1], mr, p, g, r, pick(r, ORBITAL_MOON_STYLES));

  s += orbitalSparkles(p, r, 2, cosmic, R + 3);
  return g.defs() + s;
}

function orbitalEclipse(p, r) {
  const g = orbitalGrads();
  const cx = 60 + (r() - 0.5) * 0.6;
  const cy = 60 + (r() - 0.5) * 0.6;
  const R = 41.5 + r();
  const rimAngle = -Math.PI * 0.75 + (r() - 0.5) * 0.42;
  const rimWidth = R * (0.13 + r() * 0.08);
  const ox = cx - Math.cos(rimAngle) * rimWidth;
  const oy = cy - Math.sin(rimAngle) * rimWidth;
  const darkTexture = pick(r, ["craters", "bands", "swirl", "plain"]);

  const brightGrad = g.radial("bright", 'cx="0.36" cy="0.32" r="0.82" fx="0.27" fy="0.23"', [
    [0, "#ffffff"],
    [0.32, mixHex(p.light, "#ffffff", 0.5)],
    [0.68, p.light],
    [1, p.accent]
  ]);
  const darkGrad = g.radial("dark", 'cx="0.42" cy="0.38" r="0.82" fx="0.33" fy="0.28"', [
    [0, mixHex(p.shade, p.body, 0.42)],
    [0.4, mixHex(p.shade, p.deep, 0.45)],
    [0.76, mixHex(p.deep, p.ink, 0.33)],
    [1, mixHex(p.ink, "#000000", 0.28)]
  ]);
  const rimGrad = g.linear("rim", `x1="${rn(cx - R)}" y1="${rn(cy - R)}" x2="${rn(cx + R)}" y2="${rn(cy + R)}"`, [
    [0, mixHex(p.light, "#ffffff", 0.55)],
    [0.4, p.accent],
    [1, p.accent2]
  ]);
  const glow = g.radial("glow", `cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R + 22)}"`, [
    [0, mixHex(p.accent, "#ffffff", 0.35), 0.34],
    [0.45, p.accent, 0.18],
    [0.78, p.accent2, 0.08],
    [1, p.accent2, 0]
  ], "userSpaceOnUse");

  let s = orbitalBackdrop(p, g, 0.3, true);
  s += orbitalStars(p, r, 17 + ri(r, 0, 5), true);
  s += circle(cx, cy, R + 22, glow);

  const clip = `orb${++uid}-eclipse`;
  g.raw(`<clipPath id="${clip}"><circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R)}"/></clipPath>`);
  s += `<g clip-path="url(#${clip})">`;
  s += circle(cx, cy, R, g.url("bright"));
  s += circle(ox, oy, R, g.url("dark"));
  s += orbitalTexture(cx, cy, R, p, r, darkTexture, 0.32);
  s += `<ellipse cx="${rn(cx + R * 0.18)}" cy="${rn(cy + R * 0.15)}" rx="${rn(R * 0.82)}" ry="${rn(R * 0.22)}" transform="rotate(-18 ${rn(cx)} ${rn(cy)})" fill="${p.deep}" opacity="0.12"/>`;
  s += `</g>`;
  s += `<circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R + 2.2)}" fill="none" stroke="${g.url("rim")}" stroke-width="5.5" opacity="0.16"/>`;
  s += `<circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R + 0.8)}" fill="none" stroke="${g.url("rim")}" stroke-width="2.2" opacity="0.88"/>`;

  const gx = cx + Math.cos(rimAngle) * R;
  const gy = cy + Math.sin(rimAngle) * R;
  s += circle(gx, gy, 10, mixHex(p.accent, "#ffffff", 0.4), `opacity="0.24"`);
  s += sparkle(gx, gy, 4.8, "#ffffff", 0.95);
  const gx2 = cx + Math.cos(rimAngle + 0.32) * R;
  const gy2 = cy + Math.sin(rimAngle + 0.32) * R;
  s += sparkle(gx2, gy2, 2.6, mixHex(p.accent, "#ffffff", 0.5), 0.9);

  const corners = [
    [88 + r() * 5, 88 + r() * 5],
    [23 + r() * 5, 88 + r() * 5],
    [88 + r() * 5, 23 + r() * 5],
    [23 + r() * 5, 23 + r() * 5]
  ];
  const mc = corners[ri(r, 0, corners.length - 1)];
  const mr = 4.0 + r() * 1.6;
  s += orbitalMoon(mc[0], mc[1], mr, p, g, r, pick(r, ORBITAL_MOON_STYLES));

  s += orbitalSparkles(p, r, 2, true, R + 3);
  return g.defs() + s;
}

function orbitalAurora(p, r) {
  const g = orbitalGrads();
  registerOrbGradients(p, g);
  const cx = 60 + (r() - 0.5) * 0.6;
  const cy = 60 + (r() - 0.5) * 0.6;
  const R = 41.5 + r();
  const ribbonCount = 3 + ri(r, 0, 1);
  const phase = r() * Math.PI * 2;
  const swap = r() < 0.5;
  const surfaceTexture = pick(r, ["bands", "spots", "swirl", "plain"]);
  const auroraA = g.linear("aurora", `x1="${rn(cx - R)}" y1="${rn(cy - R * 0.3)}" x2="${rn(cx + R)}" y2="${rn(cy + R * 0.3)}"`, [
    [0, p.accent, 0.68],
    [0.3, mixHex(p.accent, p.light, 0.4), 0.85],
    [0.62, p.light, 0.9],
    [0.84, p.accent2, 0.8],
    [1, mixHex(p.accent2, p.light, 0.3), 0.55]
  ]);
  const auroraB = g.linear("auroraB", `x1="${rn(cx - R)}" y1="${rn(cy + R * 0.3)}" x2="${rn(cx + R)}" y2="${rn(cy - R * 0.3)}"`, [
    [0, p.accent2, 0.68],
    [0.38, mixHex(p.accent2, p.light, 0.35), 0.82],
    [0.68, p.light, 0.88],
    [1, p.accent, 0.55]
  ]);
  const glow = g.radial("glow", `cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R + 22)}"`, [
    [0, mixHex(p.accent2, "#ffffff", 0.35), 0.3],
    [0.5, p.light, 0.2],
    [1, p.light, 0]
  ], "userSpaceOnUse");

  let s = orbitalBackdrop(p, g, 0.24, true);
  s += orbitalStars(p, r, 16 + ri(r, 0, 5), true);
  s += circle(cx, cy, R + 22, glow);

  const clip = `orb${++uid}-aurora`;
  g.raw(`<clipPath id="${clip}"><circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R)}"/></clipPath>`);
  s += circle(cx, cy, R, g.url("orb"));
  s += `<g clip-path="url(#${clip})">`;
  s += `<ellipse cx="${rn(cx)}" cy="${rn(cy - R * 0.42)}" rx="${rn(R * 0.95)}" ry="${rn(R * 0.4)}" fill="${p.deep}" opacity="0.28"/>`;
  s += orbitalTexture(cx, cy, R, p, r, surfaceTexture, 0.55);
  for (let d = 0; d < 4 + ri(r, 0, 3); d++) {
    const a = r() * Math.PI * 2;
    const rad = Math.sqrt(r()) * R * 0.82;
    s += circle(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 0.7 + r() * 1.0, "#ffffff", `opacity="${(0.24 + r() * 0.35).toFixed(2)}"`);
  }
  for (let i = 0; i < ribbonCount; i++) {
    const yFrac = -0.42 + (i / Math.max(1, ribbonCount - 1)) * 0.78 + (r() - 0.5) * 0.08;
    const amp = R * (0.08 + r() * 0.07);
    const wavePhase = phase + (r() - 0.5) * 1.6;
    const points = [];
    const steps = 16;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const x = cx - R * 1.12 + t * R * 2.24;
      const y = cy + yFrac * R + Math.sin(wavePhase + t * Math.PI * 2.3) * amp + Math.sin(wavePhase * 0.6 + t * Math.PI * 4.4) * amp * 0.35;
      points.push([x, y]);
    }
    const d = smoothOpenPath(points);
    const grad = swap ? (i % 2 ? auroraA : auroraB) : (i % 2 ? auroraB : auroraA);
    const width = R * (0.12 + r() * 0.07);
    s += `<path d="${d}" fill="none" stroke="${grad}" stroke-width="${rn(width)}" stroke-linecap="round" opacity="0.28"/>`;
    s += `<path d="${d}" fill="none" stroke="${grad}" stroke-width="${rn(width * 0.44)}" stroke-linecap="round" opacity="0.78"/>`;
    s += `<path d="${d}" fill="none" stroke="${mixHex(p.light, "#ffffff", 0.5)}" stroke-width="${rn(width * 0.12)}" stroke-linecap="round" opacity="0.65"/>`;
  }
  s += `</g>`;
  s += `<circle cx="${rn(cx)}" cy="${rn(cy)}" r="${rn(R + 1.2)}" fill="none" stroke="${mixHex(p.light, "#ffffff", 0.35)}" stroke-width="1.8" opacity="0.42"/>`;
  s += `<ellipse cx="${rn(cx - R * 0.32)}" cy="${rn(cy - R * 0.4)}" rx="${rn(R * 0.42)}" ry="${rn(R * 0.25)}" transform="rotate(-28 ${rn(cx - R * 0.32)} ${rn(cy - R * 0.4)})" fill="#ffffff" opacity="0.2"/>`;

  const corners = [
    [22 + r() * 4, 22 + r() * 4],
    [94 + r() * 4, 22 + r() * 4],
    [94 + r() * 4, 94 + r() * 4],
    [22 + r() * 4, 94 + r() * 4]
  ];
  const mc = corners[ri(r, 0, corners.length - 1)];
  const mr = 3.8 + r() * 1.6;
  s += orbitalMoon(mc[0], mc[1], mr, p, g, r, pick(r, ORBITAL_MOON_STYLES));

  s += orbitalSparkles(p, r, 2, true, R + 3);
  return g.defs() + s;
}

function drawOrbital(p, r, opts = {}) {
  const variant = opts.orbitalVariant || orbitalVariantForSeed(opts.seed || "seed").id;
  switch (variant) {
    case "binary": return orbitalBinary(p, r);
    case "comet": return orbitalComet(p, r);
    case "galaxy": return orbitalGalaxy(p, r);
    case "banded": return orbitalBanded(p, r);
    case "terra": return orbitalTerra(p, r);
    case "eclipse": return orbitalEclipse(p, r);
    case "aurora": return orbitalAurora(p, r);
    case "ringed":
    default: return orbitalRinged(p, r);
  }
}
