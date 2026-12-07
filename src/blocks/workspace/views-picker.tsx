"use client"

import * as React from "react"
import { EllipsisVerticalIcon } from "lucide-react"

import { Button } from "@/components/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuShortcut, DropdownMenuTrigger } from "@/components/dropdown-menu"
import { TooltipIconButton } from "@/components/tooltip-icon-button"
import { formatHotkey, useIsApple } from "@/lib/hotkey"
import { PANE_TYPES } from "./pane-types"
import { PANE_REGISTRY } from "./pane-registry"
import { WORKSPACE_SHORTCUTS } from "./workspace-shortcuts"
import { QUICK_LAUNCHERS } from "./launcher-budget"
import { MAX_VISIBLE_PANES, addPane, useWorkspace, type PaneInstanceId } from "@/lib/workspace-state"

const ViewsPickerAddContext = React.createContext<((id: string) => boolean | void) | undefined>(undefined)

export function ViewsPickerProvider({
  onAdd,
  children,
}: {
  onAdd: (id: string) => boolean | void
  children: React.ReactNode
}) {
  return <ViewsPickerAddContext.Provider value={onAdd}>{children}</ViewsPickerAddContext.Provider>
}

/**
 * The session's view launchers: as many of the four common panes as fit, then
 * the ⋮ menu.
 *
 * `visible` is decided by the pane, not here. The pane owns the header and
 * measures it once; the row only draws what it is told to draw and puts every
 * launcher it is not drawing at the top of the menu. Measuring here as well
 * would mean two observers on one element that can disagree for a frame.
 */
export function ViewsPicker({
  paneId,
  visible,
  className,
}: {
  paneId?: PaneInstanceId
  /** How many of `QUICK_LAUNCHERS` get a button of their own. */
  visible: number
  className?: string
}) {
  const onAdd = React.useContext(ViewsPickerAddContext)
  const { panes } = useWorkspace()
  const apple = useIsApple()
  const canAdd = panes.length < MAX_VISIBLE_PANES

  const add = (id: string) => {
    const duplicate = PANE_REGISTRY.get(id)?.allowDuplicate === false && panes.some((pane) => pane.type === id)
    if (!canAdd || duplicate) return
    if (onAdd?.(id) === true) return
    addPane(id, { anchorPaneId: paneId })
  }
  const viewLabel = (id: string) => id === "file-explorer" ? "Files" : PANE_TYPES.find((type) => type.id === id)?.label ?? id
  /* Only the three adopted view shortcuts have a binding to print. The rest
     of the menu is pointer/Enter only, so it stays unadorned. */
  const shortcutFor = (id: string): string | undefined =>
    id === "terminal" ? WORKSPACE_SHORTCUTS.toggleTerminal
    : id === "browser" ? WORKSPACE_SHORTCUTS.toggleBrowser
    : id === "diff" ? WORKSPACE_SHORTCUTS.toggleDiff
    : undefined

  const shown = QUICK_LAUNCHERS.slice(0, visible)
  /* A launcher that did not fit keeps its place in the menu: the displaced ones
     come first, in header order, so "Terminal" does not move to the bottom of
     the list just because the pane got narrow. The rest of the menu is every
     tool pane without a button of its own; the two conversation types are never
     offered as a tool. */
  const displaced = QUICK_LAUNCHERS.filter((id) => !(shown as readonly string[]).includes(id))
  const menuViews = [
    ...displaced.map((id) => PANE_TYPES.find((type) => type.id === id)!),
    ...PANE_TYPES.filter(
      (type) =>
        type.id !== "chat" &&
        type.id !== "code-session" &&
        !(QUICK_LAUNCHERS as readonly string[]).includes(type.id),
    ),
  ]

  return <div className={className}>
    {shown.length > 0 ? (
      <div className="flex items-center gap-0.5">
        {shown.map((id) => {
          const type = PANE_TYPES.find((item) => item.id === id)!
          const duplicate = PANE_REGISTRY.get(id)?.allowDuplicate === false && panes.some((pane) => pane.type === id)
          const label = viewLabel(id)
          return <TooltipIconButton key={id} tooltip={label} size="icon-xs" disabled={!canAdd || duplicate} onClick={() => add(id)}><type.icon /></TooltipIconButton>
        })}
      </div>
    ) : null}
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" className="size-6" aria-label="More views" title="More views" />}><EllipsisVerticalIcon /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {menuViews.map((type) => {
          const duplicate = PANE_REGISTRY.get(type.id)?.allowDuplicate === false && panes.some((pane) => pane.type === type.id)
          const shortcut = shortcutFor(type.id)
          return <DropdownMenuItem key={type.id} disabled={!canAdd || duplicate} onClick={() => add(type.id)}><type.icon /><span>{viewLabel(type.id)}</span>{shortcut ? <DropdownMenuShortcut>{formatHotkey(shortcut, apple)}</DropdownMenuShortcut> : null}</DropdownMenuItem>
        })}
        {!canAdd ? <DropdownMenuItem disabled>Close a view to make room</DropdownMenuItem> : null}
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
}
