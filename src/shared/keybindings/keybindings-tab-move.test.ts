import { describe, expect, it } from 'vitest'
import { getKeybindingDefinition, isKeybindingActionId } from './definitions'
import { getEffectiveKeybindingsForAction } from './effective'
import { TAB_MOVE_ACTIONS, type KeybindingPlatform } from './types'

const PLATFORMS: readonly KeybindingPlatform[] = ['darwin', 'linux', 'win32']

describe('directional tab move keybindings', () => {
  it.each(TAB_MOVE_ACTIONS)(
    'registers $actionId under Tab Navigation',
    ({ actionId, direction }) => {
      expect(isKeybindingActionId(actionId)).toBe(true)
      expect(getKeybindingDefinition(actionId)).toMatchObject({
        id: actionId,
        title: `Move active tab to pane ${direction}`,
        group: 'Tab Navigation',
        scope: 'tabs',
        allowInTerminal: true
      })
    }
  )

  it('gives move-right the history-forward chord and leaves other moves unbound', () => {
    for (const platform of PLATFORMS) {
      for (const { actionId } of TAB_MOVE_ACTIONS) {
        expect(getEffectiveKeybindingsForAction(actionId, platform)).toEqual(
          actionId === 'tab.moveToPaneRight' ? ['Mod+Alt+ArrowRight'] : []
        )
      }
      expect(getEffectiveKeybindingsForAction('worktree.history.forward', platform)).not.toContain(
        'Mod+Alt+ArrowRight'
      )
      expect(getEffectiveKeybindingsForAction('worktree.history.back', platform)).toContain(
        'Mod+Alt+ArrowLeft'
      )
    }
  })
})
