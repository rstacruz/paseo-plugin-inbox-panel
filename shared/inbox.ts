// Pure inbox logic: sections, ordering, state changes. No React or Node dependency; shared by client and server and easy to test.
import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { DEFAULT_SNOOZE_PRESETS, type InboxEntry, type InboxOp, type InboxStateMap, type SnoozePresetRule } from "./contract";

/** Grace period before leaving Running, so items don't jump back and forth between turns. */
export const GRACE_MS = 2000;
/** A workspace with nothing unread and no activity for this long counts as settled (computed, never written). */
export const AUTO_SETTLE_MS = 7 * 24 * 3600 * 1000;

export type Section = "pinned" | "inbox" | "working" | "snoozed" | "settled";
export const SECTION_ORDER: readonly Section[] = ["pinned", "inbox", "working", "snoozed", "settled"];

export function ms(iso: string | null | undefined): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

export function isUnread(e: InboxEntry | undefined): boolean {
  return !!e && (e.unreadAt ?? 0) > (e.readAt ?? 0);
}

export function isSnoozed(e: InboxEntry | undefined, now: number): boolean {
  return e?.snoozedUntil != null && e.snoozedUntil > now;
}

/** The inbox only tracks top-level, non-background workspaces that are not archiving. */
export function isListed(ws: PluginWorkspaceSnapshot): boolean {
  return !ws.background && ws.parentAgent == null && ws.archivingAt == null;
}

/**
 * Time used for ordering and display: when it returned to the inbox, else the last message you sent, else creation time.
 * Not statusEnteredAt: opening an agent clears its attention and resets that to now.
 */
export function activityTime(ws: PluginWorkspaceSnapshot, e: InboxEntry | undefined): number {
  return Math.max(e?.returnedAt ?? 0, ms(ws.lastPromptAt), ms(ws.createdAt));
}

export function isWorking(ws: PluginWorkspaceSnapshot, leftRunningAt: number | undefined, now: number): boolean {
  if (ws.status === "running") return true;
  if (ws.status !== "done") return false;
  return leftRunningAt != null && now - leftRunningAt < GRACE_MS;
}

/** Settling while a turn is still running: the settle lands when the turn ends. */
export function isSettling(ws: PluginWorkspaceSnapshot, e: InboxEntry | undefined): boolean {
  return ws.status === "running" && e?.settledAt != null;
}

export function sectionOf(
  ws: PluginWorkspaceSnapshot,
  e: InboxEntry | undefined,
  leftRunningAt: number | undefined,
  now: number,
): Section {
  // An explicit settle wins over pin; while the agent is running it stays in Running (or Pinned) until the turn ends.
  if (e?.settledAt != null && ws.status !== "running") return "settled";
  // Snoozing hides a pinned agent from Pinned until the snooze ends, then it returns to Pinned.
  if (isSnoozed(e, now)) return "snoozed";
  if (e?.pinned !== false && (e?.pinned || ws.pinnedAt)) return "pinned";
  if (isWorking(ws, leftRunningAt, now)) return "working";
  const needsYou = ws.status === "needs_input" || ws.status === "failed";
  if (!needsYou && !isUnread(e) && now - activityTime(ws, e) > AUTO_SETTLE_MS) return "settled";
  return "inbox";
}

/** Optimistic section after an action, or null when the action removes the row. */
export function sectionAfterOp(
  ws: PluginWorkspaceSnapshot,
  e: InboxEntry | undefined,
  op: InboxOp,
  now: number,
  until?: number,
): Section | null {
  if (op === "purge") return null;
  return sectionOf(ws, applyOp(e ?? {}, op, now, until), undefined, now);
}

/** Whether an action moves the row out of its current section or removes it. */
export function leavesSection(
  ws: PluginWorkspaceSnapshot,
  e: InboxEntry | undefined,
  section: Section,
  op: InboxOp,
  now: number,
  until?: number,
): boolean {
  return sectionAfterOp(ws, e, op, now, until) !== section;
}

/** Sort key within a section; larger sorts higher. */
export function sortKey(ws: PluginWorkspaceSnapshot, e: InboxEntry | undefined, section: Section): number {
  // Snoozed: by wake time, earliest first.
  if (section === "snoozed") return -(e?.snoozedUntil ?? 0);
  // Like t3code: Running is ordered by the last message you sent.
  if (section === "working") return Math.max(ms(ws.lastPromptAt), ms(ws.createdAt));
  if (section === "settled") return e?.settledAt ?? activityTime(ws, e);
  return activityTime(ws, e);
}

// ---- Server side: state changes from events and actions ----

export type AttentionKind = "finished" | "failed" | "permission";

/** Turn finished / failed / waiting for approval: mark unread and move to the top of the inbox. Failures and approvals wake a snooze early. */
export function onAttention(e: InboxEntry, kind: AttentionKind, now: number): InboxEntry {
  // Settled while running: a completed turn keeps the settle; failures and approvals pull it back to the inbox.
  if (kind === "finished" && e.settledAt != null) return e;
  const next: InboxEntry = { ...e, unreadAt: now, returnedAt: now, settledAt: undefined };
  if (isSnoozed(e, now) && kind !== "finished") {
    next.snoozedUntil = undefined;
    next.snoozedAt = undefined;
    next.woke = true;
  }
  return next;
}

/** Started running again: unsettle, clear any pending update from the previous turn, and return it to the inbox. */
export function onTurnStart(e: InboxEntry): InboxEntry {
  const clearPending = e.update?.status === "pending";
  if (!clearPending && e.settledAt == null) return e;
  const next = { ...e };
  if (clearPending) next.update = undefined;
  if (next.settledAt != null) next.settledAt = undefined;
  return next;
}

/** Snooze expired: back to the inbox, marked unread. Returns null if not yet due. */
export function onSnoozeTick(e: InboxEntry, now: number): InboxEntry | null {
  if (e.snoozedUntil == null || e.snoozedUntil > now) return null;
  const t = e.snoozedUntil;
  return { ...e, snoozedUntil: undefined, snoozedAt: undefined, woke: true, unreadAt: t, returnedAt: t };
}

export function applyOp(e: InboxEntry, op: InboxOp, now: number, until?: number): InboxEntry {
  switch (op) {
    case "read":
      return { ...e, readAt: now, woke: false };
    case "unread":
      return { ...e, unreadAt: now, readAt: Math.min(e.readAt ?? 0, now - 1) };
    case "snooze":
      return { ...e, snoozedUntil: until ?? now + 3600_000, snoozedAt: now, woke: false, settledAt: undefined };
    case "unsnooze":
      return { ...e, snoozedUntil: undefined, snoozedAt: undefined, returnedAt: now };
    case "settle":
      return { ...e, settledAt: now, readAt: now, woke: false, snoozedUntil: undefined, snoozedAt: undefined };
    case "unsettle":
      return { ...e, settledAt: undefined, snoozedUntil: undefined, snoozedAt: undefined, returnedAt: now };
    case "ack":
      return { ...e, woke: false };
    case "pin":
      // Pinning a settled agent brings it back to Pinned.
      return { ...e, pinned: true, settledAt: undefined };
    case "unpin":
      return { ...e, pinned: false };
    case "purge":
      // Paseo archiving is a server side effect; the archive hook removes the entry.
      return e;
  }
}

/** Saved entry ids with no matching live workspace. */
export function staleEntryIds(state: InboxStateMap, liveWorkspaceIds: readonly string[]): string[] {
  const live = new Set(liveWorkspaceIds);
  return Object.keys(state).filter((id) => !live.has(id));
}

/** Drop undefined fields; an empty object becomes null (removable from state). */
export function compact(e: InboxEntry): InboxEntry | null {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(e)) if (v !== undefined && v !== false) out[k] = v;
  return Object.keys(out).length ? (out as InboxEntry) : null;
}

// ---- Snooze presets ----

export interface SnoozePreset {
  id: string;
  label: string;
  /** Wake-up time, such as "18:00" or "Mon 09:00". */
  when: string;
  until: number;
}

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAY_INDEX: Record<string, number> = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };

function hm(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function afterMinutesLabel(minutes: number) {
  if (minutes % 1440 === 0) {
    const n = minutes / 1440;
    return `In ${n} day${n === 1 ? "" : "s"}`;
  }
  if (minutes % 60 === 0) {
    const n = minutes / 60;
    return `In ${n} hour${n === 1 ? "" : "s"}`;
  }
  return `In ${minutes} minute${minutes === 1 ? "" : "s"}`;
}

function resolvePreset(rule: SnoozePresetRule, now: number) {
  const nowDate = new Date(now);
  if (rule.kind === "after") {
    const wake = new Date(now + rule.minutes * 60_000);
    const sameDay = wake.toDateString() === nowDate.toDateString();
    return {
      id: `after-${rule.minutes}`,
      label: afterMinutesLabel(rule.minutes),
      when: sameDay ? hm(wake) : `${WEEKDAY[wake.getDay()]} ${hm(wake)}`,
      until: wake.getTime(),
    };
  }
  let daysAhead: number;
  if (rule.day === "today") daysAhead = 0;
  else if (rule.day === "tomorrow") daysAhead = 1;
  else if (rule.day === "in-2-days") daysAhead = 2;
  else if (rule.day === "in-3-days") daysAhead = 3;
  else daysAhead = ((WEEKDAY_INDEX[rule.day]! - nowDate.getDay() + 7) % 7) || 7;
  const wake = new Date(now);
  wake.setDate(wake.getDate() + daysAhead);
  wake.setHours(Number(rule.time.slice(0, 2)), Number(rule.time.slice(3)), 0, 0);
  // Hide a time of day that has already passed today.
  if (wake.getTime() <= now) return null;
  let label: string;
  if (daysAhead === 0) {
    const hour = wake.getHours();
    label = hour < 12 ? "This morning" : hour < 17 ? "This afternoon" : "This evening";
  } else if (daysAhead === 1) label = "Tomorrow";
  else if (rule.day === "in-2-days") label = "In 2 days";
  else if (rule.day === "in-3-days") label = "In 3 days";
  else label = `Next ${WEEKDAY_LONG[wake.getDay()]}`;
  const when = daysAhead > 1 ? `${WEEKDAY[wake.getDay()]} ${hm(wake)}` : hm(wake);
  return { id: `at-${rule.day}-${rule.time.replace(":", "")}`, label, when, until: wake.getTime() };
}

/** Snooze presets in configured order */
export function resolveSnoozePresets(now: number, rules: readonly SnoozePresetRule[] = DEFAULT_SNOOZE_PRESETS) {
  const seen = new Set<number>();
  const resolved: SnoozePreset[] = [];
  for (const rule of rules) {
    const preset = resolvePreset(rule, now);
    if (!preset) continue;
    const minute = Math.floor(preset.until / 60_000);
    if (seen.has(minute)) continue;
    seen.add(minute);
    resolved.push(preset);
  }
  return resolved;
}

export type SnoozeUnit = "hour" | "day";

/** Custom snooze: a number of hours, or days at the same time of day. */
export function customSnoozeUntil(amount: number, unit: SnoozeUnit, now: number): number {
  return now + amount * (unit === "hour" ? 3600_000 : 86400_000);
}

const DEFAULT_PRESET_ALIASES: Record<string, string> = {
  "1h": "after-60",
  "3h": "after-180",
  tomorrow: "at-tomorrow-0900",
  monday: "at-monday-0900",
  week: "at-monday-0900",
};

function findDefaultPreset(id: string, now: number) {
  for (const rule of DEFAULT_SNOOZE_PRESETS) {
    const preset = resolvePreset(rule, now);
    if (preset?.id === id) return preset;
  }
  return undefined;
}

/** Preset for a slash command argument */
export function findSnoozePreset(
  arg: string,
  now: number,
  rules: readonly SnoozePresetRule[] = DEFAULT_SNOOZE_PRESETS,
) {
  const presets = resolveSnoozePresets(now, rules);
  const a = arg.trim().toLowerCase();
  if (!a) return presets[0];
  const aliasId = Object.hasOwn(DEFAULT_PRESET_ALIASES, a) ? DEFAULT_PRESET_ALIASES[a] : undefined;
  if (aliasId) return findDefaultPreset(aliasId, now);
  const m = /^(\d+(?:\.\d+)?)\s*(m|mins?|minutes?|h|hrs?|hours?|d|days?)$/.exec(a);
  if (m) {
    const amount = Number(m[1]);
    const unit = m[2].startsWith("m") ? "minute" : m[2].startsWith("h") ? "hour" : "day";
    const factor = unit === "minute" ? 60_000 : unit === "hour" ? 3600_000 : 86400_000;
    const until = now + amount * factor;
    return {
      id: "custom",
      label: `In ${m[1]} ${unit === "minute" ? "m" : unit === "hour" ? "h" : "d"}`,
      when: hm(new Date(until)),
      until,
    };
  }
  return presets.find(
    (p) => p.id === a || p.label.replace(/\s/g, "").toLowerCase() === a.replace(/\s/g, ""),
  );
}

// ---- Display ----

/** Relative time in t3code's short style. */
export function relativeTime(t: number, now: number): string {
  if (!t) return "";
  const d = now - t;
  if (d < 60_000) return "now";
  if (d < 3600_000) return `${Math.floor(d / 60_000)}m`;
  if (d < 86400_000) return `${Math.floor(d / 3600_000)}h`;
  return `${Math.floor(d / 86400_000)}d`;
}

/** When a snooze wakes: Today 21:30, Tomorrow 09:00, Mon 09:00 (within a week), 11-30 09:00. */
export function snoozeWakeLabel(until: number, now: number): string {
  const d = new Date(until);
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const day0 = (t: number) => {
    const x = new Date(t);
    return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  };
  const days = Math.round((day0(until) - day0(now)) / 86400_000);
  if (days <= 0) return `Today ${hm}`;
  if (days === 1) return `Tomorrow ${hm}`;
  if (days < 7) return `${"Sun Mon Tue Wed Thu Fri Sat".split(" ")[d.getDay()]} ${hm}`;
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${hm}`;
}

/** How long it has been running. */
export function elapsedLabel(since: number, now: number): string {
  if (!since) return "";
  const s = Math.max(0, Math.floor((now - since) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
}

export type StatusTone = "approval" | "working" | "failed" | "finished" | "woke";

export interface RowStatus {
  text: string;
  tone: StatusTone;
  /** Lucide icon; omitted when a filled dot is used. */
  icon?: string;
  /** Draw a filled dot instead of an icon (finished, unread). */
  dot?: boolean;
  /** The running status icon spins. */
  spin?: boolean;
  /** Optional icon next to the main one, such as Check while a running agent is queued to settle. */
  extraIcon?: string;
  extraTone?: StatusTone;
}

export type AvatarCue = "unread" | "running" | "settled" | "snoozed" | "snoozed-unread";

/** Avatar badge shown when avatars are on. Needs-you, failed and woke rows keep their row icon. */
export function avatarCue(section: Section, status: RowStatus | null, unread = false) {
  if (status?.spin) return "running";
  if (status?.dot) return "unread";
  if (section === "settled") return "settled";
  if (section === "snoozed") return unread ? "snoozed-unread" : "snoozed";
  return null;
}

/** One status per row (snoozed rows show only their wake time), in t3code's priority: needs you → running → failed → woke → finished; otherwise the time. */
export function rowStatus(
  ws: PluginWorkspaceSnapshot,
  e: InboxEntry | undefined,
  section: Section,
  now: number,
): RowStatus | null {
  // Snoozed rows show only when they wake, never Finished / Needs you.
  if (section === "snoozed") return null;
  if (ws.status === "needs_input") return { text: "Needs you", tone: "approval", icon: "MessageCircleQuestion" };
  if (section === "working" || ws.status === "running") {
    const since = ms(ws.statusEnteredAt);
    const running: RowStatus = { text: elapsedLabel(since, now), tone: "working", icon: "LoaderCircle", spin: true };
    // Queued to settle: keep the spinner and elapsed time, with a settle icon next to the spinner.
    return isSettling(ws, e) ? { ...running, extraIcon: "Check", extraTone: "finished" } : running;
  }
  if (ws.status === "failed") return { text: "Failed", tone: "failed", icon: "CircleAlert" };
  if (e?.woke && isUnread(e)) return { text: "Woke", tone: "woke", icon: "AlarmClock" };
  if (isUnread(e)) return { text: relativeTime(activityTime(ws, e), now), tone: "finished", dot: true };
  return null;
}

/** t3code-style dimming: running and read rows use the muted color and regular weight; rows that need you stay prominent. */
export function recedes(ws: PluginWorkspaceSnapshot, e: InboxEntry | undefined, section: Section): boolean {
  if (ws.status === "needs_input" || ws.status === "failed") return false;
  if (section === "working") return true;
  return !isUnread(e) && !e?.woke;
}

/** The slice of Paseo's pull request record the sidebar reads. */
export interface PullRequestInfo {
  number?: number;
  url: string;
  state: string;
  isMerged: boolean;
  isDraft?: boolean;
  checksStatus?: "success" | "pending" | "none" | "failure";
}

export type BadgeTone = "success" | "pending" | "failure" | "merged" | "muted";

export interface PullRequestBadge {
  number: number | null;
  url: string;
  icon: string;
  tone: BadgeTone;
  /** CI result; null when there are no checks or the PR is merged or closed. */
  checks: { icon: string; tone: BadgeTone; label: string } | null;
}

const CHECKS: Record<"success" | "pending" | "failure", NonNullable<PullRequestBadge["checks"]>> = {
  success: { icon: "CircleCheck", tone: "success", label: "Checks passed" },
  pending: { icon: "CircleDot", tone: "pending", label: "Checks running" },
  failure: { icon: "CircleX", tone: "failure", label: "Checks failed" },
};

/** What the row shows for a workspace's pull request: its state icon, number and CI result. */
export function pullRequestBadge(pr: PullRequestInfo | null | undefined): PullRequestBadge | null {
  if (!pr) return null;
  const base = { number: pr.number ?? null, url: pr.url };
  if (pr.isMerged) return { ...base, icon: "GitMerge", tone: "merged", checks: null };
  if (pr.state.toLowerCase() === "closed") return { ...base, icon: "GitPullRequestClosed", tone: "failure", checks: null };
  const status = pr.checksStatus;
  const checks = status === "success" || status === "pending" || status === "failure" ? CHECKS[status] : null;
  if (pr.isDraft) return { ...base, icon: "GitPullRequestDraft", tone: "muted", checks };
  return { ...base, icon: "GitPullRequest", tone: "success", checks };
}
