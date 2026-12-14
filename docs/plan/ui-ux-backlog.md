# UI/UX backlog

**Date:** 2026-12-07
**Status:** working backlog. Nothing here is finished unless an item says it is verified.
**Scope:** the whole app surface — shell, title bar, rail, workspace, panes, composer,
pages, settings, menus, and the states each of them can be in.
**Reference:** `REFERENCE/cdesktop-main` (read-only checkout of cdesktop, an
open-source coding-agent desktop app). The reference is a different product with a
different information architecture; “parity” below means the quality of the
interaction, not copying its layout. For anything that is specifically about
matching Claude Code Desktop's workspace, Anthropic's desktop documentation — as
summarised in [`claude-desktop-workspace-reference.md`](claude-desktop-workspace-reference.md)
— is the authority, and cdesktop is used for the broader feature catalogue.
**Method:** read the current source, ran `bun run dev` (Vite on
`http://localhost:1420`, chat server on `127.0.0.1:8787`, no provider keys in
`.env.local`), and read the reference’s shell, workspace, chat, settings, and
dialog code. No application source was changed for this document.
**Related:** [`workspace-uiux-audit.md`](workspace-uiux-audit.md) (the 20 defects,
all closed), [`ui-ux-plan.md`](ui-ux-plan.md) (the long tracker),
[`orchestrator-tasklist.md`](orchestrator-tasklist.md) (phase state),
[`later-on.md`](later-on.md) (deferred backend work), and the app’s
[`README.md`](../../README.md) (current behavior).

**Contents:** 1. How to read an item · 2. The short version · 3. Current state
against the reference · 4. Priority order · A. Workspace chrome · B. Session
surface · C. Pane fidelity · D. Rail · E. Pages · F. Settings · G. Menus and
shortcuts · H. Reference features needing a decision · I. Cross-cutting quality ·
5. Sequencing · 6. QA matrix · 7. Open decisions · 8. What not to change ·
9. File map · 10. Definition of done.

---

## 1. How to read an item

Every item has the same shape:

| Field | Meaning |
|---|---|
| **Priority** | `P0` wrong or broken surface; `P1` missing interaction or state; `P2` polish, accessibility, performance, or QA. |
| **Decision** | `yes` means the item cannot be built until a product decision is recorded; `made` means one was recorded and the item says where. |
| **Now** | What the code does today, grounded in the source. |
| **Reference** | What the reference does, or what it demonstrates is possible. |
| **Build** | The concrete deliverable. |
| **States** | Empty / loading / error / disabled / narrow / running states that must exist. |
| **Files** | The files the work will most likely touch. |
| **Done when** | Acceptance criteria that can be checked without reading the diff. |

Three rules apply to the whole document:

1. **No invented data.** If a pane or page has no backend, it says so in the UI
   and in `README.md` → Known limitations. A sample is labelled as a sample.
2. **No hidden fallback.** A missing model, key, folder, or service produces an
   error with a next action. It is never replaced by a default.
3. **One item, one concern.** Each item should be shippable as one reviewable
   change. Items that need a backend are split into the honest UI shell first and
   the live wiring second.

An item carries no status unless the work landed while this document was being
written; those say **Status: done (date)** and keep the description of how the
problem was solved, so the reasoning is not lost. Everything else is a plan, not
a claim about the code. Where an item is a verification of work that already
exists, it says **verify** instead of **build**.

---

## 2. The short version

The app is now a credible single-window Chat/Code desktop application:

- two separate surfaces with their own threads, models, and composers;
- a real conversation runtime with streaming, stop, token usage, tool activity,
  attachments read as text, a folder grant, and twenty-eight providers;
- a dockable workspace with split/tab docking, focus, six panes, keyboard
  shortcuts, native pop-out windows, and persisted geometry;
- a settings card with real theme, font, palette, notifications, privacy, API key,
  and CLI-provider sections;
- local pages for Projects, Artifacts, Scheduled, Routines, and Customize.

What is missing falls into five buckets:

1. **The tool panes are demos.** Eleven of the thirteen pane types render sample
   state. The frame is right; the content is not connected.
2. **The session surface is thinner than the reference.** No per-message
   retry/edit/fork, no multimodal attachments, no approvals, no turn navigation,
   no rich markdown parity, and dictation does not work in the desktop build.
3. **The rail and the pages stop at the first screen.** No search, no real archive
   destination, no project detail, no executed routines, and the Customize text is
   stored but never sent.
4. **Most settings rows are empty by design.** Sixteen sections are listed; four
   have controls.
5. **The reference’s coding-agent features are product decisions, not polish.**
   Worktrees, PRs, inline review comments, agent teams, and cloud/SSH are large
   features with backend dependencies. They are listed in Workstream H so they are
   not mistaken for UI work.

The highest-value next step is not another pane. It is making the existing
surfaces tell the truth in every state — empty, loading, error, running, narrow,
and keyboard-only — and then wiring one pane at a time.

---

## 3. Current state against the reference

| Area | Tavi today | Reference | Gap |
|---|---|---|---|
| Shell | Custom title bar, collapsible resizable rail, rounded work area, Chat/Code switch | Sidebar + main grid + right sidebar; command bar | Tavi’s shell is sound; navigation and global commands are thinner |
| Rail | Nav rows, thread list, sort, unread/mute marks, context menu, drag | Search, filters, pinned section, project folders, archive, pagination, action menu | Missing search, filters, pin reordering, a real archive destination, project actions |
| Landing | Starters, provider row, composer | Create mode with draft workspace, repo/branch/agent/model setup | Tavi starts a thread; reference starts a configured workspace |
| Workspace | Arbitrary split/tab tree, six panes, pop-out | Up to four cells with a focused session each, drag a session into a cell | Different model; Tavi is more flexible in layout, less mature in content |
| Session pane | Real chat/code transcript, embedded composer, tools, usage | Rich transcript, turn navigation, edit/retry, approvals, todos, diff stats | Tavi’s runtime is real; the transcript control surface is much smaller |
| Diff | Sample diff, container-aware layout | Real git diff, file tree, unified/split, comments, review, GitHub | Entire backend + review workflow missing |
| Terminal | Local echo only; no PTY surface | Real PTY, tabs, shells | PTY exists in Rust; the emulator surface does not |
| Browser / preview | Three built-in sample pages; no network | Real browser, devtools, inspect, device emulation, dev server | Backend + security model missing |
| Files | Sample tree/editor/preview | Real working-directory tree, file open, notes | Real file access exists for the model; not for these panes |
| Plan / tasks / activity / logs | Sample lists | Real plan, todos, process list, logs | Runtime events exist; no pane consumes them |
| Composer | Providers, model/effort, modes, folder, text attachments, web dictation | Agent + provider + model, attachments, queue, approvals, environment | Multimodal, approvals, desktop dictation, turn controls |
| Pages | Local CRUD for artifacts/routines/scheduled; instructions not sent | Routines execute; projects have detail; no Artifacts equivalent | Pages are shapes, not features |
| Settings | 16 sections, 4 with controls | Full agent/provider/editor/notification settings | Most sections are honest placeholders |
| Command bar | Palette with conversations + a few commands | Command bar with workspace actions and context | No pane/page/file/action coverage |
| Menus | Most rows disabled | Full action system + context menus | Menu is a shape, not a working menu |
| Git / PR | Clone only | Worktrees, branch, PR create/review/merge, inline comments | Out of scope until decided |
| Agents | Provider APIs + one verified CLI recipe | Five agents, per-session agent/model, teams | Product decision |
| Collaboration | None | Agent teams, shared workspace | Product decision |
| i18n / mobile | English, desktop-first | Seven languages, responsive web | Polish phase, after strings settle |

---

## 4. Priority order

The order below is the order the work should be taken in, not the order of the
sections:

1. **Truth and state coverage** — every surface has empty/loading/error/disabled
   states; no sample leaks into a product state (Workstream I, C0).
2. **Session parity** — the thing users do all day (B).
3. **Workspace chrome decisions** — the launcher/drag-handle question is settled
   (A1), so this is now the remaining pane polish (A).
4. **One real pane at a time** — Diff, Terminal, Files, Logs (C), each behind a
   clear “not connected” state until wired.
5. **Rail and pages** — search, archive, projects, artifacts, routines (D, E).
6. **Settings and commands** — make the listed controls real or delete the rows
   (F, G).
7. **Reference features** — only after the user decides which ones are in scope (H).

---

# Workstream A — Workspace chrome and pane interaction

The 20 audit defects are closed, and so is the chrome decision that was blocking
the rest of this workstream (A1, A2). What remains is the next layer: tab chrome,
focus semantics, pane lifecycle states, narrow behaviour, and restore failures. The
pane frame itself — flat, hairline separators, fixed header, independent scroll —
should not be redesigned.

## A1 — Chrome rework: where view launchers and the drag handle live

**Priority:** P0 · **Decision:** made · **Status:** done (2026-12-07), verified in
the running app · **Depends on:** nothing further

**Was.** A Code Session pane carried compact Terminal / Changes / Browser / Files
buttons plus an icon-only overflow in its own header (`pane.tsx`). The session
name was the pane’s drag handle. The title bar had a Views picker while the
workspace had no panes, plus an “Open parallel session” button. The orchestrator
task list recorded an open question: move session dragging to the rail rows and
move the view launchers into the top caption bar as an animated dropdown, removing
the in-pane launcher row. That would have revised `ui-ux-plan.md` §1.9.

**Reference.** cdesktop keeps global actions in a context bar / command bar rather
than repeating a launcher row in every pane, and its rail rows are the drag source
for opening a session in another cell. Anthropic's Claude Code Desktop, which is
the parity target for this specific question, documents the opposite of the note
this item started from: the launchers belong to the session. Both are recorded in
`docs/plan/claude-desktop-workspace-reference.md`.

**Options considered.** Two shapes were on the table:

- **Keep the in-pane launcher** and make it container-aware; the title bar stays
  quiet.
- **Move the launcher** to the caption bar, scoped to the focused session, with a
  dropdown that names the target session; rail rows become draggable session
  sources and the pane header keeps only identity + window controls.

Either way: one visible place per action, no duplicate close, and the choice is
written into `ui-ux-plan.md` §1.9 and the handoff note.

**Resolved (2026-12-07) — shape 1, with a correction.** Anthropic documents the
launchers as belonging to the session ("hover over the icons at the top of the
session"; "buttons that don't fit move into the menu"), not to the window
caption. The caption alternative rested on a **Likely** inference the docs do
not support, and in split view it would give several sessions one shared bar.
Tavi's session pane already is the session, so the launchers stay there. The
work that followed: the overflow moves launchers into the menu one at a time by
pane width (`launcher-budget.ts`), a read-only stored transcript offers none, one
`sessionKeyForPane` rule replaces the two resolvers, and the zero-pane caption
picker is gone. Recorded in `ui-ux-plan.md` §1.9 and `ui-ux-handoff.md`.

**States.** No panes · one pane · several panes with different sessions · archived
session (no launchers) · narrow pane (launcher count falls to zero, ⋮ keeps them) ·
browser build where pop-out is unavailable.

**Files.** `src/blocks/workspace/pane.tsx`,
`src/blocks/workspace/launcher-budget.ts`, `src/lib/session-dock.ts`,
`src/blocks/workspace/session-tool-dock.tsx`,
`src/blocks/shell/title-bar.tsx`, `src/blocks/shell/sidebar-nav.tsx`,
`src/blocks/workspace/views-picker.tsx`, `docs/plan/ui-ux-plan.md`.

**Done when.** The decision is recorded in one place; the caption carries no view
launcher at any pane count, so no session's tools sit on a bar shared with another
session; and every launcher stays reachable through the ⋮ menu at the narrowest
pane width the layout allows.

## A2 — Pane header action model at every width

**Priority:** P1 · **Decision:** no · **Status:** done (2026-12-07), verified at 240px
in the running app

**Was.** The audit’s order — pop out, chevron, close — was implemented, with
maximize/move/split in the chevron. The remaining risk was width: labels and
controls had to compress by container width, not viewport width, and pop-out had
to fold into the chevron where it could not work.

**Reference.** Pane controls collapse into an overflow menu as the pane narrows;
the menu keeps the same actions rather than hiding them.

**Build.** Container-query the header. At wide widths show icon + title + pop-out +
chevron + close. At compact widths keep title truncated and fold pop-out. At
very narrow widths keep identity, chevron, close. Every control has an accessible
name, and the chevron’s menu carries shortcut hints.

**Resolved (2026-12-07).** The header now derives its whole layout from one
measurement of the pane (`paneHeaderLayout` in
`src/blocks/workspace/launcher-budget.ts`). The launcher row no longer measures
the pane a second time: `Pane` passes it `visible`, so the two can never disagree
about whether pop-out is drawn. The three widths are:

- **wide** — icon, title, four launchers, pop-out, chevron, close;
- **compact** (below 280px) — pop-out folds into the chevron, and the 26px it was
  spending goes back to the launchers, so a 279px pane keeps two launchers rather
  than one;
- **very narrow** — the launcher row keeps only its ⋮ button, because the menu is
  how the four remain reachable; identity, chevron and close stay, and the title
  truncates.

Maximize is reserved whether or not it is drawn, so maximizing cannot take a
button away. A long secondary context label now shrinks instead of painting over
the controls. A detached copy of an archived session drops its launchers, matching
the docked pane. Every icon-only control is a `TooltipIconButton` (which carries
its name as screen-reader text) or has an explicit `aria-label`, and the chevron’s
menu prints the close shortcut where a binding exists. Source order of the
controls is the tab order.

**Done when.** No header control overlaps at 240px pane width; every action is
still reachable; and keyboard focus order follows the visual order.

## A2.1 — New changes the focused session, not the layout

**Priority:** P1 · **Decision:** yes · **Status:** done (2026-12-07)

**Was.** In a multi-pane workspace, New added a pane when the focused pane held a
saved session. At the six-pane cap that add was refused, and the refusal was
written to the root composer, which is not on screen while panes exist, so New
looked like a no-op.

**Reference.** The Desktop docs say "To change which session a pane shows, click in
that pane to give it focus, then click a session in the sidebar" ([Work in parallel
with sessions](https://code.claude.com/docs/en/desktop#work-in-parallel-with-sessions)).
New is the same kind of action: it changes what the focused session pane shows.

**Build.** `draftTarget` in `src/lib/workspace-state.ts` picks the focused session
pane, then the pane showing the rail's selected session, then any session pane. The
chosen pane is retyped to the requested side and cleared of its session, title and
context; the rail's selection clears through the existing thread bridge. A reused
draft gets a new `draftEpoch`, which is part of its composer key, so it starts
empty. Every other pane keeps its session. Only a workspace with no session pane at
all grows one, and only that case can be refused at the cap; the refusal is a
toast, so it is visible over the workspace.

**Done when.** New at six panes puts a fresh draft in the focused pane, the rail
shows no selected session, the six panes stay in their 3×2 grid, and the saved
session is still listed and stored.

## A3 — Tab strip and stacked chrome

**Priority:** P1 · **Decision:** no

**Now.** A tabbed group spends one band on tabs and another on the pane header.
The active tab has been flattened since the audit, but the two bands still cost
64px before content. At 338px window height that is a large share of the pane.

**Reference.** One compact cell header carries session identity and controls; tabs
are not a second full band.

**Build.** Either integrate the tab strip into the pane header (tabs replace the
title when a group has more than one tab) or reduce both bands to a single 32px
strip with a tab switcher in the header. Keep tab close reachable, add an overflow
for many tabs, and show the active tab’s dirty/running state.

**States.** One tab · many tabs · overflow · dragging a tab · running · dirty ·
narrow.

**Files.** `src/blocks/workspace/layout/layout-tree.tsx`,
`src/blocks/workspace/pane.tsx`.

**Done when.** A tabbed group spends no more vertical chrome than a single pane
plus one 32px band, and no tab becomes unreachable at ten tabs.

## A4 — Focus, activation, and pane semantics

**Priority:** P1 · **Decision:** no

**Now.** Dock and focus transitions were fixed in the audit. The active pane is
visually marked; the question is whether the marking is unmistakable at every
theme and whether assistive technology hears it.

**Reference.** The focused cell is visibly brighter and the sidebar row for the
focused session is highlighted.

**Build.** Verify the lit/dimmed treatment across all palettes. Expose the focused
pane with `aria-current` (or `aria-selected` on the tab), make tab close buttons
roving, and ensure a hidden tab can never hold focus. Add a “focus pane” announcement
when F6 cycles.

**States.** Active · inactive · active-but-scrolled · hidden tab · maximized ·
popped out · screen reader.

**Files.** `src/blocks/workspace/pane.tsx`,
`src/blocks/workspace/layout/layout-tree.tsx`,
`src/lib/workspace-state.ts`.

**Done when.** At a glance the focused pane is obvious in every palette; a screen
reader reports it; and no action can focus an invisible tab.

## A5 — Pop-out window parity and live synchronization

**Priority:** P0 (verification) · **Decision:** no

**Now.** Native pop-out windows exist with dock-back, one pane header per window,
and a state snapshot transfer. Live conversation streaming across WebViews is
implemented through local events but has not been verified with a provider; the
handoff note says pointer-driven preview/drop and live stream synchronization are
still unverified.

**Reference.** Sessions can be opened in a separate window and continue streaming;
the sidebar and the window stay in sync.

**Build.** Run the full native matrix: pop out a streaming session, a long reply,
a tool-approval wait, and then dock back at the saved target. Verify the child
window’s launchers, model picker, stop button, and archived lock. Verify close
(the OS close button) docks back or confirms loss. Verify saved geometry and
multi-monitor restore. Fix any divergence found; do not add features until the
existing path is proven.

**States.** Creating (hidden) · ready · replying · idle · offline · docked back ·
window closed by OS · app quit with a pop-out open.

**Files.** `src/blocks/workspace/pane-window.tsx`,
`src/blocks/workspace/workspace-layout.tsx`, `src-tauri/src/*`,
`docs/plan/ui-ux-handoff.md`.

**Done when.** A provider-generated reply visibly streams in the popped-out window
and in the main window without duplicated or missing turns; docking back reloads
the durable transcript; and every close path is lossless or asks first.

## A6 — Maximize/restore and full-screen pane

**Priority:** P2 · **Decision:** partly (persistence)

**Now.** Maximize is session-local and is not persisted. A maximized pane is shown
with a visible Restore control in its header. There is no double-click gesture and
no keyboard shortcut.

**Reference.** A focused cell can be expanded and returns to the grid; the grid
state is stable.

**Build.** Verify the Restore control at narrow widths. Decide whether maximize is
persisted (current decision: no) and record it here and in the handoff. Add a
double-click on the pane header as a discoverable gesture and a menu row with its
shortcut if the shortcut system has room.

**States.** Maximized · restored · reload while maximized · pane closed while
maximized · pop-out while maximized.

**Files.** `src/blocks/workspace/workspace-layout.tsx`,
`src/blocks/workspace/pane.tsx`.

**Done when.** A reload always returns to the saved split, never a stale
maximized pane; Restore is visible without opening a menu; and the gesture is
documented in the shortcut sheet.

## A7 — Drag and drop completeness

**Priority:** P1 · **Decision:** no · **Status:** done (2026-12-07), for the in-window pointer drag; the native cross-window transport still needs a physical-pointer check

**Now.** Pane and session drags are implemented for pane centres, edges, tabs, and
the rail; cross-group tab drops were fixed; the native transport exists. The audit
recorded that a session dropped on a tab strip was accepted by `onDragOver` but
ignored by `onDrop`, and that the HTML path had no target highlight.

**Reference.** Dragging a session pill over a cell shows explicit drop halves and
performs split/open-in-cell; invalid targets show no droppable cursor.

**Build.** Give every accepted drop a visible target and every refused drop no
cursor. Finish session-on-tab-strip: either open in that group or reject before
the drop. Add Escape-to-cancel everywhere. Ensure the native and HTML paths share
one target model so their highlights cannot disagree.

**States.** Drag over pane centre · edge · tab · strip · empty workspace · invalid
target · Escape · native window crossing · browser fallback.

**Files.** `src/blocks/workspace/layout/layout-tree.tsx`,
`src/blocks/workspace/workspace-layout.tsx`,
`src/blocks/workspace/pointer-drag.ts`, `src/lib/desktop.ts`.

**Done when.** A cursor that says “drop here” always produces the promised result,
and a refused target never looks accepted in either transport.

**Resolved (2026-12-07).** The in-window drag is the custom pointer drag, so that is
where the promise is made, and it now makes one the drop can keep:

- **The preview is the row, lifted.** `pointer-drag.ts` builds a card from the
  session's own mark and title, draws its first frame exactly over the sidebar row,
  morphs it out to the pointer size with a slight tilt, and lets it trail the
  pointer with a short eased follow. The row it came from recedes while it is
  carried. On drop the card flies into the half of the target it will occupy and
  fades as the pane appears; a cancelled drag removes it. `prefers-reduced-motion`
  skips the morph and the flight.
- **The highlight is the drop.** `workspaceGridRows` reads the shape back out of the
  arrangement tree (a horizontal split adds row widths, a vertical split stacks
  rows, a leaf is one cell), and `fitsWorkspaceGrid` allows at most three across any
  row and two rows. `wouldDockChange` refuses a move that would break it, and the
  store refuses the same move; `wouldAddPaneAt` asks it for a session that is not in
  the workspace yet. The pointer drag asks those functions before drawing a
  highlight, so a full row shows no right-edge highlight. An edge that cannot take
  the drop is not snapped to another: it is drawn as refused (`data-drop-denied`,
  `no-drop` cursor), and a drop that is refused anyway says why in the workspace
  notice.
- **Escape cancels, and a cancelled drag changes nothing.**

The native cross-window transport keeps its own target preview. Its drop goes
through the same store, so an illegal placement is refused there too, but its
`data-drop-edge` preview is computed before the payload can be read and has not
been made grid-aware. A physical pointer drag across windows is still the open
verification (A5).

## A8 — Notices, close guards, and destructive pane actions

**Priority:** P1 · **Decision:** no

**Now.** Workspace notices are transient overlays since the audit. Closing a pane
does not ask, even when its session is replying; the reply continues in the
background, which is correct for a pane but surprising when the pane was the only
view of it. Dock-back and pop-out failures have messages.

**Reference.** Closing a running cell warns or keeps the process; the session list
still shows it running.

**Build.** Define the close contract: closing a pane closes the view, not the
thread; if the thread is running, say so once and offer “Close view” vs “Stop and
close”. Toast every refused drop and failed pop-out. Never move layout geometry to
show a notice.

**States.** Close idle · close running · close last pane · close popped-out · dock
back failure · refused drop.

**Files.** `src/blocks/workspace/workspace-layout.tsx`,
`src/blocks/workspace/pane.tsx`.

**Done when.** No destructive action surprises the user, and every failure has a
message with a next action.

## A9 — Pane titles, identity, and rename

**Priority:** P2 · **Decision:** yes

**Now.** Session panes take the thread title; tool panes use the type label. There
is no rename for a pane, and two Terminal panes are indistinguishable in the Views
menu and the move list.

**Reference.** Sessions have names; cells show the session name and branch.

**Build.** Decide whether pane titles are editable independently of the thread.
At minimum, disambiguate repeated tool panes (“Terminal 2”, “Diff — src/app.tsx”)
and show the source (project/file) in the title when known. Do not let a rename
change the stored thread title unless the user edits the thread.

**States.** Default title · renamed · duplicate type · long title · archived.

**Files.** `src/lib/workspace-state.ts`,
`src/blocks/workspace/pane.tsx`, `src/blocks/workspace/pane-registry.tsx`.

**Done when.** Two panes of the same type can be told apart everywhere they are
listed, and renaming never has a hidden side effect on the conversation.

## A10 — Empty workspace, draft panes, and pane start surfaces

**Priority:** P1 · **Decision:** no

**Now.** The root landing is shown only when `panes.length === 0`. An unbound
Chat/Code pane gets a pane-sized start state and its own composer. The draft
surface is functional but plain.

**Reference.** A new workspace/cell starts with a configured composer and a clear
next step; the empty state is part of the product, not a placeholder.

**Build.** Give the draft pane a real start surface: a one-line explanation, the
current project/model, starter prompts that fit the pane, and a clear “Open a
conversation” path. The root landing keeps the full experience. Make both surfaces
share the same starter model so they cannot drift. At narrow widths, starters
become a single row or a menu.

**States.** No panes · draft pane · unbound after reload · project with no folder ·
archived · narrow.

**Files.** `src/blocks/workspace/workspace-layout.tsx`,
`src/blocks/prompt-input/prompt-block.tsx`.

**Done when.** A new pane never shows the root landing or a clipped landing; a
first message binds the pane; and a reload reopens the saved thread.

## A11 — Resize, persistence, and restore failures

**Priority:** P1 · **Decision:** no

**Now.** Split dragging commits on pointer-up, persistence writes when the
serialized workspace changes, and restore is version-validated. The remaining risk
is failure: a stale schema, a removed pane type, or a full quota should not leave
an empty or half-restored workspace without an explanation.

**Reference.** Layout preferences persist per workspace and are restored silently.

**Build.** Add a restore result: restored cleanly / restored with N panes dropped /
could not restore and started empty. Explain dropped panes. Add double-click on a
splitter to reset to 50/50, keyboard Home/End, and minimum pane sizes that keep the
header usable.

**States.** First run · restore clean · restore partial · corrupt storage · quota
error · resized to minimum · narrow window.

**Files.** `src/lib/workspace-state.ts`,
`src/blocks/workspace/layout/layout-tree.tsx`,
`src/blocks/workspace/workspace-layout.tsx`.

**Done when.** A damaged saved layout never produces a blank workspace without a
message, and a splitter can be reset without a pointer.

## A12 — Pane count cap and disabled affordances

**Priority:** P2 · **Decision:** yes

**Now.** The workspace caps at six visible panes. Add buttons disable at the cap,
and the rail explains the cap when opening beside is unavailable. The reference
uses four cells. Six panes on a 589px window is not a usable layout.

**Decision (2026-12-07).** The cap stays six, arranged as a 3×2 grid: three
columns and two rows. Adding a seventh is refused; New does not add, so it still
works at the cap by changing the focused session pane (`A2.1`).

**Reference.** Four cells, with a clear focused cell and no promise of more.

**Build.** Decide whether the cap stays six, becomes responsive (fewer on narrow
windows), or follows the reference’s four. Whatever the number, every disabled
“add” control says why, and the cap is stated once in the UI rather than repeated
in three tooltips.

**States.** Below cap · at cap · narrow · popped-out panes counted · closing a
pane frees a slot.

**Files.** `src/lib/workspace-state.ts`, `src/blocks/shell/title-bar.tsx`,
`src/blocks/workspace/views-picker.tsx`.

**Done when.** The cap is a deliberate product rule, not an implementation leak,
and no control is disabled without a reason the user can see.

## A13 — Remembered session arrangements

**Priority:** P1 · **Decision:** made (2026-12-07) · **Status:** done (2026-12-07)

**Was.** The workspace remembered one arrangement: the last one written to
`workspace.layout.v1`. Clicking a session in the rail either focused a pane that
showed it or took over the focused pane. A set of sessions the reader had arranged,
left, and wanted back could only be rebuilt by hand.

**Decision (2026-12-07).** The user chose **Remember arrangements**. Clicking any
session from an earlier set restores that set's whole split, so switching between
sets is one click on any of their tabs.

**Build.** `src/lib/session-groups.ts` keeps up to 24 arrangements in
`workspace.groups.v1`, newest first. A group is named by its sorted set of session
ids, so a click can find it from any member, and it is stored as the validated
workspace geometry (`PersistedWorkspace`) plus when it was last used. A set is
only remembered when it has at least two sessions: one session has no shape to
bring back. Decoding refuses a shape that does not parse, does not fit the 3×2
grid, names a different set than it draws, or has fewer than two sessions.
`openThread` looks a session up in the groups only when it is not already in a
pane, and a group whose sessions no longer all exist is not restored; the click
then falls back to `draftTarget` and takes over the focused pane. A click while
the workspace has no panes opens the session in the main surface as before,
rather than conjuring a split the reader did not ask for. `store.replace` puts a
remembered arrangement in place atomically after validating it, and the rail
click focuses the clicked session's pane afterwards.

**States.** No groups · one group · many groups · group already open · group with
a deleted session · corrupt storage · quota failure (the write is best-effort and
the workspace keeps working).

**Files.** `src/lib/session-groups.ts`, `src/lib/session-groups.test.ts`,
`src/lib/workspace-state.ts`, `src/blocks/prompt-input/prompt-block.tsx`,
`src/blocks/workspace/workspace-layout.tsx`.

**Done when.** Arranging sessions, leaving for another set, and clicking one of the
first set's sessions brings the first set back exactly, with the clicked session
focused; and a click never grows the workspace past six panes.

---

# Workstream B — Session surface and composer

The conversation runtime is real. This workstream is about the controls and states
around it. Nothing here requires a new provider.

## B1 — Transcript fidelity

**Priority:** P0 · **Decision:** no

**Now.** Turns render user text, assistant text, tool activity, stopped/cut-off
markers, and a summary divider. `StreamingText` handles the streaming body. Code
fences, tables, links, and images have not been verified at the same level as the
reference.

**Reference.** Markdown with syntax-highlighted code, copy buttons, tables, links,
images, and a stable scroll anchor per turn.

**Build.** Audit a fixture conversation containing headings, lists, tables, long
code, inline code, links, blockquotes, and an image. Add syntax highlighting and a
copy button for code blocks; make links open externally with confirmation; keep
wide tables and code scrollable inside the message rather than widening the pane.
Preserve the current streaming performance.

**States.** Streaming · complete · stopped · cut off · empty · very long · narrow.

**Files.** `src/blocks/prompt-input/*`, the markdown renderer in
`src/components/assistant-ui/*`, `src/blocks/prompt-input/prompt-block.tsx`.

**Done when.** A complex answer renders without horizontal page scroll at 320px,
and every code block can be copied without selecting text.

## B2 — Message actions: copy, edit, retry, fork, delete

**Priority:** P0 · **Decision:** no

**Now.** `onEditLast` lets the composer edit the last user message. There is no
per-message copy, retry, fork, or delete, and no action menu on an assistant turn.

**Reference.** Every turn has retry and edit; the conversation can be forked;
copy is available without selecting.

**Build.** Add a message action row (hover/focus, keyboard reachable): copy, edit
(user only), retry (assistant only), fork from here, delete turn. Editing a user
turn truncates or branches according to a recorded rule; retry replaces the
assistant turn or appends a new attempt; fork creates a new thread with the prefix.
Confirm destructive actions.

**States.** Idle · streaming (actions disabled or stop-first) · archived · error
turn · fork in progress.

**Files.** `src/blocks/prompt-input/prompt-block.tsx`,
`src/lib/conversation.ts`, `src/lib/chats.ts`, `src/lib/sessions.ts`.

**Done when.** A user can recover from a bad answer without retyping the prompt,
and the resulting branch is visible in the rail.

## B3 — Turn navigation, scroll, and unread position

**Priority:** P1 · **Decision:** no

**Now.** The scroller has a scroll-to-bottom button and anchors on user turns. There
is no previous/next user-message control and no “new messages” divider when the
user returns to a running thread.

**Reference.** A turn-navigation popup, previous/next message, scroll-to-bottom, and
a stable position when switching sessions.

**Build.** Add previous/next user turn (buttons and shortcuts), a turn index popup
for long threads, and a “new since you left” marker driven by the unread timestamp.
Remember the scroll position per thread for the session, not across reloads.

**States.** At bottom · scrolled up · new content while away · empty · one turn ·
hundreds of turns.

**Files.** `src/blocks/prompt-input/prompt-block.tsx`,
`src/lib/conversation.ts`.

**Done when.** Getting back to the latest answer or the prompt that started it takes
one action from anywhere in a long thread.

## B4 — Stop, queue, retry, and error states

**Priority:** P0 · **Decision:** no

**Now.** Stop is wired; statuses include submitted/streaming; errors show a reason;
a partial answer is marked stopped or cut off. Queue UI exists in the component
library but its behaviour for rapid sends is not documented as verified.

**Reference.** Running, stopping, queued, sending, feedback, edit, and error are
distinct visible states; a queued turn is cancelable.

**Build.** Make the send path explicit: send while idle, queue while running, stop
the active turn, cancel a queued turn. Show rate-limit and provider errors with
retry and a link to the key/model. Never drop a composed message on error. Verify
the queue survives a pane switch.

**States.** Idle · sending · streaming · stopping · queued · rate-limited ·
provider error · network offline · cancelled.

**Files.** `src/blocks/prompt-input/prompt-block.tsx`,
`src/lib/conversation.ts`, `server/main.ts`.

**Done when.** No message is silently lost, and every failure says what happened and
what to do next.

## B5 — Attachments and multimodal input

**Priority:** P0 · **Decision:** partly (provider capability)

**Now.** The composer accepts images and files up to 10MB, but `attachmentText`
inlines text; images are not sent as image content. The README lists vision and
audio models as listed but not usable. There is no paste-image, no per-file
progress, and no capability check.

**Reference.** Drag/drop, paste, file picker, attachment previews, removal, and
model-aware image support.

**Build.** Split the UI from capability: always show the attachment tray and
previews; if the selected model/provider does not accept an image or audio part,
say so before send and offer a vision-capable model. Send real image parts where the
adapter supports them. Add paste, drag-over the whole composer, per-file error and
retry, and a clear size/type limit. Keep text extraction for text-like files.

**States.** No attachments · text file · image with capable model · image with
incapable model · too large · unsupported type · upload/read error · mixed batch.

**Files.** `src/blocks/prompt-input/prompt-input.tsx`,
`src/blocks/prompt-input/prompt-block.tsx`, `src/lib/providers.ts`,
`server/main.ts`, `src-tauri/src/provider/*`.

**Done when.** An image attached to a vision model reaches it as an image; an image
attached to a text-only model is refused with a model suggestion, not silently
converted to a filename.

## B6 — Dictation and voice

**Priority:** P1 · **Decision:** yes (backend choice)

**Now.** Dictation uses the Web Speech API; it works in Chromium and does not work
in the Tauri webview, which has no route to the hosted recognizer. `later-on.md`
records the local-transcription seam (`transcribe` prop) as implemented but unused.

**Reference.** Voice input is on the reference roadmap; it is not a shipped feature
to copy.

**Build.** Choose local server transcription (works offline and in Tauri, enables a
mic picker, text arrives at the end unless streamed) or keep Web Speech (live
interim text, browser only). Then build the chosen path with permission handling,
recording overlay, cancel, language, and a clear disabled explanation in builds
where it cannot work.

**States.** Idle · recording · transcribing · permission denied · no microphone ·
offline · unsupported build.

**Files.** `src/components/prompt-input-dictation.tsx` (or the vendored dictation
component), `server/*`, `src-tauri/*`, `docs/plan/later-on.md`.

**Done when.** Dictation either works in the desktop build or is visibly explained
as unavailable there; it never records and silently does nothing.

## B7 — Model and reasoning picker

**Priority:** P1 · **Decision:** no

**Now.** Each side remembers its model and effort. The catalogue is refused without
a key. The picker shows capability text; token usage and context dial are rendered
when known. There is no search, no favorites, and no “why is this disabled”.

**Reference.** Agent + provider + model selection per session, with effort and
capability awareness.

**Build.** Add search, recent models, and a capability line (context, tools,
vision, reasoning, price if known). Every disabled model says why (no key, no
tools, unsupported attachment). Missing-key state opens the key settings with the
provider preselected. Do not add a default model.

**States.** No key · key present but catalogue loading · empty catalogue · model
selected · effort unsupported · context unknown.

**Files.** `src/blocks/prompt-input/prompt-block.tsx`,
`src/lib/providers.ts`, `src/blocks/shell/settings-keys.tsx`.

**Done when.** A user can find a model by name and understands every disabled row
without opening documentation.

## B8 — Environment picker and remote honesty

**Priority:** P2 · **Decision:** yes · **Depends on:** cloud/SSH feature decision

**Now.** Local works; SSH and Cloud are listed as disabled with “not built yet”.
The value is a constant, not state.

**Reference.** Local, worktree, and remote execution are first-class choices.

**Build.** Keep the disabled rows until a transport exists. Add a single sentence
explaining what Local means (files on this machine) and where the project comes
from. When a transport lands, make the picker real and migrate the constant.

**States.** Local · SSH disabled · Cloud disabled · no folder · remote connect
failure.

**Files.** `src/blocks/prompt-input/prompt-block.tsx`,
`docs/plan/later-on.md`.

**Done when.** No environment row looks usable before it is, and the working one is
explained in place.

## B9 — Project/folder context and branch

**Priority:** P1 · **Decision:** no

**Now.** The composer can pick a folder, list recents, relink a moved folder, and
clone. The folder is bound to Code sessions and the native tools. The branch is not
shown, and there is no per-session project badge outside the rail grouping.

**Reference.** Workspace shows repo, branch, worktree state, and diff stats in the
header.

**Build.** Show the current folder name and branch (when the folder is a git repo)
in the composer footer and the session header; make the folder row open the
Projects page. Handle missing/relinked/permission-denied states in place. Do not
claim a branch when the folder is not a repo.

**States.** No folder · folder · missing folder · relinked · non-git folder · clone
in progress/failure.

**Files.** `src/blocks/prompt-input/prompt-block.tsx`, `src/lib/workspace.ts`,
`src/blocks/shell/pages/projects-page.tsx`.

**Done when.** A user can tell which project and branch a session is using without
opening the rail, and a moved folder is recoverable in one action.

## B10 — @-mentions and context budgeting

**Priority:** P1 · **Decision:** no

**Now.** Typed `@path/file.ext` and menu mentions resolve to workspace files and
inline their text at send time. There is no mention of folders, no “file not
found” feedback, and no estimate of how much context a mention will consume.

**Reference.** File mentions are a first-class part of the composer, with search
and chips.

**Build.** Add a keyboard-navigable mention menu (files and folders), show chips,
report unreadable/large files before send, and add a context estimate (or a clear
warning when the selection exceeds a threshold). Keep the “read at send time”
model, but say when content changed since selection.

**States.** No matches · loading files · unreadable file · oversized file · folder
mention · many mentions.

**Files.** `src/blocks/prompt-input/prompt-input.tsx`,
`src/blocks/prompt-input/prompt-block.tsx`, `src/lib/workspace.ts`.

**Done when.** A mention that cannot be included is visible before send, and the
composer does not silently send less context than the user selected.

## B11 — Modes, commands, and tool permissions

**Priority:** P1 · **Decision:** yes (permission model)

**Now.** Code has a Mode picker (ask/edit/plan); commands expand to prompt
scaffolds rather than running anything. Native tools are bound to the folder. There
is no approval UI for a tool that would write or run.

**Reference.** Plan/edit/agent modes with approvals and a visible tool timeline.

**Build.** Explain each mode in one line. Keep commands as scaffolds and label them
as such, or turn the ones that can be actions into real commands. Add a tool
permission prompt when a tool would exceed read-only access (once a write path
exists). Show pending tools in the turn, not only after they finish.

**States.** Ask · edit · plan · tool pending · approved · denied · failed · no
folder (tools unavailable).

**Files.** `src/blocks/prompt-input/prompt-block.tsx`,
`src/blocks/prompt-input/prompt-controls.tsx`, `src/toolkit/*`.

**Done when.** A mode change has a visible consequence, and a tool that needs
permission cannot run without an explicit yes.

## B12 — Approvals and plan review

**Priority:** P1 · **Decision:** yes · **Depends on:** write path

**Now.** None. There is no diff approval, no plan approval, and no “send feedback to
the agent” loop.

**Reference.** Approval cards, diff review with inline comments, and feedback sent
back as a turn.

**Build.** Design the approval surface before building it: a pending change/plan
appears inside the conversation with Approve / Reject / Comment; comments become
the next user turn. Do not build a separate modal that loses the thread context.

**States.** Pending · approved · rejected · commented · expired · agent stopped.

**Files.** `src/blocks/prompt-input/*`, `src/lib/conversation.ts`,
`src/toolkit/*`, `docs/plan/Plan_master.md`.

**Done when.** A user can approve or reject without leaving the conversation, and
the decision is recorded in the transcript.

## B13 — Session header and status

**Priority:** P1 · **Decision:** no

**Now.** The pane header shows the session title and view launchers. Running state
appears as a dot in the rail. There is no branch, diff stat, token count, or
“open in editor” in the session header.

**Reference.** Header shows repo/branch, diff stats, and actions; conversation header
carries model/agent and status.

**Build.** Add a compact status row to the session pane: model, branch (when known),
files changed/lines (when a real diff exists), and running/queued. Keep it to one
line at normal width and collapse to icons at narrow. Do not show diff stats before
a diff backend exists.

**States.** Idle · running · queued · error · no folder · non-git · narrow.

**Files.** `src/blocks/workspace/pane.tsx`,
`src/blocks/prompt-input/prompt-block.tsx`.

**Done when.** The header answers “what is this session doing and where” at a
glance, without inventing data it does not have.

## B14 — Concurrent sessions and cross-surface state

**Priority:** P1 · **Decision:** no

**Now.** Chat and Code have separate runtimes. Two session panes can run at once.
The rail shows a running dot. Pop-out synchronization is implemented but unverified
(A5). There is no global “what is running” surface.

**Reference.** Up to four cells run side by side; the sidebar shows which are
running; switching is instant.

**Build.** Verify two panes streaming simultaneously with the same and different
models. Add a running indicator in the title bar or account area with a jump list.
Ensure stop in one surface stops the same run everywhere. Do not allow the same
session to be popped out while it is replying in the main window without explaining
why.

**States.** One running · two running · same thread in two views · pop-out blocked ·
stop from rail · app quit while running.

**Files.** `src/lib/conversation.ts`, `src/lib/desktop.ts`,
`src/blocks/shell/sidebar-nav.tsx`, `src-tauri/*`.

**Done when.** Concurrent runs are visible, stoppable from anywhere, and never
duplicate or interleave turns.

---

# Workstream C — Pane content fidelity

This is the largest visible gap. Eleven of the thirteen pane types are local
previews. The frame, states, and actions are shared and already good; each pane
below is the content half. Build the honest UI first, then wire the service.

## C0 — The shared pane state contract

**Priority:** P0 · **Decision:** no

**Now.** `PaneEmpty`, `PaneLoading`, `PaneError`, and `PaneUnavailable` exist and
are used by the sample panes. The sample state switcher is hidden behind
`?sample-states=1` in a dev build, which is correct. The remaining issue is that a
pane with no service shows an illustrative sample rather than a live empty state
once the sample content is removed.

**Reference.** Each panel has a real loading skeleton, an empty explanation, an
error with retry, and a disabled/unsupported state.

**Build.** Write one contract every pane follows:

- **Loading** — skeleton or spinner with the operation named.
- **Empty** — what the pane would show, why it is empty, and the action that fills it.
- **Error** — the reason, retry, and a link to the relevant setting/log.
- **Unavailable** — the integration is not connected; name what would connect it.
- **Stale** — data is from an earlier run; say when it was read.

No pane may render a sample row once its service is expected. Samples stay behind
the dev flag and are labelled once, inside the content.

**States.** All five, at wide and narrow widths.

**Files.** `src/blocks/workspace/pane-states.tsx`,
`src/blocks/workspace/panes/*`, `src/blocks/workspace/pane-registry.tsx`.

**Done when.** Every pane has all five states, and a reviewer can trigger each one
without editing source.

## C1 — Terminal pane

**Priority:** P0 · **Decision:** no · **Depends on:** PTY surface

**Now.** The pane records typed input locally, echoes it, and says no command was
executed. The Rust side already opens a real pseudo-terminal, runs a program, reads
output, accepts input, resizes, and reports the exit code; there is no terminal
widget in the front end.

**Reference.** Real shells in tabs, working directory, scrollback, copy/paste,
clear, resize, exit status, and a shell picker.

**Build.** Add xterm.js (and fit addon) as the surface; connect it to the existing
PTY commands; open at the session’s project folder; support tabs per shell; show
the shell and cwd in the header; copy/paste, clear, search, and a “process exited”
state with the code. Do not echo locally once the PTY is connected.

**States.** Connecting · ready · running a command · exited · shell not found ·
permission denied · project missing · narrow · many tabs.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx` (split out a terminal pane),
`src-tauri/src/pty.rs`, `src/lib/desktop.ts`, a new
`src/blocks/workspace/panes/terminal-pane.tsx`.

**Done when.** A command runs in the project folder, output streams live, resizing
the pane resizes the PTY, and closing the last shell does not leave a zombie.

## C2 — Diff viewer pane

**Priority:** P0 · **Decision:** no · **Depends on:** git status/diff service

**Now.** A custom diff pane renders a sample file list and a container-aware
unified/split view. It has a file rail, search, reviewed marks, and line rendering.
It does not read git.

**Reference.** Real working-tree diffs, a file tree, unified/split, search/filter,
reviewed state, inline comments, GitHub comments, and virtualized large diffs.

**Build.** Feed the existing UI from a real diff service: changed files with status
and counts, per-file hunks, binary/large-file handling, refresh, and a clear “no
changes” state. Keep the container-query behaviour. Add open-file, copy-path,
collapse-all, and a reviewed filter. Inline comments are a separate item (H5).

**States.** No repo · clean tree · changes · loading · huge diff · binary file ·
deleted/renamed · merge conflict · refresh failure.

**Files.** `src/blocks/workspace/panes/diff-viewer-pane.tsx`,
`src/lib/git.ts` or a new diff client, `server/*`, `src-tauri/src/*`.

**Done when.** The pane shows the same files `git status` shows, a 5,000-line diff
stays scrollable, and a clean tree says so.

## C3 — Browser pane

**Priority:** P1 · **Decision:** yes (security model) · **Depends on:** webview

**Now.** Three built-in sample pages (`tavi://welcome`, `docs`, `preview`), local
history, reload, and a notice that arbitrary addresses are not loaded.

**Reference.** A real embedded browser with address bar, history, reload, devtools,
inspect mode, and device emulation.

**Build.** Decide native webview vs iframe vs external browser. Then: real URL,
back/forward/reload/stop, loading and error pages, external-link policy, download
policy, and a clear boundary around authenticated pages. Do not put a browser in
the app without deciding what it is allowed to reach.

**States.** Blank · loading · loaded · network error · blocked scheme · external
link · no webview support.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx`,
`src-tauri/*`, `src/lib/desktop.ts`.

**Done when.** A local dev server URL loads in the pane, a failed URL shows the
reason, and the app’s own routes are not navigable inside it.

## C4 — Application preview pane

**Priority:** P1 · **Decision:** yes · **Depends on:** dev server control

**Now.** Shows “No application is running” and can reveal a static sample surface.
It never starts a server.

**Reference.** Starts/stops the dev server, shows the port, reloads on change, and
offers device sizes and an error overlay.

**Build.** Define what “preview” means (a URL the user supplies vs a detected
project script). Add start/stop, port, logs, reload, open-external, and an error
state that shows the build output. Reuse the browser surface rather than writing a
second renderer.

**States.** No project · no script detected · starting · running · build error ·
stopped · port conflict.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx`,
`server/*`, `src-tauri/*`.

**Done when.** The pane either runs the project’s dev command and shows it, or says
exactly what is missing; it never displays a fake app.

## C5 — File explorer pane

**Priority:** P1 · **Decision:** no · **Depends on:** project tree read

**Now.** A sample tree with filter and expand/collapse; it does not read the folder.

**Reference.** The real working-directory tree, with search, context actions, and
file selection.

**Build.** Read the bound project’s tree (respecting the same file rules the model
uses), lazy-load folders, filter by name, show git status where available, and
open a file in the editor or preview. Read-only first; writes are C6.

**States.** No folder · loading · empty folder · permission denied · ignored files
hidden · huge tree · filter no match.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx`,
`src/lib/workspace.ts`, `src/lib/file-rules.ts`, a new
`src/blocks/workspace/panes/file-explorer-pane.tsx`.

**Done when.** The tree matches the folder, a file opens in one click, and the pane
says which project it is showing.

## C6 — File editor pane

**Priority:** P1 · **Decision:** yes (write safety) · **Depends on:** write path

**Now.** A sample `src/App.tsx` in a textarea; edits stay in the pane.

**Reference.** Real file open, editing, save, and conflict handling.

**Build.** Decide whether Tavi writes files at all. If yes: open a real file, dirty
state, save with a confirmation for external changes, undo, syntax highlighting,
line numbers, large-file guard, and an error that does not lose the buffer. If no:
remove the editable illusion and make it a read-only viewer with an explicit “Tavi
cannot write files yet”.

**States.** Clean · dirty · saving · saved · external change · read-only · binary ·
too large · permission denied.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx`,
`src/toolkit/*`, `src-tauri/*`.

**Done when.** The pane never implies a save that did not happen, and a failed save
keeps the user’s text.

## C7 — File preview pane

**Priority:** P2 · **Decision:** no · **Depends on:** file read

**Now.** Sample Markdown/JSON/text/image/document/PDF tabs; no file is read.

**Reference.** Markdown render, images, PDFs, and a fallback for unknown types.

**Build.** Render the selected file by type: markdown, image, PDF, plain text, and
a “cannot preview” state with open-in-editor. Do not fake an image or document.

**States.** Loading · supported · unsupported · decode error · too large · no file
selected.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx`,
`src/lib/workspace.ts`.

**Done when.** Opening a real Markdown file shows its rendered form and a real PNG
shows the image; anything else says why it cannot be shown.

## C8 — Plan pane

**Priority:** P2 · **Decision:** yes · **Depends on:** plan source

**Now.** A sample checklist with sections and local completion state.

**Reference.** The agent’s plan/todos, with progress and step states, tied to the
run.

**Build.** Decide whether the plan is authored by the agent, the user, or a file.
Then show real steps with pending/active/done/failed, progress, and a link to the
turn that changed it. Editing is allowed only if the source is editable.

**States.** No plan · draft · running · completed · failed step · stale.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx`,
`src/lib/conversation.ts` (or a new plan store).

**Done when.** The plan reflects the current run and a step’s state can be traced to
the event that changed it.

## C9 — Tasks pane

**Priority:** P2 · **Decision:** yes · **Depends on:** task source

**Now.** Three sample tasks with an all/open/done/blocked filter and a note that no
jobs run.

**Reference.** Processes/tasks with live status, logs, and stop.

**Build.** Define the task source (todos, shell processes, routines). Then show
real rows with status, start time, duration, stop, and a link to logs. If the source
is only a todo list, call it Todos and do not imply execution.

**States.** No tasks · running · queued · done · failed · stopped · filter empty.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx`,
`src/lib/conversation.ts`, `server/*`.

**Done when.** Every row is a real process or todo, and “stop” stops the thing it
names.

## C10 — Agent activity pane

**Priority:** P2 · **Decision:** no · **Depends on:** event stream

**Now.** Three illustrative events with expandable detail and a note that no agent
is connected.

**Reference.** A live activity timeline for agent work, with tool calls and
outcomes.

**Build.** Consume the same tool/process events the conversation already records;
group by turn; show time, tool, target, result, and duration; expand for detail;
filter by state. Do not invent a second event model.

**States.** No activity · running · completed · failed · long timeline · live
updates while scrolled up.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx`,
`src/lib/conversation.ts`, `src/blocks/prompt-input/tool-activity.tsx`.

**Done when.** The timeline matches the tools shown in the conversation and updates
without stealing scroll position.

## C11 — Logs pane

**Priority:** P1 · **Decision:** no · **Depends on:** log source

**Now.** Four sample rows, level filter, search, clear, and a sample label.

**Reference.** Process/application logs with levels, search, follow, and export.

**Build.** Pick the source (app logs, dev server logs, session tool logs). Stream
them, filter by level/source, search, follow-tail with a pause when the user scrolls
up, clear, copy, and export. Keep secrets out of the buffer.

**States.** No source · connecting · streaming · paused · empty filter · error ·
very long buffer.

**Files.** `src/blocks/workspace/panes/sample-pane.tsx`,
`src-tauri/*`, `server/*`.

**Done when.** A real error appears in the pane with its source, and follow mode
does not fight the user’s scroll.

## C12 — Cross-pane linking

**Priority:** P1 · **Decision:** no

**Now.** Panes are independent samples. The session header can open Terminal,
Changes, Browser, and Files, but a file selected in Diff does not open in the
editor, and a terminal does not open at the project folder.

**Reference.** Panels share the workspace context: a diff file opens in the editor,
the preview uses the dev server, logs follow the session.

**Build.** Define a small workspace context (project, branch, selected file, dev
server URL, active session) and let panes read it. Add “Open in …” actions: diff
file → editor/preview, file → terminal at its folder, preview URL → browser, log
row → source file when known. Keep the context in workspace state, not a global
singleton.

**States.** No project · no selection · target pane absent (offer to open) ·
target pane full (cap).

**Files.** `src/lib/workspace-state.ts`,
`src/blocks/workspace/pane-registry.tsx`, each pane.

**Done when.** Selecting a file in Diff and choosing “Open in editor” reaches the
same file in an editor pane, and the action is discoverable without documentation.

## C13 — Remove dead sample renderers

**Priority:** P2 · **Decision:** no

**Now.** Chat and Code session panes are rendered by `workspace-layout.tsx` before
the registry is consulted, so any sample session components are unreachable. The
audit flagged this; verify it is gone.

**Reference.** One renderer per session type.

**Build.** Keep exactly one session path. Delete dead sample conversation
components and their tests, or make the registry the only path. This prevents the
next change from editing a component nobody sees.

**States.** Not applicable.

**Files.** `src/blocks/workspace/pane-registry.tsx`,
`src/blocks/workspace/panes/*`, `src/lib/workspace-*.test.ts`.

**Done when.** There is one session renderer and no source file that claims to
render a session but is unreachable.

---

# Workstream D — Rail and thread management

The rail is the app’s index. It works for a first page of threads; it does not yet
scale, and several actions are impossible because their destination does not exist.

## D1 — Search and filters

**Priority:** P0 · **Decision:** no

**Now.** The rail has sort (updated/created/name, ascending/descending) and an
archived toggle. There is no search box and no filter by project, unread, running,
or muted.

**Reference.** A sidebar search slot, project and PR filters, and a sort dialog.

**Build.** Add a search field that filters the current side’s threads by title,
project, and message text (if an index exists; otherwise title/project only and say
so). Add quick filters: unread, running, pinned, muted. Keep filters visible as
chips so a short list is explained.

**States.** Empty query · no matches · searching · filter with no matches · narrow
rail.

**Files.** `src/blocks/shell/sidebar-nav.tsx`, `src/lib/chats.ts`,
`src/lib/sessions.ts`.

**Done when.** Finding a thread from three weeks ago takes one query, and no filter
can hide every thread without saying why.

## D2 — Pinned section and reordering

**Priority:** P1 · **Decision:** no

**Now.** Pinned threads sort to the top within the list. Pinning is an action in
the context menu. There is no pinned section, no drag reorder, and no unpin-by-drag.

**Reference.** A pinned section with its own order, drag to reorder, and release
outside to unpin.

**Build.** Add a pinned group above the normal list, drag to reorder within it, and
a clear way to unpin. Keep the existing “pinned first” ordering inside the normal
list only as a fallback if the group is collapsed.

**States.** No pins · one pin · many pins · drag over pin area · drag outside ·
narrow.

**Files.** `src/blocks/shell/sidebar-nav.tsx`, `src/lib/chats.ts`,
`src/lib/sessions.ts`.

**Done when.** The user’s pin order survives a reload and dragging a pin out of the
section unpins it.

## D3 — Project grouping

**Priority:** P1 · **Decision:** no

**Now.** Code groups sessions by folder with a “No folder” group. The project name
comes from the recents list where possible. Groups are not collapsible and cannot be
acted on.

**Reference.** Folder groups with counts, collapse, and create-in-folder.

**Build.** Make groups collapsible and persist the collapsed set per side. Add a
group action menu: new session in this project, open project page, reveal folder.
Show the count. Keep “No folder” last. Do not create a group for a project with no
sessions unless the Projects page asks for it.

**States.** No groups · one group · many · collapsed · empty project · no folder ·
folder renamed/missing.

**Files.** `src/blocks/shell/sidebar-nav.tsx`, `src/lib/workspace.ts`.

**Done when.** A user can fold a project they are not working in, and the folded
state survives a reload.

## D4 — Archived destination

**Priority:** P0 · **Decision:** no

**Now.** “Archived” is a toggle in the nav that swaps the thread list for archived
threads. Archiving is available in the context menu and an archived thread cannot
be opened in the composer (it shows an unarchive lock). There is no page that
explains what archiving does, and no bulk restore/delete.

**Reference.** Archived workspaces are a separate section in the sidebar, kept
distinct from active work rather than folded into the normal list.

**Build.** Make Archived a real destination, not a toggle state that can be
confused with a mode. It lists both sides with a filter, restore, delete, and a
clear “archiving keeps the thread but removes it from the list” explanation. Keep a
fast toggle in the rail if useful, but the page is the source of truth.

**States.** Empty archive · one side only · restore · delete confirm · running
thread (cannot archive until stopped).

**Files.** `src/blocks/shell/sidebar-nav.tsx`, `src/blocks/shell/nav-page.tsx`,
a new `src/blocks/shell/pages/archived-page.tsx`.

**Done when.** Archiving is reversible from one obvious place, and the rail cannot
show a state that contradicts the archive page.

## D5 — Thread context menu completion

**Priority:** P1 · **Decision:** partly (move to project)

**Now.** Chat has pin, rename, mark unread, archive. Code adds fork and move-to for
sessions attached to a repository. Archive is blocked while running. Move to project
is disabled because projects are often empty.

**Reference.** A workspace action menu with pin, rename, archive, fork, move, and
project actions.

**Build.** Audit every row for truthfulness. Enable move-to when at least one
project exists; otherwise hide it rather than show a dead item. Add a confirmation
for destructive actions. Keep archive blocked while running with the reason in the
label. Add “Open in new pane” and “Copy link/id” if the surfaces exist.

**States.** No projects · one project · running · archived · multiple selection (if
added).

**Files.** `src/blocks/shell/thread-context-menu.tsx`,
`src/lib/chats.ts`, `src/lib/sessions.ts`.

**Done when.** No context-menu row is enabled unless it can complete, and every
disabled row says why on hover.

## D6 — Unread, mute, and notification semantics

**Priority:** P1 · **Decision:** no

**Now.** Rows show unread and muted marks; running has a pulse dot; notifications
have completion, in-front, and preview preferences. The relationship between unread,
opening a thread, and a notification is not documented as one rule.

**Reference.** Unread state, mute, and notification preferences are consistent
across the sidebar and the OS.

**Build.** Define one read model: opening a thread marks it read when it is focused
and visible; a background reply sets unread; mute suppresses notifications but not
the unread mark; “mark unread” is reversible. Make the rail badge show one thing at
a time (running, unread, or time). Verify OS notification clicks focus the right
thread.

**States.** Unread · read · muted · running · notification denied · app unfocused ·
archived.

**Files.** `src/blocks/shell/sidebar-nav.tsx`, `src/lib/notifications.ts`,
`src/lib/chats.ts`, `src/lib/sessions.ts`.

**Done when.** The badge, the notification, and the read state never disagree.

## D7 — Row density, truncation, and narrow rail

**Priority:** P2 · **Decision:** no

**Now.** Rows are 28px, 13px type, with pin/mute/status marks, a timestamp badge,
and a title that truncates. The rail minimum is 200px and maximum 440px.

**Reference.** Compact rows with clear selected/unselected states and a search slot.

**Build.** Check the row at 200px with a pin, mute, status dot, long title, and
timestamp. Ensure the timestamp does not cover the title, the status dot is not
mistaken for unread, and the focus ring is visible. Add a density preference only
if it solves a measured problem.

**States.** Minimum width · maximum width · long title · all marks · focus ·
selected · disabled destination.

**Files.** `src/blocks/shell/sidebar-nav.tsx`, `src/blocks/shell/shell.tsx`.

**Done when.** At 200px every row is still readable and no mark is clipped.

## D8 — New thread and draft row

**Priority:** P2 · **Decision:** no

**Now.** “New” clears the surface and opens a fresh composer; the rail does not show
a draft row. The reference shows a draft workspace title derived from the first
message.

**Reference.** A draft row in the sidebar that becomes the session when sent.

**Build.** Decide whether a draft should appear in the rail. If yes, show one draft
per side with the derived title and a discard action; if no, keep the current
behaviour and do not add a row that cannot be reopened.

**States.** No draft · draft with text · discarded · sent.

**Files.** `src/blocks/shell/sidebar-nav.tsx`,
`src/blocks/prompt-input/prompt-block.tsx`.

**Done when.** A draft is either recoverable or visibly not a thread; it is never a
ghost row.

## D9 — Rail keyboard navigation and drag parity

**Priority:** P2 · **Decision:** no

**Now.** Rows are buttons; the rail is reachable by Tab. Arrow-key navigation
between rows, Home/End, and type-ahead are not implemented. Dragging a thread into a
pane works for accepted targets.

**Reference.** A keyboard-navigable sidebar with a clear focus model.

**Build.** Add roving focus or arrow navigation, Home/End, Enter to open, Shift+Enter
or a menu for “open beside”, and a visible focus ring that does not depend on hover.
Keep drag as an enhancement.

**States.** Focus · selected · running · menu open · drag.

**Files.** `src/blocks/shell/sidebar-nav.tsx`.

**Done when.** The rail can be used without a pointer, and focus never disappears
after a menu closes.

---

# Workstream E — Pages

The pages are real components with local storage. None of them is connected to the
work they describe. Each item below is “make the page true or remove it”.

## E1 — Projects page

**Priority:** P1 · **Decision:** no

**Now.** Lists granted folders with session counts, add/remove, missing-folder
state, and links to sessions. No project detail, branch, settings, or actions.

**Reference.** Projects are first-class: repo, branch, worktrees, sessions, settings.

**Build.** Add a project detail view: path, branch, session list, default branch,
per-project instructions, ignore rules, and actions (new session, open terminal,
reveal folder, relink). Keep the list card for scanning. Do not show a branch for a
non-git folder.

**States.** No projects · loading · load error · missing folder · relink · no
sessions · many sessions.

**Files.** `src/blocks/shell/pages/projects-page.tsx`, `src/lib/workspace.ts`,
`src/blocks/shell/nav-page.tsx`.

**Done when.** A project’s page answers where it is, what it is, and what has run
against it, without leaving the app.

## E2 — Artifacts

**Priority:** P2 · **Decision:** yes

**Now.** Local CRUD for notes/code snippets per side, with search, copy, delete,
and a textarea. The content is not connected to a conversation.

**Reference.** No direct Artifacts page; artifacts in chat products are outputs
saved from a conversation.

**Build.** Decide what an artifact is here. Recommended: a saved output from a
turn, with source turn, type, title, rendered preview, copy/export, and a link back
to the conversation. Remove the free-floating “new artifact” if it is only a note
app; the Customize/notes surface should own that.

**States.** Empty · search no match · selected · unsaved · deleted · source turn
missing.

**Files.** `src/blocks/shell/pages/artifacts-page.tsx`,
`src/lib/chats.ts`, `src/lib/sessions.ts`.

**Done when.** Every artifact can name where it came from, and deleting one does not
break the conversation that produced it.

## E3 — Routines

**Priority:** P2 · **Decision:** yes

**Now.** Local definitions with name, trigger text, instructions, delete. Nothing
runs.

**Reference.** Recurring agent runs with schedules, run history, logs, and a
workspace per run.

**Build.** Define the execution model first: scheduler, run owner, workspace,
permissions, and retention. Then add enable/disable, schedule editor, manual run,
run history with status/logs, and a clear “not running” state until the scheduler
exists. Merge or differentiate from Scheduled (E4) before building both.

**States.** No routines · draft · enabled · running · failed · disabled · scheduler
offline.

**Files.** `src/blocks/shell/pages/routines-page.tsx`, `server/*`,
`src-tauri/*`.

**Done when.** A routine either runs on its schedule with visible history or is
plainly a saved template that does not run.

## E4 — Scheduled

**Priority:** P2 · **Decision:** yes

**Now.** Local definitions with name, cadence text, prompt, enable switch. No timer
runs.

**Reference.** Routines own scheduled runs; the reference does not have a separate
“Scheduled” destination.

**Build.** Decide whether Scheduled is a view of Routines or a separate feature.
If it is a view, remove the duplicate model and show the next run, timezone, pause,
and history. If it is separate, say what it schedules that Routines do not. Do not
ship two pages that both say “not connected”.

**States.** No schedules · enabled · paused · next run known/unknown · missed run ·
timezone changed.

**Files.** `src/blocks/shell/pages/scheduled-page.tsx`,
`src/blocks/shell/pages/routines-page.tsx`.

**Done when.** There is one schedule model and one place to see what will run next.

## E5 — Customize

**Priority:** P1 · **Decision:** no

**Now.** Stores Chat and Code instructions locally and links to appearance and
providers. The instructions are never read by the composer or server.

**Reference.** Global/project agent configuration, rules, skills, and provider
settings.

**Build.** Wire the instructions into the request (server-side, alongside the
system prompt) or label them as a draft that is not used. Recommended: a scoped
instruction model with global and per-project values, a preview of the effective
prompt, and a reset. Then add the sections the settings card lists (skills,
connectors, plugins) here or in settings, not both.

**States.** Empty · saved · unsaved · scope conflict · reset.

**Files.** `src/blocks/shell/pages/customize-page.tsx`, `server/system.ts`,
`src/lib/prefs.ts`.

**Done when.** A user can write an instruction, send a message, and see that the
instruction was part of what the model received.

## E6 — Archived page

**Priority:** P0 · **Decision:** no · **Depends on:** D4

**Now.** No page; the rail toggle is the only access.

**Reference.** An archived section distinct from active work, with a way back out.

**Build.** Implement the page described in D4; link it from the rail and the account
menu. The rail toggle may remain as a shortcut.

**States.** Same as D4.

**Files.** new `src/blocks/shell/pages/archived-page.tsx`,
`src/blocks/shell/nav-page.tsx`, `src/blocks/shell/sidebar-nav.tsx`.

**Done when.** An archived thread can be found, read, restored, or deleted without
guessing which toggle shows it.

## E7 — Page framework consistency

**Priority:** P2 · **Decision:** no

**Now.** `PageShell` gives every page the same max-width, padding, heading, badge,
and actions. Projects and Artifacts use cards; Routines/Scheduled use stacked forms.
Empty states differ in size and copy.

**Reference.** Shared page primitives with consistent empty states and headers.

**Build.** Standardise: page title + one-line description, one primary action, a
consistent empty-state card, a consistent error banner, and a consistent “not
connected” notice. Add a loading skeleton for async pages. Make the max width a
deliberate choice per page (reading vs forms).

**States.** Wide · narrow · loading · empty · error · many items.

**Files.** `src/blocks/shell/pages/page-shell.tsx`, all page files.

**Done when.** The five pages look like one product and every one has the same four
states.

---

# Workstream F — Settings

The settings card is well built: searchable nav, wide/tall shapes, focus handling,
and real appearance/privacy/key/provider sections. The gap is that most rows open
onto “Nothing here yet”.

## F1 — Navigation, search, and deep links

**Priority:** P1 · **Decision:** no

**Now.** Search filters section labels only. Opened at a named section from the
account menu, palette, or a page. Reopening resets to General.

**Reference.** A settings dialog with sections, search, and deep links from actions.

**Build.** Search setting rows and values, not only section names. Keep the last
section while the card is open; reset only on close if that is still the decision.
Add a stable deep link for every section and a “copy diagnostics” row. Ensure the
narrow tab strip and the wide column always list the same entries.

**States.** No match · one group · deep link to an empty section · narrow/large
text.

**Files.** `src/blocks/shell/settings-dialog.tsx`,
`src/blocks/shell/settings-sections.ts`.

**Done when.** Typing a setting name finds the row, and every open-settings caller
lands on a section that exists.

## F2 — General: appearance, language, motion, density

**Priority:** P1 · **Decision:** partly (language)

**Now.** Theme (system/light/dark), palette, font, and notification controls are
real. There is no language, motion, density, or default-side preference.

**Reference.** Theme, language, and editor preferences.

**Build.** Add language only when translations exist. Add motion (system/reduced/
full) and density if they solve a real need. Add “default surface” (Chat/Code) and
“restore last thread” as explicit preferences rather than hidden behaviour.

**States.** System theme · custom palette · reduced motion · unsupported language.

**Files.** `src/blocks/shell/settings-general.tsx`, `src/lib/theme.ts`,
`src/lib/prefs.ts`.

**Done when.** Every appearance control changes the app immediately and survives a
reload.

## F3 — Account

**Priority:** P2 · **Decision:** yes

**Now.** No account system. The section says nothing is behind it.

**Reference.** Account, plan, and sign-out.

**Build.** Either build local-only identity (name, avatar, data folder) or remove
the section until accounts exist. Do not show a fake signed-in state or a plan.

**States.** Local-only · signed in · signed out · offline.

**Files.** `src/blocks/shell/settings-dialog.tsx`,
`src/blocks/shell/sidebar-account.tsx`.

**Done when.** The account section says what it can actually do.

## F4 — Privacy and data

**Priority:** P1 · **Decision:** no

**Now.** Privacy settings exist. Verify they describe real behaviour: what is sent
to providers, what is stored, retention, and clearing data.

**Reference.** Data controls and diagnostics.

**Build.** Make every privacy claim match the code. Add “where my data lives”,
“export”, “delete”, and “clear cache” with confirmations. Never claim telemetry is
off if a provider request includes it.

**States.** No data · export in progress · delete confirm · failure.

**Files.** `src/blocks/shell/settings-privacy.tsx`, `src/lib/storage.ts`,
`docs/storage.md`.

**Done when.** A user can find and remove their data, and every sentence is true.

## F5 — Billing, capabilities, memory, reflect, time and focus

**Priority:** P2 · **Decision:** yes

**Now.** Five sections with no controls.

**Reference.** Usage/plan, capability browser, memory, insights, and focus modes.

**Build.** For each: build it or remove it. Recommended order: capabilities (read
the model catalogue), time and focus (notifications/quiet hours), memory (only if
there is a memory store), then billing/reflect (only with an account/usage
backend). A section that exists only to say “nothing here” is worse than no section.

**States.** Available · unavailable · empty · loading · error.

**Files.** `src/blocks/shell/settings-sections.ts`, new section components.

**Done when.** The settings nav has no row whose only content is an apology, unless
the row is explicitly marked “not available in this build”.

## F6 — System, extensions, developer

**Priority:** P2 · **Decision:** partly

**Now.** Three empty sections. The app menu already lists troubleshooting commands
that are disabled.

**Reference.** System/editor integration, extensions, and developer diagnostics.

**Build.** System: data folder, logs folder, updates, startup, tray, hardware
acceleration. Developer: feature flags (including `?sample-states=1`), reset
workspace, export logs, copy diagnostics, open devtools. Extensions: only if an
extension model exists.

**States.** Desktop only · browser fallback · unsupported platform · permission
denied.

**Files.** `src/blocks/shell/settings-sections.ts`, `src-tauri/*`,
`src/lib/desktop.ts`.

**Done when.** A support request can be answered from the app: version, platform,
data location, logs, and a diagnostics copy.

## F7 — Skills, connectors, plugins

**Priority:** P2 · **Decision:** yes

**Now.** Three empty sections, grouped under Customize.

**Reference.** Skills, MCP/connectors, and plugins with install/permissions.

**Build.** Decide the model before the UI: what a skill is (prompt fragment? file?),
what a connector is (MCP server?), and what a plugin can do. Then build list,
enable, permissions, and removal. Until then, mark each as “not available” in one
place rather than three empty sections.

**States.** None installed · installed · disabled · permission needed · update
available · error.

**Files.** `src/blocks/shell/settings-sections.ts`, `src/toolkit/*`,
`src-tauri/*`.

**Done when.** A third-party capability cannot be installed without a visible
permission statement.

## F8 — API keys and CLI providers

**Priority:** P0 · **Decision:** no

**Now.** Real: key entry, test, provider catalogue, key status, CLI detection,
install/update/remove, enablement, and OpenCode as a working integration. Missing:
multi-connection support, per-connection models, and a clear “why can’t I send”
path from the composer.

**Reference.** Provider presets, custom base URL, per-session provider/model.

**Build.** Verify the empty, invalid, expired, and rate-limited key states. Add a
“test” result that says what failed (auth vs network vs model). Make the composer’s
missing-key CTA land on the right provider row. Do not add a second connection model
until the product needs one.

**States.** No key · valid · invalid · expired · rate limited · CLI not installed ·
CLI installed but not signed in · recipe unavailable.

**Files.** `src/blocks/shell/settings-keys.tsx`,
`src/blocks/shell/settings-cli-providers.tsx`, `src/lib/providers.ts`,
`src-tauri/src/cli.rs`.

**Done when.** A user can go from “no key” to a working message without reading
documentation, and every failure names the layer that failed.

---

# Workstream G — Menus, palette, and shortcuts

## G1 — Command palette coverage

**Priority:** P1 · **Decision:** no

**Now.** Lists up to 50 conversations on the current side and a fixed set of
commands: new chat, new session, switch side, settings, API keys, privacy, toggle
rail.

**Reference.** A command bar with workspace actions, navigation, and context-aware
commands.

**Build.** Add: open/focus a page, open a pane type, focus a pane, close pane, toggle
maximize, open project, open folder, search settings, show shortcut sheet, toggle
theme, stop the running turn. Group by category, show shortcuts, support recent
commands, and keep the per-side thread scope. Fuzzy-match titles and commands
separately.

**States.** Empty query · no matches · running command · disabled command with
reason · narrow.

**Files.** `src/blocks/shell/command-palette.tsx`,
`src/blocks/workspace/workspace-shortcuts.ts`.

**Done when.** Every app-level action that has a shortcut is also findable by name
in the palette.

## G2 — Application menu

**Priority:** P1 · **Decision:** no

**Now.** Five top-level menus, most rows disabled with “Not built yet”. Only new
chat/session, palette, close window, and exit are live. The menu is a shape, not a
working menu.

**Reference.** A real menu backed by the action system, with enabled/disabled state
computed from context.

**Build.** Either wire the rows that map to real commands (settings, open folder,
undo/redo/cut/copy/paste via the focused control, zoom, full screen, reload,
shortcuts) or remove the rows. Keep the native menu and the in-app menu in sync if
both exist. Do not list troubleshooting commands the app cannot run.

**States.** Desktop · browser (desktop-only rows disabled with reason) · no focus ·
running · no project.

**Files.** `src/blocks/shell/app-menu.tsx`, `src-tauri/src/menu.rs`,
`src/lib/desktop.ts`.

**Done when.** No enabled menu row does nothing, and every disabled row says why.

## G3 — Keyboard shortcut system and sheet

**Priority:** P1 · **Decision:** no

**Now.** Workspace shortcuts are implemented (close pane, terminal, browser, diff,
focus cycle, dictation moved off a collision). Settings and palette have shortcuts.
There is no single registry, no shortcut sheet, and no conflict detection.

**Reference.** Documented shortcuts and a keyboard-shortcuts page.

**Build.** One registry with id, keys per platform, scope, and description. Detect
conflicts at build/test time. Add a shortcut sheet (Help → Keyboard shortcuts and
palette). Show shortcuts in menus and tooltips. Define editor vs global scope so
typing in a textarea does not trigger a pane action.

**States.** Mac/Windows/Linux · input focused · modal open · conflict · user
override (only if added).

**Files.** `src/lib/hotkey.ts`, `src/blocks/workspace/workspace-shortcuts.ts`,
`src/blocks/shell/app-menu.tsx`, new shortcut sheet.

**Done when.** A shortcut cannot be documented twice for two actions, and the sheet
is generated from the same registry the handlers use.

## G4 — Window and tray parity

**Priority:** P2 · **Decision:** no

**Now.** Custom window controls, tray intents for new chat/session, hide/quit, and
window-state persistence. The tray’s pending intent holds one request.

**Reference.** Native window controls and tray/menu parity.

**Build.** Verify every window control at 100/125/150% scaling and on Windows
snap layouts. Make tray and menu entries share one action path. Fix the single
pending-intent slot or document the limitation.

**States.** Maximized · restored · full screen · snapped · tray menu · quit with a
running turn.

**Files.** `src/blocks/shell/window-controls.tsx`, `src-tauri/src/tray.rs`,
`src/blocks/shell/tray-bridge.tsx`.

**Done when.** Window controls hit the same targets as the OS and the tray never
performs a different action from the menu row with the same name.

## G5 — Context menus across surfaces

**Priority:** P2 · **Decision:** no

**Now.** Rail rows have a context menu; panes have a chevron menu; messages and
files do not have context menus. Right-click on a pane, tab, message, or file mostly
does nothing.

**Reference.** Context menus for workspaces, sessions, files, and diffs.

**Build.** Add right-click menus where the object has actions: pane (focus, split,
pop out, close), tab (close, close others, move), message (copy, retry, fork), file
(copy path, open, reveal). Reuse the same action definitions as the buttons.

**States.** One item · multiple tabs · read-only file · running turn.

**Files.** `src/blocks/workspace/pane.tsx`,
`src/blocks/workspace/layout/layout-tree.tsx`,
`src/blocks/prompt-input/prompt-block.tsx`.

**Done when.** Right-clicking an object offers the same actions as its visible
controls, and no menu offers an action that is impossible in that state.

---

# Workstream H — Reference features that need a product decision

These are **not** UI polish. They are product scope. Each is listed so it is not
mistaken for “finish the panes”. None should be scheduled until the decision column
is answered.

| ID | Feature | What the reference does | Tavi today | Decision needed | Rough size |
|---|---|---|---|---|---|
| H1 | Multi-agent | Claude Code, Codex, Gemini, OpenCode, Hermes; per-session agent/model | Provider APIs + one verified CLI recipe (OpenCode) | Which agents, and does an agent replace or sit beside a provider? | Large |
| H2 | Agent teams | Spawn teammates sharing a workspace; lead delegates | None | Is collaboration in scope at all? | Very large |
| H3 | Git worktrees | Optional isolated branch per session | Clone only | Is a session allowed to own a worktree? | Large |
| H4 | Git/PR workflow | Branch, commit, PR create/review/merge | Clone only | Is Tavi a git client or an agent host? | Very large |
| H5 | Inline review comments | Comment on a diff line and send to the agent | None | Does Tavi review code or only show it? | Large |
| H6 | Session cells | Up to four cells, drag a session into one | Arbitrary split/tab tree, six panes | Is the flexible tree better than cells? Keep it. | N/A (keep) |
| H7 | Cloud/SSH | Remote hosts and cloud workspaces | Local only; disabled rows | Is there a hosted backend or remote transport? | Very large |
| H8 | i18n/RTL | Seven languages | English only | Which languages, and when do strings freeze? | Medium |
| H9 | Mobile/web | Responsive phone UI | Desktop-first, responsive-ish | Is a phone surface in scope? | Large |
| H10 | Cloud accounts | Sign-in, sync, billing | None | Is there an account at all? | Very large |
| H11 | Skills/connectors/plugins | Installable capabilities with permissions | Settings rows only | What is the extension model? | Large |
| H12 | Rules hierarchy | Global/project instructions | Customize text, not sent | Global only or per-project too? | Medium |

Notes that apply to all of H:

- A feature is not “UI work” just because the reference draws it. Each row needs a
  backend, a permission model, and a failure story.
- The reference is a coding-agent desktop app; Tavi is a chat/code app with a
  workspace. Copying its IA wholesale would make Tavi worse, not closer.
- The honest position today is already documented in `README.md` and
  `later-on.md`. Keep those lists aligned with this table.

---

# Workstream I — Cross-cutting quality

These items cut across every workstream and should be checked continuously, not
saved for a final pass.

## I1 — Narrow-width matrix

**Priority:** P0 · **Decision:** no

**Now.** The app is usable at desktop sizes. The audit tested 1189×800, 800×600,
and 589×338. Several surfaces still assume a wide window: title bar launchers, the
rail at 200px, settings in the tall shape, page forms, and the composer footer.

**Reference.** A responsive UI down to phone width.

**Build.** Run every surface at 320, 480, 600, 800, 1024, and 1440 wide, with
200/256/440 rail, one/two/three panes, settings open, a long thread, and a diff.
Fix overflow, clipped controls, and unreachable actions. Add a narrow-width smoke
test for the shell and composer.

**States.** All widths, rail open/closed, keyboard open (mobile), zoom 150%.

**Files.** Every shell/workspace/page file; `docs/layout.md`.

**Done when.** No surface has a horizontal page scrollbar and no control is
unreachable at 320px.

## I2 — Accessibility

**Priority:** P0 · **Decision:** no

**Now.** Many controls have labels and focus styles; splitters and tabs have
keyboard support; the workspace exposes focus partially. There has been no
assistive-technology pass.

**Reference.** Keyboard shortcuts and labeled controls, but not a proven a11y
baseline either.

**Build.** Audit with a screen reader and keyboard only: shell landmarks, page
headings, dialog focus trap/restore, menu roving focus, tab semantics, splitter
values, live regions for streaming and notices, contrast in every palette, reduced
motion, and visible focus on every interactive element. Fix the top defects, then
add checks for the invariants.

**States.** Screen reader · keyboard only · 200% zoom · high contrast · reduced
motion · RTL (if H8).

**Files.** shell, workspace, settings, pages, composer.

**Done when.** A keyboard-only user can start a chat, attach a file, send, stop,
open a pane, dock it, and close it without a pointer.

## I3 — Empty, loading, error, and disabled state matrix

**Priority:** P0 · **Decision:** no

**Now.** Pane states and page empty states exist, but coverage is uneven: some
pages have a loading line, some have no error, some controls are disabled with no
reason.

**Reference.** Every panel has all four states.

**Build.** A table of every surface × state, filled in and tested. No spinner
without a label; no empty state without an action; no disabled control without a
reason; no error without a retry or a next step.

**States.** The matrix itself.

**Files.** All UI files; `docs/plan/ui-ux-handoff.md`.

**Done when.** The matrix has no blank cell that a user can reach.

## I4 — Performance

**Priority:** P1 · **Decision:** no

**Now.** The conversation scroller uses anchors; the diff pane renders sample
lines; logs and activity are short. Long threads, large diffs, and log streams are
the risk.

**Reference.** Virtualized conversation and diff rendering, worker pools, and
memoized leaves.

**Build.** Measure: 500-turn thread, 5,000-line diff, 10,000 log lines, two panes
streaming, settings open. Virtualize where needed, memoize leaf rows, avoid
serializing the workspace on every keystroke, and keep typing responsive while a
reply streams.

**States.** Cold start · long thread · large diff · live logs · two streams ·
background pane.

**Files.** conversation scroller, diff pane, logs, `src/lib/workspace-state.ts`.

**Done when.** Typing stays responsive with two streams and a 500-turn thread, and
memory does not grow without bound while a log follows.

## I5 — Persistence, migration, and failure

**Priority:** P1 · **Decision:** no

**Now.** Workspace layout is versioned and validated; chats/sessions are durable;
artifacts/routines/scheduled/customize use local storage; pop-out markers are
checked against native windows. Failure paths are not all visible.

**Reference.** Durable local data with a database and workspace records.

**Build.** Document every key and schema version. Add migrations for layout,
preferences, pages, and pane state. On read failure: keep the old data, show a
recoverable error, and never silently wipe. On quota: tell the user and keep the
in-memory state.

**States.** First run · upgrade · downgrade · corrupt · quota · partial restore.

**Files.** `src/lib/storage.ts`, `src/lib/workspace-state.ts`,
`src/lib/prefs.ts`, `docs/storage.md`.

**Done when.** A version change never loses a thread or a layout without a
recoverable message.

## I6 — Honesty and documentation drift

**Priority:** P0 · **Decision:** no

**Now.** Some documentation is stale: `README.md` still says the rail destinations
“do not exist” although the pages are implemented; the handoff note says sample
panes are labelled, which is true, but the sample content is still the default for
eleven panes. The plan tracker and the code have drifted in places.

**Reference.** Not applicable; this is about Tavi telling the truth.

**Build.** Sweep `README.md` → Known limitations, `docs/plan/ui-ux-handoff.md`,
`docs/plan/orchestrator-tasklist.md`, and this file against the code. Update the
known-limitations list whenever a pane becomes real. Remove “Soon” rows that have
no owner.

**States.** Not applicable.

**Files.** `README.md`, `docs/plan/ui-ux-handoff.md`,
`docs/plan/orchestrator-tasklist.md`, this file.

**Done when.** A reader cannot find a sentence in the docs that the app contradicts.

## I7 — Theme, motion, and icons

**Priority:** P2 · **Decision:** no

**Now.** Themes, palettes, fonts, and reduced motion are supported. Some surfaces
still use one-off radii/shadows; icons are Lucide (the rule is in `AGENTS.md`).

**Reference.** A token-based design system.

**Build.** Audit every new surface in every palette: pane radii, hover states,
focus rings, destructive colors, status colors. Use motion tokens and respect
reduced motion. No new Tabler icons. Keep the flat pane language; do not add cards
or shadows inside a pane.

**States.** Light · dark · system · every palette · reduced motion · high contrast.

**Files.** `src/index.css`, theme files, all UI files.

**Done when.** A new component can be built from existing tokens without a new
hex value or radius.

## I8 — Test and QA coverage

**Priority:** P1 · **Decision:** no

**Now.** The suite covers state transitions and source contracts; the audit added
behavioral tests. There is no visual regression, no automated narrow-width check,
and no end-to-end run of the desktop shell.

**Reference.** Vitest, Rust tests, and browser testing docs.

**Build.** Add: store tests for every dock/focus/close transition; render tests for
narrow diff and composer; a screenshot smoke for the shell at three widths; a
manual QA script for native pop-out, drag, provider streaming, and tray. Report
`typecheck`, `test`, and `build` for every slice.

**States.** CI · local · desktop · browser.

**Files.** `src/lib/*.test.ts`, `src/blocks/workspace/*.test.ts`,
`docs/plan/ui-ux-handoff.md`.

**Done when.** A regression in dock/focus/narrow layout fails a test rather than
being found by hand.

---

# 5. Suggested sequencing

| Milestone | Goal | Items | Exit criteria |
|---|---|---|---|
| **M0 — Truth** | Make the current surfaces honest before adding more | I1, I2, I3, I6, C0, D4/E6, A5 verify | Every reachable surface has its states; docs match; pop-out is proven |
| **M1 — Session** | The daily loop is complete | B1–B4, B7, B9, B10, B13, A7 (A2 done) | A user can write, attach, send, stop, retry, edit, and recover without leaving the pane |
| **M2 — Chrome** | Settle the workspace chrome and narrow behaviour | A3, A4, A6, A8, A9, A10, A11, A12 (A1/A2 done; keep them verified) | No pane hides an action at 240px; layout restores safely; the close contract is explicit |
| **M3 — Real panes** | One pane at a time, honest until wired | C1, C2, C5, C11, C12, then C3/C4/C6/C7 | Diff and Terminal are real; files open; logs stream; no pane is a dead sample |
| **M4 — Index** | The rail and pages scale | D1, D2, D3, D5, D6, E1, E3/E4, E5, E7 | Search works; archive is real; projects have detail; instructions are sent |
| **M5 — Settings/commands** | No empty rows, no dead menu items | F1–F8, G1–G5 | Every settings row does something or says it is unavailable; palette covers actions |
| **M6 — Decisions** | Only what the user chooses | H1–H12 | Each accepted feature has a design note; each rejected one is removed from the roadmap |

Dependencies worth stating explicitly:

- C1 (terminal surface) depends on the existing PTY, not on C2.
- C2 (diff) depends on a git service; C6 (write) depends on a write-safety decision.
- C12 (cross-pane linking) should land with the first two real panes, not after all
  of them.
- E3/E4 must be decided together; building both as separate local stores guarantees
  a merge later.
- H4 depends on H3; H5 depends on C2; H10 blocks nothing and should stay out until
  the local app is finished.

---

# 6. QA matrix

Run this after each milestone. The existing audit’s matrix still applies; this is
the expanded version.

1. **First run.** No data, no key, rail closed. The landing explains what to do. No
   empty pane, no sample row, no fake metric.
2. **No key.** Send is refused with a reason and a path to the key settings. The
   model catalogue is not silently replaced.
3. **New chat / new session.** The pane shows a pane-sized start state, not the root
   landing. The first message binds it. Reload reopens the thread.
4. **Long thread.** 500 turns, streaming at the bottom, scrolled up, new message
   while away, stop, retry, edit. Scroll position and focus survive.
5. **Attachments.** Text, image with a capable model, image with an incapable model,
   oversized, unsupported, paste, drag, remove, read error.
6. **Two panes streaming.** Same session in two views is refused with a reason;
   different sessions stream independently; stop from the rail stops both views.
7. **Docking.** Centre, each edge, tab in another group, session on a tab strip,
   empty workspace, invalid target, Escape. The moved pane is visible and focused.
8. **Narrow.** 320, 480, 600, 800 with the rail at 200 and 440, settings open,
   composer with attachments, diff at 240/300/400, one/two/three panes.
9. **Pop-out.** Stream, idle, approval wait, OS close, dock back to original, dock
   to another target, quit with a pop-out open.
10. **Pages.** Projects add/remove/relink/missing; Artifacts source/delete; Routines
    and Scheduled definitions and the honest “not running” state; Customize text
    either sent or labelled unused.
11. **Settings.** Every row: does it do something or say it is unavailable? Search
    finds rows. Deep links land. Narrow tabs scroll.
12. **Keyboard and screen reader.** Start, attach, send, stop, open pane, dock,
    close, settings, palette, rail navigation. Focus is never lost.
13. **Recovery.** Corrupt layout, corrupt page storage, quota full, provider 401,
    provider 429, network offline, app quit mid-reply.
14. **Docs.** `README.md` limitations, handoff note, and this backlog agree with the
    app.

Report `bun run typecheck`, `bun run test`, and `bun run build` for every slice.

---

# 7. Open decisions

| Decision | Why it blocks work | Where it is recorded now |
|---|---|---|
| ~~Chrome rework: in-pane launchers vs caption-bar launchers; rail drag handle~~ | resolved (A1): launchers stay at the top of the session; rail rows were already draggable | `orchestrator-tasklist.md` Phase 1, this document A1 |
| Pane cap: six, four, or responsive | A12, drag/drop messaging, narrow layouts | this document |
| Maximize persistence | A6 and layout restore behaviour | audit WS-20, this document |
| Archive model: toggle vs page | D4, E6, README | this document |
| Routines vs Scheduled: one model or two | E3, E4 | this document |
| File writes: does Tavi write files? | C6, B11, B12, H5 | `later-on.md` §8.8 |
| Diff source: working tree only or branches/history? | C2, H3, H4 | this document |
| Real browser: webview, iframe, or external? | C3, C4 | this document |
| Dictation: local transcription or Web Speech? | B6 | `later-on.md` §4c |
| Accounts/cloud: in scope or not? | H7, H10, F3, F5 | `Plan_master.md` |
| Agent support: provider-only or CLI agents too? | H1, H2, B7 | `later-on.md` §0 |
| i18n: which languages and when? | F2, H8, all strings | this document |
| Mobile/web parity: is a phone surface in scope? | I1, H9 | this document |

A decision is not done until it is written in one of those places and the items it
blocks say so.

---

# 8. What not to change

These are already right and should not be “improved” while the backlog is open:

- The workspace is the content region; there is no Workspace rail row, and the
  root landing is the zero-pane state.
- No separate full-width workspace toolbar.
- Panes are flat: no card, radius, or shadow inside the pane; hairline separators;
  32px header; content clips and scrolls independently.
- One action, one visible place. Do not nest pane actions under the views menu, and
  do not show two close controls in one header.
- No invented data, no hidden fallbacks, no default model.
- The key lives in the credential store, then `.env.local` in development only.
- Lucide icons, named `<Thing>Icon`.

---

# 9. File map

Current locations the work will touch:

| Area | Files |
|---|---|
| Shell and caption | `src/blocks/shell/shell.tsx`, `src/blocks/shell/title-bar.tsx`, `src/blocks/shell/window-controls.tsx`, `src/blocks/shell/app-menu.tsx` |
| Rail | `src/blocks/shell/sidebar-nav.tsx`, `src/blocks/shell/thread-context-menu.tsx`, `src/blocks/shell/rail-thread.ts` |
| Pages | `src/blocks/shell/pages/*.tsx`, `src/blocks/shell/nav-page.tsx` |
| Settings | `src/blocks/shell/settings-dialog.tsx`, `src/blocks/shell/settings-sections.ts`, `src/blocks/shell/settings-*.tsx` |
| Workspace | `src/lib/workspace-state.ts`, `src/blocks/workspace/workspace-layout.tsx`, `layout/layout-tree.tsx`, `pane.tsx`, `pane-registry.tsx`, `pane-types.ts`, `pane-window.tsx`, `workspace-shortcuts.ts` |
| Panes | `src/blocks/workspace/panes/*`, `pane-states.tsx` |
| Composer | `src/blocks/prompt-input/prompt-block.tsx`, `prompt-input.tsx`, `prompt-controls.tsx`, `tool-activity.tsx` |
| Conversation/data | `src/lib/conversation.ts`, `src/lib/chats.ts`, `src/lib/sessions.ts`, `src/lib/workspace.ts`, `src/lib/storage.ts`, `src/lib/prefs.ts` |
| Providers/desktop | `src/lib/providers.ts`, `src/lib/desktop.ts`, `server/main.ts`, `server/system.ts`, `src-tauri/src/*` |
| Tests | `src/lib/*.test.ts`, `src/blocks/workspace/*.test.ts`, `src/lib/plan-bookkeeping.test.ts` |

New modules this backlog implies (names are suggestions, not commitments):

- `src/blocks/workspace/panes/terminal-pane.tsx`
- `src/blocks/workspace/panes/file-explorer-pane.tsx`
- `src/blocks/workspace/panes/file-editor-pane.tsx`
- `src/blocks/workspace/panes/logs-pane.tsx`
- `src/blocks/shell/pages/archived-page.tsx`
- `src/blocks/shell/shortcut-sheet.tsx`
- `src/lib/pane-actions.ts` (if the action registry is extracted)
- `src/lib/git.ts` (or a server/Rust client, depending on C2’s decision)

---

# 10. Definition of done for the backlog

The UI/UX backlog is done when:

- every pane is either connected to a real service or visibly labelled unavailable,
  and no sample is the default for a shipped pane;
- every page either does the thing it names or is removed;
- every settings row has a control or an explicit “not available in this build”;
- every enabled control does something, and every disabled one says why;
- the app is usable by keyboard and screen reader at 320–1440px;
- a corrupt layout or failed provider request is recoverable without losing a
  thread;
- `README.md`, `docs/plan/ui-ux-handoff.md`, and this file agree with the code; and
- the reference features that remain are the ones the user chose, recorded with a
  design note, not accidental gaps.

