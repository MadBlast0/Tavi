"use client"

import * as React from "react"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  closeSessionTool,
  selectSessionTool,
  setSessionDockWidth,
  useSessionDock,
} from "@/lib/session-dock"
import { PANE_REGISTRY } from "./pane-registry"
import { PANE_TYPES } from "./pane-types"

/**
 * Per-session right-hand tool dock.
 *
 * Keeps tool views (Terminal, Diff Viewer, Browser, Files, Tasks, Logs, etc.)
 * inside the session that owns them rather than consuming slots in the
 * top-level 3x2 parallel session grid.
 */
export function SessionToolDock({
  sessionKey,
  containerRef,
}: {
  sessionKey: string
  containerRef: React.RefObject<HTMLElement | null>
}) {
  const dock = useSessionDock(sessionKey)
  const [draggingWidth, setDraggingWidth] = React.useState<number | null>(null)
  const widthRef = React.useRef(dock.widthPercent)
  widthRef.current = draggingWidth ?? dock.widthPercent

  if (dock.tools.length === 0 || !dock.activeTool) return null

  const activeRegistration = PANE_REGISTRY.get(dock.activeTool)
  const syntheticPaneId = `${sessionKey}:${dock.activeTool}`
  const widthPercent = draggingWidth ?? dock.widthPercent

  function onResizePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    event.preventDefault()
    const onMove = (moveEvent: PointerEvent) => {
      const box = containerRef.current?.getBoundingClientRect()
      if (!box || box.width <= 0) return
      const next = ((box.right - moveEvent.clientX) / box.width) * 100
      const clamped = Math.min(65, Math.max(25, next))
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
            setSessionDockWidth(sessionKey, dock.widthPercent + 3)
          } else if (e.key === "ArrowRight") {
            e.preventDefault()
            setSessionDockWidth(sessionKey, dock.widthPercent - 3)
          }
        }}
        className="group relative w-1.5 shrink-0 cursor-col-resize touch-none select-none bg-border/40 transition-colors hover:bg-foreground/20 focus-visible:outline-2 focus-visible:outline-foreground/60"
      />
      <aside
        data-slot="session-tool-dock"
        aria-label="Session tools"
        style={{ width: `${widthPercent}%` }}
        className="flex min-h-0 min-w-[220px] shrink-0 flex-col bg-background/40"
      >
        <div
          role="tablist"
          aria-label="Open session tools"
          className="flex h-8 shrink-0 items-center gap-0.5 overflow-x-auto border-b border-border/60 px-1.5 scrollbar-none"
        >
          {dock.tools.map((toolId) => {
            const type = PANE_TYPES.find((item) => item.id === toolId)
            if (!type) return null
            const Icon = type.icon
            const active = toolId === dock.activeTool
            const shortLabel = toolId === "file-explorer" ? "Files" : type.label
            return (
              <div
                key={toolId}
                className={cn(
                  "flex h-6 shrink-0 items-center rounded-md transition-colors",
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectSessionTool(sessionKey, toolId)}
                  className="flex h-full items-center gap-1.5 px-2 text-xs"
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span className="truncate">{shortLabel}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Close ${shortLabel}`}
                  onClick={() => closeSessionTool(sessionKey, toolId)}
                  className="me-1 grid size-4 shrink-0 place-items-center rounded-sm opacity-60 hover:bg-background hover:opacity-100"
                >
                  <XIcon className="size-3" />
                </button>
              </div>
            )
          })}
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden [&_[data-slot=pane]]:rounded-none [&_[data-slot=pane]]:bg-transparent [&_[data-slot=pane-header]]:hidden">
          {activeRegistration
            ? activeRegistration.render(syntheticPaneId, {
                active: true,
                onFocus: () => {},
              })
            : null}
        </div>
      </aside>
    </>
  )
}
