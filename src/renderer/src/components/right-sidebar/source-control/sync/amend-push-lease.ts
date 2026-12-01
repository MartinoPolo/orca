import type { GitPushLease } from '../../../../../../shared/git/commands/git-commit-command'
import { translate } from '@/i18n/i18n'
import type { RemoteOpKind } from '../review/source-control-primary-action-types'
import { resolveRemoteActionError } from './remote-refresh'

/** Null means the amend host supplied no safe lease, so the automatic force push must stop. */
function requireAmendPushLease(amendPushLease: GitPushLease | null | undefined): void {
  if (amendPushLease === null) {
    throw new Error(
      translate(
        'auto.components.right.sidebar.source.control.sync.use.remote.action.runner.missingAmendLease',
        'Automatic push stopped because the host did not provide a pre-amend lease. Update the host, or review the remote branch and use Force Push from the menu to retry.'
      )
    )
  }
}

/** Force Push options that carry the amend lease; stops when the amend host supplied none. */
export function amendAwareForcePushOptions<RuntimeTarget>(
  runtimeTarget: RuntimeTarget,
  amendPushLease: GitPushLease | null | undefined
): { forceWithLease: true; runtimeTarget: RuntimeTarget; pushLease?: GitPushLease } {
  requireAmendPushLease(amendPushLease)
  return {
    forceWithLease: true,
    runtimeTarget,
    ...(amendPushLease ? { pushLease: amendPushLease } : {})
  }
}

/** The missing-lease stop explains itself; other failures use the generic remote copy. */
export function resolveAmendAwareRemoteActionError(
  kind: RemoteOpKind,
  error: unknown,
  amendPushLease: GitPushLease | null | undefined
): string {
  return amendPushLease === null && error instanceof Error
    ? error.message
    : resolveRemoteActionError(kind, error)
}
