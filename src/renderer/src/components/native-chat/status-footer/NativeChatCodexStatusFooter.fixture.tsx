import { acceptedAgentStatuses } from '@/store/slices/agent-status/status-ownership/accepted-agent-statuses'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { NativeChatCodexStatusFooter } from './NativeChatCodexStatusFooter'

const paneKey = 'codex:11111111-1111-4111-8111-111111111111'
const store = {
  agentStatusByPaneKey: acceptedAgentStatuses([
    [
      paneKey,
      {
        paneKey,
        agentType: 'codex',
        state: 'working',
        prompt: 'Review',
        providerSession: { key: 'session_id', id: '7fe631aa-2222-4222-8222-222222222222' },
        updatedAt: 1_800_000_000_000,
        stateStartedAt: 1_800_000_000_000,
        stateHistory: []
      }
    ]
  ])
}

function frame(percentage: number): React.JSX.Element {
  return (
    <div className="native-chat-appearance bg-background p-2">
      <div className="h-16 rounded-lg border border-border bg-card" />
      <NativeChatCodexStatusFooter
        paneKey={paneKey}
        usage={{
          usedTokens: percentage * 5000,
          windowTokens: 500_000,
          percentage,
          estimated: false,
          rows: []
        }}
        onOpenUsage={() => {}}
      />
    </div>
  )
}

export const normal = defineFixture({ width: 640, store, render: () => frame(37) })
export const narrow = defineFixture({ width: 320, store, render: () => frame(93) })
