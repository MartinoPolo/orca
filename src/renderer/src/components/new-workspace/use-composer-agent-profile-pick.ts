import { useState } from 'react'
import type { AgentProfileSelection } from '../../../../shared/agent-launch-profile-agents'

type ComposerAgentProfilePicker = {
  options: readonly AgentProfileSelection[]
  selected: AgentProfileSelection | null
  onSelect: (selection: AgentProfileSelection) => void
}

type ComposerAgentProfilePick = {
  activeProfile: AgentProfileSelection | null
  setPickedProfile: (selection: AgentProfileSelection | null) => void
  /** Picker props for the offered profiles (absent when none); picking one also selects its agent's terminal. */
  pickerFor: (
    selectAgentTerminal: (agent: AgentProfileSelection['agent'], surface: 'terminal') => void
  ) => ComposerAgentProfilePicker | undefined
}

/** The picked launch profile, while the composer's current target still offers it. */
export function useComposerAgentProfilePick(
  options: readonly AgentProfileSelection[]
): ComposerAgentProfilePick {
  const [pickedProfile, setPickedProfile] = useState<AgentProfileSelection | null>(null)
  // A deleted profile, or a host without it, falls back to the plain agent pick.
  const activeProfile = pickedProfile
    ? (options.find(
        (option) =>
          option.agent === pickedProfile.agent && option.profile.id === pickedProfile.profile.id
      ) ?? null)
    : null
  const pickerFor: ComposerAgentProfilePick['pickerFor'] = (selectAgentTerminal) =>
    options.length > 0
      ? {
          options,
          selected: activeProfile,
          onSelect: (selection) => {
            selectAgentTerminal(selection.agent, 'terminal')
            setPickedProfile(selection)
          }
        }
      : undefined
  return { activeProfile, setPickedProfile, pickerFor }
}
