import type { SignaturePowerId } from '../cometAcademy/specialPowers'

export type VtSide = 'player' | 'rival'
export type VtAllegiance = 'hero' | 'villain'
export type VtLevel = 1 | 2 | 3
export type VtCardKind = 'fighter' | 'move'
export type VtCardTier = 'basic' | 'lead' | 'partner' | 'crew' | 'bond'
export type VtFamily =
  | 'blaze'
  | 'glide'
  | 'bulwark'
  | 'undertow'
  | 'strike'
  | 'analyze'
  | 'aegis'
  | 'rally'

/** Who an effect touches, relative to the lane the card was played into. */
export type VtScope =
  | 'target'
  | 'lane'
  | 'adjacentFoes'
  | 'allFoes'
  | 'allies'
  | 'adjacentAllies'
  | 'weakestFoe'
  | 'strongestFoe'
  | 'randomFoe'
  | 'woundedAlly'

export type VtEffect =
  | { do: 'damage'; n: number; to: VtScope }
  | { do: 'heal'; n: number; to: VtScope }
  | { do: 'guard'; n: number; to: VtScope }
  | { do: 'power'; n: number; to: VtScope }
  | { do: 'stun'; to: VtScope }
  | { do: 'leader'; n: number }
  | { do: 'mend'; n: number }
  | { do: 'draw'; n: number }
  | { do: 'promote'; n: number }
  | { do: 'summon'; name: string; attack: number; hp: number }

export interface VtStage {
  attack?: number
  hp?: number
  effects: VtEffect[]
}

export interface VtCard {
  id: string
  name: string
  kind: VtCardKind
  tier: VtCardTier
  family?: VtFamily
  owner?: SignaturePowerId
  art: string | null
  flavor: string
  stages: [VtStage, VtStage, VtStage]
}

export interface VtFighter {
  signature: SignaturePowerId
  alias: string
  realName: string
  pronouns: string
  allegiance: VtAllegiance
  focus: string
  family: VtFamily
  power: string
  art: string | null
}

export interface VtUnit {
  uid: number
  cardId: string
  name: string
  level: VtLevel
  attack: number
  hp: number
  maxHp: number
  guard: number
  stunned: boolean
  art: string | null
  token: boolean
}

export interface VtSideState {
  lead: VtFighter
  partner: VtFighter
  bond: boolean
  life: number
  maxLife: number
  deck: string[]
  hand: string[]
  discard: string[]
  lanes: (VtUnit | null)[]
  levels: Record<string, VtLevel>
}

export interface VtStrike {
  side: VtSide
  lane: number
  attacker: string
  target: string
  damage: number
  defeated: boolean
}

export interface VtBattle {
  version: 1
  seed: number
  rng: number
  round: number
  turn: VtSide
  first: VtSide
  playsLeft: number
  sides: Record<VtSide, VtSideState>
  cards: Record<string, VtCard>
  log: string[]
  strikes: VtStrike[]
  winner: VtSide | 'draw' | null
  nextUid: number
}

export interface VtTeam {
  lead: SignaturePowerId
  partner: SignaturePowerId
  allegiance: VtAllegiance
  bond: boolean
}

export interface VtBattleOptions {
  startLevels?: Partial<Record<VtSide, Record<string, VtLevel>>>
  lifeBonus?: Partial<Record<VtSide, number>>
  deckOverride?: Partial<Record<VtSide, string[]>>
  extraCards?: VtCard[]
  first?: VtSide
}
