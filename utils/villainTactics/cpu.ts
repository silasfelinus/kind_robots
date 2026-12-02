import { vtStageOf } from './cards'
import {
  vtActions,
  vtActionsForRound,
  vtCard,
  vtOther,
  vtQuestOutcome,
  vtResolveRound,
} from './battle'
import type {
  VtAllocation,
  VtBattle,
  VtBonus,
  VtInstance,
  VtSide,
} from './types'

const BONUS_VALUE: Record<VtBonus['do'], number> = {
  draw: 0.6,
  evolve: 0.7,
  trim: 0.5,
  renown: 1,
  steal: 2,
}

const SAMPLES = 8

function mulberry(seed: number) {
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Guesses at the rival's allocation from public information only: their
 * whole card pool (hand, deck and discard, unordered) and action count. */
function sampleRivalPlans(
  state: VtBattle,
  side: VtSide,
  random: () => number,
): VtInstance[][][] {
  const foe = vtOther(side)
  const own = state.sides[foe]
  const pool = [...own.hand, ...own.deck, ...own.discard]
  const count = Math.min(
    vtActionsForRound(state.round) +
      (state.round === 1 ? state.mods[foe].openingActions : 0),
    own.hand.length,
  )
  const samples: VtInstance[][][] = []
  for (let s = 0; s < SAMPLES; s++) {
    const slots: VtInstance[][] = state.quests.map(() => [])
    const options = [...pool]
    for (let i = 0; i < count && options.length; i++) {
      const pick = options.splice(Math.floor(random() * options.length), 1)[0]!
      slots[Math.floor(random() * slots.length)]!.push(pick)
    }
    samples.push(slots)
  }
  return samples
}

function questValue(
  state: VtBattle,
  side: VtSide,
  quest: number,
  mine: VtInstance[],
  theirs: VtInstance[],
): number {
  const foe = vtOther(side)
  const played = { [side]: mine, [foe]: theirs } as Record<VtSide, VtInstance[]>
  const outcome = vtQuestOutcome(state, state.quests[quest]!, played)
  let value = outcome.renown[side] - outcome.renown[foe]
  for (const { side: who, bonus } of outcome.fired) {
    const worth = BONUS_VALUE[bonus.do] * bonus.n
    value += who === side ? worth : -worth
  }
  return value
}

/** Greedy allocation against sampled rival plans; never reads the rival hand. */
export function vtCpuPlan(state: VtBattle, side: VtSide): VtAllocation[] {
  const random = mulberry(state.rng ^ (side === 'player' ? 0x51 : 0xa3))
  const samples = sampleRivalPlans(state, side, random)
  const hand = [...state.sides[side].hand]
  const placed: VtInstance[][] = state.quests.map(() => [])
  const plan: VtAllocation[] = []
  const actions = vtActions(state, side)
  const score = (quest: number, cards: VtInstance[]) =>
    samples.reduce(
      (sum, sample) =>
        sum + questValue(state, side, quest, cards, sample[quest]!),
      0,
    ) / samples.length
  for (let step = 0; step < actions; step++) {
    let best: { uid: number; quest: number; gain: number } | null = null
    for (const card of hand) {
      if (plan.some((entry) => entry.uid === card.uid)) continue
      const found = vtCard(state, card)
      for (let quest = 0; quest < state.quests.length; quest++) {
        const before = score(quest, placed[quest]!)
        const after = score(quest, [...placed[quest]!, card])
        let gain = after - before
        if (found.role === 'trick')
          gain +=
            vtStageOf(found, card.level).bonus.reduce(
              (sum, bonus) => sum + BONUS_VALUE[bonus.do] * bonus.n,
              0,
            ) * 0.5
        gain += card.level < 3 ? 0.3 : 0
        gain += random() * 0.05
        if (!best || gain > best.gain) best = { uid: card.uid, quest, gain }
      }
    }
    if (!best) break
    plan.push({ uid: best.uid, quest: best.quest })
    placed[best.quest]!.push(hand.find((card) => card.uid === best!.uid)!)
  }
  return plan
}

/** CPU against CPU, for simulations and tests. */
export function vtCpuRound(state: VtBattle): VtBattle {
  return vtResolveRound(state, {
    player: vtCpuPlan(state, 'player'),
    rival: vtCpuPlan(state, 'rival'),
  })
}
