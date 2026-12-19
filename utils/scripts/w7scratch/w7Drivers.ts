// Scratch only (not committed): World 7 course drivers lifted from the
// accepted per-course witnesses deleted in KR #7616. Button frames only.
import assert from 'node:assert/strict'
import {
  BAZAAR_DRAIN,
  BAZAAR_ROADS,
  BAZAAR_VENDOR_ROW,
  CLOCK_SPIRE_GALLERY_LENGTH,
  CLOCK_SPIRE_GALLERY_START,
  HUSH_FLOOR_ROW,
  LAUNDRY,
  TEAHOUSE,
  TEAHOUSE_PATROLS,
  TEAHOUSE_ROOM_WIDTH,
  TEAHOUSE_ROOMS,
  TEAHOUSE_SCREEN_OFFSET,
  TEAHOUSE_WHISTLE_TICKS,
  TILE,
  hushDoorOffset,
} from '../../arcade/games/savePlumberLevels'
import {
  PAGODA_STEAM_TEST,
  PAGODA_TIERS,
  STEEPWELL_ARENA,
} from '../../arcade/games/savePlumberPagoda'
import type { PlumberRun } from '../../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../../arcade/types'
import { feetRow, frame, jumpTo, pilotUntil, walkTo } from './savePlumberCanopiesRoute'
import { ventAtCol, waitForCork } from './savePlumberVentSlalomRoute'

const modeOf = (run: PlumberRun): string => run.mode
const pilotOf = (run: PlumberRun) =>
  run as unknown as { pilotInput(): InputFrame }

export function drivePilot(run: PlumberRun, limit = 60 * 400) {
  const pilot = pilotOf(run)
  for (let i = 0; i < limit && modeOf(run) === 'play'; i++)
    run.update(pilot.pilotInput())
}

export function driveBazaarRefusal(run: PlumberRun) {
  const { grate, outlet, decks, valve } = BAZAAR_DRAIN
  const lastVendor = BAZAAR_ROADS.at(-1)!.vendor
  pilotUntil(run, () => run.ground && run.hero.x / TILE >= lastVendor, 60 * 300)
  assert.equal(modeOf(run), 'play')
  assert.equal(feetRow(run), BAZAAR_VENDOR_ROW, 'at the last vendor')
  pilotUntil(run, () => run.ground && run.hero.x / TILE >= grate.col - 8)
  assert.equal(modeOf(run), 'play', 'reached the grate')
  assert.equal(run.bazaarRoad, null, 'no vendor paid')
  walkTo(run, grate.col - 2)
  assert.ok(jumpTo(run, grate.col + 0.5, grate.row), 'onto the drain grate')
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), outlet.col)
  for (let i = 0; i < 8; i++) frame(run)
  for (const deck of decks)
    assert.ok(jumpTo(run, deck.from + 2.5, deck.row), `tower deck ${deck.row}`)
  walkTo(run, valve.col + 0.5)
  frame(run, [], ['down'])
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.clearedExit, 'secret')
}

export function driveTeahouse(run: PlumberRun) {
  const roomIndex = () => Math.floor(run.hero.x / (TEAHOUSE_ROOM_WIDTH * TILE))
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
      }
      run.update(input)
      assert.equal(modeOf(run), 'play', room.name + ' stays playable')
    }
    for (let i = 0; i < 12 && modeOf(run) === 'play'; i++) frame(run)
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
    frame(run, [], ['down'])
    for (let i = 0; i < 8; i++) frame(run)
  }
  for (const [index, room] of TEAHOUSE_ROOMS.entries()) {
    assert.equal(roomIndex(), index)
    const patrol = TEAHOUSE_PATROLS.find((p) => p.room === index)
    if (patrol) {
      cross(room.col + patrol.knight + 0.5)
      for (let i = 0; i < 160; i++) frame(run)
    }
    if (room.name === 'Shadow Cabinet')
      cross(room.col + TEAHOUSE_SCREEN_OFFSET + 8.5)
    if (room.name === 'Moonlit Veranda') {
      const wild = TEAHOUSE.wildwater!
      cross(wild.tap.col + 0.5)
      frame(run, [], ['x'])
      assert.ok(run.wildwaterActive)
      assert.ok(jumpTo(run, room.col + 116.5, 18))
      walkTo(run, room.col + 118.5)
      assert.ok(jumpTo(run, room.col + 122.5, 15))
      walkTo(run, room.col + 124.5)
      jumpTo(run, wild.pearl.col + 0.5, 12)
      for (let i = 0; i < 120 && !run.ground; i++) frame(run)
    }
    slide(index)
    const side = room.drip === 'left' ? 'right' : 'left'
    door(index, side)
  }
  assert.equal(modeOf(run), 'clear')
}

function crossTierAnnex(run: PlumberRun, tier: (typeof PAGODA_TIERS)[number]) {
  for (const [index, col] of tier.crossings.entries()) {
    walkTo(run, col - 3.5)
    waitForCork(run, col, 90)
    walkTo(run, col + 3.5)
    const gap = tier.gaps[index]
    if (gap) {
      walkTo(run, gap.from - 1.5)
      assert.ok(jumpTo(run, gap.to + 2.5, tier.floor), 'jump roof gap')
    }
  }
}

export function drivePagoda(run: PlumberRun) {
  for (const [index, tier] of PAGODA_TIERS.entries()) {
    if (index > 0) {
      walkTo(run, tier.from - 1.5)
      assert.ok(jumpTo(run, tier.from + 2.5, tier.floor))
    }
    walkTo(run, tier.vent - 3.5)
    waitForCork(run, tier.vent, 90)
    walkTo(run, tier.vent + 3.5)
    crossTierAnnex(run, tier)
  }
  walkTo(run, STEEPWELL_ARENA.gate + 5.5)
  assert.ok(run.locked)
  const boss = run.boss!
  assert.equal(boss.name, 'Sir Steepwell')
  const state = () => boss.state as string
  for (let hp = 3; hp > 0; hp--) {
    for (let i = 0; i < 400 && state() !== 'tell'; i++) frame(run)
    assert.equal(state(), 'tell')
    for (let i = 0; i < 600 && state() !== 'recover'; i++) {
      const dx = boss.x - run.hero.x
      const jump = run.ground && Math.abs(dx) < 85
      frame(run, jump || run.hero.vy < 0 ? ['a'] : [], jump ? ['a'] : [])
    }
    for (let i = 0; i < 40 && !run.ground; i++) frame(run)
    jumpTo(run, boss.x / TILE, STEEPWELL_ARENA.floor)
    for (let i = 0; i < 60 && boss.hp === hp; i++) frame(run)
    assert.equal(boss.hp, hp - 1, `Steepwell strike ${hp}`)
  }
  for (let i = 0; i < 400 && !run.steepwellOpen; i++) frame(run)
  assert.ok(run.steepwellOpen)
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
    assert.fail('vents never quiet')
  }
  for (const [index, tier] of PAGODA_STEAM_TEST.tiers.entries()) {
    if (index > 0) {
      walkTo(run, tier.from - 1.5)
      assert.ok(jumpTo(run, tier.from + 1.5, tier.floor))
    }
    const first = tier.vents[0]!
    const last = tier.vents[tier.vents.length - 1]!
    walkTo(run, first - 2.5)
    waitQuiet(tier.vents, 30 + (last - first) * 10)
    walkTo(run, last + 2.5)
  }
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) frame(run, ['right'])
  assert.equal(modeOf(run), 'clear')
}

export function driveLaundry(run: PlumberRun) {
  const L = LAUNDRY
  const jumpAt = [
    ...L.gaps.map((gap) => gap.from - 3),
    L.tower.step.from - 2,
    L.tower.from - 2,
  ].sort((a, b) => a - b)
  const used = new Set<number>()
  let ticks = 0
  while (
    modeOf(run) === 'play' &&
    run.hero.x < (L.testLine.from - 1.5) * TILE &&
    ticks < 60 * 200
  ) {
    const col = run.hero.x / TILE
    const due = jumpAt.find((at) => col >= at && col < at + 2 && !used.has(at))
    const held: ArcadeButton[] = ['right']
    if (due !== undefined && run.ground) {
      used.add(due)
      frame(run, [...held, 'a'], ['a'])
    } else if (jumpAt.some((at) => used.has(at) && col >= at && col < at + 3))
      frame(run, [...held, 'a'])
    else frame(run, held)
    ticks++
  }
  assert.equal(modeOf(run), 'play', 'reach the final line')
  walkTo(run, L.testLine.from - 1.5)
  assert.ok(jumpTo(run, L.testLine.from + 2.5, L.testLine.row))
  const line = L.testLine
  for (let count = 0; count < 3; count++) {
    for (let i = 0; i < 180 && !run.laundryDive; i++) frame(run)
    assert.ok(run.laundryDive, 'final canopy tell')
    const target = run.laundryDive!.x / TILE
    const middle = (line.from + line.to + 1) / 2
    walkTo(run, target < middle ? target + 4 : target - 4)
    for (let i = 0; i < 100 && run.laundryDive; i++) frame(run)
  }
  assert.equal(run.laundryTestDodges, 3)
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) frame(run, ['right'])
  assert.equal(modeOf(run), 'clear')
}

export function driveClockSpire(run: PlumberRun) {
  const galleryEnd = CLOCK_SPIRE_GALLERY_START + CLOCK_SPIRE_GALLERY_LENGTH
  pilotUntil(run, () => run.hero.x >= galleryEnd * TILE, 60 * 300)
  pilotUntil(run, () => modeOf(run) === 'clear', 60 * 90)
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.boss?.hp, 0)
}

/** 7-3 on the pilot, with ordinary short hops over the spine's last pits
 * when a carried Springstep would overshoot the pilot's landing guess. */
export function driveBazaar(run: PlumberRun) {
  if (run.power !== 'springstep') return drivePilot(run)
  pilotUntil(
    run,
    () => run.ground && run.hero.x / TILE >= 1728 && feetRow(run) === 6,
    60 * 300,
  )
  assert.equal(modeOf(run), 'play')
  walkTo(run, 1736.5)
  for (const col of [1749.5, 1756.5, 1765.5]) assert.ok(jumpTo(run, col, 12) || jumpTo(run, col, 12), 'hop ' + col)
  drivePilot(run)
}
