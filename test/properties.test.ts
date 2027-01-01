import assert from "node:assert/strict";
import { fc, test } from "@fast-check/vitest";
import { describe } from "vitest";
import { PLUGIN_SVG_ICON_MAX_BYTES, findSvgIconProblem, type PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import type { InboxEntry, InboxOp, InboxStateMap, InboxUpdate, SnoozePresetRule, UpdateMode } from "../shared/contract";
import {
  AUTO_SETTLE_MS,
  SECTION_ORDER,
  activityTime,
  applyOp,
  avatarCue,
  compact,
  customSnoozeUntil,
  elapsedLabel,
  findSnoozePreset,
  isListed,
  isSettling,
  isSnoozed,
  isUnread,
  ms,
  onAttention,
  onSnoozeTick,
  onTurnStart,
  pullRequestBadge,
  recedes,
  relativeTime,
  resolveSnoozePresets,
  rowStatus,
  sectionOf,
  sortKey,
  type AttentionKind,
  type PullRequestInfo,
  type Section,
} from "../shared/inbox";
import {
  NEXT_STEP_MAX_CHARS,
  NEXT_STEP_MAX_WORDS,
  NEXT_STEPS_MAX,
  RECAP_MAX_CHARS,
  SUMMARY_SOURCE_MAX_CHARS,
  buildSummaryPrompt,
  clearPendingUpdate,
  clipText,
  firstParagraph,
  normalizePersistedState,
  normalizePersistedUpdate,
  parseSummaryResponse,
  resolveCompletedTurn,
  resolveUpdateDisplay,
} from "../shared/update";
import {
  automaticCandidates,
  metadataGenerationCandidates,
  resolveModelCandidates,
  type CandidateConfig,
  type ProviderSnapshotEntry,
} from "../server/summarize";
import {
  FIELDS,
  ICONS,
  PALETTES,
  buildParams,
  clamp,
  colorAt,
  describeSeed,
  hashSeed,
  hexToRgb,
  iconColor,
  litColor,
  makeRng,
  sampleStops,
  warp,
  type MeshOverrides,
} from "../shared/mesh-foundry";
import { meshAvatarIcon, meshAvatarSvg } from "../client/mesh-avatar";

const MAX_TIME = 2_000_000_000_000;
const timestamp = fc.integer({ min: 0, max: MAX_TIME });
const nearTimestamp = fc.integer({ min: 0, max: 1_000_000_000 });
const isoTime = timestamp.map((t) => new Date(t).toISOString());
const optionalTime = fc.option(timestamp, { nil: undefined });
const optionalIso = fc.option(isoTime, { nil: null });
const lowercaseWord = fc.stringMatching(/^[a-z]{1,8}$/);
const arbSnoozeTime = fc
  .tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 }))
  .map(([hour, minute]) => `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`);
const arbSnoozeRule: fc.Arbitrary<SnoozePresetRule> = fc.oneof(
  fc.record({
    kind: fc.constant("after" as const),
    minutes: fc.integer({ min: 1, max: 60 * 24 * 30 }),
  }),
  fc.record({
    kind: fc.constant("at" as const),
    day: fc.constantFrom(
      "today",
      "tomorrow",
      "in-2-days",
      "in-3-days",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ),
    time: arbSnoozeTime,
  }),
);
const safeWords = (minLength: number, maxLength: number) =>
  fc.array(lowercaseWord, { minLength, maxLength }).map((words) => words.join(" "));

const BASE_WORKSPACE: PluginWorkspaceSnapshot = {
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
  createdAt: null,
  lastPromptAt: null,
  statusEnteredAt: null,
};

function ws(over: Partial<PluginWorkspaceSnapshot>) {
  return { ...BASE_WORKSPACE, ...over };
}

const agentRef = fc.record({
  kind: fc.constant("agent" as const),
  key: lowercaseWord,
  hostId: lowercaseWord,
  id: lowercaseWord,
});

const arbWorkspace = fc
  .record({
    status: fc.constantFrom<PluginWorkspaceSnapshot["status"]>(
      "needs_input",
      "failed",
      "running",
      "attention",
      "done",
    ),
    pinnedAt: optionalIso,
    createdAt: optionalIso,
    lastPromptAt: optionalIso,
    statusEnteredAt: optionalIso,
    archivingAt: optionalIso,
    background: fc.boolean(),
    parentAgent: fc.option(agentRef, { nil: null }),
  })
  .map((fields) => ws(fields));

const arbUpdate: fc.Arbitrary<InboxUpdate> = fc
  .record({
    turnId: lowercaseWord,
    status: fc.constantFrom<InboxUpdate["status"]>("pending", "ai", "fallback", "error"),
    fallback: fc.option(fc.string({ maxLength: 30 }), { nil: undefined }),
    recap: fc.option(fc.string({ maxLength: 30 }), { nil: undefined }),
    nextSteps: fc.array(fc.string({ maxLength: 20 }), { maxLength: 5 }),
    generatedAt: timestamp,
    model: fc.option(lowercaseWord, { nil: undefined }),
  })
  .map((fields) => ({ ...fields, nextSteps: [...fields.nextSteps] }));

const arbEntry: fc.Arbitrary<InboxEntry> = fc
  .record({
    unreadAt: optionalTime,
    readAt: optionalTime,
    returnedAt: optionalTime,
    snoozedUntil: optionalTime,
    snoozedAt: optionalTime,
    settledAt: optionalTime,
    pinned: fc.option(fc.boolean(), { nil: undefined }),
    woke: fc.option(fc.boolean(), { nil: undefined }),
    update: fc.option(arbUpdate, { nil: undefined }),
  })
  .map((fields) => ({
    ...fields,
    update: fields.update
      ? { ...fields.update, nextSteps: [...fields.update.nextSteps] }
      : undefined,
  }));

const arbSection = fc.constantFrom<Section>(...SECTION_ORDER);
const arbAttention = fc.constantFrom<AttentionKind>("finished", "failed", "permission");
const arbOp = fc.constantFrom<InboxOp>(
  "read",
  "unread",
  "ack",
  "snooze",
  "unsnooze",
  "settle",
  "unsettle",
  "purge",
  "pin",
  "unpin",
);
const arbMode = fc.constantFrom<UpdateMode>("none", "fallback", "recap");

type InboxStep =
  | { type: "op"; op: InboxOp }
  | { type: "attention"; kind: AttentionKind }
  | { type: "turnStart" }
  | { type: "snoozeTick" };

const arbInboxStep: fc.Arbitrary<InboxStep> = fc.oneof(
  arbOp.map((op) => ({ type: "op" as const, op })),
  arbAttention.map((kind) => ({ type: "attention" as const, kind })),
  fc.constant({ type: "turnStart" as const }),
  fc.constant({ type: "snoozeTick" as const }),
);

describe("inbox invariants", () => {
  test.prop<[PluginWorkspaceSnapshot, InboxEntry, number, number]>([
    arbWorkspace,
    arbEntry,
    timestamp,
    fc.integer({ min: 1, max: 86_400_000 }),
  ])("a snoozed row is hidden in the snoozed section", (workspace, entry, now, duration) => {
    const snoozed = applyOp(entry, "snooze", now, now + duration);
    assert.equal(sectionOf(workspace, snoozed, undefined, now), "snoozed");
  });

  test.prop<[PluginWorkspaceSnapshot, number, number]>([
    arbWorkspace,
    timestamp,
    fc.integer({ min: 1, max: 86_400_000 }),
  ])("pin survives a snooze and wake cycle", (workspace, now, duration) => {
    const snoozed = applyOp(applyOp({}, "pin", now), "snooze", now, now + duration);
    const woke = onSnoozeTick(snoozed, now + duration);
    assert.ok(woke);
    assert.equal(sectionOf(workspace, woke, undefined, now + duration), "pinned");
  });

  test.prop<[InboxEntry, number]>([arbEntry, timestamp])("read and unread round-trip", (entry, now) => {
    const unread = applyOp(entry, "unread", now);
    assert.ok(isUnread(unread));
    const read = applyOp(unread, "read", now);
    assert.ok(!isUnread(read));
    assert.ok(isUnread(applyOp(read, "unread", now + 1)));
  });

  test.prop<[PluginWorkspaceSnapshot, InboxEntry | undefined, number | undefined, number]>([
    arbWorkspace,
    fc.option(arbEntry, { nil: undefined }),
    optionalTime,
    timestamp,
  ])("sectionOf always returns a valid section", (workspace, entry, leftRunningAt, now) => {
    assert.ok(SECTION_ORDER.includes(sectionOf(workspace, entry, leftRunningAt, now)));
  });

  test.prop<[PluginWorkspaceSnapshot, InboxEntry[], Section]>([
    arbWorkspace,
    fc.array(arbEntry, { maxLength: 8 }),
    arbSection,
  ])("sortKey is total and consistent", (workspace, entries, section) => {
    const keys = entries.map((entry) => sortKey(workspace, entry, section));
    assert.ok(keys.every(Number.isFinite));
    assert.deepEqual(
      keys,
      entries.map((entry) => sortKey(workspace, entry, section)),
    );
    const sorted = [...keys].sort((a, b) => b - a);
    for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i - 1]! >= sorted[i]!);
  });

  test.prop<[PluginWorkspaceSnapshot, InboxEntry, Section]>([
    arbWorkspace,
    arbEntry,
    arbSection,
  ])("sortKey follows each section's ordering basis", (workspace, entry, section) => {
    const expected =
      section === "snoozed"
        ? -(entry.snoozedUntil ?? 0)
        : section === "working"
          ? Math.max(ms(workspace.lastPromptAt), ms(workspace.createdAt))
          : section === "settled"
            ? (entry.settledAt ?? activityTime(workspace, entry))
            : activityTime(workspace, entry);
    assert.equal(sortKey(workspace, entry, section), expected);
  });

  test.prop<[number, number]>([
    timestamp,
    fc.integer({ min: 1, max: 100_000 }),
  ])("more recent inbox activity sorts higher", (time, delta) => {
    const workspace = ws({
      lastPromptAt: new Date(time).toISOString(),
      createdAt: new Date(time).toISOString(),
    });
    assert.ok(sortKey(workspace, { returnedAt: time + delta }, "inbox") > sortKey(workspace, undefined, "inbox"));
  });

  test.prop<[number, number]>([
    timestamp,
    fc.integer({ min: 1, max: 100_000 }),
  ])("earlier snooze wake sorts higher", (wake, delta) => {
    const workspace = ws({});
    assert.ok(
      sortKey(workspace, { snoozedUntil: wake }, "snoozed") >
        sortKey(workspace, { snoozedUntil: wake + delta }, "snoozed"),
    );
  });

  test.prop<[PluginWorkspaceSnapshot, number]>([
    arbWorkspace,
    timestamp,
  ])("activityTime ignores statusEnteredAt and uses returnedAt or last activity", (workspace, now) => {
    const entry = { returnedAt: now };
    const shifted = { ...workspace, statusEnteredAt: new Date(now + 1000).toISOString() };
    assert.equal(activityTime(shifted, entry), activityTime(workspace, entry));
    assert.equal(activityTime(workspace, entry), Math.max(now, ms(workspace.lastPromptAt), ms(workspace.createdAt)));
  });

  test.prop<[PluginWorkspaceSnapshot]>([arbWorkspace])(
    "isListed only accepts top-level non-background workspaces",
    (workspace) => {
      assert.equal(
        isListed(workspace),
        !workspace.background && workspace.parentAgent == null && workspace.archivingAt == null,
      );
    },
  );

  test.prop<[InboxEntry, number, AttentionKind]>([
    arbEntry,
    timestamp,
    arbAttention,
  ])("onAttention handles snooze, settle and unread state", (entry, now, kind) => {
    const next = onAttention(entry, kind, now);
    if (kind === "finished" && entry.settledAt != null) {
      assert.equal(next, entry);
      return;
    }
    assert.equal(next.settledAt, undefined);
    assert.equal(next.unreadAt, now);
    assert.equal(next.returnedAt, now);
    if ((entry.readAt ?? 0) < now) assert.ok(isUnread(next));
    if (kind === "finished") {
      assert.equal(next.snoozedUntil, entry.snoozedUntil);
      assert.equal(next.snoozedAt, entry.snoozedAt);
      assert.equal(next.woke, entry.woke);
    } else if (isSnoozed(entry, now)) {
      assert.equal(next.snoozedUntil, undefined);
      assert.equal(next.snoozedAt, undefined);
      assert.equal(next.woke, true);
    } else {
      assert.equal(next.snoozedUntil, entry.snoozedUntil);
      assert.equal(next.snoozedAt, entry.snoozedAt);
      assert.equal(next.woke, entry.woke);
    }
  });

  test.prop<[InboxEntry, number]>([arbEntry, timestamp])(
    "onSnoozeTick returns null before due and wakes unread at due",
    (entry, now) => {
      const next = onSnoozeTick(entry, now);
      if (entry.snoozedUntil == null || entry.snoozedUntil > now) {
        assert.equal(next, null);
        return;
      }
      assert.ok(next);
      assert.equal(next.snoozedUntil, undefined);
      assert.equal(next.snoozedAt, undefined);
      assert.equal(next.woke, true);
      assert.equal(next.unreadAt, entry.snoozedUntil);
      assert.equal(next.returnedAt, entry.snoozedUntil);
      assert.equal(isUnread(next), entry.snoozedUntil > (entry.readAt ?? 0));
    },
  );

  test.prop<[InboxEntry]>([arbEntry])(
    "onTurnStart clears settledAt and only pending updates",
    (entry) => {
      const next = onTurnStart(entry);
      assert.equal(next.settledAt, undefined);
      if (entry.update?.status === "pending") assert.equal(next.update, undefined);
      else assert.deepEqual(next.update, entry.update);
      if (entry.settledAt == null && entry.update?.status !== "pending") assert.equal(next, entry);
    },
  );

  test.prop<[InboxEntry]>([arbEntry])(
    "compact drops undefined and false fields and is idempotent",
    (entry) => {
      const compacted = compact(entry);
      const kept = Object.entries(entry).filter(([, value]) => value !== undefined && value !== false);
      assert.equal(compacted === null, kept.length === 0);
      if (compacted) {
        assert.ok(Object.values(compacted).every((value) => value !== undefined && value !== false));
        assert.deepEqual(compact(compacted), compacted);
      }
    },
  );

  test.prop<[number, number]>([nearTimestamp, fc.integer({ min: 1, max: 100 })])(
    "idle read rows auto-settle after AUTO_SETTLE_MS unless they need attention or are pinned",
    (start, offset) => {
      const stamp = new Date(start).toISOString();
      const idle = ws({ lastPromptAt: stamp, createdAt: stamp });
      const read = { readAt: start + 1 };
      const later = start + AUTO_SETTLE_MS + offset;
      assert.equal(sectionOf(idle, read, undefined, later), "settled");
      assert.equal(sectionOf(idle, read, undefined, start + AUTO_SETTLE_MS), "inbox");
      assert.equal(
        sectionOf(ws({ status: "needs_input", lastPromptAt: stamp, createdAt: stamp }), read, undefined, later),
        "inbox",
      );
      assert.equal(sectionOf(idle, { ...read, pinned: true }, undefined, later), "pinned");
      const settledPinned = applyOp({ pinned: true }, "settle", later);
      assert.equal(sectionOf(idle, settledPinned, undefined, later), "settled");
      assert.equal(sectionOf(ws({ status: "running" }), settledPinned, undefined, later), "pinned");
      const unpinned = applyOp(settledPinned, "unpin", later);
      assert.equal(sectionOf(idle, unpinned, undefined, later), "settled");
      assert.equal(sectionOf(idle, applyOp(unpinned, "pin", later), undefined, later), "pinned");
    },
  );

  test.prop<[number, number]>([
    nearTimestamp,
    fc.integer({ min: 1, max: 1000 }),
  ])("settling applies to running rows and attention reconciles queued settle", (now, delta) => {
    const done = ws({ lastPromptAt: new Date(now).toISOString(), createdAt: new Date(now).toISOString() });
    const running = ws({ status: "running", statusEnteredAt: new Date(now).toISOString() });
    const settled = applyOp({}, "settle", now);
    assert.equal(sectionOf(done, settled, undefined, now), "settled");
    assert.equal(sectionOf(running, settled, undefined, now), "working");
    assert.ok(isSettling(running, settled));
    assert.ok(!isSettling(done, settled));
    assert.equal(onTurnStart(settled).settledAt, undefined);
    const finished = onAttention(settled, "finished", now + delta);
    assert.equal(finished.settledAt, now);
    assert.ok(!isUnread(finished));
    assert.equal(sectionOf(done, finished, undefined, now + delta), "settled");
    assert.equal(sectionOf(done, settled, now - 500, now), "settled");
    const failed = onAttention(settled, "failed", now + delta);
    assert.ok(isUnread(failed));
    assert.equal(sectionOf(done, failed, undefined, now + delta), "inbox");
    assert.equal(
      sectionOf(ws({ status: "needs_input" }), onAttention(settled, "permission", now + delta), undefined, now + delta),
      "inbox",
    );
  });

  test.prop<[InboxOp[]]>([fc.array(arbOp, { maxLength: 20 })])(
    "inbox op sequences keep entries valid across every operation",
    (ops) => {
      const workspace = ws({});
      let entry: InboxEntry = {};
      let now = 1_000_000;
      for (const op of ops) {
        now += 1000;
        const until = now + 500;
        const next = applyOp(entry, op, now, until);
        if (op === "read") assert.ok(!isUnread(next));
        if (op === "unread") assert.ok(isUnread(next));
        if (op === "snooze") assert.equal(sectionOf(workspace, next, undefined, now), "snoozed");
        if (op === "unsnooze") assert.equal(next.snoozedUntil, undefined);
        if (op === "settle") assert.equal(next.settledAt, now);
        if (op === "unsettle") assert.equal(next.settledAt, undefined);
        if (op === "pin") {
          assert.equal(next.pinned, true);
          assert.equal(next.settledAt, undefined);
        }
        if (op === "unpin") assert.equal(next.pinned, false);
        if (op === "ack") assert.equal(next.woke, false);
        if (op === "purge") assert.equal(next, entry);
        const section = sectionOf(workspace, next, undefined, now);
        assert.ok(SECTION_ORDER.includes(section));
        assert.ok(Number.isFinite(sortKey(workspace, next, section)));
        entry = next;
      }
    },
  );

  test.prop<[PluginWorkspaceSnapshot, InboxStep[]]>([
    arbWorkspace,
    fc.array(arbInboxStep, { maxLength: 20 }),
  ])("inbox event sequences keep rows valid", (workspace, steps) => {
    let entry: InboxEntry = {};
    let now = 1_000_000;
    for (const step of steps) {
      now += 1000;
      let next: InboxEntry;
      if (step.type === "op") {
        next = applyOp(entry, step.op, now, now + 500);
      } else if (step.type === "attention") {
        next = onAttention(entry, step.kind, now);
        if (step.kind === "finished" && entry.settledAt != null) assert.equal(next, entry);
        else {
          assert.equal(next.unreadAt, now);
          assert.equal(next.returnedAt, now);
        }
      } else if (step.type === "turnStart") {
        next = onTurnStart(entry);
        assert.equal(next.settledAt, undefined);
      } else {
        const ticked = onSnoozeTick(entry, now);
        if (ticked) {
          assert.equal(ticked.woke, true);
          assert.equal(ticked.snoozedUntil, undefined);
          next = ticked;
        } else next = entry;
      }
      const section = sectionOf(workspace, next, undefined, now);
      assert.ok(SECTION_ORDER.includes(section));
      assert.ok(Number.isFinite(sortKey(workspace, next, section)));
      assert.ok(Number.isFinite(activityTime(workspace, next)));
      entry = next;
    }
  });

  test.prop<[number]>([fc.integer({ min: 1, max: MAX_TIME })])(
    "relativeTime and elapsedLabel use compact units",
    (time) => {
      assert.equal(relativeTime(time, time + 59_999), "now");
      assert.equal(relativeTime(time, time + 60_000), "1m");
      assert.equal(relativeTime(time, time + 3_600_000), "1h");
      assert.equal(relativeTime(time, time + 86_400_000), "1d");
      assert.equal(elapsedLabel(time, time + 59_999), "59s");
      assert.equal(elapsedLabel(time, time + 60_000), "1m");
      assert.equal(elapsedLabel(time, time + 3_600_000), "1h 0m");
      assert.match(relativeTime(time, time + 123_000), /^\d+m$/);
      assert.match(elapsedLabel(time, time + 123_000), /^\d+m$/);
    },
  );

  test.prop<[number, SnoozePresetRule[]]>([timestamp, fc.array(arbSnoozeRule, { maxLength: 8 })])(
    "snooze presets are unique and in the future for arbitrary rules",
    (now, rules) => {
      const presets = resolveSnoozePresets(now, rules);
      assert.ok(presets.length <= rules.length);
      const minutes = new Set<number>();
      for (let i = 0; i < presets.length; i++) {
        const preset = presets[i]!;
        assert.ok(preset.until > now);
        const minute = Math.floor(preset.until / 60_000);
        assert.ok(!minutes.has(minute));
        minutes.add(minute);
      }
    },
  );

  test.prop<[number, number, "hour" | "day"]>([
    timestamp,
    fc.integer({ min: 0, max: 1000 }),
    fc.constantFrom("hour", "day"),
  ])("custom snooze adds hours or days", (now, amount, unit) => {
    const expected = now + amount * (unit === "hour" ? 3_600_000 : 86_400_000);
    assert.equal(customSnoozeUntil(amount, unit, now), expected);
  });

  test.prop<[number, SnoozePresetRule[]]>([timestamp, fc.array(arbSnoozeRule, { maxLength: 8 })])(
    "snooze shortcuts resolve to the expected presets regardless of configured rules",
    (now, rules) => {
      assert.equal(findSnoozePreset("1h", now, rules)?.id, "after-60");
      assert.equal(findSnoozePreset("3h", now, rules)?.id, "after-180");
      assert.equal(findSnoozePreset("tomorrow", now, rules)?.id, "at-tomorrow-0900");
      assert.equal(findSnoozePreset("monday", now, rules)?.id, "at-monday-0900");
      assert.equal(findSnoozePreset("30m", now, rules)?.until, now + 30 * 60_000);
      assert.equal(findSnoozePreset("5h", now, rules)?.until, now + 5 * 3_600_000);
      assert.equal(findSnoozePreset("2d", now, rules)?.until, now + 2 * 86_400_000);
    },
  );

  test.prop<[PluginWorkspaceSnapshot, InboxEntry | undefined, number | undefined, number]>([
    arbWorkspace,
    fc.option(arbEntry, { nil: undefined }),
    optionalTime,
    timestamp,
  ])("rowStatus and avatarCue follow the row's section and state", (workspace, entry, leftRunningAt, now) => {
    const section = sectionOf(workspace, entry, leftRunningAt, now);
    const status = rowStatus(workspace, entry, section, now);
    const cue = avatarCue(section, status, isUnread(entry));
    if (status?.spin) assert.equal(cue, "running");
    else if (status?.dot) assert.equal(cue, "unread");
    else if (section === "settled") assert.equal(cue, "settled");
    else if (section === "snoozed") assert.equal(cue, isUnread(entry) ? "snoozed-unread" : "snoozed");
    else assert.equal(cue, null);
    if (section === "snoozed") {
      assert.equal(status, null);
      return;
    }
    if (workspace.status === "needs_input") {
      assert.equal(status?.text, "Needs you");
      assert.equal(status?.tone, "approval");
      assert.equal(status?.icon, "MessageCircleQuestion");
      return;
    }
    if (section === "working" || workspace.status === "running") {
      assert.equal(status?.text, elapsedLabel(ms(workspace.statusEnteredAt), now));
      assert.equal(status?.tone, "working");
      assert.equal(status?.icon, "LoaderCircle");
      assert.equal(status?.spin, true);
      assert.equal(status?.extraIcon, isSettling(workspace, entry) ? "Check" : undefined);
      assert.equal(status?.extraTone, isSettling(workspace, entry) ? "finished" : undefined);
      return;
    }
    if (workspace.status === "failed") {
      assert.equal(status?.text, "Failed");
      assert.equal(status?.tone, "failed");
      assert.equal(status?.icon, "CircleAlert");
      return;
    }
    if (entry?.woke && isUnread(entry)) {
      assert.equal(status?.text, "Woke");
      assert.equal(status?.tone, "woke");
      assert.equal(status?.icon, "AlarmClock");
      return;
    }
    if (isUnread(entry)) {
      assert.equal(status?.text, relativeTime(activityTime(workspace, entry), now));
      assert.equal(status?.tone, "finished");
      assert.equal(status?.dot, true);
      assert.equal(status?.icon, undefined);
      return;
    }
    assert.equal(status, null);
  });

  test.prop<[PluginWorkspaceSnapshot, InboxEntry | undefined, number | undefined, number]>([
    arbWorkspace,
    fc.option(arbEntry, { nil: undefined }),
    optionalTime,
    timestamp,
  ])("recedes keeps needs-you and failed rows prominent", (workspace, entry, leftRunningAt, now) => {
    const section = sectionOf(workspace, entry, leftRunningAt, now);
    const value = recedes(workspace, entry, section);
    if (workspace.status === "needs_input" || workspace.status === "failed") assert.equal(value, false);
    else if (section === "working") assert.equal(value, true);
    else assert.equal(value, !isUnread(entry) && !entry?.woke);
  });

  test.prop<[PullRequestInfo | null | undefined]>([
    fc.oneof(
      fc.constant(null),
      fc.constant(undefined),
      fc.record({
        number: fc.option(fc.integer({ min: 0, max: 1_000_000 }), { nil: undefined }),
        url: fc.string({ maxLength: 30 }),
        state: fc.constantFrom("open", "OPEN", "closed", "CLOSED", "merged", "draft", "other"),
        isMerged: fc.boolean(),
        isDraft: fc.option(fc.boolean(), { nil: undefined }),
        checksStatus: fc.option(fc.constantFrom("success", "pending", "failure", "none"), { nil: undefined }),
      }),
    ),
  ])("pullRequestBadge maps lifecycle and checks correctly", (pr) => {
    const badge = pullRequestBadge(pr);
    if (!pr) {
      assert.equal(badge, null);
      return;
    }
    assert.ok(badge);
    assert.equal(badge.number, pr.number ?? null);
    assert.equal(badge.url, pr.url);
    if (pr.isMerged) {
      assert.equal(badge.icon, "GitMerge");
      assert.equal(badge.tone, "merged");
      assert.equal(badge.checks, null);
      return;
    }
    if (pr.state.toLowerCase() === "closed") {
      assert.equal(badge.icon, "GitPullRequestClosed");
      assert.equal(badge.tone, "failure");
      assert.equal(badge.checks, null);
      return;
    }
    assert.equal(badge.icon, pr.isDraft ? "GitPullRequestDraft" : "GitPullRequest");
    assert.equal(badge.tone, pr.isDraft ? "muted" : "success");
    if (pr.checksStatus === "success") assert.deepEqual(badge.checks, { icon: "CircleCheck", tone: "success", label: "Checks passed" });
    else if (pr.checksStatus === "pending") assert.deepEqual(badge.checks, { icon: "CircleDot", tone: "pending", label: "Checks running" });
    else if (pr.checksStatus === "failure") assert.deepEqual(badge.checks, { icon: "CircleX", tone: "failure", label: "Checks failed" });
    else assert.equal(badge.checks, null);
  });
});

describe("update invariants", () => {
  const arbitraryText = fc.oneof(fc.string(), fc.string({ minLength: 201, maxLength: 400 }));

  test.prop<[string, number]>([arbitraryText, fc.integer({ min: 0, max: 200 })])(
    "clipText respects maxChars and normalizes whitespace",
    (input, maxChars) => {
      const clipped = clipText(input, maxChars);
      assert.ok(clipped.length <= maxChars);
      assert.equal(clipped, clipped.trim());
      assert.ok(!/\s{2,}|\n/.test(clipped));
      assert.equal(clipText(clipped, maxChars), clipped);
      const normalized = input.replace(/\s+/g, " ").trim();
      if (normalized.length <= maxChars) assert.equal(clipped, normalized);
      else if (maxChars === 0) assert.equal(clipped, "");
      else if (maxChars === 1) assert.equal(clipped, "…");
      else assert.ok(clipped.endsWith("…"));
    },
  );

  test.prop<[number]>([fc.integer({ min: 17, max: 40 })])(
    "clipText prefers a word boundary before the ellipsis",
    (repeat) => {
      const text = "alpha ".repeat(repeat).trim();
      const clipped = clipText(text, 100);
      assert.ok(clipped.length <= 100);
      assert.ok(clipped.endsWith("alpha…"), clipped);
    },
  );

  test.prop<[string, number]>([arbitraryText, fc.integer({ min: 0, max: 200 })])(
    "firstParagraph respects maxChars and returns trimmed single-line text",
    (text, maxChars) => {
      const result = firstParagraph(text, maxChars);
      if (result !== undefined) {
        assert.ok(result.length <= maxChars);
        if (maxChars > 0) assert.ok(result.length > 0);
        assert.equal(result, result.trim());
        assert.ok(!result.includes("\n"));
      }
    },
  );

  const validResponse = fc
    .record({
      recap: safeWords(1, 10),
      nextSteps: fc.array(safeWords(1, NEXT_STEP_MAX_WORDS), { maxLength: NEXT_STEPS_MAX }),
    })
    .map((response) => ({ recap: response.recap, nextSteps: [...response.nextSteps] }));

  test.prop<[{ recap: string; nextSteps: string[] }]>([validResponse])(
    "parseSummaryResponse accepts valid generated responses",
    (response) => {
      const raw = JSON.stringify(response);
      assert.deepEqual(parseSummaryResponse(raw), response);
      assert.deepEqual(parseSummaryResponse(`\`\`\`json\n${raw}\n\`\`\``), response);
    },
  );

  test.prop<[{ recap: string; nextSteps: string[] }]>([validResponse])(
    "parseSummaryResponse strips emojis and whitespace from values",
    (response) => {
      const decorated = {
        recap: `✅ ${response.recap} `,
        nextSteps: response.nextSteps.map((step) => `🚀 ${step} `),
      };
      assert.deepEqual(parseSummaryResponse(JSON.stringify(decorated)), response);
    },
  );

  test.prop<[number]>([fc.integer({ min: RECAP_MAX_CHARS + 1, max: RECAP_MAX_CHARS + 50 })])(
    "parseSummaryResponse rejects overlong recaps",
    (length) => {
      const recap = "a".repeat(length);
      assert.equal(parseSummaryResponse(JSON.stringify({ recap, nextSteps: [] })), undefined);
    },
  );

  test.prop<[number]>([fc.integer({ min: NEXT_STEP_MAX_CHARS + 1, max: NEXT_STEP_MAX_CHARS + 50 })])(
    "parseSummaryResponse rejects overlong next steps",
    (length) => {
      const step = "a".repeat(length);
      assert.equal(parseSummaryResponse(JSON.stringify({ recap: "ok", nextSteps: [step] })), undefined);
    },
  );

  test.prop<[number]>([fc.integer({ min: NEXT_STEP_MAX_WORDS + 1, max: NEXT_STEP_MAX_WORDS + 6 })])(
    "parseSummaryResponse rejects next steps with too many words",
    (words) => {
      const step = Array.from({ length: words }, () => "a").join(" ");
      assert.equal(parseSummaryResponse(JSON.stringify({ recap: "ok", nextSteps: [step] })), undefined);
    },
  );

  test.prop<[number]>([fc.integer({ min: NEXT_STEPS_MAX + 1, max: NEXT_STEPS_MAX + 4 })])(
    "parseSummaryResponse rejects too many next steps",
    (count) => {
      const nextSteps = Array.from({ length: count }, (_, index) => `step${index}`);
      assert.equal(parseSummaryResponse(JSON.stringify({ recap: "ok", nextSteps })), undefined);
    },
  );

  test.prop<[string | null | undefined]>([
    fc.oneof(fc.string(), fc.constant(null), fc.constant(undefined)),
  ])("parseSummaryResponse never throws and only returns valid summaries", (raw) => {
    const parsed = parseSummaryResponse(raw);
    if (!parsed) return;
    assert.ok(parsed.recap.length >= 1 && parsed.recap.length <= RECAP_MAX_CHARS);
    assert.ok(parsed.nextSteps.length <= NEXT_STEPS_MAX);
    for (const step of parsed.nextSteps) {
      assert.ok(step.length >= 1 && step.length <= NEXT_STEP_MAX_CHARS);
      assert.ok(step.split(/\s+/).filter(Boolean).length <= NEXT_STEP_MAX_WORDS);
    }
  });

  test.prop<[string]>([
    fc.oneof(
      fc.string({ maxLength: 100 }),
      fc.string({ minLength: SUMMARY_SOURCE_MAX_CHARS + 1, maxLength: SUMMARY_SOURCE_MAX_CHARS + 500 }),
    ),
  ])("buildSummaryPrompt keeps the trimmed source tail within the cap", (text) => {
    const trimmed = text.trim();
    const source =
      trimmed.length <= SUMMARY_SOURCE_MAX_CHARS
        ? trimmed
        : trimmed.slice(trimmed.length - SUMMARY_SOURCE_MAX_CHARS);
    const prompt = buildSummaryPrompt(text);
    assert.ok(prompt.includes("<assistant_message>"));
    assert.ok(prompt.includes("</assistant_message>"));
    assert.ok(prompt.endsWith(`<assistant_message>\n${source}\n</assistant_message>`));
  });

  test.prop<[InboxUpdate | undefined, UpdateMode]>([
    fc.option(arbUpdate, { nil: undefined }),
    arbMode,
  ])("resolveUpdateDisplay keeps display fields within bounds", (update, mode) => {
    const display = resolveUpdateDisplay(update, mode);
    if (mode === "none" || !update) {
      assert.equal(display, null);
      return;
    }
    if (!display) return;
    assert.ok(display.text.length > 0);
    assert.ok(display.nextSteps.length <= 2);
    assert.ok(display.moreCount >= 0);
    if (display.pending) {
      assert.equal(update.status, "pending");
      assert.equal(mode, "recap");
      assert.equal(display.fallback, true);
    }
    if (display.nextSteps.length > 0) assert.equal(update.status, "ai");
    if (mode === "fallback" || update.status !== "ai" || mode !== "recap") {
      assert.equal(display.nextSteps.length, 0);
    }
  });

  test.prop<[string, string, string[], UpdateMode]>([
    safeWords(1, 10),
    safeWords(1, 10),
    fc.array(safeWords(1, NEXT_STEP_MAX_WORDS), { maxLength: 6 }),
    arbMode,
  ])("resolveUpdateDisplay applies mode, recap and next-step caps", (recap, fallback, nextSteps, mode) => {
    const update: InboxUpdate = { turnId: "t", status: "ai", recap, fallback, nextSteps, generatedAt: 1 };
    const display = resolveUpdateDisplay(update, mode);
    if (mode === "none") {
      assert.equal(display, null);
    } else if (mode === "fallback") {
      assert.deepEqual(display, { text: fallback, pending: false, fallback: true, nextSteps: [], moreCount: 0 });
    } else {
      assert.deepEqual(display, {
        text: recap,
        pending: false,
        fallback: false,
        nextSteps: nextSteps.slice(0, 2),
        moreCount: Math.max(0, nextSteps.length - 2),
      });
    }
  });

  test.prop<[InboxEntry]>([arbEntry])(
    "clearPendingUpdate removes only pending updates",
    (entry) => {
      const next = clearPendingUpdate(entry);
      if (entry.update?.status === "pending") assert.deepEqual(next, { ...entry, update: undefined });
      else assert.equal(next, entry);
    },
  );

  const nullableId = fc.oneof(fc.constant(undefined), fc.option(lowercaseWord, { nil: null }));
  const nullableText = fc.oneof(fc.constant(undefined), fc.option(fc.string({ maxLength: 20 }), { nil: null }));
  test.prop<[string | null | undefined, string | null | undefined, string | null | undefined]>([
    nullableId,
    nullableId,
    nullableText,
  ])("resolveCompletedTurn decides attention, summarize, or clear", (turnId, latestTurnId, text) => {
    const result = resolveCompletedTurn(turnId, latestTurnId, text);
    if (turnId == null) assert.deepEqual(result, { action: "clear" });
    else if (latestTurnId !== turnId) assert.deepEqual(result, { action: "attention" });
    else if (!text) assert.deepEqual(result, { action: "clear" });
    else assert.deepEqual(result, { action: "summarize", text });
  });

  test.prop<[InboxUpdate]>([arbUpdate])(
    "normalizePersistedUpdate converts or drops pending updates",
    (update) => {
      const normalized = normalizePersistedUpdate(update);
      if (update.status !== "pending") assert.equal(normalized, update);
      else if (!update.fallback) assert.equal(normalized, undefined);
      else assert.deepEqual(normalized, { ...update, status: "fallback", nextSteps: [] });
    },
  );

  const arbStateMap: fc.Arbitrary<InboxStateMap> = fc
    .array(fc.tuple(fc.constantFrom("a", "b", "c", "d", "e"), arbEntry), { maxLength: 6 })
    .map((pairs) => {
      const state: InboxStateMap = {};
      for (const [id, entry] of pairs) state[id] = entry;
      return state;
    });

  test.prop<[InboxStateMap]>([arbStateMap])(
    "normalizePersistedState is idempotent and never leaves pending updates",
    (state) => {
      const before = structuredClone(state);
      const first = normalizePersistedState(state);
      assert.deepEqual(state, before);
      assert.equal(
        first.changed,
        Object.values(state).some((entry) => entry.update?.status === "pending"),
      );
      for (const [id, entry] of Object.entries(state)) {
        if (entry.update?.status !== "pending") assert.deepEqual(first.state[id], entry);
      }
      for (const entry of Object.values(first.state)) {
        assert.notEqual(entry.update?.status, "pending");
      }
      const second = normalizePersistedState(first.state);
      assert.equal(second.changed, false);
      assert.deepEqual(second.state, first.state);
    },
  );
});

describe("candidate resolution invariants", () => {
  const providerName = fc.constantFrom("claude", "codex", "omp", "source", "source-first");
  const modelName = fc.constantFrom(
    "claude-haiku-4.5",
    "gpt-5.4-mini",
    "gpt-5.4",
    "minimax-m3",
    "nemotron-3-super",
    "source-small",
    "source-default",
    "other",
  );

  const providerEntry = fc.record({
    provider: providerName,
    status: fc.constantFrom("ready", "loading", "error"),
    enabled: fc.option(fc.boolean(), { nil: undefined }),
    models: fc.option(
      fc.array(
        fc.record({
          id: modelName,
          label: fc.option(lowercaseWord, { nil: undefined }),
          aliases: fc.option(fc.array(modelName, { maxLength: 3 }), { nil: undefined }),
          isDefault: fc.option(fc.boolean(), { nil: undefined }),
          isSelectable: fc.option(fc.boolean(), { nil: undefined }),
        }),
        { maxLength: 5 },
      ),
      { nil: undefined },
    ),
  });

  const arbEntries: fc.Arbitrary<ProviderSnapshotEntry[]> = fc
    .array(providerEntry, { maxLength: 5 })
    .map((entries) => {
      const seen = new Set<string>();
      return entries.filter((entry) => {
        if (seen.has(entry.provider)) return false;
        seen.add(entry.provider);
        return true;
      });
    });

  const manualCandidate = fc.record({
    provider: providerName,
    model: fc.option(modelName, { nil: undefined }),
    thinkingOptionId: fc.option(fc.constantFrom("low", "high"), { nil: undefined }),
  });

  const arbConfig: fc.Arbitrary<CandidateConfig> = fc
    .record({
      manual: fc.option(fc.array(manualCandidate, { maxLength: 5 }), { nil: undefined }),
      legacy: fc.option(fc.array(manualCandidate, { maxLength: 5 }), { nil: undefined }),
    })
    .map(({ manual, legacy }) => ({
      metadataGeneration: manual ? { providers: manual } : undefined,
      agents: legacy ? { metadataGeneration: { providers: legacy } } : undefined,
    }));

  test.prop<[CandidateConfig]>([arbConfig])(
    "metadataGenerationCandidates dedupes and preserves order across config shapes",
    (config) => {
      const list = metadataGenerationCandidates(config);
      const keys = list.map((candidate) => `${candidate.provider}/${candidate.model ?? ""}/${candidate.thinkingOptionId ?? ""}`);
      assert.equal(new Set(keys).size, keys.length);
      const section = config.metadataGeneration ?? config.agents?.metadataGeneration;
      const expected: { provider: string; model?: string; thinkingOptionId?: string }[] = [];
      const seen = new Set<string>();
      for (const raw of section?.providers ?? []) {
        const key = `${raw.provider}/${raw.model ?? ""}/${raw.thinkingOptionId ?? ""}`;
        if (seen.has(key)) continue;
        seen.add(key);
        expected.push({
          provider: raw.provider,
          ...(raw.model ? { model: raw.model } : {}),
          ...(raw.thinkingOptionId ? { thinkingOptionId: raw.thinkingOptionId } : {}),
        });
      }
      assert.deepEqual(list, expected);
    },
  );

  test.prop<[CandidateConfig, ProviderSnapshotEntry[] | undefined, string | undefined]>([
    arbConfig,
    fc.option(arbEntries, { nil: undefined }),
    fc.option(providerName, { nil: undefined }),
  ])("resolveModelCandidates preserves manual order and only selects available models", (config, entries, sourceProvider) => {
    const manual = metadataGenerationCandidates(config);
    const resolved = resolveModelCandidates(config, entries, sourceProvider);
    if (manual.length === 0) {
      assert.deepEqual(resolved, automaticCandidates(entries, sourceProvider));
      return;
    }
    if (entries === undefined) {
      assert.deepEqual(resolved, manual);
      return;
    }
    assert.ok(resolved.length <= manual.length);
    let index = 0;
    for (const candidate of resolved) {
      const found = manual.findIndex(
        (candidateManual, position) =>
          position >= index &&
          candidateManual.provider === candidate.provider &&
          candidateManual.thinkingOptionId === candidate.thinkingOptionId &&
          (candidateManual.model === undefined || candidateManual.model === candidate.model),
      );
      assert.ok(found >= index);
      index = found + 1;
    }
    for (const candidate of resolved) {
      const entry: ProviderSnapshotEntry | undefined = entries.find(
        (item) => item.provider.toLowerCase() === candidate.provider.toLowerCase(),
      );
      assert.ok(entry);
      assert.notEqual(entry.enabled, false);
      assert.equal(entry.status, "ready");
      const selectable = (entry.models ?? []).filter((model) => model.isSelectable !== false);
      assert.ok(selectable.length > 0);
      assert.ok(candidate.model !== undefined);
      const needle = candidate.model.toLowerCase();
      assert.ok(
        selectable.some(
          (model) =>
            model.id.toLowerCase() === needle ||
            (model.aliases ?? []).some((alias) => alias.toLowerCase() === needle),
        ),
      );
    }
  });

  test.prop<[ProviderSnapshotEntry[], string | undefined]>([
    arbEntries,
    fc.option(providerName, { nil: undefined }),
  ])("automaticCandidates only offers selectable ready models without duplicates", (entries, sourceProvider) => {
    const result = automaticCandidates(entries, sourceProvider);
    const keys = result.map((candidate) => `${candidate.provider}/${candidate.model ?? ""}/${candidate.thinkingOptionId ?? ""}`);
    assert.equal(new Set(keys).size, keys.length);
    for (const candidate of result) {
      const entry = entries.find((item) => item.provider === candidate.provider);
      assert.ok(entry);
      assert.notEqual(entry.enabled, false);
      assert.equal(entry.status, "ready");
      const model = (entry.models ?? []).find((item) => item.id === candidate.model && item.isSelectable !== false);
      assert.ok(model);
    }
    if (sourceProvider) {
      const source = entries.find((entry) => entry.provider.toLowerCase() === sourceProvider.toLowerCase());
      const selectable = source ? (source.models ?? []).filter((model) => model.isSelectable !== false) : [];
      if (source && source.enabled !== false && source.status === "ready" && selectable.length > 0) {
        const preferred = selectable.find((model) => model.isDefault === true) ?? selectable[0]!;
        assert.ok(
          result.some((candidate) => candidate.provider === source.provider && candidate.model === preferred.id),
        );
      }
    }
  });
});

describe("avatar and mesh invariants", () => {
  test.prop<[string]>([fc.string({ maxLength: 64 })])(
    "meshAvatarSvg satisfies the full inline SVG contract",
    (seed) => {
      const svg = meshAvatarSvg(seed);
      const effectiveSeed = seed || "seed";
      const icon = buildParams(effectiveSeed).icon;
      assert.equal(svg, meshAvatarSvg(seed));
      assert.ok(svg.startsWith("<svg "));
      assert.ok(icon.paths.every((path) => svg.includes(`<path d="${path}"/>`)));
      assert.ok(svg.includes('stroke="#'));
      assert.ok(!svg.includes('stroke="url(#'));
      assert.ok(svg.includes("<linearGradient"));
      assert.equal(findSvgIconProblem(svg), null);
      assert.ok(Buffer.byteLength(svg) <= PLUGIN_SVG_ICON_MAX_BYTES);
      assert.equal(meshAvatarIcon(seed).svg, svg);
    },
  );

  test.prop<[string | null | undefined]>([
    fc.constantFrom<string | null | undefined>("", null, undefined),
  ])("empty avatar seeds fall back to the default seed", (seed) => {
    assert.equal(meshAvatarSvg(seed), meshAvatarSvg("seed"));
    assert.equal(meshAvatarIcon(seed).svg, meshAvatarSvg("seed"));
  });

  test.prop<[string]>([fc.string()])(
    "buildParams seeds valid fields, palettes, icons and bounded parameters",
    (seed) => {
      const params = buildParams(seed);
      const described = describeSeed(seed);
      assert.equal(params.field.id, described.field.id);
      assert.equal(params.palette.name, described.palette.name);
      assert.equal(params.icon.id, described.icon.id);
      assert.ok(FIELDS.some((field) => field.id === params.field.id));
      assert.ok(PALETTES.some((palette) => palette.name === params.palette.name));
      assert.ok(ICONS.some((icon) => icon.id === params.icon.id));
      assert.deepEqual(iconColor(params), params.palette.rgb[0]);
      assert.ok(params.angle >= 0 && params.angle < Math.PI * 2);
      assert.ok(params.p1 >= 0 && params.p1 < Math.PI * 2);
      assert.ok(params.p2 >= 0 && params.p2 < Math.PI * 2);
      assert.ok(params.p3 >= 0 && params.p3 < Math.PI * 2);
      assert.ok(params.f1 >= 0.42 && params.f1 < 0.72);
      assert.ok(params.f2 >= 0.4 && params.f2 < 0.7);
      assert.ok(params.amp >= 0.06 && params.amp < 0.13);
      assert.ok(params.shift >= 0 && params.shift < 1);
      assert.ok(params.flip === -1 || params.flip === 1);
      assert.ok(params.ridgePhase >= 0 && params.ridgePhase < 1);
      assert.ok(params.sharp === 0 || (params.sharp >= 0.55 && params.sharp < 1));
      assert.ok(params.focusX >= 0.3 && params.focusX < 0.7);
      assert.ok(params.focusY >= 0.3 && params.focusY < 0.7);
      assert.equal(params.nodes?.length, params.field.id === "facet" ? 9 : undefined);
    },
  );

  const unit = fc.integer({ min: -100, max: 200 }).map((value) => value / 100);
  const arbOverrides: fc.Arbitrary<MeshOverrides> = fc.record({
    field: fc.option(fc.constantFrom("drift" as const, "facet" as const), { nil: undefined }),
    palette: fc.option(fc.constantFrom(...PALETTES.map((palette) => palette.name)), { nil: undefined }),
    angle: fc.option(unit, { nil: undefined }),
    p1: fc.option(unit, { nil: undefined }),
    p2: fc.option(unit, { nil: undefined }),
    p3: fc.option(unit, { nil: undefined }),
    f1: fc.option(unit, { nil: undefined }),
    f2: fc.option(unit, { nil: undefined }),
    amp: fc.option(unit, { nil: undefined }),
    shift: fc.option(unit, { nil: undefined }),
    flip: fc.option(fc.constantFrom(-1 as const, 1 as const), { nil: undefined }),
    ridgePhase: fc.option(unit, { nil: undefined }),
    sharp: fc.option(unit, { nil: undefined }),
    focusX: fc.option(unit, { nil: undefined }),
    focusY: fc.option(unit, { nil: undefined }),
  });

  const numericKeys = [
    "angle",
    "p1",
    "p2",
    "p3",
    "f1",
    "f2",
    "amp",
    "shift",
    "flip",
    "ridgePhase",
    "sharp",
    "focusX",
    "focusY",
  ] as const;

  test.prop<[string, MeshOverrides]>([fc.string(), arbOverrides])(
    "buildParams applies overrides without changing unrelated seeded values",
    (seed, overrides) => {
      const base = buildParams(seed);
      const params = buildParams(seed, overrides);
      assert.deepEqual(buildParams(seed), base);
      assert.equal(params.icon.id, base.icon.id);
      assert.equal(params.field.id, overrides.field ?? base.field.id);
      assert.equal(params.palette.name, overrides.palette ?? base.palette.name);
      for (const key of numericKeys) {
        const expected = overrides[key] !== undefined ? overrides[key] : base[key];
        assert.equal(params[key], expected, key);
      }
      assert.equal(params.nodes?.length, params.field.id === "facet" ? 9 : undefined);
    },
  );

  test.prop<[string, number]>([fc.string(), fc.integer({ min: -100, max: 200 })])(
    "sampleStops clamps and stays within the palette colour range",
    (seed, rawT) => {
      const rgb = buildParams(seed).palette.rgb;
      const color = sampleStops(rgb, rawT / 100);
      assert.equal(color.length, 3);
      for (const channel of color) assert.ok(Number.isFinite(channel) && channel >= 0 && channel <= 255);
      assert.deepEqual(sampleStops(rgb, -1), rgb[0]);
      assert.deepEqual(sampleStops(rgb, 2), rgb[rgb.length - 1]);
    },
  );

  test.prop<[string, number, number]>([
    fc.string(),
    fc.integer({ min: -100, max: 200 }),
    fc.integer({ min: -100, max: 200 }),
  ])("warp, colorAt and litColor return finite bounded values", (seed, rawU, rawV) => {
    const params = buildParams(seed);
    const u = rawU / 100;
    const v = rawV / 100;
    const [wx, wy] = warp(params, u, v);
    assert.ok(Number.isFinite(wx) && Number.isFinite(wy));
    for (const channel of [...colorAt(params, u, v), ...litColor(params, u, v)]) {
      assert.ok(Number.isFinite(channel) && channel >= 0 && channel <= 255);
    }
  });

  test.prop<[string]>([fc.string()])("hashSeed and makeRng are deterministic and bounded", (seed) => {
    const hash = hashSeed(seed);
    assert.ok(Number.isInteger(hash) && hash >= 0 && hash <= 0xffffffff);
    const first = makeRng(seed);
    const second = makeRng(seed);
    for (let i = 0; i < 5; i++) {
      const value = first();
      assert.ok(value >= 0 && value < 1);
      assert.equal(value, second());
    }
  });

  test.prop<[number, number, number]>([
    fc.integer({ min: -1000, max: 1000 }),
    fc.integer({ min: 0, max: 1000 }),
    fc.integer({ min: 1, max: 1000 }),
  ])("clamp bounds a value between min and max", (value, min, width) => {
    const max = min + width;
    const result = clamp(value, min, max);
    assert.ok(result >= min && result <= max);
    assert.equal(result, Math.min(Math.max(value, min), max));
  });

  test.prop<[number]>([fc.integer({ min: 0, max: 0xffffff })])(
    "hexToRgb decodes six-digit colours",
    (value) => {
      const hex = `#${value.toString(16).padStart(6, "0")}`;
      assert.deepEqual(hexToRgb(hex), [(value >> 16) & 255, (value >> 8) & 255, value & 255]);
    },
  );
});
