import type { ComponentProps, ReactNode } from 'react'
import type { AgentSessionStatusFile } from '../../../../src/shared/agent-status-file/agent-status-file'
import { MobileSessionBotIdentity } from './MobileSessionBotIdentity'
import { MobileAgentSessionStatusContext } from './status-footer/mobile-agent-session-status-context'

type BotIdentityController = ComponentProps<typeof MobileSessionBotIdentity>['controller']

/** The open chat's session-wide context: its bot identity and its Claude status file. */
export function MobileSessionChatProviders({
  controller,
  children
}: {
  controller: BotIdentityController & {
    activeSessionTab?:
      | (NonNullable<BotIdentityController['activeSessionTab']> & {
          sessionStatus?: AgentSessionStatusFile
        })
      | null
  }
  children: ReactNode
}): React.JSX.Element {
  const tab = controller.activeSessionTab
  return (
    <MobileAgentSessionStatusContext.Provider
      value={tab?.type === 'terminal' ? (tab.sessionStatus ?? null) : null}
    >
      <MobileSessionBotIdentity controller={controller}>{children}</MobileSessionBotIdentity>
    </MobileAgentSessionStatusContext.Provider>
  )
}
