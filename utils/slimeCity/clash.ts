// CLASH is Slime City's canonical match rules. Older arena formats live in Legacy.
// Seeded, pure commands: client, CPU and replay all use the same transition rules.
// Silas, 2026-11-06 PT: "Attacks should have animation and happen lane to lane
// automatically after the second play." Once a side's card plays are spent, its
// fighters strike straight across their own alley, left to right, one strike
// command per alley so the board can animate each blow.
import { FUSION_RECIPES, fusionRecipeOf } from './fusionCards'
import { alleyDeck } from './alleys'
import { clashTwistText } from './clashTwists'
import {
  clashNoteBonus,
  clashNoteFighter,
  clashNotePower,
  FEEDBACK_SPLASH,
  KABOOM_FEED,
  LASER_DAMAGE,
  POUNCE_SPLASH,
  SLAP_SPLASH,
  BLACKOUT_DAMAGE,
  BLACKOUT_SPLASH,
  CANNONBALL_SELF,
  CONFETTI_SPLASH,
  CORSET_BURST,
  FIRESTORM_SPLASH,
  HIDE_HEAL,
  CONGA_SPLASH,
  REPRIEVE_SPLASH,
  clashNoteTrap,
  clashNoteBossRestore,
  clashNoteVolatile,
  clashNoteVolatileShared,
  clashNoteSwarm,
  clashNoteRegen,
} from './clashCardNotes'
import {
  clashEvolutionStage,
  clashEvolutionStats,
  clashEvolutionText,
  clashEvolutionChoice,
  clashEvolutionCpuPick,
  type EvoPick,
} from './clashEvolutions'
import {
  evoStageText,
  type EvoAction,
  type EvoCondition,
  type EvoScope,
  type EvoStage,
  type EvoStatic,
  type EvoTrigger,
} from './evolutions/dsl'
import type { AllianceDeck } from './alliance'
import { AUTO_POWER_TEAMS, factionPower } from './factionPowers'
import {
  clashGearRule,
  clashGearRuleText,
  clashGearStage,
  clashRigBody,
  clashTrapEffects,
  clashTrapRule,
  clashTrapRuleText,
} from './clashGear'
import {
  cardById,
  type Card,
  type Keyword,
  type Side,
  type TeamId,
} from './prototypes'

export const CLASH_LANES = 5
export const CLASH_BOSS_HP = 40
/**
 * The crew that moves second starts its boss with extra life (Hearthstone's
 * coin). CPU sweeps, 2026-11-07: at boss 20, +0 let the first seat win
 * ~63% and +5 ~51.5%. Boss 40 (Silas: "Hit points should be higher I'm
 * thinking 40") with card leveling and +8 held it near 53.5%. Once the first
 * player opens with a single card play (Silas, 2026-11-07 PT), that handicap
 * alone evens the seats (first seat ~48%), so both bosses start equal.
 */
export const CLASH_SECOND_SEAT_BONUS = 0
/** A side's boss life cap this match (bout terms can move it). */
export function clashBossCap(s: ClashState, side: Side): number {
  return s.bossMax?.[side] ?? clashBossMax(side)
}
export function clashBossMax(side: Side): number {
  return CLASH_BOSS_HP + (side === 'enemy' ? CLASH_SECOND_SEAT_BONUS : 0)
}
/** Bout terms may move a boss's life only within this band. */
export const CLASH_BOSS_RANGE: [number, number] = [20, 60]
export const CLASH_PLAYS = 2
/**
 * Silas, 2026-11-07 PT: "first player should only get one card play, not two."
 * The crew that opens the match (always 'player') gets one play on round 1.
 */
export function clashPlayLimit(s: ClashState, side: Side): number {
  if (s.round !== 1 || side !== 'player') return CLASH_PLAYS
  // Opening-hand guarantee (slime-city/t-028): still ONE card, but when the
  // opener holds no legal one-slot play its one card may be a power card, so
  // an all-heavy opening hand is never a forced pass. Only widens legality,
  // so every saved transcript replays unchanged.
  if (s.plays.player >= CLASH_PLAYS) return CLASH_PLAYS
  return s.plays.player === 0 && !openerHasOneSlotPlay(s) ? CLASH_PLAYS : 1
}
function openerHasOneSlotPlay(s: ClashState): boolean {
  return s.hands.player.some((id) => {
    const card = cardById(id)
    return (
      clashEffectivePlayCost(s, 'player', card) <= 1 &&
      Array.from({ length: CLASH_LANES }, (_, lane) => lane).some((lane) =>
        placementLegal(s, 'player', card, lane),
      )
    )
  })
}
export const CLASH_DECK_SIZE = 20
export const CLASH_HAND_SIZE = 5
export const CLASH_ROUND_LIMIT = 24
/**
 * Solforge-style leveling (Silas, 2026-11-07 PT): "cards that evolve as you
 * play them. So something might be weak first round, but have a great round
 * three." Every card starts a match at level 1; each time a crew plays it,
 * that crew's copy comes back one level stronger, up to level 3.
 */
export const CLASH_MAX_LEVEL = 3

export type ClashPhase = 'play' | 'attack'
export interface ClashUnit {
  uid: number
  cardId: string
  side: Side
  lane: number
  hp: number
  maxHp: number
  attack: number
  armor: number
  keywords: Keyword[]
  surge: number
  rooted: boolean
  ambushUsed: boolean
  attacked: boolean
  /** Landed this turn. */
  fresh: boolean
  /** Last round this fighter activated its own tap ability. */
  activatedRound?: number
  gear: string[]
  /** Authored equipment levels are recorded on the wearer, not the catalog. */
  gearLevels?: Record<string, number>
  /** One triggered near-death reversal from Ninth Life Collar. */
  ninthLife?: 2 | 3
  /** Extra REGEN healing each round (Ninth Life Collar Rep: regen 2 or 3). */
  regenBonus?: number
  /** The next stun/root is ignored, then this ward is consumed. */
  snareWard?: boolean
  /** Vow of Silence: a stun that never wears off at turn end; a cleanse
   * still lifts it (Silas, card review #1415). */
  silenced?: boolean
  /** Extra end-of-turn stuns still owed (Blue-Ink Deadfall level three's
   * two-strike snare; Silas, card review #1411). A cleanse clears it. */
  stunHold?: number
  /** Clockwork Grandmother saves one adjacent fighter per copy, per match. */
  grandmaSaveUsed?: boolean
  level: number
  /** A battlefield-only summon, not another card in the deck. */
  token?: boolean
  /** ALLIANCE Union Wall: extra armor until this side's next turn. */
  guard?: number
  /** Data evolutions: once-per-fighter abilities already spent. */
  evoUsed?: string[]
  /** Survives the next lethal hit at 1 life (Nine Lives, No Refunds). */
  /** Survives the next lethal hit at 1 life; the card that granted it. */
  lastChance?: string
  /** A choose-one level three played as its alternative stage. */
  evoChoice?: 1
  /** Charmed away from this side: its card returns here when it leaves. */
  owner?: Side
  /** Charmed this turn: 0 power until its new side's next turn. */
  enamored?: boolean
  /** Last round this PROWL fighter stepped to another alley. */
  prowledRound?: number
  /** A piece of gear standing in its own alley, wearing itself (t-079). */
  rig?: boolean
  /** Countdown counters, by the card that carries the countdown. */
  counters?: Record<string, number>
  /** A fused form's segment: the uid of the form's anchor segment. */
  fusion?: number
  /** The fused form's shared life pool as of the last sync. */
  fusionPool?: number
  /** On the anchor: the part cards that fused, for the discard. */
  fusedFrom?: string[]
}
export interface ClashTrap {
  side: Side
  lane: number
  cardId: string
  level: number
  /** Extra network segment, not a second collectible card. */
  token?: boolean
  /** A fighter's laid tripwire (the 'lay' action): its own damage. */
  damage?: number
}
export interface ClashStrike {
  side: Side
  lane: number
  attacker: string
  target: 'unit' | 'boss'
  defender?: string
  dealt: number
  returned: number
  attackerFell: boolean
  defenderFell: boolean
  /** Trap card that sprang on an unblocked strike. */
  trap?: string
}
export interface ClashLog {
  round: number
  text: string
  lane?: number
  kind: 'play' | 'clash' | 'death' | 'boss' | 'turn' | 'trap'
}
/** One replayable signature moment from a card, anchored to its command. */
export interface ClashEvolutionMoment {
  cardId: string
  side: Side
  lane: number
  detail: string
  effect: 'summon' | 'heal' | 'blast' | 'control' | 'strike'
  commandIndex: number
}
export type ClashCommand =
  /** `choice: 1` picks a choose-one level three's alternative stage. */
  | { t: 'play'; side: Side; card: string; lane: number; choice?: 1 }
  | { t: 'pass'; side: Side }
  | { t: 'strike'; side: Side }
  | { t: 'end'; side: Side }
  /**
   * A one-time faction power (lane ignored if untargeted). `team` names an
   * legacy ALLIANCE ally's power; omitted, it is the side's general.
   */
  | { t: 'power'; side: Side; lane: number; team?: TeamId }
  /** Exhaust a ready fighter to activate its authored ability instead of
   * striking. `lane` aims a tap that sets a tripwire (clashTapLanes). */
  | { t: 'activate'; side: Side; uid: number; lane?: number }
  /** A PROWL fighter steps to an adjacent empty alley (once a turn). */
  | { t: 'move'; side: Side; uid: number; lane: number }

export type ClashFormat = 'standard' | 'alliance'
export type ClashBalanceVersion = 1 | 2
export const CLASH_BALANCE_VERSION: ClashBalanceVersion = 2

export interface ClashOptions {
  /** Version 1 retains the issued dual-power Alliance rule. */
  powerVersion?: 1 | 2
  /** Freeze card tuning when a match is issued. */
  balanceVersion?: ClashBalanceVersion
  /** ALLIANCE: each side's 20-card two-crew deck; `teams` become the generals. */
  alliance?: Record<Side, AllianceDeck>
  seatAllies?: Record<Side, TeamId | null>
  /** SOLO CLASH: a side's own 20-card deck instead of its canonical deck. */
  decks?: Partial<Record<Side, string[]>>
  /** City and Story terms: each side's starting (and maximum) boss life. */
  bosses?: Partial<Record<Side, number>>
  /**
   * Silas, 2026-11-22 PT, on two-player VS: "you should see your new hand at
   * the end of a round." A crew draws its next hand the moment its turn ends
   * (and the second crew holds its opening hand from the start), so each
   * player can plan while the rival moves. Off by default so every older
   * transcript replays unchanged.
   */
  dealEarly?: boolean
  /**
   * Silas, 2026-12-01 PT: "There should be ways to change number of
   * starting cards." Extra (or fewer) cards in a side's opening hand,
   * -2 to +3. Omitted for every older match.
   */
  openingHand?: Partial<Record<Side, number>>
  towerLevelTwo?: readonly string[]
  /**
   * Silas, 2026-12-02 PT, Tower slot reels: "Start with 1/1 creature in each
   * lane." An N/N Rat echo (1 to 3) stands in every alley on that side before
   * the first turn. Echoes are battlefield-only, never deck cards.
   */
  openingEchoes?: Partial<Record<Side, number>>
  /** Tower curse: the rival's first N draws (top of the deck) are level 2. */
  enemyLevelTwo?: number
}

export interface ClashState {
  powerVersion?: 1 | 2
  balanceVersion?: ClashBalanceVersion
  seed: number
  rng: number
  teams: Record<Side, TeamId>
  round: number
  active: Side
  phase: ClashPhase
  /** Number of card-play slots used during this side's current turn. */
  plays: Record<Side, number>
  /** Optional for replay compatibility; at most one conditional free play per turn. */
  freePlays?: Record<Side, number>
  boss: Record<Side, number>
  decks: Record<Side, string[]>
  hands: Record<Side, string[]>
  discards: Record<Side, string[]>
  units: ClashUnit[]
  traps: ClashTrap[]
  log: ClashLog[]
  /** Next alley the active crew's automatic attack sweep resolves. */
  cursor: number
  /** Most recent resolved alley strike, for the board's hit animation. */
  strike: ClashStrike | null
  victor: Side | 'draw' | null
  nextUid: number
  commands: ClashCommand[]
  /** Each crew's card levels this match; a missing id is level 1. */
  levels: Record<Side, Record<string, number>>
  levelThreePlays?: Record<Side, number>
  /** Knockout bonuses persist independently of the three play levels. */
  deathMarks: Record<Side, Record<string, number>>
  /** A real knockout ledger: unplayed discarded cards do not count as dead. */
  fallen?: Record<Side, string[]>
  /** Evolution draws earned off-turn (a trap, a strike, a last breath),
   * added to that side's next turn draw so the hand discard never eats them. */
  pendingDraw?: Record<Side, number>
  /** Last named ability activation, not a second random effects engine. */
  lastEvolution?: ClashEvolutionMoment
  /** Omitted on older saves and replays: standard Clash. */
  format?: ClashFormat
  /** ALLIANCE: each side's second crew, or null. */
  allies?: Record<Side, TeamId | null>
  /** The faction powers each side has fired (each once per match). */
  powersUsed?: Record<Side, TeamId[]>
  /** Bout terms: boss life caps; omitted means clashBossMax. */
  bossMax?: Record<Side, number>
  /** See ClashOptions.dealEarly; omitted on older saves and replays. */
  dealEarly?: boolean
  /** Lasting change to each side's hand size (handSize actions). */
  handBonus?: Record<Side, number>
  /** Cards trashed from a deck or banished: out of the match for good. */
  trashed?: Record<Side, string[]>
}
export interface ClashCardBalance {
  /** All 300 catalog cards get a separate, Clash-only balance profile. */
  plays: 1 | 2
  level: number
  attack: number
  hp: number
  armor: number
  power: number
  /** Permanent power from sharpen and power gear. */
  bonus: number
}

const opponent = (s: Side): Side => (s === 'player' ? 'enemy' : 'player')
const inside = (lane: number): boolean =>
  Number.isInteger(lane) && lane >= 0 && lane < CLASH_LANES
const clamp = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, n))
const unitAt = (
  state: ClashState,
  side: Side,
  lane: number,
): ClashUnit | undefined =>
  state.units.find((u) => u.side === side && u.lane === lane)
export const clashUnitAt = unitAt
const has = (u: ClashUnit, k: Keyword): boolean => u.keywords.includes(k)
const nameOf = (u: ClashUnit): string => cardById(u.cardId).name
const note = (
  s: ClashState,
  text: string,
  kind: ClashLog['kind'],
  lane?: number,
): void => {
  s.log.push({ round: s.round, text, kind, lane })
  if (s.log.length > 75) s.log.shift()
}
const evolutionMoment = (
  s: ClashState,
  cardId: string,
  side: Side,
  lane: number,
  detail: string,
  effect: ClashEvolutionMoment['effect'],
): void => {
  s.lastEvolution = {
    cardId,
    side,
    lane,
    detail,
    effect,
    commandIndex: s.commands.length + 1,
  }
  note(s, detail, 'clash', lane)
}

/**
 * A card's old mana cost becomes a balance tier, NOT a second resource.
 * Signature cards and 4+-tier cards are power plays, consuming both slots.
 */
/**
 * One play versus two (Silas, 2026-12-01 PT: "I did not do a great job of
 * considering 1 versus 2 card plays. Please feel free to adjust anything for
 * balance"). A seeded audit over all 300 core cards (the matchup suite's deck
 * plans, 6,480 CPU games) found two-play spells, traps and gear chosen in a
 * median 3% of the games they sat in, and their side won 39% of the games
 * they were cast; hitting 1.5x harder only moved them to 2%. So a special
 * always costs one play, as Encore or Die already did; only fighters that
 * cost 4+ and crew signatures take both. CLASH-only: legacy mana costs stay.
 */
/** A trap sweep that finds nothing still draws (one-vs-two-play pass: once
 * every special cost one play, the sweeps sat dead in hand, chosen in about
 * 2% of the bouts they were dealt). */
export const CLASH_SCAN_CONSOLATION = ' No trap: draw 1.'
export function clashPlayCost(card: Card): 1 | 2 {
  if (card.kind !== 'creature') return 1
  return card.signature || card.cost >= 4 ? 2 : 1
}
/**
 * Clash budgets (2026-11-07 rebalance). The grid-era stats were tuned around
 * movement, range and action points; in five fixed alleys a fighter is only
 * its strike, its toughness and its traits. Every fighter spends one stat
 * budget per play tier and level: power costs 2, armor CLASH_ARMOR_COST, each trait its listed price,
 * and the remainder becomes life. The grid card's attack still sets the
 * character's shape, so bruisers, glass cannons and walls stay distinct.
 * Tuned with `npm run balance:slime-city-clash` CPU sweeps.
 */
/**
 * Stat budget by play tier, then by level 1-3. Silas, 2026-11-07 PT: "there
 * needs to be real ramping of power between levels 1-3. we want it to be
 * appealing to upgrade in most cases." Level 3 is roughly double level 1.
 * slime-city/t-081 (Silas, 2026-12-01 PT): "we want to see a bit more
 * widening between evolves, so threes are more impressive statwise." Level
 * three's budget rose 22 -> 26 and 38 -> 44, with two more points of power
 * and life caps 18/25: the median fighter's L3 is now ~2.5x its L1 (~2.1x).
 */
export const CLASH_FOLLOWER_BUDGET: Record<1 | 2, [number, number, number]> = {
  1: [11, 16, 26],
  2: [21, 29, 44],
}
const LIFE_CAP: Record<1 | 2, [number, number, number]> = {
  1: [8, 12, 18],
  2: [12, 17, 25],
}
/** Attack each level adds over level 1, and its cap lift. */
const ATTACK_RAMP: [number, number, number] = [0, 1, 3]
/** Spell, trap and heal power added at each level over level 1. */
const POWER_RAMP: [number, number, number] = [0, 1, 3]
export const CLASH_TRAIT_COST: Record<Keyword, number> = {
  ambush: 1,
  regen: 1,
  swarm: 2,
  leech: 1.5,
  // Bulldoze only matters on overkill, and its slow walls wait out summoning
  // sickness, so it pays back a point of budget.
  bulldoze: -1,
  volatile: 0,
  pierce: 1.5,
  snare: 2,
  collect: 0.5,
  // Mobility is a decision, not raw damage: priced like regen.
  prowl: 1,
}
/**
 * Crew calibration (2026-11-07 CPU sweeps): Undertow's snare-and-wait crew sat
 * ~5 points under even once fighters lost round-end healing and gained
 * summoning sickness; half a point of fighter budget closes it.
 */
/**
 * Armor price per point (slime-city/t-047, 2026-11-09 PT). It was 2.5, which
 * the life rounding turned into 2 life per point, yet one point of block is
 * worth about one life in five fixed alleys: most followers take one or two
 * hits before they fall, and pierce, zaps through gaps and volatile bursts
 * already bite through it. The overprice is why the plated Ironjaw lizards sat
 * at 35% in CLASH while Riot (64%) and the Bloodfairies (60%) fed on them.
 * 1.5 rounds to one life per point. Held-out 3,000-game CPU sweeps: crew
 * spread 30 points -> 6-7, every crew 45-54%.
 */
export const CLASH_ARMOR_COST = 1.5
/**
 * Volatile's base 1-damage death burst is free (it trades into armor and
 * empty-lane boss chip, and Riot's crew identity rests on it). A bigger
 * printed burst is not: each point of burst above 1 costs this much budget.
 * Big Top Detonator (80% when played) and Flaming High Diver pay one life for their
 * 2-damage blasts (slime-city/t-047).
 */
export const CLASH_BURST_COST = 1
export const CLASH_CREW_BUDGET: Partial<Record<TeamId, number>> = {
  undertow: 0.5,
}
// V2 tempo shifts the starter matchups. Separate one-play and two-play
// opening durability instead of repricing an entire faction at once.
type CrewLifeTuning = {
  base: Partial<Record<TeamId, [number, number, number]>>
  opening: Partial<Record<TeamId, [number, number]>>
  cardLife?: Partial<Record<string, [number, number, number]>>
}
export const CLASH_V2_CREW_ADJUSTMENT: CrewLifeTuning = {
  base: {
    // Silas's card review (2026-12-01 PT) raised 21 cards' numbers; these
    // offsets on the crews' other fighters hold every crew at 48.5-52.5%
    // on the acceptance seeds (from Bloodfairies 59.8%, Undertow 43.0%).
    // One play versus two (2026-12-01 PT): specials always cost one play
    // and the CPU weighs two-play fighters more fairly, which lifted
    // Undertow's big fighters (60.9%) and sank the Catgirls (39.2%). These
    // offsets (with the opening and cardLife entries below) hold every crew
    // at 45.7-54.1% over four base and two mythic seed sets (27,000 games),
    // worst pairing 32.0%; the 40 acceptance seeds read 47.0-55.3%.
    catgirls: [0, 0.5, 0],
    ironjaw: [-1, -1, -0.5],
    // Notes #1358-#1387 (slime-city/t-087) raised Anarkiss spells, gear and
    // bursts and the Exchange's boss healing; re-tuned by CPU sweep over
    // three 40-seed sets (3,600 games): every crew 45.3-55.3% (acceptance
    // 46.5-52.3%, worst head-to-head 31.3%) and 46.3-51.9% with mythic decks.
    // Design pass (2026-12-02 PT): the fighters rewritten from gear, plus
    // the merge from main, moved Bloodfairies to 63% and Undertow to 44%.
    // Re-tuned with the cardLife entries below: every crew 47.0-54.0% and
    // worst head-to-head 31.3% on the acceptance seeds; 45.4-56.0% on two
    // 150-seed sets (worst 28.0%) and 40.6-53.8% with mythic decks.
    // (A half point came off stage two while Smog Moth was the Bloodfairies
    // guest; the moth left the starter for packs, so it is restored.)
    bloodfairies: [-1.5, -0.5, -0.5],
    undertow: [-0.5, -1, -0.5],
    riot: [-0.5, 0, 0],
    exchange: [0, 0, -0.5],
  },
  opening: {
    ironjaw: [0, 1],
    riot: [0, 0.5],
  },
  // Two supporting fighters get an extra point of opening durability so
  // they can establish a plated line before the ambush-heavy crews strike.
  // Calico's point: the one-vs-two-play retune (Catgirls 44.3% on one seed
  // set without it).
  cardLife: {
    welder: [1, 0, 0],
    's1-scrap-welder': [1, 0, 0],
    calico: [1, 0, 0],
    // Design pass: Ironjaw's racer holds against Undertow's stuns, and the
    // Leviathan stops sweeping the Exchange.
    's3-ironjaw-coal-racer': [1, 1, 0],
    's3-undertow-sewer-leviathan': [-1, -1, 0],
    // Constructed field (design pass): the gear Ironjaw turned into plated
    // fighters made its all-fighter decks win 91%. Its non-starter fighters
    // give up 3.5 life and the Bloodfairies' and Undertow's non-starter
    // fighters gain 0.5, which holds constructed crews at 43.1-56.4% with
    // the starter archetype at 51.2%. Starter decks never field these
    // cards, so the starter tuning above holds.
    'union-millwright': [-3.5, -3.5, -3.5],
    's1-bolt-clamp': [-3.5, -3.5, -3.5],
    's1-union-plate': [-3.5, -3.5, -3.5],
    's2-ironjaw-union-bridgebearer': [-3.5, -3.5, -3.5],
    's2-ironjaw-hydraulic-lockjaw': [-3.5, -3.5, -3.5],
    's2-ironjaw-overtime-pistons': [-3.5, -3.5, -3.5],
    's3-ironjaw-bridgebreaker': [-3.5, -3.5, -3.5],
    's3-ironjaw-forklift-chock': [-3.5, -3.5, -3.5],
    's3-ironjaw-slag-spill': [-3.5, -3.5, -3.5],
    's3-ironjaw-overtime-toll': [-3.5, -3.5, -3.5],
    's3-ironjaw-toe-pistons': [-3.5, -3.5, -3.5],
    's3-ironjaw-foreman-crowbar': [-3.5, -3.5, -3.5],
    'amp-tripwire': [0.5, 0.5, 0.5],
    's1-riot-choir': [0.5, 0.5, 0.5],
    's1-feedback-wire': [0.5, 0.5, 0.5],
    's2-bloodfairies-mosquito-disc-jockey': [0.5, 0.5, 0.5],
    's3-bloodfairies-pollen-queen': [0.5, 0.5, 0.5],
    's3-bloodfairies-karaoke-oracle': [0.5, 0.5, 0.5],
    's3-bloodfairies-tripcord': [0.5, 0.5, 0.5],
    's3-bloodfairies-amp-socket': [0.5, 0.5, 0.5],
    's3-bloodfairies-banana-bouncer': [0.5, 0.5, 0.5],
    's3-bloodfairies-encore-boots': [0.5, 0.5, 0.5],
    'snitch-grate': [0.5, 0.5, 0.5],
    's1-basement-ghost': [0.5, 0.5, 0.5],
    's1-blue-ink-deadfall': [0.5, 0.5, 0.5],
    's1-needle-wire': [0.5, 0.5, 0.5],
    's2-undertow-culvert-tollwire': [0.5, 0.5, 0.5],
    's2-undertow-wiretap-spikes': [0.5, 0.5, 0.5],
    's3-undertow-interrogation-eel': [0.5, 0.5, 0.5],
    's3-undertow-floodgate-clamp': [0.5, 0.5, 0.5],
    's3-undertow-anonymous-invoice': [0.5, 0.5, 0.5],
    's3-undertow-periscope-lens': [0.5, 0.5, 0.5],
    's3-undertow-tunnel-harpoon': [0.5, 0.5, 0.5],
  },
}
// Damage specials that once cost two plays keep their extra punch now that
// every special costs one (see clashPlayCost).
const CLASH_V2_HEAVY_DAMAGE: Partial<Record<string, number>> = {
  's2-exchange-compound-interest-notice': 3,
  's3-exchange-compound-notice': 3,
  // Glitterglass Flood: "Damage should be higher." (Silas, #1422; was 3)
  's2-bloodfairies-glitterglass-flood': 4,
  's3-bloodfairies-cathedral-noise': 2,
  's2-riot-friendly-fire-rehearsal': 2,
  // The Chapel's Tithe hit for 1 and sat near-dead (2.7% of its bouts)
  // once every special cost one play.
  foreclosure: 1,
}
export const CLASH_TRAIT_TEXT: Record<Keyword, string> = {
  ambush: 'Ambush: attacks immediately; +1 first strike.',
  regen: 'Regen: heals 1 after each round.',
  swarm: 'Swarm: +1 beside an ally.',
  leech: 'Leech: heals 1 when it hits.',
  bulldoze: 'Bulldoze: extra damage hits boss.',
  volatile: 'Volatile 1: deals 1 when it dies.',
  pierce: 'Pierce: ignores 1 armor.',
  snare: 'Snare: stuns the rival it hits.',
  collect: 'Collect: gains +1 power on a kill.',
  prowl: 'Prowl: may sidestep.',
}
/**
 * Volatile burst at a level (slime-city/t-081). Silas, 2026-12-01 PT: Anarkiss
 * "still needs some more wow cards. Their volatility effect is not clearly
 * spelled out ... Are cards affecting the power of those effects?" An
 * Anarkiss fighter's burst grows by 1 at each level (max 3), paid for out of
 * its stat budget; every other crew's burst stays the printed 1 or 2.
 * Decided by 6,000-game CPU sweep: scaled and paid, Riot 50.5% (fixed burst
 * 50.4%); scaled for free, Riot 53.4% and the Catgirls slid to 44.3%.
 */
export function clashVolatileBurst(card: Card, level = 1): number {
  const authored = clashNoteVolatile(card.id, level)
  if (authored !== undefined) return authored
  const printed = clamp(card.burst ?? 1, 1, 2)
  if (card.team !== 'riot') return printed
  return Math.min(3, printed + clamp(Math.round(level), 1, 3) - 1)
}
/**
 * A fighter's own trait line. Volatile names the card's burst at its level
 * (Silas, 2026-12-01 PT: "Their volatility effect is not clearly spelled out
 * currently"). Power boosts never change it.
 */
export function clashTraitText(
  card: Card,
  keyword: Keyword,
  level = 1,
): string {
  if (keyword === 'swarm' && clashGearRule(card.id)?.swarmEach)
    return 'Swarm: +1 per ally.'
  const swarm = keyword === 'swarm' ? clashNoteSwarm(card.id, level) : undefined
  if (swarm !== undefined) {
    const n = swarm
    return 'Swarm ' + n + ': +' + n + ' beside an ally.'
  }
  const regen = keyword === 'regen' ? clashNoteRegen(card.id, level) : undefined
  if (regen !== undefined)
    return 'Regen ' + regen + ': heals ' + regen + ' after each round.'
  if (keyword !== 'volatile') return CLASH_TRAIT_TEXT[keyword]
  const burst = clashVolatileBurst(card, level)
  if (clashNoteVolatileShared(card.id, level))
    return (
      'Volatile ' + burst + ': deals ' + burst + ' to every rival when it dies.'
    )
  return 'Volatile ' + burst + ': deals ' + burst + ' when it dies.'
}
/** No changes to CARDS or the legacy battle engines. */
export function clashBalance(
  card: Card,
  level = 1,
  version: ClashBalanceVersion = CLASH_BALANCE_VERSION,
): ClashCardBalance {
  const plays = clashPlayCost(card)
  // A special's numbers still scale with its printed cost: every special
  // costs one play, but a cost-4+ special keeps its bigger curve.
  const heavy = plays === 2 || (card.kind !== 'creature' && card.cost >= 4)
  const lv = CLASH_NEVER_UPGRADES.has(card.id)
    ? 1
    : clamp(Math.round(level), 1, CLASH_MAX_LEVEL)
  // A never-upgrading card spends the level-2 budget at level 1.
  const tier = (CLASH_NEVER_UPGRADES.has(card.id) ? 1 : lv - 1) as 0 | 1 | 2
  const ramp = POWER_RAMP[tier]
  const tempo = version === 2
  const bonus =
    (heavy ? 2 : 1) +
    (lv - 1) +
    (tempo && card.kind !== 'creature' ? (heavy ? 2 : 1) : 0)
  if (card.kind !== 'creature')
    return {
      plays,
      level: lv,
      attack: 0,
      hp: 0,
      armor: 0,
      bonus: (tempo ? clashNoteBonus(card.id, lv) : undefined) ?? bonus,
      // Traps spend a play on nothing visible, so they hit harder than zaps.
      power:
        card.kind === 'trap'
          ? ((tempo ? clashNoteTrap(card.id, lv) : undefined) ??
            clamp(
              Math.max(1, card.power ?? 2) + 1 + ramp + (tempo ? 2 : 0),
              2,
              (heavy ? 10 : 8) + (tempo ? 2 : 0),
            ))
          : ((tempo ? clashNotePower(card.id, lv) : undefined) ??
            clamp(
              Math.max(1, card.power ?? 2) +
                ramp +
                (tempo && (card.effect === 'heal' || card.effect === 'boost')
                  ? 2
                  : 0) +
                (tempo ? (CLASH_V2_HEAVY_DAMAGE[card.id] ?? 0) : 0),
              1,
              (heavy ? 9 : 7) + (tempo ? 2 : 0),
            )),
    }
  const armor = clamp(card.armor ?? 0, 0, 1)
  const attack = clamp(
    (card.attack ?? 2) + (heavy ? 2 : 1) + ATTACK_RAMP[tier],
    2,
    (heavy ? 6 : 4) + ATTACK_RAMP[tier],
  )
  const keywords = card.keywords ?? []
  const traits =
    keywords.reduce((sum, k) => sum + CLASH_TRAIT_COST[k], 0) +
    (keywords.includes('volatile') &&
    clashNoteVolatile(card.id, lv) === undefined
      ? (clashVolatileBurst(card, lv) - 1) * CLASH_BURST_COST
      : 0)
  const hp = clamp(
    Math.round(
      CLASH_FOLLOWER_BUDGET[plays][tier] +
        (card.team === 'mercenary'
          ? 0
          : (CLASH_CREW_BUDGET[card.team] ?? 0) +
            (tempo
              ? (CLASH_V2_CREW_ADJUSTMENT.base[card.team]?.[tier] ?? 0) +
                (lv === 1
                  ? (CLASH_V2_CREW_ADJUSTMENT.opening[card.team]?.[plays - 1] ??
                    0)
                  : 0)
              : 0)) -
        attack * 2 -
        armor * CLASH_ARMOR_COST -
        traits +
        (tempo
          ? (CLASH_V2_CREW_ADJUSTMENT.cardLife?.[card.id]?.[tier] ?? 0)
          : 0),
    ),
    heavy ? 5 : 2,
    LIFE_CAP[plays][tier],
  )
  let evolvedAttack = attack
  let evolvedHp = hp
  if (card.id === 'chimera') {
    if (lv === 1) evolvedAttack = 1
    if (lv === 3) {
      evolvedAttack = Math.min(9, attack + 2)
      evolvedHp = Math.min(LIFE_CAP[plays][2], hp + 3)
    }
  }
  if (card.id === 'juggernaut') {
    if (lv === 1) evolvedAttack = 1
    if (lv === 3) evolvedAttack = Math.min(9, attack + 2)
  }
  if (
    lv === 3 &&
    (card.id === 'calico' ||
      card.id === 'watcher' ||
      card.id === 'merc-roof-dentist')
  )
    evolvedAttack = 0
  // Crafted trajectories (CLASH-EVOLUTION-PLAN.md): a card's curve can bend
  // away from the shared ramp. Late bloomers start low; rare early bloomers
  // shrink at level 3 for a big moment.
  const curve = clashEvolutionStats(card.id, lv)
  if (curve?.attack) evolvedAttack = clamp(evolvedAttack + curve.attack, 0, 12)
  // Crafted life bonuses still respect the tier's life cap (t-047: cheaper
  // armor lifted plated bases, and the bonus must not stack past the cap).
  if (curve?.hp)
    evolvedHp = clamp(evolvedHp + curve.hp, 1, LIFE_CAP[plays][tier])
  // Silas's card review notes (2026-12-01 PT) set these fighters' numbers
  // directly: see clashCardNotes.ts.
  // Balance version 1 (saved older matches) keeps the old numbers.
  const noted = tempo ? clashNoteFighter(card.id, lv) : undefined
  let evolvedArmor = armor
  if (noted) {
    evolvedAttack = noted.attack
    evolvedHp = noted.hp
    if (noted.armor !== undefined) evolvedArmor = noted.armor
  }
  return {
    plays,
    level: lv,
    attack: evolvedAttack,
    hp: evolvedHp,
    armor: evolvedArmor,
    power: 0,
    bonus,
  }
}
/**
 * slime-city/t-041 (2026-11-19 PT): two-slot splash:'all' blasts whose first
 * CLASH play spares the caster's own fighters. Glitterglass Flood and Dress
 * Rehearsal Pyro were the near-dead two-slot blasts: at four energy the
 * friendly 1-splash made the CPU (and players) hold them while any ally stood
 * beside the target. Level one is now a clean blast; the friendly-fire price
 * returns at levels two and three, where each card's crafted stage already
 * cuts its adjacent allies on purpose.
 */
export const CLASH_L1_CLEAN_SPLASH: ReadonlySet<string> = new Set([
  's2-bloodfairies-glitterglass-flood',
  's2-riot-friendly-fire-rehearsal',
])
/** Whether a blast's native splash also hits the caster's fighters beside
 * the target. Confetti authors its own friendly-fire pattern and is excluded. */
export function clashSplashHitsAllies(
  card: Pick<Card, 'splash'>,
  id: string,
  level: number,
): boolean {
  if (card.splash !== 'all' || id === 'confetti') return false
  return !(level <= 1 && CLASH_L1_CLEAN_SPLASH.has(id))
}
/**
 * Silas, 2026-12-02 PT: "There should also be a good card that never
 * upgrades." These cards stay level 1 for the whole match (plays, promotes,
 * level-ups and Tower upgrades all pass them by) but carry the level-2 stat
 * budget from the first brick.
 */
export const CLASH_NEVER_UPGRADES: ReadonlySet<string> = new Set([
  'merc-living-scaffold',
])
export function clashLevel(s: ClashState, side: Side, id: string): number {
  if (CLASH_NEVER_UPGRADES.has(id)) return 1
  return s.levels?.[side]?.[id] ?? 1
}
/** Armor an armor card adds at a level. Rubber Drysuit (slime-city/t-041,
 * 2026-11-18 PT) is the Undertow's whole-river suit, so it adds one more
 * plate than ordinary armor gear: +2, then +3 at level three. It sat in
 * every non-starter Undertow build, was played in 598 of 600 bouts, and
 * those decks won 33%. */
export function clashArmorGain(
  id: string,
  level: number,
  version: ClashBalanceVersion = CLASH_BALANCE_VERSION,
): number {
  return Math.min(
    3,
    (level >= 3 ? 2 : 1) +
      (id === 'drysuit' ? 1 : 0) +
      (version === 2 ? 1 : 0) +
      // Spare Pistons (t-087): "a slight boost to armor bonus on 2 and 3".
      (version === 2 && id === 'spare-pistons' && level >= 2 ? 1 : 0),
  )
}
export function clashArmorHeal(
  level: number,
  version: ClashBalanceVersion,
  id = '',
): number {
  const hide =
    version === 2 && id === 'contract' ? HIDE_HEAL[clamp(level, 1, 3) - 1]! : 0
  return (level - 1) * 2 + (version === 2 ? 2 : 0) + hide
}
export function clashGrantPower(
  level: number,
  version: ClashBalanceVersion,
): number {
  return level - 1 + (version === 2 ? 1 : 0)
}
/** Hand-card badge: the effect in a few characters. */
export function clashCardBadge(
  card: Card,
  level = 1,
  version: ClashBalanceVersion = CLASH_BALANCE_VERSION,
): string {
  const b = clashBalance(card, level, version)
  if (card.kind === 'creature') return b.attack + ' ⚔ · ' + b.hp + ' ♥'
  if (card.kind === 'trap') return 'TRAP ' + b.power
  switch (card.effect) {
    case 'heal':
      return '+' + b.power + ' ♥'
    case 'armor':
      return (
        '+' +
        clashArmorGain(card.id, b.level, version) +
        ' ARMOR' +
        (clashArmorHeal(b.level, version, card.id)
          ? ' +' + clashArmorHeal(b.level, version, card.id) + ' ♥'
          : '')
      )
    case 'sharpen':
      return '+' + b.bonus + ' ⚔'
    case 'boost':
      return card.kind === 'equipment'
        ? '+' + b.bonus + ' ⚔'
        : '+' + b.power + ' ⚔ NOW'
    case 'grant':
      return (
        ((card.grants ?? []).join(' ').toUpperCase() || 'GEAR') +
        (clashGrantPower(b.level, version)
          ? ' +' + clashGrantPower(b.level, version)
          : '')
      )
    case 'scan':
      if (card.id === FLOODLIGHT_SWEEP)
        return 'DISARM ALL +' + FLOODLIGHT_LIFE[b.level - 1]! + ' ♥'
      return b.level > 1 ? 'DISARM +' + (b.level - 1) : 'DISARM'
    case 'root': {
      const hit =
        card.id === 'laser'
          ? LASER_DAMAGE[b.level - 1]!
          : card.id === 'blackout' && version === 2
            ? BLACKOUT_DAMAGE[b.level - 1]!
            : b.level - 1
      const stunTag = card.id === VOW_OF_SILENCE ? 'STUN ∞' : 'STUN'
      return hit > 0 ? stunTag + ' ' + hit : stunTag
    }
    case 'chaos':
      if (card.id === GLITTER_BOMB)
        return glitterBombFloor(b.power) + '–' + b.power + ' DMG ⤳'
      return '1–' + b.power + ' DMG'
    case 'blast':
      if (card.id === 'confetti' && version === 2)
        return b.power + ' DMG +' + CONFETTI_SPLASH[b.level - 1]
      if (card.id === 'firebreak-parade' && version === 2)
        return b.power + ' DMG +' + CONGA_SPLASH[b.level - 1] + ' ALL'
      return b.power + ' DMG +1'
    case 'snare':
    case 'debt':
      if (card.id === 'debt-holiday' && version === 2)
        return b.power + ' DMG STUN +' + REPRIEVE_SPLASH[b.level - 1]
      return b.power + ' DMG STUN'
    default:
      return b.power + ' DMG'
  }
}
/**
 * Clash rules text: only what makes the card special (Silas, 2026-11-07 PT:
 * "You don't need to say the power and toughness on the card description, nor
 * the stats for rounds two and three"). Stats live on the card's chip; other
 * levels are previewed on demand.
 */
export function clashCardText(
  card: Card,
  level = 1,
  pick?: EvoPick,
  version: ClashBalanceVersion = CLASH_BALANCE_VERSION,
): string {
  // Named spells, traps and gear now evolve their RULES as well as their stats.
  // The active level's promise must match its actual Clash handler.
  const evolvedText = clashTwistText(card.id, level)
  // t-079: what this gear or trap adds beyond its printed effect.
  const gearStage = clashGearStage(card.id, level)
  const rules = [
    clashGearRuleText(card.id, level),
    gearStage ? evoStageText(gearStage, card.kind) : '',
    clashTrapRuleText(card.id, level),
  ]
    .filter(Boolean)
    .join(' ')
  if (card.kind !== 'creature' && evolvedText)
    return [
      evolvedText,
      isArmorCutterSnare(card) ? 'Cuts armor; removes Volatile.' : '',
      rules,
    ]
      .filter(Boolean)
      .join(' ')
  if (card.kind === 'creature')
    return [
      ...(card.keywords ?? []).map((k) => clashTraitText(card, k, level)),
      clashTwistText(card.id, level),
      clashEvolutionText(card, level, pick),
    ]
      .filter(Boolean)
      .join(' ')
  return [
    clashBaseText(card, level, version),
    rules,
    clashEvolutionText(card, level, pick),
  ]
    .filter(Boolean)
    .join(' ')
}
/** A spell, trap or gear card's base Clash rules at `level`. */
function clashBaseText(
  card: Card,
  level: number,
  version: ClashBalanceVersion,
): string {
  const b = clashBalance(card, level, version)
  if (card.kind === 'trap')
    return (
      'Next foe: ' +
      b.power +
      ' damage.' +
      (card.roots ? ' Stuns foe.' : '') +
      (isArmorCutterSnare(card) ? ' Cuts armor; removes Volatile.' : '')
    )
  switch (card.effect) {
    case 'heal':
      return 'Heal your fighter ' + b.power + '.'
    case 'armor':
      return (
        'Your fighter gains +' +
        clashArmorGain(card.id, b.level, version) +
        ' armor' +
        (clashArmorHeal(b.level, version, card.id)
          ? ' and heals ' + clashArmorHeal(b.level, version, card.id) + '.'
          : '.')
      )
    case 'sharpen':
      return 'Your fighter gains +' + b.bonus + ' power for good.'
    case 'boost':
      return card.kind === 'equipment'
        ? 'Your fighter gains +' + b.bonus + ' power for good.'
        : 'Your fighter gains +' + b.power + ' power this round.'
    case 'grant':
      return (
        [...(card.grants ?? []), ...(clashGearRule(card.id)?.grants ?? [])]
          .map((k) =>
            k === 'swarm' && clashGearRule(card.id)?.swarmEach
              ? clashTraitText(card, k, level)
              : (CLASH_TRAIT_TEXT[k] ?? k),
          )
          .join(' ') +
        (clashGrantPower(b.level, version)
          ? ' Grants +' +
            clashGrantPower(b.level, version) +
            ' permanent power.'
          : '')
      )
    case 'scan':
      if (card.id === FLOODLIGHT_SWEEP)
        return (
          'Disarm every rival trap, seen or hidden, and restore ' +
          FLOODLIGHT_LIFE[b.level - 1]! +
          ' boss life.' +
          (b.level >= 3 ? ' Draw a card.' : '') +
          CLASH_SCAN_CONSOLATION
        )
      return (
        'Disarm a rival trap here' +
        (b.level >= 3
          ? ' and draw two cards.'
          : b.level > 1
            ? ' and draw a card.'
            : '.') +
        CLASH_SCAN_CONSOLATION
      )
    case 'chaos':
      if (card.id === GLITTER_BOMB)
        return (
          'Deal ' +
          glitterBombFloor(b.power) +
          '–' +
          b.power +
          ' to a rival. 50%: scatters to another rival alley, repeating at 50%.'
        )
      return 'Deal 1–' + b.power + ' to a rival fighter.'
    case 'root':
      return (
        (card.id === VOW_OF_SILENCE
          ? 'Stun a rival fighter for good: it never strikes or counterattacks until cleansed.'
          : 'Stun a rival fighter: no counterattack or next strike.') +
        (b.level > 1 ? ' Deals ' + (b.level - 1) + '.' : '')
      )
    case 'snare':
    case 'debt':
      if (card.id === 'debt-holiday' && version === 2)
        return (
          'Deal ' +
          b.power +
          ' and stun the fighter, plus ' +
          REPRIEVE_SPLASH[b.level - 1] +
          ' to its neighbors.'
        )
      return 'Deal ' + b.power + ' and stun the fighter.'
    case 'blast':
      if (card.id === 'firebreak-parade' && version === 2)
        return (
          'Deal ' +
          b.power +
          ', plus ' +
          CONGA_SPLASH[b.level - 1] +
          ' to every other rival fighter.'
        )
      return 'Deal ' + b.power + ', plus 1 to its neighbors.'
    default:
      return 'Deal ' + b.power + ' to a rival fighter.'
  }
}
/** Glitter Rat's growth has no count cap, only this attack ceiling. */
export const CLASH_RAT_ATTACK_CAP = 12
/** Uncapped growers still stop here, so a match cannot run numbers away. */
export const CLASH_GROW_CAP = 40
/** A rat fighter, any crew: its death feeds Glitter Rats. */
export function clashIsRat(id: string): boolean {
  const card = cardById(id)
  return card.kind === 'creature' && /\brats?\b/i.test(card.name)
}
export function clashPower(s: ClashState, u: ClashUnit): number {
  if (u.enamored) return 0
  const statics = evoStatics(u)
  if (statics.some((r) => r.pacifist)) return 0
  const kin = statics.reduce((sum, r) => sum + (r.kin ?? 0), 0)
  const recipe = kin ? fusionRecipeOf(u.cardId) : undefined
  if (
    u.level === 3 &&
    (u.cardId === 'calico' ||
      u.cardId === 'watcher' ||
      u.cardId === 'merc-roof-dentist')
  )
    return 0
  let power = u.attack + u.surge
  if (statics.some((r) => r.wrath)) power += Math.max(0, u.maxHp - u.hp)
  if (recipe)
    power +=
      kin *
      s.units.filter(
        (v) =>
          v.side === u.side &&
          v.uid !== u.uid &&
          recipe.parts.includes(v.cardId),
      ).length
  if (has(u, 'ambush') && !u.ambushUsed) power++
  const swarmEach =
    has(u, 'swarm') && u.gear.some((id) => clashGearRule(id)?.swarmEach)
  if (swarmEach)
    // Roadie Megaphone: "Swarm should be for each ally." (Silas, #1425)
    power += s.units.filter((v) => v.uid !== u.uid && v.side === u.side).length
  else if (
    has(u, 'swarm') &&
    s.units.some(
      (v) =>
        v.uid !== u.uid && v.side === u.side && Math.abs(v.lane - u.lane) === 1,
    )
  )
    // Bloodsprite's swarm grows with her level (Silas, 2026-12-01 PT).
    power += (u.token ? undefined : clashNoteSwarm(u.cardId, u.level)) ?? 1
  if (
    u.cardId === 'frogtrooper' &&
    u.level >= 2 &&
    unitAt(s, opponent(u.side), u.lane)?.rooted
  )
    power++
  for (const ally of s.units.filter(
    (v) => v.side === u.side && v.uid !== u.uid,
  )) {
    if (
      ally.level >= 2 &&
      ally.cardId === 'merc-union-owl' &&
      (ally.level === 3 || Math.abs(ally.lane - u.lane) === 1)
    )
      power++
    if (
      has(u, 'swarm') &&
      ally.cardId === 'choker' &&
      ally.level === 3 &&
      Math.abs(ally.lane - u.lane) === 1
    )
      power++
    if (
      ally.cardId === 'mogul' &&
      ally.level >= 2 &&
      has(u, 'collect') &&
      (ally.level === 3 || Math.abs(ally.lane - u.lane) === 1)
    )
      power++
  }
  const beside = s.units.some(
    (v) =>
      v.uid !== u.uid && v.side === u.side && Math.abs(v.lane - u.lane) === 1,
  )
  const flanked = [u.lane - 1, u.lane + 1].every((lane) =>
    s.units.some(
      (v) => v.uid !== u.uid && v.side === u.side && v.lane === lane,
    ),
  )
  for (const r of statics) {
    if (r.flanked && flanked) power += r.flanked
    if (r.pack && beside) power += r.pack
    if (r.lone && !beside) power += r.lone
    if (r.bully && unitAt(s, opponent(u.side), u.lane)?.rooted) power += r.bully
  }
  for (const v of s.units) {
    if (v.uid === u.uid) continue
    for (const r of evoStatics(v)) {
      if (v.side === u.side && r.aura)
        if (r.aura.to === 'otherAllies' || Math.abs(v.lane - u.lane) === 1)
          power += r.aura.n
      if (v.side !== u.side && r.hex)
        if (
          r.hex.to === 'laneFoes'
            ? Math.abs(v.lane - u.lane) <= 1
            : v.lane === u.lane
        )
          power -= r.hex.n
    }
  }
  for (const spy of s.units.filter(
    (v) => v.side !== u.side && v.level >= 2 && v.cardId === 'watcher',
  )) {
    if (
      spy.level === 3 ? Math.abs(spy.lane - u.lane) <= 1 : spy.lane === u.lane
    )
      power--
  }
  return Math.max(0, power)
}
function random(state: ClashState): number {
  state.rng = (state.rng + 0x6d2b79f5) >>> 0
  let n = state.rng
  n = Math.imul(n ^ (n >>> 15), n | 1)
  n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296
}
/**
 * How much a card is worth for a cull from hand: its play cost first, then its body,
 * then rarer cards over plainer ones. Ties keep the earlier deck position.
 */
export function clashCardWorth(card: Card): number {
  const rarity = card.signature ? 3 : 0
  return (
    card.cost * 10 +
    (card.attack ?? 0) +
    (card.hp ?? 0) +
    (card.power ?? 0) +
    rarity
  )
}
function shuffle(s: ClashState, list: string[]): string[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}
/** A side's hand size this match: 5, moved by handSize actions, 3 to 8. */
export function clashHandLimit(s: ClashState, side: Side): number {
  return clamp(CLASH_HAND_SIZE + (s.handBonus?.[side] ?? 0), 3, 8)
}
function draw(s: ClashState, side: Side, extra = 0): void {
  while (s.hands[side].length < clashHandLimit(s, side) + extra) {
    if (!s.decks[side].length) {
      if (!s.discards[side].length) break
      s.decks[side] = shuffle(s, s.discards[side])
      s.discards[side] = []
    }
    const id = s.decks[side].shift()
    if (!id) break
    s.hands[side].push(id)
  }
}
function discardHand(s: ClashState, side: Side): void {
  s.discards[side].push(...s.hands[side])
  s.hands[side] = []
}
function startTurn(s: ClashState, side: Side): void {
  s.active = side
  s.phase = 'play'
  s.plays[side] = 0
  ;(s.freePlays ??= { player: 0, enemy: 0 })[side] = 0
  s.cursor = 0
  for (const u of s.units.filter((v) => v.side === side)) {
    u.attacked = false
    if (u.guard) u.guard = 0
    if (u.enamored) u.enamored = false
  }
  // Defensive engines only charge once per own turn. Remove last turn's
  // shields before adding fresh ones; stack is capped to avoid a stalemate.
  for (const guardian of s.units.filter(
    (u) => u.side === side && u.level >= 2,
  )) {
    const friends = s.units.filter((u) => u.side === side)
    const adjacent = friends.filter(
      (u) => Math.abs(u.lane - guardian.lane) === 1,
    )
    let guarded: ClashUnit[] = []
    let shield = 1
    if (guardian.cardId === 'oracle') {
      guarded = guardian.level === 3 ? [guardian, ...adjacent] : [guardian]
      shield = 2
    }
    if (guardian.cardId === 'merc-fungal-bouncer') {
      guarded = guardian.level === 3 ? adjacent : adjacent.slice(0, 1)
      shield = 2
    }
    if (guardian.cardId === 'merc-clock-grandma') guarded = adjacent
    for (const ally of guarded)
      ally.guard = clamp((ally.guard ?? 0) + shield, 0, 3)
  }
  const owed = s.pendingDraw?.[side] ?? 0
  if (owed) s.pendingDraw![side] = 0
  draw(s, side, owed)
  for (const u of s.units.filter((v) => v.side === side && v.hp > 0))
    unitEvo(s, u, 'turnStart')
  casualties(s)
  checkWinner(s)
  note(
    s,
    (side === 'player' ? 'YOUR TURN' : 'RIVAL TURN') +
      ': two card plays, then every fighter strikes across its alley.',
    'turn',
  )
}
/** A curated neutral guest per crew keeps mercenary synergies in standard Clash. */
export const CLASH_GUESTS: Record<TeamId, string> = {
  catgirls: 'merc-roof-dentist',
  // Smog Moth left the starter for packs (Silas, 2026-12-02 PT: "Move the
  // moth out of the default"). The Escape Crab, first to snap the turn it
  // lands, held the Undertow head-to-head (31.3%) where the Sewer Sommelier
  // (30.0%), Skate Taxidermist (27.5%) and the moth itself (28.8%) did not.
  bloodfairies: 'merc-escape-crab',
  ironjaw: 'merc-union-owl',
  riot: 'merc-bribe-rat',
  undertow: 'merc-fungal-bouncer',
  exchange: 'merc-debt-slug',
}
/**
 * The crafted-evolution pilot plays as a full Solo Clash side (Silas,
 * 2026-11-08 PT: "You need a sample of at least 20 from one faction ... to
 * make one side of a match"): the ten Catgirls with hand-built twists plus
 * ten crafted in evolutions/catgirls.ts, so every card in the deck has its
 * own level-two and level-three story. Fourteen fighters hold the five alleys
 * (each fighter traded for a special cost ~4 points in CPU sweeps), so the
 * crafted Second Pounce Rig and Ghost-Kitten are deck-builder picks.
 */
export const CLASH_CRAFTED_DECKS: Partial<Record<TeamId, string[]>> = {
  catgirls: [
    'lynx',
    'mau',
    'calico',
    'chimera',
    's3-catgirls-glasswalker',
    's1-roof-phantom',
    'splice-runner',
    's3-catgirls-hollow-scalpel',
    's3-catgirls-escaped-tiger',
    's1-alley-vet',
    'pounce',
    'scentmine',
    'reknit',
    'shredders',
    's3-catgirls-alley-vet',
    's3-catgirls-patent-saboteur',
    'mutual-aid',
    's1-nine-lives',
    's3-catgirls-bicycle-clinic',
    's2-catgirls-backstreet-organ-donor',
  ],
}
/**
 * Fighters first (Silas, 2026-11-10 PT, from the Catgirls playtest: "the game
 * should be built around fighters that do cool stuff"). Each starter trades
 * two of its extra spells, traps or gear for two more of its own fighters, so
 * every crew fields 13 fighters of 20 like the Catgirls crafted deck. Then
 * (2026-11-11, "yes on gear to fighters") a gear card folds into a fighter
 * that already carries its ability: Roadie Megaphone (Swarm), Sparkler Corset
 * (Volatile) and Rubber Drysuit go, and Exchange drops Executive Health
 * Coverage. Ironjaw keeps Spare Pistons: every Ironjaw fighter is already
 * armored, and every fold tried pushed the crew past 58%. Picks are by CPU
 * sweep, keeping each crew near an even win rate. 2026-11-18 (t-051): the
 * Spiked Choker became a SWARM fighter, so it takes Pollen Queen's starter
 * slot and Van Radio stays; Bloodfairies still field 13 of 20 (a fourteenth
 * body pushed them to 57.5% and the spread past 12 points). Razor Spurs
 * followed as a stage-diver fighter, so Riot Choir gives its slot
 * back to Earworm Feedback (sweep: Bloodfairies 54.3%, spread 10.3).
 */
export const CLASH_FIGHTERS_FIRST: Partial<
  Record<TeamId, { out: string[]; in: string[] }>
> = {
  bloodfairies: {
    // 2026-11-18 (t-051): Spiked Choker and then Razor Spurs became fighters,
    // so Blood Mic and Roadie Megaphone hold the legacy gear slots and the
    // alley pool reshuffled. These pairs rebuild the swept starter in its old
    // order: Choker and Spurs in the gear slots, then the pool cards the
    // sweep picked (Riot Choir left so the crew holds 13 fighters of 20).
    out: [
      's1-blood-mic',
      's2-bloodfairies-roadie-megaphone',
      's1-riot-choir',
      's3-bloodfairies-pollen-queen',
      's3-bloodfairies-karaoke-oracle',
      's3-bloodfairies-tripcord',
      's3-bloodfairies-banana-bouncer',
      's1-confetti-cannon',
    ],
    in: [
      'choker',
      'spurs',
      's3-bloodfairies-tour-bus',
      's2-bloodfairies-bassquake-colossus',
      's3-bloodfairies-headliner',
      's3-bloodfairies-mosh-firefly',
      's2-bloodfairies-earworm-feedback',
      // Starter refresh: Festival Triage for Van Radio (the CPU sweep's
      // Bloodfairies starter gained about ten points without the radio).
      's3-bloodfairies-festival-triage',
    ],
  },
  ironjaw: {
    out: ['s1-forge-spark', 's3-ironjaw-bonus-plate'],
    in: ['s2-ironjaw-foundry-lion', 's1-scrap-welder'],
  },
  riot: {
    out: [
      's2-riot-homemade-bottle-rocket',
      'firebreak-parade',
      'fusevest',
      's3-riot-low-budget-grenade',
    ],
    in: [
      's3-riot-alley-prophet',
      's1-blast-radius',
      's2-riot-radioactive-parade-float',
      // Starter refresh: Wrong Side of the Blast for Pocket Squib.
      's3-riot-wrong-side-of-blast',
    ],
  },
  undertow: {
    out: [
      's3-undertow-floodgate-clamp',
      's2-undertow-culvert-tollwire',
      'drysuit',
      'blackout',
    ],
    in: [
      's1-static-listener',
      's3-undertow-quiet-listener',
      's3-undertow-needle-rain-agent',
      // Starter refresh: Long Drain Sting for Signal Blackout.
      's3-undertow-long-drain-sting',
    ],
  },
  exchange: {
    out: [
      's3-exchange-escrow-snare',
      's2-exchange-executive-health-coverage',
      'debt-holiday',
    ],
    in: [
      'audit-fiend',
      's3-exchange-mortgage-minotaur',
      // Starter refresh: Compound Notice for Drowned Reprieve.
      's3-exchange-compound-notice',
    ],
  },
}
/**
 * Each crew's 19 alley-pool cards as the CLASH starters were swept
 * (frozen 2026-12-01, slime-city/t-079). Converting surplus gear and traps
 * into fighters reshuffles alleyDeck's kind-based pool picks, so CLASH reads
 * the roster it was balanced on and FIVE ALLEYS keeps its own pool rule.
 */
export const CLASH_ALLEY_ROSTERS: Partial<Record<TeamId, string[]>> = {
  bloodfairies: [
    'sprite',
    'pogo',
    'razor',
    'queen',
    'mosh',
    's1-blood-mic',
    's2-bloodfairies-roadie-megaphone',
    'feedback',
    'pinprick',
    'bloodwire',
    's1-pocket-punk',
    'pogo-punk',
    's3-bloodfairies-backstage-vamp',
    's1-riot-choir',
    's3-bloodfairies-pollen-queen',
    's3-bloodfairies-karaoke-oracle',
    's3-bloodfairies-tripcord',
    's3-bloodfairies-banana-bouncer',
    's1-confetti-cannon',
  ],
  ironjaw: [
    'scrapper',
    'welder',
    'bulldozer',
    'juggernaut',
    'overclock',
    'shocktrap',
    'plating',
    'wreckingfist',
    'ducttape',
    'slap',
    's3-ironjaw-night-welder',
    's3-ironjaw-union-cook',
    's3-ironjaw-coal-racer',
    's1-walking-foundry',
    's3-ironjaw-dreadnought',
    's3-ironjaw-matriarch',
    's1-forge-spark',
    's3-ironjaw-bonus-plate',
    'spare-pistons',
  ],
  riot: [
    'rat',
    'firebrand',
    'kaboom',
    'bomber',
    'firestorm',
    'badluck',
    'fuse',
    'confetti',
    'fusevest',
    'drink',
    's1-mime-fuse',
    's2-riot-fuse-lit-bicycle-courier',
    'spark-diver',
    's3-riot-riot-bike-messenger',
    's3-riot-detonation-deacon',
    's3-riot-thermite-archangel',
    's3-riot-low-budget-grenade',
    's2-riot-homemade-bottle-rocket',
    'firebreak-parade',
  ],
  undertow: [
    'watcher',
    'frogtrooper',
    'eel',
    'oracle',
    'blackout',
    'tripwire',
    'visor',
    'grate',
    'sonar',
    'drysuit',
    's3-undertow-drain-sniper',
    's2-undertow-drainpipe-interrogator',
    'pipe-seer',
    's3-undertow-basement-watchdog',
    's2-undertow-subsurface-warden',
    's3-undertow-sewer-leviathan',
    's3-undertow-red-tape-sensor',
    's3-undertow-floodgate-clamp',
    's2-undertow-culvert-tollwire',
  ],
  exchange: [
    'repo',
    'collector',
    'broker',
    'mogul',
    'collection',
    'debttrap',
    'contract',
    'foreclosure',
    'handshake',
    'hushmoney',
    's1-guild-clerk',
    's3-exchange-retainer-clerk',
    's1-executive-repo',
    's3-exchange-hostile-takeover-goon',
    's3-exchange-seizure-executive',
    's3-exchange-golden-foreclosure',
    'debt-holiday',
    's3-exchange-escrow-snare',
    's2-exchange-executive-health-coverage',
  ],
}
export function clashDeck(team: TeamId): string[] {
  const crafted = CLASH_CRAFTED_DECKS[team]
  if (crafted) return [...crafted]
  const swap = CLASH_FIGHTERS_FIRST[team]
  const roster = (
    CLASH_ALLEY_ROSTERS[team] ?? alleyDeck(team).slice(0, 19)
  ).map((id) => {
    const at = swap?.out.indexOf(id) ?? -1
    return at < 0 ? id : swap!.in[at]!
  })
  return [...roster, CLASH_GUESTS[team]]
}
/**
 * Twenty unique catalog cards (thirty in ALLIANCE), seeded draws and no
 * retained hand between turns. With `options.alliance` the generals replace
 * `player`/`enemy` as the crews.
 */
export function createClash(
  player: TeamId = 'catgirls',
  enemy: TeamId = 'ironjaw',
  seed = 1,
  options: ClashOptions = {},
): ClashState {
  const alliance = options.alliance
  if (alliance) {
    player = alliance.player.general
    enemy = alliance.enemy.general
  }
  const s: ClashState = {
    seed,
    rng: seed >>> 0,
    teams: { player, enemy },
    round: 1,
    active: 'player',
    phase: 'play',
    plays: { player: 0, enemy: 0 },
    freePlays: { player: 0, enemy: 0 },
    boss: { player: clashBossMax('player'), enemy: clashBossMax('enemy') },
    decks: { player: [], enemy: [] },
    hands: { player: [], enemy: [] },
    discards: { player: [], enemy: [] },
    units: [],
    traps: [],
    log: [],
    cursor: 0,
    strike: null,
    victor: null,
    nextUid: 1,
    commands: [],
    levels: { player: {}, enemy: {} },
    deathMarks: { player: {}, enemy: {} },
    fallen: { player: [], enemy: [] },
    powersUsed: { player: [], enemy: [] },
  }
  if (alliance) {
    s.format = 'alliance'
    s.allies = { player: alliance.player.ally, enemy: alliance.enemy.ally }
  }
  if (options.seatAllies) {
    s.allies = { ...options.seatAllies }
    if (s.allies.player || s.allies.enemy) s.format = 'alliance'
  }
  if (options.bosses) {
    const cap = (side: Side) =>
      clamp(
        Math.round(options.bosses?.[side] ?? clashBossMax(side)),
        CLASH_BOSS_RANGE[0],
        CLASH_BOSS_RANGE[1],
      )
    s.bossMax = { player: cap('player'), enemy: cap('enemy') }
    s.boss = { ...s.bossMax }
  }
  if ((options.balanceVersion ?? CLASH_BALANCE_VERSION) === 2)
    s.balanceVersion = 2
  if ((options.powerVersion ?? 2) === 2) s.powerVersion = 2
  if (options.dealEarly) s.dealEarly = true
  const opening = (side: Side) =>
    clamp(Math.round(options.openingHand?.[side] ?? 0), -2, 3)
  if (opening('player') || opening('enemy'))
    s.pendingDraw = { player: opening('player'), enemy: opening('enemy') }
  s.decks.player = shuffle(
    s,
    alliance?.player.cards ?? options.decks?.player ?? clashDeck(player),
  )
  s.decks.enemy = shuffle(
    s,
    alliance?.enemy.cards ?? options.decks?.enemy ?? clashDeck(enemy),
  )
  for (const id of options.towerLevelTwo ?? []) {
    if (s.decks.player.includes(id)) s.levels.player[id] = 2
  }
  for (const id of s.decks.enemy.slice(
    0,
    clamp(Math.round(options.enemyLevelTwo ?? 0), 0, 6),
  ))
    s.levels.enemy[id] = Math.max(2, s.levels.enemy[id] ?? 1)
  for (const side of ['player', 'enemy'] as const) {
    const size = clamp(Math.round(options.openingEchoes?.[side] ?? 0), 0, 3)
    if (!size) continue
    for (let lane = 0; lane < CLASH_LANES; lane++)
      summonEcho(s, side, 'rat', lane, size, size)
  }
  startTurn(s, 'player')
  if (s.dealEarly) {
    const owed = s.pendingDraw?.enemy ?? 0
    if (owed) s.pendingDraw!.enemy = 0
    draw(s, 'enemy', owed)
  }
  return s
}
function aim(card: Card): 'own' | 'enemy' | 'lane' {
  if (
    card.kind === 'creature' ||
    card.kind === 'trap' ||
    card.effect === 'scan'
  )
    return 'lane'
  if (
    card.kind === 'equipment' ||
    ['heal', 'boost', 'armor', 'sharpen', 'grant'].includes(card.effect ?? '')
  )
    return 'own'
  return 'enemy'
}
/** Reprices only the *play slot*, not a card's stats or card balance tier.
 * No free action after the attack phase has begun, and never more than
 * one free card per side per turn. Old matches without freePlays still load.
 */
export function clashEffectivePlayCost(
  s: ClashState,
  side: Side,
  card: Card,
): 0 | 1 | 2 {
  const level = clashLevel(s, side, card.id)
  const freeIf = clashEvolutionStage(card.id, level)?.freeIf
  if (
    freeIf &&
    (s.freePlays?.[side] ?? 0) < 1 &&
    evoCondition(s, { side, lane: 0, cardId: card.id, level }, freeIf)
  )
    return 0
  return clashPlayCost(card)
}
export function canClashPlay(
  s: ClashState,
  side: Side,
  id: string,
  lane: number,
): boolean {
  if (
    s.victor ||
    s.active !== side ||
    s.phase !== 'play' ||
    !inside(lane) ||
    !s.hands[side].includes(id)
  )
    return false
  const card = cardById(id)
  if (
    card.team !== s.teams[side] &&
    card.team !== 'mercenary' &&
    card.team !== s.allies?.[side]
  )
    return false
  if (
    s.plays[side] + clashEffectivePlayCost(s, side, card) >
    clashPlayLimit(s, side)
  )
    return false
  return placementLegal(s, side, card, lane)
}
/** Crew, slot budget aside: can `card` land in `lane` right now? */
function placementLegal(
  s: ClashState,
  side: Side,
  card: Card,
  lane: number,
): boolean {
  if (
    card.team !== s.teams[side] &&
    card.team !== 'mercenary' &&
    card.team !== s.allies?.[side]
  )
    return false
  // Friendly replacement allowed, except over a fused form's segment.
  if (card.kind === 'creature')
    return !s.units.some(
      (u) => u.side === side && u.lane === lane && u.fusion !== undefined,
    )
  if (card.kind === 'trap')
    return !s.traps.some((t) => t.side === side && t.lane === lane)
  if (card.effect === 'scan') return true
  // A rig stands in an empty friendly alley as its own small fighter.
  if (card.kind === 'equipment' && clashGearRule(card.id)?.rig) return true
  // The Secondhand Life L2/L3 revive must remain usable after a total
  // wipeout. Its L1 remains an ordinary heal requiring a living target.
  if (
    card.id === 's1-clone-salvage' &&
    clashLevel(s, side, card.id) >= 2 &&
    (s.fallen?.[side]?.length ?? 0) > 0 &&
    nearestFreeAlley(s, side, lane) >= 0
  )
    return true
  return aim(card) === 'own'
    ? !!unitAt(s, side, lane)
    : !!unitAt(s, opponent(side), lane)
}
function damage(u: ClashUnit, amount: number, pierce = 0): number {
  const armor = u.armor + (u.guard ?? 0)
  const dealt = Math.max(0, amount - Math.max(0, armor - pierce))
  u.hp -= dealt
  return dealt
}
/** Floodlight Sweep disarms every rival trap on the street and restores
 * this much boss life by level (Silas, card review #1409: "I don't know
 * how they work when traps are invisible. Maybe a deactivate all traps,
 * gain x life?"). */
export const FLOODLIGHT_SWEEP = 's1-floodlight-sweep'
export const FLOODLIGHT_LIFE: [number, number, number] = [3, 4, 5]
/** Mystery Glitter Bomb (Silas, card review #1405): "Damage needs to be much
 * higher at all levels. It should have a fifty percent chance to hit another
 * random lane, and then 50% to repeat again, up to all five lanes." Each hit
 * rolls from half its power up to its power. */
export const GLITTER_BOMB = 's1-chaos-firecracker'
export const GLITTER_BOMB_CHAIN = 0.5
export function glitterBombFloor(power: number): number {
  return Math.max(1, Math.ceil(power / 2))
}
/** Vow of Silence's stun is permanent (Silas, card review #1415). */
export const VOW_OF_SILENCE = 's1-buy-silence'
function stun(u: ClashUnit): void {
  if (u.snareWard) u.snareWard = false
  else u.rooted = true
}
/** One-play snares are armor-cutters (see springTrap). */
function isArmorCutterSnare(card: Card): boolean {
  return card.kind === 'trap' && card.effect === 'snare' && card.cost < 4
}
/**
 * The trap a rival fighter arriving in `lane` springs: the trap in that alley,
 * else a PERIMETER trap in either alley beside it (slime-city/t-079).
 */
function arrivalTrap(
  s: ClashState,
  owner: Side,
  lane: number,
): ClashTrap | undefined {
  return (
    s.traps.find((t) => t.side === owner && t.lane === lane) ??
    s.traps.find(
      (t) =>
        t.side === owner &&
        Math.abs(t.lane - lane) === 1 &&
        clashTrapRule(t.cardId)?.trigger === 'perimeter',
    )
  )
}
/** Central trap detonation, including network copies which never enter a draw pile. */
function springTrap(s: ClashState, trap: ClashTrap, victim: ClashUnit): number {
  const card = cardById(trap.cardId)
  // Cheap snares are armor-cutters: a one-play trap pierces one point of armor,
  // hits an armored catch for one extra, and shears one permanent point off the plated fighter it catches, so it is
  // the answer to armored bruisers rather than a flat tax on them.
  const cutter = isArmorCutterSnare(card)
  const armored = victim.armor + (victim.guard ?? 0) > 0
  const dealt = damage(
    victim,
    (trap.damage ??
      clashBalance(card, trap.level, s.balanceVersion ?? 1).power) +
      (cutter && armored ? 1 : 0),
    cutter ? 1 : 0,
  )
  if (cutter && victim.armor > 0) {
    victim.armor -= 1
    note(
      s,
      'The snare shears plating off ' + nameOf(victim) + '!',
      'trap',
      trap.lane,
    )
  }
  // ...and they defuse: a VOLATILE fighter caught by a one-play snare loses its
  // death burst, so laying one where a Riot bomber will strike or land is a real
  // read rather than a flat tax (slime-city/t-048).
  if (cutter && victim.keywords.includes('volatile')) {
    victim.keywords = victim.keywords.filter((k) => k !== 'volatile')
    note(
      s,
      'The snare snips the fuse on ' + nameOf(victim) + '!',
      'trap',
      trap.lane,
    )
  }
  if (card.roots || (trap.cardId === 'grate' && trap.level >= 2)) stun(victim)
  s.traps = s.traps.filter((t) => t !== trap)
  if (!trap.token) s.discards[trap.side].push(trap.cardId)
  if (trap.level >= 2) {
    const neighbors = s.units.filter(
      (u) => u.side !== trap.side && Math.abs(u.lane - trap.lane) === 1,
    )
    if (trap.cardId === 'badluck') {
      let hit = 0
      for (const neighbor of trap.level === 3
        ? neighbors
        : neighbors.slice(0, 1)) {
        if (random(s) < 0.5) {
          // Trapdoor Surprise (t-087): "the percentage chance to take the
          // same damage, no reduction".
          damage(
            neighbor,
            clashBalance(card, trap.level, s.balanceVersion ?? 1).power,
          )
          hit++
        }
      }
      note(
        s,
        hit
          ? 'Trapdoor Surprise ricochets into ' + hit + ' alley!'
          : 'Trapdoor Surprise fizzles after its first blast.',
        'trap',
        trap.lane,
      )
      evolutionMoment(
        s,
        'badluck',
        trap.side,
        trap.lane,
        hit ? 'Grenade ricochet!' : 'The gamble fizzles.',
        'blast',
      )
    }
    if (
      ['scentmine', 'shocktrap', 'bloodwire', 'grate'].includes(trap.cardId)
    ) {
      for (const neighbor of trap.level === 3
        ? neighbors
        : neighbors.slice(0, 1)) {
        if (trap.cardId === 'scentmine') {
          stun(neighbor)
          if (trap.level === 3) damage(neighbor, 1)
        } else if (trap.cardId === 'grate') {
          if (trap.level === 3) damage(neighbor, 2)
        } else {
          damage(neighbor, trap.level === 3 ? 2 : 1)
          if (trap.cardId === 'shocktrap' && trap.level === 3) stun(neighbor)
        }
      }
      evolutionMoment(
        s,
        trap.cardId,
        trap.side,
        trap.lane,
        card.name + ' chains into a neighboring alley!',
        'control',
      )
    }
  }
  note(s, card.name + ' springs on ' + nameOf(victim) + '!', 'trap', trap.lane)
  // t-079: what the trap does to its victim beyond the hit.
  const rule = clashTrapRule(trap.cardId)
  if (rule?.devour && victim.hp <= 0 && s.units.includes(victim)) {
    s.units = s.units.filter((u) => u !== victim)
    if (!victim.token)
      (s.trashed ??= { player: [], enemy: [] })[
        victim.owner ?? victim.side
      ].push(victim.cardId)
    note(s, card.name + ' devours ' + nameOf(victim) + '!', 'death', trap.lane)
  }
  const effects = clashTrapEffects(trap.cardId, trap.level)
  if (effects.length && victim.hp > 0 && s.units.includes(victim)) {
    const ctx: EvoContext = {
      side: trap.side,
      lane: trap.lane,
      cardId: trap.cardId,
      level: trap.level,
      target: victim,
      trap,
    }
    for (const action of effects) evoAct(s, ctx, action)
  }
  const evolved = clashEvolutionStage(trap.cardId, trap.level)
  if (evolved)
    runEvoStage(s, evolved, 'spring', {
      side: trap.side,
      lane: trap.lane,
      cardId: trap.cardId,
      level: trap.level,
      target: victim,
      trap,
    })
  return dealt
}
/** Battlefield-only echoes are NOT deck cards. Each arrival uses the same trap
 * resolution as a real creature, and every lane remains single-occupancy. */
function summonEcho(
  s: ClashState,
  side: Side,
  cardId: string,
  lane: number,
  hp = 2,
  attack = 1,
  keywords: Keyword[] = [],
): void {
  if (!inside(lane) || unitAt(s, side, lane)) return
  const unit: ClashUnit = {
    uid: s.nextUid++,
    cardId,
    side,
    lane,
    hp,
    maxHp: hp,
    attack,
    armor: 0,
    keywords: [...keywords],
    surge: 0,
    rooted: false,
    ambushUsed: false,
    attacked: false,
    fresh: true,
    gear: [],
    level: 1,
    token: true,
  }
  s.units.push(unit)
  note(
    s,
    cardById(cardId).name + ' echo joins alley ' + (lane + 1) + '.',
    'play',
    lane,
  )
  const trap = arrivalTrap(s, opponent(side), lane)
  if (trap) {
    springTrap(s, trap, unit)
    casualties(s)
  }
}

function nearestFreeAlley(s: ClashState, side: Side, center: number): number {
  return (
    Array.from({ length: CLASH_LANES }, (_, lane) => lane)
      .sort((a, b) => Math.abs(a - center) - Math.abs(b - center) || a - b)
      .find((lane) => !unitAt(s, side, lane)) ?? -1
  )
}

// ------------------------------------------------ data evolutions (dsl.ts)
interface EvoContext {
  side: Side
  lane: number
  cardId: string
  level: number
  /** The fighter that owns (or wears) the evolution. */
  self?: ClashUnit
  /** Spell target, strike defender or trap victim. */
  target?: ClashUnit
  /** The sprung trap, for re-arming. */
  trap?: ClashTrap
  /** The alley a player picked for an aimed tap ('lay'). */
  aim?: number
}
/** Every evolution stage a fighter carries: its own and its gear's. */
function evoStages(
  u: ClashUnit,
): { id: string; level: number; st: EvoStage }[] {
  const out: { id: string; level: number; st: EvoStage }[] = []
  // A fused form acts once, through its anchor segment.
  if (u.fusion !== undefined && u.fusion !== u.uid) return out
  // A rig carries its own stage as worn gear, never twice.
  if (!u.token && !u.rig) {
    const st = clashEvolutionStage(u.cardId, u.level, u.evoChoice ?? 0)
    if (st) out.push({ id: u.cardId, level: u.level, st })
  }
  for (const [id, level] of Object.entries(u.gearLevels ?? {})) {
    const st = clashEvolutionStage(id, level)
    if (st) out.push({ id, level, st })
    const rule = clashGearStage(id, level)
    if (rule) out.push({ id, level, st: rule })
  }
  return out
}
/** The tap a fighter can use now, from its own stage or its gear. */
export function clashTapStage(u: ClashUnit): EvoStage | undefined {
  return evoStages(u).find(({ st }) =>
    st.abilities.some((ability) => ability.when === 'tap'),
  )?.st
}
function evoStatics(u: ClashUnit): EvoStatic[] {
  return evoStages(u).flatMap(({ st }) => (st.static ? [st.static] : []))
}
/** A fused form is one fighter: a multi-target effect touches it once. */
function evoScope(s: ClashState, ctx: EvoContext, to: EvoScope): ClashUnit[] {
  const seen = new Set<number>()
  return evoScopeSegments(s, ctx, to).filter((u) => {
    if (u.fusion === undefined) return true
    if (seen.has(u.fusion)) return false
    seen.add(u.fusion)
    return true
  })
}
function evoScopeSegments(
  s: ClashState,
  ctx: EvoContext,
  to: EvoScope,
): ClashUnit[] {
  const foe = opponent(ctx.side)
  const alive = (u: ClashUnit) => u.hp > 0
  const mine = s.units.filter((u) => u.side === ctx.side && alive(u))
  const theirs = s.units.filter((u) => u.side === foe && alive(u))
  const near = (u: ClashUnit) => Math.abs(u.lane - ctx.lane) === 1
  switch (to) {
    case 'self':
      return ctx.self && alive(ctx.self) && s.units.includes(ctx.self)
        ? [ctx.self]
        : []
    case 'target':
      return ctx.target && alive(ctx.target) && s.units.includes(ctx.target)
        ? [ctx.target]
        : []
    case 'across': {
      const u = unitAt(s, foe, ctx.lane)
      return u && alive(u) ? [u] : []
    }
    case 'adjacentAllies':
      return mine.filter(near)
    case 'allies':
      return mine
    case 'otherAllies':
      return mine.filter((u) => u !== ctx.self)
    case 'kin':
      return mine.filter((u) => u !== ctx.self && u.cardId === ctx.cardId)
    case 'adjacentFoes':
      return theirs.filter(near)
    case 'laneFoes':
      return theirs.filter((u) => Math.abs(u.lane - ctx.lane) <= 1)
    case 'allFoes':
      return theirs
    case 'randomFoe':
      return theirs.length
        ? [theirs[Math.floor(random(s) * theirs.length)]!]
        : []
    case 'weakestFoe':
      return theirs.length
        ? [[...theirs].sort((a, b) => a.hp - b.hp || a.lane - b.lane)[0]!]
        : []
    case 'strongestFoe':
      return theirs.length
        ? [
            [...theirs].sort(
              (a, b) => clashPower(s, b) - clashPower(s, a) || a.lane - b.lane,
            )[0]!,
          ]
        : []
    case 'woundedAllies':
      return mine.filter((u) => u.hp < u.maxHp)
    case 'healthyAllies':
      return mine.filter((u) => u.hp >= u.maxHp)
    case 'woundedAlly': {
      const hurt = mine
        .filter((u) => u.hp < u.maxHp)
        .sort((a, b) => b.maxHp - b.hp - (a.maxHp - a.hp) || a.lane - b.lane)
      return hurt.slice(0, 1)
    }
  }
}
/**
 * Bloodfairy charm (Silas, 2026-12-01 PT: "bring them stunned with 0 attack
 * in an empty lane on bloodsprites side, to reflect being enamored"). The
 * fighter keeps its life, level and gear; its card goes home when it leaves.
 */
function charmUnit(
  s: ClashState,
  ctx: EvoContext,
  u: ClashUnit,
  maxLife?: number,
): void {
  if (u.side === ctx.side || u.hp <= 0 || !s.units.includes(u)) return
  if (u.fusion !== undefined) return
  if (maxLife !== undefined && u.hp > maxLife) return
  const lane = nearestFreeAlley(s, ctx.side, u.lane)
  if (lane < 0) return
  u.owner ??= u.side
  if (u.owner === ctx.side) u.owner = undefined
  u.side = ctx.side
  u.lane = lane
  u.enamored = true
  u.rooted = true
  u.surge = 0
  u.fresh = true
  note(
    s,
    nameOf(u) + ' is enamored and crosses to alley ' + (lane + 1) + '!',
    'play',
    lane,
  )
  const trap = arrivalTrap(s, opponent(ctx.side), lane)
  if (trap) springTrap(s, trap, u)
}
/** Drop a fighter one level: the stats and stage of the level it loses go. */
/** Drops a fighter one level; true when a level was actually taken. */
function devolveUnit(s: ClashState, u: ClashUnit): boolean {
  if (u.level <= 1 || u.hp <= 0 || u.fusion !== undefined) return false
  const card = cardById(u.cardId)
  const before = clashBalance(card, u.level, s.balanceVersion ?? 1)
  const after = clashBalance(card, u.level - 1, s.balanceVersion ?? 1)
  u.level -= 1
  u.attack = clamp(u.attack - (before.attack - after.attack), 0, 12)
  u.maxHp = Math.max(1, u.maxHp - (before.hp - after.hp))
  u.hp = clamp(u.hp, 1, u.maxHp)
  u.evoChoice = undefined
  note(s, nameOf(u) + ' devolves to level ' + u.level + '.', 'play', u.lane)
  return true
}
/** One fighter, counting every segment of a fused form. */
function sameFighter(u: ClashUnit, v: ClashUnit): boolean {
  return v === u || (u.fusion !== undefined && v.fusion === u.fusion)
}
/** The cards a fighter returns when it leaves without dying. */
function fighterCards(s: ClashState, u: ClashUnit): string[] {
  if (u.fusion === undefined) return u.token ? [] : [u.cardId]
  return s.units.find((v) => v.uid === u.fusion)?.fusedFrom ?? []
}
/**
 * Fused forms share one life pool (fusionCards.ts). Damage and healing land
 * on whichever segment they hit; this folds every segment's change into the
 * pool and writes the pool back to all of them.
 */
function syncFusions(s: ClashState): void {
  const groups = new Map<number, ClashUnit[]>()
  for (const u of s.units)
    if (u.fusion !== undefined)
      groups.set(u.fusion, [...(groups.get(u.fusion) ?? []), u])
  for (const segments of groups.values()) {
    const pool = segments[0]!.fusionPool ?? segments[0]!.hp
    const change = segments.reduce((sum, u) => sum + (u.hp - pool), 0)
    const next = Math.min(segments[0]!.maxHp, pool + change)
    // One stun stops every segment's strike.
    const rooted = segments.some((u) => u.rooted)
    for (const u of segments) {
      u.hp = next
      u.fusionPool = next
      u.rooted = rooted
    }
  }
}
/** When every part of a recipe stands side by side, the parts fuse. */
function fuseCheck(s: ClashState, side: Side): void {
  for (const recipe of FUSION_RECIPES) {
    const parts = recipe.parts.map((id) =>
      s.units.find(
        (u) =>
          u.side === side &&
          u.cardId === id &&
          !u.token &&
          !u.owner &&
          u.fusion === undefined &&
          u.hp > 0,
      ),
    )
    if (parts.some((part) => !part)) continue
    const found = (parts as ClashUnit[]).sort((a, b) => a.lane - b.lane)
    if (found.some((part, i) => i > 0 && part.lane !== found[i - 1]!.lane + 1))
      continue
    const level = Math.min(...found.map((part) => part.level))
    const form = cardById(recipe.form)
    const pool =
      found.reduce((sum, part) => sum + Math.max(1, part.hp), 0) +
      recipe.bonusLife[level - 1]!
    const anchor = s.nextUid
    s.units = s.units.filter((u) => !found.includes(u))
    for (const part of found)
      s.units.push({
        uid: s.nextUid++,
        cardId: recipe.form,
        side,
        lane: part.lane,
        hp: pool,
        maxHp: pool,
        attack: recipe.attack[level - 1]!,
        armor: clamp(form.armor ?? 0, 0, 3),
        keywords: [...(form.keywords ?? [])],
        surge: 0,
        rooted: false,
        ambushUsed: part.ambushUsed,
        attacked: part.attacked,
        fresh: part.fresh,
        gear: [],
        level,
        fusion: anchor,
        fusionPool: pool,
        ...(part === found[0] ? { fusedFrom: found.map((f) => f.cardId) } : {}),
      })
    evolutionMoment(
      s,
      recipe.form,
      side,
      found[0]!.lane,
      form.name + ' assembles across ' + found.length + ' alleys!',
      'summon',
    )
    const head = s.units.find((u) => u.uid === anchor)!
    unitEvo(s, head, 'enter')
    casualties(s)
  }
}
/** The CPU builds toward a fusion: a part placed beside a sibling scores,
 * and the play that completes a recipe scores big. */
function cpuFusionBonus(
  s: ClashState,
  side: Side,
  id: string,
  lane: number,
): number {
  const recipe = fusionRecipeOf(id)
  if (!recipe) return 0
  const mine = s.units.filter(
    (u) =>
      u.side === side &&
      u.fusion === undefined &&
      recipe.parts.includes(u.cardId) &&
      u.cardId !== id,
  )
  const lanes = new Set([lane, ...mine.map((u) => u.lane)])
  const present = new Set(mine.map((u) => u.cardId)).size + 1
  const contiguous =
    lanes.size === present &&
    Math.max(...lanes) - Math.min(...lanes) === lanes.size - 1
  if (present === recipe.parts.length && contiguous) return 12
  const beside = mine.some((u) => Math.abs(u.lane - lane) === 1)
  return beside ? 1.5 * present : 0
}
/** Raise a fighter one level now: the inverse of devolveUnit. */
function levelUpUnit(s: ClashState, u: ClashUnit): void {
  if (u.level >= CLASH_MAX_LEVEL || u.hp <= 0 || u.token) return
  if (CLASH_NEVER_UPGRADES.has(u.cardId)) return
  if (u.fusion !== undefined) return
  const card = cardById(u.cardId)
  const before = clashBalance(card, u.level, s.balanceVersion ?? 1)
  const after = clashBalance(card, u.level + 1, s.balanceVersion ?? 1)
  u.level += 1
  u.attack = clamp(u.attack + (after.attack - before.attack), 0, 20)
  const gain = Math.max(0, after.hp - before.hp)
  u.maxHp += gain
  u.hp += gain
  note(s, nameOf(u) + ' rises to level ' + u.level + '!', 'play', u.lane)
}
function evoAct(s: ClashState, ctx: EvoContext, a: EvoAction): void {
  const foe = opponent(ctx.side)
  switch (a.do) {
    case 'levelUp':
      for (const u of evoScope(s, ctx, a.to)) levelUpUnit(s, u)
      return
    case 'bounce':
      for (const u of evoScope(s, ctx, a.to)) {
        if (u.side === ctx.side || !s.units.includes(u)) continue
        const cards = fighterCards(s, u)
        s.units = s.units.filter((v) => !sameFighter(u, v))
        s.decks[u.owner ?? u.side].unshift(...cards)
        note(
          s,
          nameOf(u) + ' is sent packing to the top of its deck!',
          'play',
          u.lane,
        )
      }
      return
    case 'countdown': {
      const u = ctx.self
      if (!u) return
      const counters = (u.counters ??= {})
      const now = (counters[ctx.cardId] ?? 0) + 1
      if (now < a.n) {
        counters[ctx.cardId] = now
        note(
          s,
          nameOf(u) + ' counts down: ' + now + '/' + a.n + '.',
          'play',
          u.lane,
        )
        return
      }
      counters[ctx.cardId] = 0
      for (const next of a.then) evoAct(s, ctx, next)
      return
    }
    case 'damage':
      for (const u of evoScope(s, ctx, a.to)) damage(u, a.n, a.pierce ? 9 : 0)
      return
    case 'execute':
      for (const u of evoScope(s, ctx, a.to))
        if (u.side === foe && u.hp < u.maxHp && u.hp <= a.threshold && !u.token)
          u.hp = 0
      return
    case 'discard': {
      const hand = s.hands[ctx.side]
      for (let i = 0; i < a.n && hand.length; i++) {
        const worth = (id: string) => clashCardWorth(cardById(id))
        let pick = 0
        for (let j = 1; j < hand.length; j++)
          if (worth(hand[j]!) < worth(hand[pick]!)) pick = j
        const [gone] = hand.splice(pick, 1)
        s.discards[ctx.side].push(gone!)
        note(
          s,
          cardById(gone!).name + ' goes to the discard pile.',
          'play',
          ctx.lane,
        )
      }
      if (a.upgrade) evoAct(s, ctx, { do: 'promote', zone: 'hand' })
      return
    }
    case 'lay': {
      const lane = clashLayLane(s, ctx.side, ctx.aim)
      if (lane < 0) return
      s.traps.push({
        side: ctx.side,
        lane,
        cardId: ctx.cardId,
        level: ctx.level,
        token: true,
        damage: a.n,
      })
      note(
        s,
        cardById(ctx.cardId).name +
          ' strings a ' +
          a.n +
          '-damage tripwire across alley ' +
          (lane + 1) +
          '.',
        'trap',
        lane,
      )
      return
    }
    case 'promote': {
      const cards =
        s[
          a.zone === 'hand' ? 'hands' : a.zone === 'deck' ? 'decks' : 'discards'
        ][ctx.side]
      if (a.zone === 'discard' && a.stay) {
        const raised = [...new Set(cards)]
          .filter(
            (id) =>
              id !== ctx.cardId &&
              !CLASH_NEVER_UPGRADES.has(id) &&
              clashLevel(s, ctx.side, id) < CLASH_MAX_LEVEL,
          )
          .sort(
            (left, right) =>
              clashLevel(s, ctx.side, left) - clashLevel(s, ctx.side, right) ||
              left.localeCompare(right),
          )
          .slice(0, a.stay)
        for (const id of raised)
          s.levels[ctx.side][id] = clashLevel(s, ctx.side, id) + 1
        if (raised.length)
          note(
            s,
            raised
              .map(
                (id) =>
                  cardById(id).name + ' (L' + clashLevel(s, ctx.side, id) + ')',
              )
              .join(', ') + ' level up in the discard pile.',
            'play',
            ctx.lane,
          )
        return
      }
      const target = [...cards]
        .filter(
          (id) =>
            id !== ctx.cardId &&
            !CLASH_NEVER_UPGRADES.has(id) &&
            clashLevel(s, ctx.side, id) < CLASH_MAX_LEVEL,
        )
        .sort(
          (left, right) =>
            clashLevel(s, ctx.side, left) - clashLevel(s, ctx.side, right) ||
            left.localeCompare(right),
        )[0]
      if (!target) return
      const next = clashLevel(s, ctx.side, target) + 1
      s.levels[ctx.side][target] = next
      if (a.zone === 'discard') {
        cards.splice(cards.indexOf(target), 1)
        s.hands[ctx.side].push(target)
      }
      note(
        s,
        cardById(target).name +
          (a.zone === 'discard'
            ? ' climbs out of the discard at level '
            : ' is promoted to level ') +
          next +
          '!',
        'play',
        ctx.lane,
      )
      return
    }
    case 'charm':
      for (const u of evoScope(s, ctx, a.to)) charmUnit(s, ctx, u, a.maxLife)
      return
    case 'trash': {
      const whose = a.whose === 'own' ? ctx.side : foe
      const gone = s.decks[whose].splice(0, Math.max(0, a.n))
      if (!gone.length) return
      ;(s.trashed ??= { player: [], enemy: [] })[whose].push(...gone)
      note(
        s,
        (whose === ctx.side ? 'Your' : 'The rival') +
          ' deck loses ' +
          gone.map((id) => cardById(id).name).join(', ') +
          '.',
        'play',
        ctx.lane,
      )
      return
    }
    case 'duplicate': {
      // The copy goes to the card's owner, even when a charmed copy falls.
      const owner = ctx.self?.owner ?? ctx.self?.side ?? ctx.side
      const deck = s.decks[owner]
      // Every copy in the match counts: deck, hand, discard, the board and
      // the copy now falling (counted twice at worst, which keeps the cap safe).
      const copies =
        [...deck, ...s.hands[owner], ...s.discards[owner]].filter(
          (id) => id === ctx.cardId,
        ).length +
        s.units.filter(
          (u) =>
            !u.token &&
            (u.owner ?? u.side) === owner &&
            u.cardId === ctx.cardId,
        ).length +
        // A falling copy has left the board but not yet reached the discard.
        (ctx.self && !s.units.includes(ctx.self) ? 1 : 0)
      if (copies >= a.max) return
      if (a.bottom) deck.push(ctx.cardId)
      else deck.splice(Math.floor(random(s) * (deck.length + 1)), 0, ctx.cardId)
      note(
        s,
        cardById(ctx.cardId).name + ' slips a copy of itself into your deck.',
        'play',
        ctx.lane,
      )
      return
    }
    case 'cull': {
      const whose = a.whose === 'own' ? ctx.side : foe
      const deck = s.hands[whose]
      if (!deck.length) return
      const worth = (id: string) => clashCardWorth(cardById(id))
      let pick = 0
      for (let i = 1; i < deck.length; i++) {
        const better = worth(deck[i]!) - worth(deck[pick]!)
        if (a.whose === 'own' ? better < 0 : better > 0) pick = i
      }
      const [gone] = deck.splice(pick, 1)
      ;(s.trashed ??= { player: [], enemy: [] })[whose].push(gone!)
      note(
        s,
        cardById(gone!).name +
          (whose === ctx.side
            ? ' is paid off and leaves your hand for the match.'
            : " is bribed out of the rival's hand for the match."),
        'play',
        ctx.lane,
      )
      return
    }
    case 'handSize': {
      const whose = a.whose === 'own' ? ctx.side : foe
      const bonus = (s.handBonus ??= { player: 0, enemy: 0 })
      bonus[whose] = clamp(
        bonus[whose] + a.n,
        3 - CLASH_HAND_SIZE,
        8 - CLASH_HAND_SIZE,
      )
      return
    }
    case 'banish':
      for (const u of evoScope(s, ctx, a.to)) {
        if (!s.units.includes(u)) continue
        const cards = fighterCards(s, u)
        s.units = s.units.filter((v) => !sameFighter(u, v))
        ;(s.trashed ??= { player: [], enemy: [] })[u.owner ?? u.side].push(
          ...cards,
        )
        note(s, nameOf(u) + ' is banished from the city!', 'death', u.lane)
      }
      return
    case 'devolve':
      for (const u of evoScope(s, ctx, a.to)) devolveUnit(s, u)
      return
    case 'steal': {
      const me = ctx.self
      for (const u of evoScope(s, ctx, a.to)) {
        if (u.side === ctx.side || !devolveUnit(s, u)) continue
        if (!me || me.hp <= 0 || !s.units.includes(me)) continue
        me.attack = clamp(me.attack + a.power, 0, Math.max(12, me.attack))
        me.maxHp += a.life
        me.hp += a.life
        note(
          s,
          nameOf(me) +
            ' keeps the stolen level: +' +
            a.power +
            ' power, +' +
            a.life +
            ' life.',
          'play',
          me.lane,
        )
      }
      return
    }
    case 'heal':
      for (const u of evoScope(s, ctx, a.to))
        u.hp = Math.min(u.maxHp, u.hp + a.n)
      return
    case 'power':
      for (const u of evoScope(s, ctx, a.to))
        if (a.lasting)
          u.attack = clamp(
            u.attack + a.n,
            0,
            a.uncapped ? CLASH_GROW_CAP : Math.max(12, u.attack),
          )
        else u.surge += a.n
      return
    case 'life':
      for (const u of evoScope(s, ctx, a.to)) {
        u.maxHp += a.n
        u.hp += a.n
      }
      return
    case 'armor':
      for (const u of evoScope(s, ctx, a.to))
        u.armor = clamp(u.armor + a.n, 0, 3)
      return
    case 'guard':
      for (const u of evoScope(s, ctx, a.to)) u.guard = (u.guard ?? 0) + a.n
      return
    case 'stun':
      for (const u of evoScope(s, ctx, a.to)) stun(u)
      return
    case 'cleanse':
      for (const u of evoScope(s, ctx, a.to)) {
        u.rooted = false
        u.silenced = false
        u.stunHold = 0
      }
      return
    case 'grant':
      for (const u of evoScope(s, ctx, a.to))
        if (!u.keywords.includes(a.keyword)) u.keywords.push(a.keyword)
      return
    case 'summon': {
      const lanes =
        a.where === 'neighbors'
          ? [ctx.lane - 1, ctx.lane + 1]
          : a.where === 'everyEmpty'
            ? Array.from({ length: CLASH_LANES }, (_, lane) => lane)
            : [nearestFreeAlley(s, ctx.side, ctx.lane)]
      for (const lane of lanes)
        if (inside(lane) && !unitAt(s, ctx.side, lane))
          summonEcho(s, ctx.side, ctx.cardId, lane, a.hp, a.attack, a.keywords)
      return
    }
    case 'boss':
      s.boss[foe] -= a.n
      return
    case 'mend':
      s.boss[ctx.side] = Math.min(
        clashBossCap(s, ctx.side),
        s.boss[ctx.side] + a.n,
      )
      return
    case 'draw':
      // Exactly n more cards, whatever the hand size (never a refill). Off
      // the side's own play phase, the cards wait for its next turn.
      if (s.active === ctx.side && s.phase === 'play')
        draw(
          s,
          ctx.side,
          s.hands[ctx.side].length + a.n - clashHandLimit(s, ctx.side),
        )
      else (s.pendingDraw ??= { player: 0, enemy: 0 })[ctx.side] += a.n
      return
    case 'chance':
      if (random(s) * 100 < a.p) for (const x of a.then) evoAct(s, ctx, x)
      return
    case 'if':
      if (evoCondition(s, ctx, a.cond))
        for (const x of a.then) evoAct(s, ctx, x)
      return
    case 'revive': {
      const ledger = s.fallen?.[ctx.side] ?? []
      const free = nearestFreeAlley(s, ctx.side, ctx.lane)
      if (ledger.length && free >= 0) {
        const fallen = ledger.pop()!
        summonEcho(s, ctx.side, fallen, free, a.hp, a.attack)
      }
      return
    }
    case 'shift': {
      const mover = a.to === 'self' ? ctx.self : ctx.target
      if (
        !mover ||
        mover.fusion !== undefined ||
        mover.side !== ctx.side ||
        mover.rooted ||
        mover.hp <= 0 ||
        !s.units.includes(mover)
      )
        return
      const candidates = [mover.lane - 1, mover.lane + 1].filter(
        (lane) =>
          inside(lane) &&
          !unitAt(s, mover.side, lane) &&
          (a.where === 'free' ||
            (a.where === 'safe'
              ? !unitAt(s, foe, lane)
              : !!unitAt(s, foe, lane))),
      )
      const destination = candidates[0]
      if (destination === undefined) return
      mover.lane = destination
      note(
        s,
        nameOf(mover) + ' slips into alley ' + (destination + 1) + '.',
        'play',
        destination,
      )
      const hazard = arrivalTrap(s, foe, destination)
      if (hazard) {
        springTrap(s, hazard, mover)
        casualties(s)
      }
      return
    }
    case 'retreat': {
      const u = ctx.self
      if (!u || u.token || u.fusion !== undefined || !s.units.includes(u))
        return
      s.units = s.units.filter((v) => v !== u)
      s.decks[u.owner ?? u.side].unshift(u.cardId)
      note(s, nameOf(u) + ' vanishes over the rooftops.', 'play', u.lane)
      return
    }
    case 'duel': {
      const u = ctx.self
      if (!u || u.hp <= 0) return
      for (const foe of evoScope(s, ctx, a.to)) {
        const back = foe.rooted ? 0 : clashPower(s, foe)
        damage(foe, clashPower(s, u), has(u, 'pierce') ? 1 : 0)
        damage(u, back, has(foe, 'pierce') ? 1 : 0)
        note(s, nameOf(u) + ' hunts ' + nameOf(foe) + '!', 'clash', foe.lane)
      }
      return
    }
    case 'rescue':
      for (const u of evoScope(s, ctx, a.to)) u.lastChance = ctx.cardId
      return
    case 'rearm':
      if (ctx.trap && !ctx.trap.token)
        s.traps.push({ ...ctx.trap, token: true })
      return
    case 'push':
      for (const u of evoScope(s, ctx, a.to)) {
        if (u.side === ctx.side || u.hp <= 0 || u.fusion !== undefined) continue
        const open = [u.lane - 1, u.lane + 1].filter(
          (lane) => inside(lane) && !unitAt(s, u.side, lane),
        )
        const destination =
          open.find((lane) => unitAt(s, ctx.side, lane)) ?? open[0]
        if (destination === undefined) continue
        u.lane = destination
        note(
          s,
          nameOf(u) + ' is shoved into alley ' + (destination + 1) + '!',
          'trap',
          destination,
        )
        const hazard = arrivalTrap(s, ctx.side, destination)
        if (hazard) springTrap(s, hazard, u)
      }
      return
    case 'pounce': {
      const u = ctx.self
      if (u && u.hp > 0) s.boss[foe] -= clashPower(s, u)
      return
    }
  }
}
/**
 * Run evolution actions for `side` from `lane` outside any card play: the
 * contract tests use it to pin each action's behavior, and later powers or
 * bout terms can reuse it. Never recorded as a command, so it must not be
 * used for anything a replay has to reproduce.
 */
export function clashApplyActions(
  input: ClashState,
  side: Side,
  lane: number,
  actions: readonly EvoAction[],
  options: { cardId?: string; level?: number; targetUid?: number } = {},
): ClashState {
  const s = structuredClone(input)
  const target = s.units.find((u) => u.uid === options.targetUid)
  const ctx: EvoContext = {
    side,
    lane,
    cardId: options.cardId ?? '',
    level: options.level ?? 1,
    self: unitAt(s, side, lane),
    ...(target ? { target } : {}),
  }
  for (const action of actions) evoAct(s, ctx, action)
  casualties(s)
  checkWinner(s)
  return s
}
function evoCondition(
  s: ClashState,
  ctx: EvoContext,
  cond: EvoCondition,
): boolean {
  switch (cond) {
    case 'acrossEmpty':
      return !unitAt(s, opponent(ctx.side), ctx.lane)
    case 'allyFell':
      return (s.fallen?.[ctx.side]?.length ?? 0) > 0
    case 'targetHeavy':
      return !!ctx.target && clashPlayCost(cardById(ctx.target.cardId)) === 2
    case 'crowd':
      return (
        s.units.filter((u) => u.side === ctx.side && u !== ctx.self && u.hp > 0)
          .length >= 2
      )
    case 'foesPresent':
      return s.units.some((u) => u.side !== ctx.side && u.hp > 0)
    case 'noFoes':
      return !s.units.some((u) => u.side !== ctx.side && u.hp > 0)
    case 'crewWhole':
      return (
        s.units.filter((u) => u.side === ctx.side && u.hp > 0 && u.hp < u.maxHp)
          .length < 2
      )
  }
}
function evoMomentEffect(
  a: EvoAction | undefined,
): ClashEvolutionMoment['effect'] {
  switch (a?.do) {
    case 'summon':
      return 'summon'
    case 'heal':
    case 'mend':
    case 'life':
    case 'cleanse':
      return 'heal'
    case 'damage':
    case 'boss':
      return 'blast'
    case 'power':
      return 'strike'
    case 'chance':
    case 'if':
      return evoMomentEffect(a.then[0])
    case 'revive':
      return 'summon'
    case 'rescue':
      return 'heal'
    case 'duel':
    case 'pounce':
      return 'strike'
    default:
      return 'control'
  }
}
/** Run one stage's abilities for a trigger. Level threes always announce
 * themselves with an evolution moment (the cinematic layer reads it). */
function runEvoStage(
  s: ClashState,
  st: EvoStage,
  when: EvoTrigger,
  ctx: EvoContext,
): void {
  let first: EvoAction | undefined
  st.abilities.forEach((ab, i) => {
    if (ab.when !== when) return
    if (ab.once && ctx.self) {
      const key = ctx.cardId + ':' + ctx.level + ':' + i
      if (ctx.self.evoUsed?.includes(key)) return
      ;(ctx.self.evoUsed ??= []).push(key)
    }
    first ??= ab.do[0]
    for (const a of ab.do) evoAct(s, ctx, a)
  })
  if (!first) return
  const name = cardById(ctx.cardId).name
  if (ctx.level >= 3)
    evolutionMoment(
      s,
      ctx.cardId,
      ctx.side,
      ctx.lane,
      name + ': ' + st.title + '!',
      evoMomentEffect(first),
    )
  else note(s, name + ' · ' + st.title, 'play', ctx.lane)
}
/** Fire every stage a fighter carries for `when`. */
function unitEvo(
  s: ClashState,
  u: ClashUnit,
  when: EvoTrigger,
  target?: ClashUnit,
  aim?: number,
): void {
  for (const { id, level, st } of evoStages(u))
    runEvoStage(s, st, when, {
      side: u.side,
      lane: u.lane,
      cardId: id,
      level,
      self: u,
      target,
      ...(aim === undefined ? {} : { aim }),
    })
}

/**
 * PROWL (Silas, 2026-12-01 PT: "Mobility is negligible currently, it would
 * be a natural flavor addition to catgirls"). Once on each of its side's
 * turns, during the play phase and before it has struck or tapped, a prowler
 * may step into an adjacent empty friendly alley. Moving spends no card play.
 */
export function canClashMove(
  s: ClashState,
  side: Side,
  uid: number,
  lane: number,
): boolean {
  if (s.victor || s.active !== side || s.phase !== 'play') return false
  const unit = s.units.find((u) => u.uid === uid && u.side === side)
  return (
    !!unit &&
    unit.hp > 0 &&
    unit.fusion === undefined &&
    has(unit, 'prowl') &&
    !unit.rooted &&
    !unit.attacked &&
    unit.prowledRound !== s.round &&
    inside(lane) &&
    Math.abs(lane - unit.lane) === 1 &&
    !unitAt(s, side, lane)
  )
}
export function moveClash(
  input: ClashState,
  side: Side,
  uid: number,
  lane: number,
): ClashState {
  if (!canClashMove(input, side, uid, lane)) return input
  const s = structuredClone(input)
  const unit = s.units.find((u) => u.uid === uid && u.side === side)!
  unit.lane = lane
  unit.prowledRound = s.round
  note(s, nameOf(unit) + ' prowls into alley ' + (lane + 1) + '.', 'play', lane)
  const hazard = arrivalTrap(s, opponent(side), lane)
  if (hazard) springTrap(s, hazard, unit)
  casualties(s)
  fuseCheck(s, side)
  checkWinner(s)
  s.commands.push({ t: 'move', side, uid, lane })
  return s
}
/**
 * The alley a 'lay' tap strings its tripwire across: the chosen one when it
 * is free of your traps, else the CPU's pick: an empty alley a rival will
 * strike into, then any empty alley, then any alley without your trap.
 */
function clashLayLane(s: ClashState, side: Side, aim?: number): number {
  const open = Array.from({ length: CLASH_LANES }, (_, lane) => lane).filter(
    (lane) => !s.traps.some((t) => t.side === side && t.lane === lane),
  )
  if (aim !== undefined) return open.includes(aim) ? aim : -1
  const foe = opponent(side)
  return (
    open.find((lane) => !unitAt(s, side, lane) && !!unitAt(s, foe, lane)) ??
    open.find((lane) => !unitAt(s, side, lane)) ??
    open[0] ??
    -1
  )
}
/** Whether a fighter's tap is aimed at an alley (it sets a tripwire). */
function tapIsAimed(u: ClashUnit): boolean {
  return evoStages(u).some(({ st }) =>
    st.abilities.some(
      (ability) =>
        ability.when === 'tap' && ability.do.some((a) => a.do === 'lay'),
    ),
  )
}
/**
 * The alleys an aimed tap may target right now ([] for an ordinary tap, or
 * when the fighter cannot tap). Catnip Tripwire, card review #1389: "sets a
 * 2/4/6 damage trap each round in a chosen lane".
 */
export function clashTapLanes(
  s: ClashState,
  side: Side,
  uid: number,
): number[] {
  const unit = s.units.find((u) => u.uid === uid && u.side === side)
  if (!unit || !tapIsAimed(unit) || !canClashActivate(s, side, uid)) return []
  return Array.from({ length: CLASH_LANES }, (_, lane) => lane).filter(
    (lane) => !s.traps.some((t) => t.side === side && t.lane === lane),
  )
}
/** A tap is an alternative to attacking, never an extra free fighter effect. */
export function canClashActivate(
  s: ClashState,
  side: Side,
  uid: number,
  lane?: number,
): boolean {
  if (s.victor || s.active !== side || s.phase !== 'play') return false
  const unit = s.units.find((u) => u.uid === uid && u.side === side)
  if (
    !unit ||
    unit.token ||
    unit.hp <= 0 ||
    unit.fresh ||
    unit.rooted ||
    unit.attacked ||
    unit.activatedRound === s.round
  )
    return false
  if (
    lane !== undefined &&
    (!inside(lane) ||
      !tapIsAimed(unit) ||
      s.traps.some((t) => t.side === side && t.lane === lane))
  )
    return false
  return evoStages(unit).some(({ st }) =>
    st.abilities.some((ability) => ability.when === 'tap'),
  )
}

/** Replayed by the same pure command engine as plays, powers and strikes. */
export function activateClash(
  input: ClashState,
  side: Side,
  uid: number,
  lane?: number,
): ClashState {
  if (!canClashActivate(input, side, uid, lane)) return input
  const s = structuredClone(input)
  const unit = s.units.find((u) => u.uid === uid && u.side === side)!
  unit.attacked = true
  unit.activatedRound = s.round
  note(s, nameOf(unit) + ' taps instead of attacking.', 'play', unit.lane)
  unitEvo(s, unit, 'tap', undefined, lane)
  casualties(s)
  checkWinner(s)
  s.commands.push(
    lane === undefined
      ? { t: 'activate', side, uid }
      : { t: 'activate', side, uid, lane },
  )
  return s
}

function casualties(s: ClashState): void {
  syncFusions(s)
  // A rescue must happen before the death ledger, explosion, and discard.
  // No fighter can be rescued twice by the same collar or grandmother.
  for (const endangered of s.units.filter((u) => u.hp <= 0)) {
    if (endangered.lastChance) {
      const source = endangered.lastChance
      endangered.lastChance = undefined
      endangered.hp = 1
      evolutionMoment(
        s,
        source,
        endangered.side,
        endangered.lane,
        nameOf(endangered) +
          (source === 's1-nine-lives'
            ? ' spends a spare life. No refunds!'
            : ' survives at 1 life: ' + cardById(source).name + '!'),
        'heal',
      )
      continue
    }
    if (endangered.ninthLife) {
      const level = endangered.ninthLife
      endangered.ninthLife = undefined
      endangered.hp =
        level === 3 ? Math.max(1, Math.ceil(endangered.maxHp / 2)) : 1
      if (level === 3)
        endangered.attack = clamp(
          endangered.attack + 2,
          0,
          Math.max(10, endangered.attack),
        )
      evolutionMoment(
        s,
        'ninthlife',
        endangered.side,
        endangered.lane,
        'The Ninth Life Collar rings and pulls ' +
          nameOf(endangered) +
          ' back from a fatal hit!',
        'heal',
      )
      continue
    }
    const grandma = s.units.find(
      (u) =>
        u.side === endangered.side &&
        u.uid !== endangered.uid &&
        u.hp > 0 &&
        u.level === 3 &&
        u.cardId === 'merc-clock-grandma' &&
        !u.grandmaSaveUsed &&
        Math.abs(u.lane - endangered.lane) === 1,
    )
    if (grandma) {
      grandma.grandmaSaveUsed = true
      endangered.hp = 1
      evolutionMoment(
        s,
        'merc-clock-grandma',
        grandma.side,
        grandma.lane,
        'Clockwork Grandmother rewinds one fatal blow!',
        'heal',
      )
    }
  }
  syncFusions(s)
  const fallen = s.units.filter((u) => u.hp <= 0)
  s.units = s.units.filter((u) => u.hp > 0)
  for (const u of fallen) {
    // A fused form falls once: its anchor speaks for every segment.
    if (u.fusion !== undefined && u.fusion !== u.uid) continue
    unitEvo(s, u, 'death')
    relayGear(s, u)
    if (u.fusedFrom) {
      const home = u.owner ?? u.side
      s.discards[home].push(...u.fusedFrom)
      ;(s.fallen ??= { player: [], enemy: [] })[home].push(...u.fusedFrom)
    } else if (!u.token) {
      const home = u.owner ?? u.side
      s.discards[home].push(u.cardId)
      ;(s.fallen ??= { player: [], enemy: [] })[home].push(u.cardId)
    }
    // Glitter Rat (Silas, 2026-12-01 PT: "Maybe any rat death, so it at
    // least gets plus one? No max limit"): every rat that falls, on either
    // side, adds +1 attack to Glitter Rats on the board and to later copies.
    if (!u.token && clashIsRat(u.cardId)) {
      for (const side of ['player', 'enemy'] as const)
        s.deathMarks[side].rat = (s.deathMarks[side].rat ?? 0) + 1
      for (const rat of s.units.filter((v) => v.cardId === 'rat' && !v.token))
        rat.attack = Math.min(CLASH_RAT_ATTACK_CAP, rat.attack + 1)
    }
    if (u.cardId === 'rat' && !u.token) {
      if (u.level === 3) {
        for (const nearby of s.units.filter(
          (v) => v.side !== u.side && Math.abs(v.lane - u.lane) === 1,
        ))
          damage(nearby, 2)
      }
    }
    for (const collector of s.units.filter(
      (v) => v.side !== u.side && v.cardId === 'collector' && v.level >= 2,
    )) {
      // Tithe-Bell Ringer (t-087): "No max 10."
      collector.attack += 1
      if (collector.level === 3)
        collector.hp = Math.min(collector.maxHp, collector.hp + 1)
    }
    // Death is an event with consequences, never a bonus level-up.
    if (u.cardId === 'bomber' && u.level >= 2) {
      for (const rival of s.units.filter(
        (v) =>
          v.side !== u.side &&
          (u.level === 3 || Math.abs(v.lane - u.lane) === 1),
      ))
        damage(rival, 2)
      if (u.level === 3)
        for (const friend of s.units.filter(
          (v) => v.side === u.side && Math.abs(v.lane - u.lane) === 1,
        ))
          damage(friend, 1)
      evolutionMoment(
        s,
        'bomber',
        u.side,
        u.lane,
        'Big Top Detonator detonates across the streets!',
        'blast',
      )
    }
    for (const survivor of s.units.filter((v) => v.side === u.side)) {
      if (survivor.cardId === 'repo' && survivor.level >= 2) {
        survivor.attack = clamp(
          survivor.attack + (survivor.level === 3 ? 2 : 1),
          0,
          10,
        )
        if (survivor.level === 3) {
          s.boss[u.side] = Math.min(clashBossCap(s, u.side), s.boss[u.side] + 1)
          evolutionMoment(
            s,
            'repo',
            u.side,
            survivor.lane,
            'Ossuary Goblin turns a fallen friend into two power and a refund!',
            'strike',
          )
        }
      }
      if (survivor.cardId === 'kaboom' && has(u, 'volatile')) {
        survivor.attack = clamp(
          survivor.attack + KABOOM_FEED[clamp(survivor.level, 1, 3) - 1]!,
          0,
          12,
        )
        evolutionMoment(
          s,
          'kaboom',
          u.side,
          survivor.lane,
          'Jackhammer Kaboom feeds the blast into her drill!',
          'blast',
        )
      }
      if (survivor.cardId === 'merc-discount-angel' && survivor.level >= 2) {
        for (const friend of s.units.filter(
          (v) =>
            v.side === u.side &&
            Math.abs(v.lane - survivor.lane) === 1 &&
            v.hp > 0,
        ))
          friend.hp = Math.min(friend.maxHp, friend.hp + 2)
        if (
          survivor.level === 3 &&
          s.deathMarks[u.side]['angel-rescue-round'] !== s.round
        ) {
          s.deathMarks[u.side]['angel-rescue-round'] = s.round
          const free = nearestFreeAlley(s, u.side, survivor.lane)
          if (free >= 0) {
            summonEcho(s, u.side, u.cardId, free, 2, 1)
            evolutionMoment(
              s,
              'merc-discount-angel',
              u.side,
              survivor.lane,
              'Discount Archangel rescues a fallen fighter!',
              'summon',
            )
          }
        }
      }
    }
    for (const slug of s.units.filter(
      (v) =>
        v.cardId === 'merc-debt-slug' &&
        v.level >= 2 &&
        (v.side === u.side || v.level === 3),
    )) {
      slug.attack = clamp(slug.attack + 1, 0, Math.max(10, slug.attack))
      if (slug.level === 3) {
        slug.maxHp = clamp(slug.maxHp + 1, 1, 22)
        slug.hp = Math.min(slug.maxHp, slug.hp + 1)
        evolutionMoment(
          s,
          'merc-debt-slug',
          slug.side,
          slug.lane,
          'Debt-Eating Slug devours a casualty and grows!',
          'heal',
        )
      }
    }
    note(
      s,
      nameOf(u) + ' falls in alley ' + (u.lane + 1) + '.',
      'death',
      u.lane,
    )
    if (has(u, 'volatile')) {
      const foe = unitAt(s, opponent(u.side), u.lane)
      const ringmaster = s.units.some(
        (v) =>
          v.side === u.side &&
          v.hp > 0 &&
          evoStatics(v).some((r) => r.doubleBurst),
      )
      // Sparkler Corset (t-087): its wearer bursts for at least 2/4/6.
      const vest = u.gearLevels?.fusevest ?? 0
      const burst =
        Math.max(
          clashVolatileBurst(cardById(u.cardId), u.level),
          vest ? CORSET_BURST[clamp(vest, 1, 3) - 1]! : 0,
        ) * (ringmaster ? 2 : 1)
      const shared = clashNoteVolatileShared(u.cardId, u.level)
        ? s.units.filter((v) => v.side !== u.side && v.hp > 0)
        : []
      if (shared.length) for (const v of shared) damage(v, burst)
      else if (foe) damage(foe, burst)
      else s.boss[opponent(u.side)] -= burst
    }
    const vest = u.gearLevels?.fusevest ?? 0
    if (vest >= 2) {
      for (const enemy of s.units.filter(
        (v) =>
          v.side !== u.side && (vest === 3 || Math.abs(v.lane - u.lane) === 1),
      ))
        damage(enemy, 1)
      if (vest === 3)
        for (const friend of s.units.filter(
          (v) => v.side === u.side && Math.abs(v.lane - u.lane) === 1,
        ))
          damage(friend, 1)
      evolutionMoment(
        s,
        'fusevest',
        u.side,
        u.lane,
        'The Sparkler Corset bursts beyond its own lane!',
        'blast',
      )
    }
  }
  if (s.units.some((u) => u.hp <= 0)) casualties(s)
}
/**
 * RELAY gear (t-079) jumps from a fallen wearer to the ally beside it with
 * the most life, so a gear play is not lost with its wearer. The heir gains
 * the gear's own wearer effect at the level it was played; area effects from
 * the original install do not repeat.
 */
function relayGear(s: ClashState, fallen: ClashUnit): void {
  for (const id of fallen.gear) {
    if (!clashGearRule(id)?.relay || (fallen.rig && id === fallen.cardId))
      continue
    const heir = s.units
      .filter(
        (v) =>
          v.side === fallen.side &&
          v.hp > 0 &&
          Math.abs(v.lane - fallen.lane) === 1,
      )
      .sort((a, b) => b.hp - a.hp || a.lane - b.lane)[0]
    if (!heir) continue
    const level = fallen.gearLevels?.[id] ?? 1
    const card = cardById(id)
    const version = s.balanceVersion ?? 1
    if (card.effect === 'armor')
      heir.armor = clamp(heir.armor + clashArmorGain(id, level, version), 0, 3)
    else if (card.effect === 'sharpen' || card.effect === 'boost')
      heir.attack = clamp(
        heir.attack + clashBalance(card, level, version).bonus,
        1,
        10,
      )
    else if (card.effect === 'grant') {
      for (const keyword of card.grants ?? [])
        if (!has(heir, keyword)) heir.keywords.push(keyword)
      heir.attack = clamp(heir.attack + clashGrantPower(level, version), 1, 10)
    }
    for (const keyword of clashGearRule(id)?.grants ?? [])
      if (!has(heir, keyword)) heir.keywords.push(keyword)
    heir.gear.push(id)
    ;(heir.gearLevels ??= {})[id] = level
    note(s, card.name + ' jumps to ' + nameOf(heir) + '!', 'play', heir.lane)
  }
}
function checkWinner(s: ClashState): void {
  if (s.boss.player <= 0 && s.boss.enemy <= 0) s.victor = 'draw'
  else if (s.boss.player <= 0) s.victor = 'enemy'
  else if (s.boss.enemy <= 0) s.victor = 'player'
  if (s.victor)
    note(
      s,
      s.victor === 'draw'
        ? 'Double knockout!'
        : s.victor === 'player'
          ? 'YOU WIN!'
          : 'RIVAL WINS!',
      'turn',
    )
}
export function playClash(
  input: ClashState,
  side: Side,
  id: string,
  lane: number,
  choice?: EvoPick,
): ClashState {
  if (!canClashPlay(input, side, id, lane)) return input
  const s = structuredClone(input)
  const card = cardById(id)
  const level = clashLevel(s, side, id)
  if (level === CLASH_MAX_LEVEL) {
    const counts = (s.levelThreePlays ??= { player: 0, enemy: 0 })
    counts[side]++
  }
  const profile = clashBalance(card, level, s.balanceVersion ?? 1)
  const playSlots = clashEffectivePlayCost(input, side, card)
  // A choose-one level three: only a real alternative is recorded.
  const pick: EvoPick = choice === 1 && clashEvolutionChoice(id, level) ? 1 : 0
  s.hands[side].splice(s.hands[side].indexOf(id), 1)
  const foe = opponent(side)
  if (card.kind === 'creature') {
    const old = unitAt(s, side, lane)
    if (old) {
      if (id === 'broker' && level >= 2) {
        // A real sacrifice: triggers Volatile, Repo, Angel, Slug and Kaboom.
        old.hp = 0
        casualties(s)
      } else {
        s.units = s.units.filter((u) => u.uid !== old.uid)
        // A charmed rival's card goes home, never into this crew's pile.
        if (!old.token) s.discards[old.owner ?? side].push(old.cardId)
      }
      // A death-triggered rescue could have occupied the lane. The broker
      // still buys that slot, but an echo never enters the regular discard.
      const echo = unitAt(s, side, lane)
      if (echo) {
        s.units = s.units.filter((u) => u.uid !== echo.uid)
        if (!echo.token) s.discards[echo.owner ?? side].push(echo.cardId)
      }
      note(s, nameOf(old) + ' makes way for ' + card.name + '.', 'play', lane)
    }
    const unit: ClashUnit = {
      uid: s.nextUid++,
      cardId: id,
      side,
      lane,
      hp: profile.hp,
      maxHp: profile.hp,
      attack: profile.attack,
      armor: profile.armor,
      keywords: [...(card.keywords ?? [])],
      surge: 0,
      rooted: false,
      ambushUsed: false,
      attacked: false,
      fresh: true,
      gear: [],
      level,
      ...(pick ? { evoChoice: 1 as const } : {}),
    }
    if (id === 'rat')
      unit.attack = Math.min(
        CLASH_RAT_ATTACK_CAP,
        unit.attack + (s.deathMarks[side].rat ?? 0),
      )
    if (id === 'lynx' && level >= 2 && !unitAt(s, foe, lane))
      unit.attack = Math.min(Math.max(10, unit.attack), unit.attack + 1)
    if (id === 'broker' && level >= 2 && old) {
      const attackGain = level === 3 ? 3 : 2
      const lifeGain = level === 3 ? 4 : 2
      unit.attack = Math.min(
        Math.max(10, unit.attack),
        unit.attack + attackGain,
      )
      unit.hp += lifeGain
      unit.maxHp += lifeGain
      note(
        s,
        'The Butcher-Priest buys out an ally for a stronger body.',
        'play',
        lane,
      )
    }
    s.units.push(unit)
    note(s, card.name + ' enters alley ' + (lane + 1) + '.', 'play', lane)
    const trap = arrivalTrap(s, foe, lane)
    if (trap) {
      springTrap(s, trap, unit)
      casualties(s)
    }
    if (unit.hp > 0) {
      if (id === 'choker') {
        const neighbors = s.units
          .filter(
            (ally) =>
              ally.side === side &&
              ally.uid !== unit.uid &&
              Math.abs(ally.lane - lane) === 1,
          )
          .sort((a, b) => a.lane - b.lane)
        let joined = 0
        for (const ally of level === 1 ? neighbors.slice(0, 1) : neighbors)
          if (!has(ally, 'swarm')) {
            ally.keywords.push('swarm')
            joined++
          }
        if (joined)
          note(
            s,
            'Vesper Choke screams her neighbors into the pit: SWARM.',
            'play',
            lane,
          )
      }
      if (id === 'ninthlife') {
        const neighbors = s.units
          .filter(
            (ally) =>
              ally.side === side &&
              ally.uid !== unit.uid &&
              Math.abs(ally.lane - lane) === 1,
          )
          .sort((a, b) => a.lane - b.lane)
        // Silas, 2026-12-01 PT: "Regen 2 for each neighbor. Regen 3 and the
        // survival skill for both neighbors. Level three applies to everyone."
        const downline =
          level === 3
            ? s.units.filter(
                (ally) => ally.side === side && ally.uid !== unit.uid,
              )
            : neighbors
        for (const ally of downline) {
          if (!ally.keywords.includes('regen')) ally.keywords.push('regen')
          ally.regenBonus = Math.max(ally.regenBonus ?? 0, level === 1 ? 1 : 2)
          if (level >= 2 && !ally.ninthLife) ally.ninthLife = 2
        }
        if (downline.length)
          note(
            s,
            'The Collar Rep signs up her downline: nine lives, no refunds.',
            'play',
            lane,
          )
      }
      if (id === 'spurs') {
        const neighbors = s.units
          .filter(
            (ally) =>
              ally.side === side &&
              ally.uid !== unit.uid &&
              Math.abs(ally.lane - lane) === 1,
          )
          .sort((a, b) => a.lane - b.lane)
        for (const ally of level === 1 ? neighbors.slice(0, 1) : neighbors) {
          if (level === 3)
            ally.attack = Math.min(Math.max(10, ally.attack), ally.attack + 1)
          else ally.surge += 1
        }
        if (neighbors.length)
          note(
            s,
            'Titania Razorspur kicks the band next to her into high gear.',
            'play',
            lane,
          )
      }
      if (id === 'shredders') {
        const neighbors = s.units
          .filter(
            (ally) =>
              ally.side === side &&
              ally.uid !== unit.uid &&
              Math.abs(ally.lane - lane) === 1,
          )
          .sort((a, b) => a.lane - b.lane)
        // Silas, 2026-12-01 PT: "+2 fight on any adjacent fighter ... plus
        // 3 and pierce on neighbors."
        for (const ally of level === 2 ? neighbors.slice(0, 1) : neighbors) {
          if (level === 1) ally.surge += 2
          else {
            ally.attack = Math.min(
              Math.max(10, ally.attack),
              ally.attack + (level === 3 ? 3 : 1),
            )
            if (level === 3 && !has(ally, 'pierce'))
              ally.keywords.push('pierce')
          }
        }
        if (neighbors.length)
          note(
            s,
            'The Patent Shredder lends her claws next door.',
            'play',
            lane,
          )
      }
      unitEvo(s, unit, 'enter')
      casualties(s)
    }
    if (unit.hp > 0 && id === 'lynx' && level === 3) {
      const free = [lane - 1, lane + 1].find(
        (neighbor) => inside(neighbor) && !unitAt(s, side, neighbor),
      )
      if (free !== undefined) summonEcho(s, side, id, free, 2, 1, ['ambush'])
    }
    if (id === 'merc-grease-oracle' && level === 3 && unit.hp > 0) {
      // The oracle's prophecy is an ongoing seeded strike aura, not an RNG
      // reroll in the UI. All rolls happen inside strike commands.
      evolutionMoment(
        s,
        id,
        side,
        lane,
        'The Oracle is certain now.',
        'control',
      )
    }
    if (id === 'merc-bus-driver' && level >= 2 && unit.hp > 0) {
      const passengers = s.units
        .filter(
          (friend) =>
            friend.side === side &&
            friend.uid !== unit.uid &&
            Math.abs(friend.lane - lane) === 1,
        )
        .sort((a, b) => a.lane - b.lane)
      for (const passenger of level === 3
        ? passengers
        : passengers.slice(0, 1)) {
        const destination = nearestFreeAlley(s, side, lane)
        if (destination < 0) break
        passenger.lane = destination
        note(
          s,
          'Gutterbus reroutes ' +
            nameOf(passenger) +
            ' to alley ' +
            (destination + 1) +
            '.',
          'play',
          destination,
        )
        const hazard = arrivalTrap(s, foe, destination)
        if (hazard) {
          springTrap(s, hazard, passenger)
          casualties(s)
        }
      }
    }
    if (
      // Smog Moth's couriers became its egg-and-swarm rework (2026-12-02 PT).
      id === 'sprite' &&
      level >= 2 &&
      unit.hp > 0
    ) {
      const free = [lane - 1, lane + 1].filter(
        (neighbor) => inside(neighbor) && !unitAt(s, side, neighbor),
      )
      for (const neighbor of level === 3 ? free : free.slice(0, 1))
        summonEcho(
          s,
          side,
          id,
          neighbor,
          2,
          1,
          id === 'sprite' ? ['swarm'] : [],
        )
    }
  } else if (card.kind === 'trap') {
    s.traps.push({ side, lane, cardId: id, level })
    note(s, 'Trap armed in alley ' + (lane + 1) + '.', 'trap', lane)
    if ((id === 'tripwire' || id === 'debttrap') && level >= 2) {
      const free = [lane - 1, lane + 1].filter(
        (neighbor) =>
          inside(neighbor) &&
          !s.traps.some((trap) => trap.side === side && trap.lane === neighbor),
      )
      for (const neighbor of level === 3 ? free : free.slice(0, 1)) {
        s.traps.push({ side, lane: neighbor, cardId: id, level, token: true })
        note(
          s,
          card.name + ' extends to alley ' + (neighbor + 1) + '.',
          'trap',
          neighbor,
        )
      }
    }
  } else {
    // A rig (t-079): gear played into an empty friendly alley stands there
    // as a small fighter and installs itself on its own body.
    const rigBody =
      card.kind === 'equipment' && !unitAt(s, side, lane)
        ? clashRigBody(id, level)
        : undefined
    if (rigBody) {
      s.units.push({
        uid: s.nextUid++,
        cardId: id,
        side,
        lane,
        hp: rigBody.hp,
        maxHp: rigBody.hp,
        attack: rigBody.attack,
        armor: 0,
        keywords: [],
        surge: 0,
        rooted: false,
        ambushUsed: false,
        attacked: false,
        fresh: true,
        gear: [],
        level,
        rig: true,
      })
      note(s, card.name + ' rolls into alley ' + (lane + 1) + '.', 'play', lane)
      const trap = arrivalTrap(s, foe, lane)
      if (trap) {
        springTrap(s, trap, unitAt(s, side, lane)!)
        casualties(s)
      }
    }
    const target = unitAt(s, aim(card) === 'own' ? side : foe, lane)
    const power = profile.power
    if (card.effect === 'scan') {
      const removed = s.traps.filter(
        (t) =>
          t.side === foe &&
          (id === FLOODLIGHT_SWEEP || (id === 'sonar' && level >= 3)
            ? true
            : id === 'sonar' && level === 2
              ? Math.abs(t.lane - lane) <= 1
              : t.lane === lane),
      )
      s.traps = s.traps.filter((t) => !removed.includes(t))
      for (const trap of removed)
        if (!trap.token) s.discards[foe].push(trap.cardId)
      if (level > 1) draw(s, side, id === 'sonar' ? level - 1 : level - 2)
      if (!removed.length) draw(s, side, 1)
      if (id === FLOODLIGHT_SWEEP) {
        const life = FLOODLIGHT_LIFE[level - 1]!
        s.boss[side] = Math.min(clashBossCap(s, side), s.boss[side] + life)
        note(
          s,
          'Floodlight Sweep lights every alley: ' +
            removed.length +
            ' trap' +
            (removed.length === 1 ? '' : 's') +
            ' disarmed, boss +' +
            life +
            ' life.',
          'play',
          lane,
        )
      }
    } else if (target) {
      switch (card.effect) {
        case 'heal':
          target.hp = Math.min(target.maxHp, target.hp + power)
          if (id === 'hushmoney') {
            s.boss[side] = Math.min(
              clashBossCap(s, side),
              s.boss[side] + clashNoteBossRestore(id, level),
            )
            if (level === 3) target.guard = clamp((target.guard ?? 0) + 2, 0, 3)
          }
          if (id === 'ducttape' && level >= 2) {
            target.armor = clamp(target.armor + (level === 3 ? 2 : 1), 0, 3)
            if (level === 3) {
              const ledger = s.fallen?.[side] ?? []
              const free = nearestFreeAlley(s, side, lane)
              if (free >= 0 && ledger.length) {
                const recoveredId = ledger.pop()!
                summonEcho(s, side, recoveredId, free, 3, 1)
                const rebuilt = unitAt(s, side, free)
                if (rebuilt?.token) rebuilt.armor = 1
              }
            }
          }
          if (id === 'reknit' && level >= 2) {
            // Silas, 2026-12-01 PT: "heal up to five on one unit, then on
            // two, then on three plus the fragile echo."
            const wounded = s.units
              .filter(
                (u) =>
                  u.side === side &&
                  Math.abs(u.lane - lane) === 1 &&
                  u.hp < u.maxHp,
              )
              .sort(
                (a, b) => b.maxHp - b.hp - (a.maxHp - a.hp) || a.lane - b.lane,
              )
            for (const friend of level === 3 ? wounded : wounded.slice(0, 1))
              friend.hp = Math.min(friend.maxHp, friend.hp + power)
            if (level === 3) {
              const ledger = s.fallen?.[side] ?? []
              const index = ledger.length - 1
              const free = nearestFreeAlley(s, side, lane)
              if (index >= 0 && free >= 0) {
                const fallen = ledger[index]!
                summonEcho(s, side, fallen, free, 2, 1)
                ledger.splice(index, 1)
              }
            }
          }
          break
        case 'armor':
          target.armor = clamp(
            target.armor + clashArmorGain(id, level, s.balanceVersion ?? 1),
            0,
            3,
          )
          if (id === 'contract' && level >= 2)
            (target.gearLevels ??= {}).contract = level
          target.hp = Math.min(
            target.maxHp,
            target.hp + clashArmorHeal(level, s.balanceVersion ?? 1, id),
          )
          if (id === 'drysuit' && level >= 2) {
            target.snareWard = true
            target.rooted = false
            target.silenced = false
            target.stunHold = 0
            if (level === 3)
              for (const friend of s.units.filter(
                (u) => u.side === side && Math.abs(u.lane - lane) === 1,
              )) {
                friend.snareWard = true
                friend.rooted = false
                friend.silenced = false
                friend.stunHold = 0
              }
          }
          if (id === 'plating' && level >= 2)
            for (const friend of s.units.filter(
              (u) =>
                u.side === side &&
                u.uid !== target.uid &&
                (level === 3 || Math.abs(u.lane - lane) === 1),
            ))
              friend.armor = clamp(friend.armor + 1, 0, 3)
          break
        case 'sharpen':
          target.attack = clamp(
            target.attack + profile.bonus,
            1,
            Math.max(10, target.attack),
          )
          if (id === 'wreckingfist' && level >= 2) {
            if (!has(target, 'bulldoze')) target.keywords.push('bulldoze')
            if (level === 3) (target.gearLevels ??= {}).wreckingfist = level
          }
          break
        case 'boost':
          if (card.kind === 'equipment')
            target.attack = clamp(
              target.attack + profile.bonus,
              1,
              Math.max(10, target.attack),
            )
          else target.surge += power
          if (id === 'fuse' && level >= 2) {
            const neighbors = s.units
              .filter(
                (u) =>
                  u.side === side &&
                  u.uid !== target.uid &&
                  Math.abs(u.lane - lane) === 1,
              )
              .sort((a, b) => a.hp - b.hp || a.lane - b.lane)
            if (level === 3 && neighbors.length) {
              const offered = neighbors[0]!
              offered.hp = 0
              target.attack = clamp(
                target.attack + 4,
                0,
                Math.max(10, target.attack),
              )
              evolutionMoment(
                s,
                id,
                side,
                lane,
                'Cannonball Booster burns an ally for permanent power!',
                'blast',
              )
              casualties(s)
            } else {
              damage(target, CANNONBALL_SELF[level - 1]!)
            }
          }
          if (id === 'overclock' && level >= 2) {
            damage(target, level === 3 ? 3 : 1)
            if (level === 3)
              for (const rival of s.units.filter(
                (u) => u.side === foe && Math.abs(u.lane - lane) === 1,
              ))
                damage(rival, 2)
          }
          if (id === 'drink' && level >= 2) {
            const success = random(s) < (level === 3 ? 0.75 : 0.5)
            if (success) target.surge += level === 3 ? 6 : 2
            else damage(target, level === 3 ? 2 : 1)
            note(
              s,
              success
                ? 'Hold My Sequins pays off!'
                : 'Hold My Sequins scatters!',
              'clash',
              lane,
            )
          }
          if (id === 'pounce') {
            // AMBUSH is a ready strike: the fighter may strike the turn it
            // lands, +1 on its first strike. Catnip Overdrive hands that to
            // its targets (a fresh fighter can strike now) and resets the +1;
            // it never grants a second strike in one turn.
            target.ambushUsed = false
            target.fresh = false
            if (level >= 2) {
              const adjacent = s.units.filter(
                (u) => u.side === side && Math.abs(u.lane - lane) === 1,
              )
              for (const friend of level === 3
                ? adjacent
                : adjacent.slice(0, 1)) {
                friend.ambushUsed = false
                friend.fresh = false
                friend.surge += POUNCE_SPLASH[level - 1]!
              }
            }
          }
          break
        case 'grant':
          for (const keyword of card.grants ?? [])
            if (!target.keywords.includes(keyword))
              target.keywords.push(keyword)
          target.attack = clamp(
            target.attack + clashGrantPower(level, s.balanceVersion ?? 1),
            1,
            10,
          )
          if (id === 'fusevest') (target.gearLevels ??= {})[id] = level
          if (id === 'visor' && level >= 2) {
            target.attack = clamp(
              target.attack + 1,
              0,
              Math.max(10, target.attack),
            )
            const neighbors = s.traps
              .filter(
                (trap) => trap.side === foe && Math.abs(trap.lane - lane) === 1,
              )
              .sort((a, b) => a.lane - b.lane)
            for (const trap of level === 3
              ? neighbors
              : neighbors.slice(0, 1)) {
              s.traps = s.traps.filter((t) => t !== trap)
              if (!trap.token) s.discards[foe].push(trap.cardId)
            }
            if (level === 3) {
              for (const friend of s.units.filter(
                (u) => u.side === side && Math.abs(u.lane - lane) === 1,
              ))
                if (!has(friend, 'pierce')) friend.keywords.push('pierce')
            }
          }
          if (id === 'handshake' && level >= 2) {
            for (const friend of s.units.filter(
              (u) =>
                u.side === side &&
                (level === 3 || Math.abs(u.lane - lane) === 1),
            ))
              if (!has(friend, 'collect')) friend.keywords.push('collect')
          }
          break
        case 'root':
          stun(target)
          if (id === VOW_OF_SILENCE && target.rooted) target.silenced = true
          if (id === 'laser') damage(target, LASER_DAMAGE[level - 1]!)
          else if (id === 'blackout')
            damage(target, BLACKOUT_DAMAGE[level - 1]!)
          else if (level > 1) damage(target, level - 1)
          if ((id === 'laser' || id === 'blackout') && level >= 2) {
            const nearby = s.units.filter(
              (u) => u.side === foe && Math.abs(u.lane - lane) === 1,
            )
            for (const rival of level === 3 ? nearby : nearby.slice(0, 1)) {
              stun(rival)
              if (id === 'blackout' && level === 3)
                damage(rival, BLACKOUT_SPLASH)
            }
          }
          break
        case 'snare':
        case 'debt':
          damage(target, power)
          stun(target)
          if (id === 'debt-holiday')
            for (const rival of s.units.filter(
              (u) => u.side === foe && Math.abs(u.lane - lane) === 1,
            ))
              damage(rival, REPRIEVE_SPLASH[level - 1]!)
          if (id === 'foreclosure' && level >= 2 && target.hp <= 0) {
            s.boss[side] = Math.min(clashBossCap(s, side), s.boss[side] + 2)
            if (level === 3) {
              const free = nearestFreeAlley(s, side, lane)
              if (free >= 0) summonEcho(s, side, 'repo', free, 2, 1)
            }
          }
          break
        case 'chaos': {
          if (id === GLITTER_BOMB) {
            const floor = glitterBombFloor(power)
            const roll = () =>
              floor + Math.floor(random(s) * (power - floor + 1))
            damage(target, roll())
            const hit = new Set([lane])
            while (hit.size < CLASH_LANES && random(s) < GLITTER_BOMB_CHAIN) {
              const open = s.units.filter(
                (u) => u.side === foe && u.hp > 0 && !hit.has(u.lane),
              )
              if (!open.length) break
              const next = open[Math.floor(random(s) * open.length)]!
              hit.add(next.lane)
              const dealt = roll()
              damage(next, dealt)
              note(
                s,
                'Glitter Bomb scatters into alley ' +
                  (next.lane + 1) +
                  ' for ' +
                  dealt +
                  '!',
                'clash',
                next.lane,
              )
            }
            break
          }
          let blast = 1 + Math.floor(random(s) * power)
          if (id === 'firestorm' && level >= 2 && blast <= 2)
            blast = Math.max(blast, 1 + Math.floor(random(s) * power))
          damage(target, blast)
          if (id === 'firestorm' && level === 3) {
            for (const rival of s.units.filter(
              (u) => u.side === foe && Math.abs(u.lane - lane) === 1,
            ))
              damage(rival, FIRESTORM_SPLASH)
            for (const friend of s.units.filter(
              (u) => u.side === side && Math.abs(u.lane - lane) === 1,
            ))
              damage(friend, 1)
          }
          break
        }
        default: {
          let hit = power
          const hurt = target.hp < target.maxHp
          if (id === 'pinprick' && level >= 2) {
            const critical = level === 3 || hurt
            if (critical) hit *= 2
            note(
              s,
              critical
                ? 'Safety-Pin critical connects!'
                : 'Safety-Pin ordinary hit.',
              'clash',
              lane,
            )
          }
          const dealt = damage(target, hit)
          if (id === 'slap' && level >= 2 && dealt >= 2) {
            stun(target)
            if (level === 3)
              for (const rival of s.units.filter(
                (u) => u.side === foe && Math.abs(u.lane - lane) === 1,
              )) {
                damage(rival, SLAP_SPLASH)
                stun(rival)
              }
          }
          if (id === 'pinprick' && level === 3 && hurt)
            for (const rival of s.units.filter(
              (u) => u.side === foe && Math.abs(u.lane - lane) === 1,
            ))
              damage(rival, 2)
          if (id === 'feedback') {
            // Silas, 2026-12-01 PT: "Each amount of damage needs to be
            // higher, as well as splash damage. Should do crazy damage at 3."
            for (const rival of s.units.filter(
              (u) =>
                u.side === foe &&
                u.uid !== target.uid &&
                (level === 3 || Math.abs(u.lane - lane) === 1),
            ))
              damage(rival, FEEDBACK_SPLASH[level - 1]!)
          }
          if (id === 'collection' && dealt > 0) {
            s.boss[side] = Math.min(
              clashBossCap(s, side),
              s.boss[side] + clashNoteBossRestore(id, level),
            )
            if (level === 3) {
              for (const friend of s.units.filter(
                (u) =>
                  u.side === side &&
                  has(u, 'collect') &&
                  Math.abs(u.lane - lane) === 1,
              ))
                friend.attack = clamp(
                  friend.attack + 1,
                  0,
                  Math.max(10, friend.attack),
                )
            }
          }
          if (id === 'mosh') {
            // Silas, 2026-12-01 PT: "3 damage to two lanes at level 1 ...
            // then 5 to 2, then 8 to three." The second lane is the
            // neighbor that hits hardest.
            const pit = s.units
              .filter((u) => u.side === foe && Math.abs(u.lane - lane) === 1)
              .sort(
                (a, b) =>
                  clashPower(s, b) - clashPower(s, a) || a.lane - b.lane,
              )
            for (const nearby of level === 3 ? pit : pit.slice(0, 1))
              damage(nearby, power)
          } else if (card.effect === 'blast') {
            for (const nearby of s.units.filter(
              (u) =>
                u.side === foe &&
                u.uid !== target.uid &&
                (id === 'firebreak-parade' || Math.abs(u.lane - lane) === 1),
            ))
              damage(
                nearby,
                id === 'confetti'
                  ? CONFETTI_SPLASH[level - 1]!
                  : id === 'firebreak-parade'
                    ? CONGA_SPLASH[level - 1]!
                    : 1,
              )
            // splash:'all' blasts ("including your own") also catch the
            // caster's fighters beside the target. Confetti authors its own
            // friendly-fire pattern below, so it is skipped here.
            if (clashSplashHitsAllies(card, id, level))
              for (const friend of s.units.filter(
                (u) => u.side === side && Math.abs(u.lane - lane) === 1,
              ))
                damage(friend, 1)
            if (id === 'confetti') {
              if (level === 3)
                for (const rival of s.units.filter(
                  (u) => u.side === foe && Math.abs(u.lane - lane) >= 2,
                ))
                  damage(rival, CONFETTI_SPLASH[2])
              for (const friend of s.units.filter(
                (u) =>
                  u.side === side &&
                  (level === 3 || Math.abs(u.lane - lane) === 1),
              ))
                damage(friend, 1)
            }
          }
          break
        }
      }
      if (card.kind === 'equipment') {
        target.gear.push(id)
        ;(target.gearLevels ??= {})[id] = level
        for (const keyword of clashGearRule(id)?.grants ?? [])
          if (!has(target, keyword)) target.keywords.push(keyword)
      }
    }
    const evolved = clashEvolutionStage(id, level, pick)
    if (evolved && card.kind === 'equipment' && target) {
      ;(target.gearLevels ??= {})[id] = level
      runEvoStage(s, evolved, 'enter', {
        side,
        lane: target.lane,
        cardId: id,
        level,
        self: target,
        target,
      })
    } else if (evolved)
      runEvoStage(s, evolved, 'enter', {
        side,
        lane,
        cardId: id,
        level,
        target,
      })
    note(s, card.name + ' played in alley ' + (lane + 1) + '.', 'play', lane)
    casualties(s)
    // A rig is on the board (or already fell into the discard pile).
    if (!rigBody) s.discards[side].push(id)
  }
  if (level < CLASH_MAX_LEVEL && !CLASH_NEVER_UPGRADES.has(id)) {
    s.levels[side][id] = level + 1
    note(s, card.name + ' levels up to ' + (level + 1) + '!', 'play', lane)
  }
  if (playSlots === 0) {
    ;(s.freePlays ??= { player: 0, enemy: 0 })[side] += 1
    note(s, card.name + ' plays for free!', 'play', lane)
  } else s.plays[side] += playSlots
  if (s.plays[side] >= clashPlayLimit(s, side)) {
    s.phase = 'attack'
    s.cursor = 0
  }
  s.commands.push(
    pick
      ? { t: 'play', side, card: id, lane, choice: 1 }
      : { t: 'play', side, card: id, lane },
  )
  fuseCheck(s, side)
  checkWinner(s)
  return s
}
/** Finish placement early. Remaining plays are forfeited, alley strikes begin. */
export function passClash(input: ClashState, side: Side): ClashState {
  if (input.victor || input.active !== side || input.phase !== 'play')
    return input
  const s = structuredClone(input)
  s.phase = 'attack'
  s.cursor = 0
  note(s, (side === 'player' ? 'You' : 'Rival') + ' send the crew in.', 'play')
  s.commands.push({ t: 'pass', side })
  return s
}
export function clashSummoningSick(
  unit: Pick<ClashUnit, 'fresh' | 'keywords'>,
): boolean {
  return unit.fresh && !unit.keywords.includes('ambush')
}

/** Next alley (left to right) where `side` still has a ready fighter, or -1. */
export function nextClashStrike(s: ClashState, side: Side): number {
  if (s.victor || s.active !== side || s.phase !== 'attack') return -1
  for (let lane = s.cursor; lane < CLASH_LANES; lane++) {
    const u = unitAt(s, side, lane)
    // Summoning sickness (Silas, 2026-11-07 PT): a fighter that just landed
    // can block but not strike, unless a special ability (Ambush) says so.
    if (
      u &&
      !u.rooted &&
      !u.attacked &&
      clashPower(s, u) > 0 &&
      !clashSummoningSick(u)
    )
      return lane
  }
  return -1
}
/**
 * Automatic alley strike: the fighter hits whatever stands across its own
 * alley. A blocker strikes back at the same moment, so lethal hits trade; an
 * empty alley means the rival boss takes the blow.
 */
export function strikeClash(input: ClashState, side: Side): ClashState {
  const lane = nextClashStrike(input, side)
  if (lane < 0) return input
  const s = structuredClone(input)
  const attacker = unitAt(s, side, lane)!
  const foeSide = opponent(side)
  const defender = unitAt(s, foeSide, lane)
  let attackPower = clashPower(s, attacker)
  if (attacker.cardId === 'firebrand' && attacker.level >= 2) {
    const failed = random(s) < (attacker.level === 2 ? 0.5 : 0.25)
    attackPower = failed ? 0 : attackPower * 2
    note(
      s,
      failed
        ? 'Firebrand Dolly misfires!'
        : 'Firebrand Dolly doubles her fire!',
      'clash',
      lane,
    )
  }
  for (const oracle of s.units.filter(
    (u) =>
      u.side === side &&
      u.cardId === 'merc-grease-oracle' &&
      u.level >= 2 &&
      u.uid !== attacker.uid &&
      Math.abs(u.lane - lane) === 1,
  )) {
    attackPower += oracle.level === 3 ? 2 : 1
    evolutionMoment(
      s,
      'merc-grease-oracle',
      side,
      oracle.lane,
      'The Oracle foresaw a stronger strike!',
      'strike',
    )
  }
  if (attacker.cardId === 'pogo' && attacker.level >= 2) {
    const friend = s.units.some(
      (u) => u.side === side && Math.abs(u.lane - lane) === 1,
    )
    if (attacker.level === 3 || friend) {
      attackPower *= 2
      evolutionMoment(
        s,
        'pogo',
        side,
        lane,
        'Pogo Brat doubles its strike!',
        'strike',
      )
    }
  }
  attacker.attacked = true
  s.cursor = lane + 1
  // A fickle fighter (Audience Volunteer, card review #1407) only strikes
  // some turns; otherwise it holds still and nothing is traded.
  const fickle = evoStatics(attacker).find((r) => r.fickle)?.fickle
  if (fickle !== undefined && random(s) * 100 >= fickle) {
    note(s, nameOf(attacker) + ' freezes in the spotlight.', 'clash', lane)
    s.strike = null
    checkWinner(s)
    s.commands.push({ t: 'strike', side })
    return s
  }
  attacker.ambushUsed = true
  const strike: ClashStrike = {
    side,
    lane,
    attacker: attacker.cardId,
    target: defender ? 'unit' : 'boss',
    defender: defender?.cardId,
    dealt: 0,
    returned: 0,
    attackerFell: false,
    defenderFell: false,
  }
  // An unblocked strike runs through the alley first, springing any trap there.
  const trap = defender
    ? undefined
    : s.traps.find((t) => t.side === foeSide && t.lane === lane)
  if (trap) {
    strike.dealt = 0
    strike.returned = springTrap(s, trap, attacker)
    strike.attackerFell = attacker.hp <= 0
    strike.trap = trap.cardId
  } else if (!defender) {
    s.boss[foeSide] -= attackPower
    strike.dealt = attackPower
    note(
      s,
      nameOf(attacker) + ' hits the rival boss for ' + attackPower + '.',
      'boss',
      lane,
    )
    if (attacker.hp > 0) unitEvo(s, attacker, 'boss')
  } else {
    const bribed =
      attacker.cardId === 'merc-bribe-rat' &&
      attacker.level >= 2 &&
      random(s) < (attacker.level === 3 ? 0.75 : 0.5)
    if (bribed)
      evolutionMoment(
        s,
        'merc-bribe-rat',
        side,
        lane,
        'The rival accepts an outrageous bribe!',
        'control',
      )
    const defensePower = defender.rooted || bribed ? 0 : clashPower(s, defender)
    const dealt = damage(
      defender,
      attackPower,
      (has(attacker, 'pierce') ? 1 : 0) +
        (attacker.cardId === 'bulldozer' && attacker.level >= 2 ? 1 : 0),
    )
    const returned = damage(
      attacker,
      defensePower,
      has(defender, 'pierce') ? 1 : 0,
    )
    defender.ambushUsed = true
    strike.dealt = dealt
    strike.returned = returned
    note(
      s,
      nameOf(attacker) +
        ' deals ' +
        dealt +
        ' to ' +
        nameOf(defender) +
        ' and takes ' +
        returned +
        ' back.',
      'clash',
      lane,
    )
    if (has(attacker, 'bulldoze') && defender.hp < 0)
      s.boss[foeSide] += defender.hp
    if (dealt > 0 && attacker.gearLevels?.wreckingfist === 3) {
      s.boss[foeSide] -= 2
      const victim = s.units.find(
        (u) =>
          u.side === foeSide &&
          u.uid !== defender.uid &&
          Math.abs(u.lane - lane) === 1,
      )
      if (victim) damage(victim, 1)
    }
    if (
      bribed &&
      attacker.level === 3 &&
      defender.hp <= 0 &&
      defender.attack <= 3 &&
      !defender.token
    ) {
      const free = nearestFreeAlley(s, side, lane)
      if (free >= 0) {
        summonEcho(s, side, defender.cardId, free, 2, 1)
        evolutionMoment(
          s,
          'merc-bribe-rat',
          side,
          lane,
          'Bribe-Licked Rat recruits a defeated rival!',
          'summon',
        )
      }
    }
    if (attacker.cardId === 'bulldozer' && attacker.level === 3 && dealt > 0) {
      s.boss[foeSide] -= 2
      evolutionMoment(
        s,
        'bulldozer',
        side,
        lane,
        'Bulldozard drives through the blocker for 2 boss damage!',
        'blast',
      )
    }
    if (dealt > 0 && has(attacker, 'snare')) {
      stun(defender)
      if (defender.rooted && evoStatics(attacker).some((r) => r.longSnare))
        defender.stunHold = 1
    }
    if (
      dealt > 0 &&
      attacker.cardId === 'frogtrooper' &&
      attacker.level === 3
    ) {
      for (const nearby of s.units.filter(
        (v) => v.side === foeSide && Math.abs(v.lane - lane) === 1,
      ))
        stun(nearby)
    }
    if (dealt > 0 && has(attacker, 'leech'))
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + 1)
    if (dealt > 0 && attacker.cardId === 'razor' && attacker.level >= 2) {
      let healed = 0
      for (const friend of s.units.filter(
        (u) =>
          u.side === side &&
          (attacker.level === 3 || Math.abs(u.lane - lane) === 1),
      )) {
        if (friend.hp < friend.maxHp) healed++
        friend.hp = Math.min(friend.maxHp, friend.hp + 1)
      }
      if (healed)
        evolutionMoment(
          s,
          'razor',
          side,
          lane,
          'Razorwing shares a blood chorus with ' + healed + ' friends!',
          'heal',
        )
    }
    if (dealt > 0 && attacker.cardId === 'eel' && attacker.level >= 2) {
      const shocked =
        attacker.level === 3
          ? s.units.filter(
              (u) =>
                u.side === foeSide &&
                u.uid !== defender.uid &&
                s.traps.some((t) => t.side === foeSide && t.lane === u.lane),
            )
          : defender.rooted
            ? s.units
                .filter(
                  (u) => u.side === foeSide && Math.abs(u.lane - lane) === 1,
                )
                .slice(0, 1)
            : []
      for (const rival of shocked) damage(rival, attacker.level === 3 ? 2 : 1)
      if (shocked.length)
        evolutionMoment(
          s,
          'eel',
          side,
          lane,
          'Eel Courier arcs electricity into ' +
            shocked.length +
            ' distant rival lanes!',
          'blast',
        )
    }
    if (returned > 0 && has(defender, 'leech'))
      defender.hp = Math.min(defender.maxHp, defender.hp + 1)
    if (defender.hp <= 0 && has(attacker, 'collect')) {
      attacker.attack = clamp(
        attacker.attack + 1,
        1,
        Math.max(10, attacker.attack),
      )
      if (
        s.units.some(
          (u) => u.side === side && u.cardId === 'mogul' && u.level === 3,
        )
      ) {
        s.boss[side] = Math.min(clashBossCap(s, side), s.boss[side] + 1)
        evolutionMoment(
          s,
          'mogul',
          side,
          lane,
          'The Meat Mogul cashes a collector knockout for boss life!',
          'heal',
        )
      }
    }
    if (attacker.hp <= 0 && has(defender, 'collect')) {
      defender.attack = clamp(
        defender.attack + 1,
        1,
        Math.max(10, defender.attack),
      )
      if (
        s.units.some(
          (u) => u.side === foeSide && u.cardId === 'mogul' && u.level === 3,
        )
      ) {
        s.boss[foeSide] = Math.min(
          clashBossCap(s, foeSide),
          s.boss[foeSide] + 1,
        )
        evolutionMoment(
          s,
          'mogul',
          foeSide,
          lane,
          'The Meat Mogul cashes a defender knockout for boss life!',
          'heal',
        )
      }
    }
    strike.attackerFell = attacker.hp <= 0
    strike.defenderFell = defender.hp <= 0
    // A GUARD trap (t-079) waits behind its own fighter for the foe across.
    const guarded = s.traps.find(
      (t) =>
        t.side === foeSide &&
        t.lane === lane &&
        clashTrapRule(t.cardId)?.trigger === 'guard',
    )
    if (guarded && attacker.hp > 0) {
      springTrap(s, guarded, attacker)
      strike.trap = guarded.cardId
      strike.attackerFell = attacker.hp <= 0
    }
  }
  if (defender && attacker.hp > 0 && s.units.includes(attacker)) {
    if (strike.dealt > 0) unitEvo(s, attacker, 'hit', defender)
    if (defender.hp <= 0) unitEvo(s, attacker, 'kill', defender)
  }
  if (attacker.hp > 0) unitEvo(s, attacker, 'strike', defender)
  s.strike = strike
  casualties(s)
  // Fatal-hit rescues happen during casualties: present the surviving unit
  // correctly rather than flashing a false knockout in the combat UI.
  strike.attackerFell = !s.units.some((u) => u.uid === attacker.uid)
  if (defender)
    strike.defenderFell = !s.units.some((u) => u.uid === defender.uid)
  checkWinner(s)
  s.commands.push({ t: 'strike', side })
  return s
}
/**
 * End this side's turn once every ready fighter has struck. Unplayed hand
 * cards expire, never carry over.
 */
export function endClashTurn(input: ClashState, side: Side): ClashState {
  if (input.victor || input.active !== side || input.phase !== 'attack')
    return input
  if (nextClashStrike(input, side) >= 0) return input
  const s = structuredClone(input)
  discardHand(s, side)
  if (s.dealEarly) draw(s, side)
  // Contract shields its neighbors for the opponent's NEXT attack turn. Doing
  // this at round end would clear the first player's shields immediately.
  for (const holder of s.units.filter(
    (u) => u.side === side && u.gearLevels?.contract === 3,
  ))
    for (const neighbor of s.units.filter(
      (u) =>
        u.side === side &&
        u.uid !== holder.uid &&
        Math.abs(u.lane - holder.lane) === 1,
    ))
      neighbor.guard = clamp((neighbor.guard ?? 0) + 1, 0, 3)
  for (const u of s.units.filter((v) => v.side === side)) {
    const held = u.rooted && (u.stunHold ?? 0) > 0
    if (held) u.stunHold! -= 1
    u.rooted = !!u.silenced || held
    u.fresh = false
  }
  s.commands.push({ t: 'end', side })
  if (side === 'player') {
    startTurn(s, 'enemy')
    return s
  }
  // Both crews finished. Silas, 2026-11-07 PT: "fighters shouldn't heal
  // between rounds" — damage sticks; only Regen fighters patch themselves up.
  for (const healer of s.units.filter(
    (u) =>
      u.level >= 2 &&
      ['calico', 'welder', 'merc-roof-dentist'].includes(u.cardId),
  )) {
    for (const neighbor of s.units.filter(
      (u) =>
        u.side === healer.side &&
        u.uid !== healer.uid &&
        Math.abs(u.lane - healer.lane) === 1,
    ))
      neighbor.hp = Math.min(
        neighbor.maxHp,
        neighbor.hp + (healer.level === 3 ? 2 : 1),
      )
  }
  for (const unit of [...s.units]) if (unit.hp > 0) unitEvo(s, unit, 'roundEnd')
  casualties(s)
  checkWinner(s)
  if (s.victor) return s
  for (const unit of s.units) {
    if (has(unit, 'regen'))
      unit.hp = Math.min(
        unit.maxHp,
        unit.hp +
          ((unit.token ? undefined : clashNoteRegen(unit.cardId, unit.level)) ??
            1) +
          (unit.regenBonus ?? 0),
      )
    if ((unit.gearLevels?.contract ?? 0) >= 2) {
      s.boss[unit.side] = Math.min(
        clashBossCap(s, unit.side),
        s.boss[unit.side] + 1,
      )
      if (unit.gearLevels?.contract === 3)
        for (const friend of s.units.filter(
          (u) =>
            u.side === unit.side &&
            u.uid !== unit.uid &&
            Math.abs(u.lane - unit.lane) === 1,
        )) {
          friend.hp = Math.min(friend.maxHp, friend.hp + 1)
        }
    }
    unit.surge = 0
  }
  note(
    s,
    'ROUND END: Regen and clinic crews mend fighters; other wounds remain.',
    'turn',
  )
  if (s.round >= CLASH_ROUND_LIMIT) {
    s.victor =
      s.boss.player === s.boss.enemy
        ? 'draw'
        : s.boss.player > s.boss.enemy
          ? 'player'
          : 'enemy'
    note(s, 'Final bell! Highest boss health wins.', 'turn')
    return s
  }
  s.round++
  startTurn(s, 'player')
  return s
}
export function applyClashCommand(
  s: ClashState,
  command: ClashCommand,
): ClashState {
  switch (command.t) {
    case 'play':
      return playClash(
        s,
        command.side,
        command.card,
        command.lane,
        command.choice,
      )
    case 'pass':
      return passClash(s, command.side)
    case 'strike':
      return strikeClash(s, command.side)
    case 'end':
      return endClashTurn(s, command.side)
    case 'power':
      return useClashPower(s, command.side, command.lane, command.team)
    case 'activate':
      return activateClash(s, command.side, command.uid, command.lane)
    case 'move':
      return moveClash(s, command.side, command.uid, command.lane)
  }
}
export function replayClash(
  player: TeamId,
  enemy: TeamId,
  seed: number,
  commands: ClashCommand[],
  options: ClashOptions = {},
): ClashState {
  return commands.reduce(
    applyClashCommand,
    createClash(player, enemy, seed, options),
  )
}

/** New matches bring only the general's power; old matches retain their rules. */
export function clashPowers(s: ClashState, side: Side): TeamId[] {
  if (s.powerVersion === 2) return [s.teams[side]]
  const ally = s.format === 'alliance' ? s.allies?.[side] : null
  return ally && ally !== s.teams[side]
    ? [s.teams[side], ally]
    : [s.teams[side]]
}
/** Whether `side` has already fired `team`'s power this match. */
export function clashPowerSpent(
  s: ClashState,
  side: Side,
  team: TeamId,
): boolean {
  return !!s.powersUsed?.[side]?.includes(team)
}
/**
 * The first power `side` asked to fire by itself that is OVERCHARGED and
 * may fire right now (`ready` adds the screen's own checks), or null.
 */
export function clashAutoPowerDue(
  s: ClashState,
  side: Side,
  autoTeams: readonly TeamId[],
  ready: (team: TeamId) => boolean = (team) => canClashPower(s, side, 0, team),
): TeamId | null {
  if (!clashOvercharged(s, side)) return null
  return (
    clashPowers(s, side).find(
      (team) =>
        AUTO_POWER_TEAMS.has(team) &&
        factionPower(team).target === 'none' &&
        autoTeams.includes(team) &&
        ready(team),
    ) ?? null
  )
}
/** OVERCHARGED: boss at half life or less, or every alley holds a fighter. */
export function clashOvercharged(s: ClashState, side: Side): boolean {
  if (s.boss[side] * 2 <= clashBossCap(s, side)) return true
  for (let lane = 0; lane < CLASH_LANES; lane++)
    if (!unitAt(s, side, lane)) return false
  return true
}
/** Whether `side` may fire `team`'s power (default: its own crew's) at `lane` now. */
export function canClashPower(
  s: ClashState,
  side: Side,
  lane = 0,
  team: TeamId = s.teams[side],
): boolean {
  if (
    !clashPowers(s, side).includes(team) ||
    clashPowerSpent(s, side, team) ||
    s.victor ||
    s.active !== side ||
    (s.phase !== 'play' &&
      !(team === 'catgirls' && s.phase === 'attack' && s.cursor === 0))
  )
    return false
  const power = factionPower(team)
  if (power.target === 'none') return true
  if (!inside(lane)) return false
  return !!unitAt(s, power.target === 'own' ? side : opponent(side), lane)
}
/**
 * Fire a faction power: each once per match, during your own card-play
 * phase, without spending a card play. Overcharged, it uses its bigger number.
 */
export function useClashPower(
  input: ClashState,
  side: Side,
  lane = 0,
  team: TeamId = input.teams[side],
): ClashState {
  if (!canClashPower(input, side, lane, team)) return input
  const s = structuredClone(input)
  const foe = opponent(side)
  const power = factionPower(team)
  const overcharged = clashOvercharged(s, side)
  const n = power.amount[overcharged ? 1 : 0]
  const mine = s.units.filter((u) => u.side === side)
  switch (power.team) {
    case 'catgirls':
      for (const u of mine) {
        u.hp = u.maxHp
        u.rooted = false
        u.silenced = false
        u.stunHold = 0
        u.fresh = false
        u.surge += n
      }
      break
    case 'bloodfairies':
      for (const u of mine) u.surge += n
      break
    case 'ironjaw':
      for (const u of mine) u.guard = n
      break
    case 'riot':
      for (const u of s.units.filter((v) => v.side === foe)) damage(u, n)
      break
    case 'undertow': {
      const u = unitAt(s, foe, lane)!
      u.hp -= n
      stun(u)
      break
    }
    case 'exchange':
      s.boss[foe] -= n
      s.boss[side] = Math.min(clashBossCap(s, side), s.boss[side] + n)
      break
  }
  s.powersUsed ??= { player: [], enemy: [] }
  s.powersUsed[side] = [...(s.powersUsed[side] ?? []), team]
  note(
    s,
    (side === 'player' ? 'You' : 'The rival') +
      (overcharged ? ' OVERCHARGE ' : ' unleash ') +
      power.name +
      (overcharged ? '! ' + power.overcharge : '!'),
    'play',
    power.target === 'none' ? undefined : lane,
  )
  casualties(s)
  s.commands.push(
    team === s.teams[side]
      ? { t: 'power', side, lane }
      : { t: 'power', side, lane, team },
  )
  checkWinner(s)
  return s
}

/**
 * How much the CPU wants its faction power right now, and where to aim it.
 * Public board facts only. Scores near 6+ are worth the one-time use.
 */
export function clashPowerValue(
  s: ClashState,
  side: Side,
  team: TeamId = s.teams[side],
): { value: number; lane: number } {
  const foe = opponent(side)
  const n = factionPower(team).amount[clashOvercharged(s, side) ? 1 : 0]
  const mine = s.units.filter((u) => u.side === side)
  const theirs = s.units.filter((u) => u.side === foe)
  const ready = (u: ClashUnit) =>
    !u.rooted && !u.attacked && (!u.fresh || has(u, 'ambush'))
  let best = { value: 0, lane: 0 }
  switch (team) {
    case 'catgirls':
      best.value = mine.reduce(
        (sum, u) =>
          sum +
          u.maxHp -
          u.hp +
          n * 0.75 +
          (u.rooted || (u.fresh && !has(u, 'ambush')) ? 2 : 0),
        0,
      )
      break
    case 'bloodfairies':
      best.value = mine.filter(ready).length * n * 0.8
      break
    case 'ironjaw':
      best.value =
        mine.length * n * 0.4 +
        theirs.filter((u) => !u.rooted && unitAt(s, side, u.lane)).length *
          n *
          0.4
      break
    case 'riot':
      best.value = theirs.reduce(
        (sum, u) =>
          sum +
          Math.min(Math.max(0, n - u.armor), u.hp) +
          (u.hp <= n - u.armor ? 2 + u.attack : 0),
        0,
      )
      break
    case 'undertow':
      for (const u of theirs) {
        // Save the snipe for a kill on a heavy hitter.
        const value =
          u.hp <= n ? 1 + clashPower(s, u) * 1.2 + (u.maxHp >= 8 ? 2 : 0) : 0
        if (value > best.value) best = { value, lane: u.lane }
      }
      break
    case 'exchange':
      best.value =
        s.boss[foe] <= n
          ? 99
          : Math.min(n, clashBossCap(s, side) - s.boss[side]) +
            (s.round >= 5 ? 3 : 0)
      break
  }
  return best
}
/**
 * Price an evolved card using the board it will meet. The old CPU awarded
 * every arrival effect the same flat bonus, even if no ally was hurt or no
 * rival stood within range. This estimate never mutates state or rolls RNG.
 */
function cpuEvolutionPayoff(
  s: ClashState,
  side: Side,
  card: Card,
  lane: number,
  level: number,
  pick: EvoPick,
): number {
  const evolved = clashEvolutionStage(card.id, level, pick)
  if (!evolved) return 0
  const foe = opponent(side)
  const own = unitAt(s, side, lane)
  const target = unitAt(s, aim(card) === 'own' ? side : foe, lane)
  const ctx: EvoContext = {
    side,
    lane,
    cardId: card.id,
    level,
    ...(card.kind === 'equipment' && own ? { self: own } : {}),
    ...(target ? { target } : {}),
  }
  // The real engine's randomFoe selector advances the match RNG. CPU
  // evaluation is read-only: estimating a random target must never roll it.
  const cpuTargets = (to: EvoScope): ClashUnit[] =>
    to === 'randomFoe'
      ? s.units.filter((u) => u.side === foe && u.hp > 0).slice(0, 1)
      : evoScope(s, ctx, to)
  const scopeCount = (to: EvoScope): number => {
    if (to === 'self' && card.kind === 'creature') return 1
    if (to === 'target' && card.kind === 'trap') return 1
    return cpuTargets(to).length
  }
  const friendly = (to: EvoScope): boolean =>
    [
      'self',
      'allies',
      'otherAllies',
      'kin',
      'adjacentAllies',
      'woundedAlly',
      'woundedAllies',
      'healthyAllies',
    ].includes(to) ||
    (to === 'target' && aim(card) === 'own')
  const evaluate = (a: EvoAction): number => {
    switch (a.do) {
      case 'chance':
        return (
          (a.p / 100) * a.then.reduce((sum, next) => sum + evaluate(next), 0)
        )
      case 'if':
        return evoCondition(s, ctx, a.cond)
          ? a.then.reduce((sum, next) => sum + evaluate(next), 0)
          : 0
      case 'summon': {
        const free = Array.from({ length: CLASH_LANES }, (_, i) => i).filter(
          (i) =>
            !unitAt(s, side, i) && (i !== lane || card.kind !== 'creature'),
        )
        const sites =
          a.where === 'everyEmpty'
            ? free.length
            : a.where === 'neighbors'
              ? free.filter((i) => Math.abs(i - lane) === 1).length
              : Math.min(1, free.length)
        return sites * (1.4 + a.attack * 0.75 + a.hp * 0.2)
      }
      case 'boss':
      case 'mend':
        return (
          a.n *
          (a.do === 'boss'
            ? 0.9
            : s.boss[side] < clashBossCap(s, side)
              ? 0.6
              : 0)
        )
      case 'draw':
        return a.n * 1.6
      case 'promote': {
        const cards =
          s[
            a.zone === 'hand'
              ? 'hands'
              : a.zone === 'deck'
                ? 'decks'
                : 'discards'
          ][side]
        return cards.some(
          (id) => id !== card.id && clashLevel(s, side, id) < CLASH_MAX_LEVEL,
        )
          ? a.zone === 'discard'
            ? a.stay
              ? 1.4 * a.stay
              : 3.2
            : 2.2
          : 0
      }
      case 'charm': {
        const free = Array.from({ length: CLASH_LANES }, (_, i) => i).filter(
          (i) =>
            !unitAt(s, side, i) && (i !== lane || card.kind !== 'creature'),
        ).length
        const takers = cpuTargets(a.to).filter(
          (u) =>
            u.side === foe && (a.maxLife === undefined || u.hp <= a.maxLife),
        )
        return Math.min(free, takers.length) * 5
      }
      case 'trash':
        return a.whose === 'rival' ? a.n * 0.9 : a.n * -0.3
      case 'duplicate':
        return 1.2
      case 'cull':
        return a.whose === 'rival' ? 2 : 0.6
      case 'discard':
        return a.n * -0.6 + (a.upgrade ? 2.2 : 0)
      case 'lay':
        return a.n * 0.55
      case 'handSize':
        return (a.whose === 'own' ? 1 : -1) * a.n * 3
      case 'banish':
        return cpuTargets(a.to).reduce(
          (sum, u) =>
            sum + (u.side === foe ? 2 + u.level * 1.5 : -(2 + u.level * 1.5)),
          0,
        )
      case 'devolve':
        return cpuTargets(a.to).reduce(
          (sum, u) => sum + (u.level > 1 ? (u.side === foe ? 3 : -3) : 0),
          0,
        )
      case 'steal':
        return cpuTargets(a.to).reduce(
          (sum, u) =>
            sum +
            (u.level > 1 && u.side === foe ? 3 + a.power * 1.5 + a.life : 0),
          0,
        )
      case 'levelUp':
        return cpuTargets(a.to).reduce(
          (sum, u) =>
            sum + (u.level < CLASH_MAX_LEVEL ? (u.side === foe ? -3 : 3) : 0),
          0,
        )
      case 'bounce':
        return cpuTargets(a.to).reduce(
          (sum, u) => sum + (u.side === foe ? 2.5 + u.level : 0),
          0,
        )
      case 'countdown':
        return (
          a.then.reduce((sum, next) => sum + evaluate(next), 0) /
          Math.max(1, a.n)
        )
      case 'execute':
        return cpuTargets(a.to).some(
          (u) =>
            u.side === foe && u.hp < u.maxHp && u.hp <= a.threshold && !u.token,
        )
          ? 6
          : 0
      case 'revive':
        return (s.fallen?.[side].length ?? 0) > 0 &&
          s.units.filter((u) => u.side === side).length < CLASH_LANES
          ? 3.8
          : 0
      case 'rearm':
        return 2.6
      case 'push':
        return scopeCount(a.to) * 1.2
      case 'retreat':
        return 1
      case 'pounce':
        return (own?.attack ?? clashBalance(card, level).attack) * 0.7
      case 'duel':
        return scopeCount(a.to) * 1.5
      case 'damage':
        return scopeCount(a.to) * a.n * (friendly(a.to) ? -0.75 : 0.85)
      case 'heal': {
        const hurt = cpuTargets(a.to).reduce(
          (sum, u) => sum + Math.min(a.n, u.maxHp - u.hp),
          0,
        )
        return hurt * 0.85
      }
      case 'power':
        return (
          scopeCount(a.to) *
          a.n *
          (friendly(a.to) ? (a.lasting ? 1.8 : 1.1) : -1.1)
        )
      case 'life':
        return scopeCount(a.to) * a.n * 0.8
      case 'armor':
        return cpuTargets(a.to).reduce(
          (sum, u) => sum + Math.min(a.n, 3 - u.armor) * 2,
          0,
        )
      case 'guard':
        return scopeCount(a.to) * a.n * 0.7
      case 'stun':
        return cpuTargets(a.to).filter((u) => !u.rooted).length * 3
      case 'cleanse':
        return cpuTargets(a.to).filter((u) => u.rooted).length * 2
      case 'grant':
        return (
          cpuTargets(a.to).filter((u) => !u.keywords.includes(a.keyword))
            .length * 2.4
        )
      case 'rescue':
        return cpuTargets(a.to).filter((u) => !u.lastChance).length * 1.4
      case 'shift': {
        const mover = a.to === 'self' ? ctx.self : ctx.target
        if (mover?.rooted) return 0
        const source = mover?.lane ?? lane
        return [source - 1, source + 1].some(
          (destination) =>
            inside(destination) &&
            !unitAt(s, side, destination) &&
            (a.where === 'free' ||
              (a.where === 'safe'
                ? !unitAt(s, foe, destination)
                : !!unitAt(s, foe, destination))),
        )
          ? 1.5
          : 0
      }
    }
  }
  const frequency: Record<EvoTrigger, number> = {
    enter: 1,
    spring: 0.65,
    hit: 0.45,
    kill: 0.3,
    boss: 0.4,
    strike: 0.45,
    death: 0.3,
    turnStart: 0.45,
    tap: 0.35,
    roundEnd: 0.4,
  }
  const abilities = evolved.abilities.reduce(
    (sum, ability) =>
      sum +
      frequency[ability.when] *
        ability.do.reduce((total, action) => total + evaluate(action), 0),
    0,
  )
  const friends = s.units.filter((u) => u.side === side && u.hp > 0)
  const rivals = s.units.filter((u) => u.side === foe && u.hp > 0)
  const nearby = friends.filter((u) => Math.abs(u.lane - lane) === 1).length
  const rules = evolved.static
  const passive = rules
    ? (rules.pacifist ? -2.5 : 0) +
      (rules.aura
        ? (rules.aura.to === 'adjacentAllies' ? nearby : friends.length) *
          rules.aura.n *
          1.1
        : 0) +
      (rules.hex
        ? rivals.filter((u) =>
            rules.hex?.to === 'across'
              ? u.lane === lane
              : Math.abs(u.lane - lane) <= 1,
          ).length * rules.hex.n
        : 0) +
      (rules.pack && nearby ? rules.pack * 1.3 : 0) +
      (rules.lone && !nearby ? rules.lone * 1.2 : 0) +
      (rules.bully
        ? rivals.filter((u) => u.rooted).length * rules.bully * 0.6
        : 0)
    : 0
  // Alliance's wider card pool and one-time general power already create many
  // swing turns. Discount speculative evolution payoffs in that format;
  // the board-read still chooses between actual useful stage effects.
  return (
    clamp(
      abilities +
        passive +
        (clashEffectivePlayCost(s, side, card) === 0 ? 3 : 0),
      -6,
      14,
    ) * (s.format === 'alliance' ? 0.35 : 0.65)
  )
}

/** The CPU fires its faction power once its value reaches this. */
export const CLASH_CPU_POWER_THRESHOLD = 7
/** Baseline retained for paired, seed-and-seat-controlled CPU evaluations. */
export type ClashCpuPolicy = 'baseline' | 'evolution-aware'

/** A conservative estimate for the current tap decision, without advancing RNG. */
function cpuTapPayoff(s: ClashState, u: ClashUnit, action: EvoAction): number {
  const ctx: EvoContext = {
    side: u.side,
    lane: u.lane,
    cardId: u.cardId,
    level: u.level,
    self: u,
  }
  // randomFoe rolls the match RNG in the engine; an estimate must not.
  const targets = (to: EvoScope) =>
    to === 'randomFoe'
      ? s.units.filter((v) => v.side !== u.side && v.hp > 0).slice(0, 1)
      : evoScope(s, ctx, to)
  // slime-city/t-081: Silas, 2026-12-01 PT: "We still aren't playing well
  // with tap effects." The CPU weighs every tap action, not only heals and
  // damage, so tap fighters actually tap when the effect beats a strike.
  // Allies that still strike this turn turn a power surge into damage.
  const striking = (v: ClashUnit) =>
    v.side === u.side &&
    v.uid !== u.uid &&
    !v.attacked &&
    !v.rooted &&
    !v.fresh &&
    clashPower(s, v) > 0
  switch (action.do) {
    case 'if':
      return evoCondition(s, ctx, action.cond)
        ? action.then.reduce((value, a) => value + cpuTapPayoff(s, u, a), 0)
        : 0
    case 'chance':
      return (
        (action.p / 100) *
        action.then.reduce((value, a) => value + cpuTapPayoff(s, u, a), 0)
      )
    case 'heal':
      return targets(action.to).reduce(
        (value, target) => value + Math.min(action.n, target.maxHp - target.hp),
        0,
      )
    case 'boss':
      return action.n * 1.2
    case 'mend':
      return Math.min(action.n, clashBossCap(s, u.side) - s.boss[u.side])
    case 'damage':
      return targets(action.to).reduce((value, target) => {
        if (target.side === u.side) return value - action.n
        const dealt = Math.max(
          0,
          action.n - (action.pierce ? 0 : target.armor) - (target.guard ?? 0),
        )
        if (dealt >= target.hp) return value + target.hp + 2 + target.attack
        return value + dealt
      }, 0)
    case 'guard':
      return targets(action.to).length * action.n * 0.5
    case 'armor':
      return targets(action.to).length * action.n * 1.2
    case 'draw':
      return action.n * 1.5
    case 'trash':
      return action.whose === 'rival' ? action.n * 0.4 : -action.n * 0.2
    case 'duplicate':
      return 0.8
    case 'cull':
      return action.whose === 'rival' ? 1.5 : 0.4
    case 'stun':
      return targets(action.to).reduce(
        (value, target) =>
          target.side === u.side || target.rooted
            ? value
            : value + clashPower(s, target) * 0.8 + 0.5,
        0,
      )
    case 'power':
      return targets(action.to).reduce(
        (value, target) =>
          action.lasting
            ? value + action.n * 1.5
            : striking(target)
              ? value +
                action.n * (unitAt(s, opponent(u.side), target.lane) ? 0.8 : 1)
              : value,
        0,
      )
    case 'devolve':
      return targets(action.to).reduce(
        (value, target) =>
          target.side !== u.side && target.level >= 2 ? value + 3 : value,
        0,
      )
    case 'steal':
      return targets(action.to).reduce(
        (value, target) =>
          target.side !== u.side && target.level >= 2
            ? value + 3 + action.power * 1.5 + action.life
            : value,
        0,
      )
    case 'levelUp':
      return targets(action.to).reduce(
        (value, target) =>
          target.side === u.side && target.level < CLASH_MAX_LEVEL
            ? value + 3
            : value,
        0,
      )
    case 'bounce':
      return targets(action.to).reduce(
        (value, target) =>
          target.side !== u.side
            ? value + clashPower(s, target) + target.level
            : value,
        0,
      )
    case 'countdown': {
      const done = (u.counters?.[u.cardId] ?? 0) + 1 >= action.n
      return done
        ? action.then.reduce(
            (value, next) => value + cpuTapPayoff(s, u, next),
            0,
          )
        : 1
    }
    case 'charm':
      // A charm with no free alley to land in does nothing.
      return nearestFreeAlley(s, u.side, u.lane) < 0
        ? 0
        : targets(action.to).reduce(
            (value, target) =>
              target.side !== u.side &&
              (action.maxLife === undefined || target.hp <= action.maxLife)
                ? value + clashPower(s, target) + target.hp * 0.3
                : value,
            0,
          )
    case 'summon':
      return (action.attack + action.hp) * 0.4
    case 'pounce':
      return clashPower(s, u) * (unitAt(s, opponent(u.side), u.lane) ? 1 : 0)
    case 'duel':
      return targets(action.to).reduce((value, target) => {
        const mine = clashPower(s, u)
        return (
          value +
          (mine >= target.hp + target.armor ? 3 + target.attack : mine * 0.4) -
          (clashPower(s, target) >= u.hp + u.armor ? 3 : 0)
        )
      }, 0)
    case 'shift': {
      const across = unitAt(s, opponent(u.side), u.lane)
      return across && clashPower(s, across) >= u.hp + u.armor ? 2 : 0
    }
    case 'lay':
      return clashLayLane(s, u.side) < 0 ? 0 : action.n * 0.9
    default:
      return 0
  }
}
/** t-079: a hand-built trap's effect on the foe expected to spring it. */
function cpuTrapEffectValue(
  s: ClashState,
  side: Side,
  card: Card,
  level: number,
  lane: number,
  foe: ClashUnit,
  power: number,
): number {
  const rule = clashTrapRule(card.id)
  const left = foe.hp - Math.max(0, power - foe.armor)
  let value =
    rule?.devour && left <= 0 ? 1.5 + (has(foe, 'volatile') ? 1 : 0) : 0
  if (left <= 0) return value
  for (const a of clashTrapEffects(card.id, level)) {
    if (a.do === 'push') value += 1.2
    if (a.do === 'devolve' && foe.level > 1) value += 3
    if (a.do === 'trash') value += a.n * 0.6
    if (a.do === 'promote') value += 1.2
    if (
      a.do === 'charm' &&
      (a.maxLife === undefined || left <= a.maxLife) &&
      nearestFreeAlley(s, side, lane) >= 0
    )
      value += 3 + clashPower(s, foe) * 1.5 + left * 0.3
  }
  return value
}

/**
 * slime-city/t-041: a two-slot spell or piece of gear spends the whole turn,
 * so it is judged against what those two slots would otherwise buy: the best
 * pair of one-slot plays (distinct cards, distinct alleys), at full matchup
 * value. The old per-slot halving (score / 2) made it beat the best single
 * one-slot play at half value, which left every crew's two-slot specials
 * unplayed in constructed QA. Two-slot fighters keep the per-slot rule: the
 * fighter score is linear in stat budget, so a doubled body already scores
 * about double, and pairing them at full value overplayed starter heavies.
 * A special must clear the pair by CLASH_CPU_TWO_SLOT_MARGIN: the pair spreads
 * across two alleys, and constructed QA showed a zero margin let the Riot
 * heavy deck spend whole turns on marginal blasts (crew 41.6%, under the 42%
 * band). Margin 2 read 3,120 bouts: dead two-slot cards 13 -> 6, Riot 42.6%.
 * 2026-11-19 PT: back to 0. Later Riot and Undertow fixes (kind_robots#5315)
 * lifted Riot, and the margin had become the main reason 18 two-slot cards
 * sat near-dead (under 3% of their bouts). Margin 0 on 3,120 bouts: near-dead
 * 18 -> 8, held-out +5000 dead 2 -> 0 and near-dead 16 -> 7, +9000 dead 2 -> 0
 * and near-dead 17 -> 6; crews 43.3-55.0% (Riot 43.3%, riot/heavy 32.2 ->
 * 27.9%), first seat 52.3%; the 4,500-game starter balance report is
 * unchanged.
 */
export const CLASH_CPU_TWO_SLOT_MARGIN = 0
/**
 * A two-play fighter is weighed against twice the best one-play option;
 * this share of the second-best one-play option softens that when the pair
 * is uneven (the one-vs-two-play audit, 2026-12-01 PT: two-play fighters
 * were chosen in a median 16% of the games they sat in).
 */
export const CLASH_CPU_TWO_SLOT_FIGHTER_PAIR = 0.12
export function chooseClashCpuPlay<
  T extends {
    score: number
    card: string
    lane: number
    slots: number
    fighter: boolean
  },
>(candidates: T[]): T | undefined {
  let bestOne: T | undefined
  for (const c of candidates)
    if (c.slots < 2 && (!bestOne || c.score > bestOne.score)) bestOne = c
  let partner = 0
  if (bestOne)
    for (const c of candidates)
      if (
        c.slots < 2 &&
        c.card !== bestOne.card &&
        c.lane !== bestOne.lane &&
        c.score > partner
      )
        partner = c.score
  const one = bestOne?.score ?? 0
  let best = bestOne
  let margin = bestOne ? 0 : -Infinity
  for (const c of candidates) {
    if (c.slots < 2) continue
    const m = c.fighter
      ? c.score / 2 - one + partner * CLASH_CPU_TWO_SLOT_FIGHTER_PAIR
      : c.score - one - partner - CLASH_CPU_TWO_SLOT_MARGIN
    if (m > margin) {
      best = c
      margin = m
    }
  }
  return best
}

/**
 * slime-city/t-041: the CPU's read of a blast's splash, mirroring the
 * resolver. Every blast deals 1 to the rival fighters beside the target
 * (Confetti L2+ deals 2); splash:'all' blasts also deal 1 to the caster's own
 * fighters beside it, and Confetti hits its adjacent allies (every ally at
 * L3; Mosh L2+ reaches rivals two alleys out and L3 hits every ally). Armor and guard soak splash exactly as in damage(). Before this the
 * CPU scored a blast on its target alone, so it fired splash:'all' cards into
 * its own wounded fighters and undervalued blasts into a crowded rival line.
 */
function cpuBlastSplashValue(
  s: ClashState,
  side: Side,
  card: Card,
  id: string,
  level: number,
  lane: number,
): number {
  const foeSide = opponent(side)
  const soak = (u: ClashUnit, n: number) =>
    Math.max(0, n - (u.armor + (u.guard ?? 0)))
  const pop = (u: ClashUnit, n: number) => {
    const dealt = soak(u, n)
    if (dealt <= 0) return 0
    return dealt >= u.hp ? 2 + u.attack * 0.5 : dealt * 0.6
  }
  let value = 0
  if (id === 'mosh') {
    const hits = s.units
      .filter((u) => u.side === foeSide && Math.abs(u.lane - lane) === 1)
      .map((u) => pop(u, clashBalance(card, level).power))
      .sort((a, b) => b - a)
    return (level === 3 ? hits : hits.slice(0, 1)).reduce((a, b) => a + b, 0)
  }
  const conga = id === 'firebreak-parade'
  const rivalSplash =
    id === 'confetti'
      ? CONFETTI_SPLASH[clamp(level, 1, 3) - 1]!
      : conga
        ? CONGA_SPLASH[clamp(level, 1, 3) - 1]!
        : 1
  for (const u of s.units)
    if (
      u.side === foeSide &&
      (conga ? u.lane !== lane : Math.abs(u.lane - lane) === 1)
    )
      value += pop(u, rivalSplash)
  for (const u of s.units) {
    if (u.side !== side) continue
    const beside = Math.abs(u.lane - lane) === 1
    let hits = 0
    if (id === 'confetti') {
      if (level === 3 || beside) hits++
    } else if (clashSplashHitsAllies(card, id, level) && beside) hits++
    if (hits) value -= pop(u, hits) * 1.2
  }
  return value
}

/** Deterministic CPU using public fighters + only its own hand. */
export function chooseClashCpu(
  s: ClashState,
  side: Side = 'enemy',
  policy: ClashCpuPolicy = 'evolution-aware',
): ClashCommand {
  if (s.victor || s.active !== side) return { t: 'end', side }
  if (s.phase === 'attack')
    return nextClashStrike(s, side) >= 0
      ? { t: 'strike', side }
      : { t: 'end', side }
  const threshold = s.round >= 10 ? 1 : CLASH_CPU_POWER_THRESHOLD
  let fire: { value: number; lane: number; team: TeamId } | undefined
  for (const team of clashPowers(s, side)) {
    if (clashPowerSpent(s, side, team)) continue
    const { value, lane } = clashPowerValue(s, side, team)
    if (
      value >= threshold &&
      (!fire || value > fire.value) &&
      canClashPower(s, side, lane, team)
    )
      fire = { value, lane, team }
  }
  if (fire)
    return fire.team === s.teams[side]
      ? { t: 'power', side, lane: fire.lane }
      : { t: 'power', side, lane: fire.lane, team: fire.team }
  // A ready fighter can do something useful instead of attacking.
  // Judge the actual wounded targets and lane, not the ability's flavor text.
  for (const fighter of s.units.filter((u) => u.side === side)) {
    if (!canClashActivate(s, side, fighter.uid)) continue
    const taps = evoStages(fighter).flatMap(({ st }) =>
      st.abilities.filter((a) => a.when === 'tap'),
    )
    const gain = taps.reduce(
      (value, ability) =>
        value +
        ability.do.reduce(
          (sum, action) => sum + cpuTapPayoff(s, fighter, action),
          0,
        ),
      0,
    )
    const strikeValue =
      clashPower(s, fighter) *
      (unitAt(s, opponent(side), fighter.lane) ? 0.65 : 0.9)
    if (gain > Math.max(1.1, strikeValue))
      return { t: 'activate', side, uid: fighter.uid }
  }
  // PROWL: step to a better matchup when one is next door. It never reads
  // hidden traps; a rival trap in the new alley is a real risk.
  for (const fighter of s.units.filter(
    (u) => u.side === side && has(u, 'prowl'),
  )) {
    const value = (lane: number): number => {
      const foe = unitAt(s, opponent(side), lane)
      const power = clashPower(s, fighter)
      if (!foe) return power * 0.9
      return (
        (power >= foe.hp + foe.armor ? 3 + foe.attack : 0) +
        (clashPower(s, foe) >= fighter.hp + fighter.armor ? -2.5 : 0) +
        power * 0.3
      )
    }
    const here = value(fighter.lane)
    const best = [fighter.lane - 1, fighter.lane + 1]
      .filter((lane) => canClashMove(s, side, fighter.uid, lane))
      .map((lane) => ({ lane, gain: value(lane) - here }))
      .sort((a, b) => b.gain - a.gain || a.lane - b.lane)[0]
    if (best && best.gain > 1.5)
      return { t: 'move', side, uid: fighter.uid, lane: best.lane }
  }
  const foeSide = opponent(side)
  const candidates: {
    score: number
    card: string
    lane: number
    slots: number
    fighter: boolean
    choice?: 1
  }[] = []
  for (const id of s.hands[side]) {
    const card = cardById(id)
    const b = clashBalance(card, clashLevel(s, side, id), s.balanceVersion ?? 1)
    for (let lane = 0; lane < CLASH_LANES; lane++) {
      if (!canClashPlay(s, side, id, lane)) continue
      const mine = unitAt(s, side, lane)
      const foe = unitAt(s, foeSide, lane)
      const rig =
        card.kind === 'equipment' && !mine
          ? clashRigBody(id, b.level)
          : undefined
      let score: number
      if (rig) {
        // A rig is judged as the small fighter it becomes.
        const version = s.balanceVersion ?? 1
        const attack =
          rig.attack +
          (card.effect === 'grant'
            ? clashGrantPower(b.level, version)
            : card.effect === 'sharpen' || card.effect === 'boost'
              ? b.bonus
              : 0)
        const plating =
          card.effect === 'armor' ? clashArmorGain(id, b.level, version) : 0
        score = 0.5 + attack * 1.2 + rig.hp * 0.4 + plating * 1.2
        if (foe) {
          const foePower = clashPower(s, foe)
          if (attack >= foe.hp + foe.armor) score += 3 + foe.attack
          if (foePower >= rig.hp + plating) score -= 2.5
          score += foePower * 0.6
        } else score += attack * 0.9
      } else if (card.kind === 'creature') {
        score = 2 + b.attack * 1.2 + b.hp * 0.5 + b.armor * 1.5
        if (mine) score -= 3 + mine.attack * 1.2 + mine.hp * 0.5
        if (foe) {
          const foePower = clashPower(s, foe)
          if (b.attack >= foe.hp + foe.armor) score += 3 + foe.attack
          if (foePower >= b.hp + b.armor) score -= 2.5
          // Blocking also shields our boss from that fighter's next strike.
          score += foePower * 0.6
        } else score += b.attack * 0.9
        // A pacifist tapper's value is its tap: it never strikes at all.
        const stage = clashEvolutionStage(id, b.level)
        if (
          stage?.static?.pacifist &&
          stage.abilities.some((a) => a.when === 'tap')
        )
          score += 1.5
        if ((card.keywords ?? []).includes('swarm'))
          score += s.units.some(
            (u) => u.side === side && Math.abs(u.lane - lane) === 1,
          )
            ? 1.5
            : 0
      } else if (card.kind === 'trap') {
        score =
          foe && !mine
            ? 2 +
              Math.min(b.power, foe.hp) +
              (b.power >= foe.hp + foe.armor ? 2 : 0)
            : mine
              ? 0.4
              : 1.4
        const trapRule = clashTrapRule(id)
        // A GUARD trap behind our fighter springs on the foe that strikes it.
        if (foe && mine && trapRule?.trigger === 'guard' && !foe.rooted)
          score =
            1.6 +
            Math.min(b.power, foe.hp) +
            (b.power >= foe.hp + foe.armor ? 2 : 0)
        if (!foe && trapRule?.trigger === 'perimeter')
          score +=
            [lane - 1, lane + 1].filter(
              (next) => inside(next) && !unitAt(s, foeSide, next),
            ).length * 0.4
        if (foe && (!mine || trapRule?.trigger === 'guard'))
          score += cpuTrapEffectValue(
            s,
            side,
            card,
            b.level,
            lane,
            foe,
            b.power,
          )
        // Value the snare's real payoff on the fighter that will spring it.
        if (foe && !mine) {
          if (isArmorCutterSnare(card)) {
            if (foe.armor > 0) score += 1.5
            if (has(foe, 'volatile')) score += 1.5
          }
          if (card.roots && !foe.snareWard) score += clashPower(s, foe) * 0.4
        }
      } else if (card.effect === 'scan')
        // With no trap to disarm a scan still draws a card.
        score = s.traps.some((t) => t.side === foeSide && t.lane === lane)
          ? 5
          : 4
      else if (aim(card) === 'own') {
        const across = unitAt(s, foeSide, lane)
        score =
          1.5 +
          (mine?.attack ?? 0) * 0.6 +
          (across ? 0.5 : 1.5) +
          (card.effect === 'heal' && mine
            ? Math.min(b.power, mine.maxHp - mine.hp) * 1.2 - 1.5
            : 0)
        if (
          (s.format !== 'alliance' || card.kind === 'equipment') &&
          mine &&
          card.effect === 'grant'
        ) {
          const missing = (card.grants ?? []).filter(
            (keyword) => !mine.keywords.includes(keyword),
          )
          // PIERCE only bypasses armor: against an unarmored lane it is
          // a discounted future benefit, not a full-strength upgrade.
          // Keep other keywords' existing value to isolate this tuning.
          score +=
            missing.reduce(
              (value, keyword) =>
                value +
                (keyword === 'pierce' && (!across || across.armor <= 0)
                  ? 2.6
                  : 2.8),
              0,
            ) +
            clashGrantPower(b.level, s.balanceVersion ?? 1) * 1.25
          if (!missing.length && b.level === 1 && s.balanceVersion !== 2)
            score -= 3
        }
        if (mine && card.kind === 'equipment') {
          // Gear survives turns; its price cannot be assessed as one small
          // immediate spell. Reward protecting a healthy, productive fighter.
          score +=
            1.8 + Math.min(mine.attack, 6) * 0.55 + (mine.hp >= 6 ? 1 : 0)
          // t-079: what the gear asks of its placement.
          const rule = clashGearRule(id)
          const neighbors = s.units.filter(
            (u) => u.side === side && Math.abs(u.lane - lane) === 1,
          ).length
          if (rule?.relay) score += neighbors ? 0.6 : 0
          if (rule?.grants?.some((k) => !has(mine, k))) score += 1
          for (const st of [
            clashGearStage(id, b.level),
            clashEvolutionStage(id, b.level),
          ]) {
            if (!st) continue
            if (st.abilities.some((a) => a.when === 'tap')) score += 0.5
            const r = st.static
            if (r?.lone) score += neighbors ? 0 : r.lone * 1.1
            if (r?.flanked) score += neighbors === 2 ? r.flanked * 1.1 : 0
          }
        }
        if (
          (s.format !== 'alliance' || card.kind === 'equipment') &&
          mine &&
          (card.effect === 'sharpen' || card.effect === 'boost')
        )
          score +=
            card.kind === 'equipment'
              ? Math.min(b.bonus, Math.max(0, 10 - mine.attack)) * 1.8
              : across
                ? b.power * 0.7
                : 0
        if (
          (s.format !== 'alliance' || card.kind === 'equipment') &&
          mine &&
          card.effect === 'armor'
        )
          score +=
            s.balanceVersion === 2
              ? Math.min(
                  clashArmorGain(id, b.level, 2),
                  Math.max(0, 3 - mine.armor),
                ) *
                  2 +
                Math.min(clashArmorHeal(b.level, 2, id), mine.maxHp - mine.hp)
              : Math.max(0, 3 - mine.armor) * 2
      } else
        score =
          2.2 +
          (foe && b.power >= foe.hp + foe.armor
            ? 5 + foe.attack
            : b.power * 0.8) +
          (foe && !mine ? 1 : 0) +
          // Stunning a big hitter silences its next strike and counterattack.
          (card.effect === 'root' &&
          foe &&
          !foe.rooted &&
          clashPower(s, foe) >= 5
            ? clashPower(s, foe) * 0.3
            : 0) +
          (card.effect === 'blast'
            ? cpuBlastSplashValue(s, side, card, id, b.level, lane)
            : 0)
      // A choose-one evolves toward the actual board, not a generic glow.
      const prefer = clashEvolutionChoice(id, b.level)
        ? clashEvolutionCpuPick(id)
        : undefined
      const choice =
        prefer &&
        !evoCondition(s, { side, lane, cardId: id, level: b.level }, prefer)
          ? (1 as const)
          : undefined
      if (s.format === 'alliance') {
        if (policy === 'baseline') {
          // Exact pre-change comparator for paired match/seat experiments.
          const evolved = clashEvolutionStage(id, b.level)
          if (evolved?.abilities.some((ability) => ability.when === 'enter'))
            score += b.level >= 3 ? 2.5 : 1.2
        } else {
          // A read-only estimate respects actual targets and conditions.
          // Keep the extra value bounded: two crew powers already make
          // Alliance swingy, and expensive combo cards still need fighters.
          score += clamp(
            cpuEvolutionPayoff(s, side, card, lane, b.level, choice ?? 0),
            -2,
            3,
          )
          if (b.level === 1)
            score += clamp(
              Math.max(0, cpuEvolutionPayoff(s, side, card, lane, 2, 0)) * 0.12,
              0,
              0.7,
            )
        }
      } else {
        score += cpuEvolutionPayoff(s, side, card, lane, b.level, choice ?? 0)
        // Reward deliberate future leveling without counting it as immediate.
        if (b.level === 1)
          score +=
            Math.max(0, cpuEvolutionPayoff(s, side, card, lane, 2, 0)) * 0.2
      }
      if (card.kind === 'creature') score += cpuFusionBonus(s, side, id, lane)
      candidates.push({
        score,
        card: id,
        lane,
        slots: clashEffectivePlayCost(s, side, card),
        fighter: card.kind === 'creature',
        ...(choice ? { choice } : {}),
      })
    }
  }
  const best = chooseClashCpuPlay(candidates)
  return best
    ? best.choice
      ? { t: 'play', side, card: best.card, lane: best.lane, choice: 1 }
      : { t: 'play', side, card: best.card, lane: best.lane }
    : { t: 'pass', side }
}
