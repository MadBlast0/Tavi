import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const SRC = join(import.meta.dirname, "..", "..")
const read = (...parts: string[]) =>
  readFileSync(join(SRC, ...parts), "utf8").replace(/\r\n/g, "\n")

test("pane headers omit the visible six-dot grip icon while remaining draggable", () => {
  const pane = read("blocks", "workspace", "pane.tsx")
  assert.ok(!pane.includes("GripVerticalIcon"), "pane header should not render a visible six-dot grip icon")
  assert.ok(pane.includes("draggable={Boolean(id)}"), "pane header should remain draggable")
  assert.ok(pane.includes("onMoveBeside"), "pane menu should support keyboard-accessible edge rearrangement")
})

test("single-session New and thread opens do not wrap an empty workspace in a pane strip", () => {
  const block = read("blocks", "prompt-input", "prompt-block.tsx")
  const resetStart = block.indexOf("const reset = (side: Side = variant) => {")
  const resetSlice = block.slice(resetStart, resetStart + 1200)
  assert.ok(
    resetSlice.includes("if (current.panes.length > 0)"),
    "reset should only target panes when a multi-pane workspace is already active",
  )
})

test("sidebar navigation enables mode-aware work-area pages", () => {
  const nav = read("blocks", "shell", "sidebar-nav.tsx")
  assert.ok(!nav.includes("why: \"Not built yet"), "all sidebar destinations should be enabled")
  assert.ok(!nav.includes("why: \"No projects in this mode yet"), "Projects should be enabled")

  const shell = read("blocks", "shell", "shell.tsx")
  for (const component of [
    "<ProjectsPage />",
    "<ArtifactsPage />",
    "<ScheduledPage />",
    "<RoutinesPage />",
    "<CustomizePage />",
  ]) {
    assert.ok(shell.includes(component), `WorkArea should render ${component}`)
  }
})
