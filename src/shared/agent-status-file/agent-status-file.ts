// Reading side of the status file a Claude statusline script writes beside the session transcript
// (`<transcript stem>/status.json`). Another program owns the content, so every field is checked.
import { basename, isAbsolute, join } from 'node:path'

export const AGENT_SESSION_STATUS_FILE_NAME = 'status.json'
export const AGENT_SESSION_STATUS_FILE_VERSION = 1

export type AgentSessionStatusQuotaWindow = {
  usedPercent: number
  /** Unix seconds. */
  resetsAt?: number
}

export type AgentSessionStatusFile = {
  version: typeof AGENT_SESSION_STATUS_FILE_VERSION
  sessionId: string
  sessionName: string
  account: 'personal' | 'work'
  context?: { usedTokens: number; compactAtTokens: number; windowTokens: number }
  compactions: { count: number; lastAt?: string; lastSummary?: string }
  /** `questionsPath` is absent when the file named no absolute path. */
  waiting: { count: number; questionsPath?: string }
  quota?: {
    /** Unix seconds when the numbers were read; older for a cached reading. */
    observedAt: number
    fiveHour?: AgentSessionStatusQuotaWindow
    sevenDay?: AgentSessionStatusQuotaWindow
  }
}

/** A pane's latest status as the host pushes it; null once the pane has none. */
export type AgentSessionStatusChange = {
  paneKey: string
  status: AgentSessionStatusFile | null
}

const MAX_TOKENS = 100_000_000
const MAX_COUNT = 1_000_000
const MAX_ID_LENGTH = 200
const MAX_NAME_LENGTH = 500
const MAX_PATH_LENGTH = 4096
const MAX_TIMESTAMP_LENGTH = 64
const MAX_SUMMARY_LENGTH = 8000
const TRANSCRIPT_EXTENSION = /\.jsonl$/i

/** The status file for `transcriptPath` (`X/<id>.jsonl` → `X/<id>/status.json`); null for any
 *  other path, so a caller can never be steered to a file outside a session folder. */
export function agentSessionStatusFilePath(transcriptPath: string): string | null {
  if (
    !TRANSCRIPT_EXTENSION.test(basename(transcriptPath)) ||
    basename(transcriptPath).length <= 6
  ) {
    return null
  }
  return join(transcriptPath.replace(TRANSCRIPT_EXTENSION, ''), AGENT_SESSION_STATUS_FILE_NAME)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function clampedInteger(value: unknown, max: number): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(0, Math.round(value)))
    : undefined
}

function unixSeconds(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : undefined
}

function cappedString(value: unknown, maxLength: number): string | undefined {
  return typeof value === 'string' ? value.slice(0, maxLength) : undefined
}

function parseContext(value: unknown): AgentSessionStatusFile['context'] {
  if (!isRecord(value)) {
    return undefined
  }
  const usedTokens = clampedInteger(value.usedTokens, MAX_TOKENS)
  const compactAtTokens = clampedInteger(value.compactAtTokens, MAX_TOKENS)
  const windowTokens = clampedInteger(value.windowTokens, MAX_TOKENS)
  return usedTokens !== undefined && compactAtTokens && windowTokens
    ? { usedTokens, compactAtTokens, windowTokens }
    : undefined
}

function parseCompactions(value: unknown): AgentSessionStatusFile['compactions'] {
  if (!isRecord(value)) {
    return { count: 0 }
  }
  const lastAt = cappedString(value.lastAt, MAX_TIMESTAMP_LENGTH)
  const lastSummary = cappedString(value.lastSummary, MAX_SUMMARY_LENGTH)
  return {
    count: clampedInteger(value.count, MAX_COUNT) ?? 0,
    ...(lastAt !== undefined && !Number.isNaN(Date.parse(lastAt)) ? { lastAt } : {}),
    ...(lastSummary ? { lastSummary } : {})
  }
}

function parseWaiting(value: unknown): AgentSessionStatusFile['waiting'] {
  if (!isRecord(value)) {
    return { count: 0 }
  }
  const questionsPath = value.questionsPath
  return {
    count: clampedInteger(value.count, MAX_COUNT) ?? 0,
    ...(typeof questionsPath === 'string' &&
    questionsPath.length <= MAX_PATH_LENGTH &&
    isAbsolute(questionsPath)
      ? { questionsPath }
      : {})
  }
}

function parseQuotaWindow(value: unknown): AgentSessionStatusQuotaWindow | undefined {
  if (!isRecord(value)) {
    return undefined
  }
  const usedPercent = clampedInteger(value.usedPercent, 100)
  const resetsAt = unixSeconds(value.resetsAt)
  return usedPercent === undefined
    ? undefined
    : { usedPercent, ...(resetsAt !== undefined ? { resetsAt } : {}) }
}

function parseQuota(value: unknown): AgentSessionStatusFile['quota'] {
  if (!isRecord(value)) {
    return undefined
  }
  const observedAt = unixSeconds(value.observedAt)
  const fiveHour = parseQuotaWindow(value.fiveHour)
  const sevenDay = parseQuotaWindow(value.sevenDay)
  return observedAt !== undefined && (fiveHour || sevenDay)
    ? { observedAt, ...(fiveHour ? { fiveHour } : {}), ...(sevenDay ? { sevenDay } : {}) }
    : undefined
}

/** Null unless `text` is a version 1 status with its identity; malformed optional parts are dropped. */
export function parseAgentSessionStatusFile(text: string): AgentSessionStatusFile | null {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(value) || value.version !== AGENT_SESSION_STATUS_FILE_VERSION) {
    return null
  }
  const sessionId = value.sessionId
  const sessionName = cappedString(value.sessionName, MAX_NAME_LENGTH)
  const account = value.account
  if (
    typeof sessionId !== 'string' ||
    sessionId.length === 0 ||
    sessionId.length > MAX_ID_LENGTH ||
    sessionName === undefined ||
    (account !== 'personal' && account !== 'work')
  ) {
    return null
  }
  const context = parseContext(value.context)
  const quota = parseQuota(value.quota)
  return {
    version: AGENT_SESSION_STATUS_FILE_VERSION,
    sessionId,
    sessionName,
    account,
    ...(context ? { context } : {}),
    compactions: parseCompactions(value.compactions),
    waiting: parseWaiting(value.waiting),
    ...(quota ? { quota } : {})
  }
}
