import { defineFixture } from '../../../component-fixtures/component-fixture'
import type { AgentSessionStatusFile } from '../../../../../shared/agent-status-file/agent-status-file'
import { NativeChatSessionStatusLine } from './NativeChatSessionStatusLine'

const NOW_MS = Date.UTC(2026, 10, 30, 12, 0, 0)
const nowSeconds = NOW_MS / 1000
const MINUTE = 60

const personal: AgentSessionStatusFile = {
  version: 1,
  sessionId: '6fdaff6d-1c2b-4e0f-9a51-3b7d2c9e4f10',
  sessionName: 'Chat status footer for Orca',
  account: 'personal',
  context: { usedTokens: 68_214, compactAtTokens: 160_000, windowTokens: 1_000_000 },
  compactions: {
    count: 1,
    lastAt: new Date(NOW_MS - 41 * MINUTE * 1000).toISOString(),
    lastSummary:
      'User asked whether Orca chat can show context usage. Found the ring only renders for structured chats; profile launches are terminal-backed. Agreed approach: statusline writes per-session JSON, Orca renders a footer.'
  },
  waiting: { count: 2, questionsPath: 'C:\\sessions\\6fdaff6d\\questions.md' },
  quota: {
    observedAt: nowSeconds - 2 * MINUTE,
    fiveHour: { usedPercent: 37, resetsAt: nowSeconds + 134 * MINUTE },
    sevenDay: { usedPercent: 62, resetsAt: nowSeconds + (3 * 24 * 60 + 4 * 60) * MINUTE }
  }
}

const workNearCompaction: AgentSessionStatusFile = {
  version: 1,
  sessionId: 'a91c03e2-77b0-4c1d-8e2f-0d5a6b7c8e91',
  sessionName: 'Billing export retries',
  account: 'work',
  context: { usedTokens: 149_310, compactAtTokens: 160_000, windowTokens: 200_000 },
  compactions: { count: 3, lastAt: new Date(NOW_MS - 12 * MINUTE * 1000).toISOString() },
  waiting: { count: 0 },
  quota: {
    observedAt: nowSeconds - 47 * MINUTE,
    fiveHour: { usedPercent: 81, resetsAt: nowSeconds + 48 * MINUTE },
    sevenDay: { usedPercent: 44, resetsAt: nowSeconds + 5 * 24 * 60 * MINUTE }
  }
}

const narrowElevated: AgentSessionStatusFile = {
  ...personal,
  context: { usedTokens: 104_000, compactAtTokens: 160_000, windowTokens: 1_000_000 }
}

const ignore = (): void => {}

function ComposerFooterFrame({
  status,
  tall = false
}: {
  status: AgentSessionStatusFile
  tall?: boolean
}): React.JSX.Element {
  return (
    <div
      className={tall ? 'flex h-96 flex-col justify-end bg-background p-2' : 'bg-background p-2'}
    >
      <div className="h-16 rounded-lg border border-border bg-card" />
      <NativeChatSessionStatusLine
        status={status}
        nowMs={NOW_MS}
        onOpenQuestions={ignore}
        onCopySessionId={ignore}
        onOpenUsage={ignore}
      />
    </div>
  )
}

export const personalLowContext = defineFixture({
  width: 720,
  render: () => <ComposerFooterFrame status={personal} />
})

export const workNearCompactionStaleQuota = defineFixture({
  width: 720,
  render: () => <ComposerFooterFrame status={workNearCompaction} />
})

export const narrow = defineFixture({
  width: 360,
  render: () => <ComposerFooterFrame status={narrowElevated} />
})

export const detailsCard = defineFixture({
  width: 720,
  render: () => <ComposerFooterFrame status={personal} tall />,
  interact: async () => {
    document
      .querySelector<HTMLElement>('[data-native-chat-session-status] button[aria-expanded]')
      ?.click()
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
})
