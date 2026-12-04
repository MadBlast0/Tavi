"use client"

import * as React from "react"
import { SlidersHorizontalIcon } from "lucide-react"

import { Button } from "@/components/button"
import { Textarea } from "@/components/textarea"
import { useComposerVariant } from "@/blocks/prompt-input/composer-variant"
import { OPEN_SETTINGS } from "@/lib/open-settings"
import { readStorage, writeStorage } from "@/lib/storage"
import { PageShell } from "./page-shell"

type CustomizeState = {
  chatInstructions: string
  codeInstructions: string
}

const STORAGE_KEY = "tavi.customize.v1"

function loadCustomize(): CustomizeState {
  const raw = readStorage(STORAGE_KEY)
  if (!raw) return { chatInstructions: "", codeInstructions: "" }
  try {
    const parsed = JSON.parse(raw) as Partial<CustomizeState>
    return {
      chatInstructions: typeof parsed.chatInstructions === "string" ? parsed.chatInstructions : "",
      codeInstructions: typeof parsed.codeInstructions === "string" ? parsed.codeInstructions : "",
    }
  } catch {
    return { chatInstructions: "", codeInstructions: "" }
  }
}

export function CustomizePage() {
  const { variant } = useComposerVariant()
  const [state, setState] = React.useState<CustomizeState>(() => loadCustomize())

  const value = variant === "code" ? state.codeInstructions : state.chatInstructions

  function updateInstructions(nextValue: string) {
    const next: CustomizeState =
      variant === "code"
        ? { ...state, codeInstructions: nextValue }
        : { ...state, chatInstructions: nextValue }
    setState(next)
    writeStorage(STORAGE_KEY, JSON.stringify(next))
  }

  function openSettings(section?: string) {
    window.dispatchEvent(new CustomEvent(OPEN_SETTINGS, { detail: section }))
  }

  return (
    <PageShell
      title="Customize"
      badge={variant === "code" ? "Code" : "Chat"}
      actions={
        <Button size="sm" variant="outline" onClick={() => openSettings()}>
          <SlidersHorizontalIcon className="size-4" />
          Open settings
        </Button>
      }
    >
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-medium text-foreground">
            {variant === "code" ? "Code instructions" : "Chat instructions"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {variant === "code"
              ? "Preferences and conventions saved for Code sessions."
              : "Preferences and tone instructions saved for Chat conversations."}
          </p>
        </div>
        <Textarea
          value={value}
          onChange={(e) => updateInstructions(e.target.value)}
          placeholder={
            variant === "code"
              ? "e.g. Prefer TypeScript strict types, run tests after edits…"
              : "e.g. Keep answers concise and direct…"
          }
          className="min-h-36 resize-y text-sm"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div>
            <h3 className="text-sm font-medium text-foreground">Appearance & fonts</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Theme, color palette, and typography settings.
            </p>
          </div>
          <div>
            <Button size="sm" variant="outline" onClick={() => openSettings("general")}>
              Configure appearance
            </Button>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div>
            <h3 className="text-sm font-medium text-foreground">Providers & keys</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Manage API keys and local CLI coding providers.
            </p>
          </div>
          <div>
            <Button size="sm" variant="outline" onClick={() => openSettings("keys")}>
              Manage providers
            </Button>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
