# Inbox Panel — Overview

A [Paseo](https://paseo.sh) plugin that turns the sidebar into an email-style inbox for agents.

- Agents that need you stay in the inbox; settle them when you are done.
- Snooze, pin, or archive the rest.
- See a short recap of each finished turn.

![Inbox Panel sidebar demo](demo/inbox-panel-demo.png)

## Highlights

### Agents sorted like email

- Agents that need you stay at the top.
- Finished, failed, and approval-waiting agents land in the inbox.
- Optional avatars sit beside each row.

![Inbox, Pinned, Running, Snoozed and Settled sections](assets/screenshot-overview.png)

### Updates stay with the row

- Each finished turn carries a one-line recap under its title.
- Use **Show message** or **Show recap**; **Minimal** hides it.

![Update recap and next steps under each row](assets/screenshot-updates.png)

### Snooze it, wake to it later

- Defer a row with configurable presets (defaults: 1 hour, 3 hours, tomorrow 9:00, next Monday 9:00) or a custom interval.
- Presets are rules: a relative number of minutes, or a day (today, tomorrow, or a weekday) and time. Up to eight, sorted earliest first and deduplicated by minute; a **Today** time already passed is hidden for the day.
- Change presets under **Settings → Plugins → Inbox Panel**, or open them from the Command Center with **Inbox Panel: Snooze presets**. Presets are saved per device.
- Snoozed rows show their wake time and return to the inbox or Pinned.

![Snooze presets under a row](assets/screenshot-snooze.png)

### Finished? Settle it

- Settling moves an agent to Settled without touching its workspace.
- It returns to the inbox when it runs again or needs you.
- Archive everything from the Settled drawer at once.

![Settled drawer with archive-all button](assets/screenshot-settled.png)

### Every host, one inbox

- When you use multiple hosts, the top-bar dropdown filters by host or shows them all.
- Status stays in sync across connected clients.

![Host dropdown in the top bar](assets/screenshot-hosts.png)

## Sections

- **Pinned**: always on top; never auto-settled. Snoozing returns it to Pinned when the snooze ends.
- **Inbox**: finished, failed, or approval-waiting agents, newest first.
- **Running**: working agents not waiting on you. A short delay keeps rows from jumping between turns.
- **Snoozed**: wake back to Inbox as unread, or to Pinned. Failures and approval requests wake them early; finishing does not.
- **Settled**: settled agents, plus read agents idle for 7 days. Returns to Inbox when the agent runs again or needs you.

Pinned and Inbox have no heading and do not collapse. Running, Snoozed and Settled are drawers at the bottom; Running starts open, the other two start closed.

## Finished vs settled

![Finished rows and the Settled drawer](assets/screenshot-settled.png)

- There is no "mark as read". Settling moves an agent to Settled and leaves its workspace in Paseo.
- A finished agent you have not handled yet shows a green dot and how long ago it finished.
- Opening an agent does not settle it. Keep an unread agent open for 5 seconds (window visible) to mark it read: the dot clears and the row dims, but it stays in Inbox until settled. Right-click → Mark as unread undoes it.
- Settling a running agent waits for the turn to end. A failure or approval cancels that; **Cancel settle** undoes it.
- **Archive workspace** is the only action that archives the workspace in Paseo itself.

## Avatars

![Avatars beside row titles](assets/screenshot-overview.png)

- Optional avatar beside each row title.
- The same workspace keeps the same avatar across reloads and hosts.
- Turn on **Show avatars** in the options menu; off by default.

## Display modes and options

- **Host dropdown**: appears with multiple hosts; filter to one host or show **All hosts**.
- **Update details**: choose **Minimal**, **Show message** (default), or **Show recap**.
- **Show avatars**: below a divider, off by default.
- Your host, avatar, and snooze preset choices are saved on this device; the display mode is saved on the host.

## Update summaries

Finished and failed turns keep a short summary on Inbox, Pinned, Snoozed and Settled rows. Minimal hides it.

- **Recap**: a one-line summary of the turn, or the error for failed turns. While it loads, the clipped message stays visible beside a spinner. Running rows show the last prompt instead.
- **Message**: the first paragraph of the last assistant message, clipped to about 100 characters. Headings, tables, code, markdown and emojis are skipped. Kept so **Show message** still works after the recap arrives.
- **Next steps**: up to two steps on one line, plus a count of any extra steps. Hidden in **Show message**, pending and error states.
- **Modes**: **Minimal** hides the summary; **Show message** shows the clipped message; **Show recap** shows the recap when available (else the clipped message) plus next steps.
- **AI recap**: runs only in **Show recap** mode (default is **Show message**). Uses a small model when one is available; otherwise it keeps the clipped message. Recaps run in the background, are cached by turn, and ignore stale results. Only the last assistant message (clipped to about 6,000 characters) is sent.

## Actions

- **Row menu**: open with the three-dot button or right-click (web and desktop). Groups:
  - Triage: Snooze / Snooze further / Wake now; Settle, Move to inbox, or Cancel settle; Archive workspace.
  - Organisation: Rename, Mark as read/unread, Pin/Unpin.
  - Links and copies: Open pull request, Copy path, Copy branch name.
- **Rename**: inline field prefilled with the current title. Enter or ✓ saves, X cancels, empty restores Paseo's default name. Changes the workspace title in Paseo.
- **Snooze**: your configured presets (defaults: 1 hour, 3 hours, tomorrow 9:00 and next Monday 9:00), each with its wake time, plus a custom number of hours or days. Edit them under **Settings → Plugins → Inbox Panel** or Command Center **Inbox Panel: Snooze presets**.
- **Settled drawer**: shows 10 rows at first; the bottom arrow loads 25 more. The bin archives everything in the drawer in Paseo (two clicks to confirm).
- **Commands**: ⌘K has "Inbox Panel: …" commands for the current agent (Settle, pin, unpin), plus **Inbox Panel: Snooze presets** to open the preset editor.
- **Slash commands**: `/snooze 30m|1h|3h|tomorrow|monday|5h|2d` and `/settle`.

## Notes and limits

- Enable under Settings → Sidebar view → Inbox Panel. Edit snooze presets under Settings → Plugins → Inbox Panel.
- Covers top-level agents only; subagents and background helpers are excluded.
- Events are recorded while no client is open, and state syncs across connected clients.
- Paseo does not distinguish a question from an approval request, so both wake a snoozed agent early.
