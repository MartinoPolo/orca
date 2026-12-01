import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { uiNumberFormat } from '@/i18n/ui-intl-formatters'
import { cn } from '@/lib/class-names'
import type {
  AgentSessionStatusFile,
  AgentSessionStatusQuotaWindow
} from '../../../../../shared/agent-status-file/agent-status-file'
import {
  compactTokenCount,
  elapsedSince,
  resetCountdown,
  staleQuotaMinutes
} from '../../../../../shared/agent-status-file/agent-status-file-display'

function CardRow({
  label,
  children,
  className
}: {
  label: string
  children: React.ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className={cn('min-w-0 text-right font-mono tabular-nums text-foreground', className)}>
        {children}
      </dd>
    </div>
  )
}

/** The footer's detail card: exact numbers and the last compaction summary. */
export function NativeChatSessionStatusCard({
  status,
  nowMs
}: {
  status: AgentSessionStatusFile
  nowMs: number
}): React.JSX.Element {
  const t = useTranslate()
  const tokenFormat = uiNumberFormat({}, useIntlLocale())
  const { context, compactions, quota } = status
  const quotaText = (window: AgentSessionStatusQuotaWindow): string => {
    const countdown = resetCountdown(window.resetsAt, nowMs)
    return countdown
      ? t(
          'components.native-chat.sessionStatus.quotaResets',
          '{{percent}}% · resets in {{countdown}}',
          { percent: String(window.usedPercent), countdown }
        )
      : `${window.usedPercent}%`
  }
  const staleMinutes = quota ? staleQuotaMinutes(quota.observedAt, nowMs) : null
  const lastCompaction = elapsedSince(compactions.lastAt, nowMs)
  return (
    <div className="p-4 text-xs">
      <p className="truncate text-sm font-medium text-foreground">
        {status.sessionName ||
          t('components.native-chat.sessionStatus.untitledSession', 'Untitled session')}
      </p>
      <p className="mt-0.5 break-all font-mono text-2xs text-muted-foreground select-text">
        {status.sessionId}
      </p>
      <dl className="mt-3 space-y-1">
        <CardRow
          label={t('components.native-chat.sessionStatus.account', 'Account')}
          className={status.account === 'work' ? 'text-callout-note' : 'text-destructive'}
        >
          {status.account === 'work'
            ? t('components.native-chat.sessionStatus.accountWork', 'Work')
            : t('components.native-chat.sessionStatus.accountPersonal', 'Personal')}
        </CardRow>
        {context ? (
          <CardRow label={t('components.native-chat.sessionStatus.context', 'Context')}>
            {t(
              'components.native-chat.sessionStatus.contextExact',
              '{{used}} / {{compactAt}} to compaction ({{window}} window)',
              {
                used: tokenFormat.format(context.usedTokens),
                compactAt: tokenFormat.format(context.compactAtTokens),
                window: compactTokenCount(context.windowTokens)
              }
            )}
          </CardRow>
        ) : null}
        {quota?.fiveHour ? (
          <CardRow label={t('components.native-chat.sessionStatus.fiveHourQuota', '5-hour quota')}>
            {quotaText(quota.fiveHour)}
          </CardRow>
        ) : null}
        {quota?.sevenDay ? (
          <CardRow label={t('components.native-chat.sessionStatus.weeklyQuota', 'Weekly quota')}>
            {quotaText(quota.sevenDay)}
          </CardRow>
        ) : null}
        {staleMinutes !== null ? (
          <CardRow
            label={t('components.native-chat.sessionStatus.quotaReading', 'Quota reading')}
            className="text-chat-warning"
          >
            {t('components.native-chat.sessionStatus.minutesOld', '{{minutes}}m old', {
              minutes: String(staleMinutes)
            })}
          </CardRow>
        ) : null}
      </dl>
      <dl className="mt-3 border-t border-border pt-3">
        <CardRow label={t('components.native-chat.sessionStatus.compactions', 'Compactions')}>
          {lastCompaction
            ? t(
                'components.native-chat.sessionStatus.compactionsLast',
                '{{count}} · last {{age}} ago',
                {
                  count: compactions.count,
                  age: lastCompaction
                }
              )
            : String(compactions.count)}
        </CardRow>
      </dl>
      {compactions.lastSummary ? (
        <div className="mt-2 max-h-28 overflow-y-auto rounded-md bg-muted px-2.5 py-2 text-muted-foreground scrollbar-sleek select-text">
          <span className="font-medium text-foreground">
            {t('components.native-chat.sessionStatus.lastSummary', 'Last compaction summary:')}
          </span>{' '}
          <span className="whitespace-pre-wrap">{compactions.lastSummary}</span>
        </div>
      ) : null}
    </div>
  )
}
