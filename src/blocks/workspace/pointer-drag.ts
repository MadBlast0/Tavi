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

let sessionDropHandler: SessionDropHandler | undefined
let pointerDragPending = false

export function isPointerDragActive(): boolean {
  return pointerDragPending
}

export function registerPointerSessionDrop(handler: SessionDropHandler | undefined): void {
  sessionDropHandler = handler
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
  document.querySelectorAll<HTMLElement>("[data-drop-edge]").forEach((node) => {
    delete node.dataset.dropEdge
  })
}

export function beginPointerDrag(
  event: React.PointerEvent<HTMLElement>,
  payload: PointerDragPayload,
): void {
  if (event.pointerType === "mouse" && event.button !== 0) return
  const startX = event.clientX
  const startY = event.clientY
  pointerDragPending = true
  let active = false
  let ghost: HTMLDivElement | null = null
  let currentTarget: HTMLElement | null = null
  let currentEdge: DockEdge | null = null

  const createGhost = (x: number, y: number) => {
    const el = document.createElement("div")
    el.className =
      "pointer-events-none fixed z-50 max-w-56 truncate rounded-md border border-border bg-popover px-2.5 py-1 text-xs font-medium text-popover-foreground shadow-md"
    el.textContent = payload.label
    el.style.left = `${x + 12}px`
    el.style.top = `${y + 12}px`
    document.body.appendChild(el)
    return el
  }

  const cleanup = () => {
    pointerDragPending = false
    window.removeEventListener("pointermove", onMove)
    window.removeEventListener("pointerup", onUp)
    window.removeEventListener("pointercancel", onCancel)
    window.removeEventListener("keydown", onKeyDown)
    ghost?.remove()
    ghost = null
    document.body.style.userSelect = ""
    clearDropMarkers()
  }

  const onMove = (moveEvent: PointerEvent) => {
    const dx = moveEvent.clientX - startX
    const dy = moveEvent.clientY - startY
    if (!active) {
      if (Math.hypot(dx, dy) < 6) return
      active = true
      document.body.style.userSelect = "none"
      ghost = createGhost(moveEvent.clientX, moveEvent.clientY)
    }
    if (ghost) {
      ghost.style.left = `${moveEvent.clientX + 12}px`
      ghost.style.top = `${moveEvent.clientY + 12}px`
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
    if (hit) {
      const edge = edgeForTarget(hit, moveEvent.clientX, moveEvent.clientY)
      const targetId = hit.dataset.paneDropTarget ?? ""
      if (payload.kind !== "session") {
        const layout = payload.getLayout ? payload.getLayout() : getWorkspaceSnapshot().layout
        if (!targetId || !wouldDockChange(layout, payload.paneId, targetId, edge)) {
          currentTarget = null
          currentEdge = null
          return
        }
      }
      hit.dataset.dropEdge = edge
      currentTarget = hit
      currentEdge = edge
    } else {
      currentTarget = null
      currentEdge = null
    }
  }

  const onUp = () => {
    const target = currentTarget
    const edge = currentEdge
    const didDrag = active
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
