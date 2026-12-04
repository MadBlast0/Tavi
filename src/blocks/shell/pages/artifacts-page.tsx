"use client"

import * as React from "react"
import {
  CheckIcon,
  CopyIcon,
  PlusIcon,
  SearchIcon,
  ShapesIcon,
  Trash2Icon,
} from "lucide-react"

import { Button } from "@/components/button"
import { Input } from "@/components/input"
import { Textarea } from "@/components/textarea"
import { useComposerVariant } from "@/blocks/prompt-input/composer-variant"
import { readStorage, writeStorage } from "@/lib/storage"
import { cn } from "@/lib/utils"
import { PageShell } from "./page-shell"

type ArtifactRecord = {
  id: string
  mode: "chat" | "code"
  title: string
  kind: "note" | "code"
  content: string
  updatedAt: number
}

const STORAGE_KEY = "tavi.artifacts.v1"

function loadArtifacts(): ArtifactRecord[] {
  const raw = readStorage(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is ArtifactRecord =>
        Boolean(item) &&
        typeof item.id === "string" &&
        (item.mode === "chat" || item.mode === "code") &&
        typeof item.title === "string" &&
        typeof item.content === "string",
    )
  } catch {
    return []
  }
}

export function ArtifactsPage() {
  const { variant } = useComposerVariant()
  const [items, setItems] = React.useState<ArtifactRecord[]>(() => loadArtifacts())
  const [query, setQuery] = React.useState("")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)

  const save = React.useCallback((next: ArtifactRecord[]) => {
    setItems(next)
    writeStorage(STORAGE_KEY, JSON.stringify(next))
  }, [])

  const scoped = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return items
      .filter((item) => item.mode === variant)
      .filter((item) => !q || item.title.toLowerCase().includes(q) || item.content.toLowerCase().includes(q))
      .sort((a, b) => b.updatedAt - a.updatedAt)
  }, [items, variant, query])

  const selected = React.useMemo(
    () => scoped.find((item) => item.id === selectedId) ?? scoped[0] ?? null,
    [scoped, selectedId],
  )

  function createArtifact() {
    const id = `art-${Date.now()}`
    const next: ArtifactRecord = {
      id,
      mode: variant,
      title: variant === "code" ? "Untitled snippet" : "Untitled artifact",
      kind: variant === "code" ? "code" : "note",
      content: "",
      updatedAt: Date.now(),
    }
    save([next, ...items])
    setSelectedId(id)
  }

  function updateSelected(patch: Partial<Pick<ArtifactRecord, "title" | "content" | "kind">>) {
    if (!selected) return
    save(
      items.map((item) =>
        item.id === selected.id
          ? { ...item, ...patch, updatedAt: Date.now() }
          : item,
      ),
    )
  }

  function deleteArtifact(id: string) {
    save(items.filter((item) => item.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  async function copySelected() {
    if (!selected) return
    await navigator.clipboard.writeText(selected.content)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <PageShell
      title="Artifacts"
      badge={variant === "code" ? "Code" : "Chat"}
      actions={
        <Button size="sm" onClick={createArtifact}>
          <PlusIcon className="size-4" />
          New artifact
        </Button>
      }
    >
      <div className="relative max-w-sm">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${variant === "code" ? "code" : "chat"} artifacts…`}
          className="h-8 pl-8 text-xs"
        />
      </div>

      {scoped.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex max-w-md flex-col gap-3">
            <div className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
              <ShapesIcon className="size-4" />
            </div>
            <h2 className="text-base font-medium text-foreground">
              No {variant === "code" ? "code" : "chat"} artifacts yet
            </h2>
            <p className="text-sm text-muted-foreground">
              Save reusable {variant === "code" ? "snippets, specs, and scripts" : "notes, drafts, and references"} for your {variant === "code" ? "Code" : "Chat"} sessions.
            </p>
            <div>
              <Button size="sm" onClick={createArtifact}>
                <PlusIcon className="size-4" />
                Create artifact
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[240px_1fr]">
          <div className="flex flex-col gap-1">
            {scoped.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                  selected?.id === item.id
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )}
              >
                <span className="truncate">{item.title || "Untitled"}</span>
              </button>
            ))}
          </div>

          {selected ? (
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <Input
                  value={selected.title}
                  onChange={(e) => updateSelected({ title: e.target.value })}
                  aria-label="Artifact title"
                  className="h-8 text-sm font-medium"
                />
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Copy artifact"
                    onClick={() => void copySelected()}
                  >
                    {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
                  </Button>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Delete artifact"
                    onClick={() => deleteArtifact(selected.id)}
                  >
                    <Trash2Icon className="size-3.5" />
                  </Button>
                </div>
              </div>
              <Textarea
                value={selected.content}
                onChange={(e) => updateSelected({ content: e.target.value })}
                placeholder="Write or paste artifact content…"
                className={cn(
                  "min-h-64 resize-y text-sm",
                  selected.kind === "code" && "font-mono text-xs",
                )}
              />
            </div>
          ) : null}
        </div>
      )}
    </PageShell>
  )
}
