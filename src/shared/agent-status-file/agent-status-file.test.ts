import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { agentSessionStatusFilePath, parseAgentSessionStatusFile } from './agent-status-file'

const questionsPath = join(process.cwd(), 'session', 'questions.md')

const writtenStatus = {
  version: 1,
  sessionId: '6fdaff6d-1c2b-4e0f-9a51-3b7d2c9e4f10',
  sessionName: 'Chat status footer',
  account: 'personal',
  context: { usedTokens: 68_214, compactAtTokens: 160_000, windowTokens: 1_000_000 },
  compactions: { count: 1, lastAt: '2026-11-30T10:00:00.000Z', lastSummary: 'Agreed approach.' },
  waiting: { count: 2, questionsPath },
  quota: {
    observedAt: 1_795_000_000,
    fiveHour: { usedPercent: 37, resetsAt: 1_795_008_000 },
    sevenDay: { usedPercent: 62 }
  }
}

describe('parseAgentSessionStatusFile', () => {
  it('reads back what the statusline writer produces', () => {
    expect(parseAgentSessionStatusFile(`${JSON.stringify(writtenStatus)}\n`)).toEqual(writtenStatus)
  })

  it('rejects other versions, missing identity and non-JSON text', () => {
    expect(parseAgentSessionStatusFile(JSON.stringify({ ...writtenStatus, version: 2 }))).toBeNull()
    expect(
      parseAgentSessionStatusFile(JSON.stringify({ ...writtenStatus, sessionId: '' }))
    ).toBeNull()
    expect(
      parseAgentSessionStatusFile(JSON.stringify({ ...writtenStatus, account: 'team' }))
    ).toBeNull()
    expect(parseAgentSessionStatusFile('{"version":1')).toBeNull()
    expect(parseAgentSessionStatusFile('[]')).toBeNull()
  })

  it('clamps numbers, caps text and drops malformed optional parts', () => {
    const parsed = parseAgentSessionStatusFile(
      JSON.stringify({
        ...writtenStatus,
        context: { usedTokens: 1.6, compactAtTokens: 0, windowTokens: 10 },
        compactions: { count: -4, lastAt: 'yesterday', lastSummary: 'x'.repeat(9000) },
        waiting: { count: 3, questionsPath: 'relative/questions.md' },
        quota: {
          observedAt: 1_795_000_000.9,
          fiveHour: { usedPercent: 140, resetsAt: -1 },
          sevenDay: { usedPercent: '62' }
        }
      })
    )
    expect(parsed?.context).toBeUndefined()
    expect(parsed?.compactions).toEqual({ count: 0, lastSummary: 'x'.repeat(8000) })
    expect(parsed?.waiting).toEqual({ count: 3 })
    expect(parsed?.quota).toEqual({ observedAt: 1_795_000_000, fiveHour: { usedPercent: 100 } })
  })
})

describe('agentSessionStatusFilePath', () => {
  it('derives the file inside the session folder and refuses any other path', () => {
    const folder = join(process.cwd(), 'projects', 'repo')
    expect(agentSessionStatusFilePath(join(folder, 'abc.jsonl'))).toBe(
      join(folder, 'abc', 'status.json')
    )
    expect(agentSessionStatusFilePath(join(folder, 'abc.json'))).toBeNull()
    expect(agentSessionStatusFilePath(join(folder, '.jsonl'))).toBeNull()
  })
})
