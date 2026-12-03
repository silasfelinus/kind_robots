// Villain Tactics quest battles (Silas, 2026-12-02 PT, replacing the earlier
// SolForge / Slime City lane prototype): "each round is a series of
// quest/encounters. The two players play ... their cards, which are upgraded
// to the next level 1/2/3, on the three quests as they see fit. The
// allocations are revealed. If an encounter isn't met, something bad happens.
// Good things may happen to finished quests, and whoever allocated the
// biggest reward gets the biggest benefit."
//
// Rock-paper-scissors: raids knock work off the rival's schemes, guards block
// raids (and only pay off when they do), schemes do the quest work an idle
// guard can't. Same against same, the bigger numbers win. Pure and seeded.
import { identityFor } from '../cometAcademy/identityArcs'
import { vtStageOf, vtStarterDeck, VT_TEAM_UP_POWER } from './cards'
import { VT_QUEST_IDS, vtQuestTemplate } from './quests'
import { vtFighter } from './roster'
import type {
  VtAllocation,
  VtBattle,
  VtBattleOptions,
  VtBonus,
  VtCard,
  VtInstance,
  VtLevel,
  VtMods,
  VtQuest,
  VtQuestResult,
  VtRole,
  VtSide,
  VtSideState,
  VtTeam,
} from './types'

export const VT_QUESTS_PER_ROUND = 3
export const VT_HAND_SIZE = 5
export const VT_ROUNDS = 9
export const VT_TARGET = 20
export const VT_MAX_LEVEL: VtLevel = 3
export const VT_MIN_FIGHT_DECK = 8
export const VT_START_RENOWN = 5
/** Heroes start with public trust; villains have to steal it. */
export const VT_HERO_TRUST = 2
/** Renown both sides lose when nobody even tried a quest. */
export const VT_IGNORED_PENALTY = 1

export const VT_NO_MODS: VtMods = {
  raidPower: 0,
  guardPower: 0,
  schemePower: 0,
  openingActions: 0,
  handSize: 0,
}

export const vtOther = (side: VtSide): VtSide =>
  side === 'player' ? 'rival' : 'player'

/** One action in round 1, two through round 5, three from round 6, four from
 * round 8, five from round 10. */
export function vtActionsForRound(round: number): number {
  if (round <= 1) return 1
  if (round <= 5) return 2
  return Math.min(5, 3 + Math.floor((round - 6) / 2))
}

export function vtActions(state: VtBattle, side: VtSide): number {
  const bonus = state.round === 1 ? state.mods[side].openingActions : 0
  return Math.min(
    state.sides[side].hand.length,
    vtActionsForRound(state.round) + bonus,
  )
}

function nextRandom(state: VtBattle): number {
  state.rng = (state.rng + 0x6d2b79f5) | 0
  let t = state.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function shuffle<T>(state: VtBattle, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(state) * (i + 1))
    ;[items[i], items[j]] = [items[j]!, items[i]!]
  }
  return items
}

/** A little starting renown from the lead's heart: famous people start famous. */
export function vtLeaderRenown(team: VtTeam): number {
  return (
    VT_START_RENOWN +
    (team.allegiance === 'hero' ? VT_HERO_TRUST : 0) +
    Math.floor(identityFor(team.lead).student.stats.heart / 2)
  )
}

function sideState(team: VtTeam, handSize: number): VtSideState {
  return {
    lead: vtFighter(team.lead, team.allegiance),
    partner: vtFighter(team.partner, team.allegiance, true),
    bond: team.bond,
    renown: 0,
    handSize,
    deck: [],
    hand: [],
    discard: [],
    trimmed: [],
  }
}

function questFor(state: VtBattle, id: string): VtQuest {
  const template = vtQuestTemplate(id)
  if (!template) throw new Error(`Unknown quest ${id}`)
  return {
    id: `${id}-r${state.round}`,
    title: template.title,
    text: template.text,
    art: template.art,
    need: template.need,
    requirement:
      Math.max(2, template.base - 2) + vtActionsForRound(state.round) - 1,
    reward: template.reward,
    penalty: template.penalty,
    success: template.success,
    failure: template.failure,
  }
}

function dealQuests(state: VtBattle) {
  const quests: VtQuest[] = []
  for (let i = 0; i < VT_QUESTS_PER_ROUND; i++) {
    if (!state.questDeck.length)
      state.questDeck = shuffle(state, [...VT_QUEST_IDS])
    quests.push(questFor(state, state.questDeck.pop()!))
  }
  state.quests = quests
}

function draw(state: VtBattle, side: VtSide, count: number) {
  const own = state.sides[side]
  for (let i = 0; i < count; i++) {
    if (!own.deck.length) {
      if (!own.discard.length) return
      own.deck = shuffle(state, own.discard.splice(0))
    }
    own.hand.push(own.deck.pop()!)
  }
}

function refill(state: VtBattle, side: VtSide) {
  const own = state.sides[side]
  draw(state, side, Math.max(0, own.handSize - own.hand.length))
}

export function createVtBattle(
  player: VtTeam,
  rival: VtTeam,
  seed: number,
  options: VtBattleOptions = {},
): VtBattle {
  const mine = vtStarterDeck(player)
  const theirs = vtStarterDeck(rival)
  const cards: Record<string, VtCard> = {}
  for (const found of [
    ...mine.cards,
    ...theirs.cards,
    ...(options.extraCards ?? []),
  ])
    cards[found.id] = found
  const mods = {
    player: { ...VT_NO_MODS, ...(options.mods?.player ?? {}) },
    rival: { ...VT_NO_MODS, ...(options.mods?.rival ?? {}) },
  }
  const state: VtBattle = {
    version: 2,
    seed,
    rng: seed | 0,
    round: 1,
    maxRounds: options.maxRounds ?? VT_ROUNDS,
    target: options.target ?? VT_TARGET,
    quests: [],
    questDeck: options.questPool ? [...options.questPool] : [],
    sides: {
      player: sideState(player, VT_HAND_SIZE + mods.player.handSize),
      rival: sideState(rival, VT_HAND_SIZE + mods.rival.handSize),
    },
    cards,
    log: [],
    results: [],
    winner: null,
    nextUid: 1,
    mods,
  }
  const decks = {
    player: options.deckOverride?.player ?? mine.deck,
    rival: options.deckOverride?.rival ?? theirs.deck,
  }
  for (const side of ['player', 'rival'] as VtSide[]) {
    const own = state.sides[side]
    const levels = options.startLevels?.[side] ?? {}
    own.deck = decks[side].map((cardId) => ({
      uid: state.nextUid++,
      cardId,
      level: levels[cardId] ?? 1,
    }))
    own.renown =
      vtLeaderRenown(side === 'player' ? player : rival) +
      (options.startRenown?.[side] ?? 0)
    shuffle(state, own.deck)
  }
  if (options.questPool) shuffle(state, state.questDeck)
  dealQuests(state)
  refill(state, 'player')
  refill(state, 'rival')
  return state
}

export function vtCard(state: VtBattle, instance: VtInstance): VtCard {
  const found = state.cards[instance.cardId]
  if (!found) throw new Error(`Unknown card ${instance.cardId}`)
  return found
}

export function vtPower(
  state: VtBattle,
  side: VtSide,
  instance: VtInstance,
): number {
  const found = vtCard(state, instance)
  if (found.role === 'trick') return 0
  const stage = vtStageOf(found, instance.level)
  const mods = state.mods[side]
  const bonus =
    found.role === 'raid'
      ? mods.raidPower
      : found.role === 'guard'
        ? mods.guardPower
        : found.role === 'scheme'
          ? mods.schemePower
          : 0
  return stage.power + bonus
}

export interface VtPlanCheck {
  ok: boolean
  reason?: string
}

export function vtCheckPlan(
  state: VtBattle,
  side: VtSide,
  plan: VtAllocation[],
): VtPlanCheck {
  if (state.winner) return { ok: false, reason: 'The fight is over.' }
  const actions = vtActions(state, side)
  if (plan.length > actions)
    return {
      ok: false,
      reason: `Only ${actions} action${actions === 1 ? '' : 's'} this round.`,
    }
  const hand = new Set(state.sides[side].hand.map((entry) => entry.uid))
  const seen = new Set<number>()
  for (const entry of plan) {
    if (!hand.has(entry.uid)) return { ok: false, reason: 'Not in your hand.' }
    if (seen.has(entry.uid))
      return { ok: false, reason: 'A card can only go to one quest.' }
    if (entry.quest < 0 || entry.quest >= state.quests.length)
      return { ok: false, reason: 'No such quest.' }
    seen.add(entry.uid)
  }
  return { ok: true }
}

function sumRole(
  state: VtBattle,
  side: VtSide,
  cards: VtInstance[],
  role: VtRole,
): number {
  return cards
    .filter((entry) => vtCard(state, entry).role === role)
    .reduce((sum, entry) => sum + vtPower(state, side, entry), 0)
}

function applyBonus(
  state: VtBattle,
  side: VtSide,
  bonus: VtBonus,
  gains: Record<VtSide, number>,
) {
  const own = state.sides[side]
  const foe = vtOther(side)
  switch (bonus.do) {
    case 'draw':
      draw(state, side, bonus.n)
      return
    case 'evolve': {
      const ready = own.hand.filter((entry) => entry.level < VT_MAX_LEVEL)
      for (const entry of ready.slice(0, bonus.n))
        entry.level = (entry.level + 1) as VtLevel
      return
    }
    case 'trim': {
      for (let i = 0; i < bonus.n; i++) {
        const total = own.deck.length + own.discard.length + own.hand.length
        if (total <= VT_MIN_FIGHT_DECK) return
        const pool = [...own.deck, ...own.discard].sort(
          (a, b) =>
            a.level - b.level ||
            Number(vtCard(state, b).tier === 'basic') -
              Number(vtCard(state, a).tier === 'basic') ||
            a.uid - b.uid,
        )
        const weakest = pool[0]
        if (!weakest) return
        own.deck = own.deck.filter((entry) => entry.uid !== weakest.uid)
        own.discard = own.discard.filter((entry) => entry.uid !== weakest.uid)
        own.trimmed.push(weakest)
      }
      return
    }
    case 'renown':
      gains[side] += bonus.n
      return
    case 'steal': {
      const available = Math.max(0, state.sides[foe].renown + gains[foe])
      const taken = Math.min(bonus.n, available)
      gains[foe] -= taken
      gains[side] += taken
    }
  }
}

export interface VtQuestOutcome extends VtQuestResult {
  fired: { side: VtSide; bonus: VtBonus }[]
}

/** Pure scoring of one quest for a given set of revealed cards. */
export function vtQuestOutcome(
  state: VtBattle,
  quest: VtQuest,
  played: Record<VtSide, VtInstance[]>,
): VtQuestOutcome {
  const sides: VtSide[] = ['player', 'rival']
  const duo = {
    player: teamUp(state, played.player),
    rival: teamUp(state, played.rival),
  }
  const rest = {
    player: played.player.filter((entry) => !duo.player?.uids.has(entry.uid)),
    rival: played.rival.filter((entry) => !duo.rival?.uids.has(entry.uid)),
  }
  const power = (side: VtSide, role: VtRole) =>
    sumRole(state, side, rest[side], role)
  const raid = {
    player: power('player', 'raid'),
    rival: power('rival', 'raid'),
  }
  const guard = {
    player: power('player', 'guard'),
    rival: power('rival', 'guard'),
  }
  const scheme = {
    player: power('player', 'scheme'),
    rival: power('rival', 'scheme'),
  }
  const monsters = power('player', 'monster') + power('rival', 'monster')
  const notes: string[] = []
  const contribution = { player: 0, rival: 0 }
  const landed = { player: false, rival: false }
  const blocked = { player: false, rival: false }
  for (const side of sides) {
    const foe = vtOther(side)
    if (quest.need === 'raid') {
      const stopped = Math.min(guard[foe], raid[side])
      if (stopped > 0) blocked[foe] = true
      contribution[side] = raid[side] - stopped
      if (contribution[side] > 0) landed[side] = true
    } else {
      const incoming = Math.max(0, raid[foe] - raid[side])
      const stopped = Math.min(guard[side], incoming)
      if (stopped > 0) blocked[side] = true
      const through = incoming - stopped
      if (through > 0) landed[foe] = true
      contribution[side] =
        quest.need === 'guard'
          ? guard[side]
          : Math.max(0, scheme[side] - through)
    }
  }
  const teamUps: Partial<Record<VtSide, string>> = {}
  for (const side of sides) {
    const pair = duo[side]
    if (!pair) continue
    contribution[side] += pair.power
    teamUps[side] = pair.move
    notes.push(
      `Team-up! ${state.sides[side].lead.alias} and ${state.sides[side].partner.alias}: ${pair.move}.`,
    )
  }
  const total = contribution.player + contribution.rival
  const met = total >= quest.requirement + monsters
  const renown = { player: 0, rival: 0 }
  let top: VtSide | 'tie' | null = null
  if (contribution.player > contribution.rival) top = 'player'
  else if (contribution.rival > contribution.player) top = 'rival'
  else if (contribution.player > 0) top = 'tie'
  if (met) {
    notes.push(quest.success)
    for (const side of sides) {
      if (top === side) renown[side] += quest.reward
      else if (top === 'tie') renown[side] += Math.max(1, quest.reward - 1)
      else if (contribution[side] > 0) renown[side] += 1
    }
    if (monsters > 0 && top && top !== 'tie') {
      renown[top] += 1
      notes.push('The monster is driven off.')
    }
  } else {
    notes.push(quest.failure)
    const lurking = {
      player: power('player', 'monster') > 0,
      rival: power('rival', 'monster') > 0,
    }
    if (lurking.player !== lurking.rival) {
      const victim: VtSide = lurking.player ? 'rival' : 'player'
      renown[victim] -= Math.ceil(quest.penalty / 2)
      notes.push('The monster wrecks the plan.')
    } else if (lurking.player) {
      notes.push('Two monsters, one wrecked quest.')
    } else if (top === null) {
      for (const side of sides) renown[side] -= VT_IGNORED_PENALTY
    } else {
      const losers: VtSide[] =
        top === 'player' ? ['rival'] : top === 'rival' ? ['player'] : sides
      for (const side of losers) renown[side] -= quest.penalty
    }
  }
  const fired: { side: VtSide; bonus: VtBonus }[] = []
  for (const side of sides) {
    for (const bonus of duo[side]?.bonus ?? []) fired.push({ side, bonus })
    for (const entry of played[side]) {
      const found = vtCard(state, entry)
      if (duo[side]?.uids.has(entry.uid)) {
        if (met)
          for (const bonus of vtStageOf(found, entry.level).bonus)
            fired.push({ side, bonus })
        continue
      }
      const fires =
        found.role === 'trick' ||
        (found.role === 'raid' && landed[side]) ||
        (found.role === 'guard' && blocked[side]) ||
        (found.role === 'scheme' && met) ||
        (found.role === 'monster' && !met)
      if (!fires) continue
      for (const bonus of vtStageOf(found, entry.level).bonus)
        fired.push({ side, bonus })
    }
  }
  return {
    quest,
    played,
    contribution,
    monsters,
    met,
    top,
    renown,
    notes,
    teamUps,
    fired,
  }
}

interface VtDuo {
  uids: Set<number>
  power: number
  move: string
  bonus: VtBonus[]
}

/** A bond card and one of its named partners on the same quest act as one
 * duo: their power works any quest, gets a bonus and ignores raids. Inside a
 * duo every member pulls at least its level + 1, tricks included. */
function teamUp(state: VtBattle, cards: VtInstance[]): VtDuo | null {
  for (const entry of cards) {
    const found = vtCard(state, entry)
    if (!found.teamUp) continue
    const partners = cards.filter(
      (other) =>
        other.uid !== entry.uid &&
        found.teamUp!.partners.includes(other.cardId),
    )
    if (!partners.length) continue
    const members = [entry, ...partners]
    const power =
      members.reduce(
        (sum, member) =>
          sum +
          Math.max(
            vtStageOf(vtCard(state, member), member.level).power,
            member.level + 1,
          ),
        0,
      ) +
      VT_TEAM_UP_POWER +
      (found.teamUp.boost ?? 0)
    return {
      uids: new Set(members.map((member) => member.uid)),
      power,
      move: found.teamUp.move,
      bonus: found.teamUp.bonus,
    }
  }
  return null
}

function cloneBattle(state: VtBattle): VtBattle {
  return JSON.parse(JSON.stringify(state)) as VtBattle
}

/** Both allocations are locked: reveal and resolve the whole round. */
export function vtResolveRound(
  input: VtBattle,
  plans: Record<VtSide, VtAllocation[]>,
): VtBattle {
  for (const side of ['player', 'rival'] as VtSide[]) {
    const check = vtCheckPlan(input, side, plans[side])
    if (!check.ok) throw new Error(check.reason)
  }
  const state = cloneBattle(input)
  const sides: VtSide[] = ['player', 'rival']
  const playedAt = state.quests.map(() => ({
    player: [] as VtInstance[],
    rival: [] as VtInstance[],
  }))
  for (const side of sides) {
    const own = state.sides[side]
    for (const entry of plans[side]) {
      const index = own.hand.findIndex((found) => found.uid === entry.uid)
      const [instance] = own.hand.splice(index, 1)
      playedAt[entry.quest]![side].push(instance!)
    }
  }
  const gains = { player: 0, rival: 0 }
  const bonuses: { side: VtSide; bonus: VtBonus }[] = []
  state.results = state.quests.map((quest, index) => {
    const { fired, ...result } = vtQuestOutcome(state, quest, playedAt[index]!)
    for (const side of sides) gains[side] += result.renown[side]
    bonuses.push(...fired)
    return result
  })
  for (const { side, bonus } of bonuses) applyBonus(state, side, bonus, gains)
  for (const side of sides) {
    const own = state.sides[side]
    own.renown = Math.max(0, own.renown + gains[side])
    for (const slot of playedAt)
      for (const instance of slot[side]) {
        instance.level = Math.min(VT_MAX_LEVEL, instance.level + 1) as VtLevel
        own.discard.push(instance)
      }
  }
  const lead = (side: VtSide) => state.sides[side].lead.alias
  state.log.push(
    `Round ${state.round}: ${lead('player')} ${state.sides.player.renown}, ${lead('rival')} ${state.sides.rival.renown}.`,
  )
  const reached = sides.some((side) => state.sides[side].renown >= state.target)
  if (reached || state.round >= state.maxRounds) {
    const diff = state.sides.player.renown - state.sides.rival.renown
    state.winner = diff > 0 ? 'player' : diff < 0 ? 'rival' : 'draw'
    return state
  }
  state.round += 1
  dealQuests(state)
  refill(state, 'player')
  refill(state, 'rival')
  return state
}
