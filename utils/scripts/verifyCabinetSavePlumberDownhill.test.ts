// Save the Plumber 1-1 Rainy Courtyard Test (conductor save-the-plumber t-021,
// GEN2-WORLDS.md 1-1): "the downhill finish, with three pumpbugs speeding up
// toward her on the slope." A wet hill stands before the goal valve. Three
// pumpbugs wait on its crest until she reaches the hill, then charge down the
// climb at her one after another, gaining speed on the ramp. Played with real
// inputs: they wake staggered, accelerate, hurt her if she stands still, can be
// bopped, and a right-and-jump run over the hill reaches the goal.
import assert from 'node:assert/strict'
import {
  METER_RAIL,
  METER_WORKS_LENGTH,
  METER_WORKS_START,
  PUMP_TOWER_LENGTH,
  PUMP_TOWER_RAIL,
  PUMP_TOWER_START,
  RAINY_GARDEN_LENGTH,
  RAINY_GARDEN_START,
  SOLID_BELT_LEFT,
  SOLID_BELT_RIGHT,
  SOLID_BLOCK,
  SOLID_SLOPE_DOWN,
  SOLID_SLOPE_UP,
  TILE,
  WORLD_ONE,
} from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  createSavePlumberPreview,
} from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'
import { measureClearTime } from './reportSavePlumberClearTimes'

type Game = ReturnType<typeof createSavePlumberPreview>
type Rusher = Game['foes'][number] & { rush: { delay: number; speed: number } }

const options = () => ({
  rng: () => 0.37,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
})

function frame(
  game: Game,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const b of held) input.held[b] = true
  for (const b of pressed) input.pressed[b] = true
  game.update(input)
}

const def = WORLD_ONE.find((stage) => stage.code === '1-1')!
const rush = def.slopeRush!
assert.ok(rush, '1-1 authors the downhill-finish rush')
const solidAt = (game: Game, col: number, row: number) =>
  (game as unknown as { solid: Uint8Array }).solid[row * game.stage.cols + col]

function fresh(): { game: Game; rushers: Rusher[] } {
  const game = createSavePlumberPreview(options())
  game.loadStage(0)
  game.mode = 'play'
  assert.equal(game.stage.code, '1-1')
  const rushers = game.foes.filter((foe) => foe.rush) as Rusher[]
  // Only the hill matters here: drop the rest of the yard's foes.
  game.foes.splice(0, game.foes.length, ...rushers)
  return { game, rushers }
}

/** Stand her on the yard floor (feet on row 21) at `col`, facing right. */
function standAt(game: Game, col: number) {
  game.hero.x = col * TILE + TILE / 2
  game.hero.y = 21 * TILE - HERO_TALL
  game.hero.vx = game.hero.vy = 0
  game.ground = true
}

// The hill: a wet ramp up, a crest, a ramp down to the goal.
{
  const { game, rushers } = fresh()
  let up = 0
  let down = 0
  for (let col = rush.wake; col < game.stage.cols; col++)
    for (let row = 0; row < game.stage.rows; row++) {
      if (solidAt(game, col, row) === SOLID_SLOPE_UP) up++
      if (solidAt(game, col, row) === SOLID_SLOPE_DOWN) down++
    }
  assert.ok(up >= 6, `a climb of at least six ramp tiles (got ${up})`)
  assert.ok(down >= 6, `a downhill finish of at least six tiles (got ${down})`)
  assert.equal(rushers.length, 3, 'three pumpbugs wait on the crest')
  for (const foe of rushers) {
    assert.equal(foe.kind, 'pumpbug')
    assert.equal(foe.state, 'idle', 'they lie in wait')
    const col = Math.floor(foe.x / TILE)
    assert.ok(col >= rush.from && col <= rush.to, 'they spawn on the crest')
  }
}

// The garden expansion is on the normal route, after the gutter secret and
// before the intact rush. Replay from the actual start, not the hill fixture.
{
  const { game } = fresh()
  assert.equal(game.stage.cols, 322 + RAINY_GARDEN_LENGTH)
  assert.equal(rush.wake, 272 + RAINY_GARDEN_LENGTH)
  assert.ok(
    game.checkpoints.filter(
      (checkpoint) => checkpoint.x > RAINY_GARDEN_START * TILE,
    ).length >= 3,
    'three garden checkpoints',
  )
  const clear = measureClearTime(0)
  assert.ok(clear.cleared, 'the expanded main route clears')
  assert.equal(clear.deaths, 0, 'expert route clears without deaths')
  console.log(`Rainy Courtyard full route: ${clear.seconds}s`)
}

// Before she reaches the hill they stay put.
{
  const { game, rushers } = fresh()
  standAt(game, rush.wake - 14)
  const homes = rushers.map((foe) => foe.x)
  for (let i = 0; i < 240; i++) frame(game)
  rushers.forEach((foe, i) => {
    assert.equal(foe.state, 'idle', 'still waiting')
    assert.ok(Math.abs(foe.x - homes[i]!) < 0.5, 'still on the crest')
  })
}

// At the hill they wake one after another and speed up on the slope.
{
  const { game, rushers } = fresh()
  standAt(game, rush.wake + 1)
  const hearts = game.hearts
  const woke: number[] = []
  const peak = rushers.map(() => 0)
  const slopeSpeeds: number[][] = rushers.map(() => [])
  let hurtAt = -1
  for (let f = 0; f < 400; f++) {
    frame(game)
    rushers.forEach((foe, i) => {
      if (woke[i] === undefined && foe.state === 'walk') woke[i] = f
      const speed = Math.abs(foe.vx)
      peak[i] = Math.max(peak[i]!, speed)
      const col = Math.floor(foe.x / TILE)
      const onRamp =
        solidAt(game, col, Math.floor((foe.y - 1) / TILE)) === SOLID_SLOPE_UP ||
        solidAt(game, col, Math.floor((foe.y + 1) / TILE)) === SOLID_SLOPE_UP
      if (onRamp && foe.state === 'walk' && !foe.fade)
        slopeSpeeds[i]!.push(speed)
    })
    if (hurtAt < 0 && game.hearts < hearts) hurtAt = f
  }
  assert.equal(woke.length, 3, 'all three charge')
  assert.ok(woke[0]! < woke[1]! && woke[1]! < woke[2]!, 'one after another')
  assert.ok(woke[1]! - woke[0]! >= 20, 'with a readable gap between them')
  peak.forEach((value, i) =>
    assert.ok(value > 2.4, `rusher ${i} hits ${value.toFixed(2)} > 2.4 px/t`),
  )
  slopeSpeeds.forEach((speeds, i) => {
    assert.ok(speeds.length > 10, `rusher ${i} rides the ramp`)
    assert.ok(
      speeds[speeds.length - 1]! > speeds[0]! * 3,
      `rusher ${i} speeds up on the slope (${speeds[0]!.toFixed(2)} -> ${speeds[speeds.length - 1]!.toFixed(2)})`,
    )
  })
  rushers.forEach((foe) =>
    assert.ok(foe.dir === -1, 'they run downhill toward her'),
  )
  assert.ok(hurtAt >= 0, 'standing still at the foot of the hill gets her hit')
}

// A well-timed jump bops a rusher.
{
  const { game, rushers } = fresh()
  standAt(game, rush.wake + 2)
  const first = rushers[0]!
  const hearts = game.hearts
  // Jump as it closes to 64px and hold A for eight frames; any gap from
  // roughly 44px to 92px lands on it.
  let jumpedAt = -1
  for (let f = 0; f < 400 && !first.fade; f++) {
    const gap = first.x - game.hero.x
    if (jumpedAt < 0 && first.state === 'walk' && gap < 64 && game.ground) {
      jumpedAt = f
      frame(game, ['a'], ['a'])
    } else frame(game, jumpedAt >= 0 && f - jumpedAt < 8 ? ['a'] : [])
  }
  assert.ok(jumpedAt >= 0, 'she jumps at the oncoming rusher')
  assert.ok(first.fade > 0, 'the stomped rusher is spent')
  assert.equal(game.hearts, hearts, 'a clean bop costs no heart')
}

// Real-input run: hold right, hop each oncoming rusher, crest, run downhill.
{
  const { game, rushers } = fresh()
  standAt(game, rush.wake - 6)
  let hold = 0
  let crested = false
  for (let f = 0; f < 1500 && game.mode === 'play'; f++) {
    const live = rushers.filter(
      (foe) =>
        !foe.fade &&
        foe.state === 'walk' &&
        foe.x > game.hero.x &&
        foe.x - game.hero.x < 64,
    )
    const held: ArcadeButton[] = ['right']
    const pressed: ArcadeButton[] = []
    if (hold > 0) {
      held.push('a')
      hold--
    } else if (live.length && game.ground) {
      held.push('a')
      pressed.push('a')
      hold = 14
    }
    frame(game, held, pressed)
    if (game.hero.y + HERO_TALL <= 13 * TILE + 1 && game.ground) crested = true
  }
  assert.ok(crested, 'she tops the crest')
  assert.equal(game.mode, 'clear', 'the downhill finish reaches the goal valve')
  assert.ok(game.cleared.includes('1-1'))
}

console.log(
  'Save the Plumber 1-1 downhill finish: three crest pumpbugs wake in turn, accelerate down the wet slope, hurt, bop, and a real-input run crests the hill to the goal',
)

// Buried Meter: the final moving-step descent sits over an actual ramp,
// with three rivet rollers climbing toward the heroine from below.
{
  const game = createSavePlumberPreview(options())
  game.loadStage(2)
  game.mode = 'play'
  assert.equal(game.stage.code, '1-3')
  assert.equal(game.stage.cols, 420 + METER_WORKS_LENGTH)
  const decks = game.platforms
    .filter(
      (p) => p.kind === 'lift' && p.baseX > (340 + METER_WORKS_LENGTH) * TILE,
    )
    .sort((a, b) => a.baseX - b.baseX)
  assert.equal(decks.length, 3)
  assert.ok(decks[0]!.baseY < decks[1]!.baseY)
  assert.ok(decks[1]!.baseY < decks[2]!.baseY)
  for (const deck of decks) {
    assert.notEqual(game.platformAt(deck, 0).x, game.platformAt(deck, 70).x)
    for (let tick = 0; tick < 280; tick++) {
      const at = game.platformAt(deck, tick)
      for (
        let col = Math.floor(at.x / TILE);
        col < Math.ceil((at.x + deck.w) / TILE);
        col++
      )
        assert.equal(game.solidAt(col, at.y / TILE), 0)
    }
  }
  const rollers = game.foes
    .filter(
      (f) =>
        f.kind === 'rivet-roller' &&
        f.homeX > (350 + METER_WORKS_LENGTH) * TILE,
    )
    .sort((a, b) => a.homeX - b.homeX)
  assert.equal(rollers.length, 3)
  game.foes.splice(0, game.foes.length, ...rollers)
  game.hero.x = (349 + METER_WORKS_LENGTH) * TILE + TILE / 2
  game.hero.y = 14 * TILE - HERO_TALL
  game.hero.vx = game.hero.vy = 0
  game.ground = true
  const roller = rollers[0]!
  const home = roller.y
  for (let tick = 0; tick < 140 && roller.y > home - 16; tick++) frame(game)
  assert.ok(roller.x < roller.homeX, 'roller approaches from below')
  assert.ok(roller.y <= home - 16, 'roller climbs the downhill ramp')
}

// Replay the normal-route finish from the upper bank, with every authored
// lift and roller live. The predictive pilot supplies input frames only.
{
  const game = createSavePlumberPreview(options())
  game.loadStage(2)
  game.mode = 'play'
  game.hero.x = (347 + METER_WORKS_LENGTH) * TILE + TILE / 2
  game.hero.y = 14 * TILE - HERO_TALL
  game.hero.vx = game.hero.vy = 0
  game.ground = true
  const pilot = game as unknown as { pilotInput(): InputFrame }
  for (let tick = 0; tick < 2400 && game.mode === 'play'; tick++)
    game.update(pilot.pilotInput())
  assert.equal(
    game.mode,
    'clear',
    `meter descent x=${game.hero.x} y=${game.hero.y} deaths=${game.deaths}`,
  )
  assert.equal(game.deaths, 0)
}
console.log('Save the Plumber Buried Meter moving-step descent: OK')

// The expedition has distinct mandatory movement states, with the original
// final descent moved intact. Verify the new terrain and the full cold route.
{
  const game = createSavePlumberPreview(options())
  game.loadStage(2)
  game.mode = 'play'
  const start = METER_WORKS_START
  assert.equal(solidAt(game, start + 25, 14), SOLID_BELT_LEFT)
  assert.equal(solidAt(game, start + 70, 14), SOLID_BELT_RIGHT)
  assert.equal(solidAt(game, start + 36, 12), SOLID_BLOCK)
  assert.equal(solidAt(game, start + 228, 14), SOLID_SLOPE_DOWN)
  assert.equal(solidAt(game, start + 354, 18), SOLID_SLOPE_UP)
  assert.ok(
    game.checkpoints.filter(
      (checkpoint) =>
        checkpoint.x > start * TILE &&
        checkpoint.x < (start + METER_WORKS_LENGTH) * TILE,
    ).length >= 3,
  )

  assert.equal(game.stage.cols, 2220)
  const windCol = start + 825
  assert.equal(game.windAt(windCol * TILE + TILE / 2, 0), -0.9)
  assert.equal(game.windAt(windCol * TILE + TILE / 2, 150), 0)
  assert.equal(game.windAt((start + 860) * TILE, 0), 0)
  assert.equal(solidAt(game, start + 1042, 13), SOLID_SLOPE_UP)
  assert.equal(solidAt(game, start + 1222, 14), SOLID_SLOPE_DOWN)
  assert.equal(solidAt(game, start + 1428, 12), SOLID_BLOCK)
  assert.equal(solidAt(game, start + 1645, 18), SOLID_BELT_RIGHT)
  // Start at the governor threshold, observe the actual rail, then follow
  // the same predictive inputs as the campaign replay until it releases.
  game.hero.x = METER_RAIL.from * TILE + TILE / 2
  game.hero.y = 14 * TILE - HERO_TALL
  game.hero.vx = game.hero.vy = 0
  game.ground = true
  frame(game)
  assert.notEqual(game.scrollRail, null)
  const pilot = game as unknown as { pilotInput(): InputFrame }
  for (let tick = 0; tick < 3600 && game.scrollRail !== null; tick++)
    game.update(pilot.pilotInput())
  assert.equal(game.scrollRail, null)
  assert.ok(game.hero.x >= METER_RAIL.to * TILE)
  assert.equal(game.deaths, 0)

  const clear = measureClearTime(2)
  assert.ok(clear.cleared, 'the expedition and original descent clear')
  assert.equal(clear.deaths, 0, 'expert route clears without deaths')
  console.log(`Buried Meter expedition full route: ${clear.seconds}s`)
}

// Pump Tower: the approach changes elevation, mobility and camera pace
// before handing back to the original Madame Pressure arena.
{
  const game = createSavePlumberPreview(options())
  game.loadStage(3)
  game.mode = 'play'
  const start = PUMP_TOWER_START
  assert.equal(game.stage.cols, 406 + PUMP_TOWER_LENGTH)
  assert.equal(game.stage.gate, 374 + PUMP_TOWER_LENGTH)
  assert.ok(game.boss)
  assert.equal(solidAt(game, start + 40, 13), SOLID_SLOPE_UP)
  assert.equal(solidAt(game, start + 80, 10), SOLID_SLOPE_UP)
  assert.equal(solidAt(game, start + 225, 12), SOLID_BLOCK)
  assert.equal(solidAt(game, start + 225, 14), SOLID_BELT_LEFT)
  assert.notEqual(game.windAt((start + 425) * TILE, 0), 0)
  assert.equal(game.windAt((start + 425) * TILE, 150), 0)
  assert.ok(
    game.checkpoints.filter(
      (checkpoint) =>
        checkpoint.x > start * TILE &&
        checkpoint.x < (start + PUMP_TOWER_LENGTH) * TILE,
    ).length >= 4,
  )
  // The emergency exhaust rail starts and ends before the boss gate.
  game.hero.x = PUMP_TOWER_RAIL.from * TILE + TILE / 2
  game.hero.y = 14 * TILE - HERO_TALL
  game.hero.vx = game.hero.vy = 0
  game.ground = true
  frame(game)
  assert.notEqual(game.scrollRail, null)
  const pilot = game as unknown as { pilotInput(): InputFrame }
  for (let tick = 0; tick < 3600 && game.scrollRail !== null; tick++)
    game.update(pilot.pilotInput())
  assert.equal(game.scrollRail, null)
  assert.ok(game.hero.x >= PUMP_TOWER_RAIL.to * TILE)
  assert.equal(game.deaths, 0)

  const clear = measureClearTime(3)
  assert.ok(clear.cleared, 'the tower approach and three-phase boss clear')
  assert.equal(clear.deaths, 0, 'expert route clears without deaths')
  console.log(`Pump Tower full route: ${clear.seconds}s`)
}

// Isolate the real arena at phase thresholds; all valve operations below
// are actual wrench/projectile inputs, not writes to the relief sequence.
{
  const game = createSavePlumberPreview(options())
  game.loadStage(3)
  game.mode = 'play'
  const boss = game.boss!
  const gate = game.stage.gate!
  const stand = (offset: number) => {
    game.hero.x = (gate + offset) * TILE + TILE / 2
    game.hero.y = boss.floor - HERO_TALL
    game.hero.vx = game.hero.vy = 0
    game.ground = true
  }
  stand(8)
  frame(game)
  assert.ok(game.locked)
  boss.hp = 2
  boss.state = 'tell'
  boss.timer = 1
  frame(game)
  assert.equal(boss.state, 'burst')
  assert.ok(game.hero.vy < 0, 'floor jet launches the heroine')
  for (let tick = 0; tick < 24; tick++) frame(game)
  assert.ok(boss.y < boss.floor - 20, 'boss rides the float zone')

  // Enter the last phase: there is a local Storm refill and the shield
  // rejects ordinary wrench strikes. Shoot a wrong valve, then 1, 2, 3.
  boss.hp = 1
  boss.state = 'recover'
  boss.timer = 150
  game.power = null
  stand(4)
  frame(game)
  frame(game)
  assert.equal(game.power, 'bottled-storm')
  const shoot = (offset: number) => {
    stand(offset)
    game.gusts.length = 0
    frame(game, ['right'], ['x'])
    for (let tick = 0; tick < 22; tick++) frame(game)
  }
  shoot(11)
  assert.equal(game.pressureRelief, 0, 'wrong order stays locked')
  assert.equal(boss.hp, 1)
  shoot(4)
  assert.equal(game.pressureRelief, 1)
  shoot(11)
  assert.equal(game.pressureRelief, 2)
  shoot(18)
  assert.equal(game.pressureRelief, 3)
  assert.equal(boss.hp, 0)
  console.log('Madame Pressure float zone and ordered Storm relief: OK')
}
