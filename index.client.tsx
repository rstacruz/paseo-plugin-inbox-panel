// Plugin entry: registers the Inbox Panel sidebar view, ⌘K commands and the /snooze and /settle slash commands.
import type {
  PluginAgentCommandContext,
  PluginClientContext,
  PluginWorkspaceCommandContext,
} from "@getpaseo/plugin/client";
import { InboxSidebar } from "./client/sidebar";
import { InboxPanelSettings } from "./client/settings-screen";
import { actionRpc, type InboxOp, type SnoozePresetRule } from "./shared/contract";
import { findSnoozePreset, resolveSnoozePresets } from "./shared/inbox";
import { actionErrorMessage } from "./shared/optimistic";

type Ctx = PluginAgentCommandContext | PluginWorkspaceCommandContext;

const QUICK_SNOOZE: readonly { id: string; label: string; rule: SnoozePresetRule }[] = [
  { id: "after-60", label: "1 hour", rule: { kind: "after", minutes: 60 } },
  { id: "after-180", label: "3 hours", rule: { kind: "after", minutes: 180 } },
  { id: "at-tomorrow", label: "tomorrow 9:00", rule: { kind: "at", day: "tomorrow", time: "09:00" } },
  { id: "at-monday", label: "next Monday 9:00", rule: { kind: "at", day: "monday", time: "09:00" } },
];

function run(ctx: Ctx, op: InboxOp, until?: number) {
  return ctx.rpc(actionRpc, { workspaceIds: [ctx.workspace.id], op, until }).then((result) => {
    if (!result.ok) throw new Error(actionErrorMessage(op));
  });
}

export default function contribute(client: PluginClientContext) {
  const cleanups: Array<() => void> = [];

  cleanups.push(
    client.addSidebarView({
      id: "inbox-panel",
      title: "Inbox Panel",
      description: "Agents sorted like email: what needs you stays in the inbox; settle when finished, snooze or pin",
      Component: InboxSidebar,
    }),
  );

  cleanups.push(
    client.addSettingsScreen({
      id: "inbox-panel",
      title: "Inbox Panel",
      icon: "Inbox",
      Component: InboxPanelSettings,
    }),
  );

  cleanups.push(
    client.addCommandCenterItem({
      id: "inbox-panel-settings",
      title: "Inbox Panel: Snooze presets",
      icon: "Settings",
      keywords: ["inbox panel", "inbox", "snooze", "presets", "settings"],
      context: "global",
      onSelect: (ctx) => ctx.openSettings("inbox-panel"),
    }),
  );

  const commands: Array<{ id: string; title: string; icon: string; op: InboxOp; until?: (now: number) => number }> = [
    { id: "settle", title: "Inbox Panel: Settle", icon: "Check", op: "settle" },
    { id: "unread", title: "Inbox Panel: Mark unread", icon: "Mail", op: "unread" },
    { id: "unsettle", title: "Inbox Panel: Move to inbox", icon: "Undo2", op: "unsettle" },
    { id: "unsnooze", title: "Inbox Panel: Wake now", icon: "AlarmClockOff", op: "unsnooze" },
    { id: "pin", title: "Inbox Panel: Pin", icon: "Pin", op: "pin" },
    { id: "unpin", title: "Inbox Panel: Unpin", icon: "PinOff", op: "unpin" },
    ...QUICK_SNOOZE.map((quick) => ({
      id: `snooze-${quick.id}`,
      title: `Inbox Panel: Snooze (${quick.label})`,
      icon: "Clock",
      op: "snooze" as const,
      until: (now: number) => resolveSnoozePresets(now, [quick.rule])[0]!.until,
    })),
  ];

  for (const cmd of commands) {
    for (const context of ["agent", "workspace"] as const) {
      const base = {
        id: `${cmd.id}-${context}`,
        title: cmd.title,
        icon: cmd.icon,
        keywords: ["inbox panel", "inbox", cmd.op],
      };
      const onSelect = (ctx: Ctx) => run(ctx, cmd.op, cmd.until?.(Date.now()));
      cleanups.push(
        context === "agent"
          ? client.addCommandCenterItem({ ...base, context, onSelect })
          : client.addCommandCenterItem({ ...base, context, onSelect }),
      );
    }
  }

  cleanups.push(
    client.addSlashCommand({
      name: "snooze",
      description: "Inbox Panel: snooze the current agent",
      argumentHint: "30m | 1h | 3h | tomorrow | monday | 5h | 2d",
      context: "agent",
      onSubmit: (ctx) => {
        const now = Date.now();
        const opt = findSnoozePreset(ctx.args, now) ?? resolveSnoozePresets(now, [{ kind: "after", minutes: 60 }])[0]!;
        return run(ctx, "snooze", opt.until);
      },
    }),
  );

  cleanups.push(
    client.addSlashCommand({
      name: "settle",
      description: "Inbox Panel: settle the current agent",
      argumentHint: "",
      context: "agent",
      onSubmit: (ctx) => run(ctx, "settle"),
    }),
  );

  return () => {
    for (const c of cleanups.reverse()) c();
  };
}
