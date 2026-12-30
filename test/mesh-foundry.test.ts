import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { ICONS, PALETTES, buildParams, describeSeed, iconColor } from "../shared/mesh-foundry";

describe("mesh foundry", () => {
  it("exposes 20 unique palettes with four stops each", () => {
    assert.equal(PALETTES.length, 20, "the lab exposes all 20 palettes");
    assert.equal(new Set(PALETTES.map((palette) => palette.name)).size, PALETTES.length, "palette names are unique");
    for (const palette of PALETTES) {
      assert.equal(palette.stops.length, 4, `${palette.name} has four stops`);
      assert.equal(palette.rgb.length, 4, `${palette.name} resolves every stop to RGB`);
    }
  });

  it("exposes the expected icon pool with plain SVG paths", () => {
    assert.equal(new Set(ICONS.map((icon) => icon.id)).size, ICONS.length, "icon ids are unique");
    for (const icon of ICONS) {
      assert.ok(
        icon.paths.length > 0 && icon.paths.every((path) => path.length > 0 && !/[<>"]/.test(path)),
        `${icon.id} carries plain SVG paths`,
      );
    }
    for (const id of [
      "snowflake",
      "lightbulb",
      "traffic-cone",
      "sigma",
      "line-squiggle",
      "beaker",
      "waves-horizontal",
      "ratio",
      "audio-waveform",
      "audio-lines",
      "graph-path",
      "package",
      "proportions",
      "trending-up-down",
      "navigation",
      "droplet",
      "blend",
      "drafting-compass",
      "omega",
      "lambda",
      "phi",
      "golf-ball",
      "circle-pile",
      "diamond",
      "separator-horizontal",
      "pentagon",
      "galaxy",
      "pi",
      "rectangle-circle",
      "asterisk",
      "axis-3d",
      "binary",
      "circuit-board",
      "command",
      "component",
      "cuboid",
      "cylinder",
      "hexagon",
      "infinity",
      "metronome",
      "octagon",
      "pyramid",
      "spool",
      "waypoints",
      "venetian-mask",
      "library",
      "chart-no-axes-column",
      "layers-2",
      "square-stack",
      "gamepad-directional",
      "app-window-mac",
      "diff",
      "squares-unite",
      "chess-bishop",
      "chess-king",
      "chess-knight",
      "chess-pawn",
      "chess-queen",
      "chess-rook",
    ]) {
      assert.ok(ICONS.some((icon) => icon.id === id), `icon pool includes ${id}`);
    }
    for (const id of ["banana", "cookie", "pizza", "clover", "rainbow", "volcano", "magnet", "ellipse", "parallelogram", "torus", "vector-polygon", "bird", "bug", "cat", "dog", "fish", "fish-symbol", "panda", "rabbit", "rat", "shrimp", "snail", "squirrel", "turtle", "worm"]) {
      assert.ok(!ICONS.some((icon) => icon.id === id), `icon pool leaves out ${id}`);
    }
  });

  it("derives parameters from the seed and applies overrides", () => {
    const base = buildParams("hello");
    assert.equal(base.field.id, describeSeed("hello").field.id, "baseline field follows the seed");
    assert.equal(base.palette.name, describeSeed("hello").palette.name, "baseline palette follows the seed");
    assert.equal(base.icon.id, describeSeed("hello").icon.id, "baseline icon follows the seed");
    assert.ok(
      new Set(["rate-limit", "release-checklist", "dark-mode", "login-test"].map((seed) => buildParams(seed).icon.id)).size > 1,
      "different seeds pick different icons",
    );
    for (const palette of PALETTES) {
      const params = buildParams("hello", { palette: palette.name });
      assert.equal(iconColor(params), palette.rgb[0], `${palette.name} icon uses the palette's dark end stop`);
    }

    const overrides = {
      angle: 1.25,
      p1: 0.5,
      p2: 0.6,
      p3: 0.7,
      f1: 0.8,
      f2: 0.9,
      amp: 0.1,
      shift: 0.25,
      flip: -1,
      ridgePhase: 0.4,
      sharp: 0.75,
      focusX: 0.2,
      focusY: 0.8,
    } as const;
    const patched = buildParams("hello", {
      ...overrides,
      field: "facet",
      palette: "Bright Red & Coral",
    });
    assert.equal(patched.field.id, "facet");
    assert.equal(patched.palette.name, "Bright Red & Coral");
    assert.equal(patched.icon.id, base.icon.id, "field and palette overrides leave the seeded icon alone");
    for (const [key, value] of Object.entries(overrides)) {
      assert.equal(patched[key as keyof typeof overrides], value, `override ${key} is applied`);
    }
    assert.equal(patched.nodes?.length, 9, "facet nodes rebuild from the overridden parameters and palette");

    const single = buildParams("hello", { f1: 0.9 });
    assert.equal(single.f1, 0.9);
    assert.equal(single.angle, base.angle, "overriding one parameter leaves the other seed values alone");
    assert.equal(base.palette.name, describeSeed("hello").palette.name, "overriding does not mutate the seed baseline");
  });
});
