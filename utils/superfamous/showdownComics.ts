import type { SfDraftMatch } from './draftMatch'
import { sfActivity } from './locations'

type ShowdownView = Pick<SfDraftMatch, 'phase' | 'outcomes' | 'showings'>

// Only authoritative, revealed scores can generate a comic. The pre-reveal
// psychic window and sealed bids never enter this presentation.
export function sfShowdownComics(
  view: ShowdownView,
  name: (seat: number) => string,
) {
  if (view.phase !== 'reward') return []
  return view.outcomes
    .filter((outcome) => outcome.contested)
    .flatMap((outcome) => {
      const contenders = view.showings.filter(
        (entry) => entry.id === outcome.id && entry.total !== null,
      )
      if (contenders.length < 2) return []
      const title = sfActivity(outcome.id).title
      const names = contenders.map((entry) => name(entry.seat)).join(' vs ')
      const clash = contenders.map(
        (entry) =>
          name(entry.seat) +
          ': ' +
          entry.tokens +
          ' tokens + ' +
          entry.stat +
          ' stat + ' +
          entry.armor * 2 +
          ' armor + ' +
          (entry.die ?? 0) +
          ' die + ' +
          ((entry.bonus ?? 0) + (entry.grudgeBonus ?? 0)) +
          ' modifiers = ' +
          entry.total,
      )
      const winners = outcome.winners.map(name)
      const tied = outcome.tied.map(name)
      const aftermath = [
        winners.length ? winners.join(' and ') + ' win.' : 'No winner.',
        tied.length ? 'Deadlock: ' + tied.join(' and ') + '.' : '',
        ...outcome.grants.map(
          (grant) =>
            name(grant.seat) +
            ': ' +
            (grant.ordinary ? 'ordinary reward' : 'no ordinary reward') +
            (grant.cleared ? ', clears ' + grant.cleared + ' threats' : '') +
            '.',
        ),
      ]
        .filter(Boolean)
        .join(' ')
      return [
        {
          id: outcome.id,
          title,
          setup: names + ' clash at ' + title + '.',
          clash,
          aftermath,
        },
      ]
    })
}
