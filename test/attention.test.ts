import assert from "node:assert/strict";
import { describe, it, vi } from "vitest";
import { clearWorkspaceAttention } from "../server/attention";

describe("clearWorkspaceAttention", () => {
  it("clears attention where the host supports it and skips older handles", async () => {
    const cleared: string[] = [];
    const paseo = {
      workspaces: {
        ref: (id: string) =>
          id === "old" ? { id } : { id, clearAttention: async () => void cleared.push(id) },
      },
    };
    assert.equal(await clearWorkspaceAttention(paseo, ["a", "old", "b"]), true);
    assert.deepEqual(cleared, ["a", "b"]);
  });

  it("keeps clearing the rest after one fails", async () => {
    const cleared: string[] = [];
    vi.spyOn(console, "error").mockImplementation(() => {});
    const paseo = {
      workspaces: {
        ref: (id: string) => ({
          id,
          clearAttention: async () => {
            if (id === "bad") throw new Error("boom");
            cleared.push(id);
          },
        }),
      },
    };
    assert.equal(await clearWorkspaceAttention(paseo, ["bad", "good"]), false);
    assert.deepEqual(cleared, ["good"]);
  });
});
