import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { PLUGIN_SVG_ICON_MAX_BYTES, findSvgIconProblem } from "@getpaseo/plugin";
import { meshAvatarIcon, meshAvatarSvg } from "../client/mesh-avatar";
import { buildParams } from "../shared/mesh-foundry";

const SEEDS = ["rate-limit", "release-checklist", "dark-mode", "login-test"];

describe("mesh avatar", () => {
  for (const seed of SEEDS) {
    it(`renders a valid deterministic avatar for ${seed}`, () => {
      const svg = meshAvatarSvg(seed);
      assert.equal(svg, meshAvatarSvg(seed), `avatar for ${seed} is deterministic`);
      assert.ok(svg.startsWith("<svg "), `avatar for ${seed} is an inline SVG`);
      const icon = buildParams(seed).icon;
      assert.ok(
        icon.paths.every((path) => svg.includes(`<path d="${path}"/>`)),
        `avatar for ${seed} draws its seeded Lucide icon paths`,
      );
      assert.ok(svg.includes('stroke="#'), `avatar for ${seed} paints the icon with a solid colour`);
      assert.ok(!svg.includes('stroke="url(#'), `avatar for ${seed} does not use a gradient stroke`);
      assert.equal(findSvgIconProblem(svg), null, `avatar for ${seed} is a valid plugin icon`);
      assert.ok(Buffer.byteLength(svg) <= PLUGIN_SVG_ICON_MAX_BYTES, `avatar for ${seed} fits the icon size limit`);
    });
  }

  it("keeps seeds distinct, reuses the cached icon and falls back for an empty seed", () => {
    assert.notEqual(meshAvatarSvg("rate-limit"), meshAvatarSvg("release-checklist"), "different seeds draw different avatars");
    assert.equal(meshAvatarIcon("rate-limit").svg, meshAvatarSvg("rate-limit"), "the icon object reuses the cached SVG");
    assert.equal(meshAvatarSvg(""), meshAvatarSvg("seed"), "an empty seed falls back to the default seed");
    assert.ok(meshAvatarSvg("rate-limit").includes("<linearGradient"), "the avatar paints gradient strips");
  });
});
