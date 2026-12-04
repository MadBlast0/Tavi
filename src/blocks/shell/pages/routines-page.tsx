"use client"

import * as React from "react"
import { PlusIcon, Trash2Icon, ZapIcon } from "lucide-react"

import { Button } from "@/components/button"
import { Input } from "@/components/input"
import { Textarea } from "@/components/textarea"
import { readStorage, writeStorage } from "@/lib/storage"
import { PageShell } from "./page-shell"

type RoutineItem = {
  id: string
  name: string
  trigger: string
  instructions: string
  updatedAt: number
}

const STORAGE_KEY = "tavi.routines.v1"

function loadRoutines(): RoutineItem[] {
  const raw = readStorage(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is RoutineItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string",
    )
  } catch {
    return []
  }
}

export function RoutinesPage() {
  const [items, setItems] = React.useState<RoutineItem[]>(() => loadRoutines())

  const save = React.useCallback((next: RoutineItem[]) => {
    setItems(next)
    writeStorage(STORAGE_KEY, JSON.stringify(next))
  }, [])

  function createRoutine() {
    const next: RoutineItem = {
      id: `routine-${Date.now()}`,
      name: "Untitled routine",
      trigger: "Manual",
      instructions: "",
      updatedAt: Date.now(),
    }
    save([next, ...items])
  }

  function updateRoutine(id: string, patch: Partial<Omit<RoutineItem, "id">>) {
    save(
      items.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: Date.now() } : item,
      ),
    )
  }

  function removeRoutine(id: string) {
    save(items.filter((item) => item.id !== id))
  }

  return (
    <PageShell
      title="Routines"
      badge="Code"
      actions={
        <Button size="sm" onClick={createRoutine}>
          <PlusIcon className="size-4" />
          New routine
        </Button>
      }
    >
      <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        Routines are saved locally. Automated background execution is not connected yet.
      </p>

      {items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex max-w-md flex-col gap-3">
            <div className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
              <ZapIcon className="size-4" />
            </div>
            <h2 className="text-base font-medium text-foreground">
              No coding routines yet
            </h2>
            <p className="text-sm text-muted-foreground">
              Capture repeatable repository workflows such as triage, test checks, or PR preparation.
            </p>
            <div>
              <Button size="sm" onClick={createRoutine}>
                <PlusIcon className="size-4" />
                Create routine
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <Input
                    value={item.name}
                    onChange={(e) => updateRoutine(item.id, { name: e.target.value })}
                    aria-label="Routine name"
                    className="h-8 max-w-xs text-sm font-medium"
                  />
                  <Input
                    value={item.trigger}
                    onChange={(e) => updateRoutine(item.id, { trigger: e.target.value })}
                    aria-label="Routine trigger"
                    placeholder="Trigger"
                    className="h-8 max-w-44 text-xs"
                  />
                </div>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Delete ${item.name}`}
                  onClick={() => removeRoutine(item.id)}
                >
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
              <Textarea
                value={item.instructions}
                onChange={(e) => updateRoutine(item.id, { instructions: e.target.value })}
                placeholder="Steps or prompt for this routine…"
                className="min-h-24 resize-y font-mono text-xs"
              />
            </div>
          ))}
        </div>
      )}
    </PageShell>
  )
}
