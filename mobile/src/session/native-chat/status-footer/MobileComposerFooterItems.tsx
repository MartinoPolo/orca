import { MobileSlackMirrorItem } from '../slack-mirror/MobileSlackMirrorItem'
import { MobileChatStatusFooter } from './MobileChatStatusFooter'

/** The fork's session status line sits above upstream's Slack mirror row. */
export function MobileComposerFooterItems(): React.JSX.Element {
  return (
    <>
      <MobileChatStatusFooter />
      <MobileSlackMirrorItem />
    </>
  )
}
