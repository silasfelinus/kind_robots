export const BASIC_INGREDIENTS = [
  'mushroom',
  'toad',
  'bogweed',
  'bone',
] as const
export const INGREDIENTS = [...BASIC_INGREDIENTS, 'wisp'] as const

export type BasicIngredient = (typeof BASIC_INGREDIENTS)[number]
export type Ingredient = (typeof INGREDIENTS)[number]
export type BogCard = Ingredient | 'curse'
export type Pouch = Record<Ingredient, number>
export type BogCount = Record<BogCard, number>

export type Category = 'familiar' | 'potion' | 'hex'

export interface Cost {
  needs?: Partial<Pouch>
  different?: number
  same?: number
  any?: number
}

export type FamiliarEffect =
  | { kind: 'firstCountsTwice'; ingredient: BasicIngredient }
  | { kind: 'nineLives'; renown: number }
  | { kind: 'peek' }
  | { kind: 'toadsAreWild' }
  | { kind: 'toadChoir'; each: number; most: number }
  | { kind: 'gloat'; renown: number }
  | { kind: 'hexProof'; renown: number }
  | { kind: 'startWith'; ingredient: BasicIngredient; count: number }
  | { kind: 'richStew'; renown: number }
  | { kind: 'daring'; renown: number }
  | { kind: 'cheapPotions'; less: number }
  | { kind: 'petAndPetty'; renown: number }

export type PotionEffect =
  | { kind: 'plain'; renown: number }
  | { kind: 'withTwoCurses'; renown: number; bonus: number }
  | { kind: 'ifTrailing'; renown: number; bonus: number }
  | { kind: 'perNight'; renown: number }
  | { kind: 'perFamiliar'; renown: number; each: number }
  | { kind: 'ifStoppedFirst'; renown: number; bonus: number }
  | { kind: 'perBanked'; renown: number; most: number }
  | { kind: 'fromEachRival'; renown: number; each: number }

export type HexEffect =
  | { kind: 'loseFirst' }
  | { kind: 'steal'; renown: number }
  | { kind: 'startCursed' }
  | { kind: 'draftLast' }
  | { kind: 'weakPotion'; less: number }
  | { kind: 'spill'; count: number }
  | { kind: 'familiarsRest' }
  | { kind: 'handOverCurse' }
  | { kind: 'oneMore' }
  | { kind: 'humble'; renown: number }

export type CardEffect = FamiliarEffect | PotionEffect | HexEffect

interface CardBase {
  id: string
  name: string
  cost: Cost
  text: string
  flavor: string
  picture: string
  theme?: 'toad'
}

export type DraftCard =
  | (CardBase & { category: 'familiar'; effect: FamiliarEffect })
  | (CardBase & { category: 'potion'; effect: PotionEffect })
  | (CardBase & { category: 'hex'; effect: HexEffect })

export interface Rules {
  nights: number
  marketExtra: number
  curseLimit: number
  stewSize: number
  hexRenown: number
  familiarLimit: number
  lantern: 'rotate' | 'trailing'
  pityWisps: number
  sabbathTimes: number
  familiarRenown: number
}

export type Mark =
  | 'loseFirst'
  | 'startCursed'
  | 'draftLast'
  | 'weakPotion'
  | 'spill'
  | 'familiarsRest'
  | 'oneMore'

export type ForageStatus = 'out' | 'foraging' | 'kept' | 'burst'

export interface WitchRecord {
  bursts: number
  hexesPlayed: number
  hexNights: number
  twoCurseStreak: number
  bestTwoCurseStreak: number
  bestHarvest: number
  lastBeforeFinalNight: boolean
}

export interface Witch {
  seat: number
  name: string
  renown: number
  familiars: string[]
  hexes: string[]
  potions: string[]
  brewed: string[]
  spentFamiliars: string[]
  pouch: Pouch
  drawn: BogCard[]
  curses: number
  status: ForageStatus
  banked: number
  keptAt: number
  peeked: boolean
  hasDrawnIngredient: boolean
  doubled: BasicIngredient[]
  marks: Mark[]
  nextMarks: Mark[]
  curseGoesTo: number | null
  nextCurseGoesTo: number | null
  hexedTonight: boolean
  record: WitchRecord
}

export type Phase = 'forage' | 'draft' | 'bewitch' | 'over'

export interface MatchState {
  version: 1
  seed: number
  random: number
  rules: Rules
  night: number
  phase: Phase
  turn: number
  lantern: number
  witches: Witch[]
  bog: BogCard[]
  discard: BogCard[]
  market: string[]
  grimoire: string[]
  sunk: string[]
  keptOrder: number[]
  draftOrder: number[]
  passed: number[]
  bewitchOrder: number[]
  peek: { seat: number; card: BogCard } | null
  winners: number[]
  moves: number
}

export type Move =
  | { type: 'draw' }
  | { type: 'keep' }
  | { type: 'peek' }
  | { type: 'claim'; card: string; release?: string }
  | { type: 'pass' }
  | { type: 'hex'; card: string; target: number }
  | { type: 'rest' }

export type RenownReason =
  'potion' | 'stew' | 'hex' | 'familiar' | 'company' | 'stolen' | 'argument'

export type BogEvent =
  | { type: 'night'; night: number; market: string[]; lantern: number }
  | { type: 'pity'; seat: number; count: number }
  | { type: 'reshuffle' }
  | { type: 'draw'; seat: number; card: BogCard; count: number }
  | { type: 'extra'; seat: number; card: BogCard; familiar: string }
  | { type: 'lost'; seat: number; cards: BogCard[]; hex: string }
  | { type: 'cursePassed'; seat: number; target: number; landed: boolean }
  | { type: 'curse'; seat: number; curses: number }
  | { type: 'peek'; seat: number }
  | { type: 'insist'; seat: number }
  | { type: 'keep'; seat: number; harvest: number; curses: number }
  | { type: 'burst'; seat: number; lost: number; saved: number }
  | { type: 'phase'; phase: Phase }
  | {
      type: 'claim'
      seat: number
      card: string
      paid: Pouch
      release?: string
    }
  | { type: 'pass'; seat: number }
  | {
      type: 'renown'
      seat: number
      amount: number
      total: number
      reason: RenownReason
      card?: string
    }
  | {
      type: 'hex'
      seat: number
      card: string
      target: number
      blocked: boolean
    }
  | { type: 'over'; winners: number[] }
