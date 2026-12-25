import React from 'react'
import { appStoreActions } from '@/store/actions'
import type { AgentRowSessionAttention } from './use-agent-row-session-attention'
import { Bell, BellOff } from 'lucide-react'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import {
  SessionAttentionContextMenu,
  SessionAttentionMenuItems,
  SessionPriorityBadge,
  SessionSavedMarker,
  SessionUnreadDot
} from './session-attention-components'

export function AgentRowSessionMarkers({
  paneKey,
  sessionName,
  attention,
  className
}: {
  paneKey: string
  sessionName: string
  attention: AgentRowSessionAttention
  className?: string
}): React.JSX.Element | null {
  const { acknowledgeAgents } = appStoreActions
  if (!attention.isSession) {
    return null
  }
  const markers = (
    <>
      {attention.unread ? (
        <SessionUnreadDot
          sessionName={sessionName}
          onMarkRead={() => acknowledgeAgents([paneKey])}
        />
      ) : null}
      <SessionPriorityBadge priority={attention.priority} />
      {attention.savedColor ? <SessionSavedMarker color={attention.savedColor} /> : null}
    </>
  )
  return className ? <span className={className}>{markers}</span> : markers
}

export function AgentRowSessionAttentionMenu({
  paneKey,
  sessionName,
  attention,
  triggerRef,
  ownedByRowMenu = false,
  children
}: {
  paneKey: string
  sessionName: string
  attention: AgentRowSessionAttention
  triggerRef: React.RefObject<HTMLElement | null>
  /** A workspace card's agent row menu already carries these items (`AgentRowSessionAttentionItems`). */
  ownedByRowMenu?: boolean
  children: React.ReactElement
}): React.JSX.Element {
  const { setSessionPriority, setSessionSavedMarker, acknowledgeAgents, unacknowledgeAgents } =
    appStoreActions
  if (!attention.isSession || ownedByRowMenu) {
    return children
  }
  return (
    <SessionAttentionContextMenu
      triggerRef={triggerRef}
      sessionIdentity={attention.sessionIdentity}
      sessionName={sessionName}
      priority={attention.priority}
      savedColor={attention.savedColor}
      unread={attention.unread}
      onPriorityChange={setSessionPriority}
      onSavedColorChange={setSessionSavedMarker}
      onMarkRead={() => acknowledgeAgents([paneKey])}
      onMarkUnread={() => unacknowledgeAgents([paneKey])}
    >
      {children}
    </SessionAttentionContextMenu>
  )
}

/** The session items a workspace card's agent row menu adds after the row's own actions. */
export function AgentRowSessionAttentionItems({
  paneKey,
  attention
}: {
  paneKey: string
  attention: AgentRowSessionAttention
}): React.JSX.Element | null {
  const t = useTranslate()
  const { setSessionPriority, setSessionSavedMarker, acknowledgeAgents, unacknowledgeAgents } =
    appStoreActions
  if (!attention.isSession) {
    return null
  }
  return (
    <>
      <DropdownMenuSeparator />
      <SessionAttentionMenuItems
        menuKind="dropdown"
        sessionIdentity={attention.sessionIdentity}
        priority={attention.priority}
        savedColor={attention.savedColor}
        onPriorityChange={setSessionPriority}
        onSavedColorChange={setSessionSavedMarker}
      />
      <DropdownMenuItem
        onSelect={() =>
          attention.unread ? acknowledgeAgents([paneKey]) : unacknowledgeAgents([paneKey])
        }
      >
        {attention.unread ? <BellOff /> : <Bell />}
        {attention.unread
          ? t('sessionAttention.contextMenu.markRead', 'Mark read')
          : t('sessionAttention.contextMenu.markUnread', 'Mark unread')}
      </DropdownMenuItem>
    </>
  )
}

/** Rows become focusable to anchor the session menu, so Enter/Space must activate them. */
export function activateAgentRowFromKeyboard(event: React.KeyboardEvent<HTMLElement>): void {
  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    event.currentTarget.click()
  }
}
