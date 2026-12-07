"use client"

import * as React from "react"
import type { PaneTypeKey } from "@/blocks/workspace/pane-types"
import {
  createWorkspaceStore,
  type LayoutNode,
  type PaneInstance,
  type PaneInstanceId,
  type WorkspaceStore,
} from "./workspace-state.ts"

export type SessionDockSnapshot = {
  panes: PaneInstance[]
  layout: LayoutNode | null
  activePaneId: PaneInstanceId | null
  widthPercent: number
}

const DEFAULT_WIDTH_PERCENT = 45
const MIN_WIDTH_PERCENT = 25
const MAX_WIDTH_PERCENT = 70

const EMPTY_SNAPSHOT: SessionDockSnapshot = {
  panes: [],
  layout: null,
  activePaneId: null,
  widthPercent: DEFAULT_WIDTH_PERCENT,
}

type Entry = {
  store: WorkspaceStore
  widthPercent: number
  snapshot: SessionDockSnapshot
}

const entries = new Map<string, Entry>()
const listeners = new Set<() => void>()

function publish() {
  for (const listener of listeners) listener()
}

function ensureEntry(sessionKey: string): Entry {
  const existing = entries.get(sessionKey)
  if (existing) return existing
  const store = createWorkspaceStore()
  const entry: Entry = {
    store,
    widthPercent: DEFAULT_WIDTH_PERCENT,
    snapshot: EMPTY_SNAPSHOT,
  }
  const sync = () => {
    const snap = store.getSnapshot()
    entry.snapshot = {
      panes: snap.panes,
      layout: snap.layout,
      activePaneId: snap.activePaneId,
      widthPercent: entry.widthPercent,
    }
    publish()
  }
  store.subscribe(sync)
  entries.set(sessionKey, entry)
  return entry
}

export function getSessionDockStore(sessionKey: string): WorkspaceStore {
  return ensureEntry(sessionKey).store
}

/**
 * The dock key a pane's tools are stored under.
 *
 * One rule, in one place, because the session's tools are opened from more than
 * one surface — the session title bar's launchers, the workspace shortcuts, and
 * the composer's dock — and two copies of this rule drift apart the moment a
 * draft pane is involved. A pane bound to a saved conversation is keyed by the
 * conversation, so its tools follow the conversation wherever it is shown; a
 * draft has no conversation yet and is keyed by the pane that holds it.
 */
export function sessionKeyForPane(pane: Pick<PaneInstance, "id" | "context">): string {
  return pane.context?.sessionId ?? `pane:${pane.id}`
}

export function getSessionDock(sessionKey: string): SessionDockSnapshot {
  return entries.get(sessionKey)?.snapshot ?? EMPTY_SNAPSHOT
}

export function openSessionTool(sessionKey: string, toolId: PaneTypeKey): boolean {
  const { store } = ensureEntry(sessionKey)
  const snap = store.getSnapshot()
  return Boolean(
    store.addPane(toolId, {
      anchorPaneId: snap.activePaneId ?? undefined,
    }),
  )
}

export function setSessionDockWidth(sessionKey: string, widthPercent: number): void {
  const entry = ensureEntry(sessionKey)
  const clamped = Math.min(MAX_WIDTH_PERCENT, Math.max(MIN_WIDTH_PERCENT, widthPercent))
  entry.widthPercent = clamped
  const snap = entry.store.getSnapshot()
  entry.snapshot = {
    panes: snap.panes,
    layout: snap.layout,
    activePaneId: snap.activePaneId,
    widthPercent: clamped,
  }
  publish()
}

export function clearSessionDock(sessionKey: string): void {
  if (!entries.delete(sessionKey)) return
  publish()
}

export function useSessionDock(sessionKey: string): SessionDockSnapshot & { store: WorkspaceStore } {
  const store = React.useMemo(() => getSessionDockStore(sessionKey), [sessionKey])
  const snapshot = React.useSyncExternalStore(
    React.useCallback((listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }, []),
    React.useCallback(() => getSessionDock(sessionKey), [sessionKey]),
    () => EMPTY_SNAPSHOT,
  )
  return { ...snapshot, store }
}
