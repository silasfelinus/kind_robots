import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse as parseYaml } from 'yaml'
import { channelTabsToCards } from '@/stores/helpers/channelCards'
import {
  filterChannelsByRole,
  resolveChannels,
  type ChannelContentItem,
} from '@/stores/helpers/channelContent'
import { evaluateNavigationRouteAccess } from '@/stores/helpers/navigationRouteAccess'
import { navigationDestinations } from '@/utils/channelTabGroups'
import { MouseFilter, limitTurn } from '../bhopRing/look'
import {
  ASSISTS,
  ASSIST_KINDS,
  MAX_ORBS,
  SPEED_UP,
  type AssistKind,
} from '../bhopRing/assists'
import {
  ENEMIES,
  ENEMY_KINDS,
  GATE_RADII,
  createEnemies,
  findHit,
  setOffBlast,
  stepEnemies,
  type EnemyKind,
} from '../bhopRing/enemies'
import {
  MOVE,
  TICK,
  newBody,
  speedOf,
  stepMovement,
  type MoveInput,
} from '../bhopRing/movement'
import { seededRandom } from '../bhopRing/random'
import {
  BhopRun,
  LARGEST_ARENA,
  arenaRadius,
  draftFor,
  readRunSave,
  scoreRound,
} from '../bhopRing/run'
import { pushOut } from '../bhopRing/walls'
import { buildBhopReview } from '../bhopRing/review'

const input = (patch: Partial<MoveInput> = {}): MoveInput => ({
  forward: 1,
  side: 0,
  yaw: 0,
  turn: 0,
  jump: false,
  assist: false,
  ...patch,
})

function travel(seconds: number, make: (tick: number) => MoveInput) {
  const body = newBody(0, 0)
  for (let tick = 0; tick < seconds / TICK; tick++)
    stepMovement(body, make(tick))
  return body
}

const running = travel(3, () => input())
assert.ok(speedOf(running) <= MOVE.groundSpeed + 0.01)
assert.ok(speedOf(running) > MOVE.groundSpeed * 0.8)
assert.ok(running.z < 0, 'yaw 0 runs along -z')

const hopping = travel(5, () => input({ jump: true }))
assert.ok(
  speedOf(hopping) < MOVE.groundSpeed + 1.5,
  'hopping in a straight line is not free speed',
)

const recovered = travel(1.5, () => input({ jump: true }))
assert.ok(
  speedOf(recovered) > MOVE.groundSpeed * 0.9,
  'hopping forward from a stop gets back to running speed',
)

const weave = (tick: number, assist: boolean): MoveInput => {
  const time = tick * TICK
  const yaw = Math.sin(time * 5) * 0.6
  const turn = yaw - Math.sin((time - TICK) * 5) * 0.6
  const side = assist ? 0 : turn > 0 ? -1 : 1
  return input({ jump: true, yaw, turn, side, assist })
}
const strafing = travel(6, (tick) => weave(tick, false))
assert.ok(speedOf(strafing) > 35, `strafing gains speed: ${speedOf(strafing)}`)
const speeding = travel(40, (tick) => weave(tick, false))
assert.ok(speedOf(speeding) > 90, `no speed limit: ${speedOf(speeding)}`)
const assisted = travel(6, (tick) => weave(tick, true))
assert.ok(Math.abs(speedOf(assisted) - speedOf(strafing)) < 2)
const landed = travel(8, (tick) =>
  tick < 6 / TICK ? weave(tick, false) : input(),
)
assert.ok(
  speedOf(landed) < MOVE.groundSpeed + 1,
  'staying on the ground loses the speed',
)

for (let seed = 0; seed < 200; seed++)
  for (let round = 1; round < 12; round++) {
    const hand = draftFor(seed, round)
    assert.equal(new Set(hand).size, 3)
    assert.deepEqual(hand, draftFor(seed, round))
  }

const bot = (run: BhopRun, tick: number) => {
  const { x, z } = run.stop
  const home = Math.atan2(run.body.x - x, run.body.z - z)
  const clear = (turn: number) => {
    for (let ahead = 2; ahead < 34; ahead += 2) {
      const at = {
        x: run.body.x - Math.sin(home + turn) * ahead,
        z: run.body.z - Math.cos(home + turn) * ahead,
      }
      if (run.world.walls.some((wall) => pushOut(wall, at, 1.5))) return false
    }
    return true
  }
  const around = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6].find(clear) ?? 0
  return input({
    ...weave(tick, true),
    yaw: home + Math.sin(tick * TICK * 5) * 0.5 + around,
  })
}
const first = new BhopRun(7)
assert.equal(first.step(input()).length, 0, 'nothing moves before begin()')
first.begin()
for (let tick = 0; tick < 90 / TICK && first.phase === 'running'; tick++)
  first.step(bot(first, tick))
assert.equal(first.phase, 'draft')
assert.ok(first.result!.seconds < 50)
const outsider = ENEMY_KINDS.find((kind) => !first.offers.includes(kind))!
assert.equal(first.pick(outsider), false, 'only offered enemies can be drafted')
const drafted = first.save()!
assert.ok(drafted.drafting)
const resumed = new BhopRun(drafted.seed, readRunSave(drafted)!)
assert.deepEqual(resumed.offers, first.offers)
assert.ok(resumed.pick(resumed.offers[0]!))
assert.equal(resumed.round, 2)
assert.deepEqual(resumed.roster, [first.offers[0]])
assert.equal(resumed.world.enemies.length, ENEMIES[first.offers[0]!].pack)

for (const kind of ENEMY_KINDS) {
  const outcome = [false, false]
  for (let seed = 0; seed < 25; seed++) {
    const run = new BhopRun(seed, {
      version: 2,
      seed,
      round: 2,
      score: 0,
      roster: [kind],
      assists: [],
      drafting: false,
    })
    run.begin()
    for (let tick = 0; tick < 90 / TICK && run.phase === 'running'; tick++)
      run.step(bot(run, tick))
    if (run.phase === 'draft') outcome[0] = true
    if (run.phase === 'over') outcome[1] = true
  }
  assert.ok(outcome[0], `${kind} can be beaten by simple hopping`)

  if (kind === 'gate') continue
  const flies = kind === 'ray'
  const world = createEnemies([kind], 2, 90, seededRandom(3))
  const home = world.enemies[0]!
  const target =
    kind === 'spinner' ? newBody(0, 20) : newBody(home.x, home.z + 20)
  let touched = false
  for (let tick = 0; tick < 60 / TICK && !touched; tick++) {
    stepEnemies(world, target, Math.PI, seededRandom(tick))
    if (['magnet', 'sweeper', 'minelayer', 'mason', 'slug'].includes(kind)) {
      const danger =
        world.hazards.find(
          (entry) => entry.kind === 'mine' && entry.life < 20,
        ) ?? world.enemies[0]!
      target.x = danger.x
      target.z = danger.z
    }
    if (flies) target.y = 8
    if (kind === 'fence') {
      target.x = home.x
      target.z = home.z
    }
    touched = findHit(world, target) !== null
  }
  assert.ok(touched, `${kind} can hurt a player who stands still`)
}

/** A round with these picks, already past the safe first second. */
const inRound = (roster: EnemyKind[], assists: AssistKind[] = []) => {
  const run = new BhopRun(5, {
    version: 2,
    seed: 5,
    round: Math.max(3, roster.length + 1),
    score: 0,
    roster,
    assists,
    drafting: false,
  })
  run.begin()
  return run
}

const walled = inRound([])
walled.world.walls.push({
  id: 900,
  owner: 0,
  x: 0,
  z: 40,
  angle: 0,
  half: 8,
  thick: 0.6,
  height: 3.2,
  rise: 1,
  life: 60,
})
Object.assign(walled.body, { x: 0, z: 60, vx: 0, vz: -30 })
const bumps: string[] = []
for (let tick = 0; tick < 2 / TICK; tick++)
  bumps.push(...walled.step(input({ jump: true })))
assert.ok(walled.body.z > 40, 'a wall stops the player')
assert.ok(bumps.includes('bump'))
assert.equal(walled.phase, 'running', 'a wall never ends the run')
Object.assign(walled.body, { z: 45, y: 5, vy: 3, vz: -30, grounded: false })
for (let tick = 0; tick < 0.4 / TICK; tick++) walled.step(input())
assert.ok(walled.body.z < 40, 'a high enough jump clears a wall')

for (const speed of [90, 300, 900]) {
  const fast = inRound([])
  fast.world.walls.push({
    id: 901,
    owner: 0,
    x: 0,
    z: 100.3,
    angle: 0,
    half: 30,
    thick: 0.6,
    height: 9,
    rise: 1,
    life: 60,
  })
  Object.assign(fast.body, { x: 0, z: 130, y: 0, vx: 0, vz: -speed })
  for (let tick = 0; tick < 0.6 / TICK; tick++)
    fast.step(input({ forward: 0, jump: true }))
  assert.ok(fast.body.z > 100, `a wall stops a runner at ${speed} speed`)

  const crash = inRound(['hound'])
  for (let tick = 0; tick < 1.1 / TICK; tick++) crash.step(input())
  const [hound] = crash.world.enemies
  crash.world.enemies = [hound!]
  Object.assign(hound!, { x: 0, z: 200, vx: 0, vz: 0 })
  Object.assign(crash.body, { x: 0, z: 203.3, y: 0, vx: 0, vz: -speed })
  for (let tick = 0; tick < 6 && crash.phase === 'running'; tick++)
    crash.step(input({ forward: 0, jump: true }))
  assert.equal(crash.phase, 'over', `nobody skips an enemy at ${speed} speed`)
}

for (let round = 1; round < 14; round++) {
  const grows = arenaRadius(round + 1) > arenaRadius(round)
  assert.equal(grows, round % 2 === 0, `the ring after round ${round}`)
}
assert.equal(arenaRadius(999), LARGEST_ARENA)

for (let seed = 0; seed < 40; seed++) {
  const { world, body, arena } = new BhopRun(seed, {
    version: 2,
    seed,
    round: 5,
    score: 0,
    roster: ['hound', 'sweeper', 'fence', 'magnet'],
    assists: ['pads', 'rings'],
    drafting: false,
  })
  for (const list of [world.keys, world.enemies, world.helpers]) {
    const thirds = new Set(
      list.map((at) => {
        const angle = Math.atan2(at.x, at.z) - Math.atan2(body.x, body.z)
        const share = (angle / Math.PI / 2 + 2) % 1
        return Math.floor(share * 3)
      }),
    )
    assert.equal(thirds.size, 3, 'every part of the ring is used')
    assert.ok(list.every((at) => Math.hypot(at.x, at.z) <= arena))
  }
  for (const at of [...world.keys, ...world.enemies])
    assert.ok(Math.hypot(at.x - body.x, at.z - body.z) > 100, 'a clear start')
}

for (const kind of ['swarm', 'shy', 'ray', 'lobber'] as const) {
  const hunted = createEnemies([kind], 5, 400, seededRandom(6))
  const flyer = { ...newBody(0, 0), y: 20 }
  let caughtUp = false
  for (let tick = 0; tick < 60 / TICK && !caughtUp; tick++) {
    stepEnemies(hunted, flyer, Math.PI, seededRandom(tick))
    if (kind === 'shy')
      for (const enemy of hunted.enemies)
        if (enemy.frozen) enemy.x = -enemy.x - 1
    caughtUp = findHit(hunted, flyer) !== null
  }
  assert.ok(caughtUp, `${kind} reaches a player high in the sky`)
}

const built = inRound(['mason', 'mason', 'mason'])
let newest = 0
let last = -Infinity
for (let tick = 0; tick < 12 / TICK && built.phase === 'running'; tick++) {
  if (built.step(bot(built, tick)).includes('build')) {
    assert.ok(built.seconds - last > 1.2, 'walls never come all at once')
    last = built.seconds
    newest++
  }
}
assert.ok(newest > 0, 'the Wall Builder builds')

for (let count = 1; count <= 6; count++) {
  const { walls } = inRound(Array<EnemyKind>(count).fill('gate')).world
  for (const radius of GATE_RADII.slice(0, count)) {
    let open = 0
    for (let step = 0; step < 720; step++) {
      const angle = (step / 720) * Math.PI * 2
      const at = { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius }
      if (!walls.some((wall) => pushOut(wall, at, 1))) open++
    }
    assert.ok(open > 120, `the gate at ${radius} has gaps to go through`)
  }
}

for (const kind of ASSIST_KINDS) {
  const run = inRound(['hound'], [kind])
  const helper = run.world.helpers.find((entry) => entry.kind === kind)!
  assert.ok(
    run.world.helpers.length >= ASSISTS[kind].pack,
    `a full pack of ${kind}`,
  )
  Object.assign(run.body, { x: helper.x, z: helper.z, vx: 0, vz: 0 })
  if (kind === 'orbs')
    Object.assign(run.body, { y: helper.y, vy: -2, grounded: false })
  if (kind === 'rings')
    Object.assign(run.body, { y: helper.y, vx: 10, grounded: false })
  const before = speedOf(run.body)
  const events = run.step(input({ jump: kind === 'orbs' }))
  const { body, world } = run
  const helped = {
    pads: events.includes('bounce') && body.vy > MOVE.jumpSpeed * 2,
    orbs: events.includes('orb') && body.vy > MOVE.jumpSpeed,
    strips: events.includes('boost') && speedOf(body) > 15,
    flakes: events.includes('freeze') && world.freeze > 2,
    doors:
      events.includes('warp') &&
      Math.hypot(body.x - run.stop.x, body.z - run.stop.z) < 55,
    shields: events.includes('shield') && world.shields === 1,
    wings: events.includes('glide') && world.glide > 7,
    rings:
      events.includes('boost') &&
      Math.abs(speedOf(body) / before - SPEED_UP) < 0.1,
    decoys: events.includes('decoy') && world.decoy !== null,
    bells: events.includes('blast') && world.blast !== null,
  }
  assert.ok(helped[kind], `${kind} helps`)
  assert.equal(run.step(input({ jump: true })).includes('orb'), false)
}

/** Heads for whichever ready orb ahead it can fall onto, and never lands. */
function orbRide(seed: number, speed: number, round: number) {
  const run = new BhopRun(seed, {
    version: 2,
    seed,
    round,
    score: 0,
    roster: [],
    assists: ['orbs'],
    drafting: false,
  })
  run.begin()
  const { body, world } = run
  const out = (at: { x: number; z: number }) => Math.hypot(at.x, at.z)
  const start = world.helpers
    .filter((orb) => orb.y < 7)
    .sort((a, b) => out(b) - out(a))[0]!
  Object.assign(body, { x: start.x, z: start.z, y: 1, vy: -1, grounded: false })
  let orbs = 0
  let target = start
  for (let tick = 0; tick < 30 / TICK && run.phase === 'running'; tick++) {
    if (run.step(input({ forward: 0, jump: true })).includes('orb')) {
      orbs++
      const wait = (orb: typeof start) =>
        (body.vy +
          Math.sqrt(body.vy ** 2 + 2 * MOVE.gravity * (body.y + 5 - orb.y))) /
        MOVE.gravity
      const ahead = world.helpers.filter(
        (orb) =>
          orb.timer === 0 &&
          out(orb) < out(body) - 4 &&
          Math.hypot(orb.x - body.x, orb.z - body.z) < speed * wait(orb),
      )
      if (!ahead.length) break
      target = ahead.sort((a, b) => out(b) - out(a))[0]!
    }
    if (body.grounded) break
    const away = Math.hypot(target.x - body.x, target.z - body.z)
    const pace = Math.min(speed, away / TICK)
    body.vx = ((target.x - body.x) / (away || 1)) * pace
    body.vz = ((target.z - body.z) / (away || 1)) * pace
  }
  return orbs
}

for (const [speed, round] of [
  [20, 5],
  [30, 5],
  [60, 5],
  [45, 15],
  [60, 15],
  [120, 15],
] as const) {
  const rides = Array.from({ length: 30 }, (_, seed) =>
    orbRide(seed, speed, round),
  ).sort((a, b) => a - b)
  if (process.env.RIDES) console.log(speed, rides.join(' '))
  assert.ok(rides[15]! >= 6, `random orbs can be chained at ${speed} speed`)
}
const sky = inRound([], ['orbs', 'orbs', 'orbs']).world.helpers
assert.ok(sky.length <= MAX_ORBS, 'the sky does not fill up for ever')
assert.ok(Math.max(...sky.map((orb) => orb.y)) > 24)

const steady = (moves: readonly (readonly [number, boolean])[]) => {
  const mouse = new MouseFilter()
  mouse.captured(0)
  assert.equal(mouse.accepts(5, 0, 50), false, 'settles after capture')
  let now = 500
  for (const [dx, real] of moves)
    assert.equal(mouse.accepts(dx, 0, (now += 16)), real, `movement of ${dx}`)
}
steady([
  [4, true],
  [-900, false],
  [6, true],
  [150, false],
  [30, true],
  [80, true],
  [180, true],
  [-150, true],
  [NaN, false],
])
steady([
  [60, true],
  [70, true],
  [-160, false],
  [65, true],
  [-1200, false],
  [1200, false],
  [60, true],
])
steady([
  [300, false],
  [300, false],
  [300, false],
  [300, true],
])

let turned = 0
let waiting = 20
for (let frame = 0; frame < 6; frame++) {
  const turn = limitTurn(waiting, 1 / 60)
  turned += turn.now
  waiting = turn.waiting
}
assert.ok(
  turned < 0.6,
  'even a movement that gets through cannot flip the view',
)

const rays = inRound(['ray', 'ray'])
for (let tick = 0; tick < 25 / TICK; tick++) rays.step(input({ forward: 0 }))
assert.equal(rays.phase, 'running', 'a Sky Ray cannot reach the ground')

const share = (roster: EnemyKind[]) => {
  let offered = 0
  for (let seed = 0; seed < 2000; seed++)
    if (draftFor(seed, 5, roster).includes('hound')) offered++
  return offered / 2000
}
const fresh = share([])
assert.ok(share(['hound']) < fresh * 0.5, 'an enemy in the run is offered less')
assert.ok(share(['hound', 'hound']) < share(['hound']))
assert.ok(share(['hound', 'hound']) > 0, 'but it can still come back')

const shielded = inRound(['hound'])
const touchHound = () => {
  const { x, z } = shielded.world.enemies[0]!
  Object.assign(shielded.body, { x, z, y: 0, vx: 0, vz: 0 })
  return shielded.step(input({ forward: 0 }))
}
for (let tick = 0; tick < 1.1 / TICK; tick++) shielded.step(input())
shielded.world.shields = 1
assert.ok(touchHound().includes('pop'))
assert.equal(shielded.phase, 'running', 'a shield takes one hit')
for (let tick = 0; tick < 1.4 / TICK; tick++) touchHound()
assert.equal(shielded.phase, 'running', 'there is time to get away')
for (let tick = 0; tick < 0.3 / TICK; tick++) touchHound()
assert.equal(shielded.phase, 'over', 'the next hit counts')

const fallTime = (wings: boolean) => {
  const run = inRound([])
  Object.assign(run.body, { y: 10, vy: 0, grounded: false })
  if (wings) run.world.glide = 8
  let ticks = 0
  while (!run.body.grounded && ticks++ < 9 / TICK)
    run.step(input({ jump: true, forward: 0 }))
  return ticks * TICK
}
assert.ok(fallTime(true) > fallTime(false) * 3, 'wings make a fall slow')

const fooled = createEnemies(['hound'], 5, 400, seededRandom(2))
const far = newBody(0, 390)
fooled.decoy = { x: 0, z: -200, life: 60 }
for (let tick = 0; tick < 30 / TICK; tick++)
  stepEnemies(fooled, far, 0, seededRandom(tick))
assert.ok(
  fooled.enemies.every((enemy) => Math.hypot(enemy.x, enemy.z + 200) < 40),
  'enemies chase a decoy',
)

const crowd = createEnemies(['hound', 'lobber'], 5, 400, seededRandom(4))
const [caught] = crowd.enemies
setOffBlast(crowd, caught!.x + 3, caught!.z)
const blastAt = { x: caught!.x + 3, z: caught!.z }
for (let tick = 0; tick < 1 / TICK; tick++)
  stepEnemies(crowd, far, 0, seededRandom(tick))
assert.ok(
  Math.hypot(caught!.x - blastAt.x, caught!.z - blastAt.z) > 40,
  'a Shock Bell throws enemies back',
)

const picking = inRound(['hound', 'hound', 'hound'])
Object.assign(picking.body, { x: 0, z: 0 })
picking.step(input())
assert.equal(picking.phase, 'running', 'the middle is locked without the keys')
const [high] = picking.world.keys
Object.assign(picking.body, { x: high!.x, z: high!.z, y: 20 })
picking.step(input())
assert.equal(high!.taken, false, 'keys cannot be grabbed from the sky')
const found = picking.world.keys.flatMap((key) => {
  picking.world.safe = 1
  Object.assign(picking.body, { x: key.x, z: key.z, y: 0, vx: 0, vz: 0 })
  return picking.step(input())
})
assert.deepEqual(
  found.filter((event) => event === 'key' || event === 'open'),
  ['key', 'key', 'open'],
)
Object.assign(picking.body, { x: 0, z: 0 })
picking.step(input())
assert.equal(picking.phase, 'draft')
assert.ok(picking.pick(picking.offers[0]!))
assert.equal(picking.phase, 'assist', 'an even round adds an assist pick')
const halfway = readRunSave(picking.save())!
const again = new BhopRun(halfway.seed, halfway)
assert.deepEqual(again.assistOffers, picking.assistOffers)
assert.equal(new Set(again.assistOffers).size, 3)
assert.ok(again.pickAssist(again.assistOffers[1]!))
assert.equal(again.round, 5)
assert.equal(again.phase, 'ready')
assert.ok(readRunSave(again.save()))

const oldSave = readRunSave({
  version: 1,
  seed: 3,
  round: 3,
  score: 500,
  roster: ['hound', 'shy'],
  drafting: false,
})
assert.deepEqual(oldSave?.assists, [], 'older runs can still be continued')

const doomed = new BhopRun(1, {
  version: 2,
  seed: 1,
  assists: [],
  round: 5,
  score: 900,
  roster: ['hound', 'hound', 'hound', 'hound'],
  drafting: false,
})
doomed.begin()
for (let tick = 0; tick < 60 / TICK && doomed.phase === 'running'; tick++)
  doomed.step(input({ forward: 0 }))
assert.equal(doomed.phase, 'over')
assert.equal(doomed.save(), null, 'a finished run cannot be continued')

const full = scoreRound(4, ['shy'], 5, false)
const easy = scoreRound(4, ['shy'], 5, true)
assert.ok(easy.total < full.total)
assert.equal(
  scoreRound(4, ['lobber'], 5, false).total,
  full.total,
  'every enemy is worth the same',
)

for (const bad of [
  null,
  {},
  { ...drafted, version: 3 },
  { ...drafted, roster: ['dragon'] },
  { ...drafted, round: 4 },
  { ...drafted, assists: ['pads'] },
  { ...drafted, drafting: 'assist' },
])
  assert.equal(readRunSave(bad), null)

assert.equal(buildBhopReview({ target: 'general', note: '  ' }), null)
assert.equal(buildBhopReview({ target: 'dragon', note: 'hi' }), null)
assert.match(
  buildBhopReview({ target: 'hound', note: 'slower' })!.title,
  /Dust Hound/,
)

assert.match(
  buildBhopReview({ target: 'pads', note: 'more' })!.title,
  /Jump Pads/,
)

const arcade = resolveChannels(
  ['index', 'bhop-ring', 'bhop-ring-workshop'].map((name) => {
    const markdown = readFileSync(
      new URL(`../../content/channels/arcade/${name}.md`, import.meta.url),
      'utf8',
    )
    const frontmatter = markdown.split(/^---\r?$/m)[1]
    assert.ok(frontmatter, `Missing frontmatter for ${name}`)
    return parseYaml(frontmatter) as ChannelContentItem
  }),
)
for (const [role, canOpen] of [
  ['GUEST', false],
  ['USER', false],
  ['FAMILY', true],
  ['ADMIN', true],
] as const) {
  const visible = filterChannelsByRole(arcade, role)
  const channel = visible.find((entry) => entry.channelKey === 'arcade')
  assert.ok(channel)
  const navigation = navigationDestinations(channel).map((tab) => tab.route)
  const highlights = channelTabsToCards(channel).map((card) => card.key)
  assert.ok(navigation.includes('/play/bhop-ring'))
  assert.ok(highlights.includes('bhop-ring'))
  assert.ok(!navigation.includes('/admin/bhop-ring'))
  assert.ok(!highlights.includes('bhop-ring-workshop'))
  const access = evaluateNavigationRouteAccess(arcade, visible, {
    path: '/admin/bhop-ring',
  })
  assert.equal(access.matched, true)
  assert.equal(access.allowed, canOpen, role)
}

console.log('Bhop Ring rules and Workshop access verified.')
