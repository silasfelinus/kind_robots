import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import {
  bundleCabinetFixture,
  openCabinet,
  wait,
} from './arcadeCabinetFixture.mjs'

const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
})
const shots = process.env.PETAL_POST_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'petal-post',
      width,
      height,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        window.__petals?.some((entry) => !entry.demo),
      )
      const canvas = page.locator('#cabinet canvas').first()
      const snapshot = async (name) => {
        await wait(80)
        const rect = await canvas.boundingBox()
        assert.ok(rect && rect.width > 0 && rect.height > 0, name)
        assert.ok(rect.x >= -1 && rect.x + rect.width <= width + 1, name)
        assert.ok(rect.y >= -1 && rect.y + rect.height <= height + 1, name)
        if (shots)
          await canvas.screenshot({
            path: path.join(shots, name + '-' + width + '.png'),
          })
      }
      await snapshot('mode-menu')
      // The engine test drives input continuously. Stage each weekday and
      // newspaper here to inspect the actual cabinet renderer at all sizes.
      for (let day = 1; day <= 28; day++) {
        const houses = await page.evaluate((day) => {
          const game = window.__petals
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.startDay(day)
          game.banner = null
          game.dayEnd = 0
          game.by = game.houses[0].y + 75
          return game.houses.length
        }, day)
        assert.equal(houses, [12, 13, 14, 14, 15, 16, 16][(day - 1) % 7])
        await snapshot('day-' + day)
        await page.evaluate(() => {
          const game = window.__petals
            .filter((entry) => !entry.demo)
            .at(-1).game
          for (const house of game.houses) {
            house.subscriber = true
            house.delivered = true
            house.bloom = 3
          }
          game.endDay()
        })
        await snapshot('gazette-' + day)
      }
      await page.evaluate(() => {
        const game = window.__petals.filter((entry) => !entry.demo).at(-1).game
        game.wallet = 900
        game.depotOpen = true
        game.dayEnd = 0
      })
      await snapshot('depot')
      await page.keyboard.press('Space')
      await page.waitForFunction(
        () =>
          window.__petals.filter((entry) => !entry.demo).at(-1).game
            .capacity === 12,
      )
      await page.evaluate(() => {
        const game = window.__petals.filter((entry) => !entry.demo).at(-1).game
        game.stampBook = true
      })
      await snapshot('stamp-book')
      for (const day of [21, 28]) {
        await page.evaluate((day) => {
          const game = window.__petals.filter((e) => !e.demo).at(-1).game
          game.startDay(day)
          game.hazards = []
          game.inBonus = true
          game.by = game.bonusEnd - 1
        }, day)
        await page.waitForFunction(
          () =>
            window.__petals.filter((e) => !e.demo).at(-1).game.sunday !== null,
        )
        await snapshot('sunday-' + day)
      }
      await page.evaluate(() => {
        const game = window.__petals.filter((entry) => !entry.demo).at(-1).game
        game.startDay(29)
        game.banner = null
        game.by = game.houses[0].y + 75
      })
      await snapshot('valley-day')
      for (const ending of ['normal', 'true']) {
        await page.evaluate((ending) => {
          const game = window.__petals
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.ending = ending
          game.endingTicks = 0
        }, ending)
        await snapshot('valley-' + ending + '-ending')
      }
      await page.evaluate(() => {
        const game = window.__petals.filter((e) => !e.demo).at(-1).game
        game.ending = null
        game.modeMenu = true
        game.courseSelect = true
        game.courseCursor = 3
      })
      await snapshot('course-picker')
      await page.evaluate(() => {
        const game = window.__petals.filter((e) => !e.demo).at(-1).game
        game.startCourse()
      })
      await snapshot('course-challenge')
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
  // Real cabinet split keyboard and actual preferences, not a staged seat count.
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'petal-post',
      width,
      height,
      seats: 2,
      storage: { 'kr-arcade-prefs': { players: { 'petal-post': 2 } } },
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.__petals?.some((e) => !e.demo))
      await page.keyboard.press('Space')
      await page.waitForFunction(() => {
        const game = window.__petals.filter((e) => !e.demo).at(-1).game
        return game.mode === 'double' && !game.modeMenu
      })
      const before = await page.evaluate(() => {
        const g = window.__petals.filter((e) => !e.demo).at(-1).game
        return [g.bx, g.partnerX]
      })
      await page.keyboard.down('ArrowRight')
      await wait(180)
      await page.keyboard.up('ArrowRight')
      const after = await page.evaluate(() => {
        const g = window.__petals.filter((e) => !e.demo).at(-1).game
        return [g.bx, g.partnerX]
      })
      assert.equal(after[0], before[0])
      assert.ok(after[1] > before[1], 'seat 2 controls its own rider')
      const canvas = page.locator('.cabinet-canvas').first()
      const rect = await canvas.boundingBox()
      assert.ok(
        rect &&
          rect.x >= -1 &&
          rect.y >= -1 &&
          rect.x + rect.width <= width + 1 &&
          rect.y + rect.height <= height + 1,
      )
      if (shots)
        await canvas.screenshot({
          path: path.join(shots, 'double-round-' + width + '.png'),
        })
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log('Petal Post: six authored routes and Gazettes at 390/768/1440')
