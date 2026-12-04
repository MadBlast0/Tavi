"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

/**
 * Shared layout container for work-area pages (Projects, Artifacts, Scheduled,
 * Routines, Customize).
 *
 * Follows `docs/layout.md`: fills `h-svh`, pads below the 28px title bar
 * (`pt-(--shell-top-bar-h)`), and owns a single `overflow-y-auto` scroll
 * region so the window itself never scrolls.
 */
export function PageShell({
  title,
  badge,
  actions,
  children,
  className,
}: {
  title: string
  badge?: string
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <main
      className={cn(
        "flex h-svh min-h-0 flex-1 flex-col bg-background pt-(--shell-top-bar-h)",
        className,
      )}
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-8">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-normal tracking-tight text-foreground">
                {title}
              </h1>
              {badge ? (
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {badge}
                </span>
              ) : null}
            </div>
            {actions ? (
              <div className="flex items-center gap-2">{actions}</div>
            ) : null}
          </header>
          {children}
        </div>
      </div>
    </main>
  )
}
