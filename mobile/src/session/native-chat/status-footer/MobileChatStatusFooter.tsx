// The phone's composer under-row for a Claude session's status file: account, waiting questions,
// context left before compaction, and the account's quota.
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useMobileTranslation } from '../../../i18n/use-mobile-translation'
import { useClipboardWriter } from '../../../platform/clipboard/clipboard'
import { openExternalLink } from '../../../platform/external-links/external-link'
import { feedback, spacing, typography, type MobilePalette } from '../../../theme/mobile-theme'
import { themedStyleSheet, useThemedStyles } from '../../../theme/themed-styles'
import { useMobileColors } from '../../../theme/use-mobile-color-scheme'
import {
  CLAUDE_USAGE_URL,
  CONTEXT_BAR_CELLS,
  compactTokenCount,
  contextUsageLevel,
  contextUsagePercent,
  filledBarCells,
  shortSessionId,
  type AgentSessionContextLevel
} from '../../../../../src/shared/agent-status-file/agent-status-file-display'
import { useMobileAgentSessionStatus } from './mobile-agent-session-status-context'

const COPIED_LABEL_MS = 1500

function contextColor(level: AgentSessionContextLevel, colors: MobilePalette): string {
  return level === 'critical'
    ? colors.statusRed
    : level === 'high'
      ? colors.agentQuestion
      : level === 'elevated'
        ? colors.statusAmber
        : colors.textMuted
}

function Separator(): React.JSX.Element {
  const styles = useThemedStyles(stylesSheet)
  return <Text style={styles.text}>·</Text>
}

export function MobileChatStatusFooter(): React.JSX.Element | null {
  const colors = useMobileColors()
  const styles = useThemedStyles(stylesSheet)
  const t = useMobileTranslation()
  const clipboard = useClipboardWriter()
  const status = useMobileAgentSessionStatus()
  const [copiedSessionId, setCopiedSessionId] = useState<string | null>(null)
  useEffect(() => {
    if (!copiedSessionId) {
      return
    }
    const timer = setTimeout(() => setCopiedSessionId(null), COPIED_LABEL_MS)
    return () => clearTimeout(timer)
  }, [copiedSessionId])
  if (!status) {
    return null
  }
  const { context, waiting, quota } = status
  const isWork = status.account === 'work'
  const contextPercent = context ? contextUsagePercent(context) : 0
  const levelColor = contextColor(contextUsageLevel(contextPercent), colors)
  const filledCells = filledBarCells(contextPercent, CONTEXT_BAR_CELLS)
  const copySessionId = (): void => {
    clipboard.writeText(status.sessionId).then(
      () => setCopiedSessionId(status.sessionId),
      () => {}
    )
  }
  return (
    <View style={styles.row} testID="native-chat-session-status">
      <Text
        style={[
          styles.text,
          styles.badge,
          { color: isWork ? colors.accentBlue : colors.statusRed }
        ]}
        accessibilityLabel={
          isWork
            ? t('chat.sessionStatus.workAccount', 'Work account')
            : t('chat.sessionStatus.personalAccount', 'Personal account')
        }
      >
        {isWork ? 'W' : 'P'}
      </Text>
      {waiting.count > 0 ? (
        <>
          <Separator />
          <Text style={[styles.text, { color: colors.statusAmber }]}>
            {t('chat.sessionStatus.waiting', '{{count}} waiting', { count: waiting.count })}
          </Text>
        </>
      ) : null}
      <Separator />
      <Pressable
        onPress={copySessionId}
        accessibilityRole="button"
        accessibilityLabel={t('chat.sessionStatus.copySessionId', 'Copy session id')}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Text style={styles.text}>
          {copiedSessionId === status.sessionId
            ? t('chat.sessionStatus.copied', 'Copied')
            : `#${shortSessionId(status.sessionId)}`}
        </Text>
      </Pressable>
      {context ? (
        <>
          <Separator />
          <View
            style={styles.segment}
            accessibilityLabel={t(
              'chat.sessionStatus.contextLabel',
              '{{tokens}} tokens, {{percent}}% of the way to compaction',
              { tokens: compactTokenCount(context.usedTokens), percent: String(contextPercent) }
            )}
          >
            <Text style={[styles.text, { color: levelColor }]}>
              {compactTokenCount(context.usedTokens)}
            </Text>
            <View style={styles.bar}>
              {Array.from({ length: CONTEXT_BAR_CELLS }, (_, index) => (
                <View
                  key={index}
                  style={[
                    styles.cell,
                    { backgroundColor: levelColor },
                    index >= filledCells && styles.emptyCell
                  ]}
                />
              ))}
            </View>
          </View>
        </>
      ) : null}
      {quota ? (
        <>
          <Separator />
          <Pressable
            onPress={() => openExternalLink(CLAUDE_USAGE_URL)}
            accessibilityRole="link"
            accessibilityLabel={t('chat.sessionStatus.openUsage', 'Open the Claude usage page')}
            style={({ pressed }) => [styles.segment, pressed && styles.pressed]}
          >
            {quota.fiveHour ? (
              <Text style={styles.text}>
                {t('chat.sessionStatus.fiveHourShort', '5h')} {quota.fiveHour.usedPercent}%
              </Text>
            ) : null}
            {quota.fiveHour && quota.sevenDay ? <Separator /> : null}
            {quota.sevenDay ? (
              <Text style={styles.text}>
                {t('chat.sessionStatus.sevenDayShort', '7d')} {quota.sevenDay.usedPercent}%
              </Text>
            ) : null}
          </Pressable>
        </>
      ) : null}
    </View>
  )
}

const stylesSheet = themedStyleSheet((colors) => ({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.xs,
    rowGap: spacing.xxs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs
  },
  segment: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  text: {
    fontFamily: typography.monoFamily,
    fontSize: typography.metaSize,
    color: colors.textMuted
  },
  badge: { fontWeight: '700' },
  bar: { flexDirection: 'row', gap: 1 },
  cell: { width: 4, height: 8, borderRadius: 1 },
  emptyCell: { opacity: 0.25 },
  pressed: { opacity: feedback.pressedOpacity }
}))
