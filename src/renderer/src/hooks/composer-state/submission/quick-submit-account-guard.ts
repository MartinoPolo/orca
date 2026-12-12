import { useMemo } from 'react'
import { toast } from 'sonner'
import type { AgentProfileHostScope } from '../../../../../shared/agent-launch-profiles'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import {
  formatWorkspaceCreateError,
  getWorkspaceCreateErrorToastMessage
} from '@/lib/workspace/creation/workspace-create-error-format'
import { useAppStore } from '@/store/index'
import type { ComposerModel } from '../composer-model'
import {
  resolveComposerAgentProfileHostScope,
  useComposerProfileScopeState,
  type ComposerProfileScopeState
} from '../composer-agent-profile-scope'
import { assertPendingCreationAccountMatches } from './pending-account-startup'
import type { QuickSubmitOptions } from './quick-creation-request'
import { resolveQuickSubmitProfileOptions } from './quick-submit-profile-options'

export type QuickSubmitAccountInput = ComposerProfileScopeState &
  Pick<
    ComposerModel,
    'selectedRepoIsRemote' | 'selectedRepoStartupShell' | 'settings' | 'setCreateError'
  >

type QuickSubmitAccount = {
  options: QuickSubmitOptions | undefined
  /** False after reporting a pending creation that would continue under another account. */
  pendingMatches: (requestedAgent: TuiAgent | null, pendingCreationId: string) => boolean
}

type QuickSubmitAccountGuard = {
  /** The submit's options with its picked profile validated, or null after reporting a refusal. */
  resolve: (requested: QuickSubmitOptions | undefined) => QuickSubmitAccount | null
}

/** The fork's launch-profile checks for a quick submit, reported like any other create error. */
export function useQuickSubmitAccountGuard(
  input: QuickSubmitAccountInput
): QuickSubmitAccountGuard {
  const profileScopeState = useComposerProfileScopeState(input)
  const { selectedRepoIsRemote, selectedRepoStartupShell, settings, setCreateError } = input
  return useMemo(() => {
    const refuse = (error: unknown): false => {
      const formattedError = formatWorkspaceCreateError(error)
      setCreateError(formattedError)
      toast.error(getWorkspaceCreateErrorToastMessage(formattedError))
      return false
    }
    const pendingMatches = (
      scope: AgentProfileHostScope | null,
      options: QuickSubmitOptions | undefined,
      requestedAgent: TuiAgent | null,
      pendingCreationId: string
    ): boolean => {
      try {
        assertPendingCreationAccountMatches({
          requestedAgent,
          agentProfile: options?.agentProfile,
          pendingRequest:
            useAppStore.getState().pendingWorktreeCreations[pendingCreationId]?.request,
          scope,
          launch: {
            settings,
            launchHost: profileScopeState.selectedRepoAgentLaunchFact,
            shell: selectedRepoStartupShell,
            isRemote: selectedRepoIsRemote
          }
        })
        return true
      } catch (error) {
        return refuse(error)
      }
    }
    return {
      resolve: (requested) => {
        const store = useAppStore.getState()
        const scope = resolveComposerAgentProfileHostScope(profileScopeState, store)
        try {
          const options = resolveQuickSubmitProfileOptions(requested, store.settings, scope)
          return {
            options,
            pendingMatches: (requestedAgent, pendingCreationId) =>
              pendingMatches(scope, options, requestedAgent, pendingCreationId)
          }
        } catch (error) {
          refuse(error)
          return null
        }
      }
    }
  }, [profileScopeState, selectedRepoIsRemote, selectedRepoStartupShell, settings, setCreateError])
}
