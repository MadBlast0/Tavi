"use client"

import * as React from "react"
import type { PaneTypeKey } from "@/blocks/workspace/pane-types"

export type SessionDockState = {
  tools: PaneTypeKey[]
  activeTool: PaneTypeKey | null
  widthPercent: number
}

const DEFAULT_WIDTH_PERCENT = 42
const MIN_WIDTH_PERCENT = 25
const MAX_WIDTH_PERCENT = 65

const DEFAULT_STATE: SessionDockState = {
  tools: [],
  activeTool: null,
  widthPercent: DEFAULT_WIDTH_PERCENT,
}

const docks = new Map<string, SessionDockState>()
const listeners = new Set<() => void>()

function publish() {
  for (const listener of listeners) listener()
}

export function getSessionDock(sessionKey: string): SessionDockState {
  return docks.get(sessionKey) ?? DEFAULT_STATE
}

export function openSessionTool(sessionKey: string, toolId: PaneTypeKey): void {
  const current = docks.get(sessionKey) ?? DEFAULT_STATE
  const tools = current.tools.includes(toolId)
    ? current.tools
    : [...current.tools, toolId]
  docks.set(sessionKey, {
    ...current,
    tools,
    activeTool: toolId,
  })
  publish()
}

export function selectSessionTool(sessionKey: string, toolId: PaneTypeKey): void {
  const current = docks.get(sessionKey)
  if (!current || !current.tools.includes(toolId)) return
  docks.set(sessionKey, { ...current, activeTool: toolId })
  publish()
}

export function closeSessionTool(sessionKey: string, toolId: PaneTypeKey): void {
  const current = docks.get(sessionKey)
  if (!current) return
  const index = current.tools.indexOf(toolId)
  if (index === -1) return
  const tools = current.tools.filter((id) => id !== toolId)
  const activeTool =
    current.activeTool === toolId
      ? (tools[index] ?? tools[index - 1] ?? null)
      : current.activeTool
  if (tools.length === 0) {
    docks.delete(sessionKey)
  } else {
    docks.set(sessionKey, { ...current, tools, activeTool })
  }
  publish()
}

export function setSessionDockWidth(sessionKey: string, widthPercent: number): void {
  const current = docks.get(sessionKey)
  if (!current) return
  const clamped = Math.min(MAX_WIDTH_PERCENT, Math.max(MIN_WIDTH_PERCENT, widthPercent))
  docks.set(sessionKey, { ...current, widthPercent: clamped })
  publish()
}

export function useSessionDock(sessionKey: string): SessionDockState {
  return React.useSyncExternalStore(
    React.useCallback((listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }, []),
    React.useCallback(() => getSessionDock(sessionKey), [sessionKey]),
    () => DEFAULT_STATE,
  )
}
