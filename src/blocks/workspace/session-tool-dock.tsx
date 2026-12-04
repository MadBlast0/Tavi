"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { setSessionDockWidth, useSessionDock } from "@/lib/session-dock"
import type { DockEdge, PaneInstanceId } from "@/lib/workspace-state"
import { LayoutTree, WorkspaceLayoutContext } from "./layout/layout-tree"
import { PANE_REGISTRY, paneTitleFor } from "./pane-registry"

/**
 * Per-session right-hand dockable tool workspace.
 *
 * Mirrors the top-level 3x2 floating-card docking system inside a single
 * session card: each tool (Terminal, Diff Viewer, Browser, Files, Tasks, etc.)
 * is a borderless rounded card that can be dragged, split, tabbed, resized,
 * maximized, or closed without leaving or affecting other sessions.
 */
export function SessionToolDock({
  sessionKey,
  containerRef,
  disabled = false,
}: {
  sessionKey: string
  containerRef: React.RefObject<HTMLElement | null>
  disabled?: boolean
}) {
  const { panes, layout, activePaneId, widthPercent, store } = useSessionDock(sessionKey)
  const [draggingWidth, setDraggingWidth] = React.useState<number | null>(null)
  const [maximizedPaneId, setMaximizedPaneId] = React.useState<string | null>(null)
  const widthRef = React.useRef(widthPercent)
  widthRef.current = draggingWidth ?? widthPercent

  React.useEffect(() => {
    if (maximizedPaneId && !panes.some((pane) => pane.id === maximizedPaneId)) {
      setMaximizedPaneId(null)
    }
  }, [maximizedPaneId, panes])

  const paneList = React.useMemo(
    () => panes.map((pane) => ({ id: pane.id, title: paneTitleFor(pane.type, pane.title) })),
    [panes],
  )

  const renderPane = React.useCallback(
    (id: PaneInstanceId) => {
      const pane = panes.find((item) => item.id === id)
      if (!pane) return null
      const registration = PANE_REGISTRY.get(pane.type)
      if (!registration) return null
      const actions = {
        active: activePaneId === pane.id,
        onClose: () => store.removePane(pane.id),
        onFocus: () => store.setActivePane(pane.id),
        onMaximize: () =>
          setMaximizedPaneId((current) => (current === pane.id ? null : pane.id)),
        maximized: maximizedPaneId === pane.id,
        moveTargets: panes
          .filter((candidate) => candidate.id !== pane.id)
          .map((candidate) => ({
            id: candidate.id,
            title: paneTitleFor(candidate.type, candidate.title),
          })),
        onMoveTo: (targetId: PaneInstanceId) => store.dockPane(pane.id, targetId, "center"),
        onMoveBeside: (
          targetId: PaneInstanceId,
          edge: Exclude<DockEdge, "center">,
        ) => store.dockPane(pane.id, targetId, edge),
        onSplit: (edge: DockEdge) => {
          const next = store.addPane(pane.type, { anchorPaneId: pane.id })
          if (next) store.dockPane(next.id, pane.id, edge)
        },
        dragScope: sessionKey,
        getDragLayout: () => store.getSnapshot().layout,
        onDragDock: store.dockPane,
      }
      return (
        <div
          key={pane.id}
          data-pane-drop-target={pane.id}
          data-pane-drop-kind="pane"
          data-pane-drop-scope={sessionKey}
          className={cn(
            "relative flex min-h-0 min-w-0 flex-1 overflow-hidden rounded-(--pane-radius) [--pane-radius:1.5rem]",
            "before:pointer-events-none before:absolute before:inset-0 before:z-20 before:bg-primary/15 before:opacity-0 before:content-['']",
            "data-[drop-edge=left]:before:right-3/4 data-[drop-edge=right]:before:left-3/4",
            "data-[drop-edge=top]:before:bottom-3/4 data-[drop-edge=bottom]:before:top-3/4",
            "data-[drop-edge=center]:before:opacity-100 data-[drop-edge=left]:before:opacity-100 data-[drop-edge=right]:before:opacity-100 data-[drop-edge=top]:before:opacity-100 data-[drop-edge=bottom]:before:opacity-100",
          )}
        >
          {registration.render(pane.id, actions)}
        </div>
      )
    },
    [panes, activePaneId, maximizedPaneId, store, sessionKey],
  )

  if (panes.length === 0 || !layout) return null

  const activeWidth = draggingWidth ?? widthPercent

  function onResizePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    event.preventDefault()
    const onMove = (moveEvent: PointerEvent) => {
      const box = containerRef.current?.getBoundingClientRect()
      if (!box || box.width <= 0) return
      const next = ((box.right - moveEvent.clientX) / box.width) * 100
      const clamped = Math.min(70, Math.max(25, next))
      widthRef.current = clamped
      setDraggingWidth(clamped)
    }
    const onUp = () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      setDraggingWidth(null)
      setSessionDockWidth(sessionKey, widthRef.current)
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
  }

  return (
    <>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize session tool dock"
        tabIndex={0}
        onPointerDown={onResizePointerDown}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault()
            setSessionDockWidth(sessionKey, widthPercent + 3)
          } else if (e.key === "ArrowRight") {
            e.preventDefault()
            setSessionDockWidth(sessionKey, widthPercent - 3)
          }
        }}
        className="group relative w-2 shrink-0 cursor-col-resize touch-none select-none"
      >
        <span
          aria-hidden
          className="absolute inset-y-3 left-1/2 w-1 -translate-x-1/2 rounded-full bg-border opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        />
      </div>
      <aside
        data-slot="session-tool-dock"
        aria-label="Session tools"
        aria-disabled={disabled ? "true" : undefined}
        style={{ width: `${activeWidth}%` }}
        className={cn(
          "flex min-h-0 min-w-[240px] shrink-0 flex-col bg-card p-2 pl-0",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <WorkspaceLayoutContext.Provider
          value={{
            panes: paneList,
            activePaneId,
            setActiveTab: store.setActiveTab,
            closePane: store.removePane,
            updateLayout: store.updateLayout,
            dockPane: store.dockPane,
            reorderTab: store.reorderTab,
            dragScope: sessionKey,
          }}
        >
          <LayoutTree
            node={layout}
            renderPane={renderPane}
            maximizedPaneId={maximizedPaneId ?? undefined}
          />
        </WorkspaceLayoutContext.Provider>
      </aside>
    </>
  )
}
