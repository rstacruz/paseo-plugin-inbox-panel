import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { meshAvatarSvg } from "../client/mesh-avatar";

describe("mesh avatar", () => {
  it("draws distinct avatars for different seeds", () => {
    assert.notEqual(meshAvatarSvg("rate-limit"), meshAvatarSvg("release-checklist"), "different seeds draw different avatars");
  });
});
