import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import {
  applyOp,
  avatarCue,
  customSnoozeUntil,
  findSnoozePreset,
  onAttention,
  resolveSnoozePresets,
  rowStatus,
  snoozeWakeLabel,
} from "../shared/inbox";

const T0 = Date.parse("2026-11-21T12:00:00Z");
const iso = (t: number) => new Date(t).toISOString();
const BASE_WS: PluginWorkspaceSnapshot = {
  ref: { kind: "workspace", key: "w1", hostId: "h1", id: "w1" },
  hostId: "h1",
  project: { kind: "project", key: "p1", hostId: "h1", id: "p1" },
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

describe("inbox logic", () => {
  it("resolves snooze presets, custom durations and wake labels", () => {
    const morning = new Date(2026, 10, 21, 10, 0).getTime();
    assert.deepEqual(resolveSnoozePresets(morning).map((p) => p.id), ["after-60", "after-180", "at-tomorrow", "at-monday"]);
    const monday = findSnoozePreset("monday", morning)!;
    assert.equal(new Date(monday.until).getDay(), 1);
    assert.equal(new Date(monday.until).getHours(), 9);
    assert.equal(customSnoozeUntil(1.5, "hour", morning), morning + 5400_000);
    assert.equal(snoozeWakeLabel(morning + 45 * 60_000, morning), "Today 10:45");
    assert.equal(snoozeWakeLabel(findSnoozePreset("tomorrow", morning)!.until, morning), "Tomorrow 09:00");
    assert.equal(snoozeWakeLabel(monday.until, morning), "Mon 09:00");
    assert.equal(snoozeWakeLabel(morning + 10 * 86400_000, morning), "12-01 10:00");
  });

  it("uses the green snoozed badge only for unread snoozed rows", () => {
    assert.equal(avatarCue("snoozed", null, true), "snoozed-unread");
    assert.equal(avatarCue("snoozed", null, false), "snoozed");
  });

  it("derives row status priorities, timer and marks", () => {
    assert.equal(rowStatus(ws({ status: "needs_input" }), undefined, "inbox", T0)?.text, "Needs you");
    assert.equal(rowStatus(ws({ status: "running", statusEnteredAt: iso(T0 - 29_000) }), undefined, "working", T0)?.text, "29s");
    const settling = rowStatus(ws({ status: "running", statusEnteredAt: iso(T0 - 29_000) }), applyOp({}, "settle", T0), "working", T0);
    assert.equal(settling?.text, "29s");
    assert.equal(settling?.icon, "LoaderCircle");
    assert.ok(settling?.spin);
    assert.equal(settling?.extraIcon, "Check");
    assert.equal(settling?.extraTone, "finished");
    const entry = onAttention({}, "finished", T0);
    const finished = rowStatus(ws(), entry, "inbox", T0);
    assert.equal(finished?.text, "now");
    assert.equal(finished?.tone, "finished");
    assert.ok(finished?.dot);
    assert.equal(finished?.icon, undefined);
    assert.equal(rowStatus(ws(), applyOp(entry, "read", T0 + 1), "inbox", T0 + 1), null);
  });
});
