# Inbox Panel — Overview

A [Paseo](https://paseo.sh) plugin that turns the sidebar into an email-style inbox for agents.

- Agents that need you stay in the inbox; settle them when you are done.
- Snooze, pin, or archive the rest.
- See a short recap of each finished turn.

![Inbox Panel sidebar demo](demo/inbox-panel-demo.png)

## Highlights

### Agents sorted like email

Agents that need you stay at the top; finished, failed, and approval-waiting agents land in the inbox. Optional avatars sit beside each row.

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

- **Pinned**: pinned agents. Always on top and never auto-settled; settling one still moves it to Settled. A snoozed pinned agent returns to Pinned when the snooze ends.
- **Inbox**: finished, failed, or approval-waiting agents, newest first.
- **Running**: agents working and not waiting on you. A short grace period keeps rows from jumping between turns.
- **Snoozed**: snoozed agents; they wake back to Inbox as unread, or to Pinned. A failure or approval request wakes them early; simply finishing does not.
- **Settled**: settled agents, plus read agents idle for 7 days. An agent returns to Inbox when it runs again or needs attention.

Pinned and Inbox have no heading and do not collapse. Running, Snoozed and Settled are drawers at the bottom; Running starts expanded, the other two start collapsed.

## Finished vs settled

- There is no "mark as read". Settling moves an agent to Settled and leaves its workspace in Paseo.
- A finished agent you have not handled yet shows a green dot with how long ago it finished.
- Opening an agent does not settle it. Keep an unread agent open for 5 seconds with the window visible to mark it read: the green dot clears and the row dims, but it stays in Inbox until you settle it. Right-click → Mark as unread undoes that.
- Settling a running agent queues the settle: it keeps running with a settle mark until the turn ends. A failure or approval request cancels the queue; Cancel settle undoes it.
- **Archive workspace** in the row menu is the only action that archives the workspace in Paseo itself.

## Rows

- **Title line**: the title, a pin icon when pinned (click to unpin), and a status — Needs you, running elapsed time, Failed, Woke, or a green dot for an unread finished agent. Without a status it shows how long ago; snoozed rows show their wake time, earliest first.
- **Meta line**: project and, in All hosts mode, the host. A pull request shows its state, number, and failing checks; click it to open. The rest of the row opens the workspace.
- **Menu**: on the title line, or at the bottom right in Minimal mode, always visible including on mobile.
- **Update subtitle**: in non-Minimal modes, rows with a recap or running prompt show it under the title. Minimal mode hides it and keeps the compact row.

## Avatars

Each row can show an optional 32 px round Mesh Foundry avatar to the left of the title. It is seeded from the workspace, so it stays the same across reloads and hosts, and drawn locally as inline SVG. Toggle **Show avatars** in the options menu; off by default.

## Display modes and options

- **Host dropdown** (only with multiple hosts): filter to one host or show **All hosts**. The choice is saved per device.
- **Update details** options button: choose **Minimal**, **Show message** (default), or **Show recap**. The popover stays open while switching and closes on outside click or Escape.
- **Show avatars** sits below a divider, unchecked by default.
- Host, display mode and avatar preferences are saved per device and survive reloads and restarts. Older saved choices map to Show recap.

## Update summaries

Finished and failed turns keep a short summary on Inbox, Pinned, Snoozed and Settled rows. Minimal hides it.

- **Recap**: a one-line recap of the turn, or for failed turns the error. While the recap is being generated, the clipped message stays visible beside a spinner. Running rows show the last user prompt instead.
- **Message fallback**: the first prose paragraph of the last assistant message, clipped to about 100 characters. Headings, tables, code blocks, markdown and emojis are skipped. It is kept after the recap arrives so **Show message** can still use it.
- **Next steps**: up to two steps on one line, with a count of any extra steps. Hidden in **Show message**, pending and error states.
- **Modes**: **Minimal** hides the subtitle; **Show message** shows the clipped message; **Show recap** shows the AI recap when available (else the clipped message) plus next steps.
- **Small model**: recaps use the small model configured in Paseo, or a fast built-in match when none is configured. If no model is available, the row keeps the clipped message and no helper agent runs. Recaps run in the background with a 25-second cap, are cached by turn so restarts reuse them, and ignore stale results. Only the last assistant message (clipped to about 6,000 characters) is sent.

## Actions

- **Row menu**: open with the three-dot button or right-click (web and desktop). Actions are grouped into triage (Snooze / Wake now; Settle, Move to inbox, or Cancel settle; Archive workspace), organisation (Rename, Mark as read/unread, Pin/Unpin), and links and copies (Open pull request, Copy path, Copy branch name). Closes on outside click or Escape.
- **Rename**: inline field prefilled with the current title. Enter or ✓ saves, X cancels, empty restores Paseo's default name. Changes the workspace title in Paseo.
- **Snooze**: presets for 1 hour, 3 hours, tomorrow 9:00 and next Monday 9:00, each with its wake time, plus a custom number of hours or days.
- **Settled drawer**: shows 10 rows at first; the bottom arrow loads 25 more. The bin next to the heading archives everything in the drawer in Paseo (two clicks to confirm).
- **Commands**: ⌘K has "Inbox Panel: …" commands for the current agent (Settle, pin, unpin); slash commands include `/snooze 1h|3h|tomorrow|monday|5h|2d` and `/settle`.

## Notes and limits

- Enable under Settings → Sidebar view → Inbox Panel. Applies per workspace to top-level agents only; subagents and background helpers are excluded.
- Events are recorded while no client is open, and state syncs across all connected clients.
- Paseo does not distinguish a question from an approval request, so both wake a snoozed agent early.
