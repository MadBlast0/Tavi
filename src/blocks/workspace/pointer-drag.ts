"use client"

import type * as React from "react"
import {
  dockPane,
  getWorkspaceSnapshot,
  reorderTab,
  wouldDockChange,
  type DockEdge,
  type LayoutNode,
  type PaneInstanceId,
} from "@/lib/workspace-state"

export type PointerDragPayload =
  | {
      kind: "pane" | "tab"
      paneId: PaneInstanceId
      label: string
      scope?: string
      getLayout?: () => LayoutNode | null
      onDock?: (paneId: PaneInstanceId, targetId: PaneInstanceId, edge: DockEdge) => boolean
      onReorderTab?: (paneId: PaneInstanceId, targetId: PaneInstanceId) => boolean
    }
  | { kind: "session"; id: string; side: "chat" | "code"; label: string; scope?: string }

type SessionDropHandler = (
  side: "chat" | "code",
  id: string,
  targetId: string,
  edge: DockEdge,
) => boolean | void

/**
 * Whether a session could be dropped on that target and edge.
 *
 * The workspace answers this, because only it knows the arrangement. The
 * drag asks before it draws a highlight, so the highlight is a promise the
 * drop can keep — a full row does not light up for a fourth column.
 */
type SessionDropGuard = (
  side: "chat" | "code",
  id: string,
  targetId: string,
  edge: DockEdge,
) => boolean

export type { SessionDropGuard }

let sessionDropHandler: SessionDropHandler | undefined
let sessionDropGuard: SessionDropGuard | undefined
let pointerDragPending = false

export function isPointerDragActive(): boolean {
  return pointerDragPending
}

export function registerPointerSessionDrop(
  handler: SessionDropHandler | undefined,
  guard?: SessionDropGuard,
): void {
  sessionDropHandler = handler
  sessionDropGuard = guard
}

function nearestSideEdge(rect: DOMRect, x: number, y: number): Exclude<DockEdge, "center"> {
  const px = rect.width > 0 ? Math.min(1, Math.max(0, (x - rect.left) / rect.width)) : 0.5
  const py = rect.height > 0 ? Math.min(1, Math.max(0, (y - rect.top) / rect.height)) : 0.5
  const distances: Array<[Exclude<DockEdge, "center">, number]> = [
    ["left", px],
    ["right", 1 - px],
    ["top", py],
    ["bottom", 1 - py],
  ]
  distances.sort((a, b) => a[1] - b[1])
  return distances[0][0]
}

function edgeForTarget(target: HTMLElement, x: number, y: number): DockEdge {
  const kind = target.dataset.paneDropKind
  if (kind === "tab") return "center"
  return nearestSideEdge(target.getBoundingClientRect(), x, y)
}

function clearDropMarkers(): void {
  document.querySelectorAll<HTMLElement>("[data-drop-edge], [data-drop-denied]").forEach((node) => {
    delete node.dataset.dropEdge
    delete node.dataset.dropDenied
  })
}

/* -------------------------------------------------------------------------- */
/* The preview card                                                            */
/* -------------------------------------------------------------------------- */

const PREVIEW_ICONS: Record<string, string> = {
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  code: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
  pane: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
  tab: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/>',
}

const PREVIEW_LABELS: Record<string, string> = {
  chat: "Chat",
  code: "Session",
  pane: "Pane",
  tab: "Tab",
}

const previewKind = (payload: PointerDragPayload): string =>
  payload.kind === "session" ? payload.side : payload.kind

/**
 * The thing the reader is carrying.
 *
 * It is built from the row that was picked up — the same mark, the same
 * title — rather than from a bare label, so the drag reads as *that*
 * session moving. It is drawn on `document.body` because it must be able to
 * leave the rail and cross the workspace without being clipped by either.
 */
function createPreview(
  payload: PointerDragPayload,
  source: DOMRect | null,
  x: number,
  y: number,
): HTMLDivElement {
  const kind = previewKind(payload)
  const card = document.createElement("div")
  card.setAttribute("aria-hidden", "true")
  card.className =
    "pointer-events-none fixed left-0 top-0 z-[60] flex items-center gap-2.5 overflow-hidden rounded-xl border border-border/80 bg-popover px-3 py-2 text-popover-foreground shadow-xl shadow-black/20 ring-1 ring-black/5"
  card.style.transformOrigin = "0 0"
  card.style.willChange = "transform, width, opacity"
  card.style.opacity = "0"
  if (source) {
    card.style.width = `${source.width}px`
    card.style.height = `${source.height}px`
    card.style.transform = `translate3d(${source.left}px, ${source.top}px, 0)`
  } else {
    card.style.width = "200px"
    card.style.transform = `translate3d(${x + 14}px, ${y + 14}px, 0)`
  }

  const mark = document.createElement("span")
  mark.className =
    "grid size-5 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground"
  mark.innerHTML = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PREVIEW_ICONS[kind] ?? PREVIEW_ICONS.pane}</svg>`

  const text = document.createElement("span")
  text.className = "min-w-0 flex-1"
  const title = document.createElement("span")
  title.className = "block truncate text-xs font-medium"
  title.textContent = payload.label || "Untitled"
  const meta = document.createElement("span")
  meta.className = "block text-[10px] leading-tight text-muted-foreground"
  meta.textContent = PREVIEW_LABELS[kind] ?? "View"
  text.append(title, meta)

  card.append(mark, text)
  document.body.appendChild(card)
  return card
}

const reducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)

/**
 * Lifts the card out of the row and hands it to the pointer.
 *
 * The first frame draws it exactly over the row it came from; the next one
 * moves it to the pointer at card size, with a slight tilt so it reads as
 * picked up. Following begins only after that, so the lift is not cancelled
 * by the first pointer move.
 */
function liftPreview(
  card: HTMLDivElement,
  x: number,
  y: number,
): void {
  if (reducedMotion()) {
    card.style.transform = `translate3d(${x + 14}px, ${y + 14}px, 0)`
    card.style.width = "200px"
    card.style.height = "auto"
    card.style.opacity = "1"
    return
  }
  requestAnimationFrame(() => {
    /* Reading a layout property first makes the frame the card was inserted
       in a real starting point, so the change below transitions out of the
       row instead of being coalesced into it. */
    void card.offsetWidth
    card.style.transition =
      "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), width 240ms cubic-bezier(0.22, 1, 0.36, 1), height 180ms ease-out, opacity 160ms ease-out"
    card.style.transform = `translate3d(${x + 14}px, ${y + 14}px, 0) scale(1.02) rotate(-2deg)`
    card.style.width = "200px"
    card.style.height = "auto"
    card.style.opacity = "1"
  })
}

/**
 * Sends the card into the cell it was dropped on.
 *
 * The pane is created at the same moment, and the layout fades it in; the
 * card flying to the middle of that cell and shrinking is what connects the
 * thing the reader was carrying to the thing that appears.
 */
function settlePreview(
  card: HTMLDivElement,
  target: HTMLElement,
  edge: DockEdge,
): void {
  if (reducedMotion()) {
    card.remove()
    return
  }
  const rect = target.getBoundingClientRect()
  const width = edge === "left" || edge === "right" ? rect.width / 2 : rect.width
  const height = edge === "top" || edge === "bottom" ? rect.height / 2 : rect.height
  const left = edge === "left" ? rect.left : edge === "right" ? rect.left + rect.width / 2 : rect.left
  const top = edge === "top" ? rect.top : edge === "bottom" ? rect.top + rect.height / 2 : rect.top
  const cardWidth = card.offsetWidth || 200
  const cardHeight = card.offsetHeight || 40
  card.style.transition =
    "transform 190ms cubic-bezier(0.2, 1.1, 0.4, 1), opacity 190ms ease-out"
  card.style.transform = `translate3d(${left + width / 2 - cardWidth / 2}px, ${top + height / 2 - cardHeight / 2}px, 0) scale(0.85)`
  card.style.opacity = "0"
  window.setTimeout(() => card.remove(), 220)
}

/* -------------------------------------------------------------------------- */
/* The gesture                                                                 */
/* -------------------------------------------------------------------------- */

export function beginPointerDrag(
  event: React.PointerEvent<HTMLElement>,
  payload: PointerDragPayload,
): void {
  if (event.pointerType === "mouse" && event.button !== 0) return
  const startX = event.clientX
  const startY = event.clientY
  const sourceElement = event.currentTarget
  const source = sourceElement.getBoundingClientRect()
  pointerDragPending = true
  let active = false
  let ghost: HTMLDivElement | null = null
  let followReady = false
  let lastX = startX
  let lastY = startY
  let settleTimer: number | undefined
  let currentTarget: HTMLElement | null = null
  let currentEdge: DockEdge | null = null

  const cleanup = () => {
    pointerDragPending = false
    window.removeEventListener("pointermove", onMove)
    window.removeEventListener("pointerup", onUp)
    window.removeEventListener("pointercancel", onCancel)
    window.removeEventListener("keydown", onKeyDown)
    if (settleTimer !== undefined) window.clearTimeout(settleTimer)
    ghost?.remove()
    ghost = null
    delete sourceElement.dataset.dragging
    document.body.style.userSelect = ""
    document.body.style.cursor = ""
    clearDropMarkers()
  }

  const onMove = (moveEvent: PointerEvent) => {
    const dx = moveEvent.clientX - startX
    const dy = moveEvent.clientY - startY
    if (!active) {
      if (Math.hypot(dx, dy) < 6) return
      active = true
      document.body.style.userSelect = "none"
      /* The row the card came from recedes while it is being carried, so the
         card reads as that row lifted out rather than a second copy of it. */
      sourceElement.dataset.dragging = "true"
      ghost = createPreview(payload, source, moveEvent.clientX, moveEvent.clientY)
      liftPreview(ghost, moveEvent.clientX, moveEvent.clientY)
      /* The lift is given a moment before the card starts following, so the
         morph out of the row is seen rather than cut off by the first move. */
      settleTimer = window.setTimeout(() => {
        followReady = true
        if (!ghost) return
        ghost.style.transition = "transform 90ms cubic-bezier(0.22, 1, 0.36, 1)"
        ghost.style.transform = `translate3d(${lastX + 14}px, ${lastY + 14}px, 0)`
      }, 260)
    }
    lastX = moveEvent.clientX
    lastY = moveEvent.clientY
    if (ghost && followReady) {
      ghost.style.transform = `translate3d(${lastX + 14}px, ${lastY + 14}px, 0)`
    }
    const expectedScope = payload.scope ?? "root"
    const targetSelector =
      expectedScope === "root"
        ? "[data-pane-drop-target]:not([data-pane-drop-scope])"
        : `[data-pane-drop-target][data-pane-drop-scope="${CSS.escape(expectedScope)}"]`
    const hit =
      document
        .elementFromPoint(moveEvent.clientX, moveEvent.clientY)
        ?.closest<HTMLElement>(targetSelector) ?? null
    clearDropMarkers()
    document.body.style.cursor = ""
    if (!hit) {
      currentTarget = null
      currentEdge = null
      return
    }
    const edge = edgeForTarget(hit, moveEvent.clientX, moveEvent.clientY)
    const targetId = hit.dataset.paneDropTarget ?? ""
    const allowed =
      payload.kind === "session"
        ? (sessionDropGuard?.(payload.side, payload.id, targetId, edge) ?? true)
        : Boolean(targetId) &&
          wouldDockChange(
            payload.getLayout ? payload.getLayout() : getWorkspaceSnapshot().layout,
            payload.paneId,
            targetId,
            edge,
          )
    if (!allowed) {
      /* A placement that cannot happen is not drawn as one that can. The
         pane says no instead, so the highlight is never a false promise. */
      hit.dataset.dropDenied = ""
      document.body.style.cursor = "no-drop"
      currentTarget = null
      currentEdge = null
      return
    }
    hit.dataset.dropEdge = edge
    currentTarget = hit
    currentEdge = edge
  }

  const onUp = () => {
    const target = currentTarget
    const edge = currentEdge
    const didDrag = active
    const preview = ghost
    ghost = null
    if (didDrag && target && edge && preview) settlePreview(preview, target, edge)
    else preview?.remove()
    cleanup()
    if (!didDrag || !target || !edge) return
    const targetId = target.dataset.paneDropTarget ?? ""
    if (payload.kind === "session") {
      if (target.dataset.paneDropKind !== "workspace" && !targetId) return
      sessionDropHandler?.(payload.side, payload.id, targetId, edge)
      return
    }
    if (!targetId) return
    const doDock = payload.onDock ?? dockPane
    const doReorder = payload.onReorderTab ?? reorderTab
    if (payload.kind === "tab" && target.dataset.paneDropKind === "tab") {
      if (!doReorder(payload.paneId, targetId)) {
        doDock(payload.paneId, targetId, "center")
      }
      return
    }
    if (payload.paneId !== targetId) {
      doDock(payload.paneId, targetId, edge)
    }
  }

  const onCancel = () => {
    cleanup()
  }

  const onKeyDown = (keyEvent: KeyboardEvent) => {
    if (keyEvent.key === "Escape") cleanup()
  }

  window.addEventListener("pointermove", onMove)
  window.addEventListener("pointerup", onUp)
  window.addEventListener("pointercancel", onCancel)
  window.addEventListener("keydown", onKeyDown)
}
