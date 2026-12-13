import { useTranslate } from '@/i18n/use-translate'
import { useAgentStatusSelector } from '@/runtime/agent-status/use-agent-status'
import { shortSessionId } from '../../../../../shared/agent-status-file/agent-status-file-display'
import type { NativeChatContextUsageSummary } from '../../../../../shared/native-chat/native-chat-context-usage-summary'
import { NativeChatContextUsageRing } from '../usage/NativeChatContextUsageRing'
import { useCopySessionId } from './use-copy-session-id'

const ACTION =
  'min-h-6 rounded-sm px-1 outline-none hover:bg-accent hover:text-chat-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11'

export function NativeChatCodexStatusFooter({
  paneKey,
  usage,
  onOpenUsage
}: {
  paneKey: string
  usage: NativeChatContextUsageSummary | null
  onOpenUsage?: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const copySessionId = useCopySessionId()
  const sessionId = useAgentStatusSelector(paneKey, (status) =>
    status?.agentType === 'codex' ? status.providerSession?.id : undefined
  )
  if (!usage && !sessionId && !onOpenUsage) {
    return null
  }
  return (
    <div className="@container mt-1 flex flex-wrap items-center gap-x-1 px-2 text-xs text-chat-foreground-faint">
      {usage ? <NativeChatContextUsageRing usage={usage} showReadout /> : null}
      {sessionId ? (
        <button
          type="button"
          className={ACTION}
          aria-label={t('components.native-chat.sessionStatus.copySessionId', 'Copy session id')}
          title={sessionId}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void copySessionId(sessionId)}
        >
          <span className="font-mono">#{shortSessionId(sessionId)}</span>
        </button>
      ) : null}
      {onOpenUsage ? (
        <button
          type="button"
          className={ACTION}
          aria-label={t('components.native-chat.usage.title', 'Codex usage')}
          onClick={onOpenUsage}
        >
          {t('auto.components.status.bar.UsageRosterPanel.title', 'Usage')}
        </button>
      ) : null}
    </div>
  )
}
