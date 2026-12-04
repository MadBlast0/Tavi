import { test } from "node:test"
import assert from "node:assert/strict"
import {
  getSessionDock,
  getSessionDockStore,
  openSessionTool,
  setSessionDockWidth,
} from "./session-dock.ts"

test("each session has an isolated 3x2 dockable tool workspace", () => {
  assert.equal(openSessionTool("s-alpha", "terminal"), true)
  assert.equal(openSessionTool("s-alpha", "diff"), true)
  assert.equal(openSessionTool("s-beta", "browser"), true)

  const alpha = getSessionDock("s-alpha")
  const beta = getSessionDock("s-beta")
  assert.equal(alpha.panes.length, 2)
  assert.deepEqual(alpha.panes.map((p) => p.type), ["terminal", "diff"])
  assert.equal(alpha.layout?.kind, "split")

  assert.equal(beta.panes.length, 1)
  assert.deepEqual(beta.panes.map((p) => p.type), ["browser"])

  const alphaStore = getSessionDockStore("s-alpha")
  alphaStore.removePane(alpha.panes[0].id)
  assert.equal(getSessionDock("s-alpha").panes.length, 1)
  assert.equal(getSessionDock("s-beta").panes.length, 1)

  setSessionDockWidth("s-beta", 90)
  assert.equal(getSessionDock("s-beta").widthPercent, 70)

  // Clean up
  for (const p of getSessionDock("s-alpha").panes) alphaStore.removePane(p.id)
  const betaStore = getSessionDockStore("s-beta")
  for (const p of getSessionDock("s-beta").panes) betaStore.removePane(p.id)
})
