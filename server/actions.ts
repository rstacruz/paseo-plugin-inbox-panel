// Server-side side effects for inbox actions: Paseo workspace pinning and archiving.
export interface PinWorkspaceApi {
  ref(id: string): {
    setPinned(pinned: boolean): Promise<unknown>;
  };
}

export interface ArchiveWorkspaceApi {
  archive(id: string): Promise<{ archivedAt?: string | null; error?: string | null } | void>;
}

export interface ActionResult {
  ok: boolean;
  /** Ids whose Paseo side effect succeeded and whose inbox state may change. */
  ids: string[];
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Sync Paseo's pinned flag; an id is included in ids only when setPinned succeeded. */
export async function syncPinned(
  api: PinWorkspaceApi,
  ids: readonly string[],
  pinned: boolean,
  onError: (id: string, error: string) => void = () => {},
): Promise<ActionResult> {
  let ok = true;
  const synced: string[] = [];
  for (const id of ids) {
    try {
      await api.ref(id).setPinned(pinned);
      synced.push(id);
    } catch (error) {
      ok = false;
      onError(id, describeError(error));
    }
  }
  return { ok, ids: synced };
}

/** Archive workspaces in Paseo; a rejected call or response error marks the batch failed. */
export async function archiveWorkspaces(
  api: ArchiveWorkspaceApi,
  ids: readonly string[],
  onError: (id: string, error: string) => void = () => {},
): Promise<ActionResult> {
  let ok = true;
  const archived: string[] = [];
  for (const id of ids) {
    try {
      const result = await api.archive(id);
      if (result && (result.error != null || result.archivedAt == null)) {
        ok = false;
        onError(id, result.error ?? "archive did not complete");
        continue;
      }
      archived.push(id);
    } catch (error) {
      ok = false;
      onError(id, describeError(error));
    }
  }
  return { ok, ids: archived };
}
