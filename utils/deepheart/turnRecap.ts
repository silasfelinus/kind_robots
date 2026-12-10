import { encounterFor } from './deckbuilding/v6Dungeon'
import type { OnlineRecapEntry } from '../multiplayer/onlineMatchClient'
import { CHARACTERS } from './roster'
import {
  DELVE_MONSTERS,
  EXPANDED_DELVE_ROOMS,
} from './deckbuilding/delveCatalog'
import { V6_PLAYABLE_FAMILIES } from './deckbuilding/v6Crew'

/** Same public vocabulary for local rival turns and online catch-up. */
export function describeDelveAction(entry: OnlineRecapEntry): string {
  const action = entry.outcome
  if (!action) return 'acted'
  const id = action.cardId
  switch (action.kind) {
    case 'draft':
      return (
        'recruited ' +
        (CHARACTERS.find((hero) => hero.id === id)?.name ?? 'a delver')
      )
    case 'defeat':
      return (
        'defeated ' +
        (DELVE_MONSTERS.find((monster) => monster.id === id)?.name ??
          'a monster') +
        (action.renown === undefined ? '' : ' · +' + action.renown + ' renown')
      )
    case 'attack':
      return (
        'attacked ' +
        (DELVE_MONSTERS.find((monster) => monster.id === id)?.name ??
          'a monster')
      )
    case 'claim-monster':
      return (
        'claimed ' +
        (DELVE_MONSTERS.find((monster) => monster.id === id)?.name ??
          'a monster') +
        ' · rivals need +2 attack'
      )
    case 'steal-gold':
      return 'stole 1 gold'
    case 'buy':
      return (
        'bought ' +
        (V6_PLAYABLE_FAMILIES.find((card) => card.id === id)?.tiers[0].name ??
          'a card')
      )
    case 'room':
      return (
        'explored ' +
        (encounterFor(id ?? '')?.name ??
          EXPANDED_DELVE_ROOMS.find((room) => room.id === id)?.name ??
          'a room')
      )
    case 'end':
      return 'ended their turn'
    default:
      return 'acted'
  }
}
