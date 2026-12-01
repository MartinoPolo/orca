import { moveActiveTabInDirection } from '../../components/tab-bar/pane-actions/tab-move-to-pane-column'
import { TAB_MOVE_ACTIONS, type KeybindingActionId } from '../../../../shared/keybindings/types'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../shared/workspace/identity/floating-workspace-id'

/** Directional tab-move handlers; the floating panel's tabs move when it has focus. */
export function createTabMoveCommandHandlers(
  state: { workspaceChromeActive: boolean; activeWorktreeId: string | null },
  floatingWorkspaceFocused: boolean,
  claim: (actionId: KeybindingActionId, run: () => void) => boolean
): (readonly [KeybindingActionId, () => boolean])[] {
  const worktreeId = floatingWorkspaceFocused
    ? FLOATING_TERMINAL_WORKTREE_ID
    : state.workspaceChromeActive
      ? state.activeWorktreeId
      : null
  return TAB_MOVE_ACTIONS.map(
    ({ actionId, direction }) =>
      [
        actionId,
        () =>
          !!worktreeId &&
          moveActiveTabInDirection(worktreeId, direction) &&
          claim(actionId, () => {})
      ] as const
  )
}
