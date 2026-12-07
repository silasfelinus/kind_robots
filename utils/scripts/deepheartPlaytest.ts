/**
 * Deepheart playtest harness (Silas, 2026-12-07 PT: "we need to test out
 * different cpu playstyles and crew formats. And also, is it fun? Are there
 * interesting choices, so it isn't just buy the biggest gear and fight the
 * biggest monster you can take every turn.").
 *
 * Plays seeded head-to-head Versus matches between named playstyles on the
 * current content and reports win rates, how matches end, and how often a
 * player faces a real choice. A playstyle that only maximises ("biggest")
 * beating every other style means the rules offer no interesting choices.
 *
 *   npx tsx utils/scripts/deepheartPlaytest.ts [matchesPerPair]
 *
 * This is an analysis tool, not a pass/fail test.
 */
import {
  DEEPHEART_CURRENT_COMPETITIVE_RULES as rules,
  deckRenown,
  type DelveCommand,
  type DelveState,
} from '../deepheart/deckbuilding/competitiveDelve'
import {
  COMPETITIVE_FAMILIES,
  DELVE_MONSTERS,
  DELVE_TROPHIES,
  EXPANDED_DELVE_ROOMS,
} from '../deepheart/deckbuilding/delveCatalog'

type Bot = (
  state: DelveState,
  seat: string,
  legal: DelveCommand[],
) => DelveCommand

const family = (id: string) => COMPETITIVE_FAMILIES.find((f) => f.id === id)!
const trophyOf = (monster: string) =>
  DELVE_TROPHIES.find((t) => t.monster === monster)!
const roomOf = (id: string) => EXPANDED_DELVE_ROOMS.find((r) => r.id === id)!
const strengthOf = (state: DelveState, id: string) =>
  state.monsters.find((m) => m.id === id)?.hp ?? 0
const effectsOf = (id: string) => family(id).tiers?.[0]?.effects ?? []
const amount = (id: string, resource: string) =>
  effectsOf(id)
    .filter((e) => e.resource === resource)
    .reduce((sum, e) => sum + e.amount, 0)

let rng = 1
const random = () => {
  rng = (rng * 1103515245 + 12345) % 2147483648
  return rng / 2147483648
}
const best = (
  legal: DelveCommand[],
  type: string,
  score: (id: string) => number,
): DelveCommand | null => {
  const options = legal.filter(
    (a): a is { type: 'fight'; id: string } => a.type === type && 'id' in a,
  )
  if (!options.length) return null
  return options.reduce((top, a) => (score(a.id) > score(top.id) ? a : top))
}
const cpu: Bot = (state, seat, legal) =>
  rules.cpuChoice(rules.playerView(state, seat), legal)
const phase = (state: DelveState, seat: string) =>
  state.players.find((p) => p.id === seat)?.deck?.phase

/** Shared shell: draft and play phase use the house CPU; styles differ in fights and shopping. */
function style(
  fight: (state: DelveState, legal: DelveCommand[]) => DelveCommand | null,
  shop: (state: DelveState, legal: DelveCommand[]) => DelveCommand | null,
): Bot {
  return (state, seat, legal) => {
    if (state.draft || phase(state, seat) === 'play')
      return cpu(state, seat, legal)
    if (phase(state, seat) === 'fight')
      return fight(state, legal) ?? { type: 'advance' }
    return shop(state, legal) ?? { type: 'end' }
  }
}
const fightBiggest = (state: DelveState, legal: DelveCommand[]) =>
  best(legal, 'fight', (id) => strengthOf(state, id)) ??
  best(legal, 'room', (id) => roomOf(id).loot)
const buyPriciest = (_: DelveState, legal: DelveCommand[]) =>
  best(legal, 'evolve', () => 0) && legal.some((a) => a.type === 'buy')
    ? best(legal, 'buy', (id) => family(id).cost * 10 + amount(id, 'attack'))
    : (best(
        legal,
        'buy',
        (id) => family(id).cost * 10 + amount(id, 'attack'),
      ) ?? best(legal, 'evolve', () => 0))

const BOTS: Record<string, Bot> = {
  /** The house CPU (renown-weighted fights, card scoring). */
  cpu,
  /** Fight the strongest monster you can; buy the most expensive card. */
  biggest: style(fightBiggest, buyPriciest),
  /** Never fights; rooms and the market only. */
  buyer: style(
    (_, legal) => best(legal, 'room', (id) => roomOf(id).loot),
    buyPriciest,
  ),
  /** Builds draw/actions/gold for three rounds, then fights the biggest. */
  engine: style(
    (state, legal) =>
      state.round <= 3
        ? (best(legal, 'fight', (id) => trophyOf(id).renown) ??
          best(legal, 'room', (id) => roomOf(id).loot))
        : fightBiggest(state, legal),
    (state, legal) =>
      state.round <= 4
        ? best(
            legal,
            'buy',
            (id) =>
              amount(id, 'draw') * 3 +
              amount(id, 'actions') * 2 +
              amount(id, 'gold') * 2 +
              amount(id, 'buys') * 2,
          )
        : buyPriciest(state, legal),
  ),
  /** Keeps a thin deck: upgrades instead of buying cheap cards. */
  thin: style(
    fightBiggest,
    (_, legal) =>
      best(legal, 'evolve', () => 0) ??
      best(legal, 'buy', (id) => (family(id).cost >= 5 ? family(id).cost : -1)),
  ),
  /** Any legal move. */
  random: (state, seat, legal) =>
    state.draft
      ? cpu(state, seat, legal)
      : legal[Math.floor(random() * legal.length)]!,
}

interface Stats {
  wins: number
  games: number
  renown: number
}
interface Run {
  kingEndings: number
  roundCap: number
  bosses: Record<string, number>
  leadChanges: number
  margin: number
  fightChoices: number[]
  shopChoices: number[]
  rounds: number
}

function play(seed: number, names: string[], run: Run) {
  let state = rules.create({
    id: 'playtest-' + seed,
    game: rules.game,
    rulesVersion: rules.rulesVersion,
    contentVersion: rules.contentVersion,
    seed,
    seats: names.map((_, i) => ({
      id: i ? 'cpu-' + i : 'human',
      kind: i ? 'cpu' : 'human',
      ...(i ? {} : { userId: 1 }),
    })),
  } as never)
  let leader = ''
  let lastRound = 0
  while (!rules.terminalResult(state)) {
    const seat = rules.activeSeats(state)[0]!
    const legal = [...rules.legalActions(state, seat)]
    const p = phase(state, seat)
    if (!state.draft && p === 'fight')
      run.fightChoices.push(legal.filter((a) => a.type !== 'advance').length)
    if (!state.draft && p === 'buy')
      run.shopChoices.push(legal.filter((a) => a.type !== 'end').length)
    const index = seat === 'human' ? 0 : Number(seat.slice(4))
    const command = BOTS[names[index]!]!(state, seat, legal)
    state = rules.apply(state, seat, command)
    for (const monster of ['warden', 'brine', 'king'])
      if (command.type === 'fight' && 'id' in command && command.id === monster)
        run.bosses[monster] = (run.bosses[monster] ?? 0) + 1
    if (state.round !== lastRound) {
      lastRound = state.round
      const top = [...state.players].sort(
        (a, b) => deckRenown(b.deck) - deckRenown(a.deck),
      )[0]!
      if (leader && top.id !== leader) run.leadChanges++
      leader = top.id
    }
  }
  const result = rules.terminalResult(state)!
  if (state.finalBossDefeated) run.kingEndings++
  else run.roundCap++
  run.rounds += state.round
  run.margin += result.scores[0]!.score - (result.scores[1]?.score ?? 0)
  return result
}

const perPair = Number(process.argv[2] ?? 40)
const names = Object.keys(BOTS)
const table: Record<string, Record<string, number>> = {}
const totals: Record<string, Stats> = {}
const run: Run = {
  kingEndings: 0,
  roundCap: 0,
  bosses: {},
  leadChanges: 0,
  margin: 0,
  fightChoices: [],
  shopChoices: [],
  rounds: 0,
}
let matches = 0
for (const a of names) {
  table[a] = {}
  for (const b of names) {
    if (a === b) continue
    let wins = 0
    for (let i = 0; i < perPair; i++) {
      // Alternate seats so first-player advantage cancels out.
      const seats = i % 2 ? [b, a] : [a, b]
      const result = play(1000 + i * 31, seats, run)
      matches++
      const seatOf = (name: string) => (seats.indexOf(name) ? 'cpu-1' : 'human')
      const aWon = result.winners.includes(seatOf(a))
      if (aWon) wins += result.winners.length > 1 ? 0.5 : 1
      for (const name of [a, b]) {
        const entry = (totals[name] ??= { wins: 0, games: 0, renown: 0 })
        entry.games++
        entry.renown += result.scores.find((s) => s.id === seatOf(name))!.score
        if (result.winners.includes(seatOf(name)))
          entry.wins += result.winners.length > 1 ? 0.5 : 1
      }
    }
    table[a]![b] = wins / perPair
  }
}

const pct = (x: number) => Math.round(x * 100) + '%'
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / (xs.length || 1)
const share = (xs: number[], test: (x: number) => boolean) =>
  xs.filter(test).length / (xs.length || 1)
console.log(
  `Deepheart playtest: ${matches} two-seat matches, ${perPair} per pairing, content ${rules.contentVersion}\n`,
)
console.log('Win rate of row vs column (seats alternated):')
console.log(['        ', ...names.map((n) => n.padStart(8))].join(''))
for (const a of names)
  console.log(
    [
      a.padEnd(8),
      ...names.map((b) => (a === b ? '-' : pct(table[a]![b]!)).padStart(8)),
    ].join(''),
  )
console.log('\nOverall:')
for (const [name, s] of Object.entries(totals).sort(
  (x, y) => y[1].wins / y[1].games - x[1].wins / x[1].games,
))
  console.log(
    `  ${name.padEnd(8)} wins ${pct(s.wins / s.games).padStart(4)}  mean renown ${(s.renown / s.games).toFixed(1)}`,
  )
console.log('\nHow matches end:')
console.log(
  `  Hollow King falls ${pct(run.kingEndings / matches)}, round cap ${pct(run.roundCap / matches)}; mean rounds ${(run.rounds / matches).toFixed(1)}`,
)
console.log(
  `  Boss kills per match: warden ${((run.bosses.warden ?? 0) / matches).toFixed(2)}, brine ${((run.bosses.brine ?? 0) / matches).toFixed(2)}, king ${((run.bosses.king ?? 0) / matches).toFixed(2)}`,
)
console.log(
  `  Lead changes per match ${(run.leadChanges / matches).toFixed(2)}; mean winning margin ${(run.margin / matches).toFixed(1)} renown`,
)
console.log('\nChoices (options besides passing):')
console.log(
  `  Fight step: mean ${mean(run.fightChoices).toFixed(2)}; no option ${pct(share(run.fightChoices, (x) => x === 0))}, one ${pct(share(run.fightChoices, (x) => x === 1))}, two or more ${pct(share(run.fightChoices, (x) => x >= 2))}`,
)
console.log(
  `  Shop step: mean ${mean(run.shopChoices).toFixed(2)}; none ${pct(share(run.shopChoices, (x) => x === 0))}, one ${pct(share(run.shopChoices, (x) => x === 1))}, two or more ${pct(share(run.shopChoices, (x) => x >= 2))}`,
)
void DELVE_MONSTERS
