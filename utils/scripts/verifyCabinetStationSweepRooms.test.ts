// /utils/scripts/verifyCabinetStationSweepRooms.test.ts
//
// Station Sweep depth pass, slice 2 (conductor kr-arcade/t-142): rooms and the first two stations.
// The authored station format and its checks; the Greenhouse Ring and the Laundry Moon as built;
// doorways, rooms and vents; every room's contents; crew rescues adding clock; sprinklers and slick
// floors, vine curtains, conveyors, steam vents and washing machines, and the control rooms that
// switch them off; the mimic crate; the Nest Mother; Mother Gloop's three phases and the Laundry
// Kraken's; the Seed Vault and Spin Cycle jobs; save and resume per station; a scripted clear of the
// Greenhouse Ring (and the Laundry Moon); and the attract pilot through the new stations.
//
//   npx tsx utils/scripts/verifyCabinetStationSweepRooms.test.ts

import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import stationSweep from '../arcade/games/stationSweep'
import { sanitizeSaves, withSave } from '../arcade/saves'
import {
  KRAKEN,
  MOTHER_GLOOP,
  NEST_MOTHER,
} from '../arcade/stationSweep/bosses'
import {
  FAMILY_NAMES,
  FAMILIES,
  MIMIC,
  type Family,
} from '../arcade/stationSweep/critters'
import { emptyKit } from '../arcade/stationSweep/locker'
import { readStationSave, type StationSave } from '../arcade/stationSweep/save'
import {
  CREW_RESCUE,
  GREENHOUSE_RING,
  HAZARDS,
  LAUNDRY_MOON,
  STAR_OBSERVATORY,
  CARGO_DOCK,
  ZERO_G_GYM,
  THE_HIVE,
  ORBIT_LINE,
  ROOMS,
  ROOM_EXIT_X,
  doorsOn,
  endlessStation,
  hazardPhase,
  stationProblems,
  type RoomKind,
} from '../arcade/stationSweep/stations'
import {
  emptyInput,
  type ArcadeGameInstance,
  type InputFrame,
} from '../arcade/types'

const FLOOR = 206

type Mop = {
  x: number
  y: number
  deck: number
  health: number
  facing: 1 | -1
  tool: string | null
  toolCharge: number
  ride: unknown
  out: boolean
  onGround: boolean
  lamp: boolean
}
type Critter = {
  kind: Family
  stage: number
  x: number
  y: number
  vy: number
  hp: number
  tag: boolean
  awake: boolean
}
type Boss = {
  kind: string
  x: number
  hp: number
  maxHp: number
  phase: number
  cool: number
  tell: number
  reform: number
  slam: { x: number; t: number } | null
  head: number
  stun: number
  aid: number
}
type Deck = {
  goo: number
  dark: boolean
  telescope: boolean
  airlocks: number[]
  cargo: { x: number; delivered: boolean }[]
  gooNest: boolean
  width: number
  sacs: Array<{ x: number; hp: number; hatches: number; machine?: boolean }>
  critters: Critter[]
  kits: Array<{ x: number; snack?: boolean }>
  drops: Array<{ x: number; tool: string }>
  spits: Array<{ sock?: boolean }>
  lifts: Array<{ x: number; up: boolean; down: boolean }>
  doors: Array<{ x: number; kind: string; room: number; to: number }>
  room: { kind: RoomKind; parent: number; doorX: number } | null
  wet: Array<{ x: number; life: number }>
  jars: Array<{ x: number; taken: boolean }>
  console: { x: number; switches: string; used: boolean } | null
  bosses: Boss[]
  clean: boolean
}
type Inner = {
  mops: Mop[]
  decks: Deck[]
  corridors: number
  crew: Array<{ name: string; deck: number; x: number; state: string }>
  job: { id: string; state: string; ticks: number } | null
  timer: number
  tick: number
  locker: unknown
  offer: unknown
  off: Set<string>
  swept: Record<Family, number>
  credits: number
  spares: number
  banner: { text: string } | null
  startStation(n: number): void
  demoInput(): InputFrame
  updateInfestation(): void
  cleanPercentage(): number
  renderInfestationMap(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    me: Mop,
  ): void
  updateMop(m: Mop, controls: InputFrame): void
  updateCargo(): void
}

function stubContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => {} }
  return new Proxy(
    {},
    {
      get: (_, prop) => {
        if (prop === 'measureText') return () => ({ width: 6 })
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient')
          return () => gradient
        return () => {}
      },
      set: () => true,
    },
  ) as CanvasRenderingContext2D
}
const g2d = stubContext()
const quiet = { play: () => {} }

function frame(...buttons: Array<keyof InputFrame['held']>): InputFrame {
  const f = emptyInput()
  for (const b of buttons) {
    f.held[b] = true
    f.pressed[b] = true
  }
  return f
}
function hold(...buttons: Array<keyof InputFrame['held']>): InputFrame {
  const f = emptyInput()
  for (const b of buttons) f.held[b] = true
  return f
}
const idle = () => emptyInput()
function run(game: ArcadeGameInstance, ticks: number, input = idle) {
  for (let i = 0; i < ticks; i++) game.update(input())
}

function make(seed: number, station = 1, resume?: unknown) {
  const game = stationSweep.create({
    rng: mulberry32(seed),
    sound: quiet,
    demo: false,
    hiScore: 0,
    resume,
  }) as ArcadeGameInstance
  const inner = game as unknown as Inner
  if (station > 1) inner.startStation(station)
  inner.timer = 60 * 900
  return { game, inner, me: inner.mops[0]! }
}

/** The deck index of the first room of `kind`. */
function roomOf(inner: Inner, kind: RoomKind): number {
  const i = inner.decks.findIndex((d) => d.room?.kind === kind)
  assert.ok(i >= 0, `there is a ${kind}`)
  return i
}

/** Put Mop straight into a deck at x, everything else there cleared away. */
function place(inner: Inner, deck: number, x: number, clear = true) {
  const me = inner.mops[0]!
  me.deck = deck
  me.x = x
  me.y = FLOOR
  me.facing = 1
  if (clear) {
    inner.decks[deck]!.critters = []
    inner.decks[deck]!.sacs = []
  }
}

// --- the format and the authored stations ----------------------------------------------------------
{
  assert.equal(ORBIT_LINE[0], GREENHOUSE_RING)
  assert.equal(ORBIT_LINE[1], LAUNDRY_MOON)
  for (const plan of ORBIT_LINE)
    assert.deepEqual(stationProblems(plan), [], `${plan.name} is sound`)
  for (let station = 3; station <= 14; station++)
    assert.deepEqual(
      stationProblems(endlessStation(station, mulberry32(station))),
      [],
      `endless station ${station} is sound`,
    )
  assert.equal(GREENHOUSE_RING.decks.length, 3)
  assert.equal(LAUNDRY_MOON.decks.length, 4)
  const kinds = new Set(
    ORBIT_LINE.flatMap((p) =>
      p.decks.flatMap((d) => d.doors.map((x) => x.kind)),
    ),
  )
  for (const k of [...(Object.keys(ROOMS) as RoomKind[]), 'vent'])
    assert.ok(kinds.has(k as RoomKind), `the first two stations have a ${k}`)
  assert.ok(GREENHOUSE_RING.decks.some((d) => d.sprinklers?.length))
  assert.ok(GREENHOUSE_RING.decks.some((d) => d.vines?.length))
  assert.ok(LAUNDRY_MOON.decks.some((d) => d.conveyors?.length))
  assert.ok(LAUNDRY_MOON.decks.some((d) => d.steamVents?.length))
  assert.ok(LAUNDRY_MOON.decks.some((d) => d.mimics?.length))
  assert.equal(GREENHOUSE_RING.job, 'seedVault')
  assert.equal(LAUNDRY_MOON.job, 'spinCycle')
  assert.equal(GREENHOUSE_RING.boss, 'motherGloop')
  assert.equal(LAUNDRY_MOON.boss, 'kraken')
  // A vent's partner grate appears on the deck it leads to.
  assert.ok(
    doorsOn(GREENHOUSE_RING, 1).some((d) => d.kind === 'vent' && d.to === 'up'),
  )
  // A plan with a problem is caught.
  const broken = {
    ...GREENHOUSE_RING,
    decks: GREENHOUSE_RING.decks.map((d, i) =>
      i === 1 ? { ...d, doors: d.doors.filter((x) => x.kind !== 'nest') } : d,
    ),
  }
  assert.ok(stationProblems(broken).some((p) => p.includes('Nest Mother')))
}

// --- the stations as built --------------------------------------------------------------------------
{
  const { inner } = make(1)
  assert.equal(inner.corridors, 3)
  const rooms = inner.decks.filter((d) => d.room)
  assert.equal(
    rooms.length,
    GREENHOUSE_RING.decks
      .flatMap((d) => d.doors)
      .filter((d) => d.kind !== 'vent').length,
  )
  for (let i = 0; i < inner.corridors; i++) {
    const deck = inner.decks[i]!
    assert.equal(deck.width, GREENHOUSE_RING.decks[i]!.width)
    for (const door of deck.doors)
      if (door.kind === 'vent') assert.equal(Math.abs(door.to - i), 1)
      else {
        const room = inner.decks[door.room]!
        assert.equal(room.room!.parent, i)
        assert.equal(room.room!.doorX, door.x)
        assert.equal(room.width, ROOMS[door.kind as RoomKind].width)
      }
  }
  assert.ok(inner.decks[0]!.lifts.some((l) => l.x === 1100 && l.down && !l.up))
  assert.ok(inner.decks[2]!.lifts.every((l) => l.x === 180 && l.up && !l.down))
  // Rooms with nothing to sweep start clean; nests and Queens' rooms don't.
  assert.ok(inner.decks[roomOf(inner, 'closet')]!.clean)
  assert.equal(inner.decks[roomOf(inner, 'nest')]!.clean, false)
  assert.equal(inner.decks[roomOf(inner, 'boss')]!.clean, false)
  assert.equal(
    inner.decks[roomOf(inner, 'nest')]!.bosses[0]!.kind,
    'nestMother',
  )
  assert.equal(
    inner.decks[roomOf(inner, 'boss')]!.bosses[0]!.kind,
    'motherGloop',
  )
  assert.deepEqual(
    inner.crew.map((c) => c.name),
    ['SQUEEGEE', 'DUSTY'],
  )
  const l = make(1, 2).inner
  assert.equal(l.corridors, 4)
  assert.equal(l.decks[roomOf(l, 'boss')]!.bosses[0]!.kind, 'kraken')
  assert.ok(l.decks[roomOf(l, 'washer')]!.sacs.every((s) => s.machine))
  assert.ok(l.decks[0]!.critters.some((c) => c.kind === 'mimic'))
  const third = make(1, 3).inner
  assert.ok(third.corridors >= 3, 'stations past the authored ones still build')
  assert.ok(third.decks.some((d) => d.room?.kind === 'nest'))
}

// --- doorways, rooms and vents ------------------------------------------------------------------------
{
  const { game, inner, me } = make(2)
  const closet = inner.decks[0]!.doors.find((d) => d.kind === 'closet')!
  place(inner, 0, closet.x, false)
  game.update(frame('up'))
  assert.ok(me.ride, 'Up at a doorway steps through')
  run(game, 30)
  assert.equal(me.deck, closet.room, 'into the room')
  assert.equal(me.x, ROOM_EXIT_X)
  assert.ok(
    inner.decks[closet.room]!.drops.length,
    'a supply closet holds a tool',
  )
  me.x = inner.decks[closet.room]!.drops[0]!.x
  game.update(idle())
  assert.ok(me.tool, 'taken off the shelf')
  me.x = ROOM_EXIT_X
  game.update(frame('up'))
  run(game, 30)
  assert.equal(me.deck, 0, 'back out')
  assert.equal(me.x, closet.x, 'at the doorway')
  // A vent: a crawl to the deck below, at the same spot.
  const vent = inner.decks[0]!.doors.find((d) => d.kind === 'vent')!
  me.x = vent.x
  game.update(frame('up'))
  run(game, 40)
  assert.equal(me.deck, 1)
  assert.equal(me.x, vent.x)
  // Up away from any doorway is still a jump.
  me.x = 700 + 120
  game.update(frame('up'))
  assert.equal(me.onGround, false)
}
{
  // The galley's snacks, the lab's jars.
  const { game, inner, me } = make(3)
  const galley = roomOf(inner, 'galley')
  place(inner, galley, 60, false)
  me.health = 50
  me.x = inner.decks[galley]!.kits[0]!.x
  game.update(idle())
  assert.equal(me.health, 70, 'a snack tops up 20')
  const lab = roomOf(inner, 'lab')
  place(inner, lab, 60, false)
  const score = game.score
  me.x = inner.decks[lab]!.jars[0]!.x
  game.update(idle())
  assert.ok(inner.decks[lab]!.jars[0]!.taken)
  assert.ok(game.score > score, 'specimen jars are worth points')
}
{
  // A control room switches the sprinklers off: no more slick floors.
  const { game, inner, me } = make(4)
  place(inner, 0, 400, false)
  inner.decks[0]!.critters = []
  inner.decks[0]!.sacs = []
  let wet = false
  for (let i = 0; i < 620 && !wet; i++) {
    me.x = 300
    me.health = 100
    game.update(idle())
    wet = inner.decks[0]!.wet.some((w) => w.x === 400)
  }
  assert.ok(wet, 'a sprinkler mists the floor')
  assert.ok(
    hazardPhase(inner.tick, 400, HAZARDS.sprinkler.period) >=
      HAZARDS.sprinkler.mist,
  )
  // On the slick, Mop slides: slow to get going, slow to stop.
  inner.decks[0]!.wet = [{ x: 400, life: 999 }]
  me.x = 380
  const x0 = me.x
  run(game, 20, () => hold('right'))
  assert.ok(me.x - x0 < 1.4 * 20 * 0.7, 'slow to get going')
  const x1 = me.x
  run(game, 10)
  assert.ok(me.x > x1 + 2, 'and it slides on after letting go')
  const control = roomOf(inner, 'control')
  place(inner, control, 60, false)
  me.x = inner.decks[control]!.console!.x
  game.update(frame('up'))
  assert.ok(inner.decks[control]!.console!.used)
  assert.ok(inner.off.has('sprinklers'))
  assert.ok(
    inner.decks.every((d) => !d.wet.length),
    'the floors dry',
  )
  place(inner, 0, 300, false)
  for (let i = 0; i < 620; i++) {
    me.health = 100
    game.update(idle())
  }
  assert.equal(inner.decks[0]!.wet.length, 0, 'and stay dry')
}
{
  // A crewmate found in a cabin follows Mop to a lift: +10 seconds.
  const { game, inner, me } = make(5)
  const cabin = inner.decks[0]!.doors.find((d) => d.kind === 'cabin')!
  const crew = inner.crew.find((c) => c.deck === cabin.room)!
  place(inner, cabin.room, crew.x - 10, false)
  game.update(idle())
  assert.equal(crew.state, 'following')
  me.x = ROOM_EXIT_X
  game.update(frame('up'))
  run(game, 30)
  assert.equal(crew.deck, 0, 'out of the cabin with Mop')
  inner.decks[0]!.critters = []
  inner.decks[0]!.sacs = []
  me.x = 1095
  const before = inner.timer
  game.update(idle())
  game.update(idle())
  assert.equal(crew.state, 'saved')
  assert.equal(inner.timer, before - 2 + 60 * CREW_RESCUE.secs)
}

// --- the Laundry Moon's machinery -----------------------------------------------------------------------
{
  const { game, inner, me } = make(6, 2)
  place(inner, 0, 400, false)
  inner.decks[0]!.sacs = []
  inner.decks[0]!.critters = inner.decks[0]!.critters.filter(
    (c) => c.kind === 'mimic',
  )
  // A conveyor carries Mop.
  run(game, 10)
  assert.ok(Math.abs(me.x - 406) < 0.01, 'the belt carries Mop along')
  // A steam vent hisses (its tell) and then blows.
  const V = HAZARDS.steam
  while (hazardPhase(inner.tick + 1, 860, V.period) !== V.tell)
    game.update(idle())
  me.x = 860
  me.health = 100
  run(game, V.blow - V.tell)
  assert.equal(me.health, 100, 'the hiss does no harm')
  for (let i = 0; i < 30; i++) {
    me.x = 860
    game.update(idle())
  }
  assert.ok(me.health < 100, 'the blow does')
  // A mimic crate waits, then snaps.
  const mimic = critterAt(inner.decks[0]!, 'mimic')
  const mx = mimic.x
  me.x = mx - 80
  me.health = 100
  run(game, 60)
  assert.equal(mimic.x, mx, 'it sits still')
  assert.equal(mimic.awake, false)
  me.x = mx - MIMIC.snapAt + 4
  game.update(idle())
  assert.ok(mimic.awake, 'it snaps')
  assert.ok(me.health < 100)
  let hopped = false
  for (let i = 0; i < 90; i++) {
    game.update(idle())
    hopped ||= mimic.vy < 0
  }
  assert.ok(hopped, 'and hops after Mop')
  // A washing machine tumbles critters out, and the beam can switch it off.
  const washer = roomOf(inner, 'washer')
  place(inner, washer, 60, false)
  inner.decks[washer]!.critters = []
  run(game, 600, () => {
    me.health = 100
    return idle()
  })
  assert.ok(inner.decks[washer]!.critters.length, 'it tumbles critters out')
  // Switching the conveyors off stops the Spin Cycle job.
  const control = inner.decks.findIndex(
    (d) => d.console?.switches === 'conveyors',
  )
  place(inner, control, 60)
  me.x = inner.decks[control]!.console!.x
  assert.equal(inner.job!.state, 'on')
  game.update(frame('up'))
  assert.equal(inner.job!.state, 'failed', 'the spin cycle stops')
  place(inner, 0, 400)
  run(game, 10)
  assert.equal(Math.round(me.x), 400, 'the belts stand still')
}
function critterAt(deck: Deck, kind: Family): Critter {
  const c = deck.critters.find((o) => o.kind === kind)
  assert.ok(c, `a ${kind}`)
  return c
}

// --- the Nest Mother --------------------------------------------------------------------------------
{
  const { game, inner, me } = make(7)
  const nest = roomOf(inner, 'nest')
  place(inner, nest, 60)
  const mother = inner.decks[nest]!.bosses[0]!
  mother.cool = NEST_MOTHER.layEvery - 1
  game.update(idle())
  assert.equal(mother.tell, NEST_MOTHER.layTell, 'she swells first')
  run(game, NEST_MOTHER.layTell)
  assert.equal(inner.decks[nest]!.sacs.length, 1, 'then lays a sac')
  inner.decks[nest]!.sacs = []
  mother.hp = 1
  me.x = mother.x - 60
  for (let i = 0; i < 40 && inner.decks[nest]!.bosses.length; i++)
    game.update(hold('a'))
  assert.equal(inner.decks[nest]!.bosses.length, 0, 'swept')
  assert.ok(inner.decks[nest]!.drops.length, 'she leaves a tool behind')
}

// --- Mother Gloop -----------------------------------------------------------------------------------
{
  const { game, inner, me } = make(8)
  const lair = roomOf(inner, 'boss')
  place(inner, lair, 160)
  const boss = inner.decks[lair]!.bosses[0]!
  // Phase 1: blobs slop off her after a bulge.
  boss.cool = MOTHER_GLOOP.slopEvery[1] - 1
  game.update(idle())
  assert.equal(boss.tell, MOTHER_GLOOP.slopTell, 'her surface bulges')
  run(game, MOTHER_GLOOP.slopTell)
  assert.ok(critterAt(inner.decks[lair]!, 'gloop'), 'a blob slops off')
  inner.decks[lair]!.critters = []
  // Swept down to the split: four gloops.
  boss.hp = MOTHER_GLOOP.splitAt + 1
  me.x = boss.x - 90
  for (let i = 0; i < 30 && boss.phase === 1; i++) game.update(hold('a'))
  assert.equal(boss.phase, 2, 'she splits')
  const parts = inner.decks[lair]!.critters.filter((c) => c.tag)
  assert.equal(parts.length, MOTHER_GLOOP.parts)
  // Left alone, they re-form.
  boss.reform = 1
  game.update(idle())
  assert.equal(boss.phase, 1, 'she re-forms')
  assert.equal(
    boss.hp,
    Math.min(boss.maxHp, MOTHER_GLOOP.splitAt + 2 * parts.length),
  )
  assert.equal(inner.decks[lair]!.critters.filter((c) => c.tag).length, 0)
  // Split again, and every piece swept: she pours into the vents, up to the nest above.
  boss.hp = MOTHER_GLOOP.splitAt + 1
  for (let i = 0; i < 30 && boss.phase === 1; i++) game.update(hold('a'))
  assert.equal(boss.phase, 2)
  // Foam a piece and sweep it: no halves.
  me.tool = 'foam'
  me.toolCharge = 9
  const piece = inner.decks[lair]!.critters.find((c) => c.tag)!
  inner.decks[lair]!.critters = [piece]
  piece.x = me.x + 50
  piece.y = FLOOR
  piece.vy = 0
  game.update(frame('b'))
  run(game, 14)
  for (let i = 0; i < 40 && inner.decks[lair]!.critters.length; i++) {
    piece.x = me.x + 50
    game.update(hold('a'))
  }
  assert.equal(
    inner.decks[lair]!.critters.length,
    0,
    'a foamed piece goes in whole',
  )
  game.update(idle())
  assert.equal(inner.decks[lair]!.bosses.length, 0, 'gone from her room')
  const nest = inner.decks.findIndex(
    (d) => d.room?.kind === 'nest' && d.room.parent === inner.corridors - 2,
  )
  const pool = inner.decks[nest]!.bosses.find((b) => b.kind === 'motherGloop')
  assert.ok(pool, 'she pours into the nest room on the deck above')
  assert.equal(pool.phase, 3)
  assert.equal(pool.hp, MOTHER_GLOOP.poolHp)
  assert.equal(inner.decks[nest]!.clean, false)
  // Finish her there.
  place(inner, nest, 60)
  inner.decks[nest]!.bosses = [pool]
  pool.hp = 1
  me.x = pool.x - 70
  for (let i = 0; i < 40 && inner.decks[nest]!.bosses.length; i++)
    game.update(hold('a'))
  assert.equal(inner.decks[nest]!.bosses.length, 0, 'Mother Gloop is swept up')
}

// --- the Laundry Kraken -------------------------------------------------------------------------------
{
  const { game, inner, me } = make(9, 2)
  const lair = roomOf(inner, 'boss')
  place(inner, lair, 200)
  const k = inner.decks[lair]!.bosses[0]!
  // A slam: its shadow first (no harm), then the tentacle comes down.
  k.cool = KRAKEN.slamEvery[1] - 1
  game.update(idle())
  assert.ok(k.slam, 'a tentacle is coming')
  const at = k.slam.x
  me.health = 100
  for (let i = 0; i < KRAKEN.slamTell - 2; i++) {
    me.x = at
    game.update(idle())
  }
  assert.equal(me.health, 100, 'the shadow is a warning')
  run(game, 3, () => {
    me.x = at
    return idle()
  })
  assert.ok(me.health < 100, 'the slam lands')
  // A tentacle on the floor can be swept (crouch).
  const hp = k.hp
  for (let i = 0; i < 20; i++) {
    me.x = at - 40
    me.health = 100
    game.update(hold('a', 'down'))
  }
  assert.ok(k.hp < hp, 'sweeping the tentacle hurts... well, tidies it')
  // Phase 2: socks fly.
  k.hp = KRAKEN.phase2 + 1
  k.slam = { x: me.x + 40, t: KRAKEN.slamTell + 1 }
  for (let i = 0; i < 20 && k.phase === 1; i++) game.update(hold('a', 'down'))
  assert.equal(k.phase, 2)
  let sock = false
  for (let i = 0; i < KRAKEN.sockEvery + 2; i++) {
    me.health = 100
    game.update(idle())
    sock ||= inner.decks[lair]!.spits.some((s) => s.sock)
  }
  assert.ok(sock, 'socks fly')
  // Phase 3: the head rises, armoured until it's steamed.
  k.hp = KRAKEN.phase3 + 1
  k.slam = { x: me.x + 40, t: KRAKEN.slamTell + 1 }
  for (let i = 0; i < 20 && k.phase === 2; i++) game.update(hold('a', 'down'))
  assert.equal(k.phase, 3)
  run(game, 45, () => {
    me.health = 100
    return idle()
  })
  assert.equal(k.head, 40, 'the head has risen')
  k.slam = null
  k.cool = -9999
  const armoured = k.hp
  for (let i = 0; i < 30; i++) {
    me.x = k.x - 60
    me.facing = 1
    me.health = 100
    game.update(hold('a'))
  }
  assert.equal(k.hp, armoured, 'beams clang off')
  assert.ok(
    inner.decks[lair]!.drops.some((d) => d.tool === 'steam'),
    'a Steam Wand turns up',
  )
  me.tool = 'steam'
  me.toolCharge = 200
  for (let i = 0; i < 5; i++) {
    me.x = k.x - 50
    game.update(hold('b'))
  }
  assert.ok(k.stun > 0, 'steamed soft')
  for (let i = 0; i < 40 && k.hp === armoured; i++) {
    me.x = k.x - 60
    me.health = 100
    game.update(hold('a'))
  }
  assert.ok(k.hp < armoured, 'and swept')
  k.hp = 1
  k.stun = 100
  for (let i = 0; i < 30 && inner.decks[lair]!.bosses.length; i++) {
    me.x = k.x - 60
    game.update(hold('a'))
  }
  assert.equal(inner.decks[lair]!.bosses.length, 0, 'the Kraken is swept up')
}

// --- the jobs -----------------------------------------------------------------------------------------
{
  const { game, inner, me } = make(10)
  assert.equal(inner.job!.id, 'seedVault')
  const vault = inner.decks[2]!.doors.find((d) => d.kind === 'vault')!
  place(inner, 2, vault.x, false)
  const score = game.score
  game.update(frame('up'))
  run(game, 30)
  assert.equal(me.deck, vault.room)
  assert.equal(inner.job!.state, 'done', 'the seeds are safe')
  assert.ok(game.score >= score + 5000)
  const late = make(11).inner
  late.job!.ticks = 1
  const g = late as unknown as ArcadeGameInstance
  g.update(idle())
  assert.equal(late.job!.state, 'failed', 'the goo got there first')
}
{
  const { game, inner } = make(12, 2)
  assert.equal(inner.job!.id, 'spinCycle')
  for (const d of inner.decks)
    if (d.room && d.room.kind !== 'boss') d.clean = true
  game.update(idle())
  assert.equal(inner.job!.state, 'done', 'every room clean while it spun')
}

// --- save and resume -------------------------------------------------------------------------------------
{
  const { game, inner } = make(13)
  const save = (game as unknown as { save: StationSave }).save
  assert.equal(save.station, 1, 'a resume point at the first station')
  inner.startStation(2)
  const second = (game as unknown as { save: StationSave }).save
  assert.equal(second.station, 2, 'and at the next')
  // Through the arcade's save store and back.
  const stored = sanitizeSaves(withSave({}, 'station-sweep', second))
  assert.deepEqual(readStationSave(stored['station-sweep']), second)
  for (const junk of [
    null,
    7,
    'x',
    { v: 2 },
    { ...second, station: 0 },
    { ...second, score: -1 },
    { ...second, kit: { bin: 9 } },
  ])
    assert.equal(
      readStationSave(junk),
      null,
      `junk is refused: ${JSON.stringify(junk)}`,
    )
  // Offered back: A continues at that station, with what was earned.
  const resume: StationSave = {
    v: 1,
    station: 2,
    score: 5000,
    spares: 1,
    credits: 9,
    kit: { ...emptyKit(), bin: 1 },
    swept: {
      roller: 3,
      crawler: 1,
      biter: 0,
      puffer: 0,
      gloop: 0,
      mimic: 0,
      lampMoth: 0,
      hopper: 0,
      ventEel: 0,
      binRaider: 0,
      tumbler: 0,
      bounceBall: 0,
    },
  }
  const a = make(14, 1, resume)
  assert.ok(a.inner.offer, 'the cabinet offers to continue')
  assert.equal(a.game.music, null)
  a.game.render(g2d)
  a.game.update(frame('a'))
  assert.equal(a.game.level, 2)
  assert.equal(a.game.score, 5000)
  assert.equal(a.inner.credits, 9)
  assert.equal(a.inner.spares, 1)
  assert.equal(a.inner.swept.roller, 3)
  const b = make(15, 1, resume)
  b.game.update(frame('b'))
  assert.equal(b.game.level, 1, 'B starts a new shift')
  assert.equal(b.game.score, 0)
  assert.equal((b.game as unknown as { save: StationSave }).save.station, 1)
  // A run that ended offers a fresh shift at the station it reached.
  for (const m of a.inner.mops) m.out = true
  a.game.update(idle())
  assert.ok(a.game.over)
  const ended = (a.game as unknown as { save: StationSave }).save
  assert.equal(ended.continued, true)
  const c = make(16, 1, ended)
  c.game.update(frame('a'))
  assert.equal(c.game.level, 2)
  assert.equal(c.game.score, 0, 'the score starts afresh')
  assert.equal(c.inner.spares, 2)
  // The attract demo never offers or saves.
  const demo = stationSweep.create({
    rng: mulberry32(1),
    sound: quiet,
    demo: true,
    hiScore: 0,
    resume,
  }) as unknown as { offer: unknown; save: unknown }
  assert.equal(demo.offer, null)
  assert.equal(demo.save, null)
}

// --- every deck and room draws -----------------------------------------------------------------------
for (const station of [1, 2, 3, 4]) {
  for (const players of [1, 2]) {
    const game = stationSweep.create({
      rng: mulberry32(station),
      sound: quiet,
      demo: false,
      hiScore: 0,
      players,
    }) as ArcadeGameInstance
    const inner = game as unknown as Inner
    if (station > 1) inner.startStation(station)
    for (let d = 0; d < inner.decks.length; d++) {
      inner.mops[0]!.deck = d
      inner.mops[0]!.x = Math.min(inner.decks[d]!.width - 40, 120)
      game.update(idle())
      game.render(g2d)
    }
  }
}

// --- a scripted clear: the attract pilot's own route, with Mop's charge kept up -------------------------
function scriptedClear(station: number, seed: number) {
  const { game, inner } = make(seed, station)
  let t = 0
  for (; t < 60 * 60 * 8 && !inner.locker && !game.over; t++) {
    inner.mops[0]!.health = 100
    game.update(inner.demoInput())
  }
  assert.ok(inner.locker, `${ORBIT_LINE[station - 1]!.name} cleared`)
  assert.ok(
    inner.decks.every((d) => !d.bosses.length),
    'the Nest Mother and the Queen are swept up',
  )
  assert.equal(inner.job!.state, 'done', 'and the job is done')
  assert.ok(
    inner.crew.some((c) => c.state === 'saved'),
    'crew rescued',
  )
  console.log(
    `  scripted clear: ${ORBIT_LINE[station - 1]!.name} in ${Math.round(t / 60)}s, ` +
      `${inner.crew.filter((c) => c.state === 'saved').length} crew saved, ${game.score} points`,
  )
}
scriptedClear(1, 21)
scriptedClear(2, 22)

// --- pilot probes: the attract demo through the new stations, and runs still end ---------------------
{
  const game = stationSweep.create({
    rng: mulberry32(5),
    sound: quiet,
    demo: true,
    hiScore: 0,
  }) as ArcadeGameInstance
  let level = 1
  let t = 0
  for (; t < 60 * 60 * 12 && !game.over; t++) {
    game.update(emptyInput())
    level = Math.max(level, game.level)
    if (t % 600 === 0) game.render(g2d)
  }
  assert.equal(game.score, 0, 'the attract demo never scores')
  assert.ok(level >= 2, 'the attract pilot clears the Greenhouse Ring')
  console.log(
    `  attract pilot: station ${level} ${game.over ? 'then game over' : 'after 12 minutes'}`,
  )
}
{
  const { game, inner } = make(31)
  inner.timer = 60 * 30
  let t = 0
  for (; t < 60 * 60 * 40 && !game.over; t++) game.update(emptyInput())
  assert.ok(game.over, 'an idle run ends')
  console.log(
    `  idle run: over at station ${game.level} after ${Math.round(t / 60)}s`,
  )
}

// Goo is active from station three, including unoccupied rooms and vent links.
{
  const { game, inner, me } = make(39, 3)
  const corridor = inner.decks[0]!
  const door = corridor.doors.find((d) => d.kind !== 'vent')!
  const room = inner.decks[door.room]!
  corridor.goo = 40
  const before = room.goo
  inner.updateInfestation()
  assert.ok(room.goo > before, 'goo crosses an unoccupied doorway')
  room.goo = 100
  const sacs = room.sacs.length
  inner.updateInfestation()
  assert.equal(room.sacs.length, sacs + 1, 'saturated room grows a nest')
  assert.equal(room.clean, false)
  inner.updateInfestation()
  assert.equal(room.sacs.length, sacs + 1, 'nest creation is bounded')
  place(inner, 0, corridor.width / 2, false)
  me.onGround = true
  const dirty = corridor.goo
  game.update(frame('down', 'a'))
  assert.ok(corridor.goo < dirty, 'crouch sweeping mops the floor')
  game.render(g2d)
  inner.startStation(4)
  assert.ok(inner.decks.every((deck) => deck.goo === 0))
}

{
  const { inner } = make(40)
  const lower = inner.decks[1]!
  const vent = lower.doors.find((d) => d.kind === 'vent' && d.to === 0)!
  const upper = inner.decks[vent.to]!
  lower.goo = 40
  const before = upper.goo
  upper.sacs = []
  inner.updateInfestation()
  assert.equal(upper.goo, before + 1, 'goo crosses a vent to another deck')
}

console.log('verifyCabinetStationSweepRooms: ok')

// Authored stations and the two new jobs, using the real cabinet controls.
{
  assert.equal(ORBIT_LINE[2], STAR_OBSERVATORY)
  assert.equal(ORBIT_LINE[3], CARGO_DOCK)
  const { game, inner, me } = make(52, 3)
  assert.equal(inner.job?.id, 'lightsOn')
  assert.ok(inner.decks.some((d) => d.telescope))
  place(inner, 0, 60, false)
  game.update(frame('down', 'b'))
  assert.equal(me.lamp, false)
  game.update(frame('down', 'b'))
  assert.equal(me.lamp, true)
  for (const [i, d] of inner.decks.entries()) {
    if (d.console?.switches !== 'lights') continue
    place(inner, i, d.console.x)
    me.onGround = true
    game.update(frame('up'))
  }
  assert.ok(inner.decks.slice(0, inner.corridors).every((d) => !d.dark))
  assert.equal(inner.job?.state, 'done')
  game.render(g2d)
}
{
  const { game, inner, me } = make(53, 4)
  assert.equal(inner.job?.id, 'inventory')
  for (const [i, d] of inner.decks.entries()) {
    for (const crate of d.cargo) {
      crate.x = d.lifts[0]!.x + 16
      place(inner, i, d.lifts[0]!.x + 2)
      me.onGround = true
      game.update(idle())
      assert.equal(crate.delivered, true)
    }
  }
  assert.equal(inner.job?.state, 'done')
  game.render(g2d)
}

// Cargo is a one-way platform, and an occupied crate stays put.
{
  const { inner, me } = make(54, 4)
  const deckIndex = inner.decks.findIndex((d) => d.cargo.length > 0)
  const deck = inner.decks[deckIndex]!
  const crate = deck.cargo[0]!
  crate.x = 500
  place(inner, deckIndex, crate.x)
  me.tool = null
  me.onGround = true
  inner.updateMop(me, frame('b'))
  assert.equal(me.onGround, false, 'jump passes through the crate from below')
  let roseAbove = false
  for (let i = 0; i < 40; i++) {
    inner.updateMop(me, idle())
    inner.updateCargo()
    roseAbove ||= me.y < FLOOR - 18
  }
  assert.ok(roseAbove)
  assert.equal(me.y, FLOOR - 18, 'land on top rather than the floor')
  assert.equal(me.onGround, true)
  assert.equal(crate.x, 500, 'standing on the cargo does not escort it')
  inner.updateMop(me, frame('b'))
  assert.ok(me.y < FLOOR - 18, 'jump again from the platform')
  for (let i = 0; i < 40; i++) inner.updateMop(me, idle())
  assert.equal(me.y, FLOOR - 18)
  for (let i = 0; i < 40; i++) inner.updateMop(me, hold('right'))
  assert.equal(me.y, FLOOR, 'walking off the edge returns Mop to the floor')
  assert.equal(me.onGround, true)
  me.x = crate.x + 30
  inner.updateCargo()
  assert.ok(crate.x > 500, 'grounded Mop can still escort the crate')
}

// The infestation cross-section renders every deck and connected room without mutating the simulation.
{
  const { game, inner, me } = make(81, 3)
  const d = inner.decks[0]!
  const door = d.doors.find((o) => o.kind !== 'vent')!
  const room = inner.decks[door.room]!
  room.goo = 100
  assert.equal(
    inner.cleanPercentage(),
    Math.round(100 - 100 / inner.decks.length),
  )
  const rects: Array<[number, number, number, number]> = []
  const mapCtx = new Proxy(g2d, {
    get(target, prop) {
      if (prop === 'fillRect')
        return (x: number, y: number, w: number, h: number) =>
          rects.push([x, y, w, h])
      return Reflect.get(target, prop)
    },
  })
  const before = inner.decks.map((deck) => deck.goo)
  inner.renderInfestationMap(mapCtx, 10, 10, 200, 70, me)
  assert.ok(
    rects.length > inner.decks.length,
    'corridors, rooms and shafts are drawn',
  )
  assert.ok(rects.every(([, , w, h]) => w > 0 && h > 0))
  assert.deepEqual(
    inner.decks.map((deck) => deck.goo),
    before,
  )
  place(inner, 0, d.lifts[0]!.x)
  me.onGround = true
  game.update(frame('down'))
  assert.ok(me.ride, 'a lift ride opens the larger map')
  game.render(g2d)
}

// Queen phase gates exercise the existing boss damage and tool simulation.
{
  for (const station of [3, 4]) {
    const { game, inner, me } = make(58, station)
    const room = roomOf(inner, 'boss')
    const queen = inner.decks[room]!.bosses[0]!
    assert.equal(queen.kind, station === 3 ? 'professorPuff' : 'cargoCrab')
    place(inner, room, queen.x - 35)
    me.lamp = true
    me.facing = 1
    const probe = inner as unknown as {
      use(d: number): void
      strikeBoss(
        b: Boss,
        x: number,
        y: number,
        damage: number,
        vx?: number,
      ): void
      popBubble(b: { x: number; y: number }): void
      updateOrbitQueen(b: Boss, m: Mop[]): void
    }
    probe.use(room)
    probe.strikeBoss(queen, queen.x, FLOOR - 15, queen.maxHp / 3, -1)
    assert.equal(queen.phase, 2)
    probe.strikeBoss(queen, queen.x, FLOOR - 15, queen.maxHp / 3, -1)
    assert.equal(queen.phase, 3)
    const hp = queen.hp
    probe.strikeBoss(queen, queen.x, FLOOR - 15, 1, -1)
    assert.equal(queen.hp, hp)
    if (station === 4) probe.popBubble({ x: queen.x, y: FLOOR - 8 })
    else {
      // Align the swinging beam with the floating queen at its centre.
      inner.tick = 0
      ;(queen as Boss & { t: number }).t = 0
      probe.updateOrbitQueen(queen, [me])
    }
    assert.ok(queen.stun > 0)
    probe.strikeBoss(queen, queen.x, FLOOR - 15, queen.hp, -1)
    assert.equal(inner.decks[room]!.bosses.length, 0)
    game.render(g2d)
  }
}

// Gym gravity, equipment and Big Bouncy's three phases.
{
  assert.equal(ORBIT_LINE[4], ZERO_G_GYM)
  assert.deepEqual(stationProblems(ZERO_G_GYM), [])
  const { game, inner, me } = make(92, 5)
  const probe = inner as unknown as {
    use(i: number): void
    gravity(d: Deck): number
    move(m: Mop, input: InputFrame): void
    strikeBoss(b: Boss, x: number, y: number, damage: number): void
    updateBosses(): void
    updateJob(): void
    decks: Array<
      Deck & { lowGravity: boolean; trampolines: number[]; rings: number[] }
    >
  }
  place(inner, 0, 350)
  probe.use(0)
  const deck = probe.decks[0]!
  assert.ok(deck.lowGravity && deck.trampolines.length && deck.rings.length)
  inner.tick = 0
  assert.ok(probe.gravity(deck) > 0 && probe.gravity(deck) < 0.25)
  inner.tick = 300
  assert.ok(probe.gravity(deck) < 0)
  probe.move(me, idle())
  assert.ok(me.y < FLOOR, 'the flipped gravity lifts Mop')
  const room = roomOf(inner, 'boss')
  place(inner, room, 200)
  probe.use(room)
  const boss = inner.decks[room]!.bosses[0]!
  assert.equal(boss.kind, 'bigBouncy')
  probe.strikeBoss(boss, boss.x, FLOOR - 40, 16)
  assert.equal(boss.phase, 2)
  assert.equal(inner.decks[room]!.critters.filter((c) => c.tag).length, 4)
  inner.decks[room]!.critters = []
  probe.updateBosses()
  assert.equal(boss.phase, 3)
  probe.strikeBoss(boss, boss.x, FLOOR - 40, 16)
  assert.equal(inner.decks[room]!.bosses.length, 0)
  for (const d of inner.decks) if (d.room?.kind !== 'boss') d.clean = true
  inner.tick = 300
  probe.updateJob()
  assert.equal(inner.job?.state, 'done')
  game.render(g2d)
}

// Queen Mumble's parts occupy all three corridor decks and swap before the crown.
{
  assert.equal(ORBIT_LINE[5], THE_HIVE)
  assert.deepEqual(stationProblems(THE_HIVE), [])
  const { game, inner } = make(96, 6)
  const probe = inner as unknown as {
    use(d: number): void
    strikeBoss(b: Boss, x: number, y: number, damage: number): void
    mumblePhase: number
  }
  const part = (d: number) =>
    inner.decks[d]!.bosses.find((b) => b.kind === 'queenMumble')!
  assert.deepEqual(
    [0, 1, 2].map((d) => part(d).phase),
    [1, 1, 1],
  )
  for (const d of [0, 1, 2]) {
    const b = part(d)
    probe.use(d)
    probe.strikeBoss(b, b.x, FLOOR - 20, b.hp)
  }
  assert.equal(probe.mumblePhase, 2)
  assert.deepEqual(
    [0, 1, 2].map((d) => part(d).phase),
    [2, 2, 2],
  )
  for (const d of [0, 1, 2]) {
    const b = part(d)
    probe.use(d)
    probe.strikeBoss(b, b.x, FLOOR - 20, b.hp)
  }
  assert.equal(probe.mumblePhase, 3)
  const crown = part(0)
  assert.equal(crown.phase, 3)
  probe.use(0)
  probe.strikeBoss(crown, crown.x, FLOOR - 20, crown.hp)
  assert.equal(probe.mumblePhase, 4)
  assert.ok(
    inner.decks.every((d) => d.bosses.every((b) => b.kind !== 'queenMumble')),
  )
  game.render(g2d)
}

// The three attacks have different counters, and an unattended part regrows
// after exactly twenty simulation seconds, without awarding a false deck clear.
{
  const { game, inner, me } = make(112, 6)
  const p = inner as unknown as {
    use(d: number): void
    strikeBoss(b: Boss, x: number, y: number, damage: number): void
    updateMumble(b: Boss, mops: Mop[]): void
    updateMumbleRegrowth(): void
    checkClean(): void
    mumblePhase: number
  }
  const part = (d: number) =>
    inner.decks[d]!.bosses.find((b) => b.kind === 'queenMumble')!
  for (const d of [0, 1, 2]) {
    const b = part(d)
    place(inner, d, b.x - 40)
    p.use(d)
    b.tell = 1
    p.updateMumble(b, [me])
    if (d === 0) assert.equal(inner.decks[d]!.spits.length, 2)
    if (d === 1) assert.equal(inner.decks[d]!.sacs.length, 1)
    if (d === 2) {
      assert.ok(me.health < 100)
      me.health = 100
      me.y = FLOOR - 35
      b.tell = 1
      p.updateMumble(b, [me])
      assert.equal(me.health, 100, 'jump clears the tail sweep')
    }
  }
  place(inner, 0, part(0).x)
  p.use(0)
  const head = part(0)
  p.strikeBoss(head, head.x, FLOOR - 20, head.hp)
  p.checkClean()
  assert.equal(inner.decks[0]!.clean, false)
  place(inner, 1, part(1).x)
  p.use(1)
  inner.tick += 1199
  p.updateMumbleRegrowth()
  assert.equal(part(0), undefined)
  inner.tick++
  p.updateMumbleRegrowth()
  assert.equal(part(0).hp, part(0).maxHp)
  assert.equal(p.mumblePhase, 1)
  game.render(g2d)
  for (const d of [0, 1, 2]) {
    const b = part(d)
    p.use(d)
    p.strikeBoss(b, b.x, FLOOR - 20, b.hp)
  }
  assert.equal(p.mumblePhase, 2)
  inner.tick += 1200
  p.updateMumbleRegrowth()
  assert.equal(p.mumblePhase, 2)
  assert.equal(
    inner.decks.flatMap((d) => d.bosses).filter((b) => b.kind === 'queenMumble')
      .length,
    3,
    'old timers cannot revive parts after a phase transition',
  )
}

// Script the entire campaign's completion transitions, then check both ending branches.
{
  const { game, inner } = make(109)
  const p = inner as unknown as {
    use(d: number): void
    checkClean(): void
    leaveStation(): void
    launch(): void
    clearedMask: number
    species: Partial<Record<Family, number>>
    ending: { complete: boolean } | null
    terrarium: { page: number } | null
    shift: number
    finishOrbit(): void
  }
  for (let station = 1; station <= 6; station++) {
    assert.equal(game.level, station)
    for (const d of inner.decks) {
      d.critters = []
      d.sacs = []
      d.bosses = []
      d.clean = true
      d.goo = 0
    }
    p.use(0)
    p.checkClean()
    p.leaveStation()
    if (station < 6) p.launch()
  }
  assert.equal(p.clearedMask, 63)
  assert.equal(p.ending?.complete, false)
  game.render(g2d)
  const save = readStationSave(game.save)
  assert.equal(save?.station, 1)
  assert.equal(save?.shift, 1)
  const next = make(110, 1, save)
  next.game.update(frame('a'))
  assert.equal((next.inner as unknown as { shift: number }).shift, 1)
  for (const f of FAMILY_NAMES)
    p.species[f] = FAMILIES[f].grows === false ? 1 : 7
  p.finishOrbit()
  assert.equal(p.ending?.complete, true)
  game.render(g2d)
  p.ending = null
  p.terrarium = { page: 0 }
  for (let i = 0; i < FAMILY_NAMES.length; i++) {
    game.render(g2d)
    game.update(frame('right'))
  }
  assert.equal(p.terrarium?.page, 0)
}

// All three real seat inputs fire into their respective Hive decks, not one shared shot list.
{
  const game = stationSweep.create({
    rng: mulberry32(111),
    sound: quiet,
    demo: false,
    hiScore: 0,
    players: 3,
  }) as ArcadeGameInstance
  const inner = game as unknown as Inner
  const p = inner as unknown as { mumblePhase: number; use(d: number): void }
  inner.startStation(6)
  for (const phase of [1, 2]) {
    for (let seat = 0; seat < 3; seat++) {
      const d = inner.decks[seat]!
      d.critters = []
      d.sacs = []
      const b = d.bosses.find((b) => b.kind === 'queenMumble')!
      assert.equal(b.phase, phase)
      b.hp = 1
      const m = inner.mops[seat]!
      m.deck = seat
      m.x = b.x - 26
      m.y = FLOOR
      m.facing = 1
      m.ride = null
      m.onGround = true
      m.health = 100
    }
    for (let i = 0; i < 8; i++) {
      game.update(idle(), [frame('a'), frame('a'), frame('a')])
      if (p.mumblePhase > phase) break
    }
    assert.equal(p.mumblePhase, phase + 1)
    game.render(g2d)
  }
  const crown = inner.decks[0]!.bosses.find((b) => b.kind === 'queenMumble')!
  crown.hp = 1
  inner.mops[0]!.x = crown.x - 26
  game.update(idle(), [frame('a'), idle(), idle()])
  for (let i = 0; i < 8 && p.mumblePhase !== 4; i++)
    game.update(idle(), [frame('a'), idle(), idle()])
  assert.equal(p.mumblePhase, 4)
}

// Sweep-Off seats start on identical but independently mutable stations.
{
  type Race = Inner & {
    level: number
    over: boolean
    challengeWon: boolean
    elapsed: number
    save: StationSave | null
    checkClean(): void
    use(d: number): void
    selectMode(mode: string, station?: number): void
    scoreBoard: string | null
    races: Race[]
    raceResult: { label: string } | null
    bestTimes: number[]
    launch(): void
  }
  const game = stationSweep.create({
    rng: mulberry32(145),
    sound: quiet,
    demo: false,
    hiScore: 0,
    players: 3,
    selectScreen: true,
  }) as ArcadeGameInstance
  const p = game as unknown as Race
  game.render(g2d)
  p.selectMode('versus', 3)
  assert.equal(p.scoreBoard, null)
  assert.equal(p.races.length, 3)
  const [one, two, three] = p.races as [Race, Race, Race]
  assert.deepEqual(one.decks, two.decks)
  assert.notEqual(one.decks[0], two.decks[0])
  const before = two.mops[0]!.x
  game.update(idle(), [hold('right'), idle(), idle()])
  assert.ok(one.mops[0]!.x > before)
  assert.equal(two.mops[0]!.x, before)
  const clear = (race: Race) => {
    for (const d of race.decks) {
      d.critters = []
      d.sacs = []
      d.bosses = []
      d.goo = 0
      d.clean = true
    }
    race.use(0)
    race.checkClean()
  }
  for (const d of one.decks) {
    d.critters = []
    d.sacs = []
    d.bosses = []
    d.clean = true
  }
  one.decks[0]!.goo = 1
  one.use(0)
  one.checkClean()
  assert.equal(one.challengeWon, false)
  clear(one)
  clear(three)
  assert.equal(two.challengeWon, false)
  game.update(idle(), [idle(), idle(), idle()])
  assert.equal(p.raceResult?.label, 'PHOTO FINISH - TIE!')
  game.render(g2d)
  const { game: speed } = make(146)
  const timed = speed as unknown as Race
  timed.selectMode('speed', 1)
  timed.elapsed = 600
  clear(timed)
  assert.equal(timed.bestTimes[0], 600)
  assert.equal(readStationSave(timed.save)?.bestTimes?.[0], 600)
  assert.equal(timed.scoreBoard, null)
  const { game: night } = make(147)
  const endless = night as unknown as Race
  endless.selectMode('night')
  assert.equal(endless.scoreBoard, 'station-sweep')
  endless.startStation(6)
  endless.launch()
  assert.equal(endless.level, 7)
}
