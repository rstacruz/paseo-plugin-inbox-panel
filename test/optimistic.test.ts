import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { applyOp, isListed, leavesSection, sectionOf } from "../shared/inbox";
import { applyAction, actionErrorMessage, optimisticState, pendingPurgeIds, type PendingAction } from "../shared/optimistic";
import { archiveWorkspaces, syncPinned } from "../server/actions";

const T0 = Date.parse("2026-11-21T12:00:00Z");
const iso = (t: number) => new Date(t).toISOString();

const BASE_WS: PluginWorkspaceSnapshot = {
  ref: { kind: "workspace", key: "workspace:w1", hostId: "h1", id: "w1" },
  hostId: "h1",
  project: { kind: "project", key: "project:p1", hostId: "h1", id: "p1" },
  id: "w1",
  projectId: "p1",
  projectDisplayName: "Project",
  projectRootPath: "/tmp/project",
  directory: "/tmp/project",
  projectKind: "git",
  kind: "worktree",
  name: "w1",
  title: null,
  indicator: "done",
  indicatorLabel: null,
  labels: [],
  branch: null,
  archivingAt: null,
  diffStat: null,
  status: "done",
  background: false,
  parentAgent: null,
  pinnedAt: null,
  createdAt: iso(T0 - 86400_000),
  lastPromptAt: iso(T0 - 3600_000),
  statusEnteredAt: iso(T0),
};

function ws(over: Partial<PluginWorkspaceSnapshot> = {}) {
  return { ...BASE_WS, ...over };
}

const purge: PendingAction = { seq: 1, ids: ["w1"], op: "purge", at: T0 };

describe("optimistic inbox actions", () => {
  it("keeps a delayed archive hidden while the RPC is pending and restores it after failure", () => {
    const state = { w1: applyOp({}, "settle", T0) };
    let pending = [purge];
    const visible = () => isListed(ws()) && !pendingPurgeIds(pending).has("w1");
    assert.equal(visible(), false);
    assert.equal(sectionOf(ws(), state.w1, undefined, T0), "settled");
    pending = [];
    assert.equal(visible(), true);
    assert.equal(isListed(ws({ archivingAt: iso(T0 + 100) })), false);
  });

  it("moves a settled row out of Settled on archive and keeps it hidden", () => {
    const entry = applyOp({}, "settle", T0);
    const settled = ws();
    assert.equal(sectionOf(settled, entry, undefined, T0), "settled");
    assert.equal(leavesSection(settled, entry, "settled", "purge", T0), true);
    assert.equal(pendingPurgeIds([purge]).has("w1"), true);
    assert.equal(isListed({ ...settled, archivingAt: iso(T0 + 100) }), false);
  });

  it("keeps pending optimistic ops applied over concurrent subscription pushes", () => {
    const pending: PendingAction[] = [{ seq: 2, ids: ["w1"], op: "settle", at: T0 }];
    const pushed = { w1: { readAt: T0 + 50 }, w2: { unreadAt: T0 } };
    const shown = optimisticState(pushed, pending);
    assert.equal(sectionOf(ws(), shown.w1, undefined, T0), "settled");
    assert.equal(shown.w2?.unreadAt, T0);
    assert.equal(sectionOf(ws(), optimisticState(pushed, []).w1, undefined, T0), "inbox");
  });

  it("rolls back a failed pin and only syncs successful setPinned calls", async () => {
    const calls: Array<[string, boolean]> = [];
    const api = {
      ref(id: string) {
        return {
          async setPinned(pinned: boolean) {
            calls.push([id, pinned]);
            if (id === "w1") throw new Error("pin denied");
          },
        };
      },
    };
    const result = await syncPinned(api, ["w1", "w2"], true);
    assert.deepEqual(result, { ok: false, ids: ["w2"] });
    assert.deepEqual(calls, [["w1", true], ["w2", true]]);
    const pending: PendingAction[] = [{ seq: 3, ids: ["w1"], op: "pin", at: T0 }];
    assert.equal(sectionOf(ws(), optimisticState({}, pending).w1, undefined, T0), "pinned");
    assert.equal(sectionOf(ws(), optimisticState({}, []).w1, undefined, T0), "inbox");
  });

  it("reports archive errors and rejected calls", async () => {
    const api = {
      async archive(id: string) {
        if (id === "err") return { archivedAt: null, error: "denied" };
        if (id === "throw") throw new Error("boom");
        return { archivedAt: iso(T0), error: null };
      },
    };
    const errors: Array<[string, string]> = [];
    const result = await archiveWorkspaces(api, ["ok", "err", "throw"], (id, error) => errors.push([id, error]));
    assert.deepEqual(result, { ok: false, ids: ["ok"] });
    assert.deepEqual(errors, [["err", "denied"], ["throw", "boom"]]);
  });

  it("commits applied actions and names action errors", () => {
    const committed = applyAction({ w1: {} }, { ids: ["w1"], op: "settle", at: T0 });
    assert.equal(sectionOf(ws(), committed.w1, undefined, T0), "settled");
    assert.equal(applyAction({}, { ids: ["w1"], op: "purge", at: T0 }).w1, undefined);
    assert.equal(actionErrorMessage("purge"), "Archive failed");
    assert.equal(actionErrorMessage("pin"), "Pin failed");
    assert.equal(actionErrorMessage("unpin"), "Unpin failed");
  });
});
