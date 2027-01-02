import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, it } from "vitest";
import { CONFIGURED_SNOOZE_PRESETS, fixture, NOW, orderedSections, renderCataloguePage, renderDemoPage, renderPanel } from "../demo/render";
import { applyOp } from "../shared/inbox";

describe("demo renderer", () => {
  let sidebar = "";
  let shared = "";
  let renderer = "";
  let demo = "";
  let catalogue = "";
  let settledCount = 0;

  beforeAll(async () => {
    const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
    [sidebar, shared, renderer] = await Promise.all([
      readFile(path.join(root, "client/sidebar.tsx"), "utf8"),
      readFile(path.join(root, "shared/inbox.ts"), "utf8"),
      readFile(path.join(root, "demo/render.ts"), "utf8"),
    ]);
    demo = renderDemoPage();
    catalogue = renderCataloguePage();
    settledCount = orderedSections(fixture).settled.length;
  });

  it("renders labels declared in the sidebar, shared logic and renderer", () => {
    for (const label of ["Running", "Snoozed", "Settled"]) {
      assert.ok(sidebar.includes(label), `sidebar source is missing drawer label: ${label}`);
      assert.ok(demo.includes(label), `demo page is missing drawer label: ${label}`);
    }
    assert.ok(!demo.includes('section-title">Pinned'), "Pinned has no section heading");
    assert.ok(!demo.includes('section-title">Inbox'), "Inbox has no section heading");
    for (const label of ["Needs you", "Failed", "Woke"]) {
      assert.ok(shared.includes(label), `shared inbox logic is missing status label: ${label}`);
      assert.ok(demo.includes(label), `demo page is missing status label: ${label}`);
    }
    for (const label of ["Show more (", "Inbox zero", "Archive all "]) {
      assert.ok(renderer.includes(label), `renderer is missing label: ${label}`);
    }
    for (const label of [
      "MessageSquare",
      "MessageCircleMore",
      "User",
      "CornerDownRight",
      "LoaderCircle",
      "SlidersHorizontal",
      "Minimal",
      "Show message",
      "Show recap",
      "Show avatars",
      "Message shows the first paragraph; recap uses the small model and adds next steps when available.",
    ]) {
      assert.ok(sidebar.includes(label), `sidebar source is missing update label or icon: ${label}`);
    }
  });

  it("renders the showcase demo updates, prompts and layout CSS", () => {
    const demoMarkup = demo.replace(/<style>[\s\S]*?<\/style>/g, "");
    assert.ok(demoMarkup.includes('data-cue="unread"'), "finished unread rows show the dot on the avatar");
    assert.ok(demoMarkup.includes('data-cue="running"'), "running rows show the spinner on the avatar");
    assert.ok(!demoMarkup.includes('class="status-dot"'), "the row dot is not duplicated when avatars are on");
    assert.ok(demoMarkup.includes('<svg class="row-avatar-spin"'), "the avatar spinner is drawn");
    const settlingDemo = renderDemoPage(
      { ...fixture, state: { ...fixture.state, "postgres-17": applyOp({}, "settle", NOW) } },
      NOW,
    );
    assert.ok(settlingDemo.includes("status-ic tone-finished"), "queued settle shows the settle mark next to the running spinner");
    assert.ok(settlingDemo.includes("M20 6 9 17l-5-5"), "demo renderer is missing the settle icon");

    assert.ok(demo.includes("Inbox Panel"), "demo uses the Inbox Panel name");
    assert.ok(demo.includes("Add rate limiting to the upload endpoint"), "demo shows the active inbox row");
    assert.ok(demo.includes("42s"), "demo shows the running elapsed label");
    assert.ok(demo.includes("42"), "demo shows a pull request number");
    assert.ok(demo.includes("Added per-IP rate limiting and tests."), "demo shows an AI update recap");
    assert.ok(demo.includes("Open the pull request"), "demo shows next steps");
    assert.ok(demo.includes("+1 more"), "demo collapses extra next steps");
    assert.ok(demo.includes("Failed: missing migration file."), "demo shows an error update");
    assert.ok(demo.includes("Approval requested to migrate the orders table."), "demo shows a pending fallback");
    assert.ok(demo.includes("Update details"), "demo shows the display options button");
    assert.ok(demo.includes('<div class="update-inline">'), "updates render as unboxed inline blocks");
    assert.ok(!demo.includes("update-panel") && !renderer.includes("update-panel"), "update cards are gone");
    const inlineCss = renderer.match(/\.update-inline \{([^}]*)\}/)?.[1] ?? "";
    assert.ok(inlineCss.length > 0 && !/border|background|margin/.test(inlineCss), "update inline block has no card box");
    assert.ok(/\.update-body \{ padding: 2px 10px 0 10px; \}/.test(renderer), "subtitle body padding matches spec");
    assert.ok(/\.update-meta \{[^}]*padding: 6px 8px 0 10px;/.test(renderer), "subtitle footer padding matches spec");
    assert.ok(
      /class="update-meta"><span class="pr-chip[\s\S]*?<div class="row-meta">/.test(demo),
      "PR chip sits left of the project meta",
    );
    assert.ok(/\.update-ic \{[^}]*height: 17px;[^}]*width: 12px;/.test(renderer), "subtitle icons sit in the 17px by 12px column");
    assert.ok(/\.update-steps \{ margin-top: 3px; \}/.test(renderer), "next steps row has margin-top 3px");
    assert.ok(!demo.includes('class="update-step"'), "next steps render as one joined line, not separate rows");
    const plain = demo.replace(/<[^>]+>/g, "");
    assert.ok(
      plain.includes("Open the pull request · Review config defaults +1 more"),
      "next steps join with a muted separator and collapse extra steps",
    );
    const menuCss = renderer.match(/\.row-menu \{([^}]*)\}/)?.[1] ?? "";
    assert.ok(menuCss.includes("28px") && !menuCss.includes("position: absolute"), "row menu is inline in the title row");
    assert.ok(/\.row-menu\.absolute \{[^}]*position: absolute/.test(renderer), "minimal row menu stays absolute");
    assert.ok(/\.row-bottom \{[^}]*padding-right: 8px;/.test(renderer), "active meta line clears the inline menu");
    assert.ok(/\.row\.minimal \.row-top \{ padding-right: 6\.5px; \}/.test(renderer), "minimal title row keeps its inset");
    assert.ok(/\.row\.minimal \.row-bottom \{ padding-right: 31px; \}/.test(renderer), "minimal meta line keeps its menu inset");
    assert.ok(
      /\.row:not\(\.minimal\) \+ \.row \{ margin-top: 6px; \}/.test(renderer),
      "active rows gain vertical spacing instead of dividers",
    );
    const single = renderPanel(fixture, {
      updateMode: "recap",
      pinned: { shown: [], total: 0 },
      inbox: { shown: ["rate-limit"], total: 1 },
      working: { shown: [], total: 0 },
      snoozed: { collapsed: true },
      settled: { collapsed: true },
    });
    assert.ok(single.indexOf('class="row-menu"') < single.indexOf('class="update-inline"'), "row menu sits in the title line above the subtitle");
    assert.ok(!single.slice(single.indexOf('class="update-meta"')).includes("row-menu"), "subtitle footer has no row menu");
    assert.ok(demo.includes("M19 21v-2a4 4 0 0 0-4-4H9"), "running rows use the user icon for the prompt");
    assert.ok(demo.includes("Upgrade staging to Postgres 17"), "running rows show the last prompt text");
    assert.ok(
      /<div class="update-inline">[\s\S]*?Upgrade staging to Postgres 17[\s\S]*?<div class="update-meta">[\s\S]*?class="meta-line project"/.test(demo),
      "running rows use the inline subtitle with the shared footer",
    );
    assert.ok(!demo.includes("row-divider"), "rows have no horizontal rules");
  });

  it("renders default and configured snooze menu presets", () => {
    const localNoon = new Date(2026, 11, 23, 12, 0).getTime();
    const menuSpec = {
      updateMode: "none" as const,
      pinned: { shown: [], total: 0 },
      working: { shown: [], total: 0 },
      snoozed: { total: 0 },
      settled: { total: 0 },
      inbox: { shown: ["orders-migration"], total: 1, flags: { "orders-migration": { snoozeOpen: true } } },
    };
    const defaultMenu = renderPanel(fixture, menuSpec, localNoon);
    for (const label of ["In 1 hour", "In 3 hours", "Tomorrow", "Next Monday", "Custom"]) {
      assert.ok(defaultMenu.includes(`aria-label="Snooze: ${label}"`), `default menu includes ${label}`);
    }
    assert.ok(defaultMenu.includes('<span class="when">13:00</span>'), "default menu shows the wake time");
    const configuredMenu = renderPanel(fixture, { ...menuSpec, snoozePresets: CONFIGURED_SNOOZE_PRESETS }, localNoon);
    for (const label of ["In 30 minutes", "In 2 hours", "Tomorrow", "Next Monday", "Custom"]) {
      assert.ok(configuredMenu.includes(`aria-label="Snooze: ${label}"`), `configured menu includes ${label}`);
    }
    assert.ok(configuredMenu.includes('<span class="when">12:30</span>'), "configured menu shows the wake time");
    assert.ok(!configuredMenu.includes('aria-label="Snooze: In 1 hour"'), "configured menu replaces defaults");
    assert.ok(catalogue.includes('id="presets"'), "catalogue includes the configured presets frame");
    assert.ok(catalogue.includes('aria-label="Snooze: In 30 minutes"'), "catalogue renders configured preset labels");
  });

  it("hides the folder element when a workspace has no project folder", () => {
    const bare = {
      ...fixture,
      workspaces: fixture.workspaces.map((ws) =>
        ws.id === "orders-migration" || ws.id === "dark-mode" ? { ...ws, projectDisplayName: "" } : ws,
      ),
    };
    const minimal = renderPanel(bare, {
      updateMode: "none",
      pinned: { shown: [], total: 0 },
      inbox: { shown: ["orders-migration"], total: 1 },
      working: { shown: [], total: 0 },
      snoozed: { total: 0 },
      settled: { total: 0 },
    });
    assert.ok(minimal.includes("Approve migration"), "the minimal row still renders");
    assert.ok(!minimal.includes('class="row-meta"'), "no folder metadata is rendered");
    assert.ok(!minimal.includes('class="row-bottom'), "no empty metadata line is rendered");
    const running = renderPanel(bare, {
      updateMode: "recap",
      pinned: { shown: [], total: 0 },
      inbox: { shown: [], total: 0 },
      working: { shown: ["dark-mode"], total: 1 },
      snoozed: { total: 0 },
      settled: { total: 0 },
    });
    assert.ok(running.includes("Dark mode for the settings page"), "the running row still renders");
    assert.ok(!running.includes('class="row-meta"'), "no folder metadata is rendered on the running row");
    assert.ok(!running.includes('class="update-meta"'), "no empty footer is rendered on the running row");
  });

  it("renders panel modes, avatar cues and catalogue frames", () => {
    assert.ok(catalogue.includes("Inbox Panel"), "catalogue uses the Inbox Panel name");
    const minimal = renderPanel(fixture, { updateMode: "none", showAvatars: false });
    assert.ok(minimal.includes('class="status-dot"'), "the row dot returns when avatars are off");
    assert.ok(minimal.includes('class="status-ic spin"'), "the row spinner returns when avatars are off");
    assert.ok(!minimal.includes('class="update-inline"'), "minimal mode hides running subtitles");
    assert.ok(minimal.includes('class="row-menu absolute"'), "minimal keeps the menu at the bottom right");
    assert.ok(minimal.includes('class="row-bottom'), "minimal rows use the compact metadata line");
    const withAvatars = renderPanel(fixture, {
      updateMode: "none",
      showAvatars: true,
      settled: { collapsed: false },
    });
    assert.ok(withAvatars.includes('data-cue="settled"'), "settled rows mark the avatar");
    assert.ok(withAvatars.includes('class="row-avatar-check"'), "settled rows show the check badge");
    assert.ok(withAvatars.includes('class="row-avatar-pin"'), "pinned rows mark the avatar with a pin badge");
    assert.ok(!withAvatars.includes('class="row-avatar-pin-disc"'), "the pin badge uses the row surface, not a filled disc");
    assert.ok(!withAvatars.includes('class="status-ic spin"'), "the row spinner is not duplicated when avatars are on");
    const pinnedUnread = renderPanel(
      { ...fixture, state: { ...fixture.state, "release-checklist": applyOp(fixture.state["release-checklist"] ?? {}, "unread", NOW) } },
      { updateMode: "none", showAvatars: true },
    );
    assert.ok(
      pinnedUnread.includes('class="row-avatar-pin"') && pinnedUnread.includes('class="row-avatar-dot"'),
      "a pinned unread row carries both the pin badge and the unread dot",
    );
    const unreadSettled = renderPanel(
      { ...fixture, state: { ...fixture.state, "settled-release-notes": applyOp(fixture.state["settled-release-notes"] ?? {}, "unread", NOW) } },
      { updateMode: "none", showAvatars: true, settled: { collapsed: false } },
    );
    assert.ok(unreadSettled.includes('<span class="row-avatar" data-cue="unread"'), "a settled row marked unread shows the unread dot on its avatar");
    assert.ok(!unreadSettled.includes('class="status-dot"'), "the unread dot is not duplicated on a settled-unread row");
    const unreadSnoozed = renderPanel(
      { ...fixture, state: { ...fixture.state, "broken-links": applyOp(fixture.state["broken-links"] ?? {}, "unread", NOW) } },
      { updateMode: "none", showAvatars: true, snoozed: { collapsed: false } },
    );
    assert.ok(unreadSnoozed.includes('data-cue="snoozed-unread"'), "a snoozed row marked unread shows the green clock badge");
    assert.ok(unreadSnoozed.includes('class="row-avatar-check"'), "a snoozed unread row keeps the clock badge");
    assert.ok(
      renderer.includes('.row-avatar[data-cue="snoozed-unread"] .row-avatar-check { background: var(--green); }'),
      "the snoozed-unread clock badge uses the unread green",
    );
    const defaultPanel = renderPanel(fixture, { updateMode: "recap" });
    assert.ok(
      defaultPanel.includes('class="row-avatar"') && defaultPanel.includes('class="row-layout"'),
      "avatars are on by default",
    );
    assert.ok(demo.includes('class="row-avatar"'), "the showcase demo shows 32 px avatars");
    assert.ok(demo.includes('class="avatar-defs"'), "the page shares avatar symbols once");
    assert.ok(demo.includes('<use href="#avatar-rate-limit"/>'), "row avatars reference the workspace seed symbol");
    assert.ok(demo.indexOf('class="row-avatar"') < demo.indexOf('class="row-content"'), "the avatar sits left of the row content");
    assert.ok(catalogue.includes('id="updates"'), "catalogue includes the update summary frame");
    assert.ok(!demo.includes("rstacruz"), "demo fixture uses generic project names");
    assert.ok(catalogue.includes("Inbox zero"), "settled frame shows the empty inbox state");
    assert.ok(
      catalogue.includes(`Show more (${settledCount - 3} left)`),
      "settled frame collapses past the first three settled rows",
    );
    assert.ok(!demo.toLowerCase().includes("blood"), "demo fixture stays generic");
    assert.ok(!catalogue.toLowerCase().includes("blood"), "catalogue fixture stays generic");
  });
});
