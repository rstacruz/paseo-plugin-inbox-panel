import assert from "node:assert/strict";
import { fc, test } from "@fast-check/vitest";
import { describe } from "vitest";
import { PLUGIN_SVG_ICON_MAX_BYTES, findSvgIconProblem, type PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import type { InboxEntry } from "../shared/contract";
import {
  SECTION_ORDER,
  applyOp,
  isUnread,
  onSnoozeTick,
  sectionOf,
  sortKey,
  type Section,
} from "../shared/inbox";
import { clipText, firstParagraph, parseSummaryResponse } from "../shared/update";
import { meshAvatarSvg } from "../client/mesh-avatar";

const MAX_TIME = 2_000_000_000_000;
const timestamp = fc.integer({ min: 0, max: MAX_TIME });
const isoTime = timestamp.map((t) => new Date(t).toISOString());
const optionalTime = fc.option(timestamp, { nil: undefined });
const optionalIso = fc.option(isoTime, { nil: null });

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

const arbWorkspace = fc
  .record({
    status: fc.constantFrom<PluginWorkspaceSnapshot["status"]>("needs_input", "failed", "running", "done"),
    pinnedAt: optionalIso,
    createdAt: optionalIso,
    lastPromptAt: optionalIso,
    statusEnteredAt: optionalIso,
  })
  .map((fields) => ws(fields));

const arbEntry: fc.Arbitrary<InboxEntry> = fc.record({
  unreadAt: optionalTime,
  readAt: optionalTime,
  returnedAt: optionalTime,
  snoozedUntil: optionalTime,
  snoozedAt: optionalTime,
  settledAt: optionalTime,
  pinned: fc.option(fc.boolean(), { nil: undefined }),
  woke: fc.option(fc.boolean(), { nil: undefined }),
});

const arbSection = fc.constantFrom<Section>(...SECTION_ORDER);

describe("inbox invariants", () => {
  test.prop<[PluginWorkspaceSnapshot, InboxEntry, number, number]>([arbWorkspace, arbEntry, timestamp, fc.integer({ min: 1, max: 86_400_000 })])(
    "a snoozed row is hidden in the snoozed section",
    (workspace, entry, now, duration) => {
      const snoozed = applyOp(entry, "snooze", now, now + duration);
      assert.equal(sectionOf(workspace, snoozed, undefined, now), "snoozed");
    },
  );

  test.prop<[PluginWorkspaceSnapshot, number, number]>([arbWorkspace, timestamp, fc.integer({ min: 1, max: 86_400_000 })])(
    "pin survives a snooze and wake cycle",
    (workspace, now, duration) => {
      const snoozed = applyOp(applyOp({}, "pin", now), "snooze", now, now + duration);
      const woke = onSnoozeTick(snoozed, now + duration);
      assert.ok(woke);
      assert.equal(sectionOf(workspace, woke, undefined, now + duration), "pinned");
    },
  );

  test.prop<[InboxEntry, number]>([arbEntry, timestamp])(
    "read and unread round-trip",
    (entry, now) => {
      const unread = applyOp(entry, "unread", now);
      assert.ok(isUnread(unread));
      const read = applyOp(unread, "read", now);
      assert.ok(!isUnread(read));
      assert.ok(isUnread(applyOp(read, "unread", now + 1)));
    },
  );

  test.prop<[PluginWorkspaceSnapshot, InboxEntry | undefined, number | undefined, number]>([
    arbWorkspace,
    fc.option(arbEntry, { nil: undefined }),
    optionalTime,
    timestamp,
  ])(
    "sectionOf always returns a valid section",
    (workspace, entry, leftRunningAt, now) => {
      assert.ok(SECTION_ORDER.includes(sectionOf(workspace, entry, leftRunningAt, now)));
    },
  );

  test.prop<[PluginWorkspaceSnapshot, InboxEntry[], Section]>([
    arbWorkspace,
    fc.array(arbEntry, { maxLength: 8 }),
    arbSection,
  ])(
    "sortKey is total and consistent",
    (workspace, entries, section) => {
      const keys = entries.map((entry) => sortKey(workspace, entry, section));
      assert.ok(keys.every(Number.isFinite));
      assert.deepEqual(keys, entries.map((entry) => sortKey(workspace, entry, section)));
      const sorted = [...keys].sort((a, b) => b - a);
      for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i - 1]! >= sorted[i]!);
    },
  );
});

describe("update invariants", () => {
  test.prop<[string, number]>([fc.string(), fc.integer({ min: 0, max: 200 })])(
    "clipText respects maxChars",
    (input, maxChars) => {
      assert.ok(clipText(input, maxChars).length <= maxChars);
    },
  );

  test.prop<[string, number]>([fc.string(), fc.integer({ min: 0, max: 200 })])(
    "firstParagraph respects maxChars",
    (text, maxChars) => {
      const result = firstParagraph(text, maxChars);
      if (result !== undefined) assert.ok(result.length <= maxChars);
    },
  );

  test.prop<[string | null | undefined]>([fc.oneof(fc.string(), fc.constant(null), fc.constant(undefined))])(
    "parseSummaryResponse never throws",
    (raw) => {
      assert.doesNotThrow(() => parseSummaryResponse(raw));
    },
  );
});

describe("avatar invariants", () => {
  test.prop<[string]>([fc.string({ maxLength: 64 })])(
    "meshAvatarSvg is deterministic, valid and within the size limit",
    (seed) => {
      const svg = meshAvatarSvg(seed);
      assert.equal(svg, meshAvatarSvg(seed));
      assert.equal(findSvgIconProblem(svg), null);
      assert.ok(Buffer.byteLength(svg) <= PLUGIN_SVG_ICON_MAX_BYTES);
    },
  );
});
