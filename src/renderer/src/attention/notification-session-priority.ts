import type { useAppStore } from '../store/index'
import {
  isWorkProjectPriorityRaised,
  resolveEffectiveSessionPriority
} from '../../../shared/session-effective-priority'
import { findNotificationWorkspaceRepo } from './notification-workspace-labels'
import { resolveEntrySessionPriority } from '../store/slices/agent-status/session-attention-transition'
import { DEFAULT_SESSION_PRIORITY } from '../../../shared/session-effective-priority'
import type { NotificationSoundCategory } from '../../../shared/notifications/notification-settings-types'

/** Banner priority: the stored session priority shifted by the Work switch when the workspace belongs to a work project. */
export function resolveNotificationEffectivePriority(
  state: ReturnType<typeof useAppStore.getState>,
  workspaceId: string,
  storedPriority: number
): number {
  return resolveEffectiveSessionPriority({
    priority: storedPriority,
    workProject: findNotificationWorkspaceRepo(state, workspaceId)?.workProject,
    workProjectPriorityRaised: isWorkProjectPriorityRaised(state.settings)
  })
}

/** A structured chat's banner priority and sound, ranked like a terminal session's. */
export function resolveStructuredNotificationAttention(
  state: ReturnType<typeof useAppStore.getState>,
  workspaceId: string,
  row: Parameters<typeof resolveEntrySessionPriority>[1] | undefined,
  news: { agentState: string; outcome?: string }
): { priority: number; soundCategory: NotificationSoundCategory } {
  return {
    priority: resolveNotificationEffectivePriority(
      state,
      workspaceId,
      row ? resolveEntrySessionPriority(state, row) : DEFAULT_SESSION_PRIORITY
    ),
    soundCategory:
      news.agentState === 'blocked' ? 'needs-input' : news.outcome === 'failure' ? 'failed' : 'done'
  }
}
