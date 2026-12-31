// Paseo 0.23+ lets plugins clear a workspace's unread attention (what its own "Mark as read" does); older hosts have no handle method.
interface AttentionWorkspace {
  readonly id: string;
  readonly clearAttention?: () => Promise<void>;
}

export interface AttentionPaseo {
  readonly workspaces: {
    readonly ref: (id: string) => AttentionWorkspace;
  };
}

/** Clears Paseo's unread attention for each workspace whose host supports it. Returns false if any call fails. */
export async function clearWorkspaceAttention(paseo: AttentionPaseo, workspaceIds: readonly string[]) {
  let ok = true;
  for (const id of workspaceIds) {
    const handle = paseo.workspaces.ref(id);
    if (!handle.clearAttention) continue;
    try {
      await handle.clearAttention();
    } catch (err) {
      ok = false;
      console.error("[paseo-inbox-panel] clear attention failed", id, err);
    }
  }
  return ok;
}
