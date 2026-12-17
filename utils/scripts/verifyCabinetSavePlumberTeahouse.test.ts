import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  HUSH_FLOOR_ROW,
  TEAHOUSE,
  TEAHOUSE_NODE_ID,
  TEAHOUSE_PATROLS,
  TEAHOUSE_ROOM_WIDTH,
  TEAHOUSE_ROOMS,
  TEAHOUSE_SCREEN_OFFSET,
  TEAHOUSE_WHISTLE_TICKS,
  TILE,
  WILDWATER_COURSE_CODES,
  SOLID_LEDGE,
  hushDoorOffset,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  TEAHOUSE_ART,
  TEAHOUSE_CABINET_HEIGHT,
  TEAHOUSE_GARDEN_ALPHA,
  TEAHOUSE_GARDEN_FADE,
  TEAHOUSE_KETTLE_HEIGHT,
  teahouseArt,
  teahouseCabinetSlot,
  teahouseGardenFade,
  teahouseKettleSlot,
} from '../arcade/games/savePlumberArt'
import {
  PLUMBER_DELIVERY_ART,
  TEAHOUSE_DELIVERY_CANDIDATES,
  parsePlumberKeeperKeys,
} from '../arcade/games/savePlumberArtDelivery'
import {
  mapNode,
  nodeBuilt,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

assert.equal(optionalCourseAtNode(TEAHOUSE_NODE_ID), TEAHOUSE)
assert.ok(nodeBuilt(mapNode(TEAHOUSE_NODE_ID)))
assert.equal(stageNode(TEAHOUSE_NODE_ID)?.id, TEAHOUSE_NODE_ID)
assert.ok(GEAR_COURSE_CODES.includes(TEAHOUSE_NODE_ID))
assert.ok(WILDWATER_COURSE_CODES.includes(TEAHOUSE_NODE_ID))
const stage = parseStage(TEAHOUSE)
assert.equal(stage.spawns.filter((s) => s.kind === 'gear').length, 1)
assert.equal(stage.spawns.filter((s) => s.kind === 'checkpoint').length, 1)
assert.equal(TEAHOUSE.secretExit, undefined)
assert.deepEqual(
  stage.spawns
    .filter((s) => s.kind === 'tea-kettle-knight')
    .map(({ col, row }) => ({ col, row })),
  TEAHOUSE_PATROLS.map(({ room, knight }) => ({
    col: room * TEAHOUSE_ROOM_WIDTH + knight,
    row: 12,
  })),
)
// Twelve wide rooms, the Tea Room checkpoint mid-house, and every room
// furnished with folding screens on both sides of its sliding screen.
assert.equal(TEAHOUSE_ROOMS.length, 12)
assert.equal(
  TEAHOUSE_ROOMS.findIndex((r) => r.name === 'Tea Room'),
  5,
)
for (const room of TEAHOUSE_ROOMS) {
  assert.equal(room.width, TEAHOUSE_ROOM_WIDTH)
  const hops = room.hops ?? []
  assert.ok(hops.filter((h) => h < TEAHOUSE_SCREEN_OFFSET).length >= 3)
  assert.ok(hops.filter((h) => h > TEAHOUSE_SCREEN_OFFSET).length >= 3)
  for (const hop of hops)
    assert.equal(TEAHOUSE.rows[20]![room.col + hop], 'B', room.name + ' screen')
}
const timings: number[] = []

for (const heroine of [0, 3]) {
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
          stage: CAMPAIGN.findIndex((s) => s.code === '7-2'),
          node: TEAHOUSE_NODE_ID,
          done: ['7-1', '7-2', '7-3'],
          score: 0,
          lives: 3,
          tokens: 0,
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
  assert.equal(run.stage.code, TEAHOUSE_NODE_ID)
  const start = run.tick
  let jumps = 0
  const roomIndex = () => Math.floor(run.hero.x / (TEAHOUSE_ROOM_WIDTH * TILE))
  /** Real input along the floor, hopping each folding screen in the way. */
  const cross = (col: number) => {
    const room = TEAHOUSE_ROOMS[roomIndex()]!
    const x = col * TILE
    const obstacles = (room.hops ?? []).map(
      (hop) => (room.col + hop) * TILE + TILE / 2,
    )
    let hold = 0
    for (let tick = 0; tick < 6000; tick++) {
      if (Math.abs(run.hero.x - x) < 3 && run.ground) break
      const input = emptyInput()
      const error = x - run.hero.x - run.hero.vx * 4
      if (error > 3) input.held.right = true
      if (error < -3) input.held.left = true
      const direction = Math.sign(x - run.hero.x)
      const approach = obstacles.some((ox) => {
        const distance = (ox - run.hero.x) * direction
        return distance >= 0 && distance < 42
      })
      if (hold > 0) {
        input.held.a = true
        hold--
      } else if (run.ground && approach) {
        input.held.a = input.pressed.a = true
        hold = 24
        jumps++
      }
      run.update(input)
      assert.equal(mode(), 'play', room.name + ' stays playable')
    }
    for (let i = 0; i < 12 && mode() === 'play'; i++) frame(run)
    assert.ok(Math.abs(run.hero.x - x) < 6, room.name + ' reached ' + col)
  }
  const slide = (index: number) => {
    cross(TEAHOUSE_ROOMS[index]!.col + TEAHOUSE_SCREEN_OFFSET + 0.5)
    assert.equal(feetRow(run), HUSH_FLOOR_ROW)
    frame(run, [], ['x'])
  }
  const door = (index: number, side: 'left' | 'right') => {
    const room = TEAHOUSE_ROOMS[index]!
    cross(room.col + hushDoorOffset(room, side) + 0.5)
    assert.equal(feetRow(run), HUSH_FLOOR_ROW)
    frame(run, [], ['down'])
    for (let i = 0; i < 8; i++) frame(run)
  }

  // Before sliding, even the door hinted by the old shadow cannot advance.
  door(0, TEAHOUSE_ROOMS[0]!.drip)
  assert.equal(roomIndex(), 0)
  for (const [index, room] of TEAHOUSE_ROOMS.entries()) {
    assert.equal(roomIndex(), index)
    const patrol = TEAHOUSE_PATROLS.find((p) => p.room === index)
    if (patrol) {
      cross(room.col + patrol.knight + 0.5)
      const knight = run.foes.find(
        (foe) =>
          foe.kind === 'tea-kettle-knight' &&
          Math.floor(foe.homeX / TILE) === room.col + patrol.knight,
      )!
      assert.ok(knight)
      const startX = knight.x
      let moved = false
      for (let i = 0; i < 160; i++) {
        frame(run)
        if (Math.abs(knight.x - startX) > 2) moved = true
      }
      assert.ok(moved, 'the balcony knight patrols during real play')
      assert.equal(knight.y, 13 * TILE)
      assert.equal(run.deaths, 0)
    }
    if (room.name === 'Shadow Cabinet') {
      cross(room.col + TEAHOUSE_SCREEN_OFFSET + 8.5)
      assert.ok(run.gears.has(TEAHOUSE_NODE_ID))
    }
    if (room.name === 'Moonlit Veranda') {
      const wild = TEAHOUSE.wildwater!
      cross(wild.tap.col + 0.5)
      for (const step of wild.steps)
        assert.equal(run.solidAt(step.from, step.row), 0)
      frame(run, [], ['x'])
      assert.ok(run.wildwaterActive)
      for (const step of wild.steps)
        assert.equal(run.solidAt(step.from, step.row), SOLID_LEDGE)
      assert.ok(jumpTo(run, room.col + 116.5, 18))
      walkTo(run, room.col + 118.5)
      assert.ok(jumpTo(run, room.col + 122.5, 15))
      walkTo(run, room.col + 124.5)
      // The last ledge vanishes as the Pearl is collected, so witness the
      // reward and safe landing instead of requiring a standing final tile.
      jumpTo(run, wild.pearl.col + 0.5, 12)
      for (let i = 0; i < 120 && !run.ground; i++) frame(run)
      assert.ok(run.pearls.has(TEAHOUSE_NODE_ID))
      assert.equal(run.wildwaterActive, false)
      for (const step of wild.steps)
        assert.equal(run.solidAt(step.from, step.row), 0)
      assert.equal(feetRow(run), HUSH_FLOOR_ROW)
    }
    slide(index)
    const side = room.drip === 'left' ? 'right' : 'left'
    assert.equal(run.hushDripNow(index), side)
    if (index === TEAHOUSE_ROOMS.length - 1) {
      for (let i = 0; i <= TEAHOUSE_WHISTLE_TICKS; i++) frame(run)
      assert.equal(run.hushDripNow(index), room.drip)
      door(index, side)
      assert.equal(mode(), 'play')
      assert.equal(roomIndex(), index)
      slide(index)
      const slid = run.tick
      cross(room.col + hushDoorOffset(room, side) + 0.5)
      const crossing = run.tick - slid
      assert.ok(crossing < TEAHOUSE_WHISTLE_TICKS, 'beats the kettle')
      assert.ok(
        TEAHOUSE_WHISTLE_TICKS - crossing < 300,
        `the whistle stays tight: ${crossing} of ${TEAHOUSE_WHISTLE_TICKS}`,
      )
    }
    door(index, side)
  }
  assert.equal(mode(), 'clear')
  assert.equal(run.deaths, 0)
  const seconds = (run.tick - start) / 60
  const screens = TEAHOUSE_ROOMS.reduce((n, r) => n + (r.hops?.length ?? 0), 0)
  console.log(
    `Paper Lantern Teahouse connected heroine ${heroine}: ${seconds.toFixed(2)} s, ${run.deaths} deaths, ${jumps} folding-screen hops (${screens} screens)`,
  )
  // GEN2-WORLDS 7-h is a 4.5 minute course; this deliberate replay also
  // waits out a balcony patrol twice and one full kettle whistle.
  assert.ok(seconds >= 210 && seconds <= 300, `connected replay ${seconds}s`)
  assert.ok(jumps >= screens / 2, 'the route crosses the furnished halves')
  timings.push(seconds)
  for (let i = 0; i < 1200 && mode() !== 'map'; i++) frame(run)
  assert.equal(mode(), 'map')
  assert.ok(run.done.has(TEAHOUSE_NODE_ID))
  assert.ok(run.gears.has(TEAHOUSE_NODE_ID))
  assert.ok(run.pearls.has(TEAHOUSE_NODE_ID))
  assert.ok(!run.secrets.has(TEAHOUSE_NODE_ID))
}

console.log(
  `Paper Lantern Teahouse (${timings.map((t) => t.toFixed(1)).join(' s, ')} s): twelve furnished rooms, balcony patrols, connected screen route, hidden Gear, expired and retried whistle, two heroines`,
)

// The reviewed Teahouse keepers (Conductor PAPER-LANTERN-TEAHOUSE ledger,
// 2026-12-17 PT) are opt-in delivery candidates wired to 7-h only. The paper
// halls original (84076, people silhouettes) was rejected; the reviewed
// replacement (84082) is pinned as the base plate.
{
  const keepers = {
    teahousePaperHalls: [84082, 290382, 'teahouse-paper-halls'],
    teahouseSlidingScreen: [84077, 290367, 'teahouse-sliding-screen'],
    teahouseGardenPavilion: [84078, 290368, 'teahouse-garden-pavilion'],
    teahouseShadowCabinet: [84079, 290369, 'teahouse-shadow-cabinet'],
    teahouseWhistleKettle: [84080, 290370, 'teahouse-whistle-kettle'],
  } as const
  assert.deepEqual(
    Object.keys(TEAHOUSE_DELIVERY_CANDIDATES).sort(),
    Object.keys(keepers).sort(),
  )
  for (const [key, [job, image, slug]] of Object.entries(keepers)) {
    const keeper =
      TEAHOUSE_DELIVERY_CANDIDATES[
        key as keyof typeof TEAHOUSE_DELIVERY_CANDIDATES
      ]
    assert.deepEqual(keeper, {
      path: `/images/arcade/save-the-plumber/props/${slug}.webp`,
      job,
      image,
    })
    assert.equal(
      PLUMBER_DELIVERY_ART[key as keyof typeof PLUMBER_DELIVERY_ART],
      keeper,
    )
    assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  }
  assert.ok(
    !Object.values(PLUMBER_DELIVERY_ART).some(
      (art) => (art.job as number) === 84076,
    ),
    'the rejected paper halls render is never a delivery keeper',
  )
  assert.deepEqual(teahouseArt(TEAHOUSE_NODE_ID), {
    halls: TEAHOUSE_DELIVERY_CANDIDATES.teahousePaperHalls.path,
    screen: TEAHOUSE_DELIVERY_CANDIDATES.teahouseSlidingScreen.path,
    garden: TEAHOUSE_DELIVERY_CANDIDATES.teahouseGardenPavilion.path,
    cabinet: TEAHOUSE_DELIVERY_CANDIDATES.teahouseShadowCabinet.path,
    kettle: TEAHOUSE_DELIVERY_CANDIDATES.teahouseWhistleKettle.path,
  })
  assert.equal(teahouseArt(TEAHOUSE_NODE_ID), TEAHOUSE_ART)
  assert.equal(teahouseArt('7-3'), null)

  // The cabinet stands on the hush floor, centred on the one hidden Gear.
  const gear = stage.spawns.find((s) => s.kind === 'gear')!
  const cabinet = teahouseCabinetSlot()
  assert.equal(cabinet.x, (gear.col + 0.5) * TILE)
  assert.equal(cabinet.y, HUSH_FLOOR_ROW * TILE)
  assert.equal(cabinet.h, TEAHOUSE_CABINET_HEIGHT)
  const cabinetRoom = TEAHOUSE_ROOMS.findIndex(
    (r) => r.name === 'Shadow Cabinet',
  )
  assert.equal(Math.floor(gear.col / TEAHOUSE_ROOM_WIDTH), cabinetRoom)

  // The kettle sits on the floor of the final, timed Whistling Screen room,
  // clear of its sliding screen and of every folding screen.
  const last = TEAHOUSE_ROOMS.length - 1
  assert.equal(TEAHOUSE_ROOMS[last]!.name, 'Whistling Screen')
  const kettle = teahouseKettleSlot()
  const kettleCol = Math.floor(kettle.x / TILE)
  assert.equal(Math.floor(kettleCol / TEAHOUSE_ROOM_WIDTH), last)
  assert.equal(kettle.y, HUSH_FLOOR_ROW * TILE)
  assert.equal(kettle.h, TEAHOUSE_KETTLE_HEIGHT)
  const local = kettleCol % TEAHOUSE_ROOM_WIDTH
  assert.ok(Math.abs(local - TEAHOUSE_SCREEN_OFFSET) >= 3)
  assert.ok(!(TEAHOUSE_ROOMS[last]!.hops ?? []).includes(local))

  // The garden pavilion fades in over the Garden Pavilion room only.
  const garden =
    TEAHOUSE_ROOMS.findIndex((r) => r.name === 'Garden Pavilion') *
    TEAHOUSE_ROOM_WIDTH
  assert.equal(teahouseGardenFade(TEAHOUSE_NODE_ID, garden), null)
  assert.equal(
    teahouseGardenFade(TEAHOUSE_NODE_ID, garden + TEAHOUSE_ROOM_WIDTH / 2)
      ?.alpha,
    TEAHOUSE_GARDEN_ALPHA,
  )
  assert.equal(
    teahouseGardenFade(TEAHOUSE_NODE_ID, garden + TEAHOUSE_GARDEN_FADE / 2)
      ?.over,
    TEAHOUSE_ART.garden,
  )
  assert.equal(teahouseGardenFade(TEAHOUSE_NODE_ID, garden - 1), null)
  assert.equal(
    teahouseGardenFade(TEAHOUSE_NODE_ID, garden + TEAHOUSE_ROOM_WIDTH + 1),
    null,
  )
  assert.equal(teahouseGardenFade('7-3', garden + 128), null)
  console.log('Paper Lantern Teahouse reviewed art keepers: OK')
}
