import { test } from "node:test"
import assert from "node:assert/strict"
import {
  closeSessionTool,
  getSessionDock,
  openSessionTool,
  selectSessionTool,
  setSessionDockWidth,
} from "./session-dock.ts"

test("each session has an isolated tool dock", () => {
  openSessionTool("s-alpha", "terminal")
  openSessionTool("s-alpha", "diff")
  openSessionTool("s-beta", "browser")

  assert.deepEqual(getSessionDock("s-alpha").tools, ["terminal", "diff"])
  assert.equal(getSessionDock("s-alpha").activeTool, "diff")

  assert.deepEqual(getSessionDock("s-beta").tools, ["browser"])
  assert.equal(getSessionDock("s-beta").activeTool, "browser")

  selectSessionTool("s-alpha", "terminal")
  assert.equal(getSessionDock("s-alpha").activeTool, "terminal")
  assert.equal(getSessionDock("s-beta").activeTool, "browser")

  closeSessionTool("s-alpha", "terminal")
  assert.deepEqual(getSessionDock("s-alpha").tools, ["diff"])
  assert.equal(getSessionDock("s-alpha").activeTool, "diff")

  closeSessionTool("s-alpha", "diff")
  assert.deepEqual(getSessionDock("s-alpha").tools, [])
  assert.equal(getSessionDock("s-alpha").activeTool, null)

  setSessionDockWidth("s-beta", 90)
  assert.equal(getSessionDock("s-beta").widthPercent, 65)
  closeSessionTool("s-beta", "browser")
})
