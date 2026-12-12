import {
  type GitRuntimeOptions,
  gitOptionsForWorktree
} from '../../command-runner/git-runtime-options'
import { gitExecFileAsync } from '../../command-runner/git-exec-file'
import {
  buildGitAmendCommitArgs,
  buildGitCommitArgs,
  readGitCommitFailureMessage,
  type GitCommitResult
} from '../../../../shared/git/commands/git-commit-command'
import { captureGitAmendPushLease } from '../../../../shared/git/remotes/git-push-lease'
import type { GitPushTarget } from '../../../../shared/worktree/types'
import { detectConflictOperation, readOperationInProgress } from './git-conflict-operation'
import { invalidateGitReadCaches } from '../git-read-cache-invalidation'

export async function commitChanges(
  worktreePath: string,
  message: string,
  options: GitRuntimeOptions = {}
): Promise<GitCommitResult> {
  // A commit concludes a paused merge, cherry-pick or revert, but under git am it moves HEAD mid-run.
  if ((await readOperationInProgress(worktreePath, options)) === 'git am') {
    return { success: false, error: 'Finish or abort the git am in progress before committing.' }
  }
  return runCommit(worktreePath, buildGitCommitArgs(message), 'Commit failed', options)
}

/** Concludes a paused merge with Git's MERGE_MSG; strip drops its "# Conflicts:" comments like an editor commit would. */
export async function completeMerge(
  worktreePath: string,
  options: GitRuntimeOptions = {}
): Promise<GitCommitResult> {
  // Without MERGE_HEAD, --no-edit would commit staged changes under commit.template text.
  if ((await detectConflictOperation(worktreePath, options)) !== 'merge') {
    return { success: false, error: 'There is no merge in progress.' }
  }
  return runCommit(
    worktreePath,
    ['commit', '--no-edit', '--cleanup=strip'],
    'Commit failed',
    options
  )
}

export async function amendCommit(
  worktreePath: string,
  message: string | undefined,
  options: GitRuntimeOptions = {},
  pushTarget?: GitPushTarget
): Promise<GitCommitResult> {
  if ((await readOperationInProgress(worktreePath, options)) === 'git am') {
    return { success: false, error: 'Finish or abort the git am in progress before amending.' }
  }
  const pushLease = await captureGitAmendPushLease(
    (args) => gitExecFileAsync(args, gitOptionsForWorktree(worktreePath, options)),
    pushTarget
  )
  const result = await runCommit(
    worktreePath,
    buildGitAmendCommitArgs(message),
    'Amend failed',
    options
  )
  return result.success && pushLease ? { ...result, pushLease } : result
}

async function runCommit(
  worktreePath: string,
  args: string[],
  fallbackError: string,
  options: GitRuntimeOptions
): Promise<GitCommitResult> {
  invalidateGitReadCaches()
  try {
    await gitExecFileAsync(args, gitOptionsForWorktree(worktreePath, options))
    return { success: true }
  } catch (error) {
    return { success: false, error: readGitCommitFailureMessage(error, fallbackError) }
  } finally {
    invalidateGitReadCaches()
  }
}
