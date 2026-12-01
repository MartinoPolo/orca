import { createContext, useContext } from 'react'
import type { AgentSessionStatusFile } from '../../../../../src/shared/agent-status-file/agent-status-file'

/** The active terminal tab's Claude status file, as its desktop last published it. */
export const MobileAgentSessionStatusContext = createContext<AgentSessionStatusFile | null>(null)

export function useMobileAgentSessionStatus(): AgentSessionStatusFile | null {
  return useContext(MobileAgentSessionStatusContext)
}
