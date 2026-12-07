import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const SRC = join(import.meta.dirname, "..")
const read = (...parts: string[]) => readFileSync(join(SRC, ...parts), "utf8")
const pane = read("blocks", "workspace", "pane.tsx")

test("the full pane header is draggable and interactive controls opt out", () => {
  assert.match(pane, /data-slot="pane-header"[\s\S]*?draggable=\{Boolean\(id\)\}/)
  assert.match(pane, /data-drag-handle=""/)
  assert.match(pane, /closest\("button, input, textarea, select, a, \[role='menuitem'\]"\)/)
})

test("the header is fixed height and carries icon, title and context", () => {
  assert.match(pane, /data-slot="pane-header"[\s\S]*?h-8/)
  assert.ok(pane.includes("Icon"))
  assert.ok(pane.includes("{title}"))
  assert.ok(pane.includes("{context ?"))
})

test("the title bar blends into the card while keeping focused text contrast and compact view actions", () => {
  assert.match(pane, /data-slot="pane-header"[\s\S]*?bg-transparent/)
  assert.ok(pane.includes('active ? "text-foreground"'))
  assert.ok(pane.includes("<ViewsPicker"))
})

test("a pane in its own window offers a truthful dock back instead of close", () => {
  assert.ok(pane.includes('tooltip="Dock back to workspace"'))
  assert.ok(pane.includes("Dock back to workspace"))
  assert.ok(pane.includes("{onDockBack ? ("))
  assert.ok(pane.includes("{onClose ? ("))
})

test("interacting with a header focuses its pane before acting", () => {
  assert.match(
    pane,
    /onPointerDownCapture=\{\(event\) => \{[\s\S]*?onFocus\?\.\(\)/,
    "a header control should focus the pane it belongs to",
  )
  assert.match(
    pane,
    /onFocusCapture=\{[\s\S]*?\[data-slot='pane-header'\]/,
    "keyboard focus in the header should focus the pane too",
  )
})

test("narrow panes move common view actions to the overflow list", () => {
  const views = read("blocks", "workspace", "views-picker.tsx")
  const budget = read("blocks", "workspace", "launcher-budget.ts")
  assert.ok(pane.includes("paneHeaderLayout(pane.getBoundingClientRect().width"))
  assert.ok(pane.includes("visible={header.launchers}"))
  assert.ok(views.includes("QUICK_LAUNCHERS.slice(0, visible)"))
  assert.ok(budget.includes("export function paneHeaderLayout"))
  assert.ok(views.includes('aria-label="More views"'))
})

test("pop-out folds into the chevron at the compact width instead of vanishing", () => {
  assert.ok(pane.includes("const popOutInHeader = Boolean(onPopOut) && popOutAvailable === true"))
  assert.ok(pane.includes("const showPopOut = popOutInHeader && !header.compact"))
  assert.ok(pane.includes("popOutInMenu={!showPopOut}"))
  // In the browser build there is no pop-out at all; the menu item says so
  // rather than the control disappearing without a word.
  assert.ok(pane.includes('"Pop out unavailable"'))
})

test("every header control has an accessible name", () => {
  // Icon-only buttons take their name from the tooltip that travels with them.
  for (const tooltip of [
    "Restore pane",
    "Pop out into its own window",
    "Dock back to workspace",
    "Close",
  ]) {
    assert.ok(pane.includes(`tooltip="${tooltip}"`), `missing accessible name for ${tooltip}`)
  }
  assert.ok(pane.includes('aria-label="Pane menu"'))
  assert.ok(read("blocks", "workspace", "views-picker.tsx").includes('aria-label="More views"'))
})

test("header controls appear in the order they are tabbed through", () => {
  const order = [
    "maximized && onMaximize",
    "<ViewsPicker className=",
    "showPopOut ?",
    "<PaneMenu",
    "onDockBack ?",
    "onClose ?",
  ]
  const positions = order.map((marker) => pane.indexOf(marker))
  for (let index = 0; index < positions.length; index += 1) {
    assert.ok(positions[index] >= 0, `missing control: ${order[index]}`)
    if (index > 0) {
      assert.ok(
        positions[index] > positions[index - 1],
        `${order[index]} is drawn before ${order[index - 1]} but should follow it`,
      )
    }
  }
})

test("the chevron's menu prints a shortcut where one exists", () => {
  assert.ok(pane.includes("<DropdownMenuShortcut>{formatHotkey(WORKSPACE_SHORTCUTS.closePane, apple)}</DropdownMenuShortcut>"))
})

test("a long context label shrinks instead of overlapping the controls", () => {
  assert.match(pane, /context \? \([\s\S]*?className="min-w-0 truncate/)
})
