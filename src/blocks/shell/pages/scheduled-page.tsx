"use client"

import * as React from "react"
import { ClockIcon, PlusIcon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/button"
import { Input } from "@/components/input"
import { Switch } from "@/components/switch"
import { Textarea } from "@/components/textarea"
import { useComposerVariant } from "@/blocks/prompt-input/composer-variant"
import { readStorage, writeStorage } from "@/lib/storage"
import { PageShell } from "./page-shell"

type ScheduledItem = {
  id: string
  mode: "chat" | "code"
  name: string
  cadence: string
  prompt: string
  enabled: boolean
  updatedAt: number
}

const STORAGE_KEY = "tavi.scheduled.v1"

function loadScheduled(): ScheduledItem[] {
  const raw = readStorage(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is ScheduledItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        (item.mode === "chat" || item.mode === "code") &&
        typeof item.name === "string",
    )
  } catch {
    return []
  }
}

export function ScheduledPage() {
  const { variant } = useComposerVariant()
  const [items, setItems] = React.useState<ScheduledItem[]>(() => loadScheduled())

  const save = React.useCallback((next: ScheduledItem[]) => {
    setItems(next)
    writeStorage(STORAGE_KEY, JSON.stringify(next))
  }, [])

  const scoped = React.useMemo(
    () =>
      items
        .filter((item) => item.mode === variant)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [items, variant],
  )

  function createItem() {
    const next: ScheduledItem = {
      id: `sched-${Date.now()}`,
      mode: variant,
      name: variant === "code" ? "Untitled scheduled check" : "Untitled scheduled prompt",
      cadence: "Daily at 09:00",
      prompt: "",
      enabled: false,
      updatedAt: Date.now(),
    }
    save([next, ...items])
  }

  function updateItem(id: string, patch: Partial<Omit<ScheduledItem, "id" | "mode">>) {
    save(
      items.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: Date.now() } : item,
      ),
    )
  }

  function removeItem(id: string) {
    save(items.filter((item) => item.id !== id))
  }

  return (
    <PageShell
      title="Scheduled"
      badge={variant === "code" ? "Code" : "Chat"}
      actions={
        <Button size="sm" onClick={createItem}>
          <PlusIcon className="size-4" />
          New schedule
        </Button>
      }
    >
      <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        Schedule definitions are saved locally. Background timer execution is not connected yet.
      </p>

      {scoped.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex max-w-md flex-col gap-3">
            <div className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
              <ClockIcon className="size-4" />
            </div>
            <h2 className="text-base font-medium text-foreground">
              No {variant === "code" ? "code" : "chat"} schedules yet
            </h2>
            <p className="text-sm text-muted-foreground">
              Define recurring prompts to run on a schedule for your {variant === "code" ? "Code" : "Chat"} workflows.
            </p>
            <div>
              <Button size="sm" onClick={createItem}>
                <PlusIcon className="size-4" />
                Create schedule
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {scoped.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <Input
                    value={item.name}
                    onChange={(e) => updateItem(item.id, { name: e.target.value })}
                    aria-label="Schedule name"
                    className="h-8 max-w-xs text-sm font-medium"
                  />
                  <Input
                    value={item.cadence}
                    onChange={(e) => updateItem(item.id, { cadence: e.target.value })}
                    aria-label="Schedule cadence"
                    placeholder="e.g. Daily at 09:00"
                    className="h-8 max-w-44 text-xs"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={item.enabled}
                    onCheckedChange={(checked) => updateItem(item.id, { enabled: checked })}
                    aria-label={`Enable ${item.name}`}
                  />
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => removeItem(item.id)}
                  >
                    <Trash2Icon className="size-3.5" />
                  </Button>
                </div>
              </div>
              <Textarea
                value={item.prompt}
                onChange={(e) => updateItem(item.id, { prompt: e.target.value })}
                placeholder="Prompt to run when triggered…"
                className="min-h-20 resize-y text-xs"
              />
            </div>
          ))}
        </div>
      )}
    </PageShell>
  )
}
