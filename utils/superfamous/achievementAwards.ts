import type { SfCityGame } from './cityGame'
import type { SfCityEvent } from './citySave'

// Called only after an accepted action, never during journal replay. Local
// profile belongs to seat zero; other hotseat humans and CPUs do not award.
export function sfAchievementCodes(
  game: SfCityGame,
  event: SfCityEvent,
  beforePhase: SfCityGame['match']['phase'],
  legacy: boolean,
  careerFinished: boolean,
): string[] {
  const { match, finale, villain } = game
  const player = match.seats[0]
  if (!player) return []
  const codes: string[] = []
  if (event.type === 'command' && event.seat === 0) {
    const cmd = event.command
    if (cmd.type === 'seal') codes.push('superfamous-sealed')
    if (cmd.type === 'recruit' && cmd.npc && cmd.role)
      codes.push('superfamous-cast')
    if (cmd.type === 'signature-borrow') codes.push('superfamous-borrow')
  }
  if (
    event.type === 'resolve' &&
    beforePhase !== match.phase &&
    match.phase === 'reward' &&
    match.outcomes.some(
      (lane) =>
        lane.contested &&
        lane.winners.includes(0) &&
        match.showings.some(
          (showing) =>
            showing.id === lane.id && showing.seat === 0 && showing.armor > 0,
        ),
    )
  )
    codes.push('superfamous-armor')
  if (event.type !== 'advance') return codes
  if (player.form === 3) codes.push('superfamous-third-form')
  if (!legacy && Object.values(player.stats).some((stat) => stat >= 5))
    codes.push('superfamous-self-made')
  if (match.phase !== 'done' || !finale) return codes
  if (!finale.stopped) codes.push('superfamous-city-lost')
  else {
    const won = match.seats
      .slice(1)
      .every((rival) => player.renown > rival.renown)
    if (won) {
      codes.push('superfamous-first-win')
      if (player.morality === 5) codes.push('superfamous-saint')
      if (player.morality === -5) codes.push('superfamous-menace')
    }
    const contribution = villain.contribution[0] ?? 0
    if (
      contribution > 0 &&
      villain.contribution.slice(1).every((n) => contribution > n)
    )
      codes.push('superfamous-contribution')
  }
  if (legacy && careerFinished) codes.push('superfamous-legacy')
  return codes
}
