import type { SfOnlineCommand, SfOnlineView } from './onlineClient'
import { sfOnlineId } from './onlineClient'
import type { SfScrapbookPage } from './scrapbook'

export function sfOnlineDossier(view: SfOnlineView): SfScrapbookPage | null {
  const game = view.game?.game
  if (
    !sfOnlineId(view.id) ||
    view.status !== 'finished' ||
    !game?.finale ||
    game.phase !== 'done'
  )
    return null
  const dossier = game.dossier.find((entry) => entry.seat === view.seat)
  if (!dossier || view.game?.seat !== view.seat) return null
  return {
    id: 'online:' + view.id + ':' + dossier.identity,
    mode: 'online',
    identity: dossier.identity,
    form: dossier.form,
    face: game.powerFace === 'villain' ? 'villain' : 'hero',
    renown: dossier.renown,
    placement: dossier.placement,
    ending: game.finale.stopped ? 'city-saved' : 'city-lost',
    villains: [game.villain.boss],
    headlines: [
      dossier.won + ' locations won',
      dossier.cleared + ' threats cleared',
      dossier.contribution + ' finale contribution',
    ],
    cast: dossier.cast.map((entry) => entry.role + ': ' + entry.name),
    castIds: dossier.cast.map((entry) => entry.npc).filter(Boolean),
  }
}

export function sfOnlineConfirmedAction(command: SfOnlineCommand) {
  const metrics: string[] = []
  const codes: string[] = []
  if (command.type === 'seal') {
    metrics.push('bid-sealed')
    codes.push('superfamous-sealed')
  }
  if (command.type === 'recruit' && command.npc && command.role) {
    metrics.push('npc-recruited')
    codes.push('superfamous-cast')
  }
  if (command.type === 'signature-borrow') codes.push('superfamous-borrow')
  return { metrics, codes }
}

// No private rival commands or inferred timeout actions. A durable receipt
// identifies each completed round, with the final outcome on the final round.
export function sfOnlineProgress(view: SfOnlineView) {
  const game = view.game?.game
  const codes: string[] = []
  const receipts: { id: string; metrics: string[] }[] = []
  if (
    !sfOnlineId(view.id) ||
    !game ||
    view.game?.seat !== view.seat ||
    !['playing', 'finished'].includes(view.status)
  )
    return { codes, receipts }
  const player = game.seats[view.seat]
  if (!player) return { codes, receipts }
  const final = sfOnlineDossier(view)
  const completed = Math.max(0, Math.min(8, final ? 8 : game.round - 1))
  for (let round = 1; round <= completed; round++) {
    const metrics = ['round-completed']
    if (round === 8 && final) {
      metrics.push('act-completed')
      if (game.finale?.stopped) metrics.push('villain-stopped')
    }
    receipts.push({ id: 'sf-online:' + view.id + ':' + round, metrics })
  }
  if (player.form === 3) codes.push('superfamous-third-form')
  if (Object.values(player.stats).some((stat) => stat >= 5))
    codes.push('superfamous-self-made')
  if (
    game.phase !== 'bid' &&
    game.outcomes.some(
      (lane) =>
        lane.contested &&
        lane.winners.includes(view.seat) &&
        game.showings.some(
          (showing) =>
            showing.id === lane.id &&
            showing.seat === view.seat &&
            showing.armor > 0,
        ),
    )
  )
    codes.push('superfamous-armor')
  if (final && game.finale) {
    if (!game.finale.stopped) codes.push('superfamous-city-lost')
    else {
      const won = game.seats.every(
        (rival, seat) => seat === view.seat || player.renown > rival.renown,
      )
      if (won) {
        codes.push('superfamous-first-win')
        if (player.morality === 5) codes.push('superfamous-saint')
        if (player.morality === -5) codes.push('superfamous-menace')
      }
      const contribution = game.villain.contribution[view.seat] ?? 0
      if (
        contribution > 0 &&
        game.villain.contribution.every(
          (n, seat) => seat === view.seat || contribution > n,
        )
      )
        codes.push('superfamous-contribution')
    }
  }
  return { codes, receipts }
}
