"use client"

import * as React from "react"
import {
  FolderIcon,
  FolderOpenIcon,
  FolderPlusIcon,
  MessageSquarePlusIcon,
  Trash2Icon,
} from "lucide-react"

import { Button } from "@/components/button"
import { useComposerVariant } from "@/blocks/prompt-input/composer-variant"
import { useNewThread, useThreadBridge } from "@/blocks/prompt-input/thread-bridge"
import { useNavPage } from "@/blocks/shell/nav-page"
import { PageShell } from "./page-shell"
import { supportsDirectoryPicker } from "@/lib/fs-access"
import { isDesktopApp } from "@/lib/desktop"
import { listSessions, onSessionsChanged, type StoredSession } from "@/lib/sessions"
import {
  forgetWorkspace,
  listWorkspaces,
  pickWorkspace,
  type Workspace,
} from "@/lib/workspace"

export function ProjectsPage() {
  const { setPage } = useNavPage()
  const { setVariant } = useComposerVariant()
  const newThread = useNewThread()
  const bridge = useThreadBridge()

  const [workspaces, setWorkspaces] = React.useState<Workspace[]>([])
  const [sessions, setSessions] = React.useState<StoredSession[]>(() => listSessions())
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const canPick = isDesktopApp() || supportsDirectoryPicker()

  const refresh = React.useCallback(async () => {
    try {
      const next = await listWorkspaces()
      setWorkspaces(next)
      setError(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load projects.")
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void refresh()
    return onSessionsChanged(() => setSessions(listSessions()))
  }, [refresh])

  async function onAddFolder() {
    setError(null)
    try {
      const added = await pickWorkspace()
      if (added) await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open folder.")
    }
  }

  async function onRemove(id: string) {
    setError(null)
    try {
      await forgetWorkspace(id)
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove folder.")
    }
  }

  function onStartChat() {
    setVariant("chat")
    setPage("session")
    newThread("chat")
  }

  function onOpenSession(id: string) {
    setVariant("code")
    setPage("session")
    bridge.functions.current?.open(id)
  }

  return (
    <PageShell
      title="Projects"
      actions={
        <>
          {canPick ? (
            <Button size="sm" onClick={() => void onAddFolder()}>
              <FolderPlusIcon className="size-4" />
              New project
            </Button>
          ) : null}
          <Button size="sm" variant="outline" onClick={onStartChat}>
            <MessageSquarePlusIcon className="size-4" />
            New chat
          </Button>
        </>
      }
    >
      {error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading projects…</p>
      ) : workspaces.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex max-w-lg flex-col gap-3">
            <div className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
              <FolderIcon className="size-4" />
            </div>
            <h2 className="text-lg font-medium text-foreground">
              Organize your work by folder
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Add a local project folder to keep its sessions grouped in the sidebar and give Code sessions direct access to its files.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {canPick ? (
                <Button size="sm" onClick={() => void onAddFolder()}>
                  <FolderOpenIcon className="size-4" />
                  Open folder
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Folder selection requires the desktop app or a browser supporting the File System Access API.
                </p>
              )}
              <Button size="sm" variant="outline" onClick={onStartChat}>
                Start a chat
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {workspaces.map((ws) => {
            const linked = sessions.filter((s) => s.folder === ws.id && !s.archivedAt)
            return (
              <div
                key={ws.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                      <FolderIcon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {ws.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {ws.missing
                          ? "Folder moved or unavailable"
                          : `${linked.length} ${linked.length === 1 ? "session" : "sessions"}`}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Remove ${ws.name}`}
                    onClick={() => void onRemove(ws.id)}
                  >
                    <Trash2Icon className="size-3.5" />
                  </Button>
                </div>

                {linked.length > 0 ? (
                  <div className="flex flex-col gap-1 border-t border-border/60 pt-2">
                    {linked.slice(0, 3).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onOpenSession(s.id)}
                        className="flex items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        <span className="truncate">{s.title || "Untitled session"}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </PageShell>
  )
}
