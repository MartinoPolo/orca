// Presentation rules the desktop and phone status footers share; no platform imports.
import { formatContextTokenCount } from '../native-chat/native-chat-context-usage-summary'
import { formatResetDuration } from '../agent-usage/rate-limits/rate-limit-reset-format'

export const CLAUDE_USAGE_URL = 'https://claude.ai/settings/usage'
export const CONTEXT_BAR_CELLS = 6
export const QUOTA_BAR_CELLS = 4
const STALE_QUOTA_AFTER_MS = 30 * 60_000

export type AgentSessionContextLevel = 'normal' | 'elevated' | 'high' | 'critical'

export function contextUsagePercent(context: {
  usedTokens: number
  compactAtTokens: number
}): number {
  return Math.min(100, Math.round((context.usedTokens / context.compactAtTokens) * 100))
}

/** Yellow from half the way to auto-compaction, orange from 70%, red from 90%. */
export function contextUsageLevel(percent: number): AgentSessionContextLevel {
  return percent >= 90 ? 'critical' : percent >= 70 ? 'high' : percent >= 50 ? 'elevated' : 'normal'
}

export function filledBarCells(percent: number, cells: number): number {
  return Math.min(cells, Math.max(0, Math.round((percent / 100) * cells)))
}

/** Whole thousands (`68k`), so the footer's width barely moves as a turn adds tokens. */
export function compactTokenCount(tokens: number): string {
  return formatContextTokenCount(tokens >= 1_000 ? Math.round(tokens / 1_000) * 1_000 : tokens)
}

export function shortSessionId(sessionId: string): string {
  return sessionId.slice(0, 8)
}

/** Time to a reset in at most two units (`2h 14m`); null without a future reset. */
export function resetCountdown(resetsAt: number | undefined, nowMs: number): string | null {
  return resetsAt === undefined || resetsAt * 1000 <= nowMs
    ? null
    : formatResetDuration(resetsAt * 1000 - nowMs)
}

/** The countdown's largest unit (`2h`), for the one-line footer. */
export function shortResetCountdown(resetsAt: number | undefined, nowMs: number): string | null {
  return resetCountdown(resetsAt, nowMs)?.split(' ')[0] ?? null
}

/** Minutes since a quota reading older than half an hour, else null. */
export function staleQuotaMinutes(observedAt: number, nowMs: number): number | null {
  const ageMs = nowMs - observedAt * 1000
  return ageMs > STALE_QUOTA_AFTER_MS ? Math.floor(ageMs / 60_000) : null
}

/** How long ago an ISO time was (`41m`, `3h 5m`); null when unreadable or in the future. */
export function elapsedSince(isoTime: string | undefined, nowMs: number): string | null {
  const at = isoTime === undefined ? Number.NaN : Date.parse(isoTime)
  return Number.isNaN(at) || at > nowMs ? null : formatResetDuration(Math.max(60_000, nowMs - at))
}
