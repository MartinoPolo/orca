import { useCopySessionId } from './use-copy-session-id'
import { useNow } from '@/lib/window-activity/use-now'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { openDetectedFilePath } from '@/components/terminal-pane/links/files/terminal-file-open-routing'
import { showFileLinkOpenFailureToast } from '@/lib/files/open/file-link-open-failure-toast'
import { CLAUDE_USAGE_URL } from '../../../../../shared/agent-status-file/agent-status-file-display'
import type { NativeChatFileLinkContext } from '../links/actions/native-chat-file-link-context'
import { NativeChatSessionStatusLine } from './NativeChatSessionStatusLine'
import { useNativeChatSessionStatus } from './use-native-chat-session-status'

/** The pane's Claude status-file row; renders nothing until its host reports a status. */
export function NativeChatSessionStatusFooter({
  paneKey,
  fileLinkContext
}: {
  paneKey: string
  fileLinkContext: NativeChatFileLinkContext | null
}): React.JSX.Element | null {
  const copySessionId = useCopySessionId()
  const status = useNativeChatSessionStatus(paneKey)
  const nowMs = useNow(60_000, status !== undefined)
  if (!status) {
    return null
  }
  const questionsPath = status.waiting.questionsPath
  const onOpenQuestions =
    questionsPath && fileLinkContext
      ? () =>
          openDetectedFilePath(questionsPath, null, null, {
            worktreeId: fileLinkContext.worktreeId,
            worktreePath: fileLinkContext.worktreePath,
            runtimeEnvironmentId: fileLinkContext.runtimeEnvironmentId,
            hostFileOnly: true,
            sourceTabId: fileLinkContext.sourceTabId,
            onOpenFailure: (failure) => showFileLinkOpenFailureToast(questionsPath, failure)
          })
      : undefined
  return (
    <NativeChatSessionStatusLine
      status={status}
      nowMs={nowMs}
      onOpenQuestions={onOpenQuestions}
      onCopySessionId={() => void copySessionId(status.sessionId)}
      onOpenUsage={() => openAppHttpLink(CLAUDE_USAGE_URL, { destination: 'system' })}
    />
  )
}
