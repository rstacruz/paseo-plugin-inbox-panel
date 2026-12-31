# Inbox Panel for Paseo

A [Paseo](https://paseo.sh) plugin that turns the sidebar into an email-style inbox for agents.

- Agents that need you stay in the inbox; settle them when you are done.
- Snooze, pin, or archive the rest.
- See a short recap of each finished turn.

See [OVERVIEW.md](OVERVIEW.md) for full behavior.

![Inbox Panel sidebar demo](demo/inbox-panel-demo.png)

## Install

From the [Paseo plugins registry](https://paseo.sh/plugins):

```bash
paseo plugin add rstacruz/inbox-panel
```

Or install directly from Git:

```bash
paseo plugin add git:rstacruz/paseo-plugin-inbox-panel
```

Then pick **Inbox Panel** under Settings → Sidebar view. Requires Paseo 0.16.2+. No build step: the plugin uses only libraries Paseo provides. Snooze presets are saved on this device and edited under Settings → Plugins → Inbox Panel.

## Highlights

### Agents sorted like email

Agents that need you stay at the top; finished, failed, and approval-waiting agents land in the inbox. Seeded avatars sit beside each row; turn them off in the options menu.

![Inbox, Pinned, Running, Snoozed and Settled sections](assets/screenshot-overview.png)

### Updates stay with the row

Each finished turn carries a one-line summary under its title, in **Show message** or **Show recap** mode. AI recaps run only in **Show recap**; **Show message** (the default) uses the clipped last message, and Minimal keeps the compact row.

![Update recap and next steps under each row](assets/screenshot-updates.png)

### Snooze it, wake to it later

Defer a row with configurable presets (defaults: 1 hour, 3 hours, tomorrow 9:00, next Monday 9:00) or a custom interval. Each preset is a relative number of minutes, or a day and time; up to eight per device. Edit them under **Settings → Plugins → Inbox Panel**, or from the Command Center with **Inbox Panel: Snooze presets**. Snoozed rows show their wake time and return to the inbox or Pinned.

![Snooze presets under a row](assets/screenshot-snooze.png)

### Finished? Settle it

Settling moves an agent to the Settled drawer without touching the workspace. It returns to the inbox when it runs again or needs you; the drawer can archive everything at once.

![Settled drawer with archive-all button](assets/screenshot-settled.png)

### Every host, one inbox

When multiple hosts are configured, the top-bar dropdown filters the list by host or shows them all. Status stays in sync across connected clients.

![Host dropdown in the top bar](assets/screenshot-hosts.png)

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
