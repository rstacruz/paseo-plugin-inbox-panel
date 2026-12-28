// Run: npm test
import assert from "node:assert/strict";
import { PLUGIN_SVG_ICON_MAX_BYTES, findSvgIconProblem } from "@getpaseo/plugin";
import { meshAvatarIcon, meshAvatarSvg } from "../client/mesh-avatar";

const SEEDS = ["rate-limit", "release-checklist", "dark-mode", "login-test"];

for (const seed of SEEDS) {
  const svg = meshAvatarSvg(seed);
  assert.equal(svg, meshAvatarSvg(seed), `avatar for ${seed} is deterministic`);
  assert.ok(svg.startsWith("<svg "), `avatar for ${seed} is an inline SVG`);
  assert.equal(findSvgIconProblem(svg), null, `avatar for ${seed} is a valid plugin icon`);
  assert.ok(Buffer.byteLength(svg) <= PLUGIN_SVG_ICON_MAX_BYTES, `avatar for ${seed} fits the icon size limit`);
}

assert.notEqual(meshAvatarSvg("rate-limit"), meshAvatarSvg("release-checklist"), "different seeds draw different avatars");
assert.equal(meshAvatarIcon("rate-limit").svg, meshAvatarSvg("rate-limit"), "the icon object reuses the cached SVG");
assert.equal(meshAvatarSvg(""), meshAvatarSvg("seed"), "an empty seed falls back to the default seed");
assert.ok(meshAvatarSvg("rate-limit").includes("<linearGradient"), "the avatar paints gradient strips");

console.log("avatar tests passed");
