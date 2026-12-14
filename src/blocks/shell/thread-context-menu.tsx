"use client"

import * as React from "react"
import {
  AppWindowIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  BellIcon,
  BellOffIcon,
  CircleCheckIcon,
  CloudIcon,
  CodeIcon,
  CoffeeIcon,
  Columns2Icon,
  CopyIcon,
  EllipsisIcon,
  FolderOpenIcon,
  GitForkIcon,
  MailIcon,
  MailOpenIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  Trash2Icon,
} from "lucide-react"

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/context-menu"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/dropdown-menu"
import { Button } from "@/components/button"
import { Input } from "@/components/input"
import { SidebarMenuAction, SidebarMenuItem } from "@/components/sidebar"
import {
  clearChatUnread,
  deleteChat,
  forkChat,
  markChatUnread,
  renameChat,
  setChatArchived,
  toggleMuteChat,
  togglePinChat,
} from "@/lib/chats"
import {
  clearSessionUnread,
  deleteSession,
  forkSession,
  markSessionUnread,
  renameSession,
  setSessionArchived,
  toggleMuteSession,
  togglePinSession,
} from "@/lib/sessions"
import {
  forgetConversation,
  isRunning,
  stopConversation,
  subscribeStatuses,
} from "@/lib/conversation"
import { clearSessionDock } from "@/lib/session-dock"
import { getWorkspaceSnapshot, removePane } from "@/lib/workspace-state"
import type { RailThread } from "./rail-thread"
import { cn } from "@/lib/utils"

/** What the menu is acting on, and what it is doing about it. */
type Pending =
  | { kind: "rename"; thread: RailThread }
  | { kind: "delete"; thread: RailThread }
  | null

/**
 * The pieces of a menu the thread actions are drawn with.
 *
 * The row has two menus: the one a right-click opens and the one behind its
 * hover button. They are different primitives with the same parts, so the
 * list of actions is written once and handed the parts of whichever menu is
 * drawing it. A second copy of the list would be a second place for an action
 * to be added to one menu and left out of the other.
 */
type MenuItemPart = React.ComponentType<{
  children?: React.ReactNode
  onClick?: () => void
  disabled?: boolean
  title?: string
  variant?: "default" | "destructive"
}>
type MenuContainerPart = React.ComponentType<{ children?: React.ReactNode }>
type MenuParts = {
  Item: MenuItemPart
  Separator: React.ComponentType
  Sub: MenuContainerPart
  SubTrigger: MenuContainerPart
  SubContent: MenuContainerPart
  /** The right-hand slot a shortcut would sit in. */
  Hint: MenuContainerPart
}

const CONTEXT_MENU_PARTS: MenuParts = {
  Item: ContextMenuItem,
  Separator: ContextMenuSeparator,
  Sub: ContextMenuSub,
  SubTrigger: ContextMenuSubTrigger,
  SubContent: ContextMenuSubContent,
  Hint: ContextMenuShortcut,
}

const DROPDOWN_MENU_PARTS: MenuParts = {
  Item: DropdownMenuItem,
  Separator: DropdownMenuSeparator,
  Sub: DropdownMenuSub,
  SubTrigger: DropdownMenuSubTrigger,
  SubContent: DropdownMenuSubContent,
  Hint: DropdownMenuShortcut,
}

/**
 * Everything the thread menus can do to one thread, and the dialogs that
 * confirm the two of them that cannot be undone in place.
 *
 * Both menus draw from this one set, so an action behaves the same whichever
 * way it was reached.
 */
function useThreadMenu(thread: RailThread) {
  const [pending, setPending] = React.useState<Pending>(null)
  const [draftTitle, setDraftTitle] = React.useState("")
  const running = React.useSyncExternalStore(
    subscribeStatuses,
    () => isRunning(thread.id),
    () => false,
  )

  /**
   * The store that holds this thread.
   *
   * A chat and a session are different objects in different places, so the menu
   * acts on the one the thread actually belongs to rather than on whichever
   * store happened to be in front of it.
   */
  const actions =
    thread.side === "chat"
      ? {
          remove: deleteChat,
          rename: renameChat,
          togglePin: togglePinChat,
          toggleMute: toggleMuteChat,
          setArchived: setChatArchived,
          fork: forkChat,
          markUnread: markChatUnread,
          clearUnread: clearChatUnread,
        }
      : {
          remove: deleteSession,
          rename: renameSession,
          togglePin: togglePinSession,
          toggleMute: toggleMuteSession,
          setArchived: setSessionArchived,
          fork: forkSession,
          markUnread: markSessionUnread,
          clearUnread: clearSessionUnread,
        }

  function commitRename() {
    if (pending?.kind === "rename") actions.rename(pending.thread.id, draftTitle)
    setPending(null)
  }

  function commitDelete() {
    if (pending?.kind === "delete") {
      const id = pending.thread.id
      stopConversation(id)
      forgetConversation(id)
      for (const pane of getWorkspaceSnapshot().panes) {
        if (pane.context?.sessionId === id) removePane(pane.id)
      }
      clearSessionDock(id)
      actions.remove(id)
    }
    setPending(null)
  }

  return {
    running,
    unread: Boolean(thread.unreadAt),
    pin: () => actions.togglePin(thread.id),
    markUnread: () =>
      thread.unreadAt
        ? actions.clearUnread(thread.id)
        : actions.markUnread(thread.id),
    mute: () => actions.toggleMute(thread.id),
    archive: () => actions.setArchived(thread.id, !thread.archivedAt),
    /* Forking is for trying another direction in a repository, so it is
       offered on a session and not on a chat — where the thread is the
       conversation rather than a branch point. */
    fork:
      thread.side === "code" ? () => actions.fork(thread.id) : undefined,
    copyId: async () => {
      try {
        await navigator.clipboard.writeText(thread.id)
      } catch {
        /* Clipboard refused. Nothing else to do, and the id is on the row's own
           title attribute if it is ever needed. */
      }
    },
    rename: () => {
      setDraftTitle(thread.title)
      setPending({ kind: "rename", thread })
    },
    remove: () => setPending({ kind: "delete", thread }),
    dialogs: (
      <>
        {/* Rename is a dialog rather than inline editing in the row. The row is
            28px tall in a rail that can be 200px wide; a text field inline would
            either clip its own contents or force the row to resize under the
            pointer that opened it. */}
        <Dialog
          open={pending?.kind === "rename"}
          onOpenChange={(open) => {
            if (!open) setPending(null)
          }}
        >
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Rename thread</DialogTitle>
              <DialogDescription>
                The name it is listed under in the rail.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <Input
                value={draftTitle}
                onChange={(event) => setDraftTitle(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") commitRename()
                }}
                aria-label="Thread name"
              />
            </DialogBody>
            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={commitRename} disabled={!draftTitle.trim()}>
                Rename
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Every one of these apps confirms before deleting, and names the
            thread being deleted: the titles are the user's own words and often
            several near-identical ones, so "the thread" is not enough to act
            on. */}
        <Dialog
          open={pending?.kind === "delete"}
          onOpenChange={(open) => {
            if (!open) setPending(null)
          }}
        >
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Delete &quot;{thread.title}&quot;?</DialogTitle>
              <DialogDescription>
                This removes the thread and its whole conversation. It cannot be
                undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button variant="destructive" size="sm" onClick={commitDelete}>
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    ),
  }
}

/**
 * The list of actions, drawn into whichever menu is open.
 *
 * The shape follows what editors and agent apps put on the same row. The
 * actions this app can honour are live; the rest are drawn disabled and say
 * "Soon". Seeing where a thing will go is useful, and a row that looks
 * pressable and is not would be a lie about how much of the app exists. The
 * word is in the row rather than behind a hover because a disabled item takes
 * no pointer events, so its tooltip would never show.
 */
function ThreadMenuItems({
  parts,
  thread,
  menu,
  onOpenBeside,
  openBesideHint,
}: {
  parts: MenuParts
  thread: RailThread
  menu: ReturnType<typeof useThreadMenu>
  onOpenBeside?: () => void
  /** Why opening beside is unavailable; a defined hint disables the item. */
  openBesideHint?: string
}) {
  const { Item, Separator, Sub, SubTrigger, SubContent, Hint } = parts
  const notBuilt = (label: string, icon: React.ReactNode) => (
    <Item disabled>
      {icon}
      {label}
      <Hint>Soon</Hint>
    </Item>
  )
  return (
    <>
      {onOpenBeside ? (
        <Sub>
          <SubTrigger>Open in</SubTrigger>
          <SubContent>
            <Item
              onClick={onOpenBeside}
              disabled={Boolean(openBesideHint)}
              title={openBesideHint}
            >
              <Columns2Icon />
              Split view
            </Item>
            {notBuilt("New window", <AppWindowIcon />)}
            {notBuilt("VS Code", <CodeIcon />)}
            {notBuilt("Explorer", <FolderOpenIcon />)}
          </SubContent>
        </Sub>
      ) : null}

      <Item onClick={menu.pin}>
        {thread.pinnedAt ? <PinOffIcon /> : <PinIcon />}
        {thread.pinnedAt ? "Unpin" : "Pin"}
      </Item>

      <Item onClick={menu.markUnread}>
        {menu.unread ? <MailOpenIcon /> : <MailIcon />}
        {menu.unread ? "Mark as read" : "Mark as unread"}
      </Item>

      {notBuilt("Mark as completed", <CircleCheckIcon />)}

      {/* Mute is about being interrupted, not about the thread: a muted
          thread still runs, and its reply still lands in it. */}
      <Item onClick={menu.mute}>
        {thread.mutedAt ? <BellIcon /> : <BellOffIcon />}
        {thread.mutedAt ? "Unmute" : "Mute"}
      </Item>

      <Item onClick={menu.rename}>
        <PencilIcon />
        Rename
      </Item>

      {menu.fork ? (
        <Item onClick={menu.fork}>
          <GitForkIcon />
          Fork
        </Item>
      ) : null}

      <Item onClick={menu.copyId}>
        <CopyIcon />
        Copy ID
      </Item>

      <Separator />

      {/* A thread has no sections and no parent yet, so these two submenus
          exist for their shape and their contents say so. */}
      <Sub>
        <SubTrigger>Move to section</SubTrigger>
        <SubContent>
          <Item disabled>No sections yet</Item>
        </SubContent>
      </Sub>
      <Sub>
        <SubTrigger>Nest under</SubTrigger>
        <SubContent>
          <Item disabled>No nesting yet</Item>
        </SubContent>
      </Sub>

      <Separator />

      {notBuilt("Continue in cloud", <CloudIcon />)}
      {notBuilt("Keep awake for this session", <CoffeeIcon />)}

      <Separator />

      <Item
        onClick={menu.archive}
        disabled={!thread.archivedAt && menu.running}
      >
        {thread.archivedAt ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
        {thread.archivedAt
          ? "Unarchive"
          : menu.running
            ? "Archive (stop task first)"
            : "Archive"}
      </Item>

      <Item variant="destructive" onClick={menu.remove}>
        <Trash2Icon />
        Delete
      </Item>
    </>
  )
}

/**
 * The row's two menus, and the dialogs they can open.
 *
 * The row is the right-click menu's trigger, and the hover button is the
 * dropdown's. Both are drawn here because they act on the same thread and share
 * the same confirmation dialogs: two owners of that state would be two dialogs
 * that could be open at once.
 *
 * `children` is a render prop because the hover button has to sit inside the
 * row's own <li> (the right-click trigger), next to the button and the badge.
 *
 * It is also handed whether the row is *acting* — hovered, focused from the
 * keyboard, or with a menu open — because the row shows one of two things in
 * the same corner: its timestamp, or this button. Two separate conditions, one
 * on each element, would disagree at the edges (a menu open with the pointer
 * already moved into it), and the row would draw both at once.
 */
export function ThreadMenus({
  thread,
  onOpenBeside,
  openBesideHint,
  children,
}: {
  thread: RailThread
  onOpenBeside?: () => void
  openBesideHint?: string
  children: (moreButton: React.ReactNode, acting: boolean) => React.ReactNode
}) {
  const menu = useThreadMenu(thread)
  const [hovering, setHovering] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const [keyFocus, setKeyFocus] = React.useState(false)
  const acting = hovering || open || keyFocus

  return (
    <>
      <ContextMenu onOpenChange={setOpen}>
        {/* `data-popup-open:inset-ring-0` turns off the ring Base UI paints on
            a trigger while its menu is open. That ring is right for a trigger
            that is a button in its own right and wrong here: the trigger is not
            what the user sees, the row inside it is, and the row clips its own
            corners — so the ring came through as four square corners floating
            around the title. The row already shows hover and open states, and
            the open state here is the menu itself.

            `render` makes the trigger the row's own <li> rather than a wrapper
            around it, which is both valid inside the rail's <ul> and one fewer
            box between the pointer and the row. */}
        <ContextMenuTrigger
          render={<SidebarMenuItem />}
          className="data-popup-open:inset-ring-0"
          onPointerEnter={() => setHovering(true)}
          onPointerLeave={() => setHovering(false)}
          onFocus={(event: React.FocusEvent<HTMLElement>) => {
            /* Focus counts only when the keyboard put it there. A click
               leaves focus behind on the row once the click is done, and a
               row still showing its actions after the pointer has gone is a
               row that looks stuck. */
            setKeyFocus((event.target as HTMLElement).matches(":focus-visible"))
          }}
          onBlur={(event: React.FocusEvent<HTMLElement>) => {
            const next = event.relatedTarget
            if (next && event.currentTarget.contains(next)) return
            setKeyFocus(false)
          }}
        >
          {children(
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuAction
                    aria-label={`Actions for ${thread.title}`}
                    /* The inverse of the timestamp's morph, on the same pivot
                       and the same clock: it opens out with a spring while the
                       timestamp collapses into it, and collapses itself the
                       moment the row goes quiet again. Hidden, it takes no
                       pointer events, so the corner belongs to the timestamp
                       and a press there opens the thread rather than its menu. */
                    className={cn(
                      "peer-data-active/menu-button:text-sidebar-accent-foreground origin-right delay-0",
                      acting
                        ? "scale-x-100 opacity-100 transition-[scale,opacity] duration-300 ease-spring pointer-events-auto"
                        : "scale-x-0 opacity-0 transition-[scale,opacity] duration-200 ease-out-cubic pointer-events-none",
                    )}
                  />
                }
              >
                <EllipsisIcon aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-max">
                <ThreadMenuItems
                  parts={DROPDOWN_MENU_PARTS}
                  thread={thread}
                  menu={menu}
                  onOpenBeside={onOpenBeside}
                  openBesideHint={openBesideHint}
                />
              </DropdownMenuContent>
            </DropdownMenu>,
            acting,
          )}
        </ContextMenuTrigger>
        {/* `w-max` alone: the panel is as wide as the component's own minimum,
            which is what every other menu in the app is. The fixed width this
            replaces left a strip of empty background to the right of every row,
            and going the other way — sizing purely to the labels — made it look
            clipped rather than narrow. */}
        <ContextMenuContent className="w-max">
          <ThreadMenuItems
            parts={CONTEXT_MENU_PARTS}
            thread={thread}
            menu={menu}
            onOpenBeside={onOpenBeside}
            openBesideHint={openBesideHint}
          />
        </ContextMenuContent>
      </ContextMenu>
      {menu.dialogs}
    </>
  )
}
