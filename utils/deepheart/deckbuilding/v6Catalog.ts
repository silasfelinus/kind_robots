import { CHARACTERS } from '../roster'
import type { RoleId } from '../types'
import { DELVE_MONSTERS, DELVE_TROPHIES } from './delveCatalog'
import type { Resource } from './deckEngine'

export const V6_CONTENT_VERSION = 'delve-competitive-6'
export const V6_DECK_CAP = 15
export const V6_HAND_SIZE = 5
export type CrewClass = 'muscle' | 'magic' | 'support' | 'wildcard'
export type V6CardKind = 'weapon' | 'coin' | 'spell' | 'gear' | 'magic-item'
type PassiveTrigger =
  'first-weapon' | 'first-coin' | 'first-spell' | 'first-gear' | 'first-trophy'
type PassiveResource = 'attack' | 'guard' | 'gold'
type PassiveKey = `${PassiveTrigger}-${PassiveResource}`
type MagicEffect =
  | 'double-next-weapon'
  | 'draw-at-turn-start'
  | 'extra-buy-at-turn-start'
  | 'guard-at-turn-start'
  | 'gold-at-turn-start'
  | 'action-at-turn-start'
  | 'free-trash-per-turn'
  | 'attack-at-turn-start'

export interface V6Card {
  id: string
  name: string
  kind: V6CardKind
  cost: number
  artKey: string
  effects: readonly { resource: Resource; amount: number }[]
  burnGold: number
  renown: number
  spell?: 'repeat' | 'trash'
  magic?: { effect: MagicEffect; amount: number }
}

export const V6_ROLE_CLASS: Readonly<Record<RoleId, CrewClass>> = {
  guardian: 'muscle',
  paladin: 'muscle',
  warrior: 'muscle',
  monk: 'muscle',
  mage: 'magic',
  warlock: 'magic',
  necromancer: 'magic',
  druid: 'magic',
  cleric: 'support',
  bard: 'support',
  alchemist: 'support',
  scholar: 'support',
  rogue: 'wildcard',
  ranger: 'wildcard',
  artificer: 'wildcard',
}

function card(
  id: string,
  name: string,
  kind: V6CardKind,
  cost: number,
  artKey: string,
  resource: Resource,
  amount: number,
  burnGold = 0,
  renown = 0,
): V6Card {
  return {
    id,
    name,
    kind,
    cost,
    artKey,
    effects: [{ resource, amount }],
    burnGold,
    renown,
  }
}

const face = (family: string) => 'deckbuilding/cards/' + family + '-1'

export const V6_STAPLES: Readonly<Record<CrewClass, V6Card>> = {
  muscle: card(
    'v6-blade',
    'Crew Blade',
    'weapon',
    2,
    face('strike'),
    'attack',
    3,
  ),
  magic: card(
    'v6-focus',
    'Arcane Focus',
    'spell',
    2,
    face('focus'),
    'attack',
    2,
  ),
  support: card('v6-purse', 'Crew Purse', 'coin', 2, face('coin'), 'gold', 2),
  wildcard: card(
    'v6-quick-scout',
    'Quick Scout',
    'spell',
    2,
    face('scout'),
    'draw',
    1,
  ),
}

type SignatureRow = readonly [
  string,
  string,
  V6CardKind,
  Resource,
  number,
  PassiveKey,
  number,
]

const signatures: readonly SignatureRow[] = [
  [
    'brannoc',
    'Shield-Ring Bash',
    'weapon',
    'attack',
    3,
    'first-weapon-attack',
    1,
  ],
  ['oona', 'Tavern Door', 'gear', 'guard', 3, 'first-gear-guard', 1],
  ['grell', 'Hold the Line', 'weapon', 'attack', 4, 'first-weapon-attack', 1],
  ['corvin', 'Broken Oath', 'weapon', 'attack', 3, 'first-trophy-attack', 1],
  ['thessaly', 'Dawn Smite', 'weapon', 'attack', 4, 'first-weapon-attack', 1],
  ['idris', 'Lantern Vow', 'spell', 'actions', 1, 'first-spell-guard', 1],
  ['sable', 'Morrow Edge', 'weapon', 'attack', 4, 'first-trophy-gold', 1],
  ['ragna', 'Ironsong Sweep', 'weapon', 'attack', 5, 'first-weapon-attack', 1],
  ['dagny', 'Fell Counter', 'weapon', 'attack', 4, 'first-gear-attack', 1],
  ['torvald', 'Stonehammer', 'weapon', 'attack', 4, 'first-weapon-attack', 1],
  ['kaz', 'Ironjaw Charge', 'weapon', 'attack', 5, 'first-trophy-attack', 1],
  ['pelham', 'Gorse Lance', 'weapon', 'attack', 3, 'first-coin-attack', 1],
  ['lio', 'Sunhand Palm', 'weapon', 'attack', 3, 'first-spell-attack', 1],
  ['juniper', 'Quell Step', 'spell', 'draw', 2, 'first-weapon-guard', 1],
  ['ash', 'Seven-Winds Strike', 'weapon', 'attack', 3, 'first-spell-attack', 1],
  ['moss', 'Mossward', 'spell', 'guard', 3, 'first-spell-guard', 1],
  ['yarrow', 'Thornweave', 'spell', 'attack', 4, 'first-spell-attack', 1],
  ['badger', 'Old Root Wisdom', 'spell', 'draw', 2, 'first-trophy-guard', 1],
  [
    'quillon',
    'Fairweather Formula',
    'spell',
    'actions',
    2,
    'first-spell-guard',
    1,
  ],
  ['seraphine', 'Glass Prism', 'spell', 'draw', 2, 'first-gear-gold', 1],
  ['ember', 'Kett Spark', 'spell', 'attack', 5, 'first-spell-attack', 1],
  ['marisol', 'Vantreese Veil', 'spell', 'guard', 4, 'first-spell-guard', 1],
  ['lucan', 'Thorne Hex', 'spell', 'attack', 4, 'first-trophy-attack', 1],
  ['hesper', 'Crane Familiar', 'spell', 'draw', 2, 'first-trophy-gold', 1],
  ['gloam', 'Dusk Bargain', 'spell', 'gold', 2, 'first-spell-attack', 1],
  ['mortimer', 'Vale of Bones', 'spell', 'attack', 4, 'first-trophy-attack', 1],
  ['ines', 'Ravelle Rite', 'spell', 'guard', 3, 'first-trophy-guard', 1],
  ['crell', "Widow's Whisper", 'spell', 'draw', 2, 'first-trophy-gold', 1],
  ['hesk', "Mother's Blessing", 'spell', 'guard', 3, 'first-coin-guard', 1],
  ['fen', 'Larkspur Salve', 'spell', 'draw', 2, 'first-coin-gold', 1],
  ['aurel', 'Alms of Dawn', 'coin', 'gold', 2, 'first-coin-guard', 1],
  ['liesl', 'Brasswhistle Tithe', 'coin', 'gold', 2, 'first-gear-gold', 1],
  ['jory', 'Larkin Refrain', 'spell', 'actions', 2, 'first-spell-gold', 1],
  ['delphine', 'Sorrel Serenade', 'spell', 'draw', 2, 'first-coin-gold', 1],
  ['calla', 'Calla Chorus', 'spell', 'buys', 1, 'first-spell-guard', 1],
  ['benny', 'Haas Ballad', 'coin', 'gold', 2, 'first-trophy-gold', 1],
  ['quince', 'Mabry Mixture', 'spell', 'gold', 3, 'first-gear-gold', 1],
  ['aldous', "Pike's Flask", 'spell', 'attack', 4, 'first-coin-attack', 1],
  ['ambrose', 'Kettleby Ledger', 'spell', 'buys', 1, 'first-coin-gold', 1],
  ['tamsin', 'Holloway Index', 'spell', 'draw', 2, 'first-spell-gold', 1],
  ['vex', "Marlowe's Cut", 'weapon', 'attack', 4, 'first-coin-attack', 1],
  ['pip', 'Thistledown Trick', 'spell', 'draw', 2, 'first-coin-gold', 1],
  ['corso', "Vane's Purse", 'coin', 'gold', 2, 'first-weapon-gold', 1],
  ['nettle', "Nettle's Trap", 'gear', 'attack', 2, 'first-gear-attack', 1],
  ['rook', 'Halloran Feint', 'spell', 'attack', 3, 'first-spell-attack', 1],
  ['wren', 'Halloran Volley', 'weapon', 'attack', 4, 'first-weapon-guard', 1],
  ['tobiah', 'Fernweather Trail', 'spell', 'draw', 2, 'first-trophy-gold', 1],
  ['skarra', "Skarra's Snare", 'gear', 'attack', 3, 'first-gear-guard', 1],
  ['hollis', 'Reed Scout', 'spell', 'draw', 2, 'first-weapon-gold', 1],
  ['gizelle', 'Brasswhistle Gadget', 'gear', 'gold', 1, 'first-gear-gold', 1],
]

export const V6_CREW = signatures.map(
  ([id, name, kind, resource, amount, passive, bonus]) => {
    const delver = CHARACTERS.find((candidate) => candidate.id === id)
    if (!delver) throw new Error('Unknown v6 delver: ' + id)
    const crewClass = V6_ROLE_CLASS[delver.role]
    const staple = V6_STAPLES[crewClass].id
    const signature = card(
      'v6-signature-' + id,
      name,
      kind,
      0,
      'cast:' + id,
      resource,
      amount,
      kind === 'gear' ? 1 : 0,
    )
    return {
      id,
      name: delver.name,
      crewClass,
      artKey: 'cast:' + id,
      signature,
      starter: [staple, staple, signature.id],
      passive: { key: passive, amount: bonus },
    }
  },
)

type MerchantRow = readonly [
  string,
  string,
  V6CardKind,
  number,
  string,
  Resource,
  number,
  number,
  number,
]

const merchantRows: readonly MerchantRow[] = [
  ['cleave', 'Cleave', 'weapon', 3, 'cleave', 'attack', 5, 0, 0],
  ['reef-spear', 'Reef Spear', 'weapon', 4, 'spear', 'attack', 6, 0, 0],
  ['ember-strike', 'Ember Strike', 'weapon', 5, 'ember', 'attack', 8, 0, 0],
  ['riposte', 'Riposte', 'weapon', 3, 'parry', 'attack', 4, 0, 0],
  ['salvage', 'Salvage', 'coin', 3, 'salvage', 'gold', 2, 0, 0],
  ['pearl', 'Pearl', 'coin', 5, 'pearl', 'gold', 3, 0, 0],
  ['broken-crown', 'Broken Crown', 'coin', 6, 'crown', 'gold', 4, 0, 0],
  ['scout', 'Scout Ahead', 'spell', 3, 'scout', 'draw', 2, 0, 0],
  ['rune-scribe', 'Rune Scribe', 'spell', 4, 'scribe', 'draw', 3, 0, 0],
  ['bargain', 'Bargain', 'spell', 4, 'trade', 'buys', 1, 0, 0],
  ['ash-oracle', 'Ash Oracle', 'spell', 5, 'oracle', 'actions', 2, 0, 0],
  ['siren-song', 'Siren Song', 'spell', 4, 'song', 'attack', 4, 0, 0],
  ['oath', 'Oath of Return', 'spell', 3, 'oath', 'guard', 4, 0, 0],
  ['steady-breath', 'Steady Breath', 'spell', 2, 'focus', 'actions', 2, 0, 0],
  ['grave-lantern', 'Grave Lantern', 'gear', 3, 'lantern', 'attack', 2, 2, 2],
  ['old-buckler', 'Old Buckler', 'gear', 2, 'ward', 'guard', 2, 1, 2],
  ['tide-ward', 'Tide Ward', 'gear', 4, 'tideward', 'guard', 4, 2, 3],
  [
    'drowned-harpoon',
    'Drowned Harpoon',
    'gear',
    5,
    'harpoon',
    'attack',
    4,
    3,
    3,
  ],
  ['basalt-wall', 'Basalt Wall', 'gear', 5, 'basalt', 'guard', 5, 3, 4],
  ['heartstone', 'Heartstone', 'gear', 6, 'heart', 'attack', 4, 4, 4],
]

export const V6_MERCHANT: V6Card[] = merchantRows.map(
  ([id, name, kind, cost, family, resource, amount, burn, renown]) => ({
    ...card(
      'v6-' + id,
      name,
      kind,
      cost,
      face(family),
      resource,
      amount,
      burn,
      renown,
    ),
    ...(id === 'ash-oracle' ? { spell: 'repeat' as const } : {}),
    ...(id === 'rune-scribe' ? { spell: 'trash' as const } : {}),
  }),
)

export function v6SpecialText(card: V6Card | undefined): string {
  if (card?.spell === 'repeat') return 'Repeat the next played card this turn'
  if (card?.spell === 'trash')
    return 'Trash one card from hand for free this turn'
  return ''
}

type MagicRow = readonly [string, string, string, MagicEffect, number, number]
const magicRows: readonly MagicRow[] = [
  ['mirror-blade', 'Mirror Blade', 'harpoon', 'double-next-weapon', 1, 3],
  ['dawn-beacon', 'Dawn Beacon', 'lantern', 'draw-at-turn-start', 1, 3],
  ['royal-charter', 'Royal Charter', 'trade', 'extra-buy-at-turn-start', 1, 2],
  ['mountain-heart', 'Mountain Heart', 'basalt', 'guard-at-turn-start', 3, 3],
  ['moon-pearl', 'Moon Pearl', 'pearl', 'gold-at-turn-start', 1, 3],
  ['perfect-focus', 'Perfect Focus', 'focus', 'action-at-turn-start', 1, 2],
  ['ghost-route', 'Ghost Route', 'scout', 'free-trash-per-turn', 1, 2],
  ['sunshard', 'Sunshard', 'ember', 'attack-at-turn-start', 2, 3],
]

export const V6_MAGIC_ITEMS: readonly V6Card[] = magicRows.map(
  ([id, name, family, effect, amount, renown]) => ({
    id: 'v6-magic-' + id,
    name,
    kind: 'magic-item',
    cost: 7,
    artKey: face(family),
    effects: [],
    burnGold: 0,
    renown,
    magic: { effect, amount },
  }),
)

// Keep the original printed encounter requirements for saved preview matches.
const encounterRows = [
  {
    id: 'shrine',
    name: 'Forgotten Shrine',
    guard: 2,
    effect: 'trash',
    gold: 0,
    artKey: 'room:puzzle',
  },
  {
    id: 'library',
    name: 'Buried Library',
    guard: 3,
    effect: 'upgrade',
    gold: 0,
    artKey: 'moment:puzzle-solved',
  },
  {
    id: 'merchant',
    name: 'Travelling Merchant',
    guard: 2,
    effect: 'buy-magic',
    gold: 0,
    artKey: 'room:choice',
  },
  {
    id: 'gamble',
    name: 'The Lich’s Wager',
    guard: 3,
    effect: 'curse-or-treasure',
    gold: 0,
    artKey: 'moment:lich-offer',
  },
  {
    id: 'chest',
    name: 'Sealed Chest',
    guard: 3,
    effect: 'gold',
    gold: 3,
    artKey: 'room:treasure',
  },
  {
    id: 'cache',
    name: 'Smuggler Cache',
    guard: 2,
    effect: 'gold',
    gold: 2,
    artKey: 'moment:treasure-hoard',
  },
  {
    id: 'gate',
    name: 'Rune Gate',
    guard: 4,
    effect: 'upgrade',
    gold: 0,
    artKey: 'moment:keystone',
  },
  {
    id: 'door',
    name: 'Weeping Door',
    guard: 3,
    effect: 'trash',
    gold: 0,
    artKey: 'moment:weeping-door',
  },
] as const

export const V6_ENCOUNTERS = encounterRows.map((encounter) => ({
  ...encounter,
  guard: encounter.guard - 1,
  legacyGuard: encounter.guard,
}))

export const V6_DUNGEON = ([1, 2, 3] as const).map((layer) => {
  const monsters = DELVE_MONSTERS.filter(
    (monster) => monster.depth === layer,
  ).map((monster) => {
    const trophy = DELVE_TROPHIES.find((entry) => entry.monster === monster.id)!
    return {
      id: monster.id,
      name: monster.name,
      artKey: trophy.artKey,
      // v6 has a much smaller deck and only nine rounds. Preserve the
      // original trophy catalog for v1-v5; tune the preview's combat costs.
      strength: monster.boss
        ? [8, 11, 14][layer - 1]!
        : Math.max(2, Math.round(trophy.strength * 0.7)),
      renown: trophy.renown,
      trophyId: trophy.id,
      gold: monster.boss ? layer + 2 : layer,
      boss: monster.boss,
    }
  })
  return {
    layer,
    pileCount: 3,
    monsters,
    encounters: V6_ENCOUNTERS.map((encounter) => encounter.id),
  }
})

export const V6_CARDS: readonly V6Card[] = [
  ...Object.values(V6_STAPLES),
  ...V6_CREW.map((delver) => delver.signature),
  ...V6_MERCHANT,
  ...V6_MAGIC_ITEMS,
]
