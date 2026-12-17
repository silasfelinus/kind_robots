import assert from 'node:assert/strict'
import {
  PAGODA_APPROACH,
  PAGODA_APPROACH_END,
  PAGODA_BELL_LOFT,
  PAGODA_CHECKPOINT,
  PAGODA_EAVES,
  PAGODA_TIERS,
  PAGODA_STEEPWELL,
  PAGODA_STEAM_TEST,
  PAGODA_STEEPING,
  STEEPWELL_ARENA,
} from '../arcade/games/savePlumberPagoda'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  TILE,
  WILDWATER_COURSE_CODES,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'
import { ventAtCol, waitForCork } from './savePlumberVentSlalomRoute'

const stage = parseStage(PAGODA_APPROACH)
assert.equal(optionalCourseAtNode('7-f'), PAGODA_STEEPWELL)
assert.ok(nodeBuilt(mapNode('7-f')))
assert.equal(stageNode('7-f')?.id, '7-f')
assert.ok(GEAR_COURSE_CODES.includes('7-f'))
assert.ok(WILDWATER_COURSE_CODES.includes('7-f'))
assert.deepEqual(
  stage.spawns
    .filter((s) => s.kind === 'steam-vent')
    .map((s) => s.col)
    .sort((a, b) => a - b),
  PAGODA_TIERS.flatMap((tier) => [tier.vent, ...tier.crossings]),
)
assert.equal(
  stage.spawns.find((s) => s.kind === 'checkpoint')?.col,
  PAGODA_CHECKPOINT,
)
assert.equal(
  stage.spawns.find((s) => s.kind === 'gear')?.col,
  PAGODA_EAVES.gear,
)

function crossTierAnnex(
  run: PlumberRun,
  tier: (typeof PAGODA_TIERS)[number],
) {
  const hearts = run.hearts
  for (const [index, col] of tier.crossings.entries()) {
    walkTo(run, col - 3.5)
    assert.equal(feetRow(run), tier.floor)
    waitForCork(run, col, 90)
    walkTo(run, col + 3.5)
    assert.equal(run.hearts, hearts, 'cross annex kettle without damage')
    const gap = tier.gaps[index]
    if (gap) {
      walkTo(run, gap.from - 1.5)
      assert.ok(jumpTo(run, gap.to + 2.5, tier.floor), 'jump roof gap')
      assert.equal(run.deaths, 0)
    }
  }
}

for (const tier of PAGODA_TIERS) {
  for (const gap of tier.gaps)
    for (let col = gap.from; col <= gap.to; col++)
      assert.equal(stage.solid[tier.floor * stage.cols + col], 0)
}

const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: PAGODA_APPROACH },
)
const start = run.tick
const hearts = run.hearts
for (const [index, tier] of PAGODA_TIERS.entries()) {
  if (index > 0) {
    walkTo(run, tier.from - 1.5)
    assert.ok(jumpTo(run, tier.from + 2.5, tier.floor), 'climb the next tier')
  }
  walkTo(run, tier.vent - 3.5)
  assert.equal(feetRow(run), tier.floor)
  waitForCork(run, tier.vent, 90)
  walkTo(run, tier.vent + 3.5)
  assert.equal(run.hearts, hearts, 'pass the kettle during its safe phase')
  assert.equal(run.deaths, 0)
  if (index === 3) {
    walkTo(run, PAGODA_EAVES.lower.from - 1.5)
    assert.ok(
      jumpTo(run, PAGODA_EAVES.lower.from + 1.5, PAGODA_EAVES.lower.row),
    )
    assert.ok(jumpTo(run, PAGODA_EAVES.gear + 0.5, PAGODA_EAVES.upper.row))
    assert.ok(run.gears.has('7-f'), 'take the Gear from the outside eaves')
    walkTo(run, PAGODA_EAVES.upper.to + 2.5)
    for (let i = 0; i < 40; i++) frame(run)
    assert.equal(feetRow(run), tier.floor)
  }
  if (index === 4) {
    const loft = PAGODA_BELL_LOFT
    walkTo(run, loft.ladder - 1.5)
    const tokens = run.tokens
    for (let i = 0; i < 120 && !run.climbing; i++) frame(run, ['right', 'up'])
    assert.ok(run.climbing, 'grab the bell loft rope')
    for (
      let i = 0;
      i < 240 && !(run.ground && feetRow(run) === loft.floor);
      i++
    )
      frame(run, ['up'])
    assert.equal(feetRow(run), loft.floor, 'climb the rope into the bell loft')
    walkTo(run, loft.heart + 0.5)
    assert.equal(feetRow(run), loft.floor)
    assert.ok(
      run.pickups.some(
        (p) =>
          p.kind === 'heart' &&
          p.taken &&
          Math.floor(p.x / TILE) === loft.heart,
      ),
      'take the loft heart before Sir Steepwell',
    )
    walkTo(run, loft.to + 2.5)
    for (let i = 0; i < 40; i++) frame(run)
    assert.equal(feetRow(run), tier.floor, 'drop out of the loft onto the tier')
    assert.ok(run.tokens >= tokens + loft.tokens.length, 'loft tokens')
    assert.equal(run.deaths, 0)
  }
  crossTierAnnex(run, tier)
}
assert.ok(
  run.checkpoints.find((cp) => Math.floor(cp.x / TILE) === PAGODA_CHECKPOINT)
    ?.reached,
  'third-tier checkpoint reached',
)
for (let i = 0; i < 600 && run.mode === 'play'; i++) frame(run, ['right'])
assert.equal(run.mode, 'clear')
assert.equal(run.deaths, 0)
assert.ok(run.hero.x >= (PAGODA_APPROACH_END - 1) * TILE)
console.log(
  `Pagoda approach: five steam tiers with annex kettles and roof gaps, checkpoint, eaves Gear, bell loft, ${((run.tick - start) / 60).toFixed(1)}s`,
)

function fromMap(heroine: number) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        {
          heroine,
          stage: CAMPAIGN.findIndex((course) => course.code === '7-3'),
          node: '7-f',
          score: 0,
          lives: 3,
          tokens: 0,
          done: ['7-1', '7-2', '7-3', '7-h'],
        },
      ],
    }),
  })
  const mode = () => run.mode as string
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && mode() !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && mode() !== 'play'; j++) frame(run)
  }
  assert.equal(mode(), 'play')
  assert.equal(run.stage.code, '7-f')
  assert.equal(run.boss?.name, 'Sir Steepwell')
  assert.ok(!nodeReachable('7-4', run.progress))
  return run
}

// Localized arena starts isolate both attack phases without injecting
// state transitions. The approach above is tested as a connected route.
const arenaStage = parseStage(PAGODA_STEEPWELL)
assert.equal(arenaStage.gate, STEEPWELL_ARENA.gate)
assert.equal(arenaStage.spawns.filter((s) => s.kind === 'boss').length, 1)
for (const hp of [3, 2]) {
  const fight = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: PAGODA_STEEPWELL },
  )
  fight.hero.x = (STEEPWELL_ARENA.gate + 5.5) * TILE
  fight.hero.y = STEEPWELL_ARENA.floor * TILE - HERO_TALL
  fight.hero.vx = fight.hero.vy = 0
  const boss = fight.boss!
  assert.equal(boss.name, 'Sir Steepwell')
  boss.hp = hp
  const state = () => boss.state as string
  for (let i = 0; i < 180 && state() !== 'tell'; i++) frame(fight)
  assert.equal(state(), 'tell')
  assert.equal(fight.steepwellBoiling, false)
  const before = boss.x
  for (let i = 0; i < 90 && state() !== 'burst'; i++) frame(fight)
  assert.equal(state(), 'burst')
  assert.equal(fight.steepwellBoiling, hp === 2)
  for (let i = 0; i < 300 && state() !== 'recover'; i++) {
    const dx = boss.x - fight.hero.x
    const jump = fight.ground && Math.abs(dx) < 85
    frame(fight, jump || fight.hero.vy < 0 ? ['a'] : [], jump ? ['a'] : [])
  }
  assert.equal(state(), 'recover')
  assert.ok(Math.abs(boss.x - before) > TILE, 'whistle precedes a real lunge')
  assert.equal(
    fight.steepwellBoiling,
    false,
    'steam stops in the strike window',
  )
  assert.equal(boss.timer, 180)
}
console.log(
  'Sir Steepwell: whistle, lunge, phase two boiling floor and recover window',
)

// Wildwater, "Steeping": the Wild Tap past the third tier's kettle turns the
// bay into a rising pot of tea whose floating cups are boats. Real input taps,
// boards the near cup, rides the tea up, hops to the far cup and takes the
// Pearl, far above any ordinary jump from the tier.
{
  const wild = PAGODA_APPROACH.wildwater!
  assert.equal(wild.name, 'Steeping')
  const tea = wild.steeping!
  const tier = PAGODA_TIERS[2]!
  const tile = (col: number, row: number) => stage.solid[row * stage.cols + col]
  assert.equal(tea.bottom, tier.floor - 1, 'the tea rises from the tier floor')
  assert.notEqual(tile(wild.tap.col, wild.tap.row), 0, 'tap on the tier')
  assert.ok(wild.tap.col > tier.vent + 3, 'tap stands clear of the kettle')
  for (let row = tea.top - 2; row <= tea.bottom; row++)
    for (let col = tea.from; col <= tea.to; col++)
      assert.equal(tile(col, row), 0, 'the tea bay is open air')
  assert.ok(
    tier.floor - wild.pearl.row >= 10,
    'the Pearl is far above an ordinary jump from the tier',
  )
  const far = PAGODA_STEEPING.cups[1]!
  assert.ok(wild.pearl.col >= far.col && wild.pearl.col < far.col + far.width)
}
for (const heroine of [0, 3]) {
  const wild = PAGODA_APPROACH.wildwater!
  const tea = wild.steeping!
  const [near, far] = PAGODA_STEEPING.cups
  const run = new PlumberRun(
    {
      rng: () => 0.5,
      sound: { play() {} },
      demo: false,
      hiScore: 0,
      resume: readPlumberFile({
        v: 3,
        active: 0,
        slots: [
          { heroine, stage: 0, node: '7-3', score: 0, lives: 3, tokens: 0 },
        ],
      }),
    },
    { customLevel: PAGODA_APPROACH },
  )
  // Localized start on the third tier, just past its kettle vent.
  run.hero.x = (PAGODA_TIERS[2]!.vent + 3.5) * TILE
  run.hero.y = wild.tap.row * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
  assert.equal(run.teaSurface(), null, 'no tea before the tap')
  walkTo(run, wild.tap.col + 0.5)
  assert.equal(feetRow(run), wild.tap.row)
  const start = run.tick
  frame(run, [], ['x'])
  assert.equal(run.wildwaterActive, true, `heroine ${heroine}: tap turned`)
  const cupDeck = (cup: { col: number }) => {
    const ride = (
      run as unknown as { riding: { kind: string; baseX: number } | null }
    ).riding
    return ride?.kind === 'cup' && ride.baseX === cup.col * TILE
  }
  // Board the near cup while it still floats low on the tea.
  const hop = (cup: { col: number; width: number }) => {
    const x = (cup.col + cup.width / 2) * TILE
    for (let i = 0; i < 120; i++) {
      const held: ('a' | 'left' | 'right')[] = ['a']
      const error = x - run.hero.x - run.hero.vx * 5
      if (error > 3) held.push('right')
      if (error < -3) held.push('left')
      frame(run, held, i === 0 ? ['a'] : [])
      if (i > 2 && run.ground) break
    }
    for (let i = 0; i < 6; i++) frame(run)
    return cupDeck(cup)
  }
  assert.ok(hop(near!), `heroine ${heroine}: board the near cup`)
  for (let i = 0; i < tea.rise && cupDeck(near!); i++) frame(run)
  assert.ok(cupDeck(near!), 'the cup carries her as the tea rises')
  assert.equal(run.teaSurface(), tea.top * TILE, 'the keep is full of tea')
  assert.equal(feetRow(run), tea.top, 'the cup floats her to the brim')
  assert.ok(!run.pearls.has('7-f'))
  hop(far!)
  for (let i = 0; i < 30 && run.wildwaterActive; i++) frame(run)
  assert.equal(run.wildwaterActive, false, 'the Pearl ends Steeping')
  assert.ok(run.pearls.has('7-f'), `heroine ${heroine}: Pearl taken`)
  assert.equal(run.teaSurface(), null, 'the tea drains on the Pearl')
  for (let i = 0; i < 180 && !run.ground; i++) frame(run)
  assert.equal(feetRow(run), PAGODA_TIERS[2]!.floor, 'drops back onto the tier')
  assert.equal(run.mode, 'play')
  assert.equal(run.deaths, 0)
  console.log(
    `Pagoda Keep Steeping, heroine ${heroine}: tap, cup boat up ${tea.bottom - tea.top + 1} rows of tea, Pearl in ${((run.tick - start) / 60).toFixed(2)} s of real input, zero deaths`,
  )
}

// Test, "steam-timed tiers": real input beats Sir Steepwell from the arena,
// he opens the east wall, and she climbs four kettle tiers to the goal, each
// vent passed only in its quiet spell, the top pair in their shared one.
{
  const test = PAGODA_STEAM_TEST
  const vents = arenaStage.spawns
    .filter((s) => s.kind === 'steam-vent' && s.col >= STEEPWELL_ARENA.end)
    .map((s) => s.col)
    .sort((a, b) => a - b)
  assert.deepEqual(
    vents,
    test.tiers.flatMap((tier) => tier.vents),
  )
  const goals = arenaStage.spawns.filter((s) => s.kind === 'goal')
  assert.deepEqual(
    goals.map((s) => s.col),
    [test.goal],
    'the only goal is past the steam Test',
  )
  const wall = STEEPWELL_ARENA.end - 1
  assert.notEqual(
    arenaStage.solid[(STEEPWELL_ARENA.floor - 1) * arenaStage.cols + wall],
    0,
    'the arena wall is shut before the fight',
  )
}
for (const heroine of [0, 3]) {
  const test = PAGODA_STEAM_TEST
  const run = fromMap(heroine)
  const courseStart = run.tick
  for (const [index, tier] of PAGODA_TIERS.entries()) {
    if (index > 0) {
      walkTo(run, tier.from - 1.5)
      assert.ok(jumpTo(run, tier.from + 2.5, tier.floor))
    }
    walkTo(run, tier.vent - 3.5)
    waitForCork(run, tier.vent, 90)
    walkTo(run, tier.vent + 3.5)
    crossTierAnnex(run, tier)
    assert.equal(run.deaths, 0)
  }
  assert.ok(run.checkpoints.some((cp) => cp.reached))
  walkTo(run, STEEPWELL_ARENA.gate + 5.5)
  assert.ok(run.locked, 'the arena locks only after entering')
  const boss = run.boss!
  const state = () => boss.state as string
  const fightStart = run.tick
  for (let hp = 3; hp > 0; hp--) {
    for (let i = 0; i < 400 && state() !== 'tell'; i++) frame(run)
    assert.equal(state(), 'tell', `heroine ${heroine}: whistle ${hp}`)
    for (let i = 0; i < 600 && state() !== 'recover'; i++) {
      const dx = boss.x - run.hero.x
      const jump = run.ground && Math.abs(dx) < 85
      frame(run, jump || run.hero.vy < 0 ? ['a'] : [], jump ? ['a'] : [])
    }
    assert.equal(state(), 'recover', `heroine ${heroine}: lunge ${hp} spent`)
    for (let i = 0; i < 40 && !run.ground; i++) frame(run)
    jumpTo(run, boss.x / TILE, STEEPWELL_ARENA.floor)
    for (let i = 0; i < 60 && boss.hp === hp; i++) frame(run)
    assert.equal(boss.hp, hp - 1, `heroine ${heroine}: strike ${hp} lands`)
  }
  for (let i = 0; i < 400 && !run.steepwellOpen; i++) frame(run)
  assert.ok(run.steepwellOpen, 'the beaten Sir Steepwell opens the east wall')
  assert.equal(run.boss, null)
  assert.equal(run.mode, 'play', 'his defeat no longer ends the stage')
  assert.equal(run.deaths, 0)
  const fight = (run.tick - fightStart) / 60
  const testStart = run.tick
  const hearts = run.hearts
  // Every kettle on a tier must stay quiet for the whole crossing.
  const waitQuiet = (cols: number[], window: number) => {
    const live = cols.map((c) => ventAtCol(run, c))
    for (let i = 0; i < 400; i++) {
      let quiet = true
      for (const vent of live)
        for (let k = 0; k <= window; k++)
          if (run.ventActiveAt(vent, run.tick + k) === 2) quiet = false
      if (quiet) return
      frame(run)
    }
    assert.fail(`vents ${cols.join('/')} never fell quiet together`)
  }
  for (const [index, tier] of test.tiers.entries()) {
    if (index > 0) {
      walkTo(run, tier.from - 1.5)
      assert.ok(
        jumpTo(run, tier.from + 1.5, tier.floor),
        `heroine ${heroine}: up onto steam tier ${index + 1}`,
      )
    }
    const first = tier.vents[0]!
    const last = tier.vents[tier.vents.length - 1]!
    walkTo(run, first - 2.5)
    assert.equal(feetRow(run), tier.floor)
    waitQuiet(tier.vents, 30 + (last - first) * 10)
    walkTo(run, last + 2.5)
    assert.equal(run.hearts, hearts, `heroine ${heroine}: tier ${index + 1}`)
  }
  for (let i = 0; i < 600 && run.mode === 'play'; i++) frame(run, ['right'])
  assert.equal(run.mode, 'clear', `heroine ${heroine}: the keep is cleared`)
  assert.equal(run.deaths, 0)
  const courseSeconds = (run.tick - courseStart) / 60
  for (let i = 0; i < 1200 && (run.mode as string) !== 'map'; i++) frame(run)
  assert.equal(run.mode, 'map')
  assert.ok(run.done.has('7-f'))
  assert.ok(nodeReachable('7-4', run.progress))
  console.log(`Pagoda Keep connected clear: ${courseSeconds.toFixed(2)} s`)
  console.log(
    `Pagoda Keep steam Test, heroine ${heroine}: Sir Steepwell beaten in ${fight.toFixed(2)} s, wall opens, ${test.tiers.length} kettle tiers to the goal in ${((run.tick - testStart) / 60).toFixed(2)} s of real input, zero deaths`,
  )
}
{
  // Ignoring the beat costs a heart: walk into the top pair while it steams.
  const top = PAGODA_STEAM_TEST.tiers[PAGODA_STEAM_TEST.tiers.length - 1]!
  const run = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: PAGODA_STEEPWELL },
  )
  run.hero.x = (top.from + 1.5) * TILE
  run.hero.y = top.floor * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  const near = ventAtCol(run, top.vents[0]!)
  for (let i = 0; i < 400 && run.ventActiveAt(near, run.tick + 30) !== 2; i++)
    frame(run)
  const hearts = run.hearts
  for (let i = 0; i < 120 && run.hearts === hearts; i++) frame(run, ['right'])
  assert.ok(run.hearts < hearts, 'an unwatched kettle scalds her')
  console.log('Pagoda Keep steam Test: walking in on the steam costs a heart')
}
