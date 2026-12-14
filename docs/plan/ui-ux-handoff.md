# Dockable workspace UI handoff

## What is in place

The workspace is rendered in the app's existing content region by `WorkspaceHost` and `WorkspaceLayout`. A Code Session pane title bar carries compact Terminal, Changes, Browser, and Files buttons with an icon-only overflow for secondary views; there is no additional workspace toolbar. Starting a new session clears the focused pane binding before resetting the real composer, keeping that pane in place. `PANE_TYPES` supplies names and icons; `PANE_REGISTRY` maps each type to its renderer and actions. `Pane` is the shared flat pane frame, and `LayoutTree` draws the pane/split/tab tree.

The docking engine is app-owned code, with no docking package. `src/lib/workspace-state.ts` owns pane instances, pane references, the split/group tree, active pane, six-pane limit and validated versioned serialization. Layout geometry and pane references persist locally. Session history remains in the existing conversation repository; prompt drafts and pane-local sample input/content are not part of the layout serialization. Pane-local sample state is carried through the native pop-out/dock-back event but is not persisted between app runs.

The workspace supports split and tab docking, pane drag/drop, sidebar session drag/drop, a keyboard-accessible sidebar action to open/focus sessions beside the active pane, a compact Code Session title bar for Terminal, Changes, Browser, Files and overflow views, divider resizing by pointer and keyboard, focus, maximize/restore, close and persisted restore. Keyboard-only rearrangement of an already-open pane remains outstanding after removal of the global Move view control. The separate view-count/Layout/Move/Add toolbar has been removed after comparison with Claude Desktop. Chat and Code session panes mount the existing `PromptBlock` with isolated composer-side providers and the real conversation ID. Tool panes use local sample state with visible prototype labeling.

## Reference behavior

Anthropic's [Desktop documentation](https://code.claude.com/docs/en/desktop#arrange-your-workspace) describes pane headers, pane types, drag/rearrange, resizing, pop-out and dock-back. Its [parallel sessions documentation](https://code.claude.com/docs/en/desktop#work-in-parallel-with-sessions) describes opening a second session side-by-side with a modifier-click or context-menu action. The user-confirmed sidebar-drag workflow is recorded in `ui-ux-research.md`; it is implemented as a Tavi affordance and is not presented as an Anthropic-documented shortcut.

## Boundaries and remaining integrations

- Browser and Application Preview are contained local examples; neither navigates arbitrary URLs nor starts a local server.
- Terminal records sample input locally and never executes it.
- File Explorer, File Editor and File Preview use sample content; they do not browse, read or write the selected project.
- Diff Viewer, Logs, Tasks, Plan and Agent Activity show labeled examples; there is no Git diff, process logging, task runner, plan service or agent execution behind them.
- A native popped-out pane keeps its pane identity and local sample state and can dock back to its prior position or a selected target/edge. New windows stay hidden until the pane webview has registered its close/dock listener; creation waits for both the child readiness event and the main window's close hook, then reveals the window, and destroys/reports a window that never becomes ready. Pop-out requests are serialized per pane so repeated activation cannot treat an initializing hidden window as ready. Dock-back carries a request ID and state snapshot, and the pane window closes only after the main window acknowledges restoration. Desktop panes, tabs and sidebar sessions use CrabNebula `drag-as-window` with Tauri native drag-over positions for cross-window drop previews; accepted pane drops are acknowledged before the source window closes. The browser keeps HTML DnD. The implementation compiles; a native close request during a reply queues dock-back until the source webview reports idle. Command-driven Windows UI verification confirmed pop-out creation, the in-window Dock back action, and native close-request dock-back. That check found and fixed the main window's missing core:window:allow-show permission. The persistent plugin Channel callback was replaced with a Tauri native DragDrop listener and a Rust reader restricted to the plugin-prefixed temporary payload file, so child windows can remain drop targets without the teardown panic. Pointer-driven drag preview/drop and live stream synchronization are still unverified. Stale persisted pop-out markers are checked against actual native windows at startup.
- Each Tauri webview has its own in-memory conversation runtime. Pop-out is refused while the same session is replying in the main window. A throttled Tauri event snapshot mirrors live turns/status/tool activity to sibling webviews, with source filtering and per-source revision checks; docking back reloads the durable stored turns (including attachment content) into the main runtime. Command-driven native tests confirmed the window handoff path; live conversation streaming across WebViews remains unverified.
- The pane consistency pass has a width-aware shared header: the pane measures once and the launcher row draws what it is told, pop-out folds into the menu below 280px and its width returns to the launchers, and the four launchers give up buttons to the ⋮ one at a time. Chat/Code state controls wrap; Code activity has its own scroll region. Tauri event ordering and live synchronization have app-level revision/source handling; they still need native verification.
- Screenshot references are not checked into the repository, and this pass did not use mouse-driven visual QA. The automated checks cover source contracts and the workspace's state/interaction rules, not pixel comparison.

## Chrome decision (2026-12-07)

The view launchers stay at the top of the session, which is what Claude Code Desktop documents: "hover over the icons at the top of the session", secondary panes come from "the **⋮** menu beside the buttons", and "buttons that don't fit move into the menu" ([Arrange your workspace](https://code.claude.com/docs/en/desktop#arrange-your-workspace)). The backlog's alternative — moving them into the window caption — came from a note marked *Likely* that the documentation does not support, and in split view it would put one session's tools on a bar shared by several sessions that each own their own. The caption therefore carries no view launcher at any pane count.

Four changes make the existing arrangement follow the documented rule:

- **Progressive overflow.** A launcher that no longer fits moves into the ⋮ menu one at a time, measured from the pane's width, instead of the whole row disappearing below 280px. The budget and its arithmetic are in `src/blocks/workspace/launcher-budget.ts` and are unit-tested at every boundary.
- **No launchers without a session.** A read-only stored transcript no longer draws them; it had no dock to open a tool into, so the buttons did nothing.
- **One key rule.** `sessionKeyForPane` in `src/lib/session-dock.ts` is the single rule for which dock a pane's tools belong to — the conversation for a bound session, the pane for a draft. The workspace passes it to `Pane` instead of deriving the key at the call site.
- **No caption picker.** The zero-pane Views picker was removed from the caption. With no session there is no session title bar, and the landing surface is the way in; the picker had also created a `root:` dock that the landing did not show.

`REFERENCE/cdesktop-main` is not the reference for this work. It is a different product; Anthropic's desktop documentation is the reference for anything described as parity with Claude.

## Pane header at every width (A2, 2026-12-07)

The header's whole layout now comes from one measurement of the pane, through `paneHeaderLayout` in `src/blocks/workspace/launcher-budget.ts`. `Pane` measures itself once and passes `visible` to the launcher row; the row holds no width and runs no observer of its own, so the two cannot disagree about whether pop-out is drawn. There are three widths:

- **wide** — icon, title, the four launchers, pop-out, chevron, close;
- **compact** (below 280px) — pop-out folds into the chevron, and the 26px it was spending returns to the launchers, so a 279px pane keeps two launchers rather than one;
- **very narrow** — the launcher row keeps only its ⋮ button, because the menu is how the four remain reachable; identity, chevron and close stay, and the title truncates.

Maximize's width is reserved whether or not it is drawn, so maximizing a pane cannot take a button away from it. A long secondary context label now shrinks instead of painting over the controls. A detached copy of an archived session drops its launchers, matching the docked pane. Every icon-only control is a `TooltipIconButton`, whose tooltip is also its screen-reader text, or carries an explicit `aria-label`; the chevron's menu prints the close shortcut, the only action in it that has a binding. Source order of the controls is the tab order.

## New in a multi-pane workspace (2026-12-07)

New is a session action, not a layout action. In a workspace with panes it changes
the session the focused pane shows, exactly as choosing a session from the rail
does, and leaves every other pane alone. This is the rule the Desktop docs give for
split view — "To change which session a pane shows, click in that pane to give it
focus, then click a session in the sidebar" — applied to New.

- `draftTarget` in `src/lib/workspace-state.ts` chooses the focused session pane;
  when a tool pane has the focus, the pane showing the rail's selected session;
  otherwise the first session pane. It never chooses a tool pane.
- The chosen pane is retyped to the requested side and cleared of its session,
  title and context. The rail's selection clears through the existing thread
  bridge, because a draft has no saved session to highlight.
- A reused draft gets a new `draftEpoch` (`newDraftEpoch`), which is part of the
  composer key in `renderDraftSession`. The pane therefore mounts a composer with
  nothing in it, and the stored `draft:<paneId>` text is cleared too.
- At the six-pane cap this works, because no pane is added. The 3×2 grid is
  unchanged. Only a workspace with no session pane at all grows one; only that
  case can be refused at the cap, and the refusal is a toast so it is visible
  over the workspace rather than in the hidden root composer.
- The saved session stays in the rail and its stored transcript is untouched.

## Drag, grid and remembered arrangements (2026-12-07)

The in-window drag is the custom pointer drag in
`src/blocks/workspace/pointer-drag.ts`, and it now carries a real preview. On
pickup it draws a card from the row's own mark and title exactly over that row,
morphs it out to pointer size with a slight tilt, and follows the pointer with a
short eased trail; the row itself recedes. On drop the card flies into the half
of the cell it will occupy and fades as the pane appears. A cancelled drag
removes it, and `prefers-reduced-motion` skips the morph and the flight.

The highlight is now the same answer as the drop:

- `workspaceGridRows` reads the shape out of the arrangement tree: a horizontal
  split adds its children's row widths, a vertical split stacks their rows, and
  a pane or tab group is one cell. `fitsWorkspaceGrid` allows at most three
  across any row and at most two rows.
- `wouldDockChange` refuses a move that would break the grid and the store
  refuses the same move, so a highlight is never drawn for a placement the
  store would reject. `wouldAddPaneAt` asks the same question for a session that
  is not in the workspace yet, and the rail drag's guard uses it.
- A refused edge is shown as refused (`data-drop-denied`, `no-drop` cursor)
  rather than snapped to a legal edge, and a refused drop explains itself in the
  workspace notice: six views, or the 3×2 shape.

The rail selection follows the whole workspace, not just the composer's active
thread: every session open in a pane is selected, the focused pane's session is
the strongest (`isActive`), and the others are selected more quietly. Clicking a
session that is not open no longer adds a pane; it takes over the focused
session pane, which is the same rule New follows (`A2.1`).

Arrangements are remembered in `src/lib/session-groups.ts` (storage key
`workspace.groups.v1`, at most 24 groups, newest first). A group is named by its
sorted session ids and stored as validated workspace geometry. Clicking any
session of a group that is not currently open restores the whole split and
focuses the clicked session. Groups with fewer than two sessions are not kept,
and a group whose sessions no longer all exist is not restored.

## Verification

`bun run typecheck`, `bun run build` and `bun run test` pass; the final full-suite checkpoint reports 508 passing tests. The PowerShell wrapper can print a `NativeCommandError` and a non-zero exit for a successful build because Vite writes its chunk-size warning to stderr; `cmd /c "bun run build"` reports `EXIT:0`, and `dist/` is written. The dock-back request helper has runtime tests for matching acknowledgements, refusal, timeout and listener cleanup. `cargo check --manifest-path src-tauri/Cargo.toml` passes, and `bun run tauri dev` compiles and starts the native app. Physical pointer drag through accepted native drop, provider-generated cross-window streaming, assistive-technology review and pixel comparison against a Claude Desktop screenshot remain outstanding. A command-driven native event probe verified snapshot synchronization, but it is not evidence of provider-generated streaming.

The launcher rules were also checked in the running app, not only in source: at a 488px pane all four buttons draw; at 322px all four still fit; at 321px Browser moves into the ⋮ menu first; at 300px three draw; at 280px two; at 244px Terminal alone; at 243px and below only the ⋮ remains and the title still reads; widening the pane restores the buttons. Clicking Terminal opens it in that session's dock, and the console stayed clean.
