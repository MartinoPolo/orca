import { createContext } from 'react'

/** The fork's session status line above the composer footer, independent of the composer details setting. */
export const NativeChatStatusFooterContext = createContext<React.ReactNode>(null)
