import type { TeamId } from '../prototypes'

/**
 * Who a Slime City character is, beyond their rules text. Silas, 2026-12-12
 * PT: "I want all slime city characters to be doctored up so they are given
 * really unique personalities and backstories, and perhaps we’ll be able to
 * use that to upgrade the art." Card characters are keyed by card id; story
 * characters who have no card use a `story:` id.
 */
export interface SlimeCityDossier {
  /** Card id, or `story:<slug>` for a character who only appears in story. */
  id: string
  team: TeamId | 'mercenary'
  /** The name the game shows at level one. */
  name: string
  /** A few words: what they do for the crew. */
  role: string
  /** How they come across, in one or two sentences. */
  personality: string
  /** One line in their own voice. */
  voice: string
  /** Three small, specific habits nobody else in the city has. */
  quirks: readonly [string, string, string]
  /** What they want, and why it matters to them. */
  wants: string
  /** Where they came from and what made them this way. */
  backstory: string
  /** Art anchor: the look that stays the same at every level. */
  look: string
  /** Art scenes for levels one, two and three, escalating with the stages. */
  scenes: readonly [string, string, string]
}
