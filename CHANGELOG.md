# Changelog

## 0.4.2 — 2027-01-03

### Fixed

- Rows for workspaces with no project folder no longer show a lone folder icon.
- **Archive workspace** no longer flashes back before disappearing: rows hide immediately until archiving finishes, and workspaces Paseo is already archiving are excluded.
- Settle, pin, and snooze actions no longer collapse and snap back when a row stays in its section, and optimistic changes are no longer overwritten by incoming updates; failures roll back with an error toast.
- Pin and unpin failures no longer leave inbox and Paseo pin states out of sync.
- Late events for archived workspaces no longer recreate inbox state, and saved entries for missing workspaces are pruned.

## 0.4.1 — 2026-12-31

### Fixed

- A failed workspace no longer stays **Failed** while a new turn is already running: marking a row read or starting a turn clears Paseo's stale error attention.

## 0.4.0 — 2026-12-31

### Added

- **Configurable snooze presets**: edit and drag to reorder up to eight After or At rules (including **In 2 days** and **In 3 days**) in Settings → Plugins → Inbox Panel, or from the Command Center.
- **Snooze further**: snoozed rows can push their wake time out from the row menu.

### Changed

- **Show avatars**: on by default; turn off **Show avatars** in the options menu.
- Snoozed rows that are unread now show a green clock badge instead of grey.

### Fixed

- Custom snooze and rename inputs no longer clip vertically on Android.
- The snooze preset editor fits compact mobile widths without clipping or wrapping, uses pill controls, and keeps preset order.

## 0.3.1 — 2026-12-30

### Changed

- README: install from the Paseo plugins registry (`rstacruz/inbox-panel`), or directly from Git.
- Tests migrated to Vitest with fast-check property coverage.

### Added

- GitHub Actions CI and tag-driven release workflow using npm trusted publishing.

## 0.3.0 — 2026-12-30

First npm release as `@rstacruz/paseo-inbox-panel`, built on the 0.2.0
public registry snapshot.

### Added

- **Avatars**: optional Mesh Foundry avatars with seeded Lucide icons, plus status badges for
  running, snoozed, settled and pinned rows; dimmed when running, snoozed or settled.
- **Update summaries**: per-turn recaps with **Minimal**, **Show message** and **Show recap**
  modes; next-step lines; cached AI recaps using a small model when available.
- **Multi-host inbox**: filter by host or show **All hosts**, with host and project icons on rows.
- **Snooze**: wake time shown directly (Today / Tomorrow / weekday HH:MM), earliest first;
  presets and custom durations; wakes early on failure or approval.
- **Settle and archive**: rename archived/done to **Settled**; settle waits for a running turn;
  archive running agents when the turn ends; archive everything from the Settled drawer.
- **Row menu**: grouped triage, organisation and copy actions; rename inline; right-click support.
- **Commands**: ⌘K commands and `/snooze` and `/settle` slash commands.
- **Read tracking**: open agent marks read after 5 seconds; mark as unread from the menu.
- **Docs and assets**: icon, screenshots, demo renderer and expanded OVERVIEW.

### Changed

- Compact two-line rows showing title/status above project and PR.
- Pinned and Inbox lists no longer have headings or collapse controls; Running starts open,
  Snoozed and Settled start closed.
- Update display mode is now host-scoped; AI recaps only run in **Show recap** mode, with the
  clipped message kept as fallback.
- Refined spacing, touch targets, row spacing and text colours.
- MIT licence added.

### Fixed

- Pinning and unpinning Paseo-pinned workspaces.
- PR lookups on offline hosts.
- Floating row menu positioning and inline menu alignment.
