import { toast } from 'sonner'
import {
  formatWorkspaceCreateError,
  getWorkspaceCreateErrorToastMessage
} from '@/lib/workspace/creation/workspace-create-error-format'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import type { useComposerState } from '@/hooks/useComposerState'
import type { ComposerModalData } from './composer-modal-data'

/** A failed legacy preparation offers to reopen the composer with what the user had typed. */
export function reportQuickCreatePreparationFailure(
  error: unknown,
  input: {
    modalData: ComposerModalData
    cardProps: ReturnType<typeof useComposerState>['cardProps']
    recovery: Omit<NonNullable<ComposerModalData['recovery']>, 'note'>
    isSubmissionCancelled: () => boolean
  }
): void {
  const { modalData, cardProps, isSubmissionCancelled } = input
  if (isSubmissionCancelled()) {
    return
  }
  const snapshot = {
    ...modalData,
    prefilledName: cardProps.name,
    initialRepoId: cardProps.repoId,
    initialBaseBranch: cardProps.baseBranch,
    initialWorkspaceTarget:
      cardProps.selectedProjectId && cardProps.selectedRepoExecutionHostId
        ? {
            projectId: cardProps.selectedProjectId,
            hostId: cardProps.selectedRepoExecutionHostId,
            projectHostSetupId: cardProps.selectedProjectHostSetupId ?? null
          }
        : modalData.initialWorkspaceTarget,
    linkedWorkItem: cardProps.linkedWorkItem,
    recovery: { ...input.recovery, note: cardProps.note }
  }
  toast.error(getWorkspaceCreateErrorToastMessage(formatWorkspaceCreateError(error)), {
    action: {
      label: translate('auto.lib.composerCreateHandoff.reopen', 'Reopen'),
      onClick: () => {
        if (!isSubmissionCancelled() && useAppStore.getState().activeModal === 'none') {
          useAppStore.getState().openModal('new-workspace-composer', snapshot)
        }
      }
    }
  })
}
