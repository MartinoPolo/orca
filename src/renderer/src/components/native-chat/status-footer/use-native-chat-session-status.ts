import { useCallback, useSyncExternalStore } from 'react'
import type {
  AgentSessionStatusChange,
  AgentSessionStatusFile
} from '../../../../../shared/agent-status-file/agent-status-file'

const statusByPaneKey = new Map<string, AgentSessionStatusFile>()
const renderListeners = new Set<() => void>()
let stopHostFeed: (() => void) | null = null

function applyChange({ paneKey, status }: AgentSessionStatusChange): void {
  if (status) {
    statusByPaneKey.set(paneKey, status)
  } else {
    statusByPaneKey.delete(paneKey)
  }
  for (const listener of renderListeners) {
    listener()
  }
}

/** One host feed serves every footer, opened with the first and closed with the last. Hosts that
 *  read no status files (web clients, paired desktops) lack the bridge, so footers stay empty. */
function subscribe(onChange: () => void): () => void {
  renderListeners.add(onChange)
  const api = window.api.agentStatus
  if (!stopHostFeed && api.onSessionStatus && api.getSessionStatusSnapshot) {
    const pushedPaneKeys = new Set<string>()
    const stopPush = api.onSessionStatus((change) => {
      pushedPaneKeys.add(change.paneKey)
      applyChange(change)
    })
    stopHostFeed = stopPush
    // A pane's push that lands first is newer than the snapshot, so it wins.
    void api.getSessionStatusSnapshot().then((changes) => {
      if (stopHostFeed === stopPush) {
        changes.filter(({ paneKey }) => !pushedPaneKeys.has(paneKey)).forEach(applyChange)
      }
    })
  }
  return () => {
    renderListeners.delete(onChange)
    if (renderListeners.size === 0) {
      stopHostFeed?.()
      stopHostFeed = null
      statusByPaneKey.clear()
    }
  }
}

export function useNativeChatSessionStatus(paneKey: string): AgentSessionStatusFile | undefined {
  const read = useCallback(() => statusByPaneKey.get(paneKey), [paneKey])
  return useSyncExternalStore(subscribe, read)
}
