import type { SfCityGame } from './cityGame'
import { sfRunnerUpSeat, type SfDraftMatch } from './draftMatch'
import { sfCityAwardView } from './cityAwards'
import { SF_GADGET_DECK } from './draftContent'
import { sfActivity, type SfActivityId } from './locations'
import { sfNpc } from './deck'
import { sfBiography } from './biographies'
import { sfSignatureSlotView } from './signatureSlots'
import { SF_DRAFT_ROLES, sfDraftRoleLabel } from './draftCast'

export interface SfNewsResult {
  seat: number
  lane: SfActivityId
  result: 'won' | 'tied' | 'missed'
  cleared: number
  ordinary: boolean
  runnerUp?: true
}

export interface SfNewsEdition {
  round: number
  results: SfNewsResult[]
  destroyed: SfActivityId[]
}

export function sfNewsEdition(match: SfDraftMatch): SfNewsEdition {
  const results = match.showings.flatMap((showing): SfNewsResult[] => {
    const outcome = match.outcomes.find((item) => item.id === showing.id)
    if (!outcome) return []
    const grant = outcome.grants.find((item) => item.seat === showing.seat)
    return [
      {
        seat: showing.seat,
        lane: showing.id,
        result: outcome.winners.includes(showing.seat)
          ? 'won'
          : outcome.tied.includes(showing.seat)
            ? 'tied'
            : 'missed',
        cleared: grant?.cleared ?? 0,
        ordinary: grant?.ordinary ?? false,
        ...(match.rules.runnerUpCredit &&
        sfRunnerUpSeat(match, outcome) === showing.seat
          ? { runnerUp: true as const }
          : {}),
      },
    ]
  })
  return {
    round: match.round,
    results,
    destroyed: match.outcomes
      .filter((outcome) => outcome.threat.destroyed)
      .map((outcome) => outcome.id),
  }
}

export function sfNewsHeadline(result: SfNewsResult, name: string): string {
  const lane = sfActivity(result.lane).title
  if (result.cleared)
    return `${name} clears ${result.cleared} threat tokens at ${lane}.`
  if (result.result === 'tied')
    return `Deadlock at ${lane}: ${name} misses the cut on a tie.`
  if (result.runnerUp) return `${name} takes the runner-up Credit at ${lane}.`
  if (result.result === 'missed') return `${name} leaves ${lane} empty-handed.`
  return result.ordinary
    ? `${name} takes a spot at ${lane}.`
    : `${name} wins at ${lane}, but the reward remains blocked.`
}

export function sfFinalDossier(game: SfCityGame) {
  if (game.match.phase !== 'done' || !game.finale) return []
  const { match, finale } = game
  const ranked = match.seats
    .map((player, seat) => ({ player, seat }))
    .sort((a, b) => b.player.renown - a.player.renown || a.seat - b.seat)
  return ranked.map(({ player, seat }, index) => {
    const identity = match.cast.players[seat]!
    const results = game.news.flatMap((edition) =>
      edition.results.filter((result) => result.seat === seat),
    )
    const npc = sfNpc(identity)
    return {
      seat,
      identity,
      name: npc.alias,
      placement: index + (finale.villainFirst ? 2 : 1),
      renown: player.renown,
      awards: sfCityAwardView(game).filter(
        (award) => award.result?.seat === seat,
      ),
      alignment: player.alignment,
      form: player.form,
      biography: sfBiography(identity, player.form, game.powers[seat]!.face),
      stats: { ...player.stats },
      powers: sfSignatureSlotView(match, seat, null).filter(
        (power) => power.unlocked,
      ),
      cast: SF_DRAFT_ROLES.flatMap((role) => {
        const entry = match.cast.roles[seat]?.[role]
        return entry
          ? [
              {
                role: sfDraftRoleLabel(role, player.alignment === 'villain'),
                name: sfNpc(entry.npc).alias,
                npc: entry.npc,
                points: entry.points,
              },
            ]
          : []
      }),
      gear: (match.content.inventory[seat] ?? []).map(
        (id) => SF_GADGET_DECK.find((card) => card.id === id)?.title ?? id,
      ),
      won: results.filter((result) => result.result === 'won').length,
      missed: results.filter((result) => result.result !== 'won').length,
      cleared: results.reduce((sum, result) => sum + result.cleared, 0),
      contribution: game.villain.contribution[seat] ?? 0,
    }
  })
}
