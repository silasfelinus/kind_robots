import type { LocalExpedition } from './localExpedition'
import { expeditionRulesFor } from './expeditionMatch'

/** Only the single-human CPU mode can identify the local account's player.
 * Never reward the logged-in account for a different hotseat participant.
 * Evaluate a newly accepted transition, not a restored historical snapshot.
 */
export function expeditionAchievements(
  before: LocalExpedition,
  after: LocalExpedition,
): string[] {
  if (
    before.config.id !== after.config.id ||
    after.revision !== before.revision + 1
  )
    return []
  const humans = after.config.seats.filter((seat) => seat.kind === 'human')
  if (humans.length !== 1) return []
  const id = humans[0]!.id
  const previous = before.state.couches.find((couch) => couch.id === id)
  const current = after.state.couches.find((couch) => couch.id === id)
  if (!previous || !current) return []
  const codes: string[] = []
  if (!previous.revealed && current.revealed)
    codes.push('game-of-captains-expedition-alien')
  if (previous.capacity < 5 && current.capacity === 5)
    codes.push('game-of-captains-expedition-capacity')
  if (previous.modules.length < 2 && current.modules.length === 2)
    codes.push('game-of-captains-expedition-modules')
  const rules = expeditionRulesFor(after.config)
  const result = rules.terminalResult(after.state)
  if (result && !rules.terminalResult(before.state)) {
    codes.push('game-of-captains-expedition-finish')
    if (result.winners.includes(id))
      codes.push('game-of-captains-expedition-win')
  }
  return codes
}
