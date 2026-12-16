import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createContext, runInContext } from 'node:vm'

type Tile = {
  id: number
  kind: string
  color?: number
  special?: string | null
  hp?: number
  ribbon?: boolean
} | null
type Goal = {
  type: string
  target: number
  progress: number
  color?: number
  special?: string
}
type State = {
  rows: number
  cols: number
  board: Tile[][]
  gloom: number[][]
  weather?: { kind: string; remaining: number; countdown: number } | null
  goals: Goal[]
  movesLeft: number
  score: number
  over: boolean
  won: boolean
  stats: Record<string, number>
}
type Phase = {
  created: Array<{ special: string }>
  cleared: unknown[]
  fired: Array<{ special: string }>
}
type Engine = {
  createLevelState: (def: unknown, opts?: unknown) => State
  findRuns: (s: State) => unknown[]
  findMove: (s: State) => number[][] | null
  canSwap: (s: State, a: number[], b: number[]) => boolean
  trySwap: (
    s: State,
    a: number[],
    b: number[],
  ) => { ok: boolean; phases: Phase[]; outcome?: string }
  useTool: (
    s: State,
    tool: string,
    a: number[],
    b?: number[],
  ) => { ok: boolean; phases: Phase[]; outcome?: string }
  bestMove: (s: State, limit?: number) => number[][] | null
  clone: <T>(v: T) => T
  finishBonus: (s: State) => { bonus: number; phases: Phase[] }
  starsFor: (s: State, t: number[]) => number
}
type LevelDef = {
  id: string
  goals: Goal[]
  moves: number
  stars: number[]
  finale: boolean
  rows: number
  cols: number
  mask: number[][] | null
  authored?: boolean
  startingSpecials?: Array<[number, number, string]>
}
type Levels = {
  REGIONS: Record<string, { tier: number; next?: string[]; ending?: string }>
  ROUTE_ORDER: string[]
  ENDINGS: Record<string, { id: string }>
  CHARACTERS: Array<{ id: string; perk: string }>
  STORY_BEATS: Record<string, Array<{ at: number }>>
  allLevels: () => string[]
  routeLevels: (r: unknown) => string[]
  lineKey: (r: unknown) => string
  parseLevelId: (id: string) => { region: string; n: number }
  buildLevel: (region: string, n: number) => LevelDef
}
type Slot = {
  levels: Record<string, { stars: number; best: number }>
  endings: string[]
  scrapbook: string[]
  achievements: Record<string, number>
  quests: {
    daily: Array<{ id: string; progress: number }>
    weekly: unknown[]
    dailyKey: string
  }
  sparkles: number
  boosters: Record<string, number>
  character: string
}
type Meta = {
  createSlot: (c: string, now?: number) => Slot
  refreshQuests: (s: Slot, d: Date) => boolean
  commitLevel: (
    s: Slot,
    r: unknown,
    l: Levels,
    now?: number,
  ) => { ending: string | null; secretEnding: boolean; achievements: unknown[] }
  exportSlot: (s: Slot) => string
  importSlot: (code: string) => Slot | null
  levelUnlocked: (s: Slot, l: Levels, id: string) => boolean
  chooseRoute: (s: Slot, l: Levels, id: string) => boolean
  scrapbookCatalog: (l: Levels) => unknown[]
  load: (storage: unknown) => {
    slots: unknown[]
    settings: Record<string, unknown>
  }
  ACHIEVEMENTS: unknown[]
  DAILY_POOL: unknown[]
  WEEKLY_POOL: unknown[]
}

function must<T>(value: T | null | undefined, label = 'value'): T {
  assert.ok(value !== undefined && value !== null, `${label} is missing`)
  return value as T
}

const root = new URL('../../', import.meta.url)
const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(path, root)), 'utf8')
const context = createContext({ console, btoa, atob }) as Record<
  string,
  unknown
>
const WORLD_IDS = [
  'paradise',
  'clanktown',
  'rosewood',
  'corsair',
  'sketchbook',
  'wildflower',
  'circus',
  'dustneon',
  'lagoon',
]
runInContext(read('public/hopeful-hues/worlds/registry.js'), context)
for (const world of WORLD_IDS)
  runInContext(read(`public/hopeful-hues/worlds/${world}.js`), context)
for (const file of ['engine', 'levels', 'meta', 'art'])
  runInContext(read(`public/hopeful-hues/${file}.js`), context)
const E = context.HopefulHuesEngine as Engine
const L = context.HopefulHuesLevels as Levels
runInContext(read('public/hopeful-hues/audio.js'), context)
const Audio = context.HopefulHuesAudio as {
  compose: (spec: Record<string, unknown>) => {
    progression: number[]
    melody: Array<number | null>
  }
}

const M = context.HopefulHuesMeta as Meta

// Silas, 2026-11-23 PT: nine hero-led worlds, each a long three-region road with
// its own jewels, blockers, story, quests, achievements and ending.
type WorldPack = {
  id: string
  hero: { id: string; perk: string }
  music: { timbre: string }
  jewels: Array<{ name: string; art: string }>
  regions: Array<{ id: string; beats: Array<{ at: number }> }>
  ending: { id: string }
  quests: { daily: unknown[]; weekly: unknown[] }
  achievements: Array<{ key: string }>
  prompts: Record<string, unknown>
}
const Worlds = context.HopefulHuesWorlds as { list: () => WorldPack[] }
const worlds = Worlds.list()
assert.equal(
  worlds.map((w) => w.id).join(),
  WORLD_IDS.join(),
  'nine worlds load in order',
)
assert.equal(new Set(worlds.map((w) => w.hero.id)).size, 9, 'nine heroes')
assert.equal(new Set(worlds.map((w) => w.hero.perk)).size, 9, 'nine perks')
assert.equal(
  new Set(worlds.map((w) => w.music.timbre)).size,
  9,
  'nine instruments',
)
assert.equal(
  new Set(worlds.flatMap((w) => w.jewels.map((j) => j.art))).size,
  54,
  'every world draws its own six jewels',
)
for (const w of worlds) {
  assert.equal(w.regions.length, 3, `${w.id} has three regions`)
  assert.equal(w.quests.daily.length, 3, `${w.id} daily quests`)
  assert.equal(w.quests.weekly.length, 2, `${w.id} weekly quests`)
  assert.equal(
    w.achievements.map((a) => a.key).join(','),
    'start,middle,ending,stars,signature',
    `${w.id} achievements`,
  )
  assert.ok(L.ENDINGS[w.ending.id], `${w.id} ending registered`)
  assert.ok(
    L.routeLevels(w.id).length >= 55,
    `${w.id} is a long road of at least 55 levels`,
  )
  assert.equal(L.routeLevels(w.hero.id).join(), L.routeLevels(w.id).join())
}
const themes = worlds.flatMap((w) =>
  [0, 1, 2].map((tier) => Audio.compose({ ...w.music, tier })),
)
assert.equal(new Set(themes.map((theme) => JSON.stringify(theme))).size, 27)
for (const theme of themes) {
  assert.equal(theme.progression.length, 4)
  assert.ok(theme.melody.length === 24 || theme.melody.length === 32)
  assert.ok(theme.melody.every((note) => note === null || note >= 0))
}
assert.notEqual(
  JSON.stringify(Audio.compose({ tag: 'title' })),
  JSON.stringify(Audio.compose({ tag: 'ending-everyone' })),
)
assert.equal(L.ROUTE_ORDER.length, 27)
const all = L.allLevels()
assert.equal(all.length, 495, 'nine worlds of 55 levels')
assert.equal(new Set(all).size, all.length)
assert.ok(L.ENDINGS.everyone, 'secret ending exists')
assert.equal(L.CHARACTERS.length, 9)

let authoredCount = 0
for (const id of all) {
  const { region, n } = L.parseLevelId(id)
  const def = L.buildLevel(region, n)
  assert.deepEqual(def, L.buildLevel(region, n), `${id} is deterministic`)
  assert.ok(def.goals.length >= 1, `${id} has a goal`)
  assert.ok(def.moves >= 10 && def.moves <= 50, `${id} moves ${def.moves}`)
  assert.ok(
    must(def.stars[1]) < must(def.stars[2]),
    `${id} star thresholds ascend`,
  )
  const state = E.createLevelState(def)
  assert.equal(E.findRuns(state).length, 0, `${id} starts without free matches`)
  assert.ok(E.findMove(state), `${id} starts with a legal move`)
  for (const goal of def.goals)
    assert.ok(goal.target > 0, `${id} ${goal.type} target`)
  if (def.authored) {
    authoredCount++
    assert.ok(def.startingSpecials?.length, `${id} has a designed special`)
    for (const [r, c, special] of def.startingSpecials || [])
      assert.equal(
        state.board[r]?.[c]?.special,
        special,
        `${id} special placement`,
      )
  }
  assert.equal(
    !!def.authored,
    n % 6 === 0 || def.finale,
    `${id} authored cadence`,
  )
}
assert.equal(authoredCount, 90, 'every sixth level and every world finale')
for (const w of worlds) {
  const finale = must(w.regions[2]).id
  assert.ok(L.buildLevel(finale, 19).finale, `${w.id} ends with a finale`)
}

// Special tiles: 4 in a line -> comb, 5 -> rainbow dye, L/T -> glitter bomb.
function craftedState(
  paint: Array<[number, number]>,
  swapTarget: [number, number],
) {
  const def = {
    id: 'craft',
    rows: 6,
    cols: 6,
    colors: 6,
    moves: 10,
    goals: [{ type: 'score', target: 99999 }],
    seed: 7,
  }
  const state = E.createLevelState(def)
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 6; c++)
      must(state.board[r])[c] = {
        id: 1000 + r * 6 + c,
        kind: 'gem',
        color: (r * 2 + c) % 5,
        special: null,
      }
  for (const [r, c] of paint) must(must(state.board[r])[c]).color = 5
  must(must(state.board[swapTarget[0]])[swapTarget[1]]).color = 5
  // Re-clone inside the engine's vm realm so deepStrictEqual compares
  // same-realm prototypes against later E.clone() snapshots.
  return E.clone(state)
}
const weatherBoard = craftedState(
  [
    [2, 0],
    [2, 1],
    [2, 3],
  ],
  [1, 2],
)
weatherBoard.weather = { kind: 'cloud', remaining: 2, countdown: 1 }
weatherBoard.gloom[0]![0] = 1
weatherBoard.goals = [{ type: 'score', target: 99999, progress: 0 }]
const locked = must(weatherBoard.board[0]?.[0])
locked.ribbon = true
assert.equal(E.canSwap(weatherBoard, [0, 0], [0, 1]), false)
const weatherBefore = E.clone(weatherBoard)
const weatherMove = E.trySwap(weatherBoard, [1, 2], [2, 2])
assert.ok(weatherMove.ok)
assert.equal(weatherBoard.weather?.remaining, 1)
assert.equal(weatherBoard.weather?.countdown, 3)
const weatherReplay = E.clone(weatherBefore)
E.trySwap(weatherReplay, [1, 2], [2, 2])
// E.clone() normalizes into the engine's vm realm; the fixture mixes in
// test-realm objects that would otherwise fail deepStrictEqual on prototype.
assert.deepEqual(
  weatherReplay,
  E.clone(weatherBoard),
  'weather and ribbon state replay exactly',
)
const weatherLevel = L.buildLevel(must(worlds[0]!.regions[1]).id, 18)
const weatherState = E.createLevelState(weatherLevel)
assert.equal(weatherState.weather?.kind, 'spread')
assert.ok(weatherState.board.flat().some((tile) => tile?.ribbon))
const toolState = craftedState(
  [
    [2, 0],
    [2, 1],
    [2, 3],
  ],
  [1, 2],
)
assert.ok(E.findMove(toolState), 'tool fixture starts on a playable board')
const beforeTools = E.clone(toolState)
assert.equal(E.useTool(toolState, 'brush', [0, 0]).ok, true)
assert.equal(toolState.board[0]?.[0]?.special, 'h')
assert.equal(toolState.movesLeft, beforeTools.movesLeft)
assert.equal(toolState.stats.toolsUsed, 1)
const afterBrush = E.clone(toolState)
assert.equal(E.useTool(toolState, 'brush', [0, 0]).ok, false)
assert.deepEqual(toolState, afterBrush, 'invalid tool leaves state unchanged')
assert.equal(E.useTool(toolState, 'swap', [0, 0], [5, 5]).ok, true)
assert.equal(E.useTool(toolState, 'wand', [1, 1]).ok, true)
assert.equal(toolState.movesLeft, beforeTools.movesLeft)
assert.equal(toolState.stats.toolsUsed, 3)
const replayTools = E.clone(beforeTools)
E.useTool(replayTools, 'brush', [0, 0])
E.useTool(replayTools, 'swap', [0, 0], [5, 5])
E.useTool(replayTools, 'wand', [1, 1])
assert.deepEqual(replayTools, toolState, 'tool actions replay exactly')
const ribbonTools = E.clone(beforeTools)
must(ribbonTools.board[0]?.[0]).ribbon = true
const beforeRibbonSwap = E.clone(ribbonTools)
assert.equal(E.useTool(ribbonTools, 'swap', [0, 0], [5, 5]).ok, false)
assert.deepEqual(
  ribbonTools,
  beforeRibbonSwap,
  'free swap respects ribbon locks',
)

const four = craftedState(
  [
    [2, 0],
    [2, 1],
    [2, 3],
  ],
  [1, 2],
)
four.goals = [{ type: 'special', special: 'comb', target: 1, progress: 0 }]
const fourResult = E.trySwap(four, [1, 2], [2, 2])
assert.equal(four.goals[0]?.progress, 1)
assert.equal(four.won, true)
const overflow = E.finishBonus(four)
assert.ok(overflow.bonus > 0)
assert.ok(overflow.phases.some((phase) => phase.fired.length > 0))
assert.equal(four.movesLeft, 0)
assert.equal(E.finishBonus(four).bonus, 0)
assert.ok(fourResult.ok)
assert.ok(
  ['h', 'v'].includes(fourResult.phases[0]?.created[0]?.special ?? ''),
  'four in a line makes a Rainbow Comb',
)
const five = craftedState(
  [
    [2, 0],
    [2, 1],
    [2, 3],
    [2, 4],
  ],
  [1, 2],
)
assert.equal(
  E.trySwap(five, [1, 2], [2, 2]).phases[0]?.created[0]?.special,
  'rainbow',
  'five makes a Rainbow Dye',
)
const ell = craftedState(
  [
    [2, 0],
    [2, 1],
    [3, 2],
    [4, 2],
  ],
  [1, 2],
)
assert.equal(
  E.trySwap(ell, [1, 2], [2, 2]).phases[0]?.created[0]?.special,
  'bomb',
  'an L makes a Glitter Bomb',
)

// An invalid swap costs nothing; the Back button restores exactly.
const level = E.createLevelState(L.buildLevel('salon', 5))
const before = E.clone(level)
let invalid: number[][] | null = null
for (let r = 0; r < level.rows && !invalid; r++)
  for (let c = 0; c + 1 < level.cols && !invalid; c++)
    if (!E.canSwap(level, [r, c], [r, c + 1]))
      invalid = [
        [r, c],
        [r, c + 1],
      ]
assert.ok(invalid)
assert.equal(E.trySwap(level, must(invalid![0]), must(invalid![1])).ok, false)
assert.deepEqual(level, before, 'an invalid swap leaves the board untouched')
const move = E.bestMove(level)!
const snapshot = E.clone(level)
E.trySwap(level, must(move[0]), must(move[1]))
assert.equal(level.movesLeft, snapshot.movesLeft - 1)
const replay = E.clone(snapshot)
const replayMove = E.trySwap(replay, must(move[0]), must(move[1]))
assert.ok(replayMove.ok)
assert.deepEqual(
  replay.board,
  level.board,
  'a restored snapshot replays deterministically, so Back is exact',
)

// Every level is winnable by a greedy one-move-lookahead player, at most with the +5 move gift.
let cleanWins = 0
const boosted: string[] = []
for (const id of all) {
  const { region, n } = L.parseLevelId(id)
  const def = L.buildLevel(region, n)
  const state = E.createLevelState(def)
  let boosts = 0
  for (let guard = 0; guard < 200 && !state.won; guard++) {
    if (state.over) {
      if (boosts >= 2) break
      boosts++
      state.over = false
      state.movesLeft += 5
    }
    const next = E.bestMove(state)
    assert.ok(next, `${id} always has a move`)
    E.trySwap(state, must(next![0]), must(next![1]))
  }
  assert.ok(state.won, `${id} must be winnable by the test player`)
  if (boosts) boosted.push(id)
  else cleanWins++
  E.finishBonus(state)
  assert.ok(E.starsFor(state, def.stars) >= 1)
}
assert.ok(
  cleanWins / all.length >= 0.9,
  `only ${cleanWins}/${all.length} levels won without gifts: ${boosted.join(', ')}`,
)

// Signature board mechanics (t-003/t-009): conveyor rows, portals and buddy dispensers.
{
  type Featured = State & {
    conveyors: Array<{ row: number; dir: number }>
    portals: Array<{ from: number; to: number }>
    dispensers: number[]
  }
  type FeaturePhase = Phase & {
    conveyor?: number[]
    board?: Tile[][]
    falls?: Array<{
      id: number
      c: number
      to: number
      spawn?: boolean
      portal?: boolean
    }>
  }
  // Engine objects come from the test's vm realm; compare them as plain JSON.
  const plainOf = (value: unknown) => JSON.parse(JSON.stringify(value))
  const regionsOf = (
    L as unknown as {
      REGIONS: Record<
        string,
        { tier: number; mechanic: string | null; world: string }
      >
    }
  ).REGIONS
  const byMechanic: Record<string, number> = {
    conveyor: 0,
    portal: 0,
    dispenser: 0,
  }
  const mechanicWorlds: Record<string, Set<string>> = {
    conveyor: new Set(),
    portal: new Set(),
    dispenser: new Set(),
  }
  for (const id of all) {
    const { region, n } = L.parseLevelId(id)
    const def = L.buildLevel(region, n) as LevelDef & {
      mechanic: string | null
    }
    const info = regionsOf[region]!
    if (info.tier === 0)
      assert.equal(def.mechanic, null, `${id}: first regions stay classic`)
    if (!def.mechanic) continue
    const state = E.createLevelState(def) as Featured
    const live =
      def.mechanic === 'conveyor'
        ? state.conveyors.length
        : def.mechanic === 'portal'
          ? state.portals.length
          : state.dispensers.length
    assert.ok(live > 0, `${id}: the engine accepts its ${def.mechanic}`)
    byMechanic[def.mechanic] = (byMechanic[def.mechanic] ?? 0) + 1
    mechanicWorlds[def.mechanic]!.add(info.world)
  }
  for (const [mechanic, count] of Object.entries(byMechanic)) {
    assert.ok(count >= 60, `${mechanic} appears on many levels (${count})`)
    assert.ok(mechanicWorlds[mechanic]!.size >= 5, `${mechanic} spans worlds`)
  }
  for (const region of Object.values(regionsOf))
    assert.equal(region.tier === 0, region.mechanic === null)

  function plain(extra: Record<string, unknown>) {
    return {
      id: 'feature-test',
      rows: 6,
      cols: 6,
      colors: 5,
      moves: 30,
      seed: 4242,
      goals: [{ type: 'score', target: 999999 }],
      ...extra,
    }
  }
  // Conveyor: after a move the belt row slides one cell to the right, wrapping.
  {
    const state = E.createLevelState(
      plain({ conveyors: [{ row: 5, dir: 1 }] }),
    ) as Featured
    assert.deepEqual(plainOf(state.conveyors), [{ row: 5, dir: 1 }])
    let slid = false
    for (let i = 0; i < 6 && !slid; i++) {
      const move = E.bestMove(state)!
      const result = E.trySwap(state, must(move[0]), must(move[1]))
      slid = (result.phases as FeaturePhase[]).some((phase) =>
        phase.conveyor?.includes(5),
      )
    }
    assert.ok(slid, 'a conveyor row slides after a move')
    // A leftward belt: the slide moves every tile on its row one cell left, wrapping.
    const belt = E.createLevelState(
      plain({ conveyors: [{ row: 0, dir: -1 }] }),
    ) as Featured
    const initial = belt.board[0]!.map((tile) => tile!.id)
    const beltMove = E.bestMove(belt)!
    const beltPhases = E.trySwap(belt, must(beltMove[0]), must(beltMove[1]))
      .phases as FeaturePhase[]
    const slideAt = beltPhases.findIndex((phase) => phase.conveyor)
    assert.ok(slideAt >= 0, 'the belt slid')
    // The row as it stood just before the slide (after the move's own cascade).
    const prior = beltPhases
      .slice(0, slideAt)
      .reverse()
      .find((phase) => phase.board)
    const rowBefore = prior ? prior.board![0]!.map((tile) => tile!.id) : initial
    const rowAfter = beltPhases[slideAt]!.board![0]!.map((tile) => tile!.id)
    assert.deepEqual(
      plainOf(rowAfter),
      plainOf(rowBefore.map((_, c) => rowBefore[(c + 1) % rowBefore.length])),
      'each tile on the belt moves one cell left',
    )
    assert.ok(belt.board.flat().every(Boolean), 'the board stays full')
    const rejected = E.createLevelState(
      plain({ conveyors: [{ row: 2, dir: 1 }], tangles: [[2, 3, 1]] }),
    ) as Featured
    assert.deepEqual(
      plainOf(rejected.conveyors),
      [],
      'a row with a knot cannot be a conveyor',
    )
  }
  // Portal: tiles leaving the bottom of column 0 drop in at the top of column 5.
  {
    const state = E.createLevelState(
      plain({ portals: [{ from: 0, to: 5 }] }),
    ) as Featured
    assert.deepEqual(plainOf(state.portals), [{ from: 0, to: 5 }])
    const fromColumn = new Set(state.board.map((row) => row[0]!.id))
    let through = false
    for (let i = 0; i < 25 && !through; i++) {
      const move = E.bestMove(state)!
      const result = E.trySwap(state, must(move[0]), must(move[1]))
      for (const phase of result.phases as FeaturePhase[])
        for (const fall of phase.falls ?? [])
          if (fall.portal) {
            through = true
            assert.equal(fall.c, 5, 'portal drops land in the exit column')
            assert.ok(
              fromColumn.has(fall.id) || fall.id > 36,
              'a portal drop came from column 0',
            )
          }
    }
    assert.ok(through, 'tiles pass through the portal')
    const chained = E.createLevelState(
      plain({
        portals: [
          { from: 0, to: 5 },
          { from: 5, to: 3 },
        ],
      }),
    ) as Featured
    assert.equal(chained.portals.length, 1, 'portals never chain')
  }
  // Dispensers: buddies arrive only down the dispenser column.
  {
    const state = E.createLevelState(
      plain({ dispensers: [2], goals: [{ type: 'buddy', target: 6 }] }),
    ) as Featured
    let spawned = 0
    for (let i = 0; i < 30 && !state.over; i++) {
      const move = E.bestMove(state)!
      const result = E.trySwap(state, must(move[0]), must(move[1]))
      for (const phase of result.phases as FeaturePhase[])
        for (const fall of phase.falls ?? []) {
          if (!fall.spawn || !phase.board) continue
          if (phase.board[fall.to]?.[fall.c]?.id !== fall.id) continue
          if (phase.board[fall.to]![fall.c]!.kind !== 'buddy') continue
          spawned++
          assert.equal(fall.c, 2, 'buddies come down the dispenser column')
        }
    }
    assert.ok(spawned > 0, 'the dispenser delivers buddies')
  }
}

// Saves, quests, progression, routes, endings and scrapbook.
const slot = M.createSlot('kate', Date.UTC(2026, 10, 23))
M.refreshQuests(slot, new Date(2026, 10, 23, 12))
const giftCount = slot.boosters.wand
M.refreshQuests(slot, new Date(2026, 10, 23, 18))
assert.equal(slot.boosters.wand, giftCount, 'daily gift is idempotent')
assert.equal(slot.quests.daily.length, 3)
assert.equal(slot.quests.weekly.length, 3)
const sameDay = M.createSlot('kate')
M.refreshQuests(sameDay, new Date(2026, 10, 23, 20))
assert.deepEqual(
  sameDay.quests.daily.map((q) => q.id),
  slot.quests.daily.map((q) => q.id),
  'daily quests are stable within a day',
)
assert.equal(
  M.refreshQuests(slot, new Date(2026, 10, 24, 9)),
  true,
  'daily quests refresh the next day',
)
assert.equal(
  slot.boosters.wand,
  (giftCount ?? 0) + 1,
  'next day gives a new tool',
)
assert.ok(M.DAILY_POOL.length >= 10 && M.WEEKLY_POOL.length >= 6)
assert.ok(M.ACHIEVEMENTS.length >= 30)
const fresh = M.createSlot('kate') as unknown as {
  tutorialDone: boolean
  tips: string[]
}
assert.equal(
  fresh.tutorialDone,
  false,
  'new saves start with the guided tutorial',
)
assert.equal(fresh.tips.length, 0, 'first-time tips start unseen')

assert.equal(M.levelUnlocked(slot, L, 'salon-1'), true)
assert.equal(M.levelUnlocked(slot, L, 'salon-2'), false)
for (const w of worlds)
  assert.equal(
    M.levelUnlocked(slot, L, must(w.regions[0]).id + '-1'),
    true,
    `${w.id} is open from the start`,
  )
const stats = {
  cleared: 30,
  combs: 1,
  bombs: 0,
  rainbows: 0,
  combos: 0,
  cascadesMax: 2,
  bigCascades: 0,
  gloomCleared: 0,
  tanglesCleared: 0,
  buddiesRescued: 0,
  undos: 1,
  colorsCleared: [5, 5, 5, 5, 5, 5],
}
M.commitLevel(
  slot,
  { levelId: 'salon-1', won: true, stars: 2, score: 5000, stats },
  L,
)
assert.equal(must(slot.levels['salon-1']).stars, 2)
assert.equal(M.levelUnlocked(slot, L, 'salon-2'), true)
assert.ok(slot.achievements['paradise-start'], 'world start achievement')
assert.equal(
  M.levelUnlocked(slot, L, 'carnival-1'),
  false,
  'later regions wait for the one before',
)
for (const w of worlds) {
  assert.ok(M.chooseRoute(slot, L, w.id))
  assert.equal(L.lineKey(slot), w.id, `switching to ${w.id}`)
  const [first, second, third] = w.regions.map((r) => r.id)
  for (const [rid, count] of [
    [first, 18],
    [second, 18],
    [third, 18],
  ] as const)
    for (let n = 1; n <= count; n++)
      slot.levels[rid + '-' + n] = { stars: 3, best: 1 }
  const report = M.commitLevel(
    slot,
    { levelId: third + '-19', won: true, stars: 3, score: 99999, stats },
    L,
  )
  assert.equal(report.ending, w.ending.id, `${w.id} ending reached`)
  assert.ok(slot.achievements[w.id + '-ending'], `${w.id} ending achievement`)
  assert.ok(slot.achievements[w.id + '-middle'], `${w.id} middle achievement`)
  if (w.id !== 'lagoon')
    assert.ok(!slot.endings.includes('everyone'), 'secret waits for all nine')
}
assert.ok(
  slot.endings.includes('everyone'),
  'every world ending reveals the secret ending',
)
assert.ok(slot.scrapbook.includes('ending:everyone'))
assert.ok(M.scrapbookCatalog(L).length >= 150)

const code = M.exportSlot(slot)
const restored = M.importSlot(code)
assert.ok(restored)
assert.equal(
  JSON.stringify(restored!.levels),
  JSON.stringify(slot.levels),
  'export/import round-trips a save',
)
assert.equal(M.importSlot('not a save'), null)
const memory: Record<string, string> = {}
const loaded = M.load({
  getItem: (k: string) => memory[k] ?? null,
  setItem: (k: string, v: string) => (memory[k] = v),
})
assert.equal(loaded.slots.length, 3, 'three save slots')
assert.equal(
  loaded.settings.backLimit,
  'unlimited',
  'Back is unlimited by default',
)

// Wiring into Kind Robots.
const html = read('public/hopeful-hues/index.html')
for (const file of ['engine', 'levels', 'meta', 'art', 'audio', 'app']) {
  assert.ok(html.includes(`./${file}.js`), `index loads ${file}.js`)
  assert.ok(
    existsSync(fileURLToPath(new URL(`public/hopeful-hues/${file}.js`, root))),
  )
}
assert.ok(
  read('pages/play/hopeful-hues.vue').includes(
    '/hopeful-hues/index.html?embedded=1',
  ),
)
assert.ok(
  read('content/channels/arcade/hopeful-hues.md').includes(
    'route: /play/hopeful-hues',
  ),
)
assert.ok(read('utils/projectPlacements.ts').includes("'hopeful-hues'"))
// Silas, 2026-11-22 PT: a front-end Play page with a home highlight and Play link, not an Arcade cabinet.
const tab = read('content/channels/arcade/hopeful-hues.md')
assert.ok(!/requiredRole/.test(tab), 'the Play tab is public')
for (const art of ['splash', 'tutorial', 'highlight', 'link-preview', 'icon']) {
  assert.ok(
    existsSync(
      fileURLToPath(new URL(`public/hopeful-hues/front/${art}.webp`, root)),
    ),
    `${art} art exists`,
  )
}
assert.ok(
  tab.includes('image: /images/channels/arcade/hopeful-hues.webp'),
  'Play link has art',
)
assert.ok(
  read('components/home/home-visitor-directory.vue').includes(
    "image: '/hopeful-hues/front/highlight.webp'",
  ),
  'home highlight entry with art',
)
assert.ok(
  read('utils/sharePreview.ts').includes(
    "image: '/hopeful-hues/front/link-preview.webp'",
  ),
  'share card',
)
assert.ok(
  !read('utils/adverts/posters.ts').includes('hopeful-hues'),
  'not an Arcade cabinet poster',
)
assert.ok(
  !existsSync(fileURLToPath(new URL('pages/admin/hopeful-hues.vue', root))),
  'no admin copy remains',
)

// Silas, 2026-11-23 PT: real art for the intro bits. Every hero, region, story beat and ending has a painted slot.
const artPack = JSON.parse(read('public/hopeful-hues/art-pack.json')) as {
  slots: Array<{ slot: string; path: string; request: string }>
  front: Array<{ committed: string; artJob: number }>
}
const slotNames = new Set(artPack.slots.map((entry) => entry.slot))
for (const c of L.CHARACTERS)
  assert.ok(slotNames.has('hero:' + c.id), `hero art slot ${c.id}`)
for (const r of L.ROUTE_ORDER)
  assert.ok(slotNames.has('region:' + r), `region art slot ${r}`)
for (const e of Object.keys(L.ENDINGS))
  assert.ok(slotNames.has('ending:' + e), `ending art slot ${e}`)
for (const r of L.ROUTE_ORDER) {
  for (const beat of L.STORY_BEATS[r] ?? []) {
    if (beat.at !== 1)
      assert.ok(
        slotNames.has(`story:${r}-${beat.at}`),
        `story art slot ${r}-${beat.at}`,
      )
  }
}
for (const entry of artPack.slots)
  assert.match(
    entry.path,
    /^\/images\/hopeful-hues\/(heroes|regions|story|endings|worlds|maps)\/[a-z0-9-]+\.webp$/,
  )
for (const entry of artPack.front) {
  assert.ok(
    existsSync(fileURLToPath(new URL('public' + entry.committed, root))),
    entry.committed,
  )
  assert.ok(entry.artJob > 0, `${entry.committed} traces to an ArtJob`)
}

// t-013 (Silas 2026-11-25 PT: painted must replace code-drawn art): every board tile of every world
// layers its painted image (conductor queue hopeful-hues-tile-<world>-<slot>) over the drawn SVG,
// falls back cleanly if the image is missing, and keeps the colorblind symbol on top.
{
  const Art = context.HopefulHuesArt as {
    TILE_ROOT: string
    gemSvg: (
      color: number,
      special: string | null,
      symbols: boolean,
      world: string,
    ) => string
    buddySvg: (world: string) => string
    tangleSvg: (hp: number, world: string) => string
    goalIconSvg: (goal: { type: string }, world: string) => string
  }
  assert.equal(Art.TILE_ROOT, '/images/hopeful-hues/tiles/')
  const painted = (markup: string, world: string, slot: string) => {
    assert.ok(
      markup.includes(`src="/images/hopeful-hues/tiles/${world}/${slot}.webp"`),
      `${world} ${slot} loads its painted tile`,
    )
    assert.ok(
      markup.includes('onerror="this.remove()"'),
      `${world} ${slot} falls back to SVG`,
    )
    assert.ok(
      markup.indexOf('<svg') < markup.indexOf('<img'),
      `${world} ${slot}: SVG under the paint`,
    )
  }
  for (const world of WORLD_IDS) {
    for (let color = 0; color < 6; color++) {
      const tile = Art.gemSvg(color, 'bomb', true, world)
      painted(tile, world, `jewel-${color}`)
      const over = tile.slice(tile.indexOf('class="over"'))
      assert.ok(
        over.includes('<text'),
        `${world} jewel ${color}: symbol above the paint`,
      )
      assert.ok(
        over.includes('stroke-dasharray'),
        `${world} jewel ${color}: special marking above the paint`,
      )
    }
    painted(Art.gemSvg(0, 'rainbow', true, world), world, 'rainbow')
    painted(Art.buddySvg(world), world, 'buddy')
    const knot = Art.tangleSvg(3, world)
    painted(knot, world, 'knot')
    assert.ok(
      knot.slice(knot.indexOf('class="over"')).includes('>3<'),
      `${world}: knot strength above the paint`,
    )
    painted(Art.goalIconSvg({ type: 'gloom' }, world), world, 'mist')
  }
  assert.ok(
    read('public/hopeful-hues/app.js').includes("mist.webp')"),
    'board Gloom uses the painted mist',
  )
  // Gloom washes over the tiles, so opaque painted tiles never hide it.
  assert.match(
    read('public/hopeful-hues/style.css'),
    /\.board \.gloom-layer \{\s*z-index: 1;/,
    'the Gloom layer sits above the tiles',
  )
}

const app = read('public/hopeful-hues/app.js')
for (const needle of [
  'runTutorial',
  'finishTutorial',
  'tutorialDone',
  'showTip(',
  'Replay tutorial',
  'tipFor(',
  'renderCharacters',
  'burst(',
  'themeStyle(',
  'worldKeyArt(',
  'heroArt(',
  'regionArt(',
  'beatArt(',
  'endingArt(',
  "classList.add('missing')",
  'undoMove',
  'hopeful-hues:open',
  'openScrapbook',
  'openQuests',
  'openAchievements',
  'openSettings',
  'switchWorld',
  'showEnding',
  'startMusic',
]) {
  assert.ok(app.includes(needle), `app wires ${needle}`)
}

console.log(
  `Hopeful Hues contract OK: ${all.length} levels, ${cleanWins} won without gifts, ${boosted.length} with the +5 gift.`,
)
