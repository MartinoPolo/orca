import type { AgentStatusIpcPayload } from '../../../shared/agent-status/contracts/agent-status-ipc-payload'
import {
  agentSessionStatusFilePath,
  type AgentSessionStatusChange,
  type AgentSessionStatusFile
} from '../../../shared/agent-status-file/agent-status-file'
import type { TabListRef } from '../../bots/team-share/teammate-rules'
import type { AgentHookServer } from '../server/agent-hook-server'
import { watchAgentSessionStatusFile } from './agent-session-status-file-watch'

type StatusRowSource = Pick<
  AgentHookServer,
  | 'getStatusSnapshot'
  | 'getStatusRowsForPaneOrHandle'
  | 'subscribeStatusRowMutations'
  | 'subscribePaneStatusClear'
  | 'subscribeStatusDrop'
>

type SessionTabsRepublisher = {
  getStatusTabList(identity: { paneKey: string }): TabListRef | null
  touchSessionTabList(list: TabListRef, options?: { statusPaneKeys?: readonly string[] }): void
}

const statusByPaneKey = new Map<string, AgentSessionStatusFile>()
const changeListeners = new Set<(change: AgentSessionStatusChange) => void>()

/** Spread into a projected tab, so a pane without status carries no key at all. */
export function agentSessionStatusFields(paneKey: string): {
  sessionStatus?: AgentSessionStatusFile
} {
  const sessionStatus = statusByPaneKey.get(paneKey)
  return sessionStatus ? { sessionStatus } : {}
}

export function readAgentSessionStatusSnapshot(): AgentSessionStatusChange[] {
  return Array.from(statusByPaneKey, ([paneKey, status]) => ({ paneKey, status }))
}

export function subscribeAgentSessionStatus(
  listener: (change: AgentSessionStatusChange) => void
): () => void {
  changeListeners.add(listener)
  return () => {
    changeListeners.delete(listener)
  }
}

/** Only a local terminal Claude runs the statusline that writes the file; remote hosts' paths name
 *  another machine's disk, and structured chats run no statusline. */
function localClaudeStatusFilePath(rows: readonly AgentStatusIpcPayload[]): string | null {
  let sessionRow: AgentStatusIpcPayload | null = null
  for (const row of rows) {
    if (row.providerSession && (!sessionRow || row.receivedAt > sessionRow.receivedAt)) {
      sessionRow = row
    }
  }
  const transcriptPath = sessionRow?.providerSession?.transcriptPath
  if (
    !sessionRow ||
    !transcriptPath ||
    sessionRow.agentType !== 'claude' ||
    sessionRow.connectionId !== null ||
    sessionRow.structuredHost ||
    // A WSL agent reports a Linux path, which Windows cannot open as written.
    (process.platform === 'win32' && transcriptPath.startsWith('/'))
  ) {
    return null
  }
  return agentSessionStatusFilePath(transcriptPath)
}

/** Follows each pane's hook-reported Claude transcript and keeps its status file's latest value.
 *  The watched path is always derived from hook data, never taken from a renderer. */
export function installAgentSessionStatusFiles(
  source: StatusRowSource,
  getRuntime: () => SessionTabsRepublisher | null | undefined
): () => void {
  const watches = new Map<string, { filePath: string; stop: () => void }>()

  const publish = (paneKey: string, status: AgentSessionStatusFile | null): void => {
    if (status) {
      statusByPaneKey.set(paneKey, status)
    } else if (!statusByPaneKey.delete(paneKey)) {
      return
    }
    const runtime = getRuntime()
    const list = runtime?.getStatusTabList({ paneKey })
    if (list) {
      runtime?.touchSessionTabList(list, { statusPaneKeys: [paneKey] })
    }
    for (const listener of changeListeners) {
      try {
        listener({ paneKey, status })
      } catch (error) {
        console.error('[agent-session-status] change listener threw', error)
      }
    }
  }

  const stopWatching = (paneKey: string): void => {
    watches.get(paneKey)?.stop()
    watches.delete(paneKey)
    publish(paneKey, null)
  }

  const sync = (paneKey: string): void => {
    const rows = source
      .getStatusRowsForPaneOrHandle(paneKey)
      .filter((row) => row.paneKey === paneKey)
    const filePath = localClaudeStatusFilePath(rows)
    if ((watches.get(paneKey)?.filePath ?? null) === filePath) {
      return
    }
    stopWatching(paneKey)
    if (filePath) {
      watches.set(paneKey, {
        filePath,
        stop: watchAgentSessionStatusFile(filePath, (status) => publish(paneKey, status))
      })
    }
  }

  for (const paneKey of new Set(source.getStatusSnapshot().map((row) => row.paneKey))) {
    sync(paneKey)
  }
  const unsubscribes = [
    source.subscribeStatusRowMutations(({ before, after }) => {
      for (const paneKey of new Set([before?.paneKey, after?.paneKey])) {
        if (paneKey) {
          sync(paneKey)
        }
      }
    }),
    source.subscribePaneStatusClear((clear) => {
      // A transient clear names a connection, whose remote panes this never watches.
      if ('paneKey' in clear) {
        sync(clear.paneKey)
      }
    }),
    source.subscribeStatusDrop((paneKey) => sync(paneKey))
  ]
  return () => {
    for (const unsubscribe of unsubscribes) {
      unsubscribe()
    }
    for (const paneKey of watches.keys()) {
      stopWatching(paneKey)
    }
  }
}
