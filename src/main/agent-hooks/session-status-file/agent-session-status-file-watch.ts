import { watch, type FSWatcher } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { basename, dirname } from 'node:path'
import {
  parseAgentSessionStatusFile,
  type AgentSessionStatusFile
} from '../../../shared/agent-status-file/agent-status-file'

/** The writer renames a temp file over the target, so one change can arrive as several events. */
const CHANGE_DEBOUNCE_MS = 150
/** Claude creates the session folder lazily; until then only a cheap stat looks for it. */
const MISSING_FOLDER_POLL_MS = 5_000
/** The writer's file is a few kilobytes; anything far larger is not one. */
const MAX_STATUS_FILE_BYTES = 256 * 1024

/** Reports `filePath`'s parsed status on start and on every change, null once it is gone. A file
 *  that does not parse keeps the last good value. Returns a stop function. */
export function watchAgentSessionStatusFile(
  filePath: string,
  onStatus: (status: AgentSessionStatusFile | null) => void
): () => void {
  const folder = dirname(filePath)
  const fileName = basename(filePath)
  let stopped = false
  let watcher: FSWatcher | null = null
  let debounceTimer: ReturnType<typeof setTimeout> | null = null
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let readGeneration = 0

  const read = async (): Promise<void> => {
    const generation = ++readGeneration
    let status: AgentSessionStatusFile | null | undefined
    try {
      const { size } = await stat(filePath)
      status =
        size <= MAX_STATUS_FILE_BYTES
          ? (parseAgentSessionStatusFile(await readFile(filePath, 'utf8')) ?? undefined)
          : undefined
    } catch (error) {
      status =
        error instanceof Error && 'code' in error && error.code === 'ENOENT' ? null : undefined
    }
    if (!stopped && generation === readGeneration && status !== undefined) {
      onStatus(status)
    }
  }

  const scheduleRead = (): void => {
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = null
      void read()
    }, CHANGE_DEBOUNCE_MS)
  }

  const pollForFolder = (): void => {
    pollTimer = setTimeout(() => {
      pollTimer = null
      void stat(folder).then(
        () => !stopped && startWatching(),
        () => !stopped && pollForFolder()
      )
    }, MISSING_FOLDER_POLL_MS)
  }

  const closeWatcher = (): void => {
    watcher?.close()
    watcher = null
  }

  function startWatching(): void {
    try {
      watcher = watch(folder, { persistent: false }, (_event, changed) => {
        // Some platforms omit the name; a read of the one file costs little either way.
        if (changed === null || changed.toString() === fileName) {
          scheduleRead()
        }
      })
      // The folder went away (session deleted): look for it again.
      watcher.on('error', () => {
        closeWatcher()
        if (!stopped) {
          scheduleRead()
          pollForFolder()
        }
      })
    } catch {
      pollForFolder()
      return
    }
    void read()
  }

  startWatching()
  return () => {
    stopped = true
    closeWatcher()
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }
    if (pollTimer) {
      clearTimeout(pollTimer)
    }
  }
}
