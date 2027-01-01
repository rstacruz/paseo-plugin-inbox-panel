// Client-side optimistic inbox state: pending local actions layered over server snapshots until the RPC resolves.
import type { InboxOp, InboxStateMap } from "./contract";
import { applyOp } from "./inbox";

export interface PendingAction {
  seq: number;
  ids: readonly string[];
  op: InboxOp;
  until?: number;
  at: number;
}

/** Apply one local action to an inbox state map. Purge removes the row in Paseo, not in inbox state. */
export function applyAction(state: InboxStateMap, action: Omit<PendingAction, "seq">): InboxStateMap {
  if (action.op === "purge") return state;
  const next = { ...state };
  for (const id of action.ids) next[id] = applyOp(next[id] ?? {}, action.op, action.at, action.until);
  return next;
}

/** Server snapshot with pending local actions applied on top. */
export function optimisticState(serverState: InboxStateMap, pending: readonly PendingAction[]): InboxStateMap {
  let next: InboxStateMap | null = null;
  for (const action of pending) {
    if (action.op === "purge") continue;
    if (next == null) next = { ...serverState };
    for (const id of action.ids) next[id] = applyOp(next[id] ?? {}, action.op, action.at, action.until);
  }
  return next ?? serverState;
}

/** Workspace ids hidden while their archive request is in flight. */
export function pendingPurgeIds(pending: readonly PendingAction[]): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const action of pending) {
    if (action.op !== "purge") continue;
    for (const id of action.ids) ids.add(id);
  }
  return ids;
}

export function actionErrorMessage(op: InboxOp): string {
  switch (op) {
    case "purge":
      return "Archive failed";
    case "pin":
      return "Pin failed";
    case "unpin":
      return "Unpin failed";
    default:
      return "Action failed";
  }
}
