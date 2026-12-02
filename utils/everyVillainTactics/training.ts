import { IDENTITY_ARCS } from '~/utils/cometAcademy/identityArcs'
import {
  VILLAIN_HENCHMEN,
  henchmanForVillain,
} from '~/utils/cometAcademy/villainHenchmen'
import { campaignStagesFor } from '~/utils/cometAcademy/identityCampaignStages'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'
import {
  signatureCounterPoint,
  signatureThreatCells,
  signatureThreatFor,
} from './signatureLieutenant'
import {
  FIRST_BELL_MAP,
  chanceFrom,
  clearSuppression,
  gridDistance,
  inside,
  lineOfSight,
  moveAP,
  pathDistance,
  prepareOverwatch,
  reachableCells,
  refreshTurn,
  resolveAttack,
  resolveOverwatch,
  recordSquadDamage,
  takeCover,
  tileAt,
  type Chance,
  type Fighter,
  type Point,
  type Status,
  type TacticalMap,
} from './combat'
import {
  MUTANT_CREW_TELLS,
  mutantActiveAt,
  mutantBadgeBlocks,
  mutantCrewCells,
  mutantCrewKind,
  mutantCrewWarningAt,
  mutantShieldFor,
} from './mutantCrews'
import {
  ALIEN_CREW_TELLS,
  alienActiveAt,
  alienCrewCells,
  alienCrewKind,
  alienCrewWarningAt,
  alienMovementSurcharge,
} from './alienCrews'
import {
  PSYCHIC_CREW_TELLS,
  psychicActiveAt,
  psychicCrewKind,
  psychicCrewWarningAt,
  psychicDecoyFor,
  psychicShelfLandings,
  psychicShotMap,
} from './psychicCrews'
import type { StageDraft } from './studio'
import { personalCastFor, personalPartnerCast } from './personalCasts'
import { environmentalOrigin } from './environmentalOrigins'
import {
  chooseFireSpread,
  fieldMap,
  incomingSpawns,
  initialField,
  inZone,
  isWaterLive,
  rulesFor,
  shoveTarget,
  waveUnitSeed,
  type FieldState,
  type StageRules,
} from './stageRules'
import {
  applyTacticalProfile,
  bestPowerPlay,
  previewPower,
  powerBlocker,
  powerTargets,
  tacticFor,
  tickPowerCooldowns,
  usePower,
  type PowerPreview,
  type TacticalRole,
} from './powers'

export type Team = 'squad' | 'rival'
export type Mode = 'move' | 'fire' | 'power'
export type Cell = Point
export type Unit = Fighter & {
  identity: string
  team: Team
  maxHp: number
  henchmanName?: string
  /** The canonical owner of a versioned lair encounter. */
  lairMastermind?: true
  henchmanType?:
    | 'burrow'
    | 'phase'
    | 'windup'
    | 'cinder'
    | 'hush'
    | 'drytap'
    | 'countdown'
    | 'mistake'
    | 'jingle'
  jingleMutedUntil?: number
  errorTarget?: Cell | null
  countdownMid?: Cell | null
  countdownFinish?: Cell | null
  drytapTarget?: Cell | null
  drytapSlick?: Cell | null
  cinderTarget?: Cell | null
  magicCrewTarget?: Cell | null
  techCrewTarget?: Cell | null
  techCrewActive?: Cell | null
  magicCrewRule?: 'fire' | 'move' | 'guard' | null
  psychicCrewTarget?: Cell | null
  psychicCrewCounter?: Cell | null
  psychicCrewActive?: Cell | null
  alienCrewTarget?: Cell | null
  alienCrewCounter?: Cell | null
  alienCrewActive?: Cell | null
  alienCrewLink?: [string, string] | null
  mutantCrewTarget?: Cell | null
  mutantCrewActive?: Cell | null
  hushTarget?: Cell | null
  burrowTarget?: Cell | null
  /** Clock-face exit a teleporting ronin will phase into next turn. */
  phaseTarget?: Cell | null
  phaseVictim?: string | null
  /** A wind-up toy that just stamped must rewind its key for a turn. */
  windupRewinding?: boolean
  /** Stood down after their named captain was routed (one per crew). */
  crewDefected?: boolean
  lieutenantName?: string
  /** The warning ring is visible for a whole player turn before seismic impact. */
  seismicTarget?: Cell | null
  seismicChargeHp?: number
  signatureBoss?: SignaturePowerId
  signatureTarget?: Cell | null
  signatureCounter?: Cell | null
  signatureChargeHp?: number
  signatureCooldown?: boolean
  /** The defector can unleash their signature pattern only once per mission. */
  signatureSupportUsed?: boolean
  /** Heroes carry a tactical role and one signature active (see powers.ts).
   * Henchmen, lieutenants and older saves leave these unset. */
  role?: TacticalRole
  power?: SignaturePowerId
  powerCooldown?: number
  powerSpent?: boolean
}
export type Civilian = {
  id: string
  name: string
  x: number
  y: number
  status: 'waiting' | 'rescued' | 'lost'
}
export type TrainingState = {
  map: TacticalMap
  stageId: string | null
  turnLimit: number | null
  units: Unit[]
  selected: string
  hover: Cell | null
  mode: Mode
  turn: number
  seed: number
  phase: 'active' | 'victory' | 'defeat'
  log: string
  events: string[]
  /** One-shot triggers that already fired, so a reload never replays them.
   * Optional because Prom of Doom battles saved before it lack the field. */
  fired?: string[]
  /** One-shot bystanders; absent for battles without an evacuation goal. */
  civilians?: Civilian[]
  /** Live studio rules (props, hazards, waves, victory) copied from the
   * stage, and their runtime state. Absent for battles without them. */
  rules?: StageRules
  field?: FieldState
  /** Story flags set by authored scene choices (see sceneGraph). */
  flags?: string[]
  /** Historical squad HP actually lost, including wounds later healed. Older
   * saves leave this unset and cannot retroactively claim a flawless run. */
  damageTaken?: number
  /** New Crossfire roster; absent in historical saves and standalone battles. */
  crossfireCast?: 1 | 2
  crossfirePartner?: string
  impact: {
    attacker: string
    target: string
    hit: boolean
    serial: number
  } | null
}
export type ShotPreview = Chance & { target: string }
/** Every trigger id a save may record as already fired. */
export const KNOWN_TRIGGERS: readonly string[] = [
  'fire-alarm',
  'story:arrival',
  'story:alarm',
  'story:reckoning',
  'story:victory',
  'story:defeat',
]
export function recordTrigger(state: TrainingState, id: string) {
  if (state.fired && !state.fired.includes(id)) state.fired.push(id)
}
/** Picnic Panic's scene triggers fire only in Picnic Panic; the same
 * burrowers and civilians appear in other stages without its scenes. */
function picnicTrigger(state: TrainingState, id: string) {
  if (state.fired?.includes('picnic:opening')) recordTrigger(state, id)
}
export const WIDTH = FIRST_BELL_MAP.width
export const HEIGHT = FIRST_BELL_MAP.height
export const boardCells: Cell[] = Array.from(
  { length: WIDTH * HEIGHT },
  (_, i) => ({
    x: i % WIDTH,
    y: Math.floor(i / WIDTH),
  }),
)
export function terrainAt(
  p: Cell,
  map = FIRST_BELL_MAP,
): 'wall' | 'cover' | 'floor' {
  const tile = tileAt(map, p)
  return tile.wall ? 'wall' : tile.cover ? 'cover' : 'floor'
}
export const elevationAt = (p: Cell, map = FIRST_BELL_MAP) =>
  tileAt(map, p).elevation
export function personFor(unit: Unit) {
  return IDENTITY_ARCS.find((person) => person.signature === unit.identity)!
}
export const aliasFor = (unit: Unit) =>
  unit.lieutenantName ??
  unit.henchmanName ??
  (unit.lairMastermind
    ? personFor(unit).villain.alias
    : personFor(unit).hero.alias)
/** How each one-hit henchman tier reads on its card and how to beat it.
 * Named lieutenants are the exception to one-hit and never use these. */
export const HENCHMAN_TELLS: Record<
  NonNullable<Unit['henchmanType']>,
  { crest: string; label: string; tell: string }
> = {
  burrow: {
    crest: '♢',
    label: 'BURROWER',
    tell: 'Digs one turn and surfaces at its dust ring the next, dragging any family beside the ring underground. Stand on the ring to cave it in.',
  },
  phase: {
    crest: '⧗',
    label: 'TELEPORTER',
    tell: 'Marks a clock-face exit on the side a hero’s cover misses, then phases through it. Stand on the exit to jam it.',
  },
  cinder: {
    crest: '!',
    label: 'CLAIM CINDER',
    tell: 'Stamps an INSURED tile within three tiles and sight. It ignites on the next enemy turn. Leave the tile, find water, or disarm the one-hit clerk.',
  },
  jingle: {
    crest: '♫',
    label: 'JINGLEJACK',
    tell: 'Two connected singers relay Chorus’s attacks for two extra weapon-range tiles. Stand on a route to block their approach, disarm either singer, or silence an adjacent relay for one AP.',
  },
  mistake: {
    crest: '⊞',
    label: 'MISTAKE MAKER',
    tell: 'Marks a cross of tiles around a fixed calculation. Next enemy turn heroes inside suffer one damage. Step away, erase the calculation from on or beside its center for one AP, or disarm the drone.',
  },
  countdown: {
    crest: '⏱',
    label: 'NINETY-SECONDER',
    tell: 'Rings a countdown bell and marks two dash landings. Next enemy turn it spends one AP on each legal dash and suppresses heroes beside the finish. Stand on either marked landing, or interrupt the bell from beside the skater for one AP.',
  },
  drytap: {
    crest: '⊗',
    label: 'DRYTAP OCTOPUS',
    tell: 'Marks a wet tile to siphon next turn, leaving slick ground that costs one extra movement AP. Stand on or beside the marked red valve and shut it off for one AP, or disarm the octopus.',
  },
  hush: {
    crest: '≈',
    label: 'HUSHWING',
    tell: 'Marks a three-tile corridor within sight. Next turn, heroes still in that lane are suppressed. Step away or disarm the one-hit moth.',
  },
  windup: {
    crest: '⚙',
    label: 'WIND-UP TOY',
    tell: 'Swarms and blocks, but never shoots. A mascot that starts its turn beside a hero stamps a seal on their signature power, then rewinds for a turn. Topple it first or step away; basic actions still work.',
  },
}
/** The one-hit tier a unit belongs to, or null for heroes and lieutenants. */
const MAGIC_CREW_TELLS = {
  'magic-fire': {
    crest: '✹',
    label: 'WICKLING',
    warning: 'CANDLE',
    tell: 'Marks a three-tile candle chain. Next rival turn it burns heroes on the chain. Move away, douse any link with water, or disarm the candle goblin.',
  },
  'magic-air': {
    crest: '☁',
    label: 'MARGINALIA NIMBUS',
    warning: 'INK',
    tell: 'Marks an ink cloud around a hero. Next rival turn exposed heroes in the cloud are suppressed. Move away, shelter in cover, or disarm the cloud librarian.',
  },
  'magic-earth': {
    crest: '✂',
    label: 'QUILTED DOORSTEP GOBLIN',
    warning: 'SEAM',
    tell: 'Stitches a vertical seam that pulls heroes one legal step toward the goblin. Leave the seam, hunker down to brace, or rout the stitcher.',
  },
  'magic-water': {
    crest: '◈',
    label: 'GLASS DOUBLE',
    warning: 'MIRROR',
    tell: 'Copies a hero’s position. If the tile is empty next turn, a watery double strikes a nearby visible hero for one damage. Occupy the rippling tile, get out of reach, or rout the caster.',
  },
  'magic-discipline': {
    crest: '♧',
    label: 'BELLBOUND NOVICE',
    warning: 'CHIME',
    tell: 'Marks one square for a chime that seals the signature ability of a hero who stays. Step away or silence the bell by routing it.',
  },
  'magic-genius': {
    crest: '◇',
    label: 'PRIMELET',
    warning: 'PROOF',
    tell: 'Draws a square proof. The inner cross takes one damage if the four corners close. Stand on any vertex to break the proof, leave the area, or rout the polyhedron.',
  },
  'magic-birthright': {
    crest: '❖',
    label: 'HEIRLOOM HEX',
    warning: 'RULE',
    tell: 'Pins a rule against repeating a hero’s previous move, shot or guard on the marked square. Read the rule, choose a different action, leave the square, or rout the crest.',
  },
  'magic-social': {
    crest: '♬',
    label: 'ENCORE HAND',
    warning: 'CLAP',
    tell: 'Marks an adjacent rival for a double-speed one-AP advance next rival turn. Rout the clapping hand, block the route, or displace its partner before the encore.',
  },
} as const
type MagicCrewKind = keyof typeof MAGIC_CREW_TELLS

export function magicCrewKind(unit: Unit): MagicCrewKind | null {
  if (
    unit.team !== 'rival' ||
    unit.maxHp !== 1 ||
    !unit.henchmanName ||
    unit.lieutenantName ||
    unit.henchmanType
  )
    return null
  return Object.prototype.hasOwnProperty.call(MAGIC_CREW_TELLS, unit.identity)
    ? (unit.identity as MagicCrewKind)
    : null
}

const TECH_CREW_TELLS = {
  'tech-fire': {
    crest: '♨',
    label: 'KILN KITTEN',
    warning: 'SLAG',
    tell: 'Marks a glowing cover tile. Next rival turn slag damages breakable cover on or beside it. Quench it with water, brace on the stamp, or rout the kitten.',
  },
  'tech-air': {
    crest: '✈',
    label: 'AIR-TRAFFIC MAYFLY',
    warning: 'NO-FLY',
    tell: 'Draws a three-tile no-fly lane that seals signature powers until the next squad turn is spent. Leave the lane or rout the drone.',
  },
  'tech-earth': {
    crest: '▦',
    label: 'PERMIT CRAB',
    warning: 'PERMIT',
    tell: 'Marks an entry tile for a temporary barricade. Entering the active barricade costs one extra movement AP. Occupy the permit before construction or flank it.',
  },
  'tech-water': {
    crest: '◉',
    label: 'RESCUE QUACKER',
    warning: 'BUBBLE',
    tell: 'Prepares an opaque bubble around an adjacent rival. The bubble guards and removes marks but prevents firing that turn. Rout the duck or displace its partner.',
  },
  'tech-discipline': {
    crest: '✶',
    label: 'PARADE MEDAL',
    warning: 'RIBBON',
    tell: 'Links a nearby rival into a relay sprint. Next rival turn it can advance at double speed for one AP. Rout the medal, displace the runner, or block the route.',
  },
  'tech-genius': {
    crest: '◐',
    label: 'TADPOLE INTERN',
    warning: 'BOUNCE',
    tell: 'Marks a two-step landing, then ricochets there and leaves a sticky cross of tiles. Entering the puddle costs one extra AP. Occupy the landing or route around the puddle.',
  },
  'tech-birthright': {
    crest: '▣',
    label: 'WARRANTY WISP',
    warning: 'WARRANTY',
    tell: 'Projects a cover warranty onto a nearby rival. The ally trades movement for guard. Move around the protected ally, displace it, or rout the projector.',
  },
  'tech-social': {
    crest: '▷',
    label: 'PLAYBACK PUPPET',
    warning: 'DECOY',
    tell: 'Marks a false silhouette that attracts available overwatch shots next rival turn. Hold your overwatch, occupy the marked tile, or rout the camera.',
  },
} as const
type TechCrewKind = keyof typeof TECH_CREW_TELLS

export function techCrewKind(unit: Unit): TechCrewKind | null {
  if (
    unit.team !== 'rival' ||
    unit.maxHp !== 1 ||
    !unit.henchmanName ||
    unit.lieutenantName ||
    unit.henchmanType
  )
    return null
  return Object.prototype.hasOwnProperty.call(TECH_CREW_TELLS, unit.identity)
    ? (unit.identity as TechCrewKind)
    : null
}

export function henchmanTell(unit: Unit) {
  const tech = techCrewKind(unit)
  if (tech) return { type: tech, ...TECH_CREW_TELLS[tech] }
  const psychic = psychicCrewKind(unit)
  if (psychic) return { type: psychic, ...PSYCHIC_CREW_TELLS[psychic] }
  const alien = alienCrewKind(unit)
  if (alien) return { type: alien, ...ALIEN_CREW_TELLS[alien] }
  const magic = magicCrewKind(unit)
  if (magic) return { type: magic, ...MAGIC_CREW_TELLS[magic] }
  const mutant = mutantCrewKind(unit)
  if (mutant) return { type: mutant, ...MUTANT_CREW_TELLS[mutant] }
  if (!unit.henchmanType || unit.lieutenantName || unit.maxHp !== 1) return null
  return { type: unit.henchmanType, ...HENCHMAN_TELLS[unit.henchmanType] }
}
export const isInside = (p: Cell) => inside(FIRST_BELL_MAP, p)
export const manhattan = gridDistance
export function actorAt(state: TrainingState, point: Cell): Unit | undefined {
  return state.units.find((u) => u.hp > 0 && u.x === point.x && u.y === point.y)
}
export function displayUnitAt(
  state: TrainingState,
  point: Cell,
): Unit | undefined {
  return (
    actorAt(state, point) ??
    state.units.find((u) => u.hp === 0 && u.x === point.x && u.y === point.y)
  )
}
function recordImpact(
  state: TrainingState,
  attacker: Unit,
  target: Unit,
  hit: boolean,
) {
  state.impact = {
    attacker: attacker.id,
    target: target.id,
    hit,
    serial: (state.impact?.serial ?? 0) + 1,
  }
}
export const lineClear = (from: Cell, to: Cell) =>
  lineOfSight(FIRST_BELL_MAP, from, to)
export const walkDistance = (state: TrainingState, from: Cell, to: Cell) =>
  pathDistance(state.map, state.units, from, to)
export function previewShot(
  from: Cell & { statuses?: readonly Status[] },
  target: Unit,
  map = FIRST_BELL_MAP,
): ShotPreview {
  return { target: target.id, ...chanceFrom(map, from, target) }
}
/** Rival shooters that could fire on `unit` if it stood at `point`, using the
 * exact shot formula. Telegraphed attackers (wind-up toys, lieutenants) are
 * excluded because their warnings are drawn on the board separately. */
export function exposureAt(
  state: TrainingState,
  unit: Unit,
  point: Cell,
): Array<Chance & { shooter: string }> {
  return state.units
    .filter(
      (u) =>
        u.team !== unit.team &&
        u.hp > 0 &&
        !magicCrewKind(u) &&
        !mutantCrewKind(u) &&
        !techCrewKind(u) &&
        !alienCrewKind(u) &&
        !psychicCrewKind(u) &&
        u.henchmanType !== 'windup' &&
        u.henchmanType !== 'cinder' &&
        u.henchmanType !== 'hush' &&
        u.henchmanType !== 'drytap' &&
        u.henchmanType !== 'countdown' &&
        u.henchmanType !== 'mistake' &&
        u.henchmanType !== 'jingle' &&
        !u.lieutenantName &&
        !u.signatureBoss,
    )
    .map((u) => ({
      shooter: u.id,
      ...chanceFrom(
        psychicShotMap(state),
        u,
        { ...unit, x: point.x, y: point.y },
        { reachBonus: jingleReachBonus(state, u) },
      ),
    }))
    .filter((shot) => shot.hit > 0)
    .sort((a, b) => b.hit - a.hit || a.shooter.localeCompare(b.shooter))
}
/** The Crossfire backbone keeps its named opponent across chapters.
 * Studio one-shots (including power-specific origins) retain their own cast. */
export const isCrossfireFoilStage = (stage: StageDraft | null): boolean =>
  !!stage &&
  [
    'science-lab',
    'crosswalk-crisis',
    'rooftop-broadcast',
    'under-comet-breach',
    'prom-night-finale',
  ].includes(stage.id)

export type TrainingOptions = {
  /** Replace the first squad slot with this canonical hero. */
  lead?: string
  /** First Bell or Crossfire's five preset chapters: canonical opponent. */
  foil?: string
  /** Apply hero roles and signature powers. Prom of Doom interludes opt out
   * so their saved battles and balance stay exactly as shipped. */
  roles?: boolean
  crossfireCast?: 1 | 2
  crossfirePartner?: string
}
export function trainingState(
  seed = 0x53a1b7,
  stage?: StageDraft,
  options: TrainingOptions = {},
): TrainingState {
  const state = baseTrainingState(seed, stage)
  state.damageTaken = 0
  if (stage?.lairOwner)
    fieldLairRoster(state, stage.lairOwner, stage.lieutenantChallenge === true)
  else fieldLackeyCrew(state, stage)
  if (stage?.civilians?.length)
    state.civilians = stage.civilians.map((c) => ({
      ...c,
      status: 'waiting' as const,
    }))
  if (stage?.scenes === 'picnic-panic') recordTrigger(state, 'picnic:opening')
  const rules = rulesFor(stage)
  if (stage && rules) {
    state.rules = rules
    state.field = initialField(rules)
    state.map = fieldMap(stage.map, rules, state.field)
    state.field.fireNext = chooseFireSpread(state.map, state.field)
  }
  const lead = state.units[0]!
  if (
    options.lead &&
    IDENTITY_ARCS.some((person) => person.signature === options.lead)
  ) {
    lead.identity = options.lead
    // A chosen hero cannot also occupy a supporting squad slot. Preserve
    // First Bell's existing companions when possible; only substitute a
    // supporting identity when it would duplicate the player.
    for (const support of state.units.filter(
      (unit) => unit.team === 'squad' && unit.id !== lead.id,
    )) {
      if (support.identity !== lead.identity) continue
      const replacement = IDENTITY_ARCS.find(
        (person) =>
          !state.units.some(
            (unit) =>
              unit.id !== support.id && unit.identity === person.signature,
          ),
      )
      if (replacement) support.identity = replacement.signature
    }
  }
  const rival = state.units.find((u) => u.team === 'rival')
  if (stage?.id === 'ferris-wheel' && rival) rival.identity = 'accident-fire'
  if (
    (!stage || isCrossfireFoilStage(stage)) &&
    rival &&
    !rival.henchmanName &&
    !rival.lieutenantName &&
    options.foil &&
    isValidFoil(options.foil, lead.identity)
  ) {
    rival.identity = options.foil
    if (isCrossfireFoilStage(stage ?? null)) {
      // Neither the lead nor their named foil can also be a supporting
      // enemy. Fix duplicates in the generic rival slots only; authored
      // bosses/henchmen, First Bell and standalone casts stay untouched.
      for (const other of state.units.filter(
        (unit) =>
          unit.id !== rival.id &&
          unit.team === 'rival' &&
          !unit.henchmanName &&
          !unit.lieutenantName,
      )) {
        if (
          !state.units.some(
            (unit) => unit.id !== other.id && unit.identity === other.identity,
          )
        )
          continue
        const replacement = IDENTITY_ARCS.find(
          (person) =>
            !state.units.some(
              (unit) =>
                unit.id !== other.id && unit.identity === person.signature,
            ),
        )
        if (replacement) other.identity = replacement.signature
      }
    }
  }
  const cast =
    options.crossfirePartner === undefined
      ? personalCastFor(lead.identity)
      : personalPartnerCast(lead.identity, options.crossfirePartner)
  if (
    (options.crossfireCast === 1 || options.crossfireCast === 2) &&
    (options.crossfirePartner === undefined || options.crossfireCast === 2) &&
    options.roles !== false &&
    cast &&
    options.foil === cast.foil &&
    (!stage || isCrossfireFoilStage(stage))
  ) {
    state.crossfireCast = options.crossfireCast
    if (options.crossfireCast === 2 && options.crossfirePartner !== undefined)
      state.crossfirePartner = options.crossfirePartner
    // Version 1 preserves the original First Bell roster for existing saves.
    // Version 2 fields the personal cast from the first battle onward.
    if (stage || options.crossfireCast === 2) {
      const identities = {
        priya: cast.allies[0],
        hattie: cast.allies[1],
        pip: cast.foil,
        vee: cast.rivals[0],
        remy: cast.rivals[1],
      }
      for (const unit of state.units) {
        const identity = identities[unit.id as keyof typeof identities]
        if (identity && !unit.henchmanName && !unit.lieutenantName)
          unit.identity = identity
      }
    }
  }
  if (options.roles !== false)
    for (const unit of state.units)
      if (!unit.henchmanName && !unit.lieutenantName) applyTacticalProfile(unit)
  if (stage?.encounter === 'claim-cinders') {
    const captain = henchmanForVillain('accident-fire').captain
    state.events.unshift(
      captain + ': I keep the receipts that prove who started the fires.',
    )
  }
  return state
}
/** First Bell's default rival lead. */
export const DEFAULT_FOIL = 'accident-air'
/** A foil is any canonical hero not already fighting in the squad. */
export function isValidFoil(foil: string, lead: string): boolean {
  return (
    IDENTITY_ARCS.some((person) => person.signature === foil) &&
    ![lead, 'tech-genius', 'mutant-earth'].includes(foil)
  )
}
/** First Bell has a written rival patrol. Keep its default lead wherever
 * possible, only substituting when the player's own power is that foil.
 * This is a stable authored-stage fallback until the 48 bespoke routes ship. */
export function scriptedFoilFor(lead: string): string {
  const candidates = [DEFAULT_FOIL, 'magic-social', 'tech-fire']
  return (
    candidates.find((signature) => isValidFoil(signature, lead)) ??
    IDENTITY_ARCS.find((person) => isValidFoil(person.signature, lead))!
      .signature
  )
}
/** Canonical one-hit crews fielded as the whole rival line-up. */
const LACKEY_CREWS: Partial<
  Record<
    NonNullable<StageDraft['encounter']>,
    {
      signature: SignaturePowerId
      type:
        | 'phase'
        | 'windup'
        | 'cinder'
        | 'hush'
        | 'drytap'
        | 'countdown'
        | 'mistake'
        | 'jingle'
      ranks: string[]
    }
  >
> = {
  'wombat-ronin': {
    signature: 'alien-discipline',
    type: 'phase',
    ranks: ['Ronin Apprentice', 'Ronin Initiate'],
  },
  'claim-cinders': {
    signature: 'accident-fire',
    type: 'cinder',
    ranks: ['Claims Adjuster', 'Policy Clerk'],
  },
  jinglejacks: {
    signature: 'accident-social',
    type: 'jingle',
    ranks: ['Jingle Courier'],
  },
  'mistake-makers': {
    signature: 'accident-genius',
    type: 'mistake',
    ranks: ['Scratchwork Drone', 'Rounding Error'],
  },
  'ninety-seconders': {
    signature: 'accident-discipline',
    type: 'countdown',
    ranks: ['Minute Runner', 'Bell Skater'],
  },
  'drytap-octopi': {
    signature: 'accident-water',
    type: 'drytap',
    ranks: ['Meter Reader', 'Pipe Inspector'],
  },
  hushwings: {
    signature: 'accident-air',
    type: 'hush',
    ranks: ['Breath Courier', 'Mask Collector'],
  },
  'licensed-legends': {
    signature: 'accident-birthright',
    type: 'windup',
    ranks: ['Knockoff Mascot', 'Bootleg Mascot'],
  },
}
/** New lair snapshots carry their explicit owner. Legacy saves without
 * this field still reconstruct the old encounter roster exactly. */
function fieldLairRoster(
  state: TrainingState,
  signature: SignaturePowerId,
  lieutenantChallenge = false,
) {
  const species = henchmanForVillain(signature)
  const known = Object.values(LACKEY_CREWS).find(
    (crew) => crew.signature === signature,
  )
  const type = signature === 'accident-earth' ? 'burrow' : known?.type
  const owner = IDENTITY_ARCS.find((arc) => arc.signature === signature)!
  let rank = 0
  state.units = state.units.map((unit): Unit => {
    if (unit.team !== 'rival') return unit
    const mastermind = rank++ === 0
    const hp = mastermind
      ? lieutenantChallenge
        ? campaignStagesFor(signature).lieutenant.hp
        : 3
      : species.hp
    const base: Unit = {
      id: unit.id,
      identity: signature,
      team: 'rival',
      x: unit.x,
      y: unit.y,
      hp,
      maxHp: hp,
      moved: false,
      fired: false,
      ap: 2,
      overwatch: false,
      statuses: [],
    }
    if (mastermind) {
      if (lieutenantChallenge)
        return {
          ...base,
          lairMastermind: true,
          lieutenantName: campaignStagesFor(signature).lieutenant.name,
          signatureBoss: signature,
          signatureTarget: null,
          signatureCounter: null,
          signatureChargeHp: hp,
          signatureCooldown: false,
        }
      return { ...base, lairMastermind: true }
    }
    return {
      ...base,
      henchmanName: rank === 2 ? species.captain : species.name,
      ...(type ? { henchmanType: type } : {}),
      ...(type === 'burrow' ? { burrowTarget: null } : {}),
      ...(type === 'phase' ? { phaseTarget: null, phaseVictim: null } : {}),
      ...(type === 'windup' ? { windupRewinding: false } : {}),
      ...(type === 'cinder' ? { cinderTarget: null } : {}),
      ...(type === 'hush' ? { hushTarget: null } : {}),
      ...(type === 'drytap' ? { drytapTarget: null, drytapSlick: null } : {}),
      ...(type === 'countdown'
        ? { countdownMid: null, countdownFinish: null }
        : {}),
      ...(type === 'mistake' ? { errorTarget: null } : {}),
      ...(type === 'jingle' ? { jingleMutedUntil: 0 } : {}),
    }
  })
  state.log =
    owner.villain.alias + ' defends the lair with ' + species.name + '.'
  state.events = [species.captain + ': ' + species.story]
  if (lieutenantChallenge) {
    const profile = campaignStagesFor(signature).lieutenant
    state.log = profile.name + ' guards the lair with ' + species.name + '.'
    state.events.unshift(profile.name + ': ' + profile.agenda)
  }
}

function fieldLackeyCrew(state: TrainingState, stage?: StageDraft) {
  const crew = stage?.encounter ? LACKEY_CREWS[stage.encounter] : undefined
  if (!crew) return
  const species = henchmanForVillain(crew.signature)
  const rivals = state.units.filter((unit) => unit.team === 'rival')
  if (crew.type === 'jingle') {
    const villain = rivals[0]!
    villain.identity = crew.signature
    for (const [index, unit] of rivals.slice(1).entries()) {
      unit.identity = crew.signature
      unit.hp = species.hp
      unit.maxHp = species.hp
      unit.henchmanName =
        index === 0 ? species.captain : (crew.ranks[index - 1] ?? species.name)
      unit.henchmanType = 'jingle'
      unit.jingleMutedUntil = 0
    }
    state.log =
      'Sponsor Moth links two Jinglejacks to Chorus. Break their chain or silence an adjacent singer for one AP.'
    state.events = [
      'Sponsor Moth: This advertisement has been interrupted by a charity message.',
    ]
    return
  }
  rivals.forEach((unit, index) => {
    unit.identity = crew.signature
    unit.hp = species.hp
    unit.maxHp = species.hp
    unit.henchmanName =
      index === 0 ? species.captain : (crew.ranks[index - 1] ?? species.name)
    unit.henchmanType = crew.type
    if (crew.type === 'phase') {
      unit.phaseTarget = null
      unit.phaseVictim = null
    } else if (crew.type === 'cinder') unit.cinderTarget = null
    else if (crew.type === 'hush') unit.hushTarget = null
    else if (crew.type === 'drytap') {
      unit.drytapTarget = null
      unit.drytapSlick = null
    } else if (crew.type === 'countdown') {
      unit.countdownMid = null
      unit.countdownFinish = null
    } else if (crew.type === 'mistake') unit.errorTarget = null
    else unit.windupRewinding = false
  })
  if (crew.type === 'mistake') {
    state.log =
      species.captain +
      ' leads the ' +
      species.name +
      '. Erase a marked calculation for one AP or leave its error cross before the next enemy turn.'
    state.events = [
      species.captain +
        ': Eureka cannot explain your doodles. I keep them anyway.',
    ]
    return
  }
  if (crew.type === 'countdown') {
    state.log =
      species.captain +
      ' leads the ' +
      species.name +
      '. Block either marked landing or interrupt the bell for one AP before the double dash.'
    state.events = [
      species.captain + ': Even a stopwatch deserves a lunch break.',
    ]
    return
  }
  if (crew.type === 'drytap') {
    state.log =
      species.captain +
      ' leads the ' +
      species.name +
      '. A marked wet tile is siphoned next turn. Stand on or beside the red valve and shut it off for one AP.'
    state.events = [
      species.captain + ': The emergency supply to the households stays open.',
    ]
    return
  }
  if (crew.type === 'hush') {
    state.log =
      species.captain +
      ' leads the ' +
      species.name +
      '. Vacuum warnings mark a corridor for the next enemy turn. Change lanes or disarm the moth.'
    state.events = [
      species.captain +
        ': One breath stays in reserve for the trapped civilians.',
    ]
    return
  }
  if (crew.type === 'cinder') {
    state.log =
      species.captain +
      ' leads the ' +
      species.name +
      '. Ash keeps the receipts that prove who started the fires. Each INSURED stamp burns its marked tile next turn. Step away, use wet ground, or disarm the clerk.'
    state.events = []
    return
  }
  state.log =
    crew.type === 'phase'
      ? species.captain +
        '’s ' +
        species.name +
        ' tick in the shadows. Each marks a clock-face exit behind a hero, then phases through it next turn. Stand on the exit to jam the portal.'
      : species.captain +
        '’s ' +
        species.name +
        ' wind up and swarm. A mascot that starts its turn beside a hero stamps a trademark seal that locks their signature power for a turn.'
  state.events = [
    crew.type === 'phase'
      ? species.captain + ': Your cover faces the wrong way. It always does.'
      : species.captain +
        ': Every power on this floor is now licensed property!',
  ]
}
function baseTrainingState(seed: number, stage?: StageDraft): TrainingState {
  const placements: Array<[string, string, Team, number, number, number]> = [
    ['backdraft', 'accident-fire', 'squad', 0, 4, 4],
    ['priya', 'tech-genius', 'squad', 1, 5, 3],
    ['hattie', 'mutant-earth', 'squad', 0, 2, 5],
    ['pip', 'accident-air', 'rival', 7, 1, 3],
    ['vee', 'tech-fire', 'rival', 8, 3, 3],
    ['remy', 'magic-social', 'rival', 7, 4, 3],
  ]
  return {
    map: stage?.map ?? FIRST_BELL_MAP,
    stageId: stage?.id ?? null,
    turnLimit: stage?.turnLimit ?? null,
    units: placements.map(([id, identity, team, x, y, hp], index) => {
      const picnic = stage?.encounter === 'warren-wreckers'
      const quarry = stage?.encounter === 'quarry-lieutenant'
      const warren = team === 'rival' && (picnic || (quarry && index > 3))
      const boss = team === 'rival' && quarry && index === 3
      const crew = warren ? henchmanForVillain('accident-earth') : null
      const name =
        picnic && index === 3
          ? crew?.captain
          : quarry && index === 4
            ? crew?.captain
            : index === 4
              ? 'Warren Surveyor'
              : 'Warren Burrower'
      return {
        id,
        identity: warren || boss ? 'accident-earth' : identity,
        team,
        x: stage?.spawns.find((spawn) => spawn.id === id)?.x ?? x,
        y: stage?.spawns.find((spawn) => spawn.id === id)?.y ?? y,
        hp: warren
          ? 1
          : boss
            ? campaignStagesFor('accident-earth').lieutenant.hp
            : hp,
        maxHp: warren
          ? 1
          : boss
            ? campaignStagesFor('accident-earth').lieutenant.hp
            : hp,
        ...(warren
          ? {
              henchmanName: name,
              henchmanType: 'burrow' as const,
              burrowTarget: null,
            }
          : {}),
        ...(boss
          ? {
              lieutenantName:
                campaignStagesFor('accident-earth').lieutenant.name,
              seismicTarget: null,
              seismicChargeHp: 4,
            }
          : {}),
        moved: false,
        fired: false,
        ap: 2,
        overwatch: false,
        statuses: [],
      }
    }),
    selected: 'backdraft',
    hover: null,
    mode: 'move',
    turn: 1,
    seed: seed >>> 0 || 1,
    phase: 'active',
    log:
      stage?.encounter === 'quarry-lieutenant'
        ? 'Mags Hardpan guards the title auction with a four-hit-point seismic drum. Strike the drumbeat or leave the marked quake tiles. Foreman Thumpkin commands the one-hit Warren Wreckers.'
        : stage?.encounter === 'warren-wreckers'
          ? 'Foreman Thumpkin and the Warren Wreckers interrupt the picnic. Watch for dust-ring warnings.'
          : 'The rival patrol is guarding the auditorium. Select a card, move to cover, or line up a shot.',
    events:
      stage?.encounter === 'quarry-lieutenant'
        ? [
            'Mags Hardpan: The Wreckers get a safe union contract, or nobody gets a deed!',
            'The missing downbeat exposes her resonant drum. A hit after a seismic warning cancels the next quake.',
          ]
        : stage?.encounter === 'warren-wreckers'
          ? [
              'Foreman Thumpkin: The picnic lawn is a disputed tunnel right-of-way!',
            ]
          : ['The bell rang twice. Nobody signed up for the second one.'],
    fired: [],
    impact: null,
  }
}
export function selectedUnit(state: TrainingState) {
  return state.units.find(
    (u) => u.id === state.selected && u.hp > 0 && u.team === 'squad',
  )
}
export function availableMove(state: TrainingState, to: Cell) {
  const unit = selectedUnit(state)
  if (
    !unit ||
    unit.moved ||
    unit.ap < 1 ||
    actorAt(state, to) ||
    mutantActiveAt(state, 'mutant-water', unit) ||
    alienActiveAt(state, 'alien-earth', unit) ||
    state.phase !== 'active'
  )
    return false
  return movementCost(state, unit, to) <= unit.ap
}
export function drytapSlickAt(state: TrainingState, point: Cell): boolean {
  return state.units.some(
    (unit) =>
      unit.henchmanType === 'drytap' &&
      unit.drytapSlick?.x === point.x &&
      unit.drytapSlick?.y === point.y,
  )
}

export function movementCost(state: TrainingState, unit: Unit, to: Cell) {
  return (
    moveAP(walkDistance(state, unit, to), unit.mobility) +
    (drytapSlickAt(state, to) ? 1 : 0) +
    (unit.team === 'squad' && techCrewObstacleAt(state, to) ? 1 : 0) +
    alienMovementSurcharge(state, unit, to) +
    (unit.team === 'squad' && psychicActiveAt(state, 'psychic-water', to)
      ? 1
      : 0)
  )
}
function note(state: TrainingState, message: string) {
  state.log = message
  state.events.unshift(message)
  state.events = state.events.slice(0, 6)
}
const waitingCivilians = (state: TrainingState) =>
  (state.civilians ?? []).filter((c) => c.status === 'waiting')
/** Victory under the stage's live rules, or null. Survive and hold-zone are
 * decided at the end of each round in roundEnd. */
function ruleVictory(state: TrainingState, rules: StageRules): string | null {
  const v = rules.victory
  const rivalsDown = state.units.every((u) => u.team !== 'rival' || u.hp <= 0)
  const pending = rules.waves.some((wave) => wave.round > state.turn)
  if (v.kind === 'defeat-boss') {
    const boss = state.units.find((u) => u.id === v.unit)
    if (boss && boss.hp <= 0)
      return aliasFor(boss) + ' is down. The rest of their crew scatters.'
  }
  if (v.kind === 'rescue') {
    const rescued = (state.civilians ?? []).filter(
      (c) => c.status === 'rescued',
    ).length
    return rescued >= v.count
      ? 'Evacuation complete: ' + rescued + ' civilian(s) are safe.'
      : null
  }
  // Survive and hold-zone objectives are earned at round end, not by
  // defeating the current enemies before later reinforcement phases arrive.
  if (v.kind === 'hold-zone' || v.kind === 'survive') return null
  return rivalsDown && !pending
    ? 'The rival squad stands down. What you call victory depends on whom you ask.'
    : null
}
const CREW_TELEGRAPHS = [
  'burrowTarget',
  'cinderTarget',
  'magicCrewTarget',
  'magicCrewRule',
  'techCrewTarget',
  'techCrewActive',
  'alienCrewTarget',
  'alienCrewCounter',
  'alienCrewActive',
  'alienCrewLink',
  'psychicCrewTarget',
  'psychicCrewCounter',
  'psychicCrewActive',
  'hushTarget',
  'mutantCrewTarget',
  'mutantCrewActive',
  'errorTarget',
  'countdownMid',
  'countdownFinish',
  'drytapTarget',
  'phaseTarget',
  'phaseVictim',
] as const
const isCrewMember = (unit: Unit, canonicalLair: boolean) =>
  unit.team === 'rival' &&
  unit.maxHp === 1 &&
  (canonicalLair ? !!unit.henchmanName : !!unit.henchmanType) &&
  !unit.lieutenantName
/**
 * Loyalty/defection beat for canonical one-hit SPECIES crews with authored
 * lines. Once the crew's named captain is routed, the lowest-ranked surviving
 * member of that crew stands down: it leaves the fight nonlethally and its
 * pending telegraph is withdrawn. Happens at most once per crew per battle,
 * so targeting the captain first is a real tactical choice.
 */
export function applyCrewDefections(state: TrainingState): string[] {
  const lines: string[] = []
  const canonicalLair = state.units.some((unit) => unit.lairMastermind)
  for (const captain of state.units) {
    if (!isCrewMember(captain, canonicalLair) || captain.hp > 0) continue
    const species = VILLAIN_HENCHMEN.find(
      (entry) => entry.signature === captain.identity,
    )
    if (
      !species?.defection ||
      !species.loyalty ||
      captain.henchmanName !== species.captain
    )
      continue
    const crew = state.units.filter(
      (unit) =>
        isCrewMember(unit, canonicalLair) &&
        unit.identity === captain.identity &&
        unit.henchmanType === captain.henchmanType,
    )
    if (crew.some((unit) => unit.crewDefected)) continue
    const defector = crew.filter((unit) => unit.hp > 0).at(-1)
    if (!defector) continue
    defector.hp = 0
    defector.crewDefected = true
    defector.overwatch = false
    for (const key of CREW_TELEGRAPHS)
      if (defector[key] !== undefined) defector[key] = null
    lines.push(
      species.captain + ': ' + species.loyalty,
      (defector.henchmanName ?? species.name) + ': ' + species.defection,
    )
  }
  for (const line of lines) note(state, line)
  return lines
}
function updateOutcome(state: TrainingState) {
  applyCrewDefections(state)
  const civilians = state.civilians ?? []
  const rules = state.rules
  const rescue = rules?.victory.kind === 'rescue' ? rules.victory : null
  const won = rules ? ruleVictory(state, rules) : null
  if (civilians.length && civilians.every((c) => c.status === 'lost')) {
    state.phase = 'defeat'
    note(state, 'Every family was pulled under. The picnic is lost.')
  } else if (
    rescue &&
    civilians.filter((c) => c.status !== 'lost').length < rescue.count
  ) {
    state.phase = 'defeat'
    note(state, 'Too many civilians were lost to finish the evacuation.')
  } else if (rules && won) {
    state.phase = 'victory'
    note(state, won)
  } else if (
    !rules &&
    state.units.every((u) => u.team !== 'rival' || u.hp <= 0)
  ) {
    state.phase = 'victory'
    note(
      state,
      'The rival squad stands down. What you call victory depends on whom you ask.',
    )
  } else if (state.units.every((u) => u.team !== 'squad' || u.hp <= 0)) {
    state.phase = 'defeat'
    note(
      state,
      'The academy patrol is overwhelmed. Their story will not end here.',
    )
  }
}
/** A shot at a unit sheltering behind a destructible prop chips the prop,
 * hit or miss. At 0 HP the prop breaks and its cover is gone for good. */
function strikeProp(state: TrainingState, defender: Point, cover: number) {
  if (!cover) return
  const prop = state.rules?.props.find(
    (p) => p.x === defender.x && p.y === defender.y,
  )
  if (prop) damageProp(state, prop.id, 'takes the shot')
}
function damageProp(state: TrainingState, id: string, cause: string) {
  const rules = state.rules
  const live = state.field?.props.find((p) => p.id === id)
  const prop = rules?.props.find((p) => p.id === id)
  if (!rules || !live || !prop || live.hp <= 0) return
  live.hp--
  if (live.hp > 0) {
    note(
      state,
      'The cover at column ' +
        (prop.x + 1) +
        ', row ' +
        (prop.y + 1) +
        ' ' +
        cause +
        ' (' +
        live.hp +
        ' left).',
    )
    return
  }
  const { cover: _broken, ...bare } = tileAt(state.map, prop)
  state.map = {
    ...state.map,
    tiles: { ...state.map.tiles, [prop.x + ',' + prop.y]: bare },
  }
  note(
    state,
    'The cover at column ' +
      (prop.x + 1) +
      ', row ' +
      (prop.y + 1) +
      ' shatters. That tile is open ground now.',
  )
}
function hurtUnit(state: TrainingState, unit: Unit, amount: number) {
  const before = unit.hp
  unit.hp = Math.max(0, unit.hp - amount)
  recordSquadDamage(state, unit, before)
}
function attack(
  state: TrainingState,
  attacker: Unit,
  defender: Unit,
  damage: number,
) {
  if (
    attacker.team === 'squad' &&
    (mutantActiveAt(state, 'mutant-discipline', attacker) ||
      mutantBadgeBlocks(state, attacker, defender))
  )
    return null
  const guard = mutantShieldFor(state, attacker, defender)
  const prior = {
    hp: defender.hp,
    statuses: [...defender.statuses],
    overwatch: defender.overwatch,
  }
  const result = resolveAttack(
    state,
    psychicShotMap(state),
    attacker,
    defender,
    damage,
    {
      reachBonus: jingleReachBonus(state, attacker),
    },
  )
  if (!result) return null
  if (result.hit && guard) {
    defender.hp = prior.hp
    defender.statuses = prior.statuses
    defender.overwatch = prior.overwatch
    guard.hp = 0
    guard.mutantCrewActive = null
    return { ...result, intercepted: guard }
  }
  strikeProp(state, defender, result.chance.cover)
  return { ...result, intercepted: null }
}
function triggerReactions(state: TrainingState, moved: Unit) {
  // Reactions happen before the mover gets their next action.
  for (const enemy of state.units.filter(
    (u) => u.team !== moved.team && u.hp > 0 && u.overwatch,
  )) {
    if (mutantBadgeBlocks(state, enemy, moved)) continue
    const result = resolveOverwatch(
      state,
      psychicShotMap(state),
      enemy,
      moved,
      {
        reachBonus: jingleReachBonus(state, enemy),
      },
    )
    if (!result) continue
    strikeProp(state, moved, result.chance.cover)
    recordImpact(state, enemy, moved, result.hit)
    note(
      state,
      aliasFor(enemy) +
        (result.hit ? ' interrupts ' : ' misses ') +
        aliasFor(moved) +
        ' on overwatch (' +
        result.chance.hit +
        '%).',
    )
    if (moved.hp <= 0) break
  }
  updateOutcome(state)
}
export function moveSelected(state: TrainingState, to: Cell): boolean {
  if (!availableMove(state, to)) return false
  const unit = selectedUnit(state)!
  const cost = movementCost(state, unit, to)
  unit.ap -= cost
  unit.x = to.x
  unit.y = to.y
  unit.moved = true
  state.hover = to
  note(
    state,
    aliasFor(unit) +
      (cost === 2 ? ' dashes ' : ' advances ') +
      'into ' +
      (terrainAt(to, state.map) === 'cover' ? 'cover.' : 'position.') +
      ' (' +
      cost +
      ' AP)',
  )
  psychicOnMove(state, unit)
  if (unit.hp > 0) triggerReactions(state, unit)
  else updateOutcome(state)
  if (unit.hp <= 0)
    state.selected =
      state.units.find((u) => u.team === 'squad' && u.hp > 0)?.id ??
      state.selected
  return true
}
export function fireSelected(state: TrainingState, target: Unit): boolean {
  const shooter = selectedUnit(state)
  if (!shooter || state.phase !== 'active') return false
  const original = target
  target = psychicDecoyFor(state, shooter, target) ?? target
  const result = attack(state, shooter, target, 2)
  if (!result) return false
  if (original.id !== target.id)
    note(
      state,
      aliasFor(target) +
        ' diverts the shot aimed at ' +
        aliasFor(original) +
        '.',
    )
  if (result.intercepted) {
    recordImpact(state, shooter, result.intercepted, true)
    note(
      state,
      aliasFor(result.intercepted) +
        ' intercepts the shot meant for ' +
        aliasFor(target) +
        '.',
    )
    updateOutcome(state)
    return true
  }
  recordImpact(state, shooter, target, result.hit)
  note(
    state,
    aliasFor(shooter) +
      (result.hit ? ' hits ' : ' misses ') +
      aliasFor(target) +
      ' (' +
      result.chance.hit +
      '%).',
  )
  if (result.hit && target.signatureBoss && target.signatureTarget) {
    target.signatureTarget = null
    target.signatureCounter = null
    target.signatureCooldown = true
    note(
      state,
      aliasFor(shooter) +
        ' interrupts ' +
        aliasFor(target) +
        ' before the signature attack lands.',
    )
  }
  updateOutcome(state)
  return true
}
/** A former boss can be selected and commanded directly. Unlike a second
 * generic gun, the earned ally fires the real signature geometry against the
 * nearest visible opponent. Friendly fire is disabled by design, the preview
 * exactly matches damage, and the single charge never refreshes after turns. */
export function previewAlliedSignature(state: TrainingState) {
  const ally = selectedUnit(state)
  if (
    !ally ||
    ally.id !== 'allied-lieutenant' ||
    !ally.lieutenantName ||
    ally.signatureSupportUsed ||
    ally.ap < 2 ||
    state.phase !== 'active'
  )
    return null
  const targets = state.units
    .filter(
      (unit) =>
        unit.team === 'rival' &&
        unit.hp > 0 &&
        lineOfSight(state.map, ally, unit),
    )
    .sort(
      (a, b) =>
        gridDistance(ally, a) - gridDistance(ally, b) ||
        a.id.localeCompare(b.id),
    )
  const target = targets[0]
  if (!target) return null
  const threat = signatureThreatFor(ally.identity as SignaturePowerId)
  return {
    ally,
    target,
    cells: signatureThreatCells(
      state.map,
      ally.identity as SignaturePowerId,
      target,
    ),
    attack: threat.attack,
  }
}

export function useAlliedSignature(state: TrainingState): boolean {
  const preview = previewAlliedSignature(state)
  if (!preview) return false
  const { ally, target, cells, attack } = preview
  ally.ap -= 2
  ally.fired = true
  ally.signatureSupportUsed = true
  const threatened = new Set(cells.map((point) => point.x + ',' + point.y))
  const struck = state.units.filter(
    (unit) =>
      unit.team === 'rival' &&
      unit.hp > 0 &&
      threatened.has(unit.x + ',' + unit.y),
  )
  for (const unit of struck) {
    hurtUnit(state, unit, 1)
    unit.overwatch = false
    recordImpact(state, ally, unit, true)
  }
  note(
    state,
    aliasFor(ally) +
      ' joins the fight with ' +
      attack +
      ' against ' +
      aliasFor(target) +
      ': ' +
      struck.length +
      ' rival(s) hit. Your squadmates are protected from the blast.',
  )
  updateOutcome(state)
  return true
}

function environmentalMission(state: TrainingState, unit: Unit) {
  const mission = environmentalOrigin(state.stageId)
  return mission && unit.id === 'backdraft' && unit.identity === mission.lead
    ? mission
    : undefined
}

function environmentalPreview(
  state: TrainingState,
  unit: Unit,
  target: Cell,
): PowerPreview | null {
  const mission = environmentalMission(state, unit)
  if (
    !mission ||
    powerBlocker(unit) ||
    target.x !== mission.target.x ||
    target.y !== mission.target.y ||
    gridDistance(unit, target) > mission.range ||
    (mission.even && state.turn % 2 !== 0) ||
    (mission.range > 1 && !lineOfSight(state.map, unit, target)) ||
    (state.flags ?? []).includes(mission.flag)
  )
    return null
  const power = powerFor(unit)
  if (!power || power.family !== mission.family) return null
  return {
    power,
    user: unit.id,
    target: { ...mission.target },
    cells: [{ ...mission.target }],
    chance: null,
    effects: [],
  }
}

export function selectedPowerTargets(state: TrainingState): Cell[] {
  const unit = selectedUnit(state)
  if (!unit || state.phase !== 'active') return []
  const mission = environmentalMission(state, unit)
  if (mission)
    return environmentalPreview(state, unit, mission.target)
      ? [{ ...mission.target }]
      : []
  return powerTargets(state, unit).filter(
    (target) =>
      valcourtRescueTarget(state, unit, target) &&
      chorusBroadcastTarget(state, unit, target),
  )
}
export function previewSelectedPower(
  state: TrainingState,
  target: Cell,
): PowerPreview | null {
  const unit = selectedUnit(state)
  if (!unit || state.phase !== 'active') return null
  if (environmentalMission(state, unit))
    return environmentalPreview(state, unit, target)
  if (
    !valcourtRescueTarget(state, unit, target) ||
    !chorusBroadcastTarget(state, unit, target)
  )
    return null
  return previewPower(state, unit, target)
}
function valcourtRescueTarget(
  state: TrainingState,
  unit: Unit,
  target: Cell,
): boolean {
  if (
    state.stageId !== 'unlicensed-rescue' ||
    unit.id !== 'backdraft' ||
    unit.identity !== 'accident-birthright' ||
    (state.flags ?? []).includes('valcourt-cape-pass')
  )
    return true
  return state.units.some(
    (ally) =>
      ally.team === 'squad' &&
      ally.id !== unit.id &&
      ally.hp > 0 &&
      ally.x === target.x &&
      ally.y === target.y &&
      ally.x >= 1 &&
      ally.x <= 3 &&
      ally.y >= 1 &&
      ally.y <= 4,
  )
}
/** Chorus's one-use rally must reach the studio booth before its counter-song
 * can break the sponsor's loop. Disallow early casting, which softlocks rescue. */
function chorusBroadcastTarget(
  state: TrainingState,
  unit: Unit,
  target: Cell,
): boolean {
  if (
    state.stageId !== 'song-that-stopped' ||
    unit.id !== 'backdraft' ||
    unit.identity !== 'accident-social' ||
    (state.flags ?? []).includes('radio-counter-melody')
  )
    return true
  return unit.x === 3 && unit.y === 2 && target.x === 3 && target.y === 2
}

function narratePower(
  state: TrainingState,
  user: Unit,
  preview: PowerPreview,
  hit: boolean,
  roll: number | null,
) {
  const touched = preview.effects.filter((e) => e.id !== user.id)
  const enemies = touched.filter((e) => e.side === 'enemy')
  for (const effect of enemies) {
    const target = state.units.find((u) => u.id === effect.id)!
    if (effect.damage || preview.chance !== null)
      recordImpact(state, user, target, hit)
  }
  const struck = hit ? enemies.filter((e) => e.damage).length : 0
  note(
    state,
    aliasFor(user) +
      ' uses ' +
      preview.power.name +
      (roll === null
        ? ''
        : (hit ? ' and connects' : ' and misses') +
          ' (' +
          preview.chance +
          '%)') +
      (struck ? ': ' + struck + ' rival(s) hit' : '') +
      (touched.length - enemies.length
        ? '. ' + (touched.length - enemies.length) + ' ally(s) helped'
        : '') +
      '.',
  )
}
/** The player's signature active, previewed by previewSelectedPower. */
export function useSelectedPower(state: TrainingState, target: Cell): boolean {
  const unit = selectedUnit(state)
  if (!unit || state.phase !== 'active') return false
  const mission = environmentalMission(state, unit)
  if (mission) {
    const preview = environmentalPreview(state, unit, target)
    if (!preview) return false
    unit.ap -= preview.power.ap
    unit.powerSpent = true
    if (mission.fire) unit.fired = true
    state.flags ??= []
    state.flags.push(mission.flag)
    note(state, mission.msg)
    state.mode = 'move'
    updateOutcome(state)
    return true
  }
  if (
    !valcourtRescueTarget(state, unit, target) ||
    !chorusBroadcastTarget(state, unit, target)
  )
    return false
  const result = usePower(state, unit, target)
  if (!result) return false
  narratePower(state, unit, result.preview, result.hit, result.roll)
  if (
    state.stageId === 'last-order' &&
    unit.identity === 'accident-fire' &&
    result.hit &&
    result.preview.cells.some((cell) => cell.x === 4 && cell.y === 2) &&
    !(state.flags ?? []).includes('diner-hood-vented')
  ) {
    state.flags ??= []
    state.flags.push('diner-hood-vented')
    note(
      state,
      'Backdraft routes the grease fire into the extractor hood. Mara can now cross the kitchen safely.',
    )
  }
  if (
    state.stageId === 'ferris-wheel' &&
    unit.identity === 'accident-air' &&
    result.hit &&
    result.preview.target.x === 4 &&
    result.preview.target.y === 2 &&
    !(state.flags ?? []).includes('wheel-air-bridge')
  ) {
    state.flags ??= []
    state.flags.push('wheel-air-bridge')
    note(
      state,
      'Skyline lands on the wind gauge with Updraft Catch. The air corridor reaches both gondolas; both hatches can now open.',
    )
  }
  if (
    state.stageId === 'sunken-street' &&
    unit.id === 'backdraft' &&
    unit.identity === 'accident-earth' &&
    result.hit &&
    unit.x === 4 &&
    unit.y === 2 &&
    !(state.flags ?? []).includes('sinkhole-ramp-secured')
  ) {
    state.flags ??= []
    state.flags.push('sinkhole-ramp-secured')
    note(
      state,
      'Cornerstone braces the cracked roadway with an earth surge. A safe ramp reaches the school bus without rupturing the water main.',
    )
  }
  if (
    state.stageId === 'unlicensed-rescue' &&
    unit.id === 'backdraft' &&
    unit.identity === 'accident-birthright' &&
    result.hit &&
    !(state.flags ?? []).includes('valcourt-cape-pass')
  ) {
    state.flags ??= []
    state.flags.push('valcourt-cape-pass')
    note(
      state,
      'Captain Valcourt spreads the ancestral cape around an ally. The shield crosses the private security field; both library evacuations are now possible.',
    )
  }
  if (
    state.stageId === 'song-that-stopped' &&
    unit.id === 'backdraft' &&
    unit.identity === 'accident-social' &&
    result.hit &&
    unit.x === 3 &&
    unit.y === 2 &&
    !(state.flags ?? []).includes('radio-counter-melody')
  ) {
    state.flags ??= []
    state.flags.push('radio-counter-melody')
    note(
      state,
      'Chorus sings a counter-melody from the studio booth. The sponsored loop falls out of rhythm and both crowds regain control of their feet.',
    )
  }
  // A leap lands in view of rival overwatch like any other move.
  if (result.preview.power.targeting === 'leap') triggerReactions(state, unit)
  updateOutcome(state)
  state.mode = 'move'
  return true
}
export function powerFor(unit: Unit) {
  return unit.power ? tacticFor(unit.power) : undefined
}

/** Waiting civilians the selected squadmate can reach this action. */
export function rescueTargets(state: TrainingState): Civilian[] {
  const unit = selectedUnit(state)
  if (!unit || unit.ap < 1 || state.phase !== 'active') return []
  return waitingCivilians(state)
    .filter(
      (c) =>
        state.stageId !== 'last-order' ||
        c.id !== 'diner-cook' ||
        (state.flags ?? []).includes('diner-hood-vented'),
    )
    .filter(
      (c) =>
        state.stageId !== 'ferris-wheel' ||
        !c.id.startsWith('wheel-') ||
        (state.flags ?? []).includes('wheel-air-bridge'),
    )
    .filter(
      (c) =>
        state.stageId !== 'sunken-street' ||
        !c.id.startsWith('sinkhole-') ||
        (state.flags ?? []).includes('sinkhole-ramp-secured'),
    )
    .filter(
      (c) =>
        state.stageId !== 'unlicensed-rescue' ||
        !['library-family', 'concert-ushers'].includes(c.id) ||
        (state.flags ?? []).includes('valcourt-cape-pass'),
    )
    .filter(
      (c) =>
        state.stageId !== 'song-that-stopped' ||
        !['radio-listeners', 'radio-volunteers'].includes(c.id) ||
        (state.flags ?? []).includes('radio-counter-melody'),
    )
    .filter(() => {
      const mission = environmentalOrigin(state.stageId)
      return !mission || (state.flags ?? []).includes(mission.flag)
    })
    .filter((c) => gridDistance(unit, c) <= 1)
    .sort((a, b) => a.id.localeCompare(b.id))
}
/** Spend 1 AP beside (or on) a civilian to walk them out of danger. */
export function rescueSelected(state: TrainingState): boolean {
  const unit = selectedUnit(state)
  const civilian = rescueTargets(state)[0]
  if (!unit || !civilian) return false
  unit.ap--
  civilian.status = 'rescued'
  note(state, aliasFor(unit) + ' evacuates ' + civilian.name + ' (1 AP).')
  if (!waitingCivilians(state).length && state.civilians?.length)
    picnicTrigger(state, 'picnic:all-rescued')
  updateOutcome(state)
  return true
}

export function overwatchSelected(state: TrainingState): boolean {
  const unit = selectedUnit(state)
  if (!unit || state.phase !== 'active' || !prepareOverwatch(unit)) return false
  note(
    state,
    aliasFor(unit) + ' holds a reaction shot for an enemy move (1 AP).',
  )
  return true
}
export function hunkerSelected(state: TrainingState): boolean {
  const unit = selectedUnit(state)
  if (!unit || state.phase !== 'active' || !takeCover(unit)) return false
  note(
    state,
    aliasFor(unit) +
      ' hunkers down: incoming accuracy −15 until their next turn.',
  )
  return true
}
function bestShot(state: TrainingState, shooter: Unit, from: Point = shooter) {
  return state.units
    .filter((u) => u.team !== shooter.team && u.hp > 0)
    .map((target) => ({
      target,
      chance: chanceFrom(
        psychicShotMap(state),
        { ...shooter, ...from },
        target,
        {
          reachBonus: jingleReachBonus(state, shooter, from),
        },
      ),
    }))
    .filter((choice) => choice.chance.hit > 0)
    .sort(
      (a, b) =>
        b.chance.hit - a.chance.hit ||
        a.target.hp - b.target.hp ||
        a.target.id.localeCompare(b.target.id),
    )[0]
}
export function mutantCrewPlan(state: TrainingState, enemy: Unit): boolean {
  const kind = mutantCrewKind(enemy)
  if (!kind) return false
  if (enemy.hp <= 0) return true
  if (enemy.mutantCrewActive) enemy.mutantCrewActive = null
  const heroes = state.units.filter(
    (unit) => unit.team === 'squad' && unit.hp > 0,
  )
  const partners = state.units.filter(
    (unit) => unit.team === enemy.team && unit.id !== enemy.id && unit.hp > 0,
  )
  const center = enemy.mutantCrewTarget
  const support = kind === 'mutant-birthright' || kind === 'mutant-social'
  const zone =
    state.rules?.victory.kind === 'hold-zone' ? state.rules.victory.cells : []
  if (center) {
    enemy.mutantCrewTarget = null
    const cells = mutantCrewCells(state, kind, center)
    const occupant = actorAt(state, center)
    const victims = heroes.filter((hero) =>
      cells.some((cell) => gridDistance(cell, hero) === 0),
    )
    if (!cells.length) note(state, aliasFor(enemy) + ' loses the marked tile.')
    else if (kind === 'mutant-air') {
      const steps = pathDistance(state.map, state.units, enemy, center)
      if (
        !occupant &&
        steps <= (enemy.mobility ?? 3) &&
        !rivalHazardAt(state, center) &&
        state.field &&
        zone.length &&
        state.field.held > 0
      ) {
        enemy.x = center.x
        enemy.y = center.y
        enemy.moved = true
        triggerReactions(state, enemy)
        if (enemy.hp > 0) {
          state.field.held--
          note(state, aliasFor(enemy) + ' steals one relay progress token.')
        }
      } else note(state, aliasFor(enemy) + ' loses the escape perch.')
    } else if (kind === 'mutant-earth') {
      const prop = state.rules?.props.find(
        (entry) => gridDistance(entry, center) === 0,
      )
      const live = state.field?.props.find((entry) => entry.id === prop?.id)
      if (
        prop &&
        live &&
        live.hp > 0 &&
        gridDistance(enemy, center) <= 3 &&
        lineOfSight(state.map, enemy, center)
      ) {
        const blows = live.hp
        for (let index = 0; index < blows; index++)
          damageProp(state, prop.id, 'cracks under the charge')
        for (const victim of victims) hurtUnit(state, victim, 1)
        note(state, aliasFor(enemy) + ' smashes the marked cover.')
      }
    } else if (support) {
      if (
        occupant &&
        occupant.team === enemy.team &&
        occupant.id !== enemy.id &&
        gridDistance(enemy, occupant) <= 2 &&
        lineOfSight(state.map, enemy, occupant)
      ) {
        enemy.mutantCrewActive = center
        note(
          state,
          aliasFor(enemy) + ' activates ' + MUTANT_CREW_TELLS[kind].label + '.',
        )
      } else note(state, aliasFor(enemy) + ' loses the marked partner.')
    } else if (
      kind === 'mutant-fire' ||
      kind === 'mutant-genius' ||
      victims.length
    ) {
      enemy.mutantCrewActive = center
      note(
        state,
        aliasFor(enemy) + ' activates ' + MUTANT_CREW_TELLS[kind].warning + '.',
      )
    } else note(state, aliasFor(enemy) + ' loses the marked hero.')
    enemy.ap = 0
    updateOutcome(state)
    return true
  }
  let candidates: Cell[] = heroes
  if (support)
    candidates = partners.filter((unit) => gridDistance(enemy, unit) <= 2)
  else if (kind === 'mutant-earth')
    candidates = (state.rules?.props ?? []).filter((prop) =>
      state.field?.props.some((live) => live.id === prop.id && live.hp > 0),
    )
  else if (kind === 'mutant-air') {
    candidates =
      (state.field?.held ?? 0) > 0
        ? reachableCells(state.map, state.units, enemy).filter(
            (point) =>
              point.steps > 0 &&
              point.steps <= (enemy.mobility ?? 3) &&
              zone.some((cell) => gridDistance(cell, point) === 1) &&
              !rivalHazardAt(state, point),
          )
        : []
  } else if (kind === 'mutant-fire') {
    candidates = heroes
      .flatMap((hero) => [-1, 1].map((dy) => ({ x: hero.x, y: hero.y + dy })))
      .filter((point) => !actorAt(state, point))
  }
  const distance = (point: Cell) =>
    Math.min(...heroes.map((hero) => gridDistance(point, hero)))
  const reach =
    kind === 'mutant-discipline' ? 2 : kind === 'mutant-earth' ? 3 : 4
  const target = candidates
    .filter(
      (point) =>
        inside(state.map, point) &&
        !tileAt(state.map, point).wall &&
        gridDistance(enemy, point) <= reach &&
        lineOfSight(state.map, enemy, point) &&
        !mutantCrewWarningAt(state, point),
    )
    .sort(
      (a, b) =>
        distance(a) - distance(b) ||
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.y - b.y ||
        a.x - b.x,
    )[0]
  if (target) {
    enemy.mutantCrewTarget = { x: target.x, y: target.y }
    note(
      state,
      aliasFor(enemy) +
        ' marks ' +
        MUTANT_CREW_TELLS[kind].warning +
        '. ' +
        MUTANT_CREW_TELLS[kind].tell,
    )
  } else magicCrewApproach(state, enemy, support ? partners : heroes)
  enemy.ap = 0
  return true
}

export function applyMutantStuns(state: TrainingState) {
  for (const hero of state.units)
    if (
      hero.team === 'squad' &&
      hero.hp > 0 &&
      mutantActiveAt(state, 'mutant-genius', hero)
    )
      hero.ap = Math.max(0, hero.ap - 1)
}

function burrowPlan(state: TrainingState, enemy: Unit): boolean {
  if (enemy.henchmanType !== 'burrow') return false
  const to = enemy.burrowTarget
  if (to) {
    enemy.burrowTarget = null
    if (actorAt(state, to) || tileAt(state.map, to).wall) {
      note(
        state,
        aliasFor(enemy) +
          ' loses the marked tunnel: the emergence square was blocked.',
      )
      return true
    }
    enemy.x = to.x
    enemy.y = to.y
    enemy.ap--
    note(state, aliasFor(enemy) + ' bursts from the announced dust ring!')
    picnicTrigger(state, 'picnic:first-emergence')
    // Any family beside the ring is pulled into the tunnel with it.
    for (const civilian of waitingCivilians(state))
      if (gridDistance(civilian, enemy) <= 1) {
        civilian.status = 'lost'
        picnicTrigger(state, 'picnic:civilian-lost')
        note(state, civilian.name + ' is dragged into the tunnel!')
      }
    updateOutcome(state)
    if (state.phase !== 'active') return true
    triggerReactions(state, enemy)
    if (enemy.hp <= 0 || state.phase !== 'active') return true
    const shot = bestShot(state, enemy)
    if (shot && enemy.ap > 0) {
      const result = attack(state, enemy, shot.target, 1)
      if (result) {
        recordImpact(state, enemy, shot.target, result.hit)
        note(
          state,
          aliasFor(enemy) +
            (result.hit ? ' hits ' : ' misses ') +
            aliasFor(shot.target) +
            ' after emerging (' +
            result.chance.hit +
            '%).',
        )
      }
    }
    updateOutcome(state)
    return true
  }

  const occupied = new Set(
    state.units.filter((u) => u.hp > 0).map((u) => u.x + ',' + u.y),
  )
  const reserved = new Set(
    state.units
      .filter((u) => u.hp > 0 && u.burrowTarget)
      .map((u) => u.burrowTarget!.x + ',' + u.burrowTarget!.y),
  )
  const heroes = state.units.filter((u) => u.team === 'squad' && u.hp > 0)
  const families = waitingCivilians(state)
  // Wreckers want the picnic: a ring that can swallow families beats one
  // that only lands beside a hero, then the shortest tunnel wins.
  const targets: Array<Cell & { score: number; tunnel: number }> = []
  for (let y = 0; y < state.map.height; y++)
    for (let x = 0; x < state.map.width; x++) {
      const point = { x, y }
      const key = x + ',' + y
      if (
        occupied.has(key) ||
        reserved.has(key) ||
        tileAt(state.map, point).wall
      )
        continue
      const score =
        families.filter((c) => gridDistance(c, point) === 1).length * 3 +
        heroes.filter((u) => gridDistance(u, point) === 1).length
      if (score > 0)
        targets.push({ x, y, score, tunnel: gridDistance(enemy, point) })
    }
  targets.sort(
    (a, b) =>
      b.score - a.score || a.tunnel - b.tunnel || a.y - b.y || a.x - b.x,
  )
  const best = targets[0]
  if (!best) return false
  const target = { x: best.x, y: best.y }
  enemy.burrowTarget = target
  enemy.ap = 0
  note(
    state,
    aliasFor(enemy) +
      ' digs toward column ' +
      (target.x + 1) +
      ', row ' +
      (target.y + 1) +
      '. The dust ring warns one turn in advance.',
  )
  return true
}
/** Teleporting ronin: one turn marks an exit beside a hero on the side their
 * cover does not protect; the next turn phases there and strikes. A unit
 * standing on the exit jams it. Exits never move after they are shown. */
function phasePlan(state: TrainingState, enemy: Unit): boolean {
  if (enemy.henchmanType !== 'phase') return false
  const exit = enemy.phaseTarget
  if (exit) {
    const victim = state.units.find((u) => u.id === enemy.phaseVictim)
    enemy.phaseTarget = null
    enemy.phaseVictim = null
    if (actorAt(state, exit) || tileAt(state.map, exit).wall) {
      enemy.ap = 0
      note(
        state,
        aliasFor(enemy) +
          '’s portal watch jams: someone is standing on the exit.',
      )
      return true
    }
    enemy.x = exit.x
    enemy.y = exit.y
    enemy.ap--
    note(state, aliasFor(enemy) + ' phases out of the clock-face exit!')
    triggerReactions(state, enemy)
    if (enemy.hp <= 0 || state.phase !== 'active') return true
    if (victim && victim.hp > 0 && enemy.ap > 0) {
      const result = attack(state, enemy, victim, 1)
      if (result) {
        recordImpact(state, enemy, victim, result.hit)
        note(
          state,
          aliasFor(enemy) +
            (result.hit ? ' strikes ' : ' misses ') +
            aliasFor(victim) +
            ' from the flank (' +
            result.chance.hit +
            '%).',
        )
      }
    }
    updateOutcome(state)
    return true
  }
  const reserved = new Set(
    state.units
      .filter((u) => u.hp > 0)
      .flatMap((u) => [u.phaseTarget, u.burrowTarget])
      .filter((p): p is Cell => !!p)
      .map((p) => p.x + ',' + p.y),
  )
  const victim = state.units
    .filter((u) => u.team === 'squad' && u.hp > 0)
    .sort(
      (a, b) =>
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.id.localeCompare(b.id),
    )[0]
  if (!victim) return false
  const exits = [
    { x: victim.x + 1, y: victim.y },
    { x: victim.x - 1, y: victim.y },
    { x: victim.x, y: victim.y + 1 },
    { x: victim.x, y: victim.y - 1 },
  ]
    .filter(
      (p) =>
        inside(state.map, p) &&
        !tileAt(state.map, p).wall &&
        !actorAt(state, p) &&
        !reserved.has(p.x + ',' + p.y),
    )
    .map((p) => ({ p, cover: chanceFrom(state.map, p, victim).cover }))
    .sort(
      (a, b) =>
        a.cover - b.cover ||
        gridDistance(enemy, b.p) - gridDistance(enemy, a.p) ||
        a.p.y - b.p.y ||
        a.p.x - b.p.x,
    )
  const chosen = exits[0]?.p
  if (!chosen) return false
  enemy.phaseTarget = chosen
  enemy.phaseVictim = victim.id
  enemy.ap = 0
  note(
    state,
    aliasFor(enemy) +
      ' sets a clock-face exit beside ' +
      aliasFor(victim) +
      ' at column ' +
      (chosen.x + 1) +
      ', row ' +
      (chosen.y + 1) +
      '. Stand on it to jam the portal.',
  )
  return true
}
/** Wind-up mascots never shoot. They swarm into the way; one that starts its
 * turn beside a powered hero stamps a seal locking that hero's signature
 * power through their next turn, then spends a turn rewinding its key. */
function windupPlan(state: TrainingState, enemy: Unit): boolean {
  if (enemy.henchmanType !== 'windup') return false
  if (enemy.windupRewinding) {
    enemy.windupRewinding = false
    enemy.ap = 0
    note(state, aliasFor(enemy) + ' rewinds its key. Its next stamp is coming.')
    return true
  }
  const mark = state.units
    .filter(
      (u) =>
        u.team === 'squad' &&
        u.hp > 0 &&
        u.power &&
        !u.statuses.includes('sealed') &&
        gridDistance(u, enemy) === 1,
    )
    .sort((a, b) => a.id.localeCompare(b.id))[0]
  if (mark) {
    mark.statuses.push('sealed')
    enemy.windupRewinding = true
    enemy.ap = 0
    recordImpact(state, enemy, mark, true)
    note(
      state,
      aliasFor(enemy) +
        ' stamps a TRADEMARK seal on ' +
        aliasFor(mark) +
        ': their signature power is locked next turn. Basic actions still work.',
    )
    return true
  }
  const heroes = state.units.filter((u) => u.team === 'squad' && u.hp > 0)
  const move = reachableCells(state.map, state.units, enemy)
    .map((p) => ({
      p,
      distance: Math.min(...heroes.map((h) => gridDistance(p, h))),
    }))
    .sort(
      (a, b) =>
        a.distance - b.distance ||
        a.p.cost - b.p.cost ||
        a.p.y - b.p.y ||
        a.p.x - b.p.x,
    )[0]
  if (
    move &&
    move.distance < Math.min(...heroes.map((h) => gridDistance(enemy, h)))
  ) {
    enemy.x = move.p.x
    enemy.y = move.p.y
    enemy.ap -= move.p.cost
    enemy.moved = true
    note(state, aliasFor(enemy) + ' clatters into the way.')
    triggerReactions(state, enemy)
  }
  enemy.ap = 0
  return true
}
/** A fully telegraphed signature attack. The next rival turn must use the
 * exact saved target and cells, so a reload cannot reroll or retarget it. */
function signatureLieutenantPlan(state: TrainingState, enemy: Unit): boolean {
  const signature = enemy.signatureBoss
  if (!signature) return false
  const threat = signatureThreatFor(signature)
  if (enemy.signatureCooldown) {
    enemy.signatureCooldown = false
    enemy.signatureTarget = null
    enemy.signatureCounter = null
    enemy.ap = 0
    note(
      state,
      threat.name + ' staggers. The disrupted device needs a round to recover.',
    )
    return true
  }
  if (enemy.signatureTarget) {
    const target = enemy.signatureTarget
    const hit = enemy.hp < (enemy.signatureChargeHp ?? enemy.hp)
    enemy.signatureTarget = null
    enemy.signatureCounter = null
    enemy.signatureChargeHp = enemy.hp
    enemy.ap = 0
    if (hit) {
      enemy.signatureCooldown = true
      note(
        state,
        threat.name +
          ' loses control of ' +
          threat.attack +
          '. The warning clears.',
      )
      return true
    }
    const threatened = new Set(
      signatureThreatCells(state.map, signature, target).map(
        (p) => p.x + ',' + p.y,
      ),
    )
    const struck = state.units.filter(
      (unit) =>
        unit.team === 'squad' &&
        unit.hp > 0 &&
        threatened.has(unit.x + ',' + unit.y),
    )
    for (const unit of struck) {
      hurtUnit(state, unit, 1)
      unit.overwatch = false
      recordImpact(state, enemy, unit, true)
    }
    note(
      state,
      threat.name +
        ' unleashes ' +
        threat.attack +
        ': ' +
        struck.length +
        ' allies struck. ' +
        threat.power,
    )
    updateOutcome(state)
    return true
  }
  const nearest = state.units
    .filter((unit) => unit.team === 'squad' && unit.hp > 0)
    .sort(
      (a, b) =>
        gridDistance(a, enemy) - gridDistance(b, enemy) ||
        a.id.localeCompare(b.id),
    )[0]
  if (!nearest) return true
  enemy.signatureTarget = { x: nearest.x, y: nearest.y }
  enemy.signatureCounter = signatureCounterPoint(state.map, signature, nearest)
  enemy.signatureChargeHp = enemy.hp
  enemy.ap = 0
  note(
    state,
    threat.name +
      ' charges ' +
      threat.attack +
      ' at (' +
      (nearest.x + 1) +
      ', ' +
      (nearest.y + 1) +
      '). ' +
      threat.counterVerb +
      ' at the marked station or shoot the lieutenant. ' +
      threat.counter,
  )
  return true
}

/** A real AP decision: get a living squadmate within one cell of the signal.
 * A legal disruption cancels the next attack and staggers the boss for one
 * enemy phase. No arbitrary chance roll is allowed. */
export function signatureCounterTarget(state: TrainingState): Unit | null {
  if (state.phase !== 'active') return null
  const ally = selectedUnit(state)
  if (!ally || ally.ap < 1) return null
  return (
    state.units.find(
      (unit) =>
        unit.signatureBoss &&
        unit.hp > 0 &&
        unit.signatureTarget &&
        unit.signatureCounter &&
        gridDistance(ally, unit.signatureCounter) <= 1,
    ) ?? null
  )
}

export function counterSignatureLieutenant(state: TrainingState): boolean {
  const boss = signatureCounterTarget(state)
  const ally = selectedUnit(state)
  if (!boss || !ally) return false
  ally.ap--
  boss.signatureTarget = null
  boss.signatureCounter = null
  boss.signatureCooldown = true
  note(
    state,
    aliasFor(ally) +
      ' disrupts ' +
      aliasFor(boss) +
      ': ' +
      signatureThreatFor(boss.signatureBoss!).counter,
  )
  return true
}

/** A named four-HP lieutenant is a different unit class from one-hit species.
 * Seismic warnings resolve only on her next turn, allowing a deliberate dodge
 * or a normal, previewed ranged hit to interrupt the resonant drum. */
function lieutenantPlan(state: TrainingState, enemy: Unit): boolean {
  if (!enemy.lieutenantName) return false
  if (enemy.seismicTarget) {
    const marked = enemy.seismicTarget
    const interrupted = enemy.hp < (enemy.seismicChargeHp ?? enemy.hp)
    enemy.seismicTarget = null
    enemy.seismicChargeHp = enemy.hp
    enemy.ap = 0
    if (interrupted) {
      note(
        state,
        aliasFor(enemy) +
          ' loses the downbeat: a hit on the exposed drumhead cancels the quake.',
      )
      return true
    }
    const struck = state.units.filter(
      (unit) =>
        unit.team === 'squad' &&
        unit.hp > 0 &&
        Math.abs(unit.x - marked.x) <= 1 &&
        Math.abs(unit.y - marked.y) <= 1,
    )
    for (const unit of struck) {
      hurtUnit(state, unit, 1)
      unit.overwatch = false
      recordImpact(state, enemy, unit, true)
    }
    for (const prop of state.rules?.props ?? [])
      if (Math.abs(prop.x - marked.x) <= 1 && Math.abs(prop.y - marked.y) <= 1)
        damageProp(state, prop.id, 'cracks in the quake')
    note(
      state,
      aliasFor(enemy) +
        ' cracks the announced quarry tiles (' +
        (marked.x + 1) +
        ', ' +
        (marked.y + 1) +
        '). ' +
        struck.length +
        ' squadmate(s) take 1 seismic damage.',
    )
    updateOutcome(state)
    return true
  }
  const target = state.units
    .filter((unit) => unit.team === 'squad' && unit.hp > 0)
    .sort(
      (a, b) =>
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.id.localeCompare(b.id),
    )[0]
  if (!target) return true
  enemy.seismicTarget = { x: target.x, y: target.y }
  enemy.seismicChargeHp = enemy.hp
  enemy.ap = 0
  note(
    state,
    aliasFor(enemy) +
      ' raises the granite drum. A 3×3 quake is marked around column ' +
      (target.x + 1) +
      ', row ' +
      (target.y + 1) +
      '. Move clear or land a normal hit on the drum before her next turn.',
  )
  return true
}
/** Rival heroes weigh their signature power with the player's own preview
 * rules, and spend it only when it beats the plain one-damage shot. */
function aiPower(
  state: TrainingState,
  enemy: Unit,
  shot: ReturnType<typeof bestShot>,
): boolean {
  const play = bestPowerPlay(state, enemy)
  if (!play || play.score < (shot && !enemy.fired ? shot.chance.hit / 10 : 0))
    return false
  const result = usePower(state, enemy, play.target)
  if (!result) return false
  narratePower(state, enemy, result.preview, result.hit, result.roll)
  updateOutcome(state)
  return true
}
function rivalHazardAt(state: TrainingState, point: Point): boolean {
  return !!(
    state.field?.fire.some((fire) => cellKey(fire) === cellKey(point)) ||
    state.rules?.hazards.some(
      (hazard) =>
        cellKey(hazard) === cellKey(point) &&
        ((hazard.kind === 'water' &&
          isWaterLive(state.turn) &&
          !drytapSlickAt(state, hazard)) ||
          (hazard.kind === 'collapse' && hazard.round === state.turn)),
    )
  )
}

function rivalExposure(state: TrainingState, enemy: Unit, point: Point) {
  const threats = state.units
    .filter((unit) => unit.team !== enemy.team && unit.hp > 0)
    .map((unit) => ({
      hit: chanceFrom(psychicShotMap(state), unit, { ...enemy, ...point }).hit,
      overwatch: unit.overwatch,
    }))
  return {
    incoming: Math.max(0, ...threats.map((threat) => threat.hit)),
    reaction: Math.min(
      100,
      threats
        .filter((threat) => threat.overwatch)
        .reduce((sum, threat) => sum + threat.hit, 0),
    ),
  }
}

/** Compare real shots from affordable destinations, including directional
 * cover, incoming exposure and immediate reactions. Never consume RNG. */
export function rivalAttackDestination(state: TrainingState, enemy: Unit) {
  if (
    enemy.team !== 'rival' ||
    enemy.hp <= 0 ||
    enemy.fired ||
    enemy.ap < 2 ||
    state.phase !== 'active'
  )
    return null
  const currentHit = bestShot(state, enemy)?.chance.hit ?? 0
  const currentRisk = rivalExposure(state, enemy, enemy)
  const baseline = currentHit - currentRisk.incoming / 4
  const candidates = reachableCells(state.map, state.units, enemy)
    .filter((point) => point.cost < enemy.ap && !rivalHazardAt(state, point))
    .map((point) => {
      const hit = bestShot(state, enemy, point)?.chance.hit ?? 0
      const risk = rivalExposure(state, enemy, point)
      return {
        point,
        hit,
        score: hit - risk.incoming / 4 - risk.reaction / 2,
      }
    })
    .filter(
      (candidate) =>
        candidate.hit > 0 &&
        candidate.hit >= currentHit + 12 &&
        (candidate.score > baseline || rivalHazardAt(state, enemy)),
    )
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.hit - a.hit ||
        a.point.steps - b.point.steps ||
        a.point.y - b.point.y ||
        a.point.x - b.point.x,
    )
  return candidates[0]?.point ?? null
}

/** Critical-health rivals seek real directional cover or blocked sightlines
 * rather than charging a fresh squad. One-hit crews keep their authored AI. */
export function rivalRetreatDestination(state: TrainingState, enemy: Unit) {
  if (
    enemy.team !== 'rival' ||
    enemy.hp !== 1 ||
    enemy.maxHp <= 1 ||
    state.phase !== 'active'
  )
    return null
  const current = rivalExposure(state, enemy, enemy).incoming
  if (current < 45) return null
  const destination = reachableCells(state.map, state.units, enemy)
    .filter((point) => !rivalHazardAt(state, point))
    .map((point) => {
      const risk = rivalExposure(state, enemy, point)
      // At one HP, even a single reaction can end the retreat. Account for
      // immediate overwatch as well as the strongest subsequent shot.
      const exposure =
        risk.incoming + ((100 - risk.incoming) * risk.reaction) / 100
      return { point, exposure }
    })
    .filter((candidate) => current - candidate.exposure >= 25)
    .sort(
      (a, b) =>
        a.exposure - b.exposure ||
        a.point.cost - b.point.cost ||
        a.point.steps - b.point.steps ||
        a.point.y - b.point.y ||
        a.point.x - b.point.x,
    )[0]
  return destination?.point ?? null
}

function retreatRival(state: TrainingState, enemy: Unit): boolean {
  const destination = rivalRetreatDestination(state, enemy)
  if (!destination) return false
  enemy.x = destination.x
  enemy.y = destination.y
  enemy.ap -= destination.cost
  enemy.moved = true
  note(state, aliasFor(enemy) + ' falls back to a less exposed position.')
  triggerReactions(state, enemy)
  if (enemy.hp > 0 && state.phase === 'active' && enemy.ap > 0) {
    if (bestShot(state, enemy)) takeCover(enemy)
    else prepareOverwatch(enemy)
  }
  updateOutcome(state)
  return true
}

/** A one-hit clerk warns for an entire player round before the insured tile
 * burns. The receipt does not follow a moving hero or retarget after reload. */
export function cinderPlan(state: TrainingState, enemy: Unit): boolean {
  if (enemy.henchmanType !== 'cinder') return false
  if (enemy.hp <= 0) return true
  const insured = enemy.cinderTarget
  const wet = (p: Cell) =>
    !!state.rules?.hazards.some(
      (h) => h.kind === 'water' && h.x === p.x && h.y === p.y,
    )
  if (insured) {
    enemy.cinderTarget = null
    enemy.ap = 0
    if (wet(insured) || tileAt(state.map, insured).wall) {
      note(state, aliasFor(enemy) + ' loses the claim: the stamp fizzles.')
      return true
    }
    const victim = actorAt(state, insured)
    if (victim?.team === 'squad') {
      hurtUnit(state, victim, 1)
      recordImpact(state, enemy, victim, true)
      note(state, aliasFor(enemy) + ' ignites the insured tile!')
    } else note(state, aliasFor(enemy) + ' burns an empty claim.')
    updateOutcome(state)
    return true
  }
  const targets = state.units.filter((u) => u.team === 'squad' && u.hp > 0)
  const reserved = state.units
    .filter((u) => u.hp > 0 && u.cinderTarget)
    .map((u) => u.cinderTarget!)
  const available = targets
    .filter(
      (u) =>
        !wet(u) &&
        !reserved.some((p) => gridDistance(p, u) === 0) &&
        gridDistance(enemy, u) <= 3 &&
        lineOfSight(state.map, enemy, u),
    )
    .sort(
      (a, b) =>
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.id.localeCompare(b.id),
    )[0]
  if (available) {
    enemy.cinderTarget = { x: available.x, y: available.y }
    note(
      state,
      aliasFor(enemy) +
        ' stamps INSURED at column ' +
        (available.x + 1) +
        ', row ' +
        (available.y + 1) +
        '. That tile ignites next enemy turn.',
    )
  } else if (targets.length) {
    const distance = (p: Cell) =>
      Math.min(...targets.map((u) => gridDistance(p, u)))
    const move = reachableCells(state.map, state.units, enemy)
      .filter((p) => !rivalHazardAt(state, p))
      .sort(
        (a, b) =>
          distance(a) - distance(b) ||
          a.cost - b.cost ||
          a.y - b.y ||
          a.x - b.x,
      )[0]
    if (move && distance(move) < distance(enemy)) {
      enemy.x = move.x
      enemy.y = move.y
      enemy.ap -= move.cost
      enemy.moved = true
      triggerReactions(state, enemy)
    }
  }
  enemy.ap = 0
  return true
}

export function hushLaneContains(
  state: TrainingState,
  center: Cell,
  point: Cell,
): boolean {
  return (
    inside(state.map, point) &&
    !tileAt(state.map, point).wall &&
    point.y === center.y &&
    Math.abs(point.x - center.x) <= 1
  )
}

export function hushPlan(state: TrainingState, enemy: Unit): boolean {
  if (enemy.henchmanType !== 'hush') return false
  if (enemy.hp <= 0) return true
  const center = enemy.hushTarget
  const targets = state.units.filter((u) => u.team === 'squad' && u.hp > 0)
  if (center) {
    enemy.hushTarget = null
    enemy.ap = 0
    const victims = targets.filter((u) => hushLaneContains(state, center, u))
    for (const victim of victims)
      if (!victim.statuses.includes('suppressed'))
        victim.statuses.push('suppressed')
    note(
      state,
      aliasFor(enemy) +
        ' vacuums the marked corridor. ' +
        (victims.length
          ? victims.map(aliasFor).join(', ') + ' suppressed.'
          : 'The lane is empty.'),
    )
    return true
  }
  const reserved = state.units.filter((u) => u.hp > 0 && u.hushTarget)
  const target = targets
    .filter(
      (u) =>
        gridDistance(enemy, u) <= 3 &&
        lineOfSight(state.map, enemy, u) &&
        !reserved.some((other) =>
          hushLaneContains(state, other.hushTarget!, u),
        ),
    )
    .sort(
      (a, b) =>
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.id.localeCompare(b.id),
    )[0]
  if (target) {
    enemy.hushTarget = { x: target.x, y: target.y }
    note(
      state,
      aliasFor(enemy) +
        ' marks a VACUUM corridor in row ' +
        (target.y + 1) +
        '. Change lanes before the next enemy turn.',
    )
  } else if (targets.length) {
    const distance = (p: Cell) =>
      Math.min(...targets.map((u) => gridDistance(p, u)))
    const move = reachableCells(state.map, state.units, enemy)
      .filter((p) => !rivalHazardAt(state, p))
      .sort(
        (a, b) =>
          distance(a) - distance(b) ||
          a.cost - b.cost ||
          a.y - b.y ||
          a.x - b.x,
      )[0]
    if (move && distance(move) < distance(enemy)) {
      enemy.x = move.x
      enemy.y = move.y
      enemy.ap -= move.cost
      enemy.moved = true
      triggerReactions(state, enemy)
    }
  }
  enemy.ap = 0
  return true
}

/** A siphon targets an authored wet tile, not a moving hero. Each octopus
 * can keep one drain open; its previous tile becomes wet again on a new siphon. */
export function drytapPlan(state: TrainingState, enemy: Unit): boolean {
  if (enemy.henchmanType !== 'drytap') return false
  if (enemy.hp <= 0) return true
  if (enemy.drytapTarget) {
    enemy.ap = 0
    enemy.drytapSlick = { ...enemy.drytapTarget }
    enemy.drytapTarget = null
    note(
      state,
      aliasFor(enemy) +
        ' siphons the marked water. Slick ground costs an extra movement AP.',
    )
    return true
  }
  const wet = (state.rules?.hazards ?? [])
    .filter(
      (h) =>
        h.kind === 'water' &&
        !tileAt(state.map, h).wall &&
        !drytapSlickAt(state, h) &&
        !state.units.some(
          (u) =>
            u.hp > 0 && u.drytapTarget?.x === h.x && u.drytapTarget?.y === h.y,
        ),
    )
    .sort(
      (a, b) =>
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.y - b.y ||
        a.x - b.x,
    )
  const target = wet.find(
    (h) => gridDistance(enemy, h) <= 3 && lineOfSight(state.map, enemy, h),
  )
  if (target) {
    enemy.drytapTarget = { x: target.x, y: target.y }
    note(
      state,
      aliasFor(enemy) +
        ' marks a red SHUTOFF valve. Close it before the next enemy turn.',
    )
  } else if (wet.length) {
    // Use the ordinary movement budget, path, and reaction system.
    const distance = (p: Cell) =>
      Math.min(...wet.map((h) => gridDistance(p, h)))
    const move = reachableCells(state.map, state.units, enemy)
      .filter((p) => !rivalHazardAt(state, p))
      .sort(
        (a, b) =>
          distance(a) - distance(b) ||
          a.cost - b.cost ||
          a.y - b.y ||
          a.x - b.x,
      )[0]
    if (move && distance(move) < distance(enemy)) {
      enemy.x = move.x
      enemy.y = move.y
      enemy.ap -= move.cost
      enemy.moved = true
      triggerReactions(state, enemy)
    }
  }
  enemy.ap = 0
  return true
}

export function drytapValveTarget(state: TrainingState): Unit | undefined {
  const ally = selectedUnit(state)
  if (state.phase !== 'active' || !ally || ally.ap < 1) return undefined
  return state.units
    .filter(
      (unit) =>
        unit.hp > 0 &&
        unit.henchmanType === 'drytap' &&
        unit.drytapTarget &&
        gridDistance(ally, unit.drytapTarget) <= 1,
    )
    .sort((a, b) => a.id.localeCompare(b.id))[0]
}

export function closeDrytapValve(state: TrainingState): boolean {
  const enemy = drytapValveTarget(state)
  const ally = selectedUnit(state)
  if (!enemy || !ally) return false
  ally.ap--
  enemy.drytapTarget = null
  note(
    state,
    aliasFor(ally) + ' closes the red shutoff valve. The water supply is safe.',
  )
  return true
}

/** Two one-AP moves are the species' exception to the normal once-per-turn
 * movement rule. Both landing cells are committed for a whole player phase. */
function countdownLegs(state: TrainingState, enemy: Unit) {
  return reachableCells(state.map, state.units, enemy).filter(
    (p) => p.cost === 1 && !rivalHazardAt(state, p) && !drytapSlickAt(state, p),
  )
}

export function countdownPlan(state: TrainingState, enemy: Unit): boolean {
  if (enemy.henchmanType !== 'countdown') return false
  if (enemy.hp <= 0) return true
  const mid = enemy.countdownMid
  const finish = enemy.countdownFinish
  if (mid && finish) {
    enemy.countdownMid = null
    enemy.countdownFinish = null
    const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y
    const landingLegal = (point: Cell) =>
      !actorAt(state, point) &&
      !rivalHazardAt(state, point) &&
      !drytapSlickAt(state, point)
    if (
      enemy.ap < 2 ||
      !landingLegal(mid) ||
      !landingLegal(finish) ||
      !countdownLegs(state, enemy).some((p) => same(p, mid))
    ) {
      enemy.ap = 0
      note(
        state,
        aliasFor(enemy) + ' misses the countdown: a landing is blocked.',
      )
      return true
    }
    const projected = { ...enemy, ...mid, ap: 1, moved: false }
    const projectedState = {
      ...state,
      units: state.units.map((u) => (u.id === enemy.id ? projected : u)),
    }
    if (
      !countdownLegs(projectedState, projected).some((p) => same(p, finish))
    ) {
      enemy.ap = 0
      note(
        state,
        aliasFor(enemy) + ' misses the countdown: the finish is unreachable.',
      )
      return true
    }
    for (const point of [mid, finish]) {
      enemy.x = point.x
      enemy.y = point.y
      enemy.ap--
      enemy.moved = true
      triggerReactions(state, enemy)
      if (enemy.hp <= 0 || state.phase !== 'active') return true
    }
    const victims = state.units.filter(
      (u) => u.team === 'squad' && u.hp > 0 && gridDistance(u, finish) === 1,
    )
    for (const victim of victims)
      if (!victim.statuses.includes('suppressed'))
        victim.statuses.push('suppressed')
    note(
      state,
      aliasFor(enemy) +
        ' completes the double dash. ' +
        (victims.length
          ? victims.map(aliasFor).join(', ') + ' suppressed.'
          : 'Nobody is beside the finish.'),
    )
    return true
  }
  const heroes = state.units.filter((u) => u.team === 'squad' && u.hp > 0)
  if (enemy.ap >= 2 && heroes.length) {
    const reserved = state.units.filter((u) => u.hp > 0 && u.countdownFinish)
    const reservedAt = (p: Cell) =>
      reserved.some((u) =>
        [u.countdownMid, u.countdownFinish].some(
          (v) => v && gridDistance(v, p) === 0,
        ),
      )
    const distance = (p: Cell) =>
      Math.min(...heroes.map((u) => gridDistance(u, p)))
    const routes = countdownLegs(state, enemy)
      .filter((p) => !reservedAt(p))
      .flatMap((first) => {
        const projected = {
          ...enemy,
          x: first.x,
          y: first.y,
          ap: 1,
          moved: false,
        }
        const projectedState = {
          ...state,
          units: state.units.map((u) => (u.id === enemy.id ? projected : u)),
        }
        return countdownLegs(projectedState, projected)
          .filter((p) => gridDistance(p, enemy) > 0 && !reservedAt(p))
          .map((last) => ({ first, last }))
      })
      .sort(
        (a, b) =>
          distance(a.last) - distance(b.last) ||
          distance(a.first) - distance(b.first) ||
          a.last.y - b.last.y ||
          a.last.x - b.last.x ||
          a.first.y - b.first.y ||
          a.first.x - b.first.x,
      )
    const route = routes[0]
    if (route) {
      enemy.countdownMid = { x: route.first.x, y: route.first.y }
      enemy.countdownFinish = { x: route.last.x, y: route.last.y }
      note(
        state,
        aliasFor(enemy) +
          ' rings the countdown bell. Block either marked landing.',
      )
    }
  }
  enemy.ap = 0
  return true
}

export function countdownBellTarget(state: TrainingState): Unit | undefined {
  const ally = selectedUnit(state)
  if (state.phase !== 'active' || !ally || ally.ap < 1) return undefined
  return state.units
    .filter(
      (u) =>
        u.hp > 0 &&
        u.henchmanType === 'countdown' &&
        u.countdownMid &&
        u.countdownFinish &&
        gridDistance(u, ally) === 1,
    )
    .sort((a, b) => a.id.localeCompare(b.id))[0]
}

export function interruptCountdownBell(state: TrainingState): boolean {
  const enemy = countdownBellTarget(state)
  const ally = selectedUnit(state)
  if (!enemy || !ally) return false
  ally.ap--
  enemy.countdownMid = null
  enemy.countdownFinish = null
  note(state, aliasFor(ally) + ' silences the countdown bell.')
  return true
}

/** The footprint is locked at warning time. Walls and off-board tiles
 * never participate, and no extra target is chosen on the resolution turn. */
export function errorBurstContains(
  state: TrainingState,
  center: Cell,
  point: Cell,
): boolean {
  return (
    inside(state.map, point) &&
    !tileAt(state.map, point).wall &&
    gridDistance(center, point) <= 1
  )
}

export function mistakePlan(state: TrainingState, enemy: Unit): boolean {
  if (enemy.henchmanType !== 'mistake') return false
  if (enemy.hp <= 0) return true
  const center = enemy.errorTarget
  const heroes = state.units.filter((u) => u.team === 'squad' && u.hp > 0)
  if (center) {
    enemy.errorTarget = null
    enemy.ap = 0
    if (tileAt(state.map, center).wall) {
      note(state, aliasFor(enemy) + ' loses the calculation under rubble.')
      return true
    }
    const victims = heroes.filter((u) => errorBurstContains(state, center, u))
    for (const victim of victims) {
      hurtUnit(state, victim, 1)
      recordImpact(state, enemy, victim, true)
    }
    note(
      state,
      aliasFor(enemy) +
        ' resolves the error burst. ' +
        (victims.length
          ? victims.map(aliasFor).join(', ') + ' take one damage.'
          : 'The cross is empty.'),
    )
    updateOutcome(state)
    return true
  }
  const reserved = state.units.filter((u) => u.hp > 0 && u.errorTarget)
  const target = heroes
    .filter(
      (u) =>
        gridDistance(enemy, u) <= 3 &&
        lineOfSight(state.map, enemy, u) &&
        !reserved.some((other) =>
          errorBurstContains(state, other.errorTarget!, u),
        ),
    )
    .sort(
      (a, b) =>
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.id.localeCompare(b.id),
    )[0]
  if (target) {
    enemy.errorTarget = { x: target.x, y: target.y }
    note(
      state,
      aliasFor(enemy) +
        ' writes an ERROR cross. Erase its center or leave the marked tiles.',
    )
  } else if (heroes.length) {
    const distance = (p: Cell) =>
      Math.min(...heroes.map((u) => gridDistance(p, u)))
    const move = reachableCells(state.map, state.units, enemy)
      .filter((p) => !rivalHazardAt(state, p) && !drytapSlickAt(state, p))
      .sort(
        (a, b) =>
          distance(a) - distance(b) ||
          a.cost - b.cost ||
          a.y - b.y ||
          a.x - b.x,
      )[0]
    if (move && distance(move) < distance(enemy)) {
      enemy.x = move.x
      enemy.y = move.y
      enemy.ap -= move.cost
      enemy.moved = true
      triggerReactions(state, enemy)
    }
  }
  enemy.ap = 0
  return true
}

export function errorCalculationTarget(state: TrainingState): Unit | undefined {
  const ally = selectedUnit(state)
  if (state.phase !== 'active' || !ally || ally.ap < 1) return undefined
  return state.units
    .filter(
      (u) =>
        u.hp > 0 &&
        u.henchmanType === 'mistake' &&
        u.errorTarget &&
        gridDistance(ally, u.errorTarget) <= 1 &&
        !tileAt(state.map, u.errorTarget).wall,
    )
    .sort((a, b) => a.id.localeCompare(b.id))[0]
}

export function eraseErrorCalculation(state: TrainingState): boolean {
  const enemy = errorCalculationTarget(state)
  const ally = selectedUnit(state)
  if (!enemy || !ally) return false
  ally.ap--
  enemy.errorTarget = null
  note(state, aliasFor(ally) + ' erases the faulty calculation.')
  return true
}

/** A live chain of two singers grants reach, without mutating saved profiles. */
function jingleChain(
  state: TrainingState,
  villain: Unit,
  from: Cell = villain,
): Unit[] {
  if (
    villain.team !== 'rival' ||
    villain.hp <= 0 ||
    villain.henchmanType ||
    villain.identity !== 'accident-social'
  )
    return []
  const singers = state.units.filter(
    (u) =>
      u.team === villain.team &&
      u.henchmanType === 'jingle' &&
      u.hp > 0 &&
      (u.jingleMutedUntil ?? 0) < state.turn,
  )
  const linked: Unit[] = []
  let frontier: Cell[] = [from]
  while (frontier.length) {
    const next = singers.filter(
      (u) =>
        !linked.includes(u) && frontier.some((p) => gridDistance(p, u) === 1),
    )
    linked.push(...next)
    frontier = next
  }
  return linked
}
export function jingleReachBonus(
  state: TrainingState,
  villain: Unit,
  from: Cell = villain,
): number {
  return jingleChain(state, villain, from).length >= 2 ? 2 : 0
}
export function jingleRelayAt(state: TrainingState, point: Cell): boolean {
  return state.units.some((villain) => {
    const chain = jingleChain(state, villain)
    return (
      chain.length >= 2 &&
      [villain, ...chain].some((u) => u.x === point.x && u.y === point.y)
    )
  })
}
export function jingleSilenceTarget(state: TrainingState): Unit | undefined {
  const ally = selectedUnit(state)
  if (state.phase !== 'active' || !ally || ally.ap < 1) return undefined
  return state.units
    .filter(
      (u) =>
        u.hp > 0 &&
        u.team === 'rival' &&
        u.henchmanType === 'jingle' &&
        (u.jingleMutedUntil ?? 0) < state.turn &&
        gridDistance(ally, u) === 1,
    )
    .sort((a, b) => a.id.localeCompare(b.id))[0]
}
export function silenceJingleRelay(state: TrainingState): boolean {
  const target = jingleSilenceTarget(state)
  const ally = selectedUnit(state)
  if (!target || !ally) return false
  ally.ap--
  target.jingleMutedUntil = state.turn
  note(
    state,
    aliasFor(ally) +
      ' silences ' +
      aliasFor(target) +
      ' for the next enemy phase.',
  )
  return true
}
export function jinglePlan(state: TrainingState, enemy: Unit): boolean {
  if (enemy.henchmanType !== 'jingle') return false
  if (enemy.hp <= 0) return true
  const villain = state.units.find(
    (u) =>
      u.team === enemy.team &&
      u.hp > 0 &&
      !u.henchmanType &&
      u.identity === 'accident-social',
  )
  if (
    villain &&
    (enemy.jingleMutedUntil ?? 0) < state.turn &&
    !jingleReachBonus(state, villain)
  ) {
    const partners = state.units.filter(
      (u) =>
        u.id !== enemy.id &&
        u.hp > 0 &&
        u.team === enemy.team &&
        u.henchmanType === 'jingle' &&
        (u.jingleMutedUntil ?? 0) < state.turn &&
        gridDistance(u, villain) === 1,
    )
    const distance = (p: Cell) =>
      Math.min(...[villain, ...partners].map((u) => gridDistance(p, u)))
    const move = reachableCells(state.map, state.units, enemy)
      .filter((p) => !rivalHazardAt(state, p) && !drytapSlickAt(state, p))
      .sort(
        (a, b) =>
          distance(a) - distance(b) ||
          a.cost - b.cost ||
          a.y - b.y ||
          a.x - b.x,
      )[0]
    if (move && distance(move) < distance(enemy)) {
      enemy.x = move.x
      enemy.y = move.y
      enemy.ap -= move.cost
      enemy.moved = true
      triggerReactions(state, enemy)
    }
  }
  enemy.ap = 0
  return true
}
const MAGIC_CORNERS = [
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: 1, y: 1 },
]
const MAGIC_CROSS = [
  { x: 0, y: 0 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
]

export function magicCrewCells(
  state: TrainingState,
  kind: MagicCrewKind,
  center: Cell,
): Cell[] {
  if (tileAt(state.map, center).wall) return []
  let offsets: Cell[] = [{ x: 0, y: 0 }]
  if (kind === 'magic-fire')
    offsets = MAGIC_CROSS.filter((point) => point.y === 0)
  else if (kind === 'magic-earth')
    offsets = MAGIC_CROSS.filter((point) => point.x === 0)
  else if (kind === 'magic-air' || kind === 'magic-genius')
    offsets = [...MAGIC_CROSS, ...MAGIC_CORNERS]
  return offsets
    .map((offset) => ({ x: center.x + offset.x, y: center.y + offset.y }))
    .filter(
      (point) =>
        inside(state.map, point) &&
        !tileAt(state.map, point).wall &&
        (gridDistance(center, point) === 0 ||
          lineOfSight(state.map, center, point)),
    )
}

function proofVertex(center: Cell, point: Cell): boolean {
  return (
    Math.abs(point.x - center.x) === 1 && Math.abs(point.y - center.y) === 1
  )
}

function repeatedCrewRule(
  unit: Unit,
): NonNullable<Unit['magicCrewRule']> | null {
  if (unit.fired) return 'fire'
  if (unit.moved) return 'move'
  if (unit.statuses.includes('guarded')) return 'guard'
  return null
}

function brokeCrewRule(unit: Unit, rule: Unit['magicCrewRule']): boolean {
  return rule === 'fire'
    ? unit.fired
    : rule === 'move'
      ? unit.moved
      : rule === 'guard' && unit.statuses.includes('guarded')
}

export function magicCrewWarningAt(state: TrainingState, point: Cell) {
  for (const enemy of state.units) {
    const kind = magicCrewKind(enemy)
    if (
      enemy.hp <= 0 ||
      !kind ||
      !enemy.magicCrewTarget ||
      !magicCrewCells(state, kind, enemy.magicCrewTarget).some(
        (cell) => gridDistance(cell, point) === 0,
      )
    )
      continue
    if (kind === 'magic-genius' && proofVertex(enemy.magicCrewTarget, point))
      return 'VERTEX'
    if (kind === 'magic-birthright' && enemy.magicCrewRule)
      return 'NO ' + enemy.magicCrewRule.toUpperCase()
    return MAGIC_CREW_TELLS[kind].warning
  }
  return null
}

export function magicCrewWarningDescription(warning: string): string {
  switch (warning) {
    case 'CANDLE':
      return 'Candle chain burns next enemy turn. Move away or douse a link.'
    case 'INK':
      return 'Ink cloud suppresses exposed heroes next enemy turn. Move away or find cover.'
    case 'SEAM':
      return 'The stitched seam pulls heroes toward the goblin. Leave it or hunker down.'
    case 'MIRROR':
      return 'A watery copy strikes nearby heroes if this tile is empty. Occupy it or retreat.'
    case 'CHIME':
      return 'A chime seals the signature power on this square. Step away.'
    case 'VERTEX':
      return 'Occupy this corner to interrupt the geometric proof.'
    case 'PROOF':
      return 'The inner cross takes one damage if the proof closes. Occupy a corner or leave.'
    case 'CLAP':
      return 'The adjacent rival gets a double-speed advance. Rout the clapping hand or block its route.'
    default:
      return 'Do not repeat the announced action on this square. Choose a different action or leave.'
  }
}

function magicCrewApproach(state: TrainingState, enemy: Unit, targets: Unit[]) {
  if (!targets.length) return
  const distance = (point: Cell) =>
    Math.min(...targets.map((unit) => gridDistance(point, unit)))
  const move = reachableCells(state.map, state.units, enemy)
    .filter((point) => !rivalHazardAt(state, point))
    .sort(
      (a, b) =>
        distance(a) - distance(b) || a.cost - b.cost || a.y - b.y || a.x - b.x,
    )[0]
  if (move && distance(move) < distance(enemy)) {
    enemy.x = move.x
    enemy.y = move.y
    enemy.ap -= move.cost
    enemy.moved = true
    triggerReactions(state, enemy)
  }
}

function magicCrewPull(state: TrainingState, enemy: Unit, victim: Unit) {
  if (victim.statuses.includes('guarded')) return
  const distance = gridDistance(victim, enemy)
  const landing = MAGIC_CROSS.filter(
    (offset) => offset.x !== 0 || offset.y !== 0,
  )
    .map((offset) => ({ x: victim.x + offset.x, y: victim.y + offset.y }))
    .filter(
      (point) =>
        gridDistance(point, enemy) < distance &&
        pathDistance(state.map, state.units, victim, point) === 1,
    )
    .sort((a, b) => a.y - b.y || a.x - b.x)[0]
  if (!landing) return
  victim.x = landing.x
  victim.y = landing.y
  triggerReactions(state, victim)
}

function magicCrewEncore(state: TrainingState, enemy: Unit, center: Cell) {
  const ally = actorAt(state, center)
  if (
    !ally ||
    ally.id === enemy.id ||
    ally.team !== enemy.team ||
    gridDistance(ally, enemy) !== 1 ||
    ally.ap < 1 ||
    ally.moved
  )
    return false
  const heroes = state.units.filter(
    (unit) => unit.team === 'squad' && unit.hp > 0,
  )
  if (!heroes.length) return false
  const boosted = { ...ally, ap: 1, mobility: 2 * (ally.mobility ?? 3) }
  const distance = (point: Cell) =>
    Math.min(...heroes.map((hero) => gridDistance(point, hero)))
  const move = reachableCells(state.map, state.units, boosted)
    .filter(
      (point) => !rivalHazardAt(state, point) && !drytapSlickAt(state, point),
    )
    .sort(
      (a, b) =>
        distance(a) - distance(b) ||
        a.steps - b.steps ||
        a.y - b.y ||
        a.x - b.x,
    )[0]
  if (!move || distance(move) >= distance(ally)) return false
  ally.x = move.x
  ally.y = move.y
  ally.ap -= 1
  ally.moved = true
  triggerReactions(state, ally)
  return true
}

export function magicCrewPlan(state: TrainingState, enemy: Unit): boolean {
  const kind = magicCrewKind(enemy)
  if (!kind) return false
  if (enemy.hp <= 0) return true
  const targets = state.units.filter(
    (unit) => unit.team === 'squad' && unit.hp > 0,
  )
  const center = enemy.magicCrewTarget
  if (center) {
    const rule = enemy.magicCrewRule
    enemy.magicCrewTarget = null
    if (rule) enemy.magicCrewRule = null
    const cells = magicCrewCells(state, kind, center)
    const victims = targets.filter((unit) =>
      cells.some((cell) => gridDistance(cell, unit) === 0),
    )
    if (kind === 'magic-fire') {
      const doused = cells.some((cell) =>
        state.rules?.hazards.some(
          (hazard) =>
            hazard.kind === 'water' && gridDistance(cell, hazard) === 0,
        ),
      )
      if (doused)
        note(state, aliasFor(enemy) + ' loses the whole candle chain to water.')
      else {
        for (const victim of victims) hurtUnit(state, victim, 1)
        note(state, aliasFor(enemy) + ' ignites the candle chain.')
      }
    } else if (kind === 'magic-air') {
      for (const victim of victims)
        if (
          !tileAt(state.map, victim).cover &&
          !victim.statuses.includes('suppressed')
        )
          victim.statuses.push('suppressed')
      note(state, aliasFor(enemy) + ' rains ink on the exposed squares.')
    } else if (kind === 'magic-earth') {
      for (const victim of victims) {
        if (state.phase !== 'active') break
        magicCrewPull(state, enemy, victim)
      }
      note(state, aliasFor(enemy) + ' tugs the stitched corridor.')
    } else if (kind === 'magic-water') {
      const echo =
        cells.length && !actorAt(state, center)
          ? targets
              .filter(
                (unit) =>
                  gridDistance(center, unit) <= 2 &&
                  lineOfSight(state.map, center, unit),
              )
              .sort(
                (a, b) =>
                  gridDistance(center, a) - gridDistance(center, b) ||
                  a.id.localeCompare(b.id),
              )[0]
          : null
      if (echo) {
        hurtUnit(state, echo, 1)
        note(
          state,
          aliasFor(enemy) +
            ' sends a watery double to strike ' +
            aliasFor(echo) +
            '.',
        )
      } else note(state, aliasFor(enemy) + ' loses the borrowed reflection.')
    } else if (kind === 'magic-discipline') {
      for (const victim of victims)
        if (!victim.statuses.includes('sealed')) victim.statuses.push('sealed')
      note(state, aliasFor(enemy) + ' rings the power-sealing chime.')
    } else if (kind === 'magic-genius') {
      const corners = cells.filter((cell) => proofVertex(center, cell))
      const broken =
        corners.length !== 4 ||
        corners.some((corner) => actorAt(state, corner)?.team === 'squad')
      if (!broken)
        for (const victim of victims)
          if (!proofVertex(center, victim)) hurtUnit(state, victim, 1)
      note(
        state,
        aliasFor(enemy) +
          (broken
            ? ' loses a vertex; the proof collapses.'
            : ' closes the geometric proof.'),
      )
    } else if (kind === 'magic-birthright') {
      for (const victim of victims)
        if (brokeCrewRule(victim, rule)) hurtUnit(state, victim, 1)
      note(state, aliasFor(enemy) + ' enforces the announced house rule.')
    } else {
      const advanced = cells.length && magicCrewEncore(state, enemy, center)
      note(
        state,
        aliasFor(enemy) +
          (advanced
            ? ' completes the encore advance.'
            : ' loses the third clap.'),
      )
    }
    enemy.ap = 0
    updateOutcome(state)
    return true
  }
  const partners = state.units.filter(
    (unit) => unit.team === enemy.team && unit.id !== enemy.id && unit.hp > 0,
  )
  const candidates = kind === 'magic-social' ? partners : targets
  const target = candidates
    .filter(
      (unit) =>
        (kind === 'magic-social'
          ? gridDistance(enemy, unit) === 1
          : gridDistance(enemy, unit) <= 4 &&
            lineOfSight(state.map, enemy, unit)) &&
        !magicCrewWarningAt(state, unit) &&
        (kind !== 'magic-birthright' || repeatedCrewRule(unit)) &&
        (kind !== 'magic-genius' ||
          magicCrewCells(state, kind, unit).filter((point) =>
            proofVertex(unit, point),
          ).length === 4),
    )
    .sort(
      (a, b) =>
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.id.localeCompare(b.id),
    )[0]
  if (target) {
    enemy.magicCrewTarget = { x: target.x, y: target.y }
    if (kind === 'magic-birthright')
      enemy.magicCrewRule = repeatedCrewRule(target)
    note(
      state,
      aliasFor(enemy) +
        ' marks ' +
        (magicCrewWarningAt(state, target) ?? MAGIC_CREW_TELLS[kind].warning) +
        '. ' +
        MAGIC_CREW_TELLS[kind].tell,
    )
  } else magicCrewApproach(state, enemy, candidates)
  enemy.ap = 0
  return true
}

function techCrewCells(
  state: TrainingState,
  kind: TechCrewKind,
  center: Cell,
): Cell[] {
  if (!inside(state.map, center) || tileAt(state.map, center).wall) return []
  const offsets =
    kind === 'tech-air'
      ? MAGIC_CROSS.filter((point) => point.y === 0)
      : kind === 'tech-genius' || kind === 'tech-fire'
        ? MAGIC_CROSS
        : [{ x: 0, y: 0 }]
  return offsets
    .map((offset) => ({ x: center.x + offset.x, y: center.y + offset.y }))
    .filter(
      (point) =>
        inside(state.map, point) &&
        !tileAt(state.map, point).wall &&
        (gridDistance(point, center) === 0 ||
          lineOfSight(state.map, center, point)),
    )
}

export function techCrewObstacleAt(state: TrainingState, point: Cell) {
  for (const enemy of state.units) {
    const kind = techCrewKind(enemy)
    if (
      enemy.hp > 0 &&
      enemy.techCrewActive &&
      (kind === 'tech-earth' || kind === 'tech-genius') &&
      techCrewCells(state, kind, enemy.techCrewActive).some(
        (cell) => gridDistance(cell, point) === 0,
      )
    )
      return kind === 'tech-earth' ? 'BARRICADE' : 'STICKY'
  }
  return null
}

export function techCrewWarningAt(state: TrainingState, point: Cell) {
  const obstacle = techCrewObstacleAt(state, point)
  if (obstacle) return obstacle
  for (const enemy of state.units) {
    const kind = techCrewKind(enemy)
    if (
      enemy.hp > 0 &&
      kind &&
      enemy.techCrewTarget &&
      techCrewCells(state, kind, enemy.techCrewTarget).some(
        (cell) => gridDistance(cell, point) === 0,
      )
    )
      return TECH_CREW_TELLS[kind].warning
  }
  return null
}

export function techCrewWarningDescription(warning: string): string {
  if (warning === 'BARRICADE' || warning === 'STICKY')
    return 'Entering this tile costs one extra movement AP this round.'
  const tell = Object.values(TECH_CREW_TELLS).find(
    (entry) => entry.warning === warning,
  )
  return tell?.tell ?? ''
}

function techCrewLanding(state: TrainingState, enemy: Unit, center: Cell) {
  const steps = pathDistance(state.map, state.units, enemy, center)
  return steps === 2 && !rivalHazardAt(state, center)
}

function techCrewAlly(
  state: TrainingState,
  enemy: Unit,
  center: Cell,
  reach: number,
) {
  const ally = actorAt(state, center)
  return ally &&
    ally.team === enemy.team &&
    ally.id !== enemy.id &&
    gridDistance(ally, enemy) <= reach &&
    lineOfSight(state.map, enemy, ally)
    ? ally
    : null
}

export function techCrewPlan(state: TrainingState, enemy: Unit): boolean {
  const kind = techCrewKind(enemy)
  if (!kind) return false
  if (enemy.hp <= 0) return true
  if (enemy.techCrewActive) enemy.techCrewActive = null
  const heroes = state.units.filter(
    (unit) => unit.team === 'squad' && unit.hp > 0,
  )
  const partners = state.units.filter(
    (unit) => unit.team === enemy.team && unit.id !== enemy.id && unit.hp > 0,
  )
  const center = enemy.techCrewTarget
  if (center) {
    enemy.techCrewTarget = null
    const cells = techCrewCells(state, kind, center)
    const occupant = actorAt(state, center)
    if (!cells.length) note(state, aliasFor(enemy) + ' loses its marked tile.')
    else if (kind === 'tech-fire') {
      const wet = cells.some((cell) =>
        state.rules?.hazards.some(
          (hazard) =>
            hazard.kind === 'water' && gridDistance(cell, hazard) === 0,
        ),
      )
      if (
        wet ||
        (occupant?.team === 'squad' && occupant.statuses.includes('guarded'))
      )
        note(state, aliasFor(enemy) + ' has its slag quenched.')
      else {
        for (const prop of state.rules?.props ?? [])
          if (cells.some((cell) => gridDistance(cell, prop) === 0))
            damageProp(state, prop.id, 'melts in the slag')
        note(state, aliasFor(enemy) + ' melts nearby breakable cover.')
      }
    } else if (kind === 'tech-air') {
      for (const hero of heroes)
        if (
          cells.some((cell) => gridDistance(cell, hero) === 0) &&
          !hero.statuses.includes('sealed')
        )
          hero.statuses.push('sealed')
      note(state, aliasFor(enemy) + ' grounds signature powers in the lane.')
    } else if (kind === 'tech-earth') {
      if (!occupant) {
        enemy.techCrewActive = center
        note(state, aliasFor(enemy) + ' raises the temporary barricade.')
      } else
        note(state, aliasFor(enemy) + ' cannot build on an occupied permit.')
    } else if (kind === 'tech-water' || kind === 'tech-birthright') {
      const ally = techCrewAlly(
        state,
        enemy,
        center,
        kind === 'tech-water' ? 1 : 3,
      )
      if (ally) {
        if (!ally.statuses.includes('guarded')) ally.statuses.push('guarded')
        if (kind === 'tech-water') {
          ally.statuses = ally.statuses.filter((status) => status !== 'marked')
          ally.fired = true
          ally.overwatch = false
        } else ally.moved = true
      }
      note(
        state,
        aliasFor(enemy) +
          (ally
            ? kind === 'tech-water'
              ? ' inflates the rescue bubble.'
              : ' issues the cover warranty.'
            : ' loses the protected partner.'),
      )
    } else if (kind === 'tech-discipline') {
      const ally = techCrewAlly(state, enemy, center, 1)
      const advanced = ally && magicCrewEncore(state, enemy, center)
      note(
        state,
        aliasFor(enemy) +
          (advanced
            ? ' completes the ribbon sprint.'
            : ' loses the ribbon relay.'),
      )
    } else if (kind === 'tech-genius') {
      if (techCrewLanding(state, enemy, center)) {
        enemy.x = center.x
        enemy.y = center.y
        enemy.moved = true
        enemy.techCrewActive = center
        triggerReactions(state, enemy)
        note(state, aliasFor(enemy) + ' ricochets into a sticky landing.')
      } else note(state, aliasFor(enemy) + ' loses its landing.')
    } else {
      if (!occupant) {
        const decoy = { ...enemy, ...center, hp: 1 }
        for (const watcher of heroes) {
          // Use the real reaction resolver, but never damage the actual crew
          // or add the ephemeral projection to the canonical save roster.
          const reaction = resolveOverwatch(state, state.map, watcher, {
            ...decoy,
          })
          if (reaction)
            note(
              state,
              aliasFor(watcher) + ' spends overwatch on false footage.',
            )
        }
      }
      note(state, aliasFor(enemy) + ' ends the false broadcast.')
    }
    enemy.ap = 0
    updateOutcome(state)
    return true
  }
  const support =
    kind === 'tech-water' ||
    kind === 'tech-discipline' ||
    kind === 'tech-birthright'
  let candidates: Cell[] = heroes
  if (support) {
    candidates = partners.filter(
      (unit) =>
        gridDistance(enemy, unit) <= (kind === 'tech-birthright' ? 3 : 1),
    )
  } else if (kind === 'tech-fire') {
    candidates = (state.rules?.props ?? []).filter((prop) =>
      state.field?.props.some((live) => live.id === prop.id && live.hp > 0),
    )
  } else if (kind === 'tech-earth' || kind === 'tech-social') {
    candidates = heroes
      .flatMap((hero) =>
        MAGIC_CROSS.filter((offset) => offset.x || offset.y).map((offset) => ({
          x: hero.x + offset.x,
          y: hero.y + offset.y,
        })),
      )
      .filter((point) => !actorAt(state, point))
  } else if (kind === 'tech-genius') {
    candidates = reachableCells(state.map, state.units, enemy).filter(
      (point) => point.steps === 2 && !rivalHazardAt(state, point),
    )
  }
  const distance = (point: Cell) =>
    Math.min(...heroes.map((hero) => gridDistance(point, hero)))
  const target = candidates
    .filter(
      (point) =>
        inside(state.map, point) &&
        !tileAt(state.map, point).wall &&
        gridDistance(enemy, point) <= 4 &&
        lineOfSight(state.map, enemy, point) &&
        !techCrewWarningAt(state, point),
    )
    .sort(
      (a, b) =>
        distance(a) - distance(b) ||
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.y - b.y ||
        a.x - b.x,
    )[0]
  if (target) {
    enemy.techCrewTarget = { x: target.x, y: target.y }
    note(
      state,
      aliasFor(enemy) +
        ' marks ' +
        TECH_CREW_TELLS[kind].warning +
        '. ' +
        TECH_CREW_TELLS[kind].tell,
    )
  } else magicCrewApproach(state, enemy, support ? partners : heroes)
  enemy.ap = 0
  return true
}

function alienNeighbors(state: TrainingState, point: Cell): Cell[] {
  return MAGIC_CROSS.filter((offset) => offset.x !== 0 || offset.y !== 0)
    .map((offset) => ({ x: point.x + offset.x, y: point.y + offset.y }))
    .filter(
      (cell) =>
        inside(state.map, cell) &&
        !tileAt(state.map, cell).wall &&
        !actorAt(state, cell),
    )
    .sort((a, b) => a.y - b.y || a.x - b.x)
}
function alienWaterPull(state: TrainingState, enemy: Unit, hero: Unit) {
  if (hero.statuses.includes('guarded') || tileAt(state.map, hero).cover)
    return false
  const edge =
    (state.rules?.hazards ?? [])
      .filter((hazard) => hazard.kind === 'water')
      .sort(
        (a, b) =>
          gridDistance(hero, a) - gridDistance(hero, b) ||
          a.y - b.y ||
          a.x - b.x,
      )[0] ?? enemy
  const to = alienNeighbors(state, hero)
    .filter(
      (cell) =>
        gridDistance(cell, edge) < gridDistance(hero, edge) &&
        pathDistance(state.map, state.units, hero, cell) === 1,
    )
    .sort(
      (a, b) =>
        gridDistance(a, edge) - gridDistance(b, edge) || a.y - b.y || a.x - b.x,
    )[0]
  if (!to) return false
  hero.x = to.x
  hero.y = to.y
  triggerReactions(state, hero)
  return true
}
function alienSkiffRetreat(state: TrainingState, enemy: Unit) {
  const edge = (point: Cell) =>
    Math.min(
      point.x,
      point.y,
      state.map.width - 1 - point.x,
      state.map.height - 1 - point.y,
    )
  const to = reachableCells(state.map, state.units, { ...enemy, ap: 1 })
    .filter((cell) => !rivalHazardAt(state, cell))
    .sort(
      (a, b) =>
        edge(a) - edge(b) || a.steps - b.steps || a.y - b.y || a.x - b.x,
    )[0]
  if (!to || edge(to) >= edge(enemy)) return
  enemy.x = to.x
  enemy.y = to.y
  enemy.moved = true
  triggerReactions(state, enemy)
}

export function alienCrewPlan(state: TrainingState, enemy: Unit): boolean {
  const kind = alienCrewKind(enemy)
  if (!kind) return false
  if (enemy.hp <= 0) return true
  if (enemy.alienCrewActive) enemy.alienCrewActive = null
  if (enemy.alienCrewLink) enemy.alienCrewLink = null
  const heroes = state.units.filter(
    (unit) => unit.team === 'squad' && unit.hp > 0,
  )
  const center = enemy.alienCrewTarget
  const counter = enemy.alienCrewCounter
  if (center) {
    enemy.alienCrewTarget = null
    if (counter) enemy.alienCrewCounter = null
    const cells = alienCrewCells(state, kind, center)
    const occupant = actorAt(state, center)
    const other = counter ? actorAt(state, counter) : undefined
    const victim = occupant?.team === 'squad' ? occupant : undefined
    const blocked = !counter || !!other || tileAt(state.map, counter).wall
    if (!cells.length) note(state, aliasFor(enemy) + ' loses its target.')
    else if (kind === 'alien-fire') {
      for (const hero of heroes)
        if (
          cells.some((cell) => gridDistance(cell, hero) === 0) &&
          !tileAt(state.map, hero).cover &&
          !hero.statuses.includes('guarded')
        )
          hurtUnit(state, hero, 1)
      note(state, aliasFor(enemy) + ' sweeps the marked row with sunlight.')
      updateOutcome(state)
      if (state.phase === 'active') alienSkiffRetreat(state, enemy)
    } else if (kind === 'alien-air' || kind === 'alien-earth') {
      if (!blocked && (kind === 'alien-air' || victim)) {
        enemy.alienCrewActive = center
        note(
          state,
          aliasFor(enemy) +
            (kind === 'alien-air'
              ? ' annexes the marked tile.'
              : ' closes the glass display case.'),
        )
      } else note(state, aliasFor(enemy) + ' has the marked claim interrupted.')
    } else if (kind === 'alien-water') {
      if (
        victim &&
        gridDistance(enemy, victim) <= 4 &&
        lineOfSight(state.map, enemy, victim) &&
        alienWaterPull(state, enemy, victim)
      )
        note(state, aliasFor(enemy) + ' pulls a listener toward the water.')
      else note(state, aliasFor(enemy) + ' loses the listener.')
    } else if (kind === 'alien-genius') {
      if (
        victim?.power &&
        !victim.powerSpent &&
        (victim.powerCooldown ?? 0) > 0 &&
        !victim.statuses.includes('guarded')
      ) {
        const max = tacticFor(victim.power)?.cooldown ?? 0
        if (max > (victim.powerCooldown ?? 0))
          victim.powerCooldown = Math.min(max, (victim.powerCooldown ?? 0) + 1)
        note(state, aliasFor(enemy) + ' delays the claimed gadget.')
      } else note(state, aliasFor(enemy) + ' has the claim voided.')
    } else if (kind === 'alien-birthright') {
      if (!occupant && !blocked && counter && !rivalHazardAt(state, counter)) {
        enemy.x = counter.x
        enemy.y = counter.y
        enemy.moved = true
        enemy.ap = 1
        triggerReactions(state, enemy)
        if (enemy.hp > 0 && state.phase === 'active') {
          const shot = bestShot(state, enemy)
          if (shot) {
            const result = attack(state, enemy, shot.target, 1)
            if (result) recordImpact(state, enemy, shot.target, result.hit)
          }
        }
        note(state, aliasFor(enemy) + ' hops between the paired mirrors.')
      } else note(state, aliasFor(enemy) + ' has a mirror covered.')
    } else {
      if (victim && other?.team === 'squad' && other.id !== victim.id) {
        enemy.alienCrewLink = [victim.id, other.id]
        note(state, aliasFor(enemy) + ' links the two introductions.')
      } else note(state, aliasFor(enemy) + ' loses the second introduction.')
    }
    enemy.ap = 0
    updateOutcome(state)
    return true
  }
  const distance = (cell: Cell) =>
    Math.min(...heroes.map((hero) => gridDistance(hero, cell)))
  const candidates: Cell[] =
    kind === 'alien-air'
      ? heroes.flatMap((hero) => alienNeighbors(state, hero))
      : kind === 'alien-genius'
        ? heroes.filter(
            (hero) =>
              hero.power &&
              !hero.powerSpent &&
              (hero.powerCooldown ?? 0) > 0 &&
              (hero.powerCooldown ?? 0) <
                (tacticFor(hero.power)?.cooldown ?? 0),
          )
        : heroes
  const targets = candidates
    .filter(
      (cell) =>
        gridDistance(enemy, cell) <= 4 &&
        lineOfSight(state.map, enemy, cell) &&
        !alienCrewWarningAt(state, cell),
    )
    .sort(
      (a, b) =>
        distance(a) - distance(b) ||
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.y - b.y ||
        a.x - b.x,
    )
  for (const target of targets) {
    let first: Cell = target
    let second: Cell | null = null
    if (kind === 'alien-air' || kind === 'alien-earth') {
      second =
        alienNeighbors(state, target).find(
          (cell) =>
            lineOfSight(state.map, enemy, cell) &&
            !alienCrewWarningAt(state, cell),
        ) ?? null
      if (!second) continue
    } else if (kind === 'alien-social') {
      second =
        heroes
          .filter(
            (hero) =>
              gridDistance(hero, target) > 0 &&
              gridDistance(hero, target) <= 3 &&
              gridDistance(hero, enemy) <= 4 &&
              lineOfSight(state.map, enemy, hero) &&
              !alienCrewWarningAt(state, hero),
          )
          .sort(
            (a, b) =>
              gridDistance(a, target) - gridDistance(b, target) ||
              a.id.localeCompare(b.id),
          )[0] ?? null
      if (!second) continue
    } else if (kind === 'alien-birthright') {
      const mirrors = alienNeighbors(state, target).filter(
        (cell) =>
          !rivalHazardAt(state, cell) && !alienCrewWarningAt(state, cell),
      )
      if (mirrors.length < 2) continue
      first = mirrors[0]!
      second = mirrors[1]!
    }
    enemy.alienCrewTarget = { x: first.x, y: first.y }
    if (second) enemy.alienCrewCounter = { x: second.x, y: second.y }
    note(
      state,
      aliasFor(enemy) +
        ' marks ' +
        ALIEN_CREW_TELLS[kind].warning +
        '. ' +
        ALIEN_CREW_TELLS[kind].tell,
    )
    enemy.ap = 0
    return true
  }
  magicCrewApproach(state, enemy, heroes)
  enemy.ap = 0
  return true
}

export function psychicOnMove(state: TrainingState, unit: Unit) {
  if (unit.team !== 'squad' || unit.hp <= 0) return
  if (psychicActiveAt(state, 'psychic-fire', unit)) {
    hurtUnit(state, unit, 1)
    note(state, aliasFor(unit) + ' steps into a nightmare flame.')
  }
  if (
    state.units.some(
      (enemy) =>
        enemy.hp > 0 &&
        psychicCrewKind(enemy) === 'psychic-genius' &&
        enemy.psychicCrewTarget &&
        gridDistance(enemy.psychicCrewTarget, unit) === 0,
    )
  ) {
    if (!unit.statuses.includes('marked')) unit.statuses.push('marked')
    note(state, aliasFor(unit) + ' walks into the predicted square.')
  }
}

export function psychicCrewPlan(state: TrainingState, enemy: Unit): boolean {
  const kind = psychicCrewKind(enemy)
  if (!kind) return false
  if (enemy.hp <= 0) return true
  if (enemy.psychicCrewActive) enemy.psychicCrewActive = null
  const heroes = state.units.filter(
    (unit) => unit.team === 'squad' && unit.hp > 0,
  )
  const partners = state.units.filter(
    (unit) => unit.team === enemy.team && unit.hp > 0 && unit.id !== enemy.id,
  )
  const center = enemy.psychicCrewTarget
  const counter = enemy.psychicCrewCounter
  if (center) {
    enemy.psychicCrewTarget = null
    if (counter) enemy.psychicCrewCounter = null
    const occupant = actorAt(state, center)
    const victim = occupant?.team === 'squad' ? occupant : undefined
    if (!inside(state.map, center) || tileAt(state.map, center).wall)
      note(state, aliasFor(enemy) + ' loses the marked square.')
    else if (kind === 'psychic-fire') {
      const soothed = state.civilians?.some(
        (civilian) =>
          civilian.status === 'rescued' && gridDistance(civilian, center) <= 2,
      )
      if (!soothed) {
        enemy.psychicCrewActive = center
        if (victim && !victim.statuses.includes('guarded'))
          hurtUnit(state, victim, 1)
        note(state, aliasFor(enemy) + ' ignites the nightmare.')
      } else note(state, aliasFor(enemy) + ' has the nightmare soothed.')
    } else if (kind === 'psychic-air') {
      if (
        counter &&
        !actorAt(state, counter) &&
        tileAt(state.map, center).cover
      ) {
        enemy.psychicCrewActive = center
        note(state, aliasFor(enemy) + ' suspends the cover.')
      } else note(state, aliasFor(enemy) + ' loses the receipt.')
    } else if (kind === 'psychic-earth') {
      if (
        victim &&
        !victim.statuses.includes('guarded') &&
        !victim.statuses.includes('suppressed')
      ) {
        victim.statuses.push('suppressed')
        note(state, aliasFor(enemy) + ' broadcasts the buried secret.')
      }
    } else if (kind === 'psychic-water') {
      if (!occupant) {
        enemy.psychicCrewActive = center
        note(state, aliasFor(enemy) + ' leaves a pool of grief.')
      } else note(state, aliasFor(enemy) + ' has the letter intercepted.')
    } else if (kind === 'psychic-discipline') {
      if (
        psychicShelfLandings(state, enemy).some(
          (cell) => gridDistance(cell, center) === 0,
        ) &&
        !rivalHazardAt(state, center)
      ) {
        enemy.x = center.x
        enemy.y = center.y
        enemy.moved = true
        triggerReactions(state, enemy)
        const nearby = heroes
          .filter(
            (hero) =>
              hero.hp > 0 &&
              gridDistance(enemy, hero) <= 2 &&
              lineOfSight(state.map, enemy, hero),
          )
          .sort(
            (a, b) =>
              gridDistance(enemy, a) - gridDistance(enemy, b) ||
              a.id.localeCompare(b.id),
          )[0]
        if (enemy.hp > 0 && nearby && !nearby.statuses.includes('suppressed'))
          nearby.statuses.push('suppressed')
        note(state, aliasFor(enemy) + ' slips through the shelf.')
      } else note(state, aliasFor(enemy) + ' has the landing blocked.')
    } else if (kind === 'psychic-genius') {
      if (
        victim &&
        !victim.statuses.includes('guarded') &&
        !victim.statuses.includes('suppressed')
      )
        victim.statuses.push('suppressed')
      note(
        state,
        aliasFor(enemy) +
          (victim ? ' confirms the prediction.' : ' predicted incorrectly.'),
      )
    } else if (kind === 'psychic-birthright') {
      if (victim && !victim.statuses.includes('guarded')) {
        const landing = alienNeighbors(state, victim).filter(
          (cell) =>
            !rivalHazardAt(state, cell) &&
            gridDistance(enemy, cell) <= 4 &&
            lineOfSight(state.map, enemy, cell),
        )[0]
        if (landing) {
          enemy.x = landing.x
          enemy.y = landing.y
          enemy.moved = true
          triggerReactions(state, enemy)
          if (enemy.hp > 0) hurtUnit(state, victim, 1)
        }
        note(state, aliasFor(enemy) + ' swoops on the forecast.')
      } else note(state, aliasFor(enemy) + ' has the forecast invalidated.')
    } else if (
      occupant &&
      occupant.team === enemy.team &&
      occupant.id !== enemy.id
    ) {
      enemy.psychicCrewActive = center
      note(state, aliasFor(enemy) + ' circulates the false accusation.')
    }
    enemy.ap = 0
    updateOutcome(state)
    return true
  }
  const distance = (cell: Cell) =>
    Math.min(...heroes.map((hero) => gridDistance(hero, cell)))
  const nearby = heroes.flatMap((hero) => alienNeighbors(state, hero))
  let candidates: Cell[] = heroes
  if (
    kind === 'psychic-fire' ||
    kind === 'psychic-water' ||
    kind === 'psychic-genius'
  )
    candidates = nearby
  else if (kind === 'psychic-air')
    candidates = Object.entries(state.map.tiles)
      .filter(([, tile]) => !!tile.cover)
      .map(([key]) => {
        const [x, y] = key.split(',').map(Number)
        return { x: x!, y: y! }
      })
  else if (kind === 'psychic-discipline')
    candidates = psychicShelfLandings(state, enemy).filter(
      (cell) => !rivalHazardAt(state, cell) && distance(cell) <= 2,
    )
  else if (kind === 'psychic-social') candidates = partners
  const targets = candidates
    .filter(
      (cell) =>
        inside(state.map, cell) &&
        !tileAt(state.map, cell).wall &&
        gridDistance(enemy, cell) <= 4 &&
        (kind === 'psychic-discipline' ||
          lineOfSight(state.map, enemy, cell)) &&
        !psychicCrewWarningAt(state, cell),
    )
    .sort(
      (a, b) =>
        distance(a) - distance(b) ||
        gridDistance(enemy, a) - gridDistance(enemy, b) ||
        a.y - b.y ||
        a.x - b.x,
    )
  for (const target of targets) {
    if (kind === 'psychic-air') {
      const receipt = alienNeighbors(state, target).find(
        (cell) => !psychicCrewWarningAt(state, cell),
      )
      if (!receipt) continue
      enemy.psychicCrewCounter = { x: receipt.x, y: receipt.y }
    }
    enemy.psychicCrewTarget = { x: target.x, y: target.y }
    note(
      state,
      aliasFor(enemy) +
        ' marks ' +
        PSYCHIC_CREW_TELLS[kind].warning +
        '. ' +
        PSYCHIC_CREW_TELLS[kind].tell,
    )
    enemy.ap = 0
    return true
  }
  magicCrewApproach(state, enemy, kind === 'psychic-social' ? partners : heroes)
  enemy.ap = 0
  return true
}

function enemyPlan(state: TrainingState, enemy: Unit) {
  if (
    mutantCrewPlan(state, enemy) ||
    signatureLieutenantPlan(state, enemy) ||
    lieutenantPlan(state, enemy) ||
    burrowPlan(state, enemy) ||
    phasePlan(state, enemy) ||
    windupPlan(state, enemy) ||
    cinderPlan(state, enemy) ||
    hushPlan(state, enemy) ||
    drytapPlan(state, enemy) ||
    countdownPlan(state, enemy) ||
    mistakePlan(state, enemy) ||
    jinglePlan(state, enemy) ||
    magicCrewPlan(state, enemy) ||
    techCrewPlan(state, enemy) ||
    alienCrewPlan(state, enemy) ||
    psychicCrewPlan(state, enemy)
  )
    return
  if (retreatRival(state, enemy)) return
  let shot = bestShot(state, enemy)
  if (aiPower(state, enemy, shot)) {
    if (enemy.hp <= 0 || state.phase !== 'active') return
    shot = bestShot(state, enemy)
  }
  const positions = reachableCells(state.map, state.units, enemy).filter(
    (point) => !rivalHazardAt(state, point),
  )
  const improvement = rivalAttackDestination(state, enemy)
  if (improvement) {
    enemy.x = improvement.x
    enemy.y = improvement.y
    enemy.ap -= improvement.cost
    enemy.moved = true
    triggerReactions(state, enemy)
    shot = bestShot(state, enemy)
  } else if ((!shot || rivalHazardAt(state, enemy)) && positions.length) {
    // Approach along a legal path, prioritizing escape from active hazards.
    const targets = state.units.filter((u) => u.team === 'squad' && u.hp > 0)
    const move = positions
      .map((p) => ({
        point: p,
        distance: Math.min(...targets.map((t) => gridDistance(p, t))),
        risk: rivalExposure(state, enemy, p),
      }))
      .sort(
        (a, b) =>
          a.distance - b.distance ||
          a.risk.reaction - b.risk.reaction ||
          a.risk.incoming - b.risk.incoming ||
          a.point.cost - b.point.cost ||
          a.point.y - b.point.y ||
          a.point.x - b.point.x,
      )[0]
    if (move) {
      enemy.x = move.point.x
      enemy.y = move.point.y
      enemy.ap -= move.point.cost
      enemy.moved = true
      triggerReactions(state, enemy)
      shot = bestShot(state, enemy)
    }
  }
  if (enemy.hp <= 0 || state.phase !== 'active') return
  if (aiPower(state, enemy, shot)) {
    if (enemy.hp <= 0 || state.phase !== 'active') return
    shot = bestShot(state, enemy)
  }
  if (enemy.ap > 0 && shot) {
    const result = attack(state, enemy, shot.target, 1)
    if (result) {
      recordImpact(state, enemy, shot.target, result.hit)
      note(
        state,
        aliasFor(enemy) +
          (result.hit ? ' hits ' : ' misses ') +
          aliasFor(shot.target) +
          ' (' +
          result.chance.hit +
          '%).',
      )
    }
  }
  if (enemy.ap > 0) {
    if (enemy.fired || tileAt(state.map, enemy).cover) takeCover(enemy)
    else prepareOverwatch(enemy)
  }
  updateOutcome(state)
}
const cellKey = (p: Cell) => p.x + ',' + p.y
/** End-of-round ticks for live stage rules: hazards burn and shock whoever
 * stands in them, weak floors give way on their announced round, fire spreads
 * to the tile it marked a round earlier, and survive/hold objectives count. */
function roundEnd(state: TrainingState) {
  const rules = state.rules
  const field = state.field
  if (!rules || !field || state.phase !== 'active') return
  const round = state.turn
  const burning = new Set(field.fire.map(cellKey))
  const live = isWaterLive(round)
    ? new Set(
        rules.hazards
          .filter((h) => h.kind === 'water' && !drytapSlickAt(state, h))
          .map(cellKey),
      )
    : new Set<string>()
  for (const unit of state.units.filter((u) => u.hp > 0)) {
    const fire = burning.has(cellKey(unit))
    if (!fire && !live.has(cellKey(unit))) continue
    hurtUnit(state, unit, 1)
    unit.overwatch = false
    note(
      state,
      aliasFor(unit) +
        (fire
          ? ' is caught in the fire (1 damage).'
          : ' is shocked by the live water (1 damage).'),
    )
  }
  for (const prop of rules.props)
    if (burning.has(cellKey(prop))) damageProp(state, prop.id, 'burns')
  for (const hazard of rules.hazards) {
    if (
      hazard.kind !== 'collapse' ||
      hazard.round !== round ||
      field.collapsed.includes(hazard.id)
    )
      continue
    field.collapsed.push(hazard.id)
    state.map = {
      ...state.map,
      tiles: {
        ...state.map.tiles,
        [cellKey(hazard)]: { elevation: 0, wall: true },
      },
    }
    note(
      state,
      'The weak floor at column ' +
        (hazard.x + 1) +
        ', row ' +
        (hazard.y + 1) +
        ' gives way into rubble.',
    )
    // Terrain changes can invalidate a warning that was legal when announced.
    // Cancel the whole paired telegraph rather than relocate its saved target.
    for (const boss of state.units) {
      if (
        boss.signatureBoss &&
        [boss.signatureTarget, boss.signatureCounter].some(
          (point) => point && cellKey(point) === cellKey(hazard),
        )
      ) {
        boss.signatureTarget = null
        boss.signatureCounter = null
        boss.signatureCooldown = true
        note(
          state,
          aliasFor(boss) + ' loses the marked station as the floor collapses.',
        )
      }
    }
    const victim = actorAt(state, hazard)
    if (victim) {
      const blocked = new Set(state.units.filter((u) => u.hp > 0).map(cellKey))
      const landing = shoveTarget(state.map, hazard, blocked)
      if (landing) {
        victim.x = landing.x
        victim.y = landing.y
        hurtUnit(state, victim, 1)
        note(state, aliasFor(victim) + ' scrambles clear (1 damage).')
      } else {
        hurtUnit(state, victim, victim.hp)
        note(state, aliasFor(victim) + ' falls with the floor.')
      }
    }
  }
  if (field.fireNext) {
    const next = field.fireNext
    const blocker = actorAt(state, next)
    if (blocker)
      note(state, aliasFor(blocker) + ' stamps out the spreading fire.')
    else if (!tileAt(state.map, next).wall) {
      field.fire.push({ x: next.x, y: next.y })
      note(
        state,
        'The fire spreads to column ' +
          (next.x + 1) +
          ', row ' +
          (next.y + 1) +
          '.',
      )
    }
  }
  field.fireNext = chooseFireSpread(state.map, field)
  updateOutcome(state)
  if (state.phase !== 'active') return
  const v = rules.victory
  if (v.kind === 'hold-zone') {
    const living = state.units.filter((u) => u.hp > 0 && inZone(rules, u))
    if (
      living.some((u) => u.team === 'squad') &&
      !living.some((u) => u.team === 'rival')
    ) {
      field.held++
      note(
        state,
        'The squad holds the zone (' + field.held + ' / ' + v.rounds + ').',
      )
    }
    if (field.held >= v.rounds) {
      state.phase = 'victory'
      note(state, 'The zone is secured. Nobody is moving the squad now.')
    }
  } else if (v.kind === 'survive' && round >= v.rounds) {
    state.phase = 'victory'
    note(
      state,
      'The squad outlasted the assault: ' + v.rounds + ' rounds survived.',
    )
  }
}
export function waveUnit(rules: StageRules, id: string): Unit | null {
  const match = /^wave(\d+)-(\d+)$/.exec(id)
  if (!match) return null
  const seed = waveUnitSeed(
    rules,
    Number(match[1] ?? 0) - 1,
    Number(match[2] ?? 0) - 1,
  )
  if (!seed) return null
  return {
    id: seed.id,
    identity: seed.identity,
    team: 'rival',
    x: seed.x,
    y: seed.y,
    hp: seed.hp,
    maxHp: seed.hp,
    henchmanName: seed.henchmanName,
    henchmanType: seed.henchmanType,
    ...(seed.henchmanType === 'burrow'
      ? { burrowTarget: null }
      : seed.henchmanType === 'phase'
        ? { phaseTarget: null, phaseVictim: null }
        : { windupRewinding: false }),
    moved: false,
    fired: false,
    ap: 2,
    overwatch: false,
    statuses: [],
  }
}
/** Reinforcements arrive at the start of their round on the hatches shown a
 * round earlier. A unit standing on a hatch seals it for good. */
function arriveWaves(state: TrainingState) {
  const rules = state.rules
  const field = state.field
  if (!rules || !field || state.phase !== 'active') return
  rules.waves.forEach((wave, w) => {
    if (wave.round !== state.turn) return
    wave.spawns.forEach((spawn, s) => {
      const unit = waveUnit(rules, 'wave' + (w + 1) + '-' + (s + 1))!
      const blocker = actorAt(state, spawn)
      if (blocker) {
        field.sealed.push(unit.id)
        const hole = wave.crew === 'warren-wreckers' ? 'molehill' : 'hatch'
        note(
          state,
          (blocker.team === 'squad'
            ? 'A squadmate stands on the ' + hole
            : aliasFor(blocker) + ' is in the way of the ' + hole) +
            ' at column ' +
            (spawn.x + 1) +
            ', row ' +
            (spawn.y + 1) +
            ': that reinforcement never arrives.',
        )
        return
      }
      state.units.push(unit)
      field.reinforced.push(unit.id)
      note(
        state,
        unit.henchmanName +
          (wave.crew === 'warren-wreckers'
            ? ' pops out of the molehill at column ' +
              (spawn.x + 1) +
              ', row ' +
              (spawn.y + 1) +
              '!'
            : ' arrives through the hatch!'),
      )
    })
  })
}
function waveWarning(state: TrainingState) {
  if (!state.rules || state.phase !== 'active') return
  const hatches = incomingSpawns(state.rules, state.turn).length
  if (!hatches) return
  note(
    state,
    'Reinforcements arrive next round at ' +
      hatches +
      ' marked hatch(es). Stand on a hatch to seal it.',
  )
  // Picnic Panic whistles up the first shift and the final (overtime)
  // shift a full round early.
  const waves = state.rules.waves
  const shift = waves.findIndex((wave) => wave.round === state.turn + 1)
  if (shift === 0) picnicTrigger(state, 'picnic:shift-change')
  else if (shift === waves.length - 1) picnicTrigger(state, 'picnic:overtime')
}
export function endTurn(state: TrainingState) {
  if (state.phase !== 'active') return
  if (state.units.every((unit) => unit.team !== 'rival' || unit.hp <= 0)) {
    // Do not strand the player with 0 AP when the enemies have fallen but
    // a separate physical extraction objective remains incomplete.
    roundEnd(state)
    if (state.phase !== 'active') return
    state.turn++
    if (state.turnLimit !== null && state.turn > state.turnLimit) {
      state.phase = 'defeat'
      note(state, 'The objective expired before extraction.')
      return
    }
    refreshTurn(state.units, 'squad')
    tickPowerCooldowns(state.units, 'squad')
    arriveWaves(state)
    note(
      state,
      'The opposition is down. Finish securing the mission objective.',
    )
    waveWarning(state)
    return
  }
  clearSuppression(state.units, 'squad')
  refreshTurn(state.units, 'rival')
  tickPowerCooldowns(state.units, 'rival')
  const encoreResolved = new Set<string>()
  for (const enemy of state.units) {
    if (state.phase !== 'active') break
    if (enemy.hp <= 0) continue
    const tech = techCrewKind(enemy)
    if (magicCrewKind(enemy) === 'magic-social' && enemy.magicCrewTarget) {
      magicCrewPlan(state, enemy)
      encoreResolved.add(enemy.id)
    } else if (
      enemy.techCrewTarget &&
      (tech === 'tech-water' ||
        tech === 'tech-discipline' ||
        tech === 'tech-birthright' ||
        tech === 'tech-social')
    ) {
      // Support and decoys must resolve before their allies spend AP.
      techCrewPlan(state, enemy)
      encoreResolved.add(enemy.id)
    }
  }
  for (const enemy of state.units.filter(
    (u) => u.team === 'rival' && u.hp > 0,
  )) {
    if (state.phase !== 'active') break
    if (!encoreResolved.has(enemy.id)) enemyPlan(state, enemy)
  }
  if (state.phase !== 'active') return
  clearSuppression(state.units, 'rival')
  roundEnd(state)
  if (state.phase !== 'active') return
  state.turn++
  if (state.turnLimit !== null && state.turn > state.turnLimit) {
    state.phase = 'defeat'
    note(state, 'The mission timer expired before the squad could finish.')
    return
  }
  arriveWaves(state)
  refreshTurn(state.units, 'squad')
  tickPowerCooldowns(state.units, 'squad')
  applyMutantStuns(state)
  if (!selectedUnit(state))
    state.selected = state.units.find((u) => u.team === 'squad' && u.hp > 0)!.id
  const warnings = state.units.filter(
    (unit) => unit.hp > 0 && unit.burrowTarget,
  ).length
  const quake = state.units.find((unit) => unit.hp > 0 && unit.seismicTarget)
  const signature = state.units.find(
    (unit) => unit.hp > 0 && unit.signatureBoss && unit.signatureTarget,
  )
  // A live telegraph that resolves this round outranks next round's hatches
  // on the status line; both stay in the event feed.
  const urgent = !!(signature || quake || warnings)
  if (urgent) waveWarning(state)
  note(
    state,
    signature
      ? 'Round ' +
          state.turn +
          ': ' +
          signatureThreatFor(signature.signatureBoss!).name +
          ' has marked ' +
          signatureThreatFor(signature.signatureBoss!).attack +
          '. Move out of danger, disrupt the station, or shoot the lieutenant.'
      : quake
        ? 'Round ' +
          state.turn +
          ': Mags Hardpan’s marked 3×3 seismic zone is live. Dodge or land a hit to cancel her downbeat.'
        : warnings
          ? 'Round ' +
            state.turn +
            ': ' +
            warnings +
            ' dust rings mark coming Warren Wrecker eruptions. Occupy a ring to seal its tunnel.'
          : 'Round ' +
            state.turn +
            ': the rival patrol has acted. Your squad has the initiative.',
  )
  if (!urgent) waveWarning(state)
  if (state.turn === 3 && state.stageId === null) {
    state.events.unshift(
      'A fire alarm cuts through the gym. A second rescue call is coming.',
    )
    recordTrigger(state, 'fire-alarm')
  }
  state.events = state.events.slice(0, 6)
}
