import { ENEMIES } from '../dungeon'
import { CHARACTERS } from '../roster'
import type {
  CardFamily,
  CardInstance,
  CardFace,
  CardKind,
  CardEffect,
  Resource,
} from './deckEngine'

type EffectRow = readonly [Resource, number, number, number]
type FamilyRow = readonly [
  string,
  CardKind,
  number,
  number,
  readonly [string, string, string],
  readonly EffectRow[],
]
const rows: readonly FamilyRow[] = [
  [
    'strike',
    'attack',
    0,
    1,
    ['Rusty Blade', 'Tempered Blade', 'Heartsteel Blade'],
    [
      ['attack', 3, 5, 7],
      ['actions', 1, 1, 1],
    ],
  ],
  [
    'ward',
    'defense',
    0,
    1,
    ['Old Buckler', 'Iron Ward', 'Living Bulwark'],
    [
      ['guard', 3, 5, 7],
      ['actions', 1, 1, 1],
    ],
  ],
  [
    'coin',
    'treasure',
    0,
    1,
    ['Copper Purse', 'Silver Purse', 'Golden Purse'],
    [['gold', 1, 2, 3]],
  ],
  [
    'focus',
    'utility',
    2,
    1,
    ['Steady Breath', 'Still Mind', 'Perfect Focus'],
    [
      ['draw', 1, 2, 3],
      ['actions', 1, 1, 2],
    ],
  ],
  ['wound', 'curse', 0, 1, ['Bruise', 'Old Scar', 'Deep Scar'], []],
  [
    'cleave',
    'attack',
    3,
    1,
    ['Cleave', 'Arc of Iron', 'Reaper Arc'],
    [['attack', 5, 7, 10]],
  ],
  [
    'parry',
    'defense',
    2,
    1,
    ['Parry', 'Riposte', 'Mirror Guard'],
    [
      ['guard', 3, 4, 5],
      ['attack', 1, 2, 3],
    ],
  ],
  [
    'scout',
    'utility',
    3,
    1,
    ['Scout Ahead', 'Secret Passage', 'Ghost Route'],
    [
      ['draw', 2, 3, 4],
      ['actions', 1, 1, 2],
    ],
  ],
  [
    'lantern',
    'equipment',
    3,
    1,
    ['Grave Lantern', 'Soul Lantern', 'Dawn Beacon'],
    [
      ['attack', 2, 3, 4],
      ['draw', 1, 1, 2],
      ['actions', 1, 1, 1],
    ],
  ],
  [
    'medic',
    'companion',
    3,
    1,
    ['Field Medic', 'Heartkeeper', 'Saint of Ash'],
    [
      ['guard', 4, 6, 8],
      ['actions', 1, 1, 1],
    ],
  ],
  [
    'salvage',
    'treasure',
    3,
    1,
    ['Salvage', 'Silver Salvage', 'Royal Salvage'],
    [['gold', 2, 3, 4]],
  ],
  [
    'spear',
    'attack',
    4,
    2,
    ['Reef Spear', 'Tidal Lance', 'Ocean Pike'],
    [
      ['attack', 6, 9, 12],
      ['guard', 1, 2, 3],
    ],
  ],
  [
    'tideward',
    'defense',
    4,
    2,
    ['Tide Ward', 'Coral Fortress', 'Ocean Shield'],
    [
      ['guard', 6, 8, 11],
      ['actions', 1, 1, 1],
    ],
  ],
  [
    'scribe',
    'companion',
    4,
    2,
    ['Rune Scribe', 'Glyph Sage', 'Living Library'],
    [
      ['draw', 2, 3, 4],
      ['gold', 1, 2, 3],
      ['actions', 1, 1, 2],
    ],
  ],
  [
    'trade',
    'utility',
    4,
    2,
    ['Bargain', 'Guild Contract', 'Royal Charter'],
    [
      ['gold', 2, 3, 4],
      ['buys', 1, 1, 2],
      ['actions', 1, 1, 1],
    ],
  ],
  [
    'pearl',
    'treasure',
    5,
    2,
    ['Pearl', 'Black Pearl', 'Moon Pearl'],
    [['gold', 3, 4, 5]],
  ],
  [
    'harpoon',
    'equipment',
    5,
    2,
    ['Drowned Harpoon', 'Storm Harpoon', 'Leviathan Hook'],
    [
      ['attack', 4, 6, 8],
      ['actions', 1, 1, 1],
    ],
  ],
  [
    'song',
    'companion',
    4,
    2,
    ['Siren Song', 'Abyss Anthem', 'Song of Return'],
    [
      ['attack', 2, 4, 6],
      ['guard', 2, 4, 6],
      ['draw', 1, 2, 2],
    ],
  ],
  [
    'ember',
    'attack',
    5,
    3,
    ['Ember Strike', 'Pyre Blade', 'Sunshard'],
    [['attack', 9, 12, 15]],
  ],
  [
    'basalt',
    'defense',
    5,
    3,
    ['Basalt Wall', 'Obsidian Gate', 'Mountain Heart'],
    [
      ['guard', 9, 12, 15],
      ['attack', 2, 3, 4],
    ],
  ],
  [
    'oracle',
    'companion',
    6,
    3,
    ['Ash Oracle', 'Furnace Seer', 'Last Prophet'],
    [
      ['draw', 3, 4, 5],
      ['actions', 2, 2, 3],
    ],
  ],
  [
    'crown',
    'treasure',
    6,
    3,
    ['Broken Crown', 'Ancient Crown', 'Crown of Dawn'],
    [
      ['gold', 4, 5, 6],
      ['buys', 1, 1, 1],
    ],
  ],
  [
    'heart',
    'equipment',
    6,
    3,
    ['Heartstone', 'Beating Heartstone', 'Deepheart Relic'],
    [
      ['attack', 5, 7, 9],
      ['guard', 4, 6, 8],
      ['actions', 1, 1, 1],
    ],
  ],
  [
    'oath',
    'utility',
    5,
    3,
    ['Oath of Return', 'Oath of Kinship', 'Unbroken Oath'],
    [
      ['guard', 4, 6, 8],
      ['draw', 2, 3, 4],
      ['actions', 1, 2, 2],
    ],
  ],
]
export const DELVE_CONTENT_VERSION = 'delve-1'
export const LEGACY_DELVE_FAMILIES: CardFamily[] = rows.map(
  ([id, kind, cost, , names, effects]) => {
    const face = (index: 0 | 1 | 2): CardFace => ({
      name: names[index],
      artKey: 'deckbuilding/cards/' + id + '-' + (index + 1),
      effects: effects.map((row): CardEffect => ({
        resource: row[0],
        amount: row[index + 1] as number,
      })),
    })
    return { id, kind, cost, tiers: [face(0), face(1), face(2)] }
  },
)
export const DELVE_MARKET = rows
  .filter((row) => row[2] > 0)
  .map(([id, , cost, depth]) => ({ id, cost, depth }))
// Additional families reuse the actual illustrated classic bestiary.
const additionalRows: readonly FamilyRow[] = [
  [
    'spirit-call',
    'companion',
    3,
    1,
    ['Call Shade', 'Call Wisp', 'Call Hollow'],
    [
      ['draw', 1, 2, 3],
      ['guard', 2, 3, 4],
      ['actions', 1, 1, 1],
    ],
  ],
  [
    'chitin-armor',
    'equipment',
    4,
    2,
    ['Reefcrab Carapace', 'Wreckguard Shell', 'Basalt Plate'],
    [
      ['guard', 5, 7, 10],
      ['attack', 1, 2, 3],
    ],
  ],
  [
    'fire-pact',
    'companion',
    5,
    3,
    ['Sparkfox Pact', 'Fumeviper Pact', 'Furnace Pact'],
    [
      ['attack', 5, 7, 10],
      ['draw', 1, 1, 2],
      ['actions', 1, 1, 1],
    ],
  ],
]
const additionalArt = [
  ['enemy:shade', 'enemy:wisp', 'enemy:hollow'],
  ['enemy:reefcrab', 'enemy:wreckguard', 'enemy:basalt'],
  ['enemy:sparkfox', 'enemy:fumeviper', 'enemy:furnace'],
] as const
export const DELVE_FAMILIES: CardFamily[] = [
  ...LEGACY_DELVE_FAMILIES,
  ...additionalRows.map(
    ([id, kind, cost, , names, effects], row): CardFamily => {
      const face = (index: 0 | 1 | 2): CardFace => ({
        name: names[index],
        artKey: additionalArt[row]![index],
        effects: effects.map((effect) => ({
          resource: effect[0],
          amount: effect[index + 1] as number,
        })),
      })
      return { id, kind, cost, tiers: [face(0), face(1), face(2)] }
    },
  ),
]
export const EXPANDED_DELVE_MARKET = [
  ...DELVE_MARKET,
  ...additionalRows.map(([id, , cost, depth]) => ({ id, cost, depth })),
]
const competitiveHeroRows = [
  ['brannoc', 'ward', 'parry'],
  ['oona', 'ward', 'medic'],
  ['grell', 'strike', 'parry'],
  ['corvin', 'strike', 'lantern'],
  ['thessaly', 'ward', 'focus'],
  ['pip', 'coin', 'scout'],
] as const
const soloHeroRows = [
  ['idris', 'ward', 'lantern'],
  ['ragna', 'strike', 'cleave'],
  ['vex', 'coin', 'parry'],
  ['quillon', 'focus', 'scribe'],
  ['jory', 'ward', 'scout'],
  ['gizelle', 'coin', 'salvage'],
] as const
const heroRows = [...competitiveHeroRows, ...soloHeroRows] as const
export const DELVE_HEROES = heroRows.map(([id, extra, special]) => ({
  id,
  name: CHARACTERS.find((hero) => hero.id === id)!.name,
  artKey: 'cast:' + id,
  starter: [
    'strike',
    'strike',
    'strike',
    'ward',
    'ward',
    'coin',
    'coin',
    'coin',
    extra,
    special,
  ],
}))

/**
 * Crew of two (deepheart/t-029): each delver brings four role-shaped cards plus
 * their signature card, so two drafted delvers form the 10-card starting deck.
 */
const CREW_ROLE_CARDS: Record<string, readonly string[]> = {
  guardian: ['ward', 'ward', 'strike', 'coin'],
  paladin: ['strike', 'ward', 'coin', 'coin'],
  warrior: ['strike', 'strike', 'ward', 'coin'],
  rogue: ['coin', 'coin', 'strike', 'focus'],
  mage: ['focus', 'coin', 'coin', 'strike'],
  bard: ['coin', 'coin', 'ward', 'focus'],
  artificer: ['coin', 'coin', 'ward', 'strike'],
}
export const CREW_SIZE = 2
export const CREW_DELVERS = heroRows.map(([id, , signature]) => {
  const character = CHARACTERS.find((hero) => hero.id === id)!
  const role = CREW_ROLE_CARDS[character.role]
  if (!role) throw new Error('No crew role cards for ' + character.role)
  return {
    id,
    name: character.name,
    role: character.role,
    artKey: 'cast:' + id,
    signature,
    starter: [...role, signature],
  }
})

export const COMPETITIVE_DELVE_HEROES = DELVE_HEROES.slice(
  0,
  competitiveHeroRows.length,
)

const competitiveMonsterRows = [
  ['rats', 1, 4, 2, 2, 2],
  ['skeleton', 1, 6, 3, 3, 2],
  ['slime', 1, 7, 2, 3, 3],
  ['cutthroat', 1, 5, 4, 3, 2],
  ['knight', 2, 10, 5, 5, 3],
  ['lamprey', 2, 8, 6, 4, 3],
  ['cultist', 2, 9, 5, 4, 4],
  ['golem', 2, 12, 4, 5, 4],
  ['imp', 3, 11, 6, 5, 4],
  ['hound', 3, 12, 8, 6, 4],
  ['pyre', 3, 13, 7, 6, 5],
  ['obsidian', 3, 15, 6, 7, 5],
  ['warden', 1, 12, 4, 7, 4],
  ['brine', 2, 20, 7, 10, 6],
  ['king', 3, 28, 10, 14, 8],
] as const
const soloMonsterRows = [
  ['shade', 1, 5, 3, 3, 2],
  ['bellbat', 1, 4, 3, 2, 2],
  ['boneweaver', 1, 6, 3, 3, 2],
  ['moldcap', 1, 7, 2, 3, 3],
  ['lockjaw', 1, 5, 4, 3, 2],
  ['waxghost', 1, 5, 3, 3, 2],
  ['cairn', 1, 8, 2, 4, 3],
  ['chainling', 1, 6, 3, 3, 3],
  ['wisp', 2, 8, 5, 4, 3],
  ['reefcrab', 2, 11, 5, 5, 4],
  ['siltleech', 2, 8, 6, 4, 3],
  ['floodmoth', 2, 8, 5, 4, 3],
  ['urchin', 2, 9, 6, 5, 4],
  ['belljelly', 2, 9, 5, 4, 4],
  ['wreckguard', 2, 11, 5, 5, 4],
  ['siltcolossus', 2, 12, 4, 5, 4],
  ['hollow', 3, 15, 8, 7, 5],
  ['slagbeetle', 3, 15, 6, 7, 5],
  ['fumeviper', 3, 11, 7, 5, 4],
  ['sparkfox', 3, 12, 8, 6, 4],
  ['furnace', 3, 13, 7, 6, 5],
  ['basalt', 3, 15, 7, 7, 5],
  ['cinderleech', 3, 11, 7, 5, 4],
  ['rootblight', 3, 14, 7, 6, 5],
] as const
const monsterRows = [...competitiveMonsterRows, ...soloMonsterRows] as const
export const DELVE_MONSTERS = monsterRows.map(
  ([id, depth, hp, attack, loot, xp], i) => ({
    id,
    name: ENEMIES[id]!.name,
    artKey: 'enemy:' + id,
    depth,
    hp,
    attack,
    loot,
    xp,
    boss: i >= 12 && i < competitiveMonsterRows.length,
  }),
)

export const COMPETITIVE_DELVE_MONSTERS = DELVE_MONSTERS.slice(
  0,
  competitiveMonsterRows.length,
)

export const DELVE_ROOMS = [
  { id: 'camp', name: 'Warm Camp', guard: 0, loot: 0, xp: 1, heal: 2 },
  { id: 'shrine', name: 'Forgotten Shrine', guard: 2, loot: 1, xp: 2, heal: 1 },
  { id: 'chest', name: 'Sealed Chest', guard: 3, loot: 4, xp: 0, heal: 0 },
  { id: 'runes', name: 'Rune Gate', guard: 4, loot: 2, xp: 3, heal: 0 },
  { id: 'spring', name: 'Quiet Spring', guard: 1, loot: 0, xp: 1, heal: 3 },
  { id: 'cache', name: 'Smuggler Cache', guard: 2, loot: 3, xp: 1, heal: 0 },
  { id: 'library', name: 'Buried Library', guard: 3, loot: 0, xp: 4, heal: 0 },
  { id: 'bridge', name: 'Broken Bridge', guard: 5, loot: 5, xp: 1, heal: 0 },
] as const

export const EXPANDED_DELVE_ROOMS = [
  ...DELVE_ROOMS,
  {
    id: 'weeping-door',
    name: 'Weeping Door',
    guard: 2,
    loot: 1,
    xp: 3,
    heal: 0,
    artKey: 'moment:weeping-door',
  },
  {
    id: 'goblin-snare',
    name: 'Goblin Snare',
    guard: 4,
    loot: 4,
    xp: 2,
    heal: 0,
    artKey: 'moment:goblin-snare',
  },
  {
    id: 'lantern-seed',
    name: 'Lantern Seed',
    guard: 1,
    loot: 1,
    xp: 1,
    heal: 2,
    artKey: 'moment:lantern-seed',
  },
  {
    id: 'keystone',
    name: 'Keystone',
    guard: 5,
    loot: 3,
    xp: 4,
    heal: 0,
    artKey: 'moment:keystone',
  },
  {
    id: 'lich-offer',
    name: 'The Lich’s Offer',
    guard: 3,
    loot: 2,
    xp: 3,
    heal: 0,
    artKey: 'moment:lich-offer',
  },
  {
    id: 'drowned-crown',
    name: 'Drowned Crown',
    guard: 6,
    loot: 6,
    xp: 1,
    heal: 0,
    artKey: 'moment:drowned-crown',
  },
] as const

/**
 * Trophy cards (deepheart/t-036, Silas 2026-12-07 PT): "a monster defeated
 * adds a new card to your deck. That card is worth renown, but also has some
 * sort of benefit when played, so they aren't dead in the water." Every
 * monster has one trophy family; renown and effect scale with its layer, and
 * a boss trophy is worth the most. Trophies play free (no action), never
 * upgrade, and are never sold in the market.
 */
const TROPHY_EFFECTS: Readonly<Record<1 | 2 | 3, readonly CardEffect[][]>> = {
  1: [
    [{ resource: 'attack', amount: 2 }],
    [{ resource: 'gold', amount: 1 }],
    [{ resource: 'draw', amount: 1 }],
    [{ resource: 'guard', amount: 2 }],
  ],
  2: [
    [{ resource: 'attack', amount: 3 }],
    [{ resource: 'gold', amount: 2 }],
    [
      { resource: 'draw', amount: 1 },
      { resource: 'attack', amount: 1 },
    ],
    [
      { resource: 'guard', amount: 3 },
      { resource: 'gold', amount: 1 },
    ],
  ],
  3: [
    [{ resource: 'attack', amount: 4 }],
    [{ resource: 'gold', amount: 3 }],
    [{ resource: 'draw', amount: 2 }],
    [
      { resource: 'guard', amount: 4 },
      { resource: 'attack', amount: 2 },
    ],
  ],
}
const BOSS_TROPHIES: Readonly<
  Record<string, { renown: number; strength: number; effects: CardEffect[] }>
> = {
  warden: {
    renown: 3,
    strength: 10,
    effects: [
      { resource: 'attack', amount: 3 },
      { resource: 'gold', amount: 1 },
    ],
  },
  brine: {
    renown: 5,
    strength: 15,
    effects: [
      { resource: 'attack', amount: 4 },
      { resource: 'draw', amount: 1 },
    ],
  },
  king: {
    renown: 7,
    strength: 20,
    effects: [
      { resource: 'attack', amount: 5 },
      { resource: 'gold', amount: 2 },
    ],
  },
}
export const trophyFamilyId = (monsterId: string) => 'trophy-' + monsterId
export const DELVE_TROPHIES = DELVE_MONSTERS.map((monster, index) => {
  const depth = monster.depth as 1 | 2 | 3
  const boss = BOSS_TROPHIES[monster.id]
  return {
    id: trophyFamilyId(monster.id),
    monster: monster.id,
    name: monster.name + ' Trophy',
    artKey: (monster.boss ? 'boss-plate:' : 'enemy:') + monster.id,
    renown: boss?.renown ?? depth,
    /**
     * Attack needed to defeat it. Bosses are within reach of a strong turn at
     * their layer (about the 90th percentile of CPU turns), so the climax is
     * fought, not skipped; other monsters keep their classic strength.
     */
    strength: boss?.strength ?? monster.hp,
    /** Bosses and the toughest monsters also award a free upgrade. */
    prize: monster.boss || monster.xp >= 5,
    effects: boss?.effects ?? TROPHY_EFFECTS[depth][index % 4]!,
  }
})
export const TROPHY_FAMILIES: CardFamily[] = DELVE_TROPHIES.map((trophy) => {
  const face: CardFace = {
    name: trophy.name,
    artKey: trophy.artKey,
    effects: trophy.effects,
  }
  return {
    id: trophy.id,
    kind: 'trophy',
    cost: 0,
    tiers: [face, face, face],
  }
})
/** Every card a competitive deck can hold: market, starters and trophies. */
export const COMPETITIVE_FAMILIES: CardFamily[] = [
  ...DELVE_FAMILIES,
  ...TROPHY_FAMILIES,
]
export const trophyRenown = (familyId: string) =>
  DELVE_TROPHIES.find((trophy) => trophy.id === familyId)?.renown ?? 0

/** The bonus belongs to the acquired copy, not the shared catalog. */
export const trophyCardRenown = (
  card: Pick<CardInstance, 'family' | 'renownBonus'>,
) => trophyRenown(card.family) + (card.renownBonus ?? 0)
