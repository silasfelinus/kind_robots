import assert from 'node:assert/strict'
import {
  PAGODA_APPROACH,
  PAGODA_APPROACH_END,
  PAGODA_BELL_LOFT,
  PAGODA_CHECKPOINT,
  PAGODA_EAVES,
  PAGODA_TIERS,
  PAGODA_STEEPWELL,
  STEEPWELL_ARENA,
} from '../arcade/games/savePlumberPagoda'
import {
  TILE,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'
import { waitForCork } from './savePlumberVentSlalomRoute'

const stage = parseStage(PAGODA_APPROACH)
assert.equal(optionalCourseAtNode('7-f'), undefined)
assert.deepEqual(
  stage.spawns
    .filter((s) => s.kind === 'steam-vent')
    .map((s) => s.col)
    .sort((a, b) => a - b),
  PAGODA_TIERS.map((tier) => tier.vent),
)
assert.equal(
  stage.spawns.find((s) => s.kind === 'checkpoint')?.col,
  PAGODA_CHECKPOINT,
)
assert.equal(
  stage.spawns.find((s) => s.kind === 'gear')?.col,
  PAGODA_EAVES.gear,
)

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
  `Pagoda approach: five steam tiers, checkpoint, eaves Gear, bell loft, ${((run.tick - start) / 60).toFixed(1)}s`,
)

// Localized arena starts isolate both attack phases without injecting
// state transitions. The approach above is tested as a connected route.
const arenaStage = parseStage(PAGODA_STEEPWELL)
assert.equal(arenaStage.gate, STEEPWELL_ARENA.gate)
assert.equal(arenaStage.spawns.filter((s) => s.kind === 'boss').length, 1)
assert.equal(arenaStage.spawns.filter((s) => s.kind === 'goal').length, 0)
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
