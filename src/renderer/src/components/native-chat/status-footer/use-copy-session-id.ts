import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'

export function useCopySessionId(): (sessionId: string) => Promise<void> {
  const t = useTranslate()
  return async (sessionId) => {
    try {
      await window.api.ui.writeClipboardText(sessionId)
      toast.success(t('components.native-chat.copyMessage.copied', 'Copied'))
    } catch {
      toast.error(t('components.native-chat.composerWorkspace.copyFailed', 'Failed to copy'))
    }
  }
}
