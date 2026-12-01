import { Ellipsis, RotateCcw } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type {
  AgentSessionStatusFile,
  AgentSessionStatusQuotaWindow
} from '../../../../../shared/agent-status-file/agent-status-file'
import {
  CONTEXT_BAR_CELLS,
  QUOTA_BAR_CELLS,
  compactTokenCount,
  contextUsageLevel,
  contextUsagePercent,
  filledBarCells,
  shortResetCountdown,
  shortSessionId,
  staleQuotaMinutes
} from '../../../../../shared/agent-status-file/agent-status-file-display'
import { useContextCardOpen } from '../usage/NativeChatContextUsageRing'
import { NativeChatSessionStatusCard } from './NativeChatSessionStatusCard'

const SEGMENT_BUTTON =
  'flex min-w-0 items-center gap-1 rounded-sm outline-none hover:text-chat-foreground focus-visible:ring-2 focus-visible:ring-ring'

function Segment({
  children,
  className
}: {
  children: React.ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <span className={cn('flex min-w-0 shrink-0 items-center gap-1.5', className)}>
      <span aria-hidden="true">·</span>
      {children}
    </span>
  )
}

function CellBar({
  percent,
  cells,
  className
}: {
  percent: number
  cells: number
  className: string
}): React.JSX.Element {
  const filled = filledBarCells(percent, cells)
  return (
    <span aria-hidden="true" className={cn('gap-px', className)}>
      {Array.from({ length: cells }, (_, index) => (
        <span
          key={index}
          className={
            index < filled ? 'h-2 w-1 rounded-xs bg-current' : 'h-2 w-1 rounded-xs bg-current/25'
          }
        />
      ))}
    </span>
  )
}

function QuotaWindowButton({
  name,
  window,
  nowMs,
  onOpenUsage
}: {
  name: string
  window: AgentSessionStatusQuotaWindow
  nowMs: number
  onOpenUsage: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const countdown = shortResetCountdown(window.resetsAt, nowMs)
  return (
    <button
      type="button"
      className={SEGMENT_BUTTON}
      aria-label={t(
        'components.native-chat.sessionStatus.openQuota',
        '{{name}} quota {{percent}}% used. Open usage page',
        { name, percent: String(window.usedPercent) }
      )}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onOpenUsage}
    >
      <span>{name}</span>
      <CellBar percent={window.usedPercent} cells={QUOTA_BAR_CELLS} className="hidden @lg:flex" />
      <span>{window.usedPercent}%</span>
      {countdown ? <span className="hidden opacity-70 @xl:inline">{countdown}</span> : null}
    </button>
  )
}

export type NativeChatSessionStatusLineProps = {
  status: AgentSessionStatusFile
  nowMs: number
  /** Absent when the file named no questions file. */
  onOpenQuestions?: () => void
  onCopySessionId: () => void
  onOpenUsage: () => void
}

/** One row under the composer from a Claude session's status file; narrow panes drop countdowns,
 *  then compactions, then bars, then the weekly quota. */
export function NativeChatSessionStatusLine({
  status,
  nowMs,
  onOpenQuestions,
  onCopySessionId,
  onOpenUsage
}: NativeChatSessionStatusLineProps): React.JSX.Element {
  const t = useTranslate()
  const { open, setOpen, setOpenAfterHover } = useContextCardOpen()
  const { context, compactions, waiting, quota } = status
  const isWork = status.account === 'work'
  const contextPercent = context ? contextUsagePercent(context) : 0
  const contextLevel = contextUsageLevel(contextPercent)
  const staleMinutes = quota ? staleQuotaMinutes(quota.observedAt, nowMs) : null
  const waitingText = t('components.native-chat.sessionStatus.waiting', '{{count}} waiting', {
    count: waiting.count
  })
  const detailsLabel = t('components.native-chat.sessionStatus.details', 'Session details')
  return (
    <div
      data-native-chat-session-status={status.sessionId}
      className="@container mt-1 flex h-5.5 min-w-0 shrink-0 items-center gap-1.5 px-3 font-mono text-2xs whitespace-nowrap text-chat-foreground-faint"
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5 self-stretch overflow-hidden">
        <span
          className={cn(
            'shrink-0 font-semibold',
            isWork ? 'text-callout-note' : 'text-destructive'
          )}
          title={
            isWork
              ? t('components.native-chat.sessionStatus.workAccount', 'Work account')
              : t('components.native-chat.sessionStatus.personalAccount', 'Personal account')
          }
        >
          {isWork ? 'W' : 'P'}
        </span>
        {waiting.count > 0 ? (
          <Segment>
            {onOpenQuestions ? (
              <button
                type="button"
                className={cn(
                  SEGMENT_BUTTON,
                  'text-chat-warning underline decoration-dotted underline-offset-2'
                )}
                aria-label={t(
                  'components.native-chat.sessionStatus.openQuestions',
                  '{{count}} waiting. Open questions',
                  { count: waiting.count }
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={onOpenQuestions}
              >
                {waitingText}
              </button>
            ) : (
              <span className="text-chat-warning">{waitingText}</span>
            )}
          </Segment>
        ) : null}
        <Segment>
          <button
            type="button"
            className={SEGMENT_BUTTON}
            aria-label={t('components.native-chat.sessionStatus.copySessionId', 'Copy session id')}
            title={status.sessionId}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onCopySessionId}
          >
            #{shortSessionId(status.sessionId)}
          </button>
        </Segment>
        {context ? (
          <Segment>
            <span
              className={cn(
                'flex items-center gap-1',
                contextLevel === 'critical' && 'text-destructive',
                contextLevel === 'high' && 'text-agent-question',
                contextLevel === 'elevated' && 'text-chat-warning'
              )}
              title={t(
                'components.native-chat.sessionStatus.contextTitle',
                '{{percent}}% of the way to compaction',
                { percent: String(contextPercent) }
              )}
            >
              <span>{compactTokenCount(context.usedTokens)}</span>
              <CellBar
                percent={contextPercent}
                cells={CONTEXT_BAR_CELLS}
                className="hidden @md:flex"
              />
            </span>
          </Segment>
        ) : null}
        {compactions.count > 0 ? (
          <Segment className="hidden @xl:flex">
            <span
              className="flex items-center gap-1"
              title={t('components.native-chat.sessionStatus.compactions', 'Compactions')}
            >
              <RotateCcw className="size-2.5" aria-hidden />
              {compactions.count}
            </span>
          </Segment>
        ) : null}
        {quota?.fiveHour ? (
          <Segment>
            <QuotaWindowButton
              name={t('components.native-chat.sessionStatus.fiveHourShort', '5h')}
              window={quota.fiveHour}
              nowMs={nowMs}
              onOpenUsage={onOpenUsage}
            />
          </Segment>
        ) : null}
        {quota?.sevenDay ? (
          <Segment className="hidden @sm:flex">
            <QuotaWindowButton
              name={t('components.native-chat.sessionStatus.sevenDayShort', '7d')}
              window={quota.sevenDay}
              nowMs={nowMs}
              onOpenUsage={onOpenUsage}
            />
          </Segment>
        ) : null}
        {staleMinutes !== null ? (
          <span className="shrink-0 font-semibold text-chat-warning">
            {t('components.native-chat.sessionStatus.minutesOld', '{{minutes}}m old', {
              minutes: String(staleMinutes)
            })}
          </span>
        ) : null}
      </div>
      <span
        className="flex shrink-0"
        // Only mouse hover waits; touch leaves before its click, and entering the card cancels a close.
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') {
            setOpenAfterHover(true)
          }
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') {
            setOpenAfterHover(false)
          }
        }}
      >
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={detailsLabel}
              aria-expanded={open}
              className={cn(SEGMENT_BUTTON, 'px-0.5')}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                // Open, never toggle: a hover already opened it, and a click must not close it.
                event.preventDefault()
                setOpen(true)
              }}
            >
              <Ellipsis className="size-3" aria-hidden />
            </button>
          </PopoverTrigger>
          <PopoverContent
            aria-label={detailsLabel}
            side="top"
            align="end"
            sideOffset={8}
            className="w-104"
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
          >
            <NativeChatSessionStatusCard status={status} nowMs={nowMs} />
          </PopoverContent>
        </Popover>
      </span>
    </div>
  )
}
