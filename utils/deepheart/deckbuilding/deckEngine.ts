/** Shared card primitives for competitive Deepheart and Solo Delve.
 * No Classic Solo save, party state or combat engine is changed.
 */
export type CardTier = 1 | 2 | 3
export type CardKind =
  | 'attack'
  | 'defense'
  | 'utility'
  | 'treasure'
  | 'companion'
  | 'equipment'
  | 'curse'
  /** A defeated monster: worth renown, plays free like treasure. */
  | 'trophy'
export type Resource = 'attack' | 'guard' | 'gold' | 'actions' | 'buys' | 'draw'
export type CardEffect = { resource: Resource; amount: number }
export interface CardFace {
  name: string
  effects: readonly CardEffect[]
  artKey: string
}
export interface CardFamily {
  id: string
  kind: CardKind
  cost: number
  tiers: readonly [CardFace, CardFace, CardFace]
}
export interface CardInstance {
  id: string
  family: string
  tier: CardTier
  /** Permanent bonus on a ripened v6 trophy or newly purchased v6 gear. */
  renownBonus?: number
}
export type Zone = 'draw' | 'hand' | 'played' | 'discard' | 'removed'
export const DECK_ZONES: readonly Zone[] = [
  'draw',
  'hand',
  'played',
  'discard',
  'removed',
]
export const MAX_DECK_SIZE = 60
export const HAND_SIZE = 5
export const MAX_RESOURCE = 999
export const DECK_RULES_VERSION = 'deepheart-deck-1'
export const EVOLUTION_COST: Readonly<Record<1 | 2, number>> = { 1: 3, 2: 5 }
export interface DeckState {
  version: typeof DECK_RULES_VERSION
  owner: string
  rng: number
  nextId: number
  zones: Record<Zone, CardInstance[]>
  turn: number
  phase: 'play' | 'fight' | 'buy'
  actions: number
  buys: number
  attack: number
  guard: number
  gold: number
  xp: number
  spellRepeat?: number
  spellTrash?: number
}
const effects: readonly Resource[] = [
  'attack',
  'guard',
  'gold',
  'actions',
  'buys',
  'draw',
]
/** Treasure and trophies cost no action to play. */
const free = (kind: CardKind) => kind === 'treasure' || kind === 'trophy'
const integer = (value: number, max = MAX_RESOURCE) =>
  Number.isSafeInteger(value) && value >= 0 && value <= max
const clamp = (value: number) => Math.min(MAX_RESOURCE, value)
function nextRandom(state: DeckState): number {
  let t = (state.rng = (state.rng + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
function shuffle(state: DeckState, cards: CardInstance[]): CardInstance[] {
  const result = [...cards]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(state) * (i + 1))
    const card = result[i]!
    result[i] = result[j]!
    result[j] = card
  }
  return result
}
function drawIntoHand(state: DeckState, count: number) {
  for (let i = 0; i < count && state.zones.hand.length < MAX_DECK_SIZE; i++) {
    if (!state.zones.draw.length) {
      if (!state.zones.discard.length) break
      state.zones.draw = shuffle(state, state.zones.discard)
      state.zones.discard = []
    }
    state.zones.hand.push(state.zones.draw.pop()!)
  }
}
export function deckSize(state: DeckState): number {
  return DECK_ZONES.filter((zone) => zone !== 'removed').reduce(
    (size, zone) => size + state.zones[zone].length,
    0,
  )
}
export function locateCard(
  state: DeckState,
  id: string,
): { zone: Zone; card: CardInstance } | null {
  for (const zone of DECK_ZONES) {
    const card = state.zones[zone].find((item) => item.id === id)
    if (card) return { zone, card }
  }
  return null
}
export function deckEngine(
  catalog: readonly CardFamily[],
  options: {
    maxDeckSize?: number
    extraFreeKinds?: readonly CardKind[]
    freeOrder?: boolean
    spellEffects?: Readonly<Record<string, 'repeat' | 'trash'>>
  } = {},
) {
  const capacity = options.maxDeckSize ?? MAX_DECK_SIZE
  if (!integer(capacity, MAX_DECK_SIZE) || capacity < HAND_SIZE)
    throw new Error('Invalid deck capacity.')
  const playsFree = (kind: CardKind) =>
    free(kind) || !!options.extraFreeKinds?.includes(kind)
  const families = new Map<string, CardFamily>()
  for (const family of structuredClone(catalog)) {
    if (
      !/^[a-z0-9-]+$/.test(family.id) ||
      families.has(family.id) ||
      !integer(family.cost) ||
      family.tiers.length !== 3 ||
      family.tiers.some(
        (face) =>
          !face.name ||
          !face.artKey ||
          face.effects.some(
            (effect) =>
              !effects.includes(effect.resource) || !integer(effect.amount, 20),
          ),
      )
    )
      throw new Error('Invalid deck catalog.')
    families.set(family.id, family)
  }
  function familyFor(id: string): CardFamily {
    const family = families.get(id)
    if (!family) throw new Error('Unknown card family: ' + id)
    return family
  }
  function face(card: CardInstance): CardFace {
    return structuredClone(familyFor(card.family).tiers[card.tier - 1]!)
  }
  function assertValid(state: DeckState) {
    const cards = DECK_ZONES.flatMap((zone) => state.zones[zone])
    if (
      state.version !== DECK_RULES_VERSION ||
      (state.spellRepeat !== undefined &&
        (!options.spellEffects || !integer(state.spellRepeat, 1))) ||
      (state.spellTrash !== undefined &&
        (!options.spellEffects || !integer(state.spellTrash))) ||
      !/^[a-zA-Z0-9_-]{1,64}$/.test(state.owner) ||
      !Number.isSafeInteger(state.rng) ||
      !Number.isSafeInteger(state.nextId) ||
      state.nextId < 1 ||
      !Number.isSafeInteger(state.turn) ||
      state.turn < 1 ||
      !['play', 'fight', 'buy'].includes(state.phase) ||
      ![
        state.actions,
        state.buys,
        state.attack,
        state.guard,
        state.gold,
        state.xp,
      ].every((n) => integer(n)) ||
      deckSize(state) > capacity ||
      new Set(cards.map((card) => card.id)).size !== cards.length ||
      cards.length !== state.nextId - 1 ||
      cards.some((card) => {
        const prefix = state.owner + '-'
        const serial = Number(card.id.slice(prefix.length))
        return (
          !card.id.startsWith(prefix) ||
          card.id !== prefix + serial ||
          !Number.isSafeInteger(serial) ||
          serial < 1 ||
          serial >= state.nextId ||
          !families.has(card.family) ||
          ![1, 2, 3].includes(card.tier) ||
          (card.renownBonus !== undefined &&
            (!['trophy', 'equipment'].includes(
              families.get(card.family)?.kind ?? '',
            ) ||
              !Number.isInteger(card.renownBonus) ||
              card.renownBonus < 0 ||
              card.renownBonus >
                (families.get(card.family)?.kind === 'equipment' ? 4 : 2)))
        )
      })
    )
      throw new Error('Invalid deck state.')
  }
  function acquire(state: DeckState, family: string): CardInstance {
    familyFor(family)
    if (deckSize(state) >= capacity) throw new Error('Deck capacity reached.')
    return { id: state.owner + '-' + state.nextId++, family, tier: 1 }
  }
  function create(
    owner: string,
    seed: number,
    startingFamilies: readonly string[],
  ): DeckState {
    if (
      !/^[a-zA-Z0-9_-]{1,64}$/.test(owner) ||
      !Number.isSafeInteger(seed) ||
      !startingFamilies.length ||
      startingFamilies.length > capacity
    )
      throw new Error('Invalid starting deck.')
    const state: DeckState = {
      version: DECK_RULES_VERSION,
      owner,
      rng: seed | 0,
      nextId: 1,
      zones: { draw: [], hand: [], played: [], discard: [], removed: [] },
      turn: 1,
      phase: 'play',
      actions: 1,
      buys: 1,
      attack: 0,
      guard: 0,
      gold: 0,
      xp: 0,
    }
    for (const id of startingFamilies) state.zones.draw.push(acquire(state, id))
    state.zones.draw = shuffle(state, state.zones.draw)
    drawIntoHand(state, HAND_SIZE)
    assertValid(state)
    return state
  }
  function change(
    previous: DeckState,
    update: (state: DeckState) => void,
  ): DeckState {
    assertValid(previous)
    const next = structuredClone(previous)
    update(next)
    assertValid(next)
    return next
  }
  function playable(state: DeckState): string[] {
    if (!options.freeOrder && state.phase !== 'play') return []
    return state.zones.hand
      .filter((card) => {
        const kind = familyFor(card.family).kind
        return kind !== 'curse' && (playsFree(kind) || state.actions > 0)
      })
      .map((card) => card.id)
  }
  function play(previous: DeckState, id: string): DeckState {
    return change(previous, (state) => {
      if (!playable(state).includes(id))
        throw new Error('Card is not playable.')
      const index = state.zones.hand.findIndex((card) => card.id === id)
      const card = state.zones.hand.splice(index, 1)[0]!
      state.zones.played.push(card)
      if (!playsFree(familyFor(card.family).kind)) state.actions--
      const special = options.spellEffects?.[card.family]
      const copies = options.spellEffects && state.spellRepeat ? 2 : 1
      if (copies === 2) state.spellRepeat = 0
      for (let copy = 0; copy < copies; copy++) {
        for (const effect of face(card).effects) {
          if (effect.resource === 'draw') drawIntoHand(state, effect.amount)
          else
            state[effect.resource] = clamp(
              state[effect.resource] + effect.amount,
            )
        }
        if (special === 'trash')
          state.spellTrash = clamp((state.spellTrash ?? 0) + 1)
      }
      // Repeating an Oracle refreshes one charge rather than recursively doubling.
      if (special === 'repeat') state.spellRepeat = 1
    })
  }
  /** Trusted mode bonus, such as an owned magic item at the start of a turn. */
  function grant(
    previous: DeckState,
    bonuses: readonly CardEffect[],
  ): DeckState {
    return change(previous, (state) => {
      for (const bonus of bonuses) {
        if (!effects.includes(bonus.resource) || !integer(bonus.amount, 20))
          throw new Error('Invalid effect.')
        if (bonus.resource === 'draw') drawIntoHand(state, bonus.amount)
        else state[bonus.resource] = clamp(state[bonus.resource] + bonus.amount)
      }
    })
  }
  function advance(previous: DeckState): DeckState {
    return change(previous, (state) => {
      if (state.phase === 'play') state.phase = 'fight'
      else if (state.phase === 'fight') state.phase = 'buy'
      else throw new Error('Use endTurn after buying.')
    })
  }
  /** Mode owns market stock, target legality, encounter and camp access.
   * These are trusted primitives, not client commands.
   */
  function fight(
    previous: DeckState,
    attack: number,
    guard: number,
  ): DeckState {
    return change(previous, (state) => {
      if (
        (!options.freeOrder && state.phase !== 'fight') ||
        !integer(attack) ||
        !integer(guard) ||
        attack > state.attack ||
        guard > state.guard
      )
        throw new Error('Invalid combat allocation.')
      state.attack -= attack
      state.guard -= guard
    })
  }
  function reward(previous: DeckState, xp: number, gold = 0): DeckState {
    return change(previous, (state) => {
      if (!integer(xp) || !integer(gold)) throw new Error('Invalid reward.')
      state.xp = clamp(state.xp + xp)
      state.gold = clamp(state.gold + gold)
    })
  }
  function buy(
    previous: DeckState,
    family: string,
    price = familyFor(family).cost,
  ): DeckState {
    return change(previous, (state) => {
      const definition = familyFor(family)
      if (
        (!options.freeOrder && state.phase !== 'buy') ||
        state.buys < 1 ||
        !integer(price, definition.cost) ||
        state.gold < price
      )
        throw new Error('Cannot buy card.')
      state.gold -= price
      state.buys--
      state.zones.discard.push(acquire(state, family))
    })
  }
  function gain(previous: DeckState, family: string): DeckState {
    return change(previous, (state) => {
      state.zones.discard.push(acquire(state, family))
    })
  }
  function evolve(previous: DeckState, id: string): DeckState {
    return change(previous, (state) => {
      const located = locateCard(state, id)
      if (!located || located.zone === 'removed' || located.card.tier === 3)
        throw new Error('Card cannot evolve.')
      const cost = EVOLUTION_COST[located.card.tier]
      if (state.xp < cost) throw new Error('Not enough experience.')
      state.xp -= cost
      located.card.tier = located.card.tier === 1 ? 2 : 3
    })
  }
  /** Raise one owned card a tier during the buy phase. The mode prices it:
   * gold and a buy for a paid upgrade, nothing for a prize upgrade.
   */
  function upgrade(
    previous: DeckState,
    id: string,
    cost: { gold: number; buys: number },
  ): DeckState {
    return change(previous, (state) => {
      const located = locateCard(state, id)
      if (
        (!options.freeOrder && state.phase !== 'buy') ||
        !located ||
        located.zone === 'removed' ||
        located.card.tier === 3 ||
        ['curse', 'trophy'].includes(familyFor(located.card.family).kind) ||
        !integer(cost.gold) ||
        !integer(cost.buys) ||
        state.gold < cost.gold ||
        state.buys < cost.buys
      )
        throw new Error('Card cannot be upgraded.')
      state.gold -= cost.gold
      state.buys -= cost.buys
      located.card.tier = located.card.tier === 1 ? 2 : 3
    })
  }
  function remove(previous: DeckState, id: string): DeckState {
    return change(previous, (state) => {
      const located = locateCard(state, id)
      if (!located || located.zone === 'removed' || deckSize(state) <= 1)
        throw new Error('Card cannot be removed.')
      state.zones[located.zone] = state.zones[located.zone].filter(
        (card) => card.id !== id,
      )
      state.zones.removed.push(located.card)
    })
  }
  function spellTrash(previous: DeckState, id: string): DeckState {
    if (
      !options.spellEffects ||
      !previous.spellTrash ||
      !previous.zones.hand.some((card) => card.id === id)
    )
      throw new Error('No spell trash available.')
    const next = remove(previous, id)
    next.spellTrash = (next.spellTrash ?? 0) - 1
    assertValid(next)
    return next
  }
  function endTurn(previous: DeckState): DeckState {
    return change(previous, (state) => {
      if (!options.freeOrder && state.phase !== 'buy')
        throw new Error('Finish combat and buying first.')
      state.zones.discard.push(...state.zones.hand, ...state.zones.played)
      state.zones.hand = []
      state.zones.played = []
      state.turn++
      state.phase = 'play'
      state.actions = 1
      state.buys = 1
      state.attack = 0
      state.guard = 0
      state.gold = 0
      if (options.spellEffects) {
        state.spellRepeat = 0
        state.spellTrash = 0
      }
      drawIntoHand(state, HAND_SIZE)
    })
  }
  return {
    create,
    assertValid,
    face,
    playable,
    play,
    advance,
    grant,
    fight,
    reward,
    buy,
    gain,
    evolve,
    upgrade,
    remove,
    spellTrash,
    endTurn,
  }
}
