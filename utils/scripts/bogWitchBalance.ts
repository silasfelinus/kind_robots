// Plays whole Bog Witch matches between CPU witches and prints what happened.
// npm run balance:bog-witch -- <matches> <witches> <skill> [first seed]
import { CARDS } from '../bogWitch/cards'
import type { CpuBrain, Skill, Temperament } from '../bogWitch/cpu'
import { chooseMove, CPU_WITCHES, temperament } from '../bogWitch/cpu'
import { createMatch, playMove } from '../bogWitch/engine'
import { dice, shuffled } from '../bogWitch/random'
import type { BogEvent, MatchState, Rules } from '../bogWitch/types'
import { viewFor } from '../bogWitch/view'

export interface Played {
  state: MatchState
  brains: CpuBrain[]
  events: BogEvent[]
  firstLantern: number
  /** How many moves others made between two of a witch's own. */
  waits: number[]
}

export function playMatch(
  seed: number,
  cast: readonly Temperament[],
  skill: Skill | Skill[],
  rules?: Partial<Rules>,
): Played {
  const { state, events } = createMatch({
    seed,
    names: cast.map((witch) => witch.name),
    rules,
  })
  const roll = dice(seed ^ 0x5bd1e995)
  const brains = cast.map((witch, seat) => ({
    witch,
    skill: Array.isArray(skill) ? (skill[seat] as Skill) : skill,
    roll,
  }))
  const firstLantern = state.lantern
  const waits: number[] = []
  const since = cast.map(() => 0)
  while (state.phase !== 'over') {
    if (state.moves > 5000) throw new Error(`Match ${seed} never ended`)
    const seat = state.turn
    const brain = brains[seat] as CpuBrain
    waits.push(since[seat] ?? 0)
    since.forEach((moves, other) => (since[other] = moves + 1))
    since[seat] = 0
    events.push(
      ...playMove(state, seat, chooseMove(viewFor(state, seat), brain)),
    )
  }
  return { state, brains, events, firstLantern, waits }
}

class Tally {
  count = 0
  sum = 0
  add(value: number) {
    this.count += 1
    this.sum += value
  }
  get mean() {
    return this.count ? this.sum / this.count : 0
  }
}

const percent = (value: number) => `${(value * 100).toFixed(1)}%`

function bump(map: Map<string, Tally>, key: string, value: number) {
  const tally = map.get(key) ?? new Tally()
  tally.add(value)
  map.set(key, tally)
}

export function castFor(seed: number, witches: number): Temperament[] {
  return shuffled(CPU_WITCHES, seed * 7919 + 13).items.slice(0, witches)
}

export function report(
  matches: number,
  witches: number,
  skill: Skill,
  firstSeed = 1,
  rules?: Partial<Rules>,
  cast: (seed: number, witches: number) => Temperament[] = castFor,
): string {
  const lines: string[] = []
  const bursts = new Tally()
  const burstByNight = new Map<string, Tally>()
  const byWitch = new Map<string, Tally>()
  const burstByWitch = new Map<string, Tally>()
  const byPlace = new Map<string, Tally>()
  const owners = new Map<string, Tally>()
  const margins = new Map<string, Tally>()
  const shown = new Map<string, number>()
  const reasons = new Map<string, number>()
  const totals = new Tally()
  const winning = new Tally()
  const gap = new Tally()
  const decisions = new Tally()
  const draws = new Tally()
  const harvest = new Tally()
  const claims = new Tally()
  const twoCurses = new Tally()
  const hexed = new Tally()
  const shared = new Tally()
  const bestHarvest = new Tally()
  const lastAtDusk = new Tally()
  const wide = new Tally()
  const waits: number[] = []
  for (let index = 0; index < matches; index += 1) {
    const seed = firstSeed + index
    const {
      state,
      brains,
      events,
      firstLantern,
      waits: waited,
    } = playMatch(seed, cast(seed, witches), skill, rules)
    const share = 1 / state.winners.length
    const mean =
      state.witches.reduce((sum, witch) => sum + witch.renown, 0) / witches
    waits.push(...waited)
    shared.add(state.winners.length > 1 ? 1 : 0)
    decisions.add(state.moves)
    const ranked = state.witches
      .map((witch) => witch.renown)
      .sort((a, b) => b - a)
    winning.add(ranked[0] ?? 0)
    gap.add((ranked[0] ?? 0) - (ranked[1] ?? 0))
    wide.add((ranked[0] ?? 0) - (ranked.at(-1) ?? 0))
    for (const witch of state.witches) {
      const won = state.winners.includes(witch.seat) ? share : 0
      const id = brains[witch.seat]?.witch.name ?? ''
      totals.add(witch.renown)
      bump(byWitch, id, won)
      bump(byPlace, `${(witch.seat - firstLantern + witches) % witches}`, won)
      bestHarvest.add(witch.record.bestHarvest >= 10 ? 1 : 0)
      if (witch.record.lastBeforeFinalNight) lastAtDusk.add(won)
      const owned = new Set([...witch.brewed, ...witch.familiars])
      for (const event of events)
        if (event.type === 'claim' && event.seat === witch.seat)
          owned.add(event.card)
      claims.add(owned.size)
      for (const card of owned) {
        bump(owners, card, won)
        bump(margins, card, witch.renown - mean)
      }
    }
    let night = 0
    let drawn = 0
    for (const event of events) {
      if (event.type === 'night') {
        night = event.night
        for (const card of event.market)
          shown.set(card, (shown.get(card) ?? 0) + 1)
      } else if (event.type === 'draw') drawn += 1
      else if (event.type === 'keep') {
        harvest.add(event.harvest)
        twoCurses.add(event.curses === 2 ? 1 : 0)
      } else if (event.type === 'burst') {
        bump(burstByNight, `${night}`, 1)
        bump(burstByWitch, brains[event.seat]?.witch.name ?? '', 1)
      } else if (event.type === 'renown')
        reasons.set(
          event.reason,
          (reasons.get(event.reason) ?? 0) + event.amount,
        )
      else if (event.type === 'hex') hexed.add(event.blocked ? 1 : 0)
    }
    draws.add(drawn)
    for (const witch of state.witches)
      for (let burst = 0; burst < state.rules.nights; burst += 1)
        bursts.add(burst < witch.record.bursts ? 1 : 0)
  }
  const seats = matches * witches
  waits.sort((a, b) => a - b)
  const longWait = waits[Math.floor(waits.length * 0.95)] ?? 0
  const longestWait = waits.at(-1) ?? 0
  lines.push(
    `${matches} matches, ${witches} witches, ${skill}, seeds from ${firstSeed}`,
    `Bogbursts: ${percent(bursts.mean)} of witch-nights. Kept with two curses: ${percent(twoCurses.mean)} of kept harvests.`,
    `Average kept harvest ${harvest.mean.toFixed(2)}. Ten or more in one night: ${percent(bestHarvest.mean)} of witches.`,
    `Renown: average ${totals.mean.toFixed(1)}, winner ${winning.mean.toFixed(1)}, gap to second ${gap.mean.toFixed(1)}, first to last ${wide.mean.toFixed(1)}. Shared crowns ${percent(shared.mean)}.`,
    `Decisions per match ${decisions.mean.toFixed(0)}, draws ${draws.mean.toFixed(0)}, cards claimed per witch ${claims.mean.toFixed(1)}, hexes per match ${(hexed.count / matches).toFixed(1)}.`,
    `Moves by others between two of your own: 95 in 100 are ${longWait} or fewer, the longest was ${longestWait}.`,
    `Win rate by place on the first night: ${[...byPlace]
      .sort()
      .map(([place, tally]) => `${Number(place) + 1}: ${percent(tally.mean)}`)
      .join(', ')} (fair ${percent(1 / witches)})`,
    `Last place before the final night wins ${percent(lastAtDusk.mean)}.`,
    `Win rate by witch: ${[...byWitch]
      .map(([name, tally]) => `${name} ${percent(tally.mean)}`)
      .join(', ')}`,
    `Bogbursts by witch: ${[...burstByWitch]
      .map(
        ([name, tally]) =>
          `${name} ${percent(tally.sum / ((byWitch.get(name)?.count ?? 1) * 6))}`,
      )
      .join(', ')}`,
    `Renown per witch from: ${[...reasons]
      .map(([reason, sum]) => `${reason} ${(sum / seats).toFixed(1)}`)
      .join(', ')}`,
    '',
    'card, claimed when shown, owner win rate over fair, owner Renown over table mean',
    ...CARDS.map((card) => {
      const tally = owners.get(card.id) ?? new Tally()
      return {
        id: card.id,
        category: card.category,
        claimed: tally.count / Math.max(1, shown.get(card.id) ?? 0),
        lift: tally.mean * witches,
        margin: margins.get(card.id)?.mean ?? 0,
      }
    })
      .sort((a, b) => b.lift - a.lift)
      .map(
        (row) =>
          `${row.category.padEnd(8)} ${row.id.padEnd(32)} ${percent(row.claimed).padStart(6)}  x${row.lift.toFixed(2)}  ${row.margin >= 0 ? '+' : ''}${row.margin.toFixed(1)}`,
      ),
  )
  return lines.join('\n')
}

if (process.argv[1]?.endsWith('bogWitchBalance.ts')) {
  const [
    matches = '1000',
    witches = '4',
    skill = 'murky',
    first = '1',
    same = '',
    rules = '{}',
  ] = process.argv.slice(2)
  console.log(
    report(
      Number(matches),
      Number(witches),
      skill as Skill,
      Number(first),
      JSON.parse(rules) as Partial<Rules>,
      same
        ? (_, count) => Array.from({ length: count }, () => temperament(same))
        : castFor,
    ),
  )
}
