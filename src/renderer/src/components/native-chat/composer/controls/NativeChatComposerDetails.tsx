import { memo, useContext, type ComponentProps } from 'react'
import { useAppStore } from '@/store'
import { NativeChatComposerWorkspace } from './NativeChatComposerWorkspace'
import { NativeChatStatusFooterContext } from '../../status-footer/native-chat-status-footer-context'

export const NativeChatComposerDetails = memo(function NativeChatComposerDetails(
  props: ComponentProps<typeof NativeChatComposerWorkspace>
): React.JSX.Element | null {
  const shown = useAppStore((state) => state.settings?.nativeChatComposerDetails === true)
  const statusFooter = useContext(NativeChatStatusFooterContext)
  return (
    <>
      {statusFooter}
      {shown ? <NativeChatComposerWorkspace {...props} /> : null}
    </>
  )
})
