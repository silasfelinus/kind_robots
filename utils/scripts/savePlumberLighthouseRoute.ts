import assert from 'node:assert/strict'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  HUSH_DOOR_OFFSETS,
  LIGHTHOUSE_GALLERIES,
  LIGHTHOUSE_HUSH,
  SOLID_LEDGE,
  TILE,
  WILDWATER_COURSE_CODES,
  hushDoorOffset,
  hushRoomWidth,
} from '../arcade/games/savePlumberLevels'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

export function lighthouseRoomContains(run: PlumberRun, index: number) {
  const room = LIGHTHOUSE_HUSH.mazeRooms![index]!
  return (
    run.hero.x >= room.col * TILE &&
    run.hero.x < (room.col + hushRoomWidth(room)) * TILE
  )
}

export function walkLighthouse(
  run: PlumberRun,
  col: number,
  frame: (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void,
  rest: (ticks?: number) => void,
) {
  const x = (col + 0.5) * TILE
  const direction = x > run.hero.x ? 1 : -1
  const room = LIGHTHOUSE_GALLERIES.find(
    (gallery) =>
      col >= gallery.col && col < gallery.col + hushRoomWidth(gallery),
  )
  const obstacles = (room?.hops ?? []).map(
    (hop) => (room!.col + hop) * TILE + TILE / 2,
  )
  let hold = 0
  for (let i = 0; i < (room ? 12000 : 300); i++) {
    const error = x - run.hero.x - run.hero.vx * (room ? 4 : 3)
    if (Math.abs(error) < 2 && (!room || run.ground)) break
    const held: ArcadeButton[] = []
    if (room) {
      if (error > 3) held.push('right')
      if (error < -3) held.push('left')
    } else held.push(error > 0 ? 'right' : 'left')
    const approach = obstacles.some((obstacle) => {
      const distance = (obstacle - run.hero.x) * direction
      return distance >= 0 && distance < 42
    })
    const jump = hold === 0 && run.ground && approach
    if (jump) hold = 24
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(held, jump ? ['a'] : [])
  }
  rest()
  assert.ok(Math.abs(run.hero.x - x) < 8, 'reaches tile ' + col)
  assert.ok(run.ground)
}

/** Run the lens chambers with real inputs. The cellar is optional. */
export function driveLighthouseMainRoute(
  lighthouse: PlumberRun,
  includeCellar = false,
) {
  const rooms = LIGHTHOUSE_HUSH.mazeRooms!
  const initialDeaths = lighthouse.deaths
  let frames = 0
  let galleryTicks = 0
  function frame(held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) {
    frames++
    const input = emptyInput()
    for (const key of held) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    lighthouse.update(input)
  }
  function rest(ticks = 24) {
    for (let i = 0; i < ticks; i++) frame()
  }
  function walk(col: number) {
    walkLighthouse(lighthouse, col, frame, rest)
  }
  function door(room: number, side: 'left' | 'right') {
    walk(rooms[room]!.col + hushDoorOffset(rooms[room]!, side))
    frame(['down'], ['down'])
    rest()
  }
  rest()
  walk(10)
  assert.equal(lighthouse.power, 'bottled-storm')
  for (const [index, room] of rooms.entries()) {
    const forward = room.drip
    const back = forward === 'right' ? 'left' : 'right'
    assert.equal(lighthouse.hushDripNow(index), back)
    const gallery = hushRoomWidth(room) > 24
    const started = frames
    if (!gallery) {
      door(index, forward)
      assert.ok(lighthouseRoomContains(lighthouse, index))
    }
    walk(room.col + 12)
    frame(['right'])
    rest()
    frame([], ['x'])
    rest(30)
    assert.equal(lighthouse.hushDripNow(index), forward, 'storm turns lens')
    if (includeCellar && index === 2) {
      const lamp = LIGHTHOUSE_HUSH.wildwater!
      assert.equal(lamp.name, 'Lamp Out')
      walk(64)
      frame(['down'], ['down'])
      rest()
      assert.equal(lighthouse.hero.x, 100 * TILE + TILE / 2)
      assert.equal(lighthouse.darknessActive, false)
      assert.equal(
        lighthouse.foes.filter((foe) => foe.wallpaperShade).length,
        0,
      )
      walk(lamp.tap.col)
      frame([], ['x'])
      assert.ok(lighthouse.lampOutActive)
      assert.ok(lighthouse.darknessActive)
      const shades = lighthouse.foes.filter((foe) => foe.wallpaperShade)
      assert.equal(shades.length, 2)
      const home = shades[0]!.x
      rest(20)
      assert.ok(shades[0]!.x < home, 'standing still releases a shade')
      walk(108)
      for (let i = 0; i < 100 && lighthouse.hero.y + HERO_TALL > 15 * TILE; i++)
        frame(['up'])
      assert.ok(lighthouse.ground)
      assert.equal(lighthouse.hero.y + HERO_TALL, 15 * TILE)
      walk(lamp.pearl.col)
      assert.ok(lighthouse.pearls.has('2-h'))
      assert.ok(WILDWATER_COURSE_CODES.includes('2-h'))
      assert.deepEqual(
        readPlumberFile({
          v: 3,
          active: 0,
          slots: [
            {
              heroine: 3,
              stage: 4,
              node: '2-h',
              score: 0,
              lives: 3,
              tokens: 0,
              pearls: ['2-h'],
            },
            null,
            null,
          ],
        }).slots[0]?.pearls,
        ['2-h'],
      )
      assert.equal(lighthouse.lampOutActive, false)
      assert.equal(lighthouse.darknessActive, false)
      assert.equal(
        lighthouse.foes.filter((foe) => foe.wallpaperShade).length,
        0,
      )
      walk(109)
      for (
        let i = 0;
        i < 180 &&
        !(lighthouse.ground && lighthouse.hero.y + HERO_TALL === 21 * TILE);
        i++
      )
        frame(['left'])
      walk(100)
      frame(['down'], ['down'])
      rest()
      assert.equal(lighthouse.hero.x, 64 * TILE + TILE / 2)
      assert.equal(lighthouse.deaths, initialDeaths)
      // Returning from the cellar resets the beam to the room's entry state.
      // Turn it again before taking the onward door.
      walk(room.col + 12)
      frame(['right'])
      rest()
      frame([], ['x'])
      rest(30)
      assert.equal(lighthouse.hushDripNow(index), forward)
    }
    if (index < rooms.length - 1) {
      door(index, forward)
      assert.ok(lighthouseRoomContains(lighthouse, index + 1))
      if (gallery) galleryTicks += frames - started
    } else {
      const stair = LIGHTHOUSE_HUSH.lighthouseStair!
      for (const step of stair.steps)
        assert.equal(lighthouse.solidAt(step.from, step.row), SOLID_LEDGE)
      rest(stair.ticks)
      assert.equal(lighthouse.lensStairUntil, 0)
      for (const step of stair.steps)
        assert.equal(lighthouse.solidAt(step.from, step.row), 0)
      door(index, forward)
      assert.equal(
        lighthouse.mode,
        'play',
        'floor exit cannot bypass the stair',
      )
      // A new turn recreates the steps even on the return-facing sweep;
      // the next forward sweep refreshes the entire two-second window.
      walk(room.col + 12)
      frame(['right'])
      rest()
      frame([], ['x'])
      rest(30)
      rest(20)
      frame([], ['x'])
      for (let i = 0; i < 30 && lighthouse.hushDripNow(index) !== forward; i++)
        frame()
      assert.equal(lighthouse.hushDripNow(index), forward)
      assert.ok(lighthouse.lensStairUntil > lighthouse.tick)
      function hop(col: number, row: number) {
        const target = (col + 0.5) * TILE
        for (let i = 0; i < 65; i++) {
          const error = target - lighthouse.hero.x - lighthouse.hero.vx * 5
          const held: ArcadeButton[] = ['a']
          if (error > 3) held.push('right')
          if (error < -3) held.push('left')
          frame(held, i === 0 ? ['a'] : [])
          if (i > 0 && lighthouse.ground) break
        }
        assert.equal(lighthouse.hero.y + HERO_TALL, row * TILE)
      }
      hop(82, 18)
      hop(room.col + HUSH_DOOR_OFFSETS[forward], 15)
      assert.ok(lighthouse.lensStairUntil > lighthouse.tick)
      frame(['down'], ['down'])
      assert.ok(lighthouse.cleared.includes('2-h'))
    }
  }
  assert.ok(lighthouse.checkpoints[0]?.reached, 'keeper study checkpoint')
  assert.equal(lighthouse.deaths, initialDeaths)
  assert.ok(galleryTicks >= 3000, 'both long wings must be traversed')
  return { frames, galleryTicks }
}
