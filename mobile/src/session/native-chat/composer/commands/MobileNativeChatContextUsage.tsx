import { memo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import {
  contextUsageRingReadout,
  type NativeChatContextUsageSummary
} from '../../../../../../src/shared/native-chat/native-chat-context-usage-summary'
import { ListGroup, ListRow, SectionHeader } from '../../../../components/list/ListGroup'
import { useMobileTranslation } from '../../../../i18n/use-mobile-translation'
import {
  pressedStyle,
  radii,
  spacing,
  typography,
  type MobilePalette
} from '../../../../theme/mobile-theme'
import { themedStyleSheet, useThemedStyles } from '../../../../theme/themed-styles'
import { useMobileColors } from '../../../../theme/use-mobile-color-scheme'

const NEAR_LIMIT_PERCENTAGE = 80
const RING_SIZE = 16
const RING_STROKE = 2
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

export type MobileNativeChatContext = {
  usage: NativeChatContextUsageSummary | null
  /** Sends the agent's /compact; absent where the agent has none. */
  onCompact?: () => void
}

/** The context line is showing, which keeps the composer whole so its warning and Compact stay in view. */
export function mobileNativeChatContextNearLimit(
  usage: NativeChatContextUsageSummary | null
): boolean {
  return usage !== null && usage.percentage >= NEAR_LIMIT_PERCENTAGE
}

function contextTint(percentage: number, colors: MobilePalette): string {
  return percentage >= NEAR_LIMIT_PERCENTAGE + 10
    ? colors.statusRed
    : percentage >= NEAR_LIMIT_PERCENTAGE
      ? colors.statusAmber
      : colors.textSecondary
}

export const MobileNativeChatContextLine = memo(function MobileNativeChatContextLine({
  usage,
  onCompact,
  showReadout,
  onOpenUsage
}: MobileNativeChatContext & {
  showReadout?: boolean
  onOpenUsage?: () => void
}): React.JSX.Element | null {
  const styles = useThemedStyles(stylesSheet)
  const colors = useMobileColors()
  const t = useMobileTranslation()
  const nearLimit = mobileNativeChatContextNearLimit(usage)
  if (!usage || (!nearLimit && !showReadout)) {
    return null
  }
  const { filled, used, window } = contextUsageRingReadout(usage)
  const tint = contextTint(usage.percentage, colors)
  const left = String(Math.max(0, 100 - Math.round(filled)))
  return (
    <View style={[styles.line, showReadout && styles.footer]} testID="native-chat-context-usage">
      <Svg
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        style={ringStyles.ring}
        pointerEvents="none"
      >
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke={tint}
          strokeWidth={RING_STROKE}
          opacity={0.25}
        />
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke={tint}
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE * (1 - filled / 100)}
        />
      </Svg>
      <Text
        style={[
          styles.lineText,
          showReadout && styles.readout,
          { color: showReadout ? colors.textSecondary : tint }
        ]}
      >
        {showReadout
          ? `${t('chat.contextUsage.title', 'Context')} ${usage.estimated ? '≈' : ''}${used}/${window} · ${Math.round(filled)}%`
          : t('chat.contextUsage.left', '{{percent}}% context left', { percent: left })}
      </Text>
      {onOpenUsage ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('components.native-chat.usage.title', 'Codex usage')}
          hitSlop={HIT_SLOP}
          onPress={onOpenUsage}
          style={({ pressed }) => pressed && pressedStyle}
        >
          <Text style={[styles.compact, styles.readout]}>{t('home.tabs.usage', 'Usage')}</Text>
        </Pressable>
      ) : null}
      {nearLimit && onCompact ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={HIT_SLOP}
          onPress={onCompact}
          style={({ pressed }) => pressed && pressedStyle}
        >
          <Text style={[styles.compact, showReadout && styles.readout]}>
            {t('chat.contextUsage.compact', 'Compact')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
})

// The line is 22 pt tall; the slop grows Compact to a 44 pt target.
const HIT_SLOP = { top: 11, bottom: 11, left: spacing.sm, right: spacing.sm }

/** The options sheet's Context section: the share used with its bar, then Compact. */
export function MobileNativeChatContextSection({
  usage,
  onCompact
}: MobileNativeChatContext): React.JSX.Element | null {
  const styles = useThemedStyles(stylesSheet)
  const colors = useMobileColors()
  const t = useMobileTranslation()
  if (!usage) {
    return null
  }
  const { filled } = contextUsageRingReadout(usage)
  return (
    <>
      <SectionHeader title={t('chat.contextUsage.title', 'Context')} />
      <ListGroup>
        <ListRow
          key="usage"
          title={t('chat.contextUsage.used', '{{percent}}% used', {
            percent: String(Math.round(filled))
          })}
          detail={
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${filled}%`, backgroundColor: contextTint(usage.percentage, colors) }
                ]}
              />
            </View>
          }
        />
        {onCompact ? (
          <ListRow
            key="compact"
            title={t('chat.contextUsage.compact', 'Compact')}
            accent
            onPress={onCompact}
          />
        ) : null}
      </ListGroup>
    </>
  )
}

const ringStyles = StyleSheet.create({
  ring: { transform: [{ rotate: '-90deg' }] }
})

const stylesSheet = themedStyleSheet((colors) => ({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 22,
    paddingHorizontal: 6,
    marginBottom: spacing.sm
  },
  lineText: {
    flex: 1,
    minWidth: 0,
    fontSize: typography.bodySize,
    fontWeight: '500'
  },
  footer: { marginTop: spacing.xs, marginBottom: 0, paddingHorizontal: spacing.md },
  readout: { fontSize: typography.metaSize, fontVariant: ['tabular-nums'] },
  compact: {
    color: colors.accentBlue,
    fontSize: typography.bodySize,
    fontWeight: '500'
  },
  track: {
    height: 4,
    marginTop: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.translucentFill,
    overflow: 'hidden'
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill
  }
}))
