import { ipcRenderer } from 'electron'
import type { GitCommitResult, GitPushLease } from '../../../shared/git/commands/git-commit-command'
import type { GitPushTarget } from '../../../shared/worktree/types'
import type { PreloadApi } from '../../api-types'

/** Commit, amend, and leased-push IPC whose results carry the push lease captured before amendment. */
export const gitCommitAmendApi = {
  commit: (args: {
    worktreePath: string
    message: string
    connectionId?: string
  }): Promise<GitCommitResult> => ipcRenderer.invoke('git:commit', args),
  amendCommit: (args: {
    worktreePath: string
    worktreeId?: string
    message?: string
    connectionId?: string
    pushTarget?: GitPushTarget
  }): Promise<GitCommitResult> => ipcRenderer.invoke('git:amendCommit', args),
  pushWithLease: (args: {
    worktreePath: string
    connectionId?: string
    lease: GitPushLease
  }): Promise<void> => ipcRenderer.invoke('git:pushWithLease', args)
} satisfies Pick<PreloadApi['git'], 'commit' | 'amendCommit' | 'pushWithLease'>
