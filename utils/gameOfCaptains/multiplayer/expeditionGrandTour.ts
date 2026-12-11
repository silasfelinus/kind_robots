/**
 * Space Couch: Grand Tour (rules expedition-4; expedition-3 kept for replay).
 *
 * The prototype engines in expeditionRules.ts reduced every card to "skill +
 * number". This engine keeps the same seeded, pure, adapter-shaped contract
 * and the same decks, and gives every card the power printed on its face:
 * captain powers, crew traits, away teams of up to two, redshirts who can be
 * stranded and rescued, a claim-or-aid choice on planets, three ways to play a
 * casino with shown odds, aliens revealed by behaviour, and a couch whose size
 * costs upkeep and earns backrest space. Rules text lives in expeditionPowers.ts.
 *
 * expedition-4 changes one rule: adding a seat brings a free crew member (the
 * first redshirt in the row) who takes the new seat, so a bigger couch costs
 * one outfit action instead of two. expedition-3 is the same engine without
 * the free crew member.
 *
 * Old matches keep replaying on their own engine; see expeditionMatch.ts.
 */
import {
  ALIEN_BEHAVIORS,
  CAPTAIN_POWERS,
  CREW_POWERS,
  MODULE_POWERS,
  type AlienBehavior,
  type CaptainPower,
  type CrewPower,
  type ModulePower,
} from './expeditionPowers'
import type {
  Alien,
  Attachment,
  Captain,
  Destination,
  DestinationKind,
  ExpeditionCatalog,
  ExpeditionConfig,
  Recruit,
  Skill,
} from './expeditionRules'

export const TOUR_ROUNDS = 6
export const TOUR_MAX_SEATS = 5
export const TOUR_MAX_TEAM = 2
export const BASE_ATTACHMENT_SLOTS = 2
export const UPKEEP_FREE_SEATS = 3
export const RESCUE_COST = 2
export const STRANDED_PENALTY = 2
export const WAGER_STAKE = 2
export const WAGER_PAYOUT = 4
// CPU seat policy past the third seat: what a filled extra seat, and the
// fourth seat's extra attachment slot, are worth to each CPU strategy.
const SEAT_VALUE = { crew: 3.2, balanced: 2.4, modules: 1.6 } as const
const SLOT_VALUE = { crew: 1.2, balanced: 2, modules: 3 } as const
// expedition-4 CPU: the lasting worth of the extra room a seat adds, and how
// much each credit of its price weighs (tuned on the 240-seed simulation).
const FREE_CREW_ROOM = 2
const FREE_CREW_PRICE_WEIGHT = 0.1
const FULL_COUCH_HINT = Object.values(ALIEN_BEHAVIORS).find(
  (entry) => entry.behavior === 'full-couch',
)?.hint

type DeckKey =
  'crew' | 'redshirts' | 'planets' | 'casinos' | 'encounters' | 'modules'
type Phase = 'draft' | 'encounter' | 'outfit' | 'finished'
export type EncounterMode = 'normal' | 'safe' | 'wager'
export type Stance = 'claim' | 'aid'

export interface TourCouch {
  id: string
  captain: string | null
  capacity: number
  crew: { id: string; fatigue: number }[]
  stranded: string[]
  modules: string[]
  credits: number
  prestige: number
  discoveries: number
  alien: string
  revealed: boolean
  rerollUsed: boolean
  /** Improbable near-miss charges left (Captain Fluke starts with one). */
  luck: number
  /** The two captains dealt to this couch for the draft. */
  offer: string[]
}

export type TourCommand =
  | { type: 'captain' | 'recruit' | 'module' | 'rescue'; card: string }
  | {
      type: 'encounter'
      card: string
      crew: string[]
      mode: EncounterMode
      stance: Stance | null
    }
  | { type: 'expand' | 'rest' | 'pass' }

export interface TourLast {
  actor: string
  action: string
  card?: string
  crew?: string[]
  mode?: EncounterMode
  stance?: Stance | null
  roll?: number
  reroll?: number
  nudged?: boolean
  bonus?: number
  target?: number
  success?: boolean
  credits?: number
  prestige?: number
  revealed?: string
  stranded?: string[]
  exhausted?: string[]
}

export interface TourRoundEnd {
  round: number
  couches: { id: string; upkeep: number; unpaid: number }[]
}

export interface TourState {
  rng: number
  round: number
  turn: number
  order: number[]
  phase: Phase
  couches: TourCouch[]
  captains: string[]
  decks: Record<DeckKey, { row: string[]; draw: string[] }>
  last: TourLast | null
  roundEnd: TourRoundEnd | null
}

const widths: Record<DeckKey, number> = {
  crew: 3,
  redshirts: 2,
  planets: 2,
  casinos: 1,
  encounters: 2,
  modules: 3,
}
const keys = Object.keys(widths) as DeckKey[]

function random(state: TourState, limit: number): number {
  let n = state.rng
  n ^= n << 13
  n ^= n >>> 17
  n ^= n << 5
  state.rng = n >>> 0
  return state.rng % limit
}
function shuffle(state: TourState, ids: string[]): string[] {
  const result = [...ids]
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(state, i + 1)
    const value = result[i]!
    result[i] = result[j]!
    result[j] = value
  }
  return result
}

/** Couch fields a preview needs; satisfied by both state and player view. */
export type CouchLike = Pick<
  TourCouch,
  'captain' | 'crew' | 'modules' | 'credits' | 'rerollUsed' | 'capacity'
> & { luck?: number } & { stranded?: readonly string[] }

export interface EncounterPreview {
  /** Chance of success from 0 to 1, including any automatic reroll. */
  chance: number
  /** Needed roll on one d6 (after bonuses), or null for a sure thing. */
  need: number | null
  bonus: number
  /** Reward on success. */
  credits: number
  prestige: number
  /** Cost paid whatever happens (wager stake). */
  stake: number
  /** What a failure does to the away team. */
  failure: 'nothing' | 'fee' | 'exhaust' | 'strand'
  rerolls: boolean
  nudges: boolean
}

/**
 * Prototype casinos were all Nerve, which made Nerve captains win far too
 * often. Grand Tour gives each casino table its own hustle skill, rotating in
 * catalog order (the frozen catalog itself is untouched for old replays).
 */
const CASINO_SKILLS: readonly Skill[] = [
  'diplomacy',
  'science',
  'engineering',
  'nerve',
]
export function grandTourCasinoSkill(
  catalog: Pick<ExpeditionCatalog, 'casinos'>,
  id: string,
): Skill | null {
  const index = catalog.casinos.findIndex((card) => card.id === id)
  return index < 0 ? null : CASINO_SKILLS[index % CASINO_SKILLS.length]!
}

export interface GrandTourOptions {
  /** expedition-4: a new seat comes with a free crew member sitting in it. */
  freeCrew?: boolean
}

export function grandTourRules(
  catalog: ExpeditionCatalog,
  options: GrandTourOptions = {},
) {
  const freeCrew = options.freeCrew ?? false
  const data = structuredClone(catalog)
  data.casinos.forEach((card, i) => {
    card.skill = CASINO_SKILLS[i % CASINO_SKILLS.length]!
  })
  const byId = new Map<string, unknown>()
  for (const card of Object.values(data).flat()) {
    if (byId.has(card.id)) throw new Error('Duplicate card: ' + card.id)
    byId.set(card.id, card)
  }
  for (const card of data.captains)
    if (!CAPTAIN_POWERS[card.id]) throw new Error('No power: ' + card.id)
  for (const card of data.crew)
    if (!CREW_POWERS[card.id]) throw new Error('No power: ' + card.id)
  for (const card of data.modules)
    if (!MODULE_POWERS[card.id]) throw new Error('No power: ' + card.id)
  for (const card of data.aliens)
    if (!ALIEN_BEHAVIORS[card.id]) throw new Error('No behaviour: ' + card.id)

  const get = <T>(id: string): T => {
    const card = byId.get(id)
    if (!card) throw new Error('Unknown expedition card: ' + id)
    return card as T
  }
  const destination = (id: string) => get<Destination>(id)
  const recruit = (id: string) => get<Recruit>(id)
  const attachment = (id: string) => get<Attachment>(id)
  const isRedshirt = (id: string) => id.startsWith('redshirt-')
  const captainPower = (
    couch: Pick<TourCouch, 'captain'>,
  ): CaptainPower | null =>
    couch.captain ? CAPTAIN_POWERS[couch.captain]!.power : null
  const crewPower = (id: string): CrewPower | null =>
    CREW_POWERS[id]?.power ?? null
  const modulePowers = (couch: Pick<TourCouch, 'modules'>): ModulePower[] =>
    couch.modules.map((id) => MODULE_POWERS[id]!.power)
  const seated = (couch: Pick<TourCouch, 'crew'>, power: CrewPower) =>
    couch.crew.some((member) => crewPower(member.id) === power)

  function attachmentSlots(couch: Pick<TourCouch, 'captain' | 'capacity'>) {
    return (
      BASE_ATTACHMENT_SLOTS +
      (couch.capacity >= 4 ? 1 : 0) +
      (captainPower(couch) === 'four-arms' ? 1 : 0)
    )
  }
  function expansionCost(couch: Pick<TourCouch, 'captain' | 'capacity'>) {
    const base = 2 * couch.capacity + 1
    return Math.max(1, base - (captainPower(couch) === 'cheap-seats' ? 1 : 0))
  }
  function recruitCost(couch: Pick<TourCouch, 'crew' | 'captain'>, id: string) {
    return Math.max(
      0,
      recruit(id).cost -
        (seated(couch, 'haggler') ? 1 : 0) -
        (isRedshirt(id) && captainPower(couch) === 'escape' ? 1 : 0),
    )
  }
  function moduleCost(couch: Pick<TourCouch, 'crew' | 'captain'>, id: string) {
    return Math.max(
      0,
      attachment(id).cost -
        (seated(couch, 'haggler') ? 1 : 0) -
        (captainPower(couch) === 'four-arms' ? 1 : 0),
    )
  }
  function rescueCost(couch: Pick<TourCouch, 'crew'>) {
    return seated(couch, 'rescuer') ? 0 : RESCUE_COST
  }
  function upkeep(couch: Pick<TourCouch, 'capacity' | 'modules'>) {
    const blankets = modulePowers(couch).filter((p) => p === 'upkeep').length
    return Math.max(0, couch.capacity - UPKEEP_FREE_SEATS - blankets)
  }
  function seatsFor(
    couch: Pick<TourCouch, 'capacity' | 'modules'>,
    id: string,
  ) {
    const ottoman = modulePowers(couch).includes('extra-seat-slot') ? 1 : 0
    return couch.capacity + (isRedshirt(id) ? ottoman : 0)
  }
  function hasSeat(
    couch: Pick<TourCouch, 'capacity' | 'modules' | 'crew'>,
    id: string,
  ) {
    return couch.crew.length < seatsFor(couch, id)
  }
  /**
   * expedition-4: who joins free when this couch adds a seat. The first
   * redshirt in the row, or the first crew card if the redshirts ran out;
   * null under expedition-3 or when nobody is left to join.
   */
  function expansionCrew(
    couch: Pick<TourCouch, 'capacity' | 'modules' | 'crew'>,
    rows: { crew: readonly string[]; redshirts: readonly string[] },
  ): string | null {
    if (!freeCrew) return null
    const grown = { ...couch, capacity: couch.capacity + 1 }
    return (
      [...rows.redshirts, ...rows.crew].find((id) => hasSeat(grown, id)) ?? null
    )
  }
  function canReroll(couch: CouchLike) {
    return !couch.rerollUsed && modulePowers(couch).includes('reroll')
  }
  function canNudge(couch: CouchLike) {
    return (couch.luck ?? 0) > 0 && captainPower(couch) === 'nudge'
  }

  function encounterBonus(
    couch: CouchLike,
    target: Destination,
    team: readonly string[],
  ) {
    let n = 0
    if (couch.captain && get<Captain>(couch.captain).skill === target.skill)
      n += 1
    const tinker = team.some((id) => crewPower(id) === 'tinker')
    const mentor = team.some((id) => crewPower(id) === 'mentor')
    for (const id of team) {
      const member = recruit(id)
      if (member.skill === target.skill) n += member.strength
      const trait = crewPower(id)
      if (trait === 'daredevil' && target.hazardous) n += 1
      if (trait === 'pathfinder' && target.kind === 'other') n += 1
      if (trait === 'stargazer' && target.kind === 'planet') n += 1
      if (isRedshirt(id)) {
        if (target.hazardous) n += 1 // redshirts take the risk on purpose
        if (mentor) n += 1
      }
    }
    for (const id of couch.modules) {
      const module = attachment(id)
      if (module.skill === target.skill) n += module.bonus + (tinker ? 1 : 0)
    }
    return n
  }

  function preview(
    couch: CouchLike,
    command: Extract<TourCommand, { type: 'encounter' }>,
  ): EncounterPreview {
    const target = destination(command.card)
    const team = command.crew
    const rerolls = command.mode !== 'safe' && canReroll(couch)
    const nudges = command.mode !== 'safe' && canNudge(couch)
    const chanceFor = (need: number) => {
      const one = Math.max(0, Math.min(6, 7 - need + (nudges ? 1 : 0))) / 6
      return rerolls ? 1 - (1 - one) * (1 - one) : one
    }
    if (command.mode === 'safe')
      return {
        chance: 1,
        need: null,
        bonus: 0,
        credits: target.credits,
        prestige: 0,
        stake: 0,
        failure: 'nothing',
        rerolls: false,
        nudges: false,
      }
    if (command.mode === 'wager') {
      const need = modulePowers(couch).includes('odds') ? 3 : 4
      return {
        chance: chanceFor(need),
        need,
        bonus: 0,
        credits: WAGER_PAYOUT,
        prestige: target.prestige,
        stake: WAGER_STAKE,
        failure: 'nothing',
        rerolls,
        nudges,
      }
    }
    const bonus = encounterBonus(couch, target, team)
    const need = target.difficulty - bonus
    let credits = command.stance === 'aid' ? 0 : target.credits
    let prestige = target.prestige
    const power = captainPower(couch)
    if (command.stance === 'aid') {
      prestige += 1
      if (power === 'manners') credits += 1
      prestige += modulePowers(couch).filter((p) => p === 'aid-bonus').length
    }
    if (target.kind === 'planet' && power === 'receipt') credits += 1
    if (power === 'solo' && team.length === 0) credits += 2
    for (const id of team) {
      const trait = crewPower(id)
      if (trait === 'finder') credits += 1
      if (trait === 'hustler' && target.kind === 'casino') credits += 2
      if (trait === 'showboat' && recruit(id).skill === target.skill)
        prestige += 1
    }
    let failure: EncounterPreview['failure'] =
      target.kind === 'casino' ? 'fee' : 'nothing'
    if (target.hazardous && team.length) {
      const shielded =
        modulePowers(couch).includes('hazard-shield') ||
        team.some((id) => crewPower(id) === 'medic')
      const safeShirts =
        power === 'escape' || team.some((id) => crewPower(id) === 'guard')
      failure = shielded
        ? 'nothing'
        : team.some(isRedshirt) && !safeShirts
          ? 'strand'
          : 'exhaust'
    }
    return {
      chance: need <= 1 ? 1 : chanceFor(need),
      need: need <= 1 ? null : need,
      bonus,
      credits,
      prestige,
      stake: 0,
      failure,
      rerolls,
      nudges,
    }
  }

  function create(config: ExpeditionConfig): TourState {
    const seats = config.seats.map((seat) => seat.id)
    if (
      seats.length < 2 ||
      seats.length > 4 ||
      new Set(seats).size !== seats.length ||
      seats.some((id) => !id) ||
      !Number.isSafeInteger(config.seed) ||
      data.captains.length < 2 * seats.length ||
      data.aliens.length < seats.length
    )
      throw new Error('Invalid expedition configuration.')
    const state: TourState = {
      rng: config.seed >>> 0 || 0x6d2b79f5,
      round: 0,
      turn: 0,
      order: seats.map((_, i) => i),
      phase: 'draft',
      couches: [],
      captains: [],
      decks: {
        crew: { row: [], draw: [] },
        redshirts: { row: [], draw: [] },
        planets: { row: [], draw: [] },
        casinos: { row: [], draw: [] },
        encounters: { row: [], draw: [] },
        modules: { row: [], draw: [] },
      },
      last: null,
      roundEnd: null,
    }
    state.captains = shuffle(
      state,
      data.captains.map((card) => card.id),
    )
    const aliens = shuffle(
      state,
      data.aliens.map((card) => card.id),
    )
    state.couches = seats.map((id, i) => ({
      id,
      captain: null,
      capacity: 2,
      crew: [],
      stranded: [],
      modules: [],
      credits: 0,
      prestige: 0,
      discoveries: 0,
      alien: aliens[i]!,
      revealed: false,
      rerollUsed: false,
      luck: 0,
      offer: state.captains.slice(2 * i, 2 * i + 2),
    }))
    for (const key of keys) {
      state.decks[key].draw = shuffle(
        state,
        data[key].map((card) => card.id),
      )
      fill(state, key)
    }
    return state
  }
  function fill(state: TourState, key: DeckKey) {
    const deck = state.decks[key]
    while (deck.row.length < widths[key] && deck.draw.length)
      deck.row.push(deck.draw.shift()!)
  }
  function take(state: TourState, key: DeckKey, id: string) {
    state.decks[key].row = state.decks[key].row.filter((card) => card !== id)
    fill(state, key)
  }
  const current = (state: TourState) =>
    state.couches[state.order[state.turn] ?? -1]

  function activeSeats(state: TourState): string[] {
    const couch = current(state)
    return state.phase !== 'finished' && couch ? [couch.id] : []
  }

  function teams(couch: TourCouch): string[][] {
    const ready = couch.crew.filter((m) => m.fatigue < 2).map((m) => m.id)
    const result: string[][] = [[]]
    for (let i = 0; i < ready.length; i++) {
      result.push([ready[i]!])
      for (let j = i + 1; j < ready.length && TOUR_MAX_TEAM >= 2; j++)
        result.push([ready[i]!, ready[j]!].sort())
    }
    return result
  }

  function legalActions(state: TourState, actor: string): TourCommand[] {
    const couch = current(state)
    if (!couch || couch.id !== actor || state.phase === 'finished') return []
    if (state.phase === 'draft')
      return couch.offer.map((card) => ({ type: 'captain', card }))
    const actions: TourCommand[] = [{ type: 'pass' }]
    if (state.phase === 'encounter') {
      const income = modulePowers(couch).filter((p) => p === 'income').length
      for (const card of [
        ...state.decks.planets.row,
        ...state.decks.casinos.row,
        ...state.decks.encounters.row,
      ]) {
        const target = destination(card)
        if (target.kind === 'casino') {
          actions.push({
            type: 'encounter',
            card,
            crew: [],
            mode: 'safe',
            stance: null,
          })
          if (couch.credits + income >= WAGER_STAKE)
            actions.push({
              type: 'encounter',
              card,
              crew: [],
              mode: 'wager',
              stance: null,
            })
        }
        for (const team of teams(couch)) {
          if (target.kind === 'planet')
            for (const stance of ['claim', 'aid'] as const)
              actions.push({
                type: 'encounter',
                card,
                crew: team,
                mode: 'normal',
                stance,
              })
          else
            actions.push({
              type: 'encounter',
              card,
              crew: team,
              mode: 'normal',
              stance: null,
            })
        }
      }
      return actions
    }
    for (const card of [...state.decks.crew.row, ...state.decks.redshirts.row])
      if (hasSeat(couch, card) && recruitCost(couch, card) <= couch.credits)
        actions.push({ type: 'recruit', card })
    if (
      couch.capacity < TOUR_MAX_SEATS &&
      couch.credits >= expansionCost(couch)
    )
      actions.push({ type: 'expand' })
    if (couch.modules.length < attachmentSlots(couch))
      for (const card of state.decks.modules.row)
        if (moduleCost(couch, card) <= couch.credits)
          actions.push({ type: 'module', card })
    if (couch.crew.some((member) => member.fatigue > 0) || couch.rerollUsed)
      actions.push({ type: 'rest' })
    if (couch.credits >= rescueCost(couch))
      for (const card of couch.stranded)
        if (hasSeat(couch, card)) actions.push({ type: 'rescue', card })
    return actions
  }

  function commandKey(command: unknown): string | null {
    if (!command || typeof command !== 'object') return null
    const value = command as Record<string, unknown>
    const size = Object.keys(value).length
    if (
      value.type === 'captain' ||
      value.type === 'recruit' ||
      value.type === 'module' ||
      value.type === 'rescue'
    )
      return size === 2 && typeof value.card === 'string'
        ? JSON.stringify([value.type, value.card])
        : null
    if (value.type === 'encounter') {
      const crew = value.crew
      if (
        size !== 5 ||
        typeof value.card !== 'string' ||
        !Array.isArray(crew) ||
        crew.length > TOUR_MAX_TEAM ||
        crew.some((id) => typeof id !== 'string') ||
        (value.mode !== 'normal' &&
          value.mode !== 'safe' &&
          value.mode !== 'wager') ||
        (value.stance !== null &&
          value.stance !== 'claim' &&
          value.stance !== 'aid')
      )
        return null
      return JSON.stringify([
        value.type,
        value.card,
        [...(crew as string[])].sort(),
        value.mode,
        value.stance,
      ])
    }
    if (
      value.type === 'expand' ||
      value.type === 'rest' ||
      value.type === 'pass'
    )
      return size === 1 ? String(value.type) : null
    return null
  }

  function reveal(couch: TourCouch, last: TourLast, behavior: AlienBehavior) {
    if (couch.revealed || ALIEN_BEHAVIORS[couch.alien]!.behavior !== behavior)
      return
    couch.revealed = true
    couch.prestige += get<Alien>(couch.alien).prestige
    couch.discoveries++
    last.revealed = couch.alien
  }

  function resolveEncounter(
    state: TourState,
    couch: TourCouch,
    command: Extract<TourCommand, { type: 'encounter' }>,
    last: TourLast,
  ) {
    const target = destination(command.card)
    const plan = preview(couch, command)
    last.card = target.id
    last.crew = [...command.crew]
    last.mode = command.mode
    last.stance = command.stance
    last.bonus = plan.bonus
    couch.credits -= plan.stake
    let success = true
    if (plan.need !== null) {
      const roll = random(state, 6) + 1
      last.roll = roll
      success = roll >= plan.need
      if (!success && plan.rerolls) {
        couch.rerollUsed = true
        const again = random(state, 6) + 1
        last.reroll = again
        success = again >= plan.need
      }
      const final = last.reroll ?? roll
      if (!success && canNudge(couch) && final === plan.need - 1) {
        couch.luck -= 1
        last.nudged = true
        success = true
      }
      last.target = target.difficulty
    }
    last.success = success
    const team = couch.crew.filter((m) => command.crew.includes(m.id))
    if (success) {
      couch.credits += plan.credits
      couch.prestige += plan.prestige
      last.credits = plan.credits
      last.prestige = plan.prestige
      if (command.mode !== 'safe') couch.discoveries++
      const rested = captainPower(couch) === 'no-fatigue'
      for (const member of team)
        if (!rested && crewPower(member.id) !== 'steady')
          member.fatigue = Math.min(2, member.fatigue + 1)
      if (command.mode !== 'safe')
        reveal(couch, last, target.kind as AlienBehavior)
      if (command.mode === 'wager') reveal(couch, last, 'wager-win')
      if (target.hazardous && command.mode === 'normal')
        reveal(couch, last, 'hazard-win')
      if (command.stance === 'aid') reveal(couch, last, 'aid')
      if (command.mode === 'normal' && !command.crew.length)
        reveal(couch, last, 'solo-win')
      if (command.crew.some(isRedshirt)) reveal(couch, last, 'redshirt-win')
    } else {
      if (plan.failure === 'fee' && couch.credits > 0) {
        couch.credits -= 1
        last.credits = -1
      }
      const stranded: string[] = []
      const exhausted: string[] = []
      for (const member of team) {
        if (plan.failure === 'strand' && isRedshirt(member.id)) {
          stranded.push(member.id)
        } else if (plan.failure === 'strand' || plan.failure === 'exhaust') {
          member.fatigue = 2
          exhausted.push(member.id)
        } else member.fatigue = Math.min(2, member.fatigue + 1)
      }
      if (stranded.length) {
        couch.crew = couch.crew.filter((m) => !stranded.includes(m.id))
        couch.stranded.push(...stranded)
        last.stranded = stranded
      }
      if (exhausted.length) last.exhausted = exhausted
    }
    take(
      state,
      target.kind === 'planet'
        ? 'planets'
        : target.kind === 'casino'
          ? 'casinos'
          : 'encounters',
      target.id,
    )
  }

  function endRound(state: TourState) {
    const report: TourRoundEnd = { round: state.round, couches: [] }
    for (const couch of state.couches) {
      if (seated(couch, 'gardener'))
        for (const member of couch.crew)
          member.fatigue = Math.max(0, member.fatigue - 1)
      for (const power of modulePowers(couch)) {
        if (power !== 'recovery') continue
        const tired = [...couch.crew].sort((a, b) => b.fatigue - a.fatigue)[0]
        if (tired) tired.fatigue = 0
      }
      const due = upkeep(couch)
      const paid = Math.min(due, couch.credits)
      couch.credits -= paid
      couch.prestige = Math.max(0, couch.prestige - (due - paid))
      report.couches.push({ id: couch.id, upkeep: due, unpaid: due - paid })
    }
    state.roundEnd = report
  }

  function apply(
    previous: TourState,
    actor: string,
    command: TourCommand,
  ): TourState {
    const selected = legalActions(previous, actor).find(
      (action) => commandKey(action) === commandKey(command),
    )
    if (!selected) throw new Error('Illegal expedition command.')
    const state = structuredClone(previous)
    const couch = current(state)!
    const last: TourLast = { actor, action: selected.type }
    state.last = last
    if (selected.type === 'captain') {
      couch.captain = selected.card
      couch.credits = CAPTAIN_POWERS[selected.card]!.credits
      if (CAPTAIN_POWERS[selected.card]!.power === 'cheap-seats')
        couch.capacity = 3
      if (CAPTAIN_POWERS[selected.card]!.power === 'nudge') couch.luck = 1
      state.captains = state.captains.filter((id) => id !== selected.card)
      last.card = selected.card
      if (++state.turn === state.couches.length) {
        state.turn = 0
        state.round = 1
        state.phase = 'encounter'
      }
      return state
    }
    if (state.phase === 'encounter') {
      couch.credits += modulePowers(couch).filter((p) => p === 'income').length
      if (selected.type === 'encounter')
        resolveEncounter(state, couch, selected, last)
      state.phase = 'outfit'
      return state
    }
    if (selected.type === 'recruit') {
      couch.credits -= recruitCost(couch, selected.card)
      couch.crew.push({ id: selected.card, fatigue: 0 })
      take(
        state,
        isRedshirt(selected.card) ? 'redshirts' : 'crew',
        selected.card,
      )
      last.card = selected.card
      if (couch.crew.length >= 4) reveal(couch, last, 'full-couch')
    } else if (selected.type === 'module') {
      couch.credits -= moduleCost(couch, selected.card)
      couch.modules.push(selected.card)
      take(state, 'modules', selected.card)
      last.card = selected.card
    } else if (selected.type === 'expand') {
      const joins = expansionCrew(couch, {
        crew: state.decks.crew.row,
        redshirts: state.decks.redshirts.row,
      })
      couch.credits -= expansionCost(couch)
      couch.capacity++
      if (joins) {
        couch.crew.push({ id: joins, fatigue: 0 })
        take(state, isRedshirt(joins) ? 'redshirts' : 'crew', joins)
        last.card = joins
        if (couch.crew.length >= 4) reveal(couch, last, 'full-couch')
      }
    } else if (selected.type === 'rest') {
      for (const member of couch.crew) member.fatigue = 0
      couch.rerollUsed = false
    } else if (selected.type === 'rescue') {
      couch.credits -= rescueCost(couch)
      couch.stranded = couch.stranded.filter((id) => id !== selected.card)
      couch.crew.push({ id: selected.card, fatigue: 1 })
      couch.prestige += 1
      last.card = selected.card
      last.prestige = 1
      reveal(couch, last, 'rescue')
    }
    if (++state.turn === state.couches.length) {
      state.turn = 0
      endRound(state)
      if (state.round === TOUR_ROUNDS) {
        for (const entry of state.couches)
          entry.prestige = Math.max(
            0,
            entry.prestige - STRANDED_PENALTY * entry.stranded.length,
          )
        state.phase = 'finished'
        return state
      }
      state.round++
      state.order.push(state.order.shift()!)
    }
    state.phase = 'encounter'
    return state
  }

  function terminalResult(state: TourState) {
    if (state.phase !== 'finished') return null
    const scores = state.couches.map(
      ({ id, prestige, discoveries, stranded, revealed }) => ({
        id,
        prestige,
        discoveries,
        stranded: stranded.length,
        alien: revealed,
      }),
    )
    scores.sort(
      (a, b) => b.prestige - a.prestige || b.discoveries - a.discoveries,
    )
    const best = scores[0]!
    return {
      scores,
      winners: scores
        .filter(
          (s) =>
            s.prestige === best.prestige && s.discoveries === best.discoveries,
        )
        .map((s) => s.id),
    }
  }

  function playerView(state: TourState, actor: string) {
    const viewer = state.couches.find((entry) => entry.id === actor)
    if (!viewer) throw new Error('Unknown expedition viewer.')
    const alien = get<Alien>(viewer.alien)
    return {
      viewer: actor,
      round: state.round,
      rounds: TOUR_ROUNDS,
      phase: state.phase,
      active: activeSeats(state)[0] ?? null,
      couches: state.couches.map((entry) => ({
        id: entry.id,
        captain: entry.captain,
        capacity: entry.capacity,
        crew: entry.crew.map((member) => ({ ...member })),
        stranded: [...entry.stranded],
        modules: [...entry.modules],
        attachmentSlots: attachmentSlots(entry),
        expansionCost: expansionCost(entry),
        /** expedition-4: the crew member who would take a new seat free. */
        expansionCrew: expansionCrew(entry, {
          crew: state.decks.crew.row,
          redshirts: state.decks.redshirts.row,
        }),
        upkeep: upkeep(entry),
        rescueCost: rescueCost(entry),
        credits: entry.credits,
        prestige: entry.prestige,
        discoveries: entry.discoveries,
        rerollUsed: entry.rerollUsed,
        luck: entry.luck,
        offer: entry.captain ? [] : [...entry.offer],
        revealedAlien: entry.revealed ? entry.alien : null,
      })),
      alienClue: viewer.revealed
        ? null
        : ((alien as Alien & { flavor?: string }).flavor ?? null),
      alienHint: viewer.revealed ? null : ALIEN_BEHAVIORS[alien.id]!.hint,
      captains: [...state.captains],
      rows: Object.fromEntries(
        keys.map((key) => [key, [...state.decks[key].row]]),
      ) as Record<DeckKey, string[]>,
      decksLeft: Object.fromEntries(
        keys.map((key) => [key, state.decks[key].draw.length]),
      ) as Record<DeckKey, number>,
      last: state.last ? structuredClone(state.last) : null,
      roundEnd: state.roundEnd ? structuredClone(state.roundEnd) : null,
      result: terminalResult(state),
    }
  }
  type View = ReturnType<typeof playerView>

  /**
   * What one more seat is worth to the CPU. Expanding spends this round's
   * outfit action; the seat is filled next round and plays the rounds after,
   * so it only pays with rounds to spare. The third seat keeps the tuned
   * rule. Past three, a seat costs upkeep every round, so the CPU adds one
   * only when the couch is full, it can still afford a recruit to fill the
   * seat, and the seat, the fourth seat's attachment slot or a secret alien
   * drawn to a full couch outweighs that upkeep.
   */
  function expandValue(
    couch: View['couches'][number],
    view: View,
    left: number,
    creditWorth: number,
    strategy: 'crew' | 'modules' | 'balanced',
  ): number {
    if (freeCrew)
      return freeCrewExpandValue(couch, view, left, creditWorth, strategy)
    const full = couch.crew.length >= couch.capacity
    if (couch.capacity < UPKEEP_FREE_SEATS)
      return full && left >= 3 ? (strategy === 'crew' ? 2.6 : 1.4) : -1
    const uses = left - 1
    if (!full || uses < 1) return -1
    const after = couch.credits - couch.expansionCost
    const fillable = [...view.rows.crew, ...view.rows.redshirts].some(
      (id) => recruitCost(couch, id) <= after,
    )
    if (!fillable) return -1
    const next = couch.capacity + 1
    const slot =
      next === 4 && couch.modules.length >= couch.attachmentSlots
        ? SLOT_VALUE[strategy]
        : 0
    const fullCouch =
      view.alienHint === FULL_COUCH_HINT && couch.crew.length < 4 ? 1.5 : 0
    const blankets = couch.modules.filter(
      (id) => MODULE_POWERS[id]!.power === 'upkeep',
    ).length
    const upkeepCost =
      next - UPKEEP_FREE_SEATS - blankets > 0 ? left * creditWorth : 0
    return SEAT_VALUE[strategy] + slot + fullCouch - upkeepCost
  }

  /**
   * expedition-4: a new seat arrives with its crew member already sitting in
   * it, so the CPU values it like recruiting that crew member plus the room it
   * keeps, the fourth seat's attachment slot and a secret alien drawn to a
   * full couch, less the seat's price and any upkeep it adds for the rounds
   * left.
   */
  function freeCrewExpandValue(
    couch: View['couches'][number],
    view: View,
    left: number,
    creditWorth: number,
    strategy: 'crew' | 'modules' | 'balanced',
  ): number {
    if (left < 1) return -1
    const joins = couch.expansionCrew
    const weight = strategy === 'crew' ? 1.4 : 1
    const member = joins
      ? weight * (1.6 + recruit(joins).strength * 0.8) * Math.min(1, left / 3)
      : 0
    const next = couch.capacity + 1
    const slot =
      next === 4 && couch.modules.length >= couch.attachmentSlots
        ? SLOT_VALUE[strategy]
        : 0
    const fullCouch =
      view.alienHint === FULL_COUCH_HINT &&
      couch.crew.length < 4 &&
      couch.crew.length + (joins ? 1 : 0) >= 4
        ? 1.5
        : 0
    const blankets = couch.modules.filter(
      (id) => MODULE_POWERS[id]!.power === 'upkeep',
    ).length
    const upkeepCost =
      next - UPKEEP_FREE_SEATS - blankets > 0 ? left * creditWorth : 0
    return (
      member +
      FREE_CREW_ROOM +
      slot +
      fullCouch -
      upkeepCost -
      couch.expansionCost * FREE_CREW_PRICE_WEIGHT
    )
  }

  /**
   * CPU reads only its own player view and legal actions. It values prestige
   * now against credits it can still turn into prestige before the end.
   */
  function cpuChoice(
    view: View,
    legal: readonly TourCommand[],
    strategy: 'crew' | 'modules' | 'balanced' = 'balanced',
  ): TourCommand {
    if (!legal.length) throw new Error('No legal CPU action.')
    const couch = view.couches.find((entry) => entry.id === view.viewer)!
    const left = Math.max(0, view.rounds - view.round)
    const creditWorth = left >= 3 ? 0.7 : left >= 1 ? 0.45 : 0.1
    const estimate = (action: TourCommand): number => {
      switch (action.type) {
        case 'captain':
          return CAPTAIN_POWERS[action.card]!.credits
        case 'encounter': {
          const plan = preview(couch, action)
          const lossRisk =
            plan.failure === 'strand'
              ? 3.5
              : plan.failure === 'exhaust'
                ? 0.8
                : plan.failure === 'fee'
                  ? 0.4
                  : 0
          const fatigueCost = action.crew.length * 0.12
          const alienHope =
            !couch.revealedAlien && plan.chance > 0.5 && action.mode !== 'safe'
              ? 0.25
              : 0
          return (
            plan.chance * (plan.prestige + plan.credits * creditWorth) -
            plan.stake * creditWorth -
            (1 - plan.chance) * lossRisk -
            fatigueCost +
            alienHope
          )
        }
        case 'recruit': {
          if (left < 1) return -1
          const member = recruit(action.card)
          const weight = strategy === 'crew' ? 1.4 : 1
          return (
            weight * (1.6 + member.strength * 0.8) * Math.min(1, left / 3) -
            recruitCost(couch, action.card) * 0.25
          )
        }
        case 'module': {
          if (left < 1) return -1
          const weight = strategy === 'modules' ? 1.4 : 1
          return (
            weight *
              (1.4 + attachment(action.card).bonus * 0.9) *
              Math.min(1, left / 3) -
            moduleCost(couch, action.card) * 0.2
          )
        }
        case 'expand':
          return expandValue(couch, view, left, creditWorth, strategy)
        case 'rest': {
          const tired = couch.crew.filter((m) => m.fatigue === 2).length
          return (
            tired * 1.3 +
            couch.crew.filter((m) => m.fatigue === 1).length * 0.2 +
            (couch.rerollUsed ? 0.6 : 0)
          )
        }
        case 'rescue':
          return 1 + STRANDED_PENALTY + 0.5
        default:
          return 0
      }
    }
    let best = legal[0]!
    let score = -Infinity
    for (const action of legal) {
      const value = estimate(action)
      if (value > score) {
        best = action
        score = value
      }
    }
    return best
  }

  return {
    game: 'game-of-captains',
    rulesVersion: freeCrew ? 'expedition-4' : 'expedition-3',
    contentVersion: 'grand-tour-1',
    create,
    activeSeats,
    legalActions,
    commandKey,
    apply,
    playerView,
    terminalResult,
    cpuChoice,
    preview,
    attachmentSlots,
    expansionCost,
    expansionCrew,
    recruitCost,
    moduleCost,
  }
}

export type GrandTourEngine = ReturnType<typeof grandTourRules>
export type GrandTourView = ReturnType<GrandTourEngine['playerView']>
export type GrandTourResult = NonNullable<
  ReturnType<GrandTourEngine['terminalResult']>
>
export type { DestinationKind, Skill }
