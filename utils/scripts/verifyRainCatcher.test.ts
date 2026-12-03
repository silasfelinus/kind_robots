import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import { create } from '../arcade/games/rainCatcher'
import {
  GREENHOUSE_UPGRADES,
  readGreenhouse,
} from '../arcade/rainCatcher/greenhouse'
import { emptyInput } from '../arcade/types'
import {
  onThunderBeat,
  spiritForWave,
  lateSpiritVolley,
  type Spirit,
} from '../arcade/rainCatcher/spirits'
import {
  friendlyWeather,
  rainWaveForLevel,
  weatherDrift,
  weatherForVolley,
  weatherSpeed,
} from '../arcade/rainCatcher/waves'
import type { RainWeather } from '../arcade/rainCatcher/waves'

type Falling = {
  tx: number
  x: number
  y: number
  vx: number
  vy: number
  hits: number
  hitCooldown: number
  kind: RainWeather
}
type Bloom = { x: number; y: number; t: number; petal?: boolean }
type TestGame = {
  beds: number[]
  ammo: number[]
  soaked: boolean[]
  iced: boolean[]
  shots: Array<{ x: number; y: number; vx: number; vy: number }>
  ready: number
  spirit: Spirit | null
  updateSpirit(): void
  terraceHeight(x: number): number
  tick: number
  netBed: number
  bloomRadius(bloom: Bloom): number
  sightX: number
  sightY: number
  barrels: number[]
  chain: number
  hail: Falling[]
  blooms: Bloom[]
  readonly lives: number
  readonly level: number
  readonly score: number
  readonly bonusBeds: number
  readonly over: boolean
  readonly menuOpen: boolean
  readonly save: unknown
  readonly scoreBoard: string | null
  mode: string
  partner: { x: number; y: number; held: number }
  medals: number[]
  dailyDate: string
  dailyBest: number
  setPlayers(count: number): void
  golden: number
  season: 1 | 2
  tourEnding: 'normal' | 'true' | null
  rainbowProgress: number
  colours: number[]
  clear: number
  fire(): void
  updateShots(): void
  makeHail(x: number, y: number, sprite?: boolean, kind?: RainWeather): Falling
  land(hail: Falling): void
  catchHail(hail: Falling, bloom: Bloom): void
  updateBlooms(): void
  updateHail(): void
  release(): void
  demoInput(): ReturnType<typeof emptyInput>
  volleyTimer: number
  toRelease: number
  banner: { text: string } | null
  waveClear(): void
  startWave(wave: number): void
  update(
    input: ReturnType<typeof emptyInput>,
    players?: ReturnType<typeof emptyInput>[],
  ): void
}

function gameFor(
  seed: number,
  demo = false,
  resume?: unknown,
  selectScreen = false,
  players = 1,
): TestGame {
  return create({
    rng: mulberry32(seed),
    sound: { play: () => undefined },
    demo,
    hiScore: 0,
    resume,
    selectScreen,
    players,
  }) as unknown as TestGame
}

{
  const game = gameFor(11)
  const initial = game.lives
  const rain = game.makeHail(54, 16, false, 'rain')
  rain.x = 54
  game.land(rain)
  assert.equal(game.beds[0], 3, 'rain grows a bed')
  for (let i = 0; i < 9; i++) {
    const next = game.makeHail(54, 16, false, 'rain')
    next.x = 54
    game.land(next)
  }
  assert.equal(game.beds[0], 5, 'fruit stage is capped at five')
  game.startWave(2)
  assert.equal(game.beds[0], 5, 'growth persists between waves')
  assert.ok(game.ammo[0]! > 10, 'fruit replenishes nearby umbrellas')
  for (let i = 0; i < 5; i++) {
    const hail = game.makeHail(54, 16)
    hail.x = 54
    game.land(hail)
  }
  assert.equal(game.beds[0], 0, 'hail knocks growth down one stage')
  assert.equal(game.lives, initial - 1)
}

{
  const game = gameFor(12)
  game.ammo[0] = 1
  for (let i = 0; i < 3; i++) {
    const rain = game.makeHail(138, 170, false, 'rain')
    rain.x = 138
    rain.y = 170
    game.catchHail(rain, { x: 138, y: 170, t: 18 })
  }
  assert.equal(game.barrels[0], 0, 'barrel empties at capacity')
  assert.equal(game.ammo[0], 6, 'full barrel refills launcher')
}

{
  const game = gameFor(13)
  const first = game.makeHail(120, 100)
  const second = game.makeHail(131, 100)
  first.x = 120
  first.y = 100
  second.x = 131
  second.y = 100
  game.hail.push(first, second)
  game.blooms.push({ x: 110, y: 100, t: 18 })
  for (let tick = 0; tick < 23; tick++) game.updateBlooms()
  assert.ok(game.chain >= 2, 'petal bloom catches neighbouring hail')
  assert.ok(game.score >= 75, 'petal cascade earns chain score')
}

{
  const game = gameFor(14)
  const snowball = game.makeHail(120, 80, false, 'snowball')
  game.catchHail(snowball, { x: 120, y: 80, t: 18 })
  assert.equal(snowball.hits, 1)
  assert.notEqual(snowball.vy, 0, 'one bloom does not destroy a snowball')
  snowball.hitCooldown = 0
  const secondBloom = { x: 125, y: 80, t: 18 }
  game.catchHail(snowball, secondBloom)
  assert.equal(snowball.vy, 0, 'a second bloom destroys the snowball')
}

{
  const game = gameFor(16)
  game.startWave(2)
  const sleet = game.makeHail(54, 210, false, 'sleet')
  sleet.x = 54
  sleet.y = 210
  game.hail.push(sleet)
  game.updateHail()
  assert.ok(sleet.vy === 0 && sleet.vx !== 0, 'sleet skids on landing')
  for (let tick = 0; tick < 25; tick++) game.updateHail()
  assert.ok(
    game.beds.some((stage) => stage < 2),
    'skidding sleet hits a bed',
  )
}

{
  const game = gameFor(17)
  game.startWave(3)
  const forecast = rainWaveForLevel(3)
  const index = Array.from({ length: forecast.hailCount }, (_, i) => i).find(
    (i) => weatherForVolley(forecast, i) === 'moth',
  )
  assert.notEqual(index, undefined, 'wave three includes a moth cluster')
  game.toRelease = forecast.hailCount - index!
  game.volleyTimer = 1
  game.release()
  assert.ok(
    game.hail.filter((hail) => hail.kind === 'moth').length >= 8,
    'one moth volley creates a clustered flock',
  )
}

{
  const game = gameFor(18)
  game.ready = 0
  game.sightX = 160
  game.sightY = 100
  const shot = emptyInput()
  shot.pressed.a = true
  const before = game.ammo[1]!
  game.update(shot)
  assert.equal(game.ammo[1], before - 1, 'A uses the middle launcher')
  assert.equal(game.shots.length, 1, 'player input fires an umbrella')
  for (let tick = 0; tick < 22; tick++) game.update(emptyInput())
  assert.ok(game.blooms.length > 0, 'umbrella arrives and blooms')
}

{
  const game = gameFor(21)
  game.startWave(3)
  for (let i = 0; i < 6; i++) {
    const rain = game.makeHail(100, 20, false, 'rain')
    rain.x = rain.tx
    game.land(rain)
  }
  game.waveClear()
  assert.equal(game.banner?.text, 'FIRST BLOOM CLEAR!')
  game.startWave(8)
  assert.equal(game.barrels.length, 3)
  for (let i = 0; i < 9; i++) {
    const rain = game.makeHail(100, 20, false, 'rain')
    game.catchHail(rain, { x: rain.tx, y: 180, t: 18 })
  }
  game.waveClear()
  assert.equal(game.banner?.text, 'FILL THE PADDIES CLEAR!')
}

function pilot(seed: number) {
  const game = gameFor(seed, true)
  for (let tick = 0; tick < 1000 && !game.over; tick++) {
    game.update(emptyInput())
  }
  return {
    wave: game.level,
    beds: game.beds.slice(),
    barrels: game.barrels.slice(),
    falling: game.hail.length,
    over: game.over,
    score: game.score,
  }
}
assert.deepEqual(pilot(15), pilot(15), 'seeded rain pilot is repeatable')
assert.equal(pilot(15).score, 0, 'attract mode cannot post a score')
for (const seed of [5, 15, 42]) {
  const game = gameFor(seed)
  let shots = 0
  for (let tick = 0; tick < 18_000 && game.level < 6 && !game.over; tick++) {
    const input = game.demoInput()
    if (input.pressed.a) shots++
    game.update(input)
  }
  assert.equal(
    game.level,
    6,
    `seed ${seed}: clear all five Orchard Hills waves`,
  )
  assert.ok(shots > 0 && game.score > 0, `seed ${seed}: active scoring run`)
}

{
  const game = gameFor(5)
  for (let tick = 0; tick < 18_000 && game.level < 6 && !game.over; tick++) {
    game.update(game.demoInput())
    if (game.level < 5) assert.equal(game.save, null)
  }
  const saved = {
    v: 1,
    wave: 6,
    score: game.score,
    beds: [...game.beds],
    bonusBeds: game.bonusBeds,
  }
  assert.ok(saved.bonusBeds > 0, 'the Orchard replay leaves a reserve bed')
  const reward = readGreenhouse(
    (game.save as { greenhouse: unknown }).greenhouse,
  )
  assert.ok(reward && reward.seeds >= 5, 'each cleared wave earns seeds')
  assert.deepEqual(reward.upgrades, [])
  const expected = {
    ...saved,
    greenhouse: reward,
    ...(game.golden ? { golden: game.golden } : {}),
    ...(game.medals.some(Boolean) ? { medals: game.medals } : {}),
  }
  assert.deepEqual(game.save, expected)
  game.beds[0] = 0
  game.waveClear()
  assert.deepEqual(
    game.save,
    expected,
    'inside a garden, keep its entry checkpoint',
  )

  const resumed = gameFor(5, false, saved, true)
  assert.equal(resumed.menuOpen, true)
  resumed.update(emptyInput())
  assert.equal(resumed.level, 1, 'weather waits for the resume decision')
  const select = emptyInput()
  select.pressed.a = true
  resumed.update(select)
  assert.equal(resumed.menuOpen, false)
  assert.equal(resumed.level, 6)
  assert.deepEqual(resumed.beds, saved.beds)
  assert.equal(resumed.bonusBeds, saved.bonusBeds)
  assert.equal(resumed.score, saved.score)
  assert.equal(resumed.barrels.length, 3)

  const restarted = gameFor(5, false, saved, true)
  const down = emptyInput()
  down.pressed.down = true
  restarted.update(down)
  restarted.update(select)
  assert.equal(restarted.level, 1)
  assert.equal(restarted.score, 0)
  assert.equal(restarted.save, null, 'new tour clears the old checkpoint')
  assert.equal(gameFor(5, false, saved).level, 6)
  assert.equal(gameFor(5, false, { ...saved, wave: 7 }, true).menuOpen, true)
  assert.equal(gameFor(5, true, saved, true).save, undefined)
}

{
  const played = gameFor(5, false, undefined, true)
  played.update(played.demoInput())
  for (
    let tick = 0;
    tick < 18_000 && !played.menuOpen && !played.over;
    tick++
  ) {
    played.update(played.demoInput())
  }
  assert.equal(played.level, 5, 'the Greenhouse sits before the next garden')
  assert.equal(played.menuOpen, true)
  const earned = readGreenhouse(
    (played.save as { greenhouse: unknown }).greenhouse,
  )
  assert.equal(earned?.harvest?.screen, 'greenhouse')
  assert.equal(earned?.harvest?.earned, earned?.seeds)

  const saved = {
    v: 1,
    wave: 6,
    score: 0,
    beds: [2, 5, 3, 4, 5, 2],
    bonusBeds: 0,
    greenhouse: {
      seeds: 8,
      upgrades: [],
      harvest: { screen: 'greenhouse', earned: 8 },
    },
  }
  const game = gameFor(7, false, saved, true)
  const select = emptyInput()
  select.pressed.a = true
  game.update(select)
  assert.equal(game.level, 5, 'resume the pending interlude')
  assert.equal(game.menuOpen, true)
  game.update(select)
  game.update(select)
  const purchase = game.save as typeof saved
  assert.equal(purchase.greenhouse.seeds, 3, 'buy once and save immediately')
  assert.deepEqual(purchase.greenhouse.upgrades, ['wide'])
  const back = emptyInput()
  back.pressed.b = true
  game.update(back)
  const atHarvest = game.save as typeof saved
  assert.equal(atHarvest.greenhouse.harvest.screen, 'harvest')
  assert.equal(purchase.greenhouse.harvest.screen, 'greenhouse')
  const reloaded = gameFor(7, false, atHarvest, true)
  reloaded.update(select)
  reloaded.update(select)
  assert.equal(reloaded.level, 6)
  assert.equal(reloaded.menuOpen, false)
  assert.equal((reloaded.save as typeof saved).greenhouse.harvest, undefined)
  assert.equal(reloaded.bloomRadius({ x: 10, y: 10, t: 21 }), 20)

  const upgraded = gameFor(7, false, {
    ...saved,
    greenhouse: { seeds: 0, upgrades: GREENHOUSE_UPGRADES.map(({ id }) => id) },
  })
  assert.deepEqual(upgraded.ammo, [14, 14, 14])
  upgraded.ready = 0
  upgraded.update(select)
  const shot = upgraded.shots[0]!
  assert.equal(Math.hypot(shot.vx, shot.vy), 6.5 * 1.25)
  assert.equal(upgraded.netBed, 0)
  const hit = () => {
    const hail = upgraded.makeHail(54, 10)
    hail.x = 54
    upgraded.land(hail)
  }
  hit()
  assert.equal(upgraded.netBed, -1)
  assert.equal(upgraded.beds[0], 2, 'net shields one hit')
  hit()
  assert.equal(upgraded.beds[0], 2, 'sunflower shields another hit')
  hit()
  assert.equal(upgraded.beds[0], 1, 'sunflower must recharge')
  upgraded.tick += 300
  hit()
  assert.equal(upgraded.beds[0], 1, 'sunflower recharges after five seconds')
  for (let i = 0; i < 2; i++) {
    const rain = upgraded.makeHail(70, 20, false, 'rain')
    upgraded.catchHail(rain, { x: 70, y: 180, t: 18 })
  }
  assert.equal(upgraded.barrels[0], 0, 'pump fills a barrel after two drops')
  assert.equal(upgraded.ammo[0], 16)
}

console.log(
  'Rain Catcher: bed growth, barrels, petal chains, snowballs and pilot',
)

{
  assert.equal(spiritForWave(5), 'nimbus')
  assert.equal(spiritForWave(10), 'drummer')
  assert.equal(spiritForWave(9), null)
  const nimbus = gameFor(23)
  nimbus.startWave(5)
  const spirit = nimbus.spirit!
  assert.equal(spirit.kind, 'nimbus')
  spirit.cooldown = 1
  nimbus.updateSpirit()
  assert.equal(nimbus.hail.length, 4)
  assert.ok(nimbus.hail.every((h) => h.kind === 'hail'))
  nimbus.hail = []
  spirit.volley = 3
  nimbus.updateSpirit()
  assert.equal(spirit.phase, 2)
  spirit.volley = 3
  nimbus.updateSpirit()
  assert.equal(spirit.phase, 3)
  spirit.cooldown = 1
  nimbus.updateSpirit()
  assert.ok(nimbus.hail.every((h) => h.kind === 'rain'))
  const tear = nimbus.hail[0]!
  tear.x = tear.tx
  nimbus.land(tear)
  assert.equal(spirit.watered, 1)
  nimbus.hail = []
  spirit.volley = 3
  nimbus.updateSpirit()
  assert.equal(nimbus.spirit, null)

  const drummer = gameFor(24)
  drummer.startWave(10)
  const drum = drummer.spirit!
  assert.equal(drum.kind, 'drummer')
  assert.ok(drummer.terraceHeight(266) > drummer.terraceHeight(54))
  drum.cooldown = 1
  drummer.updateSpirit()
  assert.equal(drum.lightning?.launcher, 0)
  drum.lightning!.ticks = 1
  drummer.blooms.push({ x: 22, y: 196, t: 18 })
  drummer.updateSpirit()
  assert.equal(drummer.soaked[0], false)
  drum.cooldown = 1
  drummer.updateSpirit()
  drum.lightning!.ticks = 1
  drummer.updateSpirit()
  assert.equal(drummer.soaked[1], true)
  drum.volley = 3
  drummer.updateSpirit()
  assert.equal(drum.phase, 2)
  drum.cooldown = 1
  drummer.updateSpirit()
  assert.equal(drummer.hail.length, 2)
  assert.ok(drummer.hail.every((h) => h.kind === 'snowball' && h.hits === 2))
  drummer.hail = []
  drum.volley = 3
  drummer.updateSpirit()
  assert.equal(drum.phase, 3)
  drum.ticks = 90
  assert.equal(onThunderBeat(drum), true)
  const before = drummer.score
  drummer.catchHail(drummer.makeHail(100, 80), { x: 100, y: 80, t: 18 })
  const onBeat = drummer.score - before
  drum.ticks = 45
  const off = drummer.score
  drummer.catchHail(drummer.makeHail(100, 80), { x: 100, y: 80, t: 18 })
  assert.equal(onBeat, 2 * (drummer.score - off))
}
console.log('Rain Catcher: Nimbus and Monsoon Drummer phase contracts')

{
  const gardens = new Set<string>()
  const kinds = new Set<RainWeather>()
  for (let wave = 11; wave <= 30; wave++) {
    const forecast = rainWaveForLevel(wave)
    gardens.add(forecast.garden)
    assert.equal(forecast.localWave, ((wave - 1) % 5) + 1)
    for (let i = 0; i < forecast.hailCount; i++)
      kinds.add(weatherForVolley(forecast, i))
  }
  assert.equal(gardens.size, 4)
  for (const kind of [
    'dust-devil',
    'ice-crow',
    'storm-kite',
    'sea-spray',
    'comet',
    'rainbow-sprite',
    'festival-kite',
  ] as const)
    assert.ok(kinds.has(kind), 'authored volley includes ' + kind)
  const desert = rainWaveForLevel(13)
  assert.equal(
    Array.from({ length: desert.hailCount }, (_, i) =>
      weatherForVolley(desert, i),
    ).filter((kind) => kind === 'rain').length,
    30,
  )
  assert.ok(friendlyWeather('festival-kite'))
  assert.ok(friendlyWeather('rainbow-sprite'))
  assert.ok(!friendlyWeather('storm-kite'))
  assert.ok(weatherSpeed('comet') > weatherSpeed('hail'))
  assert.notEqual(weatherDrift('dust-devil', 15), 0)
  const game = gameFor(37)
  game.startWave(25)
  const bedState = [...game.beds]
  const friendly = game.makeHail(54, 100, false, 'festival-kite')
  friendly.x = 54
  game.land(friendly)
  assert.deepEqual(game.beds, bedState)
  const bonus = game.makeHail(22, 100, false, 'rainbow-sprite')
  game.ammo[0] = 1
  game.catchHail(bonus, { x: 22, y: 100, t: 18 })
  assert.equal(game.ammo[0], 6)
}

{
  const late = [
    'dust-bunny',
    'frost-owl',
    'squall-whale',
    'great-storm',
  ] as const
  for (const [i, kind] of late.entries()) {
    const game = gameFor(40 + i)
    const wave = 15 + i * 5
    game.startWave(wave)
    const spirit = game.spirit!
    assert.equal(spiritForWave(wave), kind)
    assert.equal(spirit.kind, kind)
    for (const phase of [1, 2, 3] as const) {
      spirit.phase = phase
      spirit.volley = 0
      spirit.cooldown = 1
      game.hail = []
      game.updateSpirit()
      if (kind === 'frost-owl' && phase === 2) {
        assert.equal(spirit.lightning?.launcher, 0)
        spirit.lightning!.ticks = 1
        game.updateSpirit()
        assert.equal(game.iced[0], true)
        game.ready = 0
        game.sightX = 22
        game.sightY = 196
        const ammo = game.ammo[0]
        const thaw = emptyInput()
        thaw.pressed.a = true
        game.update(thaw)
        assert.equal(game.iced[0], false)
        assert.equal(game.ammo[0], ammo)
      } else
        assert.deepEqual(
          game.hail.map((h) => h.kind),
          lateSpiritVolley(kind, phase, 0).map((h) => h.kind),
        )
    }
  }
  console.log('Rain Catcher: four late gardens and twelve Spirit phases')
}

{
  // A special objective earns a single persistent can. A missed special
  // cannot open the secret garden; old v1 checkpoints still load.
  const game = gameFor(81)
  game.startWave(3)
  game.beds.fill(3)
  game.waveClear()
  assert.equal(game.golden, 1)
  game.startWave(5)
  game.waveClear()
  assert.equal((game.save as { golden: number }).golden, 1)
  const resumed = gameFor(81, false, game.save)
  assert.equal(resumed.golden, 1)
  assert.equal(resumed.level, 6)
}

{
  // Real fired umbrellas must arrive in order at the storm eye.
  const game = gameFor(82)
  game.startWave(30)
  game.spirit!.phase = 3
  game.spirit!.volley = 4
  game.sightX = 160
  game.sightY = 85
  game.colours[1] = 2
  game.fire()
  for (let i = 0; i < 60; i++) game.updateShots()
  assert.equal(game.rainbowProgress, 0, 'out of order colour does not advance')
  game.colours[1] = 0
  for (let colour = 0; colour < 6; colour++) {
    game.fire()
    for (let i = 0; i < 60; i++) game.updateShots()
    assert.equal(game.rainbowProgress, colour + 1)
  }
  game.updateSpirit()
  assert.equal(game.spirit, null)
  assert.equal(game.golden, 32)
  game.waveClear()
  for (let i = 0; i < 180; i++) game.update(emptyInput())
  assert.equal(game.tourEnding, 'normal')
  const save = game.save
  const credits = gameFor(82, false, save)
  assert.equal(credits.tourEnding, 'normal')
  const next = emptyInput()
  next.pressed.a = true
  credits.update(next)
  assert.equal(credits.season, 2)
  assert.equal(credits.level, 1)
  assert.equal(credits.golden, 0)
  assert.equal(gameFor(82, false, credits.save).season, 2)
}

{
  const game = gameFor(83)
  game.startWave(30)
  game.golden = 63
  game.waveClear()
  const unlocked = gameFor(83, false, game.save)
  assert.equal(unlocked.level, 31)
  assert.equal(unlocked.spirit, null)
  unlocked.waveClear()
  for (let i = 0; i < 180; i++) unlocked.update(emptyInput())
  assert.equal(unlocked.tourEnding, 'true')
  assert.equal(gameFor(83, false, unlocked.save).tourEnding, 'true')
}

// A continuous legal-input tour, with greenhouse decisions made through the
// public input frame. No wave skipping, save injection or engine-state edits.
function fullTour(seed: number) {
  const game = gameFor(seed, false, undefined, true)
  const visits = new Set<number>()
  const phases = new Set<string>()
  let ticks = 0
  while (ticks++ < 60 * 60 * 65 && !game.over && !game.tourEnding) {
    visits.add(game.level)
    if (game.spirit) phases.add(game.spirit.kind + ':' + game.spirit.phase)
    game.update(game.demoInput())
  }
  const report = {
    seed,
    ticks,
    level: game.level,
    ending: game.tourEnding,
    score: game.score,
    golden: game.golden,
    lives: game.lives,
    visits: [...visits],
    phases: [...phases],
  }
  console.log('Rain Catcher full-tour replay', report)
  return report
}
const full = fullTour(5)
assert.ok(full.ending, 'continuous campaign reaches credits')
for (let wave = 1; wave <= 30; wave++)
  assert.ok(full.visits.includes(wave), 'visited wave ' + wave)
assert.equal(full.phases.length, 18, 'all six Spirits and all phases')
assert.deepEqual(fullTour(5), full, 'full-tour replay is deterministic')

{
  const game = gameFor(7, false, undefined, false, 2)
  game.ready = 0
  game.sightX = 22
  game.partner.x = 298
  const left = emptyInput()
  const right = emptyInput()
  left.held.left = true
  right.held.right = true
  left.pressed.a = right.pressed.a = true
  const ammo = [...game.ammo]
  game.update(emptyInput(), [left, right])
  assert.ok(game.sightX < 22 && game.partner.x > 298)
  assert.equal(game.ammo[0], ammo[0]! - 1)
  assert.equal(game.ammo[2], ammo[2]! - 1)
  assert.equal(game.shots.length, 2)
  assert.equal(game.scoreBoard, null)
  game.setPlayers(1)
  const partnerX = game.partner.x
  game.update(emptyInput(), [left, right])
  assert.equal(game.partner.x, partnerX)
}

{
  const down = emptyInput()
  down.pressed.down = true
  const select = emptyInput()
  select.pressed.a = true
  const classic = gameFor(19, false, undefined, true)
  classic.update(down)
  classic.update(select)
  assert.equal(classic.mode, 'classic')
  assert.equal(classic.scoreBoard, 'rain-catcher')
  classic.startWave(31)
  assert.equal(classic.spirit, null)
  assert.equal(classic.save, null)
  // Legal no-input probe must terminate rather than enter campaign credits.
  for (let i = 0; i < 60 * 60 * 10 && !classic.over; i++)
    classic.update(emptyInput())
  assert.ok(classic.over, 'classic storm terminates on lost beds')
  function daily(seed: number, resume?: unknown) {
    const game = gameFor(seed, false, resume, true)
    game.update(down)
    game.update(down)
    game.update(select)
    return game
  }
  const a = daily(3)
  const b = daily(99)
  assert.equal(a.mode, 'daily')
  assert.equal(a.scoreBoard, null)
  assert.ok(a.dailyDate)
  for (let i = 0; i < 3000; i++) {
    a.update(a.demoInput())
    b.update(b.demoInput())
  }
  assert.deepEqual(
    [a.score, a.level, a.beds, a.hail],
    [b.score, b.level, b.beds, b.hail],
    'date seed independent of cabinet rng',
  )
  const repeat = daily(3, a.save)
  assert.notEqual(repeat.mode, 'daily', 'one daily attempt across reload')
  assert.ok(repeat.menuOpen)
}

{
  const game = gameFor(99)
  game.startWave(5)
  game.beds.fill(5)
  game.waveClear()
  assert.ok(game.medals[0]! & 1)
  assert.ok(game.medals[0]! & 4)
  assert.deepEqual(gameFor(99, false, game.save).medals, game.medals)
}
console.log(
  'Rain Catcher: independent two-seat sights, Classic Storm, daily determinism and persistent medals',
)
