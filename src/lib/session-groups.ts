/**
 * The arrangements the reader has made, kept by the sessions they show.
 *
 * A split is not a layout with sessions in it; it is *those* sessions, seen
 * together. So the thing worth remembering is the pair: the set of sessions
 * and the shape they were arranged in. Come back to any one of them from the
 * rail and the whole shape comes back with it.
 *
 * **Why the session set is the name.** A group needs an identity that
 * survives the app being restarted, and the only part of it that does is
 * what it is about. Pane ids are made up per arrangement, so they cannot
 * name it; a serial would name it but could not be recognised. The set of
 * session ids can be both: sorted and joined, it is stable, and it is how a
 * click on a session finds the arrangement that session belongs to.
 *
 * **What is not remembered.** A group is only written when it has at least
 * one session. Drafts have no identity yet, so a workspace made only of
 * drafts is not a group. Pane-local state is not part of an arrangement,
 * because it is about a pane rather than about the sessions.
 */

import { readStorage, writeStorage } from "./storage.ts"
import {
  fitsWorkspaceGrid,
  getWorkspaceSnapshot,
  parsePersistedWorkspace,
  serializeWorkspace,
  workspaceStore,
  type PersistedWorkspace,
  type WorkspaceSnapshot,
  type WorkspaceStore,
} from "./workspace-state.ts"

const STORAGE_KEY = "workspace.groups.v1"

/**
 * How many arrangements are kept.
 *
 * Enough to cover the sets a reader actually works in, few enough that the
 * store cannot grow without bound. The oldest goes first, which is the one
 * least likely to be asked for again.
 */
export const MAX_SESSION_GROUPS = 24

export type SessionGroup = {
  /** The sessions, sorted and joined: the group's identity. */
  key: string
  /** The sessions in the group, sorted. */
  sessions: string[]
  /** The shape they were arranged in. */
  arrangement: PersistedWorkspace
  /** When it was last used, for the oldest-first cap. */
  touchedAt: number
}

/** The identity of a set of sessions, whatever order it is given in. */
export const sessionGroupKey = (sessionIds: readonly string[]): string =>
  [...new Set(sessionIds)].sort().join("\u0000")

/** The sessions a workspace is showing, in pane order. */
export const workspaceSessionIds = (snapshot: {
  panes: readonly { context?: { sessionId?: string } }[]
}): string[] =>
  snapshot.panes
    .map((pane) => pane.context?.sessionId)
    .filter((id): id is string => typeof id === "string" && id.length > 0)

/**
 * How many sessions make a set worth remembering.
 *
 * One session is not an arrangement: there is no shape to bring back, and
 * restoring it would replace the panes the reader is using with a single
 * pane. A set is a split, so it is at least two.
 */
export const MIN_GROUP_SESSIONS = 2

const decodeGroup = (value: unknown): SessionGroup | null => {
  if (!value || typeof value !== "object") return null
  const item = value as Record<string, unknown>
  if (typeof item.key !== "string" || !item.key) return null
  if (!Array.isArray(item.sessions) || !item.sessions.every((id) => typeof id === "string")) {
    return null
  }
  if (typeof item.touchedAt !== "number" || !Number.isFinite(item.touchedAt)) return null
  const arrangement = parsePersistedWorkspace(JSON.stringify(item.arrangement))
  if (!arrangement) return null
  /* A group that cannot be drawn is not a group. The grid rule is checked
     here as well as in the store, so a value written by an older build
     cannot bring back a shape the workspace no longer has. */
  if (!fitsWorkspaceGrid(arrangement.layout)) return null
  const sessions = [...new Set(item.sessions)].sort()
  if (sessions.length < MIN_GROUP_SESSIONS) return null
  /* A group is its sessions, so the saved shape has to be about exactly
     them. A value that names one set and draws another is not one. */
  const arranged = [...new Set(workspaceSessionIds(arrangement))].sort()
  if (sessionGroupKey(arranged) !== sessionGroupKey(sessions)) return null
  return {
    key: sessionGroupKey(sessions),
    sessions,
    arrangement,
    touchedAt: item.touchedAt,
  }
}

/** Reads the saved groups, dropping anything that is not one. */
export const decodeSessionGroups = (raw: string | undefined): SessionGroup[] => {
  if (!raw) return []
  try {
    const value = JSON.parse(raw) as unknown
    if (!Array.isArray(value)) return []
    const groups: SessionGroup[] = []
    for (const item of value) {
      const group = decodeGroup(item)
      if (group) groups.push(group)
    }
    return groups.slice(0, MAX_SESSION_GROUPS)
  } catch {
    return []
  }
}

/** The groups as they stand, newest first. */
export const readSessionGroups = (): SessionGroup[] =>
  decodeSessionGroups(readStorage(STORAGE_KEY))

const writeSessionGroups = (groups: SessionGroup[]): void => {
  writeStorage(STORAGE_KEY, groups.length > 0 ? JSON.stringify(groups) : undefined)
}

/** Whether the workspace is being put back, so it is not remembered as a change. */
let restoring = false

/**
 * Records the arrangement the workspace is showing.
 *
 * Called on every change, so the arrangement a reader leaves behind is the
 * one they can return to. A workspace with fewer than two sessions is not a
 * group: there is no shape to bring back, and remembering it would make a
 * later click on that session replace the reader's panes with one pane.
 */
export const rememberSessionGroup = (
  snapshot: WorkspaceSnapshot = getWorkspaceSnapshot(),
): SessionGroup | null => {
  if (restoring) return null
  const sessions = workspaceSessionIds(snapshot)
  if (sessions.length < MIN_GROUP_SESSIONS) return null
  const key = sessionGroupKey(sessions)
  const serialized = serializeWorkspace(snapshot)
  if (!serialized) return null
  const arrangement = parsePersistedWorkspace(serialized)
  if (!arrangement) return null

  const groups = readSessionGroups()
  const existing = groups.find((group) => group.key === key)
  /* A pane's focus changing is a change to remember, because coming back
     should land where the reader was; an identical arrangement is not worth
     rewriting. */
  if (existing && JSON.stringify(existing.arrangement) === JSON.stringify(arrangement)) {
    return existing
  }
  const group: SessionGroup = {
    key,
    sessions: [...new Set(sessions)].sort(),
    arrangement,
    touchedAt: Date.now(),
  }
  writeSessionGroups([group, ...groups.filter((item) => item.key !== key)].slice(0, MAX_SESSION_GROUPS))
  return group
}

/**
 * The most recent arrangement that included this session.
 *
 * Newest first, because a session can be part of several arrangements and
 * the one the reader used last is the one they mean. A group whose key is
 * the workspace's current set is skipped: the session is already on screen,
 * so there is nothing to restore.
 */
export const findSessionGroup = (
  sessionId: string,
  groups: readonly SessionGroup[] = readSessionGroups(),
  currentSnapshot: WorkspaceSnapshot = getWorkspaceSnapshot(),
): SessionGroup | undefined => {
  const currentKey = sessionGroupKey(workspaceSessionIds(currentSnapshot))
  return groups.find(
    (group) => group.sessions.includes(sessionId) && group.key !== currentKey,
  )
}

/**
 * Puts a remembered arrangement back and focuses the session that was
 * clicked.
 *
 * Returns the pane showing that session, or null when the arrangement can no
 * longer be drawn — a stale value, or a shape the grid no longer allows. The
 * caller then falls back to changing the focused pane, so a click never does
 * nothing.
 */
export const restoreSessionGroup = (
  group: SessionGroup,
  sessionId: string,
  exists: (id: string) => boolean,
  store: WorkspaceStore = workspaceStore,
): string | null => {
  /* A remembered shape is only brought back if everything it shows is still
     there. A group with a deleted session in it would open a pane onto
     nothing, and the workspace only prunes deleted sessions when the lists
     say they changed — which a restore does not. */
  if (!group.sessions.every((id) => exists(id))) return null
  restoring = true
  let replaced = false
  try {
    replaced = store.replace(group.arrangement)
  } finally {
    restoring = false
  }
  if (!replaced) return null
  const pane = store
    .getSnapshot()
    .panes.find((item) => item.context?.sessionId === sessionId)
  if (!pane) return null
  store.setActivePane(pane.id)
  return pane.id
}

/** Forgets one arrangement. */
export const forgetSessionGroup = (key: string): void => {
  writeSessionGroups(readSessionGroups().filter((group) => group.key !== key))
}

/** Forgets every arrangement. */
export const forgetAllSessionGroups = (): void => {
  writeSessionGroups([])
}
