import { defineMethod } from '../../../core'
import {
  GitAmendCommit,
  GitCommitAction,
  GitPushWithLease,
  GitSequencer,
  GitCreateBranch
} from '../../../../../../shared/rpc-contract/source-control/git-params'

export const GIT_COMMIT_ACTION_METHODS = [
  defineMethod({
    name: 'git.pushWithLease',
    permission: 'workspace',
    share: 'not-shared',
    params: GitPushWithLease,
    handler: async (params, { runtime }) =>
      runtime.pushRuntimeGitWithLease(params.worktree, params.lease)
  }),
  defineMethod({
    name: 'git.amendCommit',
    permission: 'workspace',
    share: 'not-shared',
    params: GitAmendCommit,
    handler: async (params, { runtime }) =>
      params.pushTarget === undefined
        ? runtime.amendRuntimeGitCommit(params.worktree, params.message)
        : runtime.amendRuntimeGitCommit(params.worktree, params.message, params.pushTarget)
  }),
  defineMethod({
    name: 'git.createBranch',
    permission: 'workspace',
    share: 'not-shared',
    params: GitCreateBranch,
    handler: async (params, { runtime }) =>
      runtime.createRuntimeGitBranch(params.worktree, params.name, params.startPoint)
  }),
  defineMethod({
    name: 'git.sequencerContinue',
    permission: 'workspace',
    share: 'not-shared',
    params: GitSequencer,
    handler: async (params, { runtime }) =>
      runtime.sequencerContinueRuntimeGit(params.worktree, params.operation)
  }),
  defineMethod({
    name: 'git.sequencerAbort',
    permission: 'workspace',
    share: 'not-shared',
    params: GitSequencer,
    handler: async (params, { runtime }) =>
      runtime.sequencerAbortRuntimeGit(params.worktree, params.operation, {
        expectedRunIdentity: params.expectedRunIdentity
      })
  }),
  defineMethod({
    name: 'git.cherryPick',
    permission: 'workspace',
    share: 'not-shared',
    params: GitCommitAction,
    handler: async (params, { runtime }) =>
      runtime.cherryPickRuntimeGit(params.worktree, params.commitId)
  }),
  defineMethod({
    name: 'git.revert',
    permission: 'workspace',
    share: 'not-shared',
    params: GitCommitAction,
    handler: async (params, { runtime }) =>
      runtime.revertRuntimeGit(params.worktree, params.commitId)
  })
]
