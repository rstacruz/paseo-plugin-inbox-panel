// Inbox Panel server: listens in the daemon for turn finished / waiting for approval / started running, keeps inbox state and pushes it to every client.
// Inbox state lives in the plugin's own file; pin/unpin mirror Paseo's workspace pin and the "purge" action archives workspaces in Paseo.
import type { PluginServerContext } from "@getpaseo/plugin/server";
import { actionRpc, stateSubscription, type InboxEntry, type InboxOp, type InboxUpdate } from "./shared/contract";
import { applyOp, onAttention, onSnoozeTick, onTurnStart } from "./shared/inbox";
import { clipText, extractLastAssistantMessage, firstParagraph } from "./shared/update";
import { InboxStore } from "./server/store";
import { SummaryCoordinator } from "./server/summarize";

interface HookAgent {
  workspaceId: string | null;
  parentAgentId: string | null;
  background: boolean;
}

/** Only top-level, non-background agents in a workspace count; subagents and background helpers stay out of the inbox. */
function workspaceOf(agent: HookAgent): string | null {
  if (agent.background || agent.parentAgentId) return null;
  return agent.workspaceId;
}

/** Paseo's workspace pin flag for pin/unpin ops, or null for every other op. */
function pinnedFor(op: InboxOp): boolean | null {
  if (op === "pin") return true;
  if (op === "unpin") return false;
  return null;
}

export default function contribute(server: PluginServerContext) {
  const store = new InboxStore();
  const summaries = new SummaryCoordinator();
  const latestTurn = new Map<string, string>();
  const cleanups: Array<() => void> = [];

  cleanups.push(
    server.addHook("agent.turn.after", async ({ agent, outcome, turnId }, ctx) => {
      const id = workspaceOf(agent);
      if (!id) return;
      const now = Date.now();
      if (turnId != null) latestTurn.set(id, turnId);
      if (outcome.kind === "canceled") {
        // Interrupted by you: not marked unread; a queued settle still lands, otherwise it returns to the inbox.
        store.update([id], (e) => {
          const next: InboxEntry = { ...e, returnedAt: now };
          if (next.update?.status === "pending" && (turnId == null || next.update.turnId === turnId)) {
            next.update = undefined;
          }
          return next;
        });
        return;
      }
      if (outcome.kind === "failed") {
        const errorText = clipText(outcome.error.message || "Turn failed") || "Turn failed";
        const failedUpdate: InboxUpdate = {
          turnId: turnId ?? "",
          status: "error",
          fallback: errorText,
          recap: errorText,
          nextSteps: [],
          generatedAt: now,
        };
        store.update([id], (e) => ({ ...onAttention(e, "failed", now), update: failedUpdate }));
        return;
      }
      let text: string | undefined;
      if (turnId != null) {
        try {
          const page = await ctx.paseo.agents.ref(agent.id).timeline.refetch({
            direction: "tail",
            limit: 1,
            wholeTurns: true,
          });
          text = extractLastAssistantMessage(page.entries, turnId);
        } catch (err) {
          console.error(
            "[paseo-inbox-panel] timeline read failed",
            agent.id,
            err instanceof Error ? err.name : "Error",
          );
        }
      }
      if (turnId == null || !text) {
        store.update([id], (e) => onAttention(e, "finished", now));
        return;
      }
      const pending: InboxUpdate = {
        turnId,
        status: "pending",
        nextSteps: [],
        generatedAt: now,
      };
      const fallback = firstParagraph(text);
      if (fallback) pending.fallback = fallback;
      store.update([id], (e) => ({ ...onAttention(e, "finished", now), update: pending }));
      summaries.enqueue({
        paseo: ctx.paseo,
        workspaceId: id,
        turnId,
        cwd: agent.cwd,
        text,
        onResult: (response, model) => {
          if (latestTurn.get(id) !== turnId) return;
          store.update([id], (e) => {
            const current = e.update;
            if (!current || current.turnId !== turnId) return null;
            if (response) {
              const next: InboxUpdate = {
                ...current,
                status: "ai",
                recap: response.recap,
                nextSteps: response.nextSteps,
                generatedAt: Date.now(),
              };
              if (model) next.model = model;
              return { ...e, update: next };
            }
            if (current.status !== "pending") return null;
            return {
              ...e,
              update: { ...current, status: "fallback", nextSteps: [], generatedAt: Date.now() },
            };
          });
        },
      });
    }),
  );

  cleanups.push(
    server.addHook("agent.permission.before", async ({ agent }) => {
      const id = workspaceOf(agent);
      if (!id) return;
      store.update([id], (e) => onAttention(e, "permission", Date.now()));
    }),
  );

  cleanups.push(
    server.addHook("agent.turn.before", async ({ agent, turnId }) => {
      const id = workspaceOf(agent);
      if (!id) return;
      if (turnId != null) latestTurn.set(id, turnId);
      store.update([id], (e) => (e.settledAt == null ? null : onTurnStart(e)));
    }),
  );

  cleanups.push(
    server.addHook("workspace.archive.after", async ({ workspace }) => {
      latestTurn.delete(workspace.id);
      store.remove(workspace.id);
    }),
  );

  // Check for expired snoozes.
  const tick = setInterval(() => {
    const now = Date.now();
    const due = Object.keys(store.snapshot()).filter((id) => {
      const u = store.get(id).snoozedUntil;
      return u != null && u <= now;
    });
    if (due.length) store.update(due, (e) => onSnoozeTick(e, now));
  }, 20_000);
  cleanups.push(() => clearInterval(tick));

  server.handle(actionRpc, async ({ workspaceIds, op, until }, ctx) => {
    const now = Date.now();
    if (op === "purge") {
      let ok = true;
      for (const id of workspaceIds) {
        try {
          await ctx.paseo.workspaces.archive(id);
        } catch (err) {
          ok = false;
          console.error("[paseo-inbox-panel] archive failed", id, err);
        }
      }
      return { ok };
    }
    const pinned = pinnedFor(op);
    let ok = true;
    if (pinned != null) {
      for (const id of workspaceIds) {
        try {
          await ctx.paseo.workspaces.ref(id).setPinned(pinned);
        } catch (err) {
          ok = false;
          console.error("[paseo-inbox-panel] pin sync failed", id, err);
        }
      }
    }
    store.update(workspaceIds, (e) => applyOp(e, op, now, until));
    return { ok };
  });

  // The subscription closes as soon as the handler's promise settles, so keep it pending until the client disconnects (signal abort).
  server.handle(
    stateSubscription,
    (_input, ctx) =>
      new Promise<void>((resolve) => {
        void ctx.push({ state: store.snapshot() });
        const off = store.subscribe((state) => {
          void ctx.push({ state });
        });
        ctx.signal.addEventListener(
          "abort",
          () => {
            off();
            resolve();
          },
          { once: true },
        );
      }),
  );

  return () => {
    summaries.dispose();
    for (const c of cleanups.reverse()) c();
    store.flush();
  };
}
