// Run: npm test
import assert from "node:assert/strict";
import { PALETTES, buildParams, describeSeed } from "../shared/mesh-foundry";

assert.equal(PALETTES.length, 20, "the lab exposes all 20 palettes");
assert.equal(new Set(PALETTES.map((palette) => palette.name)).size, PALETTES.length, "palette names are unique");
for (const palette of PALETTES) {
  assert.equal(palette.stops.length, 4, `${palette.name} has four stops`);
  assert.equal(palette.rgb.length, 4, `${palette.name} resolves every stop to RGB`);
}

const base = buildParams("hello");
assert.equal(base.field.id, describeSeed("hello").field.id, "baseline field follows the seed");
assert.equal(base.palette.name, describeSeed("hello").palette.name, "baseline palette follows the seed");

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
for (const [key, value] of Object.entries(overrides)) {
  assert.equal(patched[key as keyof typeof overrides], value, `override ${key} is applied`);
}
assert.equal(patched.nodes?.length, 9, "facet nodes rebuild from the overridden parameters and palette");

const single = buildParams("hello", { f1: 0.9 });
assert.equal(single.f1, 0.9);
assert.equal(single.angle, base.angle, "overriding one parameter leaves the other seed values alone");
assert.equal(base.palette.name, describeSeed("hello").palette.name, "overriding does not mutate the seed baseline");

console.log("mesh foundry tests passed");
