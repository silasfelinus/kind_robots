import assert from 'node:assert/strict'
import {
  CampaignSlotCloud,
  type SlotCopy,
} from '../../stores/helpers/campaignSlotCloud'
import {
  isArcadeCloudKey,
  parseArcadeCloudSave,
} from '../../server/utils/arcadeSaveCodec'
import { rainbowSlotKey } from '../arcade/games/rainbowSaveSlots'
import {
  CABINET_PROGRESS_KEYS,
  MASTERY_GAMES,
  masteryCloudKey,
  campaignKeysFor,
  ghostSlotKey,
  ghostSlotSummary,
  rainbowHangarKey,
} from '../arcade/campaignCloudKeys'
import { findArcadeGame } from '../arcade/games'
import {
  RAINBOW_DIFFICULTY_NAMES,
  RAINBOW_ENDING_PARTS,
  RAINBOW_FOCUS,
  RAINBOW_LOADOUTS,
  RAINBOW_MASTERY,
  rainbowMedal,
  readRainbowSave,
} from '../arcade/games/rainbowLoadouts'
import {
  RAINBOW_DIFFICULTY,
  RECOVERY_CACHE,
  createRainbowPrincessPreview,
  isRainbowCheckpoint,
} from '../arcade/games/rainbowPrincessPreview'
import { emptyInput } from '../arcade/types'
import type { ArcadeDifficulty, InputFrame } from '../arcade/types'

// Conductor rainbow t-010: the four ships' focused weapon families (Rose Needle, Prism Thread, Halo Link and
// Comet Arc), per-Act medals, the cabinet's mastery ladder, and the save kept at every checkpoint (t-031),
// offered back as a continue/new menu that resumes the campaign there with its score, rescues and difficulty.

function seeded(seed = 1234) {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}
const create = (
  opts: {
    players?: number
    demo?: boolean
    resume?: unknown
    difficulty?: ArcadeDifficulty
    mastery?: string[]
  } = {},
) =>
  createRainbowPrincessPreview({
    players: opts.players ?? 1,
    demo: opts.demo ?? false,
    rng: seeded(),
    sound: { play() {} },
    hiScore: 0,
    difficulty: opts.difficulty,
    resume: opts.resume,
    mastery: opts.mastery,
  })
const keys = (
  held: Partial<InputFrame['held']>,
  pressed: Partial<InputFrame['pressed']> = {},
) => {
  const frame = emptyInput()
  Object.assign(frame.held, held)
  Object.assign(frame.pressed, pressed)
  return frame
}

// The registry: the ladder, the difficulty names and the focus line.
const meta = findArcadeGame('rainbow-bullet-hell-space-princess')
assert.equal(meta?.mastery, RAINBOW_MASTERY)
assert.deepEqual(meta?.difficulty, [...RAINBOW_DIFFICULTY_NAMES])
assert.ok(meta?.howTo.some((line) => line.includes('NEEDLE')))
assert.equal(RAINBOW_LOADOUTS.length, 4)
const ids = RAINBOW_MASTERY.map((goal) => goal.id)
assert.equal(new Set(ids).size, ids.length, 'ladder ids are unique')
for (const id of ids) assert.match(id, /^[a-z0-9-]{1,40}$/)
assert.deepEqual(
  RAINBOW_MASTERY.find((goal) => goal.id === 'every-ending')?.parts,
  RAINBOW_ENDING_PARTS,
)
assert.equal(rainbowMedal(0, 3), 'gold')
assert.equal(rainbowMedal(2, 0), 'silver')
assert.equal(rainbowMedal(2, 1), 'bronze')

// Focused fire: each seat's own family. Unfocused fire is unchanged (no family shots).
{
  const game = create({ players: 4 })
  const focused = keys({ a: true, b: true })
  for (let i = 0; i < 3; i++)
    game.update(focused, [focused, focused, focused, focused])
  const shots = game.snapshot.shots
  const bySeat = (seat: number) => shots.filter((shot) => shot.seat === seat)
  assert.ok(
    bySeat(0).length && bySeat(0).every((shot) => shot.kind === 'needle'),
  )
  assert.equal(bySeat(0)[0]!.damage, RAINBOW_FOCUS.needle.damage)
  assert.equal(bySeat(0)[0]!.vx, RAINBOW_FOCUS.needle.speed)
  const thread = bySeat(1)[0]!
  assert.equal(thread.kind, 'thread')
  assert.equal(thread.pierce, RAINBOW_FOCUS.thread.pierce, 'power 1 thread')
  const links = bySeat(2)
  assert.equal(links.length, 3)
  assert.ok(links.every((shot) => shot.kind === 'link'))
  // The two drone shots converge on the ship's line, crossing crossAt ahead.
  const drones = links.filter((shot) => shot.vy !== 0)
  assert.equal(drones.length, 2)
  assert.ok(
    drones.every(
      (shot) =>
        Math.sign(shot.vy) ===
        -Math.sign(shot.y - links.find((s) => s.vy === 0)!.y),
    ),
  )
  const arcs = bySeat(3)
  assert.ok(
    arcs.some(
      (shot) =>
        shot.kind === 'arc' && shot.bounces === RAINBOW_FOCUS.arc.bounces,
    ),
  )

  const open = create({ players: 4 })
  const plain = keys({ a: true })
  for (let i = 0; i < 3; i++) open.update(plain, [plain, plain, plain, plain])
  assert.ok(open.snapshot.shots.length)
  assert.ok(
    open.snapshot.shots.every((shot) => shot.kind === undefined),
    'unfocused fire is unchanged',
  )
}

// A Comet Arc spark glances off the wall; a Prism Thread passes through a craft and flies on.
{
  const game = create({ players: 4 })
  const focused = keys({ a: true, b: true })
  let glanced = false
  let pierced = false
  for (let i = 0; i < 4000 && !(glanced && pierced); i++) {
    game.update(focused, [focused, focused, focused, focused])
    for (const shot of game.snapshot.shots) {
      if (
        shot.kind === 'arc' &&
        shot.bounces !== undefined &&
        shot.bounces < RAINBOW_FOCUS.arc.bounces
      )
        glanced = true
      if (shot.kind === 'thread' && (shot.struck?.length ?? 0) > 0) {
        // Power adds a craft to the thread's reach, and each craft it passes uses one up.
        const reach = shot.pierce! + shot.struck!.length
        assert.ok(
          reach >= RAINBOW_FOCUS.thread.pierce &&
            reach <= RAINBOW_FOCUS.thread.pierce + 2,
        )
        assert.equal(
          new Set(shot.struck).size,
          shot.struck!.length,
          'never the same craft twice',
        )
        pierced = true
      }
    }
  }
  assert.ok(glanced, 'an arc spark glanced off a wall')
  assert.ok(pierced, 'a thread passed through a craft')
}

// The whole campaign in the demo: a medal for every Act, a save at every checkpoint, none after THE END.
const allSaves: unknown[] = []
const saves: unknown[] = []
{
  const game = create({ demo: true })
  let last: unknown
  for (let frame = 0; frame < 400000 && !game.over; frame++) {
    game.update(emptyInput())
    const save = game.save
    if (save !== undefined && save !== last) {
      last = save
      allSaves.push(save)
      if (
        save === null ||
        (save as { checkpoint: { frame: number } }).checkpoint.frame === 0
      )
        saves.push(save)
    }
  }
  assert.ok(game.over, 'the demo reaches THE END')
  const medals = game.snapshot.medals
  for (let act = 1; act <= 9; act++)
    assert.equal(
      medals[act as 1],
      'gold',
      `the demo (never hit) wins gold in act ${act}`,
    )
  assert.equal(saves.length, 9, 'eight Act starts, then cleared')
  assert.ok(
    allSaves.length > 40,
    `every section and boss checkpoint is kept too (${allSaves.length})`,
  )
  for (const slot of [0, 1, 2]) {
    const key = rainbowSlotKey(slot)!
    assert.ok(isArcadeCloudKey(key))
    const stored = await parseArcadeCloudSave(key, allSaves[0])
    assert.deepEqual(stored, readRainbowSave(allSaves[0], isRainbowCheckpoint))
    assert.equal(await parseArcadeCloudSave(key, { v: 42 }), null)
  }
  assert.equal(isArcadeCloudKey('rainbow-bullet-hell-space-princess-s4'), false)
  assert.equal(isArcadeCloudKey('zuzu-ghost-trail-s3'), true)
  assert.equal(isArcadeCloudKey('zuzu-ghost-trail-s4'), false)
  assert.equal(await parseArcadeCloudSave('zuzu-ghost-trail', {}), null)
  assert.equal(
    await parseArcadeCloudSave('zuzu-ghost-trail', {
      v: 1,
      weapon: 'toString',
      relics: [],
      score: 0,
      lives: 3,
    }),
    null,
  )
  assert.equal(
    await parseArcadeCloudSave(rainbowSlotKey(0)!, 'x'.repeat(8193)),
    null,
  )
  // Every mid-Act save reads back as the checkpoint it was, Act I's sections included.
  for (const save of allSaves.slice(0, -1)) {
    const raw = JSON.parse(JSON.stringify(save))
    const read = readRainbowSave(raw, isRainbowCheckpoint)
    assert.ok(read, JSON.stringify(raw.checkpoint))
    assert.equal(read.checkpoint.act, raw.checkpoint.act)
    assert.equal(read.checkpoint.frame, raw.checkpoint.frame)
    assert.ok(
      isRainbowCheckpoint(
        read.checkpoint.act,
        read.checkpoint.frame,
        read.checkpoint,
      ),
    )
  }
  assert.ok(
    allSaves.some(
      (save) =>
        (save as { checkpoint: { act: number; frame: number } }).checkpoint
          ?.act === 1,
    ),
    'Act I keeps its section checkpoints',
  )
  assert.equal(saves.at(-1), null, 'THE END clears the save')
  saves.slice(0, 8).forEach((save, i) => {
    const read = readRainbowSave(JSON.parse(JSON.stringify(save)))
    assert.ok(read, `the act ${i + 2} save reads back`)
    assert.equal(read.checkpoint.act, i + 2)
    assert.equal(read.checkpoint.frame, 0)
    assert.equal(Object.keys(read.medals).length, i + 1)
  })
  // The demo meets goals but never reports them.
  assert.deepEqual(game.mastered, [])
  assert.ok(game.snapshot.earned.includes('first-light'))
  assert.ok(game.snapshot.earned.includes('gold-wing'))
  assert.ok(game.snapshot.earned.includes('the-end'))
  assert.ok(game.snapshot.earned.some((id) => id.startsWith('ending-')))
}

// Bad saves are never offered.
for (const bad of [
  null,
  'act 3',
  { v: 2 },
  { ...(saves[1] as object), difficulty: 'legendary' },
  {
    ...(saves[1] as object),
    checkpoint: { ...(saves[1] as { checkpoint: object }).checkpoint, act: 1 },
  },
  {
    ...(saves[1] as object),
    checkpoint: {
      ...(saves[1] as { checkpoint: object }).checkpoint,
      frame: 40,
    },
  },
  {
    ...(saves[1] as object),
    checkpoint: {
      ...(saves[1] as { checkpoint: object }).checkpoint,
      act: 1,
      frame: 1501,
    },
  },
  {
    ...(saves[1] as object),
    checkpoint: {
      ...(saves[1] as { checkpoint: object }).checkpoint,
      wreckRoute: 'moon',
    },
  },
  {
    ...(saves[1] as object),
    checkpoint: {
      ...(saves[1] as { checkpoint: object }).checkpoint,
      score: -5,
    },
  },
]) {
  assert.equal(readRainbowSave(bad), null, JSON.stringify(bad)?.slice(0, 60))
  assert.equal(create({ resume: bad }).snapshot.resumeMenu, null)
}
// The demo ignores a save.
assert.equal(create({ demo: true, resume: saves[1] }).snapshot.resumeMenu, null)

// Continue: the menu waits, ignores the starting press, then resumes the saved Act start.
for (const [index, act] of [
  [0, 'S02'],
  [3, 'S05'],
  [7, 'S09'],
] as const) {
  const save = {
    ...(JSON.parse(JSON.stringify(saves[index])) as {
      difficulty: ArcadeDifficulty
      checkpoint: { score: number }
    }),
    difficulty: 'easy' as const,
  }
  const game = create({ resume: save, difficulty: 'hard' })
  assert.equal(game.snapshot.resumeMenu, 0, 'continue is highlighted first')
  game.update(keys({}, { a: true }))
  assert.equal(
    game.snapshot.resumeMenu,
    0,
    'the press that started the game does not choose',
  )
  for (let i = 0; i < 30; i++) game.update(emptyInput())
  assert.equal(game.snapshot.tick, 0, 'the world waits behind the menu')
  game.update(keys({}, { a: true }))
  assert.equal(game.snapshot.resumeMenu, null)
  assert.equal(game.snapshot.act, act)
  assert.equal(game.snapshot.score, save.checkpoint.score)
  assert.equal(
    game.snapshot.difficulty,
    'easy',
    'the save keeps its difficulty',
  )
  assert.equal(game.snapshot.ships[0]!.lives, RAINBOW_DIFFICULTY.easy.lives)
  for (let i = 0; i < 250; i++) game.update(emptyInput())
  assert.equal(game.snapshot.act, act, 'the resumed Act runs')
  assert.equal(game.save, undefined, 'a continued Act start is not saved again')
  for (let i = 0; i < 600 && game.save === undefined; i++)
    game.update(emptyInput())
  const next = readRainbowSave(game.save, isRainbowCheckpoint)
  assert.ok(next, 'the next checkpoint of the resumed Act is kept')
  assert.equal(`S0${next.checkpoint.act}`, act)
  assert.ok(next.checkpoint.frame > 0)
}

// t-031: returning mid-Act puts the crew back at the last checkpoint passed, not at the Act's start.
{
  const actFrame = (game: ReturnType<typeof create>) => {
    const snap = game.snapshot
    const frames = [
      snap.tick,
      snap.actTwoFrame,
      snap.actThreeFrame,
      snap.actFourFrame,
      snap.actFiveFrame,
      snap.actSixFrame,
      snap.actSevenFrame,
      snap.actEightFrame,
      snap.finaleFrame,
    ]
    return frames[snap.checkpoint.act - 1]!
  }
  const mid = allSaves.filter(
    (save) =>
      save !== null &&
      (save as { checkpoint: { frame: number } }).checkpoint.frame > 0,
  ) as Array<{ checkpoint: { act: number; frame: number; score: number } }>
  const picks = [
    mid.find((save) => save.checkpoint.act === 1)!,
    mid.find((save) => save.checkpoint.act === 3)!,
    mid.filter((save) => save.checkpoint.act === 6).at(-1)!,
    mid.filter((save) => save.checkpoint.act === 9).at(-1)!,
  ]
  for (const save of picks) {
    const { act, frame, score } = save.checkpoint
    const game = create({ resume: JSON.parse(JSON.stringify(save)) })
    assert.equal(game.snapshot.resumeMenu, 0)
    for (let i = 0; i < 25; i++) game.update(emptyInput())
    game.update(keys({}, { a: true }))
    assert.equal(game.snapshot.resumeMenu, null)
    assert.equal(game.snapshot.checkpoint.act, act)
    assert.equal(game.snapshot.checkpoint.frame, frame)
    assert.equal(game.snapshot.score, score)
    game.update(emptyInput())
    assert.equal(
      actFrame(game),
      frame,
      `act ${act} resumes on its checkpoint frame ${frame}`,
    )
    assert.equal(
      game.save,
      undefined,
      'the resumed checkpoint is not saved again',
    )
    for (let i = 0; i < 600; i++) game.update(emptyInput())
    const expectedRoute =
      'lighthouseFrame' in save.checkpoint ? 'X3' : `S0${act}`
    assert.equal(
      game.snapshot.act,
      expectedRoute,
      'the resumed Act or earned X3 detour keeps flying',
    )
    assert.ok(actFrame(game) > frame, 'its clock runs on from the checkpoint')
  }
  // The flight log names where the save will fly from.
  assert.ok(isRainbowCheckpoint(1, 1500))
  assert.ok(!isRainbowCheckpoint(1, 0), 'Act I from the top is a new flight')
  assert.ok(!isRainbowCheckpoint(1, 1501))
  assert.ok(!isRainbowCheckpoint(10, 0))
}

// New flight: down, then A, starts over at Act I and keeps the cabinet's difficulty.
{
  const game = create({ resume: saves[4], difficulty: 'hard' })
  for (let i = 0; i < 25; i++) game.update(emptyInput())
  game.update(keys({}, { down: true }))
  assert.equal(game.snapshot.resumeMenu, 1)
  game.update(keys({}, { a: true }))
  assert.equal(game.snapshot.resumeMenu, null)
  game.update(emptyInput())
  assert.equal(game.snapshot.act, 'S01')
  assert.equal(game.snapshot.score, 0)
  assert.equal(game.snapshot.difficulty, 'hard')
}

// U12 Recovery Cache: a life lost above power 1 drops that power level just ahead for four seconds, for its
// own pilot alone; flying into it restores the level, and an untouched cache fades.
{
  /** Chase the nearest pickup while firing, until power 2; then sit still and fire until a life is lost. */
  const flyToCache = (game: ReturnType<typeof create>) => {
    for (let frame = 0; frame < 30000; frame++) {
      const ship = game.snapshot.ships[0]!
      const target =
        ship.power < 2
          ? [...game.snapshot.pickups]
              .filter((p) => p.kind === 'power')
              .sort((p, q) => p.x - q.x)[0]
          : undefined
      const held: Partial<InputFrame['held']> = { a: true }
      if (target) {
        held.up = target.y < ship.y - 3
        held.down = target.y > ship.y + 3
        held.left = target.x < ship.x - 3
        held.right = target.x > ship.x + 3
      }
      const lives = ship.lives
      const power = ship.power
      game.update(keys(held))
      if (game.snapshot.ships[0]!.lives < lives) return power
    }
    return 0
  }
  const game = create()
  const before = flyToCache(game)
  assert.ok(
    before >= 2,
    `the pilot powered up (${before}) and then lost a life`,
  )
  const after = game.snapshot
  assert.equal(after.ships[0]!.power, before - 1, 'the life took a power level')
  assert.equal(after.caches.length, 1, 'and dropped it as a cache')
  const cache = after.caches[0]!
  assert.equal(cache.seat, 0)
  assert.ok(cache.x > after.ships[0]!.x, 'just ahead of the pilot')
  // Fly into it.
  for (let i = 0; i < 120 && game.snapshot.caches.length; i++) {
    const ship = game.snapshot.ships[0]!
    game.update(
      keys({
        right: cache.x > ship.x + 2,
        left: cache.x < ship.x - 2,
        down: cache.y > ship.y + 2,
        up: cache.y < ship.y - 2,
      }),
    )
  }
  assert.equal(game.snapshot.caches.length, 0)
  assert.equal(game.snapshot.ships[0]!.power, before, 'the cache restores it')

  // Left alone, it fades after four seconds.
  const idle = create()
  flyToCache(idle)
  assert.equal(idle.snapshot.caches.length, 1)
  const backward = keys({ left: true })
  const born = idle.snapshot.caches[0]!.age
  for (let i = born; i < RECOVERY_CACHE.frames - 1; i++) idle.update(backward)
  assert.equal(
    idle.snapshot.caches.length,
    1,
    'still there at 4 s less a frame',
  )
  idle.update(backward)
  assert.equal(idle.snapshot.caches.length, 0, 'gone at 4 s')
}

console.log(
  `rainbow loadouts: ok (needle/thread/link/arc, pierce and glance, ${RAINBOW_MASTERY.length}-rung ladder, gold medals and saves at every checkpoint, mid-Act continue/new menu, recovery cache)`,
)

// Cross-device checkpoint reconciliation, using the same revision and timestamp
// protocol as the real account endpoint. A tombstone is never a missing row.
{
  const cache = new Map<string, unknown>()
  const server = new Map<string, SlotCopy>()
  let now = 1000
  let offline = false
  let conflict = false
  let holdGet: (() => void) | null = null
  let pause = false
  const make = (deviceCache = cache) =>
    new CampaignSlotCloud({
      read(owner, key) {
        return deviceCache.get(owner + ':' + key)
      },
      write(owner, key, copy) {
        deviceCache.set(owner + ':' + key, copy)
      },
      async get(token, key) {
        if (offline) throw Error('offline')
        if (pause)
          await new Promise<void>((resolve) => {
            holdGet = resolve
          })
        return server.get(token + ':' + key) ?? null
      },
      async put(token, key, save, revision) {
        if (offline) throw Error('offline')
        const id = token + ':' + key
        const remote = server.get(id)
        if (conflict) {
          conflict = false
          server.set(id, {
            save: { newer: true },
            revision: (remote?.revision ?? -1) + 1,
            updatedAt: new Date(++now).toISOString(),
          })
          throw { status: 409 }
        }
        if ((remote?.revision ?? null) !== revision) throw { status: 409 }
        const ack = {
          revision: (revision ?? -1) + 1,
          updatedAt: new Date(++now).toISOString(),
        }
        server.set(id, { ...ack, save })
        return ack
      },
      changed() {},
      now: () => now,
    })
  const first = make()
  for (const game of MASTERY_GAMES) {
    const key = masteryCloudKey(game)!
    assert.ok(key.length <= 40 && isArcadeCloudKey(key))
    assert.deepEqual(
      await parseArcadeCloudSave(key, { v: 1, goals: ['b', 'a', 'a'] }),
      { v: 1, goals: ['a', 'b'] },
    )
    assert.equal(
      await parseArcadeCloudSave(key, { v: 1, goals: ['not an id'] }),
      null,
    )
  }
  assert.equal(isArcadeCloudKey('m-unknown'), false)
  assert.equal(CABINET_PROGRESS_KEYS.length, 27)
  for (const slug of CABINET_PROGRESS_KEYS) {
    assert.deepEqual(campaignKeysFor(slug), [slug])
    assert.ok(isArcadeCloudKey(slug))
    assert.equal(await parseArcadeCloudSave(slug, { v: 999 }), null)
    assert.equal(
      await parseArcadeCloudSave(slug, { v: 1, payload: 'x'.repeat(9000) }),
      null,
    )
  }
  for (const slug of [
    'kind-pinball',
    'zuzu-pinball',
    'crate-stack-shuffle',
    'lamp-lighter-run',
    'dune-digger-dash',
    'not-a-cabinet',
  ]) {
    assert.deepEqual(campaignKeysFor(slug), [])
    assert.equal(isArcadeCloudKey(slug), false)
  }
  const quilt = await parseArcadeCloudSave('quilt-quest', {
    v: 1,
    completed: 63,
    golden: 1,
    run: { level: 7, score: 12000, lives: 3, thimbles: 0, nextMult: 1 },
  })
  assert.ok(quilt)
  const rain = await parseArcadeCloudSave('rain-catcher', {
    v: 2,
    medals: [1, 0, 0, 0, 0, 0],
    dailyDate: '2026-12-08',
    dailyBest: 1200,
  })
  assert.deepEqual(rain, {
    v: 2,
    medals: [1, 0, 0, 0, 0, 0],
    dailyDate: '2026-12-08',
    dailyBest: 1200,
  })
  const garden = await parseArcadeCloudSave('glitch-garden', {
    v: 1,
    reached: 2,
    trowels: [],
  })
  assert.ok(garden)
  assert.equal(ghostSlotKey(0), 'zuzu-ghost-trail')
  assert.equal(ghostSlotKey(2), 'zuzu-ghost-trail-s3')
  assert.equal(ghostSlotKey(3), null)
  assert.equal(ghostSlotSummary(null), 'New trail')
  assert.equal(ghostSlotSummary({ act: '1a', tier: 2 }), 'New trail')
  assert.equal(ghostSlotSummary({ act: 's1a1', tier: 2 }), 'S1A1 · T2 · 0%')
  assert.equal(campaignKeysFor('zuzu-ghost-trail').length, 3)
  assert.equal(campaignKeysFor('rainbow-bullet-hell-space-princess').length, 7)
  const hangarKey = rainbowHangarKey(0)!
  const otherHangar = rainbowHangarKey(1)!
  const ghost = ghostSlotKey(2)!
  const hangar = {
    v: 1,
    medals: { 1: 'gold', 2: 'silver' },
    upgrades: ['shield'],
    callSign: 'NOVA',
  }
  assert.ok(isArcadeCloudKey(hangarKey))
  assert.equal(isArcadeCloudKey('rainbow-hangar-s4'), false)
  assert.deepEqual(await parseArcadeCloudSave(hangarKey, hangar), hangar)
  assert.equal(await parseArcadeCloudSave(hangarKey, { v: 42 }), null)
  const key = rainbowSlotKey(0)!
  const second = rainbowSlotKey(1)!
  const mastery = masteryCloudKey('kind-pinball')!
  first.select('guest')
  assert.deepEqual(
    first.load('guest', mastery, { v: 1, goals: ['guest-goal'] }),
    { v: 1, goals: ['guest-goal'] },
  )
  assert.deepEqual(first.load('guest', key, { legacy: 1 }), { legacy: 1 })
  first.select('alice')
  assert.equal(
    first.load('alice', mastery, { v: 1, goals: ['guest-goal'] }),
    undefined,
  )
  first.record('alice', 'alice', mastery, { v: 1, goals: ['first-device'] })
  await first.sync('alice', 'alice', mastery)
  assert.equal(first.load('alice', key, { legacy: 1 }), undefined)
  first.record('alice', 'alice', key, { act: 1 })
  await first.sync('alice', 'alice', key)
  assert.deepEqual(server.get('alice:' + key)?.save, { act: 1 })
  first.record('alice', 'alice', second, { act: 2 })
  await first.sync('alice', 'alice', second)
  first.record('alice', 'alice', hangarKey, hangar)
  await first.sync('alice', 'alice', hangarKey)
  first.record('alice', 'alice', otherHangar, {
    v: 1,
    medals: {},
    upgrades: [],
  })
  await first.sync('alice', 'alice', otherHangar)
  const { ACTS } = await import('../arcade/ghostTrail/campaign')
  const ghostSave = await parseArcadeCloudSave(ghost, {
    v: 1,
    act: ACTS[1]!.id,
    score: 500,
    lives: 3,
    weapon: 'kunai',
    relics: [],
    continued: true,
    tier: 2,
  })
  assert.ok(ghostSave)
  first.record('alice', 'alice', ghost, ghostSave)
  await first.sync('alice', 'alice', ghost)
  for (const [slug, save] of [
    ['quilt-quest', quilt],
    ['rain-catcher', rain],
    ['glitch-garden', garden],
  ] as const) {
    first.record('alice', 'alice', slug, save)
    await first.sync('alice', 'alice', slug)
  }
  const device = make(new Map<string, unknown>())
  device.select('alice')
  await device.sync('alice', 'alice', mastery)
  assert.deepEqual(device.load('alice', mastery), {
    v: 1,
    goals: ['first-device'],
  })
  offline = true
  device.record('alice', 'alice', mastery, {
    v: 1,
    goals: ['first-device', 'second-device'],
  })
  await device.sync('alice', 'alice', mastery)
  offline = false
  now += 100
  first.record('alice', 'alice', mastery, {
    v: 1,
    goals: ['first-device', 'third-goal'],
  })
  await first.sync('alice', 'alice', mastery)
  await device.sync('alice', 'alice', mastery)
  await first.sync('alice', 'alice', mastery)
  const allGoals = {
    v: 1,
    goals: ['first-device', 'second-device', 'third-goal'],
  }
  assert.deepEqual(server.get('alice:' + mastery)?.save, allGoals)
  assert.deepEqual(first.load('alice', mastery), allGoals)
  for (const [slug, save] of [
    ['quilt-quest', quilt],
    ['rain-catcher', rain],
    ['glitch-garden', garden],
  ] as const) {
    await device.sync('alice', 'alice', slug)
    assert.deepEqual(device.load('alice', slug), save)
  }
  await device.sync('alice', 'alice', hangarKey)
  await device.sync('alice', 'alice', ghost)
  assert.deepEqual(device.load('alice', hangarKey), hangar)
  assert.deepEqual(device.load('alice', ghost), ghostSave)
  await device.sync('alice', 'alice', key)
  assert.deepEqual(device.load('alice', key), { act: 1 })
  offline = true
  now += 50
  device.record('alice', 'alice', key, null)
  await device.sync('alice', 'alice', key)
  assert.equal(device.load('alice', key), undefined)
  offline = false
  await device.sync('alice', 'alice', key)
  assert.equal(server.get('alice:' + key)?.save, null)
  await first.sync('alice', 'alice', key)
  assert.equal(first.load('alice', key), undefined)
  assert.deepEqual(server.get('alice:' + second)?.save, { act: 2 })
  first.select('bob')
  assert.equal(first.load('bob', mastery), undefined)
  assert.equal(first.load('bob', 'quilt-quest'), undefined)
  assert.equal(first.load('bob', 'rain-catcher'), undefined)
  assert.equal(first.load('bob', key), undefined)
  assert.equal(first.load('bob', hangarKey, hangar), undefined)
  assert.equal(first.load('bob', ghost), undefined)
  pause = true
  const pending = first.sync('bob', 'bob', key)
  first.select('alice')
  pause = false
  ;(holdGet as (() => void) | null)?.()
  await pending
  assert.equal(first.load('alice', key), undefined)
  now += 50
  conflict = true
  first.record('alice', 'alice', key, { old: true })
  await first.sync('alice', 'alice', key)
  assert.deepEqual(first.load('alice', key), { newer: true })
  device.record('alice', 'alice', hangarKey, null)
  await device.sync('alice', 'alice', hangarKey)
  assert.equal(server.get('alice:' + hangarKey)?.save, null)
  assert.ok(server.get('alice:' + otherHangar)?.save)
  assert.ok(server.get('alice:' + ghost)?.save)
  device.record('alice', 'alice', 'quilt-quest', null)
  await device.sync('alice', 'alice', 'quilt-quest')
  assert.equal(server.get('alice:quilt-quest')?.save, null)
  assert.deepEqual(server.get('alice:rain-catcher')?.save, rain)
  first.select('guest')
  assert.deepEqual(first.load('guest', key), { legacy: 1 })
}
console.log(
  'Rainbow and Ghost Trail: scoped checkpoint cloud reconciliation and erase tombstones',
)
