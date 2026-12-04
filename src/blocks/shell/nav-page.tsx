"use client"

import * as React from "react"
import { useComposerVariant } from "@/blocks/prompt-input/composer-variant"

export type NavPage =
  | "session"
  | "projects"
  | "artifacts"
  | "scheduled"
  | "routines"
  | "customize"

type NavPageContextValue = {
  page: NavPage
  setPage: (page: NavPage) => void
}

const NavPageContext = React.createContext<NavPageContextValue>({
  page: "session",
  setPage: () => {},
})

export function NavPageProvider({ children }: { children: React.ReactNode }) {
  const { variant } = useComposerVariant()
  const [page, setPage] = React.useState<NavPage>("session")

  React.useEffect(() => {
    if (variant === "code" && page === "projects") {
      setPage("session")
    } else if (variant === "chat" && page === "routines") {
      setPage("session")
    }
  }, [variant, page])

  const value = React.useMemo(() => ({ page, setPage }), [page])

  return (
    <NavPageContext.Provider value={value}>{children}</NavPageContext.Provider>
  )
}

export function useNavPage() {
  return React.useContext(NavPageContext)
}
