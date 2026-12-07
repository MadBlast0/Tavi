import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const root = join(import.meta.dirname, "..")
const read = (...parts: string[]) => readFileSync(join(root, ...parts), "utf8")
const source = read("blocks", "workspace", "views-picker.tsx")
const budget = read("blocks", "workspace", "launcher-budget.ts")
const pane = read("blocks", "workspace", "pane.tsx")
const layout = read("blocks", "workspace", "workspace-layout.tsx")
const titleBar = read("blocks", "shell", "title-bar.tsx")

test("the common tool launchers live at the top of the session", () => {
  assert.match(budget, /QUICK_LAUNCHERS = \["terminal", "diff", "browser", "file-explorer"\]/)
  assert.match(source, /id === "file-explorer" \? "Files"/)
  assert.match(source, /\{viewLabel\(type\.id\)\}/)
  assert.match(source, /tooltip=\{label\}/)
  assert.match(pane, /<ViewsPicker className="flex items-center gap-0\.5"/)
  assert.match(pane, /showViewActions\?: boolean/)
})

test("the window caption carries no view launchers", () => {
  assert.doesNotMatch(titleBar, /ViewsPicker/)
  assert.doesNotMatch(titleBar, /openSessionTool/)
})

test("additional views use a short icon-and-name overflow menu", () => {
  assert.match(source, /<DropdownMenuContent align="end" className="w-48"/)
  assert.match(source, /<type\.icon \/>/)
  assert.match(source, /<span>\{viewLabel\(type\.id\)\}<\/span>/)
  assert.doesNotMatch(source, /type\.description/)
  assert.doesNotMatch(source, /Conversations|Development|Activity/)
})

test("launchers that do not fit move into the overflow menu one at a time", () => {
  assert.match(pane, /paneHeaderLayout\(pane\.getBoundingClientRect\(\)\.width/)
  assert.match(pane, /visible=\{header\.launchers\}/)
  assert.match(source, /QUICK_LAUNCHERS\.slice\(0, visible\)/)
  assert.match(budget, /export function paneHeaderLayout/)
  assert.match(budget, /export function visibleLauncherCount/)
  assert.doesNotMatch(source, /@max-\[280px\]/, "the bar no longer disappears whole at one breakpoint")
})

test("the pane measures its header once and the launcher row only draws", () => {
  assert.match(pane, /new ResizeObserver\(measure\)/)
  assert.doesNotMatch(source, /ResizeObserver/, "the launcher row must not measure the pane a second time")
  assert.doesNotMatch(source, /useState/, "the row holds no width of its own")
  assert.match(source, /visible: number/)
})

test("the overflow menu still lists a launcher that did not fit, in header order", () => {
  assert.match(source, /const displaced = QUICK_LAUNCHERS\.filter/)
  assert.match(source, /\.\.\.displaced\.map\(\(id\) => PANE_TYPES\.find/)
})

test("the compact menu preserves the pane cap and excludes conversation creation", () => {
  assert.match(source, /MAX_VISIBLE_PANES/)
  assert.match(source, /Close a view to make room/)
  assert.match(source, /type\.id !== "chat" &&/)
  assert.match(source, /type\.id !== "code-session" &&/)
  assert.match(source, /addPane\(id, \{ anchorPaneId: paneId \}\)/)
})

test("a view added from a header anchors beside the pane that owns it", () => {
  assert.match(pane, /<ViewsPicker className="flex items-center gap-0\.5" paneId=\{id\}/)
  assert.match(source, /export function ViewsPicker\(\{/)
  assert.match(source, /paneId\?: PaneInstanceId/)
})

test("the workspace has no separate view-count and layout toolbar", () => {
  assert.doesNotMatch(layout, /of \{MAX_VISIBLE_PANES\} views/)
  assert.doesNotMatch(layout, />Layout<\/DropdownMenuTrigger>/)
  assert.doesNotMatch(layout, />Move view<\/PopoverTrigger>/)
  assert.doesNotMatch(layout, /<ViewsPicker \/>/)
})
