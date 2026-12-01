import type { AgentSessionStatusFile } from '../../../../../shared/agent-status-file/agent-status-file'
import type { RuntimeMobileSessionTabsResult } from '../../../../../shared/remote-runtime/session-graph/runtime-session-contracts'
import { sessionTabsFreshnessKey } from '../state'
import { isTerminalSurfaceTab } from '../tab-projection/terminal-surfaces'
import { isWebSessionTabsWorktreeRemovalFrame } from '../tracking/session-tabs-inventory-absence'
import { toMirroredPaneKey } from './agent-status-primitives'

type WorktreePaneKeys = { environmentId: string; paneKeys: ReadonlySet<string> }

/** Runtime hosts read their own panes' status files and publish them on session.tabs frames;
 *  this keeps the latest per mirrored pane so footers on runtime-owned panes can show them. */
const statusByPaneKey = new Map<string, AgentSessionStatusFile>()
const paneKeysByWorktree = new Map<string, WorktreePaneKeys>()
const listeners = new Set<() => void>()
let notificationScheduled = false

// Indexing runs inside store updaters; notify in a microtask so listeners see committed state.
function notifyStatusesChanged(): void {
  if (notificationScheduled) {
    return
  }
  notificationScheduled = true
  queueMicrotask(() => {
    notificationScheduled = false
    for (const listener of listeners) {
      listener()
    }
  })
}

function sameStatus(left: AgentSessionStatusFile, right: AgentSessionStatusFile): boolean {
  return left === right || JSON.stringify(left) === JSON.stringify(right)
}

function forgetPaneKeys(key: string): boolean {
  const entry = paneKeysByWorktree.get(key)
  if (!entry) {
    return false
  }
  paneKeysByWorktree.delete(key)
  for (const paneKey of entry.paneKeys) {
    statusByPaneKey.delete(paneKey)
  }
  return entry.paneKeys.size > 0
}

/** Records one accepted snapshot's session statuses, replacing that worktree's previous ones. */
export function indexMirroredSessionStatuses(
  environmentId: string,
  snapshot: RuntimeMobileSessionTabsResult
): void {
  const key = sessionTabsFreshnessKey(environmentId, snapshot.worktree)
  const nextStatusByPaneKey = new Map<string, AgentSessionStatusFile>()
  if (!isWebSessionTabsWorktreeRemovalFrame(snapshot)) {
    for (const tab of snapshot.tabs) {
      if (!isTerminalSurfaceTab(tab) || !tab.sessionStatus) {
        continue
      }
      const paneKey = toMirroredPaneKey(tab)
      if (paneKey) {
        nextStatusByPaneKey.set(paneKey, tab.sessionStatus)
      }
    }
  }
  const previousPaneKeys = paneKeysByWorktree.get(key)?.paneKeys
  let changed = (previousPaneKeys?.size ?? 0) !== nextStatusByPaneKey.size
  for (const [paneKey, status] of nextStatusByPaneKey) {
    const previous = statusByPaneKey.get(paneKey)
    if (!previous || !previousPaneKeys?.has(paneKey) || !sameStatus(previous, status)) {
      changed = true
    } else {
      // Keep the previous object so footers do not re-render for an identical frame.
      nextStatusByPaneKey.set(paneKey, previous)
    }
  }
  if (!changed) {
    return
  }
  forgetPaneKeys(key)
  if (nextStatusByPaneKey.size > 0) {
    paneKeysByWorktree.set(key, {
      environmentId,
      paneKeys: new Set(nextStatusByPaneKey.keys())
    })
    for (const [paneKey, status] of nextStatusByPaneKey) {
      statusByPaneKey.set(paneKey, status)
    }
  }
  notifyStatusesChanged()
}

export function forgetMirroredSessionStatuses(environmentId: string, worktreeId?: string): void {
  let changed = false
  if (worktreeId !== undefined) {
    changed = forgetPaneKeys(sessionTabsFreshnessKey(environmentId, worktreeId))
  } else {
    for (const [key, entry] of paneKeysByWorktree) {
      if (entry.environmentId === environmentId) {
        changed = forgetPaneKeys(key) || changed
      }
    }
  }
  if (changed) {
    notifyStatusesChanged()
  }
}

export function mirroredSessionStatus(paneKey: string): AgentSessionStatusFile | undefined {
  return statusByPaneKey.get(paneKey)
}

export function onMirroredSessionStatusesChanged(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function resetMirroredSessionStatusesForTests(): void {
  statusByPaneKey.clear()
  paneKeysByWorktree.clear()
  listeners.clear()
}
