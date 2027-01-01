import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { DEFAULT_SNOOZE_PRESETS, prefsSchema, snoozePresetRuleSchema, type SnoozePresetRule } from "../shared/contract";
import {
  applyOp,
  avatarCue,
  customSnoozeUntil,
  findSnoozePreset,
  isListed,
  leavesSection,
  onAttention,
  resolveSnoozePresets,
  rowStatus,
  sectionAfterOp,
  sectionOf,
  snoozeWakeLabel,
  staleEntryIds,
} from "../shared/inbox";

const local = (y: number, m: number, d: number, h = 0, min = 0, s = 0) => new Date(y, m, d, h, min, s, 0).getTime();
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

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
    assert.deepEqual(resolveSnoozePresets(morning).map((p) => p.id), ["after-60", "after-180", "at-tomorrow-0900", "at-monday-0900"]);
    const monday = findSnoozePreset("monday", morning)!;
    assert.equal(monday.id, "at-monday-0900");
    assert.equal(new Date(monday.until).getDay(), 1);
    assert.equal(new Date(monday.until).getHours(), 9);
    assert.equal(customSnoozeUntil(1.5, "hour", morning), morning + 5400_000);
    assert.equal(snoozeWakeLabel(morning + 45 * 60_000, morning), "Today 10:45");
    assert.equal(snoozeWakeLabel(findSnoozePreset("tomorrow", morning)!.until, morning), "Tomorrow 09:00");
    assert.equal(snoozeWakeLabel(monday.until, morning), "Mon 09:00");
    assert.equal(snoozeWakeLabel(morning + 10 * 86400_000, morning), "12-01 10:00");
  });

  it("resolves configured rules in configured order to labels, wake times and derived ids", () => {
    const wedNoon = local(2026, 11, 23, 12, 0);
    const rules: SnoozePresetRule[] = [
      { kind: "after", minutes: 30 },
      { kind: "after", minutes: 120 },
      { kind: "after", minutes: 90 },
      { kind: "after", minutes: 1440 },
      { kind: "at", day: "today", time: "15:00" },
      { kind: "at", day: "tomorrow", time: "09:00" },
      { kind: "at", day: "monday", time: "09:00" },
    ];
    assert.deepEqual(
      resolveSnoozePresets(wedNoon, rules).map(({ id, label, when, until }) => ({ id, label, when, until })),
      [
        { id: "after-30", label: "In 30 minutes", when: "12:30", until: local(2026, 11, 23, 12, 30) },
        { id: "after-120", label: "In 2 hours", when: "14:00", until: local(2026, 11, 23, 14, 0) },
        { id: "after-90", label: "In 90 minutes", when: "13:30", until: local(2026, 11, 23, 13, 30) },
        { id: "after-1440", label: "In 1 day", when: "Thu 12:00", until: local(2026, 11, 24, 12, 0) },
        { id: "at-today-1500", label: "This afternoon", when: "15:00", until: local(2026, 11, 23, 15, 0) },
        { id: "at-tomorrow-0900", label: "Tomorrow", when: "09:00", until: local(2026, 11, 24, 9, 0) },
        { id: "at-monday-0900", label: "Next Monday", when: "Mon 09:00", until: local(2026, 11, 28, 9, 0) },
      ],
    );
    const labels = resolveSnoozePresets(
      wedNoon,
      [1, 30, 60, 90, 180, 1440, 2880].map((minutes) => ({ kind: "after" as const, minutes })),
    ).map((p) => p.label);
    assert.deepEqual(labels, ["In 1 minute", "In 30 minutes", "In 1 hour", "In 90 minutes", "In 3 hours", "In 1 day", "In 2 days"]);
    const early = local(2026, 11, 23, 7, 0);
    const todayLabels = resolveSnoozePresets(early, [
      { kind: "at", day: "today", time: "08:00" },
      { kind: "at", day: "today", time: "14:00" },
      { kind: "at", day: "today", time: "18:00" },
    ]).map((p) => p.label);
    assert.deepEqual(todayLabels, ["This morning", "This afternoon", "This evening"]);
  });

  it("resolves in-2-days and in-3-days relative day rules", () => {
    const wedNoon = local(2026, 11, 23, 12, 0);
    assert.deepEqual(
      resolveSnoozePresets(wedNoon, [
        { kind: "at", day: "in-2-days", time: "09:00" },
        { kind: "at", day: "in-3-days", time: "09:00" },
      ]).map(({ id, label, when, until }) => ({ id, label, when, until })),
      [
        { id: "at-in-2-days-0900", label: "In 2 days", when: "Fri 09:00", until: local(2026, 11, 25, 9, 0) },
        { id: "at-in-3-days-0900", label: "In 3 days", when: "Sat 09:00", until: local(2026, 11, 26, 9, 0) },
      ],
    );
  });

  it("hides at-today rules once their time has passed", () => {
    const at10 = local(2026, 11, 23, 10, 0);
    const rules: SnoozePresetRule[] = [
      { kind: "at", day: "today", time: "08:00" },
      { kind: "at", day: "today", time: "10:00" },
      { kind: "at", day: "today", time: "11:00" },
    ];
    assert.deepEqual(resolveSnoozePresets(at10, rules).map((p) => p.id), ["at-today-1100"]);
  });

  it("labels every weekday rule relative to today", () => {
    const wedNoon = local(2026, 11, 23, 12, 0);
    const expected: Record<(typeof WEEKDAYS)[number], [string, string, number]> = {
      sunday: ["Next Sunday", "Sun 09:00", local(2026, 11, 27, 9, 0)],
      monday: ["Next Monday", "Mon 09:00", local(2026, 11, 28, 9, 0)],
      tuesday: ["Next Tuesday", "Tue 09:00", local(2026, 11, 29, 9, 0)],
      wednesday: ["Next Wednesday", "Wed 09:00", local(2026, 11, 30, 9, 0)],
      thursday: ["Tomorrow", "09:00", local(2026, 11, 24, 9, 0)],
      friday: ["Next Friday", "Fri 09:00", local(2026, 11, 25, 9, 0)],
      saturday: ["Next Saturday", "Sat 09:00", local(2026, 11, 26, 9, 0)],
    };
    for (const day of WEEKDAYS) {
      const [preset] = resolveSnoozePresets(wedNoon, [{ kind: "at", day, time: "09:00" }]);
      assert.deepEqual(
        { id: preset?.id, label: preset?.label, when: preset?.when, until: preset?.until },
        { id: `at-${day}-0900`, label: expected[day][0], when: expected[day][1], until: expected[day][2] },
      );
    }
    const tueNoon = local(2026, 11, 22, 12, 0);
    const [tomorrowWeekday] = resolveSnoozePresets(tueNoon, [{ kind: "at", day: "wednesday", time: "09:00" }]);
    assert.equal(tomorrowWeekday?.label, "Tomorrow");
    assert.equal(tomorrowWeekday?.when, "09:00");
    assert.equal(tomorrowWeekday?.until, local(2026, 11, 23, 9, 0));
  });

  it("deduplicates wake minutes keeping the first rule in original order", () => {
    const noon30 = local(2026, 11, 23, 12, 0, 30);
    const after: SnoozePresetRule = { kind: "after", minutes: 60 };
    const at: SnoozePresetRule = { kind: "at", day: "today", time: "13:00" };
    const firstAfter = resolveSnoozePresets(noon30, [after, at]);
    assert.equal(firstAfter.length, 1);
    assert.equal(firstAfter[0]?.id, "after-60");
    assert.equal(firstAfter[0]?.until, noon30 + 60 * 60_000);
    const firstAt = resolveSnoozePresets(noon30, [at, after]);
    assert.equal(firstAt.length, 1);
    assert.equal(firstAt[0]?.id, "at-today-1300");
    assert.equal(firstAt[0]?.until, local(2026, 11, 23, 13, 0));
  });

  it("parses slash arguments, ids and labels with default and custom rules", () => {
    const wedNoon = local(2026, 11, 23, 12, 0);
    assert.equal(findSnoozePreset("15mins", wedNoon)?.until, wedNoon + 15 * 60_000);
    assert.equal(findSnoozePreset("20 minutes", wedNoon)?.until, wedNoon + 20 * 60_000);
    assert.equal(findSnoozePreset("week", wedNoon)?.id, "at-monday-0900");
    const custom: SnoozePresetRule[] = [{ kind: "after", minutes: 30 }];
    assert.equal(findSnoozePreset("after-30", wedNoon, custom)?.until, wedNoon + 30 * 60_000);
    assert.equal(findSnoozePreset("in 30 minutes", wedNoon, custom)?.id, "after-30");
    assert.equal(findSnoozePreset("after-60", wedNoon, custom), undefined);
    assert.equal(findSnoozePreset("after-30", wedNoon, []), undefined);
    assert.equal(findSnoozePreset("", wedNoon, []), undefined);
    assert.equal(findSnoozePreset("nonsense", wedNoon), undefined);
    assert.deepEqual(resolveSnoozePresets(wedNoon, []), []);
  });

  it("keeps preset defaults and schema limits", () => {
    assert.deepEqual(DEFAULT_SNOOZE_PRESETS, [
      { kind: "after", minutes: 60 },
      { kind: "after", minutes: 180 },
      { kind: "at", day: "tomorrow", time: "09:00" },
      { kind: "at", day: "monday", time: "09:00" },
    ]);
    assert.deepEqual(prefsSchema.parse({}).snoozePresets, [...DEFAULT_SNOOZE_PRESETS]);
    const maxMinutes = 60 * 24 * 30;
    assert.equal(snoozePresetRuleSchema.safeParse({ kind: "after", minutes: 1 }).success, true);
    assert.equal(snoozePresetRuleSchema.safeParse({ kind: "after", minutes: maxMinutes }).success, true);
    for (const minutes of [0, -1, maxMinutes + 1, 1.5]) {
      assert.equal(snoozePresetRuleSchema.safeParse({ kind: "after", minutes }).success, false);
    }
    assert.equal(snoozePresetRuleSchema.safeParse({ kind: "at", day: "monday", time: "09:00" }).success, true);
    assert.equal(snoozePresetRuleSchema.safeParse({ kind: "at", day: "in-2-days", time: "09:00" }).success, true);
    assert.equal(snoozePresetRuleSchema.safeParse({ kind: "at", day: "in-3-days", time: "09:00" }).success, true);
    for (const time of ["9:00", "24:00", "12:60"]) {
      assert.equal(snoozePresetRuleSchema.safeParse({ kind: "at", day: "monday", time }).success, false);
    }
    assert.equal(snoozePresetRuleSchema.safeParse({ kind: "at", day: "funday", time: "09:00" }).success, false);
    const rule = { kind: "after" as const, minutes: 30 };
    assert.equal(prefsSchema.safeParse({ snoozePresets: [] }).success, true);
    assert.equal(prefsSchema.safeParse({ snoozePresets: Array.from({ length: 8 }, () => rule) }).success, true);
    assert.equal(prefsSchema.safeParse({ snoozePresets: Array.from({ length: 9 }, () => rule) }).success, false);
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
  it("filters archiving workspaces and background or child workspaces from the list", () => {
    assert.equal(isListed(ws()), true);
    assert.equal(isListed(ws({ archivingAt: iso(T0) })), false);
    assert.equal(isListed(ws({ background: true })), false);
    assert.equal(isListed(ws({ parentAgent: { kind: "agent", key: "a1", hostId: "h1", id: "a1" } })), false);
  });

  it("predicts whether an action leaves the current section", () => {
    const running = ws({ status: "running" });
    const settledEntry = applyOp({}, "settle", T0);
    assert.equal(sectionAfterOp(running, undefined, "settle", T0), "working");
    assert.equal(leavesSection(running, undefined, "working", "settle", T0), false);
    assert.equal(leavesSection(running, settledEntry, "working", "unsettle", T0), false);
    assert.equal(sectionAfterOp(ws(), undefined, "settle", T0), "settled");
    assert.equal(leavesSection(ws(), undefined, "inbox", "settle", T0), true);
    assert.equal(leavesSection(ws(), undefined, "inbox", "purge", T0), true);
    const pinned = ws({ pinnedAt: iso(T0) });
    assert.equal(sectionAfterOp(pinned, undefined, "unpin", T0), "inbox");
    assert.equal(leavesSection(pinned, undefined, "pinned", "unpin", T0), true);
  });

  it("finds saved entries with no live workspace", () => {
    assert.deepEqual(staleEntryIds({ w1: {}, w2: {}, w3: {} }, ["w2", "w3", "w4"]), ["w1"]);
    assert.deepEqual(staleEntryIds({}, ["w1"]), []);
  });
});
