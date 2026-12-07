import { test } from "node:test"
import assert from "node:assert/strict"
import {
  PANE_HEADER_BASE_WIDTH,
  PANE_HEADER_COMPACT_WIDTH,
  PANE_HEADER_CONTROL_WIDTH,
  QUICK_LAUNCHERS,
  isCompactPaneHeader,
  paneHeaderFixedWidth,
  paneHeaderLayout,
  visibleLauncherCount,
} from "./launcher-budget.ts"

test("the four common launchers are Terminal, Changes, Browser and Files", () => {
  assert.deepEqual([...QUICK_LAUNCHERS], ["terminal", "diff", "browser", "file-explorer"])
})

test("a wide session shows all four launchers", () => {
  assert.equal(visibleLauncherCount(1200), 4)
  assert.equal(visibleLauncherCount(440), 4)
  assert.equal(visibleLauncherCount(348), 4)
})

test("each launcher that no longer fits moves into the menu, one at a time", () => {
  assert.equal(visibleLauncherCount(347), 3)
  assert.equal(visibleLauncherCount(322), 3)
  assert.equal(visibleLauncherCount(321), 2)
  assert.equal(visibleLauncherCount(296), 2)
  assert.equal(visibleLauncherCount(295), 1)
  assert.equal(visibleLauncherCount(270), 1)
})

test("a narrow session keeps the menu and drops every direct button", () => {
  assert.equal(visibleLauncherCount(269), 0)
  assert.equal(visibleLauncherCount(240), 0)
  assert.equal(visibleLauncherCount(100), 0)
})

test("a missing measurement keeps every button", () => {
  assert.equal(visibleLauncherCount(Number.NaN), 4)
})

test("the budget never exceeds the four launchers or goes negative", () => {
  for (const width of [0, 1, 243, 244, 300, 700, 4000]) {
    const count = visibleLauncherCount(width)
    assert.ok(count >= 0 && count <= 4, `width ${width} produced ${count}`)
  }
})

test("the fixed budget is the sum of the header's non-launcher parts", () => {
  // padding 20 + mark 24 + title 72 + reserved restore 24
  assert.equal(PANE_HEADER_BASE_WIDTH, 20 + 24 + 72 + 24)
  // one 24px button and its 2px gap
  assert.equal(PANE_HEADER_CONTROL_WIDTH, 24 + 2)
  // the ⋮ menu, the chevron and close, plus pop-out when it is drawn
  assert.equal(paneHeaderFixedWidth(true), PANE_HEADER_BASE_WIDTH + 26 * 4)
  assert.equal(paneHeaderFixedWidth(false), PANE_HEADER_BASE_WIDTH + 26 * 3)
})

test("folding pop-out gives its width back to the launchers", () => {
  // The same width fits one more launcher when pop-out is in the menu.
  for (const width of [270, 296, 322, 348, 440]) {
    assert.equal(
      visibleLauncherCount(width, false),
      Math.min(4, visibleLauncherCount(width, true) + 1),
      `width ${width}`,
    )
  }
})

test("the compact threshold is where pop-out stops being a button", () => {
  assert.equal(isCompactPaneHeader(PANE_HEADER_COMPACT_WIDTH - 1), true)
  assert.equal(isCompactPaneHeader(PANE_HEADER_COMPACT_WIDTH), false)
  assert.equal(isCompactPaneHeader(Number.NaN), false)
})

test("one measurement produces both answers, and they agree", () => {
  // At the compact line the header trades pop-out for an extra launcher rather
  // than trying to draw both: 279px keeps two launchers and no pop-out; 280px
  // keeps pop-out and one launcher.
  assert.deepEqual(paneHeaderLayout(279), { compact: true, launchers: 2 })
  assert.deepEqual(paneHeaderLayout(280), { compact: false, launchers: 1 })
  // With pop-out unavailable — the browser build — the width goes to the row.
  assert.deepEqual(paneHeaderLayout(280, { popOut: false }), { compact: false, launchers: 2 })
  assert.deepEqual(paneHeaderLayout(440, { popOut: false }), { compact: false, launchers: 4 })
  assert.deepEqual(paneHeaderLayout(240), { compact: true, launchers: 0 })
  assert.deepEqual(paneHeaderLayout(Number.NaN), { compact: false, launchers: 4 })
})

test("what the header draws always fits inside the pane", () => {
  for (let width = 140; width <= 1200; width += 1) {
    const layout = paneHeaderLayout(width)
    const fixed = paneHeaderFixedWidth(!layout.compact)
    if (layout.launchers > 0) {
      assert.ok(
        fixed + layout.launchers * PANE_HEADER_CONTROL_WIDTH <= width,
        `width ${width} drew ${layout.launchers} launchers past its budget`,
      )
    } else {
      assert.ok(
        fixed + PANE_HEADER_CONTROL_WIDTH > width,
        `width ${width} dropped every launcher while one would fit`,
      )
    }
  }
})
