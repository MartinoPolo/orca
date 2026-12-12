import { installHookStatusSessionTabsRepublish } from '../runtime/hook-status-session-tabs-republish'
import { installAgentSessionStatusFiles } from './agent-session-status-files'

type RepublishArgs = Parameters<typeof installHookStatusSessionTabsRepublish>
type StatusFileArgs = Parameters<typeof installAgentSessionStatusFiles>

/** Upstream's session.tabs republish plus the fork's per-session status files, which share one lifetime. */
export function installHookStatusPublication(
  server: RepublishArgs[0] & StatusFileArgs[0],
  getRuntime: () =>
    | (ReturnType<RepublishArgs[1]> & ReturnType<StatusFileArgs[1]>)
    | null
    | undefined
): () => void {
  const uninstallRepublish = installHookStatusSessionTabsRepublish(server, getRuntime)
  const uninstallStatusFiles = installAgentSessionStatusFiles(server, getRuntime)
  return () => {
    uninstallStatusFiles()
    uninstallRepublish()
  }
}
