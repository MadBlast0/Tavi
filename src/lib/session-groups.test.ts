/**
 * Remembered arrangements, checked.
 *
 * A group is a set of sessions and the shape they were seen in. The tests
 * below are about the two halves of that: what makes a set worth keeping,
 * and what a click on one of its sessions is allowed to bring back.
 *
 * Storage is faked here because the module is about what is stored, not
 * about the browser. The fake is a plain map, so a test can read back
 * exactly what the module wrote.
 */

import { test, beforeEach } from "node:test"
import assert from "node:assert/strict"

const memory = new Map<string, string>()

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, String(value))
    },
    removeItem: (key: string) => {
      memory.delete(key)
    },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() {
      return memory.size
    },
    clear: () => memory.clear(),
  },
})

import {
  createWorkspaceStore,
  serializeWorkspace,
  type WorkspaceSnapshot,
} from "./workspace-state.ts"
import {
  MIN_GROUP_SESSIONS,
  decodeSessionGroups,
  findSessionGroup,
  forgetAllSessionGroups,
  rememberSessionGroup,
  restoreSessionGroup,
  sessionGroupKey,
  workspaceSessionIds,
  type SessionGroup,
} from "./session-groups.ts"

beforeEach(() => {
  memory.clear()
})

/** A store showing those sessions, in the order given. */
const workspaceOf = (sessionIds: string[]) => {
  const store = createWorkspaceStore()
  for (const sessionId of sessionIds) {
    store.addPane("chat", { title: sessionId, context: { sessionId } })
  }
  return store
}

test("a set of sessions has one name whatever order it is given in", () => {
  assert.equal(sessionGroupKey(["b", "a"]), sessionGroupKey(["a", "b"]))
  assert.equal(sessionGroupKey(["a", "a", "b"]), sessionGroupKey(["a", "b"]))
  assert.notEqual(sessionGroupKey(["a", "b"]), sessionGroupKey(["a", "c"]))
})

test("the sessions a workspace shows are read from its panes, in order", () => {
  const store = workspaceOf(["first", "second"])
  assert.deepEqual(workspaceSessionIds(store.getSnapshot()), ["first", "second"])
})

test("one session is not an arrangement to remember", () => {
  assert.equal(MIN_GROUP_SESSIONS, 2)
  const store = workspaceOf(["only"])
  assert.equal(rememberSessionGroup(store.getSnapshot()), null)
  assert.deepEqual(decodeSessionGroups(memory.get("tavi.workspace.groups.v1")), [])
})

test("a split of two or more is remembered, newest first", () => {
  const first = workspaceOf(["a", "b"])
  assert.ok(rememberSessionGroup(first.getSnapshot()))
  const second = workspaceOf(["c", "d", "e"])
  assert.ok(rememberSessionGroup(second.getSnapshot()))

  const groups = decodeSessionGroups(memory.get("tavi.workspace.groups.v1"))
  assert.equal(groups.length, 2)
  assert.deepEqual(groups[0].sessions, ["c", "d", "e"])
  assert.deepEqual(groups[1].sessions, ["a", "b"])
})

test("remembering a set again does not make a second copy, and a used one moves to the front", () => {
  const first = workspaceOf(["a", "b"])
  rememberSessionGroup(first.getSnapshot())
  const second = workspaceOf(["c", "d"])
  rememberSessionGroup(second.getSnapshot())

  /* Using the first set again changes which pane has the focus, which is
     part of coming back to it, so it is written and moves to the front. */
  const focused = first.getSnapshot().panes[0]
  first.setActivePane(focused.id)
  rememberSessionGroup(first.getSnapshot())

  const groups = decodeSessionGroups(memory.get("tavi.workspace.groups.v1"))
  assert.equal(groups.length, 2, "no duplicate for the same set")
  assert.deepEqual(groups[0].sessions, ["a", "b"])
})

test("a saved group must be about exactly the sessions it names", () => {
  const store = workspaceOf(["a", "b"])
  const saved = serializeWorkspace(store.getSnapshot())!
  const arrangement = JSON.parse(saved) as Record<string, unknown>
  const raw = JSON.stringify([
    {
      key: sessionGroupKey(["a", "b"]),
      sessions: ["a", "b"],
      arrangement,
      touchedAt: Date.now(),
    },
  ])
  assert.equal(decodeSessionGroups(raw).length, 1, "a group that agrees with its shape is kept")

  const wrongSessions = JSON.stringify([
    {
      key: sessionGroupKey(["a", "c"]),
      sessions: ["a", "c"],
      arrangement,
      touchedAt: Date.now(),
    },
  ])
  assert.equal(decodeSessionGroups(wrongSessions).length, 0, "a shape naming another set is refused")
})

test("a group of one is dropped on the way in", () => {
  const store = workspaceOf(["a"])
  const saved = serializeWorkspace(store.getSnapshot())!
  const arrangement = JSON.parse(saved) as Record<string, unknown>
  const raw = JSON.stringify([
    {
      key: sessionGroupKey(["a"]),
      sessions: ["a"],
      arrangement,
      touchedAt: Date.now(),
    },
  ])
  assert.equal(decodeSessionGroups(raw).length, 0)
})

test("a group is found from any of its sessions, but not while it is already open", () => {
  const first = workspaceOf(["a", "b"])
  rememberSessionGroup(first.getSnapshot())
  const second = workspaceOf(["c", "d"])
  rememberSessionGroup(second.getSnapshot())

  const current = workspaceOf(["x", "y"]).getSnapshot()
  assert.deepEqual(findSessionGroup("a", undefined, current)?.sessions, ["a", "b"])
  assert.deepEqual(findSessionGroup("d", undefined, current)?.sessions, ["c", "d"])

  const open = workspaceOf(["a", "b"]).getSnapshot()
  assert.equal(findSessionGroup("a", undefined, open), undefined, "nothing to restore when it is already there")
})

test("restoring puts the whole shape back and focuses the session that was clicked", () => {
  const store = workspaceOf(["a", "b", "c"])
  rememberSessionGroup(store.getSnapshot())

  const current = workspaceOf(["x", "y"])
  const group = findSessionGroup("b", undefined, current.getSnapshot())!
  const paneId = restoreSessionGroup(group, "b", () => true, current)

  assert.ok(paneId)
  const restored = current.getSnapshot()
  assert.deepEqual(
    restored.panes.map((pane) => pane.context?.sessionId),
    ["a", "b", "c"],
  )
  assert.equal(restored.activePaneId, paneId)
  assert.equal(restored.panes.find((pane) => pane.id === paneId)?.context?.sessionId, "b")
})

test("a group with a session that is gone is not restored", () => {
  const store = workspaceOf(["a", "b"])
  rememberSessionGroup(store.getSnapshot())
  const current = workspaceOf(["x", "y"])
  const group = findSessionGroup("a", undefined, current.getSnapshot())!

  const paneId = restoreSessionGroup(group, "a", (id) => id !== "b", current)
  assert.equal(paneId, null)
  assert.deepEqual(
    current.getSnapshot().panes.map((pane) => pane.context?.sessionId),
    ["x", "y"],
    "a refused restore leaves the workspace alone",
  )
})

test("forgetting every group leaves nothing to restore", () => {
  rememberSessionGroup(workspaceOf(["a", "b"]).getSnapshot())
  assert.equal(decodeSessionGroups(memory.get("tavi.workspace.groups.v1")).length, 1)
  forgetAllSessionGroups()
  assert.deepEqual(decodeSessionGroups(memory.get("tavi.workspace.groups.v1")), [])
})

test("a corrupt store reads as no groups rather than as a crash", () => {
  assert.deepEqual(decodeSessionGroups("not json"), [])
  assert.deepEqual(decodeSessionGroups(JSON.stringify({ nope: true })), [])
  assert.deepEqual(
    decodeSessionGroups(JSON.stringify([{ key: "", sessions: [], touchedAt: 0 }])),
    [],
  )
})

/* A type-only guard: the module's public shape must stay serializable. */
const _group: SessionGroup | null = null
void _group
const _snapshot: WorkspaceSnapshot | null = null
void _snapshot
