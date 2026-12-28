# Inbox Panel for Paseo

A [Paseo](https://paseo.sh) plugin that replaces the sidebar with an email-style inbox of agents: what needs you stays in the inbox, settle it when you are finished, snooze or pin the rest, and see a short update recap for finished turns. See [OVERVIEW.md](OVERVIEW.md) for how it behaves.

![Inbox Panel sidebar demo](demo/inbox-panel-demo.png)

## Install

```bash
paseo plugin add git:rstacruz/paseo-plugin-inbox-panel
```

Then pick **Inbox Panel** under Settings → Sidebar view.

Requires Paseo 0.16.2 or later. The plugin uses only libraries Paseo provides, so there is no build step.

## Avatars

Each row shows a 32 px circular Mesh Foundry avatar to the left of the title, aligned with the title text. The avatar is seeded from the workspace id, so it stays the same across reloads and hosts; its field (Drift or Facet), one of 20 four-stop duotone palettes, the flow and one of a hand-picked pool of Lucide icons (arbitrary shapes and every chess piece) follow Mesh Foundry. The icon is drawn in the palette's darkest stop, a dark colour in a compatible hue. Title, recap and meta stay in the column to its right, and rows use the full width again when avatars are off.

Avatars are drawn locally as inline SVGs (no images or network). Use **Show avatars** in the top-bar options menu to turn them on or off; off by default.

## Update summaries

Inbox, Pinned, Snoozed and Settled rows can show a short update subtitle for the last finished turn:

- **Display modes** (top-bar options button, three-way, default **Show message**): Minimal, Show message, Show recap. In non-Minimal modes, rows with an update or running prompt show a compact unboxed subtitle under the title: recap/prompt, an inline next-steps line joined with `·`, then a muted footer with the PR chip to the left of the project/host line. The three-dot menu sits at the right end of the title line and extra vertical spacing separates rows, while the whole subtitle opens the workspace. Minimal mode hides subtitles and extra spacing, keeps the meta line below the title, and keeps the menu at the bottom right. The host dropdown sits on the left of the same top bar when multiple hosts are configured. A divider below the hint adds a **Show avatars** checkbox, unchecked by default. Host, update mode and Show avatars are saved per device and survive plugin reloads and app restarts; legacy recap-next selections map to Show recap.
- **Fallback**: the first prose paragraph of the last assistant message, clipped to at most 100 characters at a word boundary with an ellipsis, skipping headings, tables, fenced code, markdown markup and emojis. It stays stored after the AI result arrives.
- **Recap and next steps**: a recap line with a `MessageSquare` icon for AI recaps and `MessageCircleMore` for fallback text (accent `LoaderCircle` spinner while pending), plus up to two next steps on one row with an accent `CornerDownRight` icon, joined with a muted ` · ` separator and a muted ` +N more` when collapsed. Pending rows show the spinner beside the clipped fallback; failed turns show the error text. Next steps are hidden in Show message, pending and error states. Running rows use the same inline subtitle for the last user prompt (with a `User` icon), clipped like a fallback.
- **Small model**: Paseo's `metadataGeneration.providers` are tried in order when set; otherwise the plugin matches `haiku`, `gpt-5.4-mini` (thinking low), `minimax-m3` and `nemotron-3-super` against enabled, ready providers with models. No model means message-only and no helper agent. Prompts cap the recap at 100 characters and each next step at 6 words (0-3 steps); emojis are stripped from model recaps and next steps; only the last assistant message is sent, capped around 6,000 characters keeping the tail.
- **Styling**: the borderless `SlidersHorizontal` options icon colors to accent when a non-Minimal mode is active; subtitles are unboxed with muted project/host/PR metadata and consistent foreground text for titles, recaps and prompts across read and unread rows.

## Development

```bash
npm install
npm run typecheck
npm test
```

Regenerate the demo pages with `npm run demo`. Avatar seed math and palettes live in `shared/mesh-foundry.ts`, shared by `client/mesh-avatar.ts` and the Mesh Foundry lab (`mesh-foundry/index.html`). After editing the core, run `npm run lab:sync` to regenerate `mesh-foundry/core.js`; `npm test` checks it is in sync. Install a local checkout with `paseo plugin install <path>` and reload after edits with `paseo plugin reload paseo-inbox-panel`.

## Credits

Forked from [githubbzxs/paseo-plugin-inbox](https://github.com/githubbzxs/paseo-plugin-inbox), originally by [0xbpsyche](https://github.com/0xbpsyche). The inbox mode is modeled on t3code's inbox. Mesh Foundry icons come from [Lucide](https://lucide.dev) (ISC).
