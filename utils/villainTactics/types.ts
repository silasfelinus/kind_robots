import type { SignaturePowerId } from '../cometAcademy/specialPowers'

export type VtSide = 'player' | 'rival'
export type VtAllegiance = 'hero' | 'villain'
export type VtLevel = 1 | 2 | 3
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

/** Silas, 2026-12-02 PT: cards attack the opponent's plans or support
 * something. Raids beat schemes, guards beat raids, schemes beat idle guards;
 * monsters make a quest harder; tricks improve your own deck. */
export type VtRole = 'raid' | 'guard' | 'scheme' | 'monster' | 'trick'

/** A card's bonus fires when its role succeeds: a raid that lands, a guard
 * that blocks, a scheme on a met quest, a monster on a failed quest, and a
 * trick always. */
export type VtBonus =
  | { do: 'draw'; n: number }
  | { do: 'evolve'; n: number }
  | { do: 'trim'; n: number }
  | { do: 'renown'; n: number }
  | { do: 'steal'; n: number }

export interface VtStage {
  power: number
  bonus: VtBonus[]
}

/** Silas, 2026-12-02 PT: "a special team up card, so the romances work
 * better when played together to do something cool". The bond card names the
 * cards it teams up with; played on the same quest as one of them, the pair
 * becomes a duo move. */
export interface VtTeamUp {
  partners: string[]
  move: string
  style: 'romance' | 'friendship'
  bonus: VtBonus[]
  /** Extra duo power for a kindred (shared-affinity) pair. */
  boost?: number
}

export interface VtCard {
  id: string
  name: string
  role: VtRole
  tier: VtCardTier
  family?: VtFamily
  owner?: SignaturePowerId
  art: string | null
  /** Private generated ArtImage, loaded with the viewer's session. */
  artId?: number | null
  flavor: string
  stages: [VtStage, VtStage, VtStage]
  teamUp?: VtTeamUp
}

export interface VtInstance {
  uid: number
  cardId: string
  level: VtLevel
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

export type VtQuestNeed = 'scheme' | 'guard' | 'raid'

export interface VtQuest {
  id: string
  title: string
  text: string
  art: string | null
  need: VtQuestNeed
  requirement: number
  reward: number
  penalty: number
  success: string
  failure: string
}

export interface VtAllocation {
  uid: number
  quest: number
}

export interface VtSideState {
  lead: VtFighter
  partner: VtFighter
  bond: boolean
  renown: number
  handSize: number
  deck: VtInstance[]
  hand: VtInstance[]
  discard: VtInstance[]
  trimmed: VtInstance[]
}

export interface VtQuestResult {
  quest: VtQuest
  played: Record<VtSide, VtInstance[]>
  contribution: Record<VtSide, number>
  monsters: number
  met: boolean
  top: VtSide | 'tie' | null
  renown: Record<VtSide, number>
  notes: string[]
  teamUps: Partial<Record<VtSide, string>>
}

/** Gadget-driven tweaks for one side of a fight. */
export interface VtMods {
  raidPower: number
  guardPower: number
  schemePower: number
  openingActions: number
  handSize: number
}

export interface VtBattle {
  version: 2
  seed: number
  rng: number
  round: number
  maxRounds: number
  target: number
  quests: VtQuest[]
  questDeck: string[]
  sides: Record<VtSide, VtSideState>
  cards: Record<string, VtCard>
  log: string[]
  results: VtQuestResult[]
  winner: VtSide | 'draw' | null
  nextUid: number
  mods: Record<VtSide, VtMods>
}

export interface VtTeam {
  lead: SignaturePowerId
  partner: SignaturePowerId
  allegiance: VtAllegiance
  bond: boolean
  bondPath?: 'romance' | 'friendship'
}

export interface VtBattleOptions {
  startLevels?: Partial<Record<VtSide, Record<string, VtLevel>>>
  startRenown?: Partial<Record<VtSide, number>>
  deckOverride?: Partial<Record<VtSide, string[]>>
  extraCards?: VtCard[]
  mods?: Partial<Record<VtSide, Partial<VtMods>>>
  questPool?: string[]
  maxRounds?: number
  target?: number
}
