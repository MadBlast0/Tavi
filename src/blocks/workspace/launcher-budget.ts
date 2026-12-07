/**
 * What a session title bar can show at a given width.
 *
 * Claude Code Desktop's rule is "buttons that don't fit move into the ⋮ menu"
 * (`docs/plan/claude-desktop-workspace-reference.md` §3, confirmed against
 * Anthropic's desktop docs). The menu is always drawn, so the only question is
 * how many of the four common launchers — Terminal, Changes, Browser, Files —
 * still fit beside it, and whether pop-out still fits at all.
 *
 * The arithmetic is measured from the pane's width, not the window's, because a
 * session title bar belongs to its pane and two panes side by side are two
 * different widths. Everything else in the header is fixed:
 *
 * | Part                       | Pixels |
 * |----------------------------|--------|
 * | header padding, 2 × 10     | 20     |
 * | session mark and its gap   | 24     |
 * | title, minimum readable    | 72     |
 * | maximize, reserved         | 24     |
 * | **base**                   | 140    |
 * | the ⋮ button and its gap   | 26     |
 * | the chevron and its gap    | 26     |
 * | close and its gap          | 26     |
 * | pop-out and its gap        | 26     |
 * | one launcher and its gap   | 26     |
 *
 * Maximize is reserved whether or not it is drawn, so maximizing a pane cannot
 * take a button away from it. Pop-out is not reserved: below
 * `PANE_HEADER_COMPACT_WIDTH` the header folds it into the menu, and the 26px
 * it was spending goes back to the launchers — which is why widening a pane
 * across that one line can trade pop-out for an extra launcher rather than
 * adding one.
 *
 * The result is deliberately conservative: at a 440px pane all four show, at
 * 300px three show with pop-out folded, and a 240px pane keeps the menu and
 * nothing else. A count of `0` is honest: the ⋮ menu still lists all four, so
 * nothing becomes unreachable, and the title keeps enough room to be read.
 */

/** The four launchers that have a button of their own, in header order. */
export const QUICK_LAUNCHERS = ["terminal", "diff", "browser", "file-explorer"] as const

/** Below this pane width the header folds pop-out into the ⋮ menu. */
export const PANE_HEADER_COMPACT_WIDTH = 280

/** Padding, the session mark, the title's minimum and the reserved restore. */
export const PANE_HEADER_BASE_WIDTH = 140

/** One control — a launcher, the menu, the chevron, close — and its gap. */
export const PANE_HEADER_CONTROL_WIDTH = 26

/** The width the header spends before any launcher is drawn. */
export function paneHeaderFixedWidth(popOutInHeader: boolean): number {
  // The ⋮ menu, the chevron and close are always drawn; pop-out only above the
  // compact threshold.
  return PANE_HEADER_BASE_WIDTH + PANE_HEADER_CONTROL_WIDTH * (popOutInHeader ? 4 : 3)
}

/** Whether the header is too narrow to keep pop-out as its own button. */
export function isCompactPaneHeader(paneWidth: number): boolean {
  if (!Number.isFinite(paneWidth)) return false
  return paneWidth < PANE_HEADER_COMPACT_WIDTH
}

/**
 * How many of `QUICK_LAUNCHERS` fit in a header of this width.
 *
 * `popOutInHeader` says whether pop-out is spending one of the control slots.
 * It is `false` below the compact threshold, where the header has already
 * folded that button into the menu.
 */
export function visibleLauncherCount(paneWidth: number, popOutInHeader = true): number {
  if (!Number.isFinite(paneWidth)) return QUICK_LAUNCHERS.length
  const room = Math.floor(
    (paneWidth - paneHeaderFixedWidth(popOutInHeader)) / PANE_HEADER_CONTROL_WIDTH,
  )
  return Math.max(0, Math.min(QUICK_LAUNCHERS.length, room))
}

/** What the header draws at a width: whether pop-out folds, and how many launchers. */
export type PaneHeaderLayout = {
  /** Pop-out has moved into the ⋮ menu. */
  compact: boolean
  /** How many of `QUICK_LAUNCHERS` have a button of their own. */
  launchers: number
}

/**
 * The header's whole layout, from one measurement.
 *
 * The pane measures itself once and derives both answers here, rather than
 * letting the launcher row measure the same element again: two observers on one
 * element can disagree for a frame, and then the header shows a pop-out button
 * whose space was already given to a launcher.
 */
export function paneHeaderLayout(
  paneWidth: number,
  { popOut = true }: { popOut?: boolean } = {},
): PaneHeaderLayout {
  const compact = isCompactPaneHeader(paneWidth)
  return {
    compact,
    launchers: visibleLauncherCount(paneWidth, popOut && !compact),
  }
}
