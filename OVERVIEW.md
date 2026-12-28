# Inbox Panel — Overview

A [Paseo](https://paseo.sh) plugin that turns the sidebar into an email-style inbox for agents, modeled on t3code's inbox mode.

- Agents that need you stay in the inbox; settle them when you are done.
- Snooze, pin, or archive the rest.
- See a short recap of each finished turn.

![Inbox Panel sidebar demo](demo/inbox-panel-demo.png)

## Install

```bash
paseo plugin add git:rstacruz/paseo-plugin-inbox-panel
```

Then pick **Inbox Panel** under Settings → Sidebar view. Requires Paseo 0.16.2+. No build step: the plugin uses only libraries Paseo provides.

## Highlights

### Agents sorted like email

Agents that need you stay at the top; finished, failed, and approval-waiting agents land in the inbox. Optional seeded Mesh Foundry avatars sit beside each row.

![Inbox, Pinned, Running, Snoozed and Settled sections](assets/screenshot-overview.png)

### Updates stay with the row

Each finished turn carries a one-line recap under its title, in **Show message** or **Show recap** mode. Minimal mode keeps the compact row.

![Update recap and next steps under each row](assets/screenshot-updates.png)

### Snooze it, wake to it later

Defer a row by an hour, three hours, tomorrow morning, next Monday, or a custom interval. Snoozed rows show their wake time and return to the inbox or Pinned.

![Snooze presets under a row](assets/screenshot-snooze.png)

### Finished? Settle it

Settling moves an agent to the Settled drawer without touching the workspace. It returns to the inbox when it runs again or needs you; the drawer can archive everything at once.

![Settled drawer with archive-all button](assets/screenshot-settled.png)

### Every host, one inbox

When multiple hosts are configured, the top-bar dropdown filters the list by host or shows them all. Status stays in sync across connected clients.

![Host dropdown in the top bar](assets/screenshot-hosts.png)

## Sections

- **Pinned**: pinned agents. Always on top, never auto-settled (explicit settle still moves them to Settled). A snoozed pinned agent returns to Pinned when the snooze ends.
- **Inbox**: finished, failed, or approval-waiting agents, newest first.
- **Running**: working agents not waiting on you. A 2-second grace period stops rows from jumping between turns.
- **Snoozed**: snoozed agents; wake back to Inbox (unread) or Pinned. Failure or approval wakes them early; simply finishing does not.
- **Settled**: settled agents, plus read agents idle for 7 days. Returns to Inbox when the agent runs again or needs attention.

Pinned and Inbox have no heading and do not collapse. Running, Snoozed and Settled are drawers at the bottom; Running starts expanded, the other two collapsed.

## Finished vs settled

- There is no "mark as read". Settling moves the agent to Settled and leaves the workspace in Paseo.
- A finished-but-unhandled agent shows a green dot with how long ago it finished.
- Opening an agent does not settle it. An unread agent kept open for 5 seconds (window visible) is marked read: the green dot clears and the row dims, but it stays in Inbox until settled. Right-click → Mark as unread undoes this.
- Settling a running agent queues the settle: it keeps its spinner (with a settle icon) until the turn ends. A failure or approval cancels the queue and returns it to Inbox. Cancel settle undoes it while the turn runs.
- **Archive workspace** in the row menu is the only action that archives the workspace in Paseo itself.

## Rows

- **Title line**: title on the left; on the right, pin icon (click to unpin) and a status — Needs you (amber), running elapsed time with spinner (blue), Failed (red), Woke, or the green unread dot. Without a status, shows how long ago. Snoozed rows show only their wake time (`Today 21:30`, `Tomorrow 09:00`, `Mon 09:00`), earliest first.
- **Menu button**: at the right end of the title line in non-Minimal modes; bottom right in Minimal mode, always visible including mobile.
- **Meta line**: project (folder icon) and, in All hosts mode, host name. A pull request shows its state icon, number and (when failing) a red check icon; click to open. The rest of the row opens the workspace.
- **Update subtitle**: in non-Minimal modes, rows with an update summary or running prompt show a compact unboxed subtitle under the title. Minimal mode hides it and keeps the row compact.

## Avatars

Optional 32 px circular Mesh Foundry avatar left of the title, seeded from the workspace id so it is stable across reloads and hosts. The seed picks a field (Drift or Facet), one of 20 duotone palettes, the flow, and a Lucide icon; drawn locally as inline SVG. Toggle **Show avatars** in the options menu (off by default).

## Top bar and options

- **Host dropdown** (only when multiple hosts are configured): "All hosts" or a specific host, with an online dot for a specific host. Selection filters the list and persists on this device.
- **Options button** (`SlidersHorizontal`, borderless): opens an **Update details** popover with three modes — **Minimal**, **Show message** (default), **Show recap**. The selected row has a check mark; the popover stays open while switching and closes on outside click or Escape.
- **Show avatars** checkbox sits below a divider, unchecked by default.
- Host, display mode and avatar preference are saved per device and survive reloads and app restarts. Legacy `recap-next` selections map to Show recap.

## Update summaries

Finished and failed top-level turns keep a short update summary on Inbox, Pinned, Snoozed and Settled rows. Minimal hides it.

- **Recap line**: `MessageSquare` icon for AI recaps/errors, `MessageCircleMore` for fallback text. While the small model works, the icon becomes a spinning `LoaderCircle` alongside the fallback. Failed turns show the error text.
- **Fallback**: first prose paragraph of the last assistant message, clipped to 100 characters at a word boundary with an ellipsis. Headings, tables, fenced code, markup, inline markdown and emojis are skipped/stripped. Kept after the AI recap arrives so Show message can render it.
- **Next steps**: up to two steps on one row with an accent `CornerDownRight` icon, joined with ` · ` and a ` +N more` when collapsed. Hidden in Show message, pending and error states.
- **Modes**: Minimal hides the subtitle; Show message shows the clipped fallback; Show recap shows the AI recap when available (else the fallback) plus up to two next steps.
- **Small model**: reads `metadataGeneration.providers`. A non-empty list is tried in order; an empty list falls back to Paseo's default matches (`haiku`, `gpt-5.4-mini` thinking low, `minimax-m3`, `nemotron-3-super`) against enabled, ready providers. No model means fallback only and no helper agent. Each candidate runs in a hidden background helper with a 25-second deadline; the helper is archived and late results for an older turn are discarded.
- **Prompt limits**: recap is one plain-text sentence, at most 100 characters; next steps are 0–3 imperative items of at most 6 words each. Emojis are stripped. Only the last assistant message is sent, capped near 6,000 characters keeping the tail, wrapped as data in `<assistant_message>` tags. Assistant text is never logged.

## Actions

- **Row menu**: three-dot button or right-click (web and desktop). Groups: triage (Snooze / Wake now; Settle, Move to inbox, or Cancel settle; Archive workspace), organisation (Rename, Mark as read/unread, Pin/Unpin), links and copies (Open pull request, Copy path, Copy branch name). Closes on outside click or Escape.
- **Rename**: inline field prefilled with the current title. Enter or ✓ saves, X cancels, empty restores Paseo's default name. Changes the workspace title in Paseo.
- **Snooze**: presets (1 hour, 3 hours, tomorrow 9:00, next Monday 9:00, each with wake time) plus a custom number of hours or days.
- **Settled drawer**: shows 10 rows at first; the bottom arrow loads 25 more each time. The bin next to the heading archives everything in the drawer in Paseo (two-click confirm).
- **Commands**: ⌘K has "Inbox Panel: …" commands for the current agent (Settle, pin/unpin); slash commands include `/snooze 1h|3h|tomorrow|monday|5h|2d` and `/settle`.

## Setup and limits

- Enable under Settings → Sidebar view → Inbox Panel. Applies per workspace to top-level agents only; subagents and background helpers are excluded.
- State lives on the daemon at `~/.paseo/plugin-data/paseo-inbox-panel/state.json`, including cached updates keyed by turn.
- Apart from Settled's archive-all, Rename and Archive workspace, it never writes Paseo workspace data. Events are recorded while no client is open, and state syncs across all connected clients.
- When a small model is available, finished turns send the last assistant message (clipped near 6,000 characters) to it through a hidden background helper; with no model, nothing is sent and the clipped fallback is used.
- Paseo does not distinguish a question from an approval request, so both wake a snoozed agent early.

## Development

```bash
npm install
npm run typecheck
npm test
```

- `npm run demo` regenerates the demo pages.
- Avatar math and palettes live in `shared/mesh-foundry.ts`. After editing, run `npm run lab:sync` to update `mesh-foundry/core.js`; `npm test` checks it is in sync.
- Local install: `paseo plugin install <path>`; reload after edits with `paseo plugin reload paseo-inbox-panel`.

## Credits

Forked from [githubbzxs/paseo-plugin-inbox](https://github.com/githubbzxs/paseo-plugin-inbox), originally by [0xbpsyche](https://github.com/0xbpsyche). Inbox mode is modeled on t3code's inbox. Mesh Foundry icons come from [Lucide](https://lucide.dev) (ISC).
