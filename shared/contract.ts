// Contract between the client and the plugin server. Inbox state lives on the server in the plugin's own data file; pin/unpin mirror Paseo's workspace pin and "purge" archives workspaces in Paseo.
import { defineRpc, defineSettings, defineSubscription } from "@getpaseo/plugin";
import { z } from "zod";

export const updateSchema = z.object({
  turnId: z.string(),
  status: z.enum(["pending", "ai", "fallback", "error"]),
  /** Clipped first-paragraph fallback, kept after the AI recap arrives for Show message mode. */
  fallback: z.string().optional(),
  /** AI recap, or the error message for failed turns. */
  recap: z.string().optional(),
  nextSteps: z.array(z.string()).default([]),
  generatedAt: z.number(),
  model: z.string().optional(),
});
export type InboxUpdate = z.infer<typeof updateSchema>;

export const entrySchema = z.object({
  /** Last time the agent needed attention (turn finished, failed, waiting for approval, snooze expired). */
  unreadAt: z.number().optional(),
  /** Last time it was marked read; unread when unreadAt is later than this. */
  readAt: z.number().optional(),
  /** When it returned to the inbox; the inbox is sorted by this, newest first. */
  returnedAt: z.number().optional(),
  snoozedUntil: z.number().optional(),
  snoozedAt: z.number().optional(),
  woke: z.boolean().optional(),
  settledAt: z.number().optional(),
  pinned: z.boolean().optional(),
  update: updateSchema.optional(),
});
export type InboxEntry = z.infer<typeof entrySchema>;

export const stateSchema = z.record(z.string(), entrySchema);
export type InboxStateMap = z.infer<typeof stateSchema>;

export const stateSubscription = defineSubscription({
  name: "inbox.state",
  input: z.object({}),
  event: z.object({ state: stateSchema }),
});

/** "purge" archives the workspaces in Paseo; the workspace.archive.after hook then removes their inbox entries. "pin"/"unpin" mirror Paseo's workspace pin flag. */
export const opSchema = z.enum(["read", "unread", "ack", "snooze", "unsnooze", "settle", "unsettle", "purge", "pin", "unpin"]);
export type InboxOp = z.infer<typeof opSchema>;

export const actionRpc = defineRpc({
  name: "inbox.action",
  input: z.object({
    workspaceIds: z.array(z.string()).min(1),
    op: opSchema,
    /** For snooze: wake-up time (epoch milliseconds). */
    until: z.number().optional(),
  }),
  output: z.object({ ok: z.boolean() }),
});

export const updateModeSchema = z
  .enum(["none", "fallback", "recap", "recap-next"])
  .transform((mode) => (mode === "recap-next" ? "recap" : mode));
export type UpdateMode = z.infer<typeof updateModeSchema>;

/** Host-scoped display mode. `updateMode` omitted means the default message view. */
export const displaySchema = z.object({
  updateMode: updateModeSchema.optional(),
});
export type Display = z.infer<typeof displaySchema>;
export const displaySettings = defineSettings({ id: "display", scope: "host", version: 1, schema: displaySchema });

const snoozeDaySchema = z.enum(["today", "tomorrow", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]);

export const snoozePresetRuleSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("after"),
    /** Relative delay, canonical in minutes. Range: 1 minute .. 30 days. */
    minutes: z.number().int().min(1).max(60 * 24 * 30),
  }),
  z.object({
    kind: z.literal("at"),
    day: snoozeDaySchema,
    /** Local clock time, HH:MM (24-hour). */
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  }),
]);
export type SnoozePresetRule = z.infer<typeof snoozePresetRuleSchema>;

/** Default snooze rules: 1 hour, 3 hours, tomorrow 9:00, next Monday 9:00. */
export const DEFAULT_SNOOZE_PRESETS: readonly SnoozePresetRule[] = [
  { kind: "after", minutes: 60 },
  { kind: "after", minutes: 180 },
  { kind: "at", day: "tomorrow", time: "09:00" },
  { kind: "at", day: "monday", time: "09:00" },
];

/** Per-device sidebar preferences. `hostId` null means all hosts. */
export const prefsSchema = z.object({
  /** Defaulted so a fresh device reads as ready prefs and can persist its first selection. */
  hostId: z.string().nullable().default(null),
  updateMode: updateModeSchema.optional(),
  /** Show the 32 px Mesh Foundry avatar beside each row title. Off by default. */
  showAvatars: z.boolean().default(false),
  /** Snooze menu presets, in resolved wake-time order when shown. */
  snoozePresets: z.array(snoozePresetRuleSchema).max(8).default([...DEFAULT_SNOOZE_PRESETS]),
});
export type Prefs = z.infer<typeof prefsSchema>;
export const prefsSettings = defineSettings({ id: "preferences", scope: "device", version: 1, schema: prefsSchema });
