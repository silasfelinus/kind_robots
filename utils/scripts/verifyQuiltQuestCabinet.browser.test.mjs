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
const shots = process.env.QUILT_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'quilt-quest',
      width,
      height,
      seats: 1,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.__quilts?.some((e) => !e.demo))
      const canvas = page.locator('#cabinet canvas').first()
      const snapshot = async (name) => {
        await wait(70)
        const rect = await canvas.boundingBox()
        assert.ok(
          rect &&
            rect.width > 0 &&
            rect.height > 0 &&
            rect.x >= -1 &&
            rect.y >= -1 &&
            rect.x + rect.width <= width + 1 &&
            rect.y + rect.height <= height + 1,
        )
        if (shots)
          await canvas.screenshot({
            path: path.join(shots, name + '-' + width + '.png'),
          })
      }
      await snapshot('mode-select')
      await page.evaluate(() => {
        const g = window.__quilts.filter((e) => !e.demo).at(-1).game
        g.menu = null
        g.startCampaign()
      })
      for (let level = 1; level <= 31; level++) {
        await page.evaluate((level) => {
          const g = window.__quilts.filter((e) => !e.demo).at(-1).game
          g.startLevel(level)
          g.banner = null
          g.pausePin = 1000
        }, level)
        await snapshot('block-' + level)
      }
      await page.evaluate(() => {
        const g = window.__quilts.filter((e) => !e.demo).at(-1).game
        g.menu = 'gallery'
      })
      await snapshot('heirloom-gallery')
      for (const truth of [false, true]) {
        await page.evaluate((truth) => {
          const g = window.__quilts.filter((e) => !e.demo).at(-1).game
          g.saved = {
            v: 1,
            completed: 2 ** (truth ? 31 : 30) - 1,
            golden: truth ? 31 : 15,
            run: {
              level: 32,
              score: 12345,
              lives: 3,
              thimbles: 0,
              nextMult: 1,
            },
          }
          g.menu = 'ending'
          g.ending = true
          g.credits = false
        }, truth)
        await snapshot(truth ? 'true-ending' : 'normal-ending')
        await page.evaluate(() => {
          window.__quilts.filter((e) => !e.demo).at(-1).game.credits = true
        })
        await snapshot(truth ? 'true-credits' : 'normal-credits')
      }
      await page.evaluate(() => {
        const g = window.__quilts.filter((e) => !e.demo).at(-1).game
        g.menu = 'workroom'
        g.workroom.buttons = 5
      })
      await snapshot('workroom')
      await page.evaluate(() => {
        const g = window.__quilts.filter((e) => !e.demo).at(-1).game
        g.menu = 'medals'
        g.medalPage = 0
      })
      await snapshot('medal-board')
      await page.evaluate(() => {
        const g = window.__quilts.filter((e) => !e.demo).at(-1).game
        g.startDaily('2026-12-08')
      })
      await snapshot('daily-quilt')
      for (const level of [9, 11, 13, 15, 17, 19, 21, 27]) {
        await page.evaluate((level) => {
          const game = window.__quilts.filter((e) => !e.demo).at(-1).game
          game.dailyDay = null
          game.dailyBlock = null
          game.startLevel(level)
          game.pausePin = 1000
          game.banner = null
        }, level)
        await snapshot('endless-' + level)
      }
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
    const coop = await openCabinet(browser, fixture, {
      slug: 'quilt-quest',
      width,
      height,
      seats: 2,
      storage: { 'kr-arcade-prefs': { players: { 'quilt-quest': 2 } } },
    })
    try {
      await coop.page.keyboard.press('Enter')
      await coop.page.waitForFunction(() =>
        window.__quilts?.some((e) => !e.demo),
      )
      await coop.page.waitForFunction(
        () => window.__quilts.filter((e) => !e.demo).at(-1).game.seats === 2,
      )
      await coop.page.evaluate(() => {
        const game = window.__quilts.filter((e) => !e.demo).at(-1).game
        game.startCoop()
        game.pausePin = 1000
        game.banner = null
      })
      assert.equal(
        await coop.page.evaluate(
          () => !!window.__quilts.filter((e) => !e.demo).at(-1).game.partner,
        ),
        true,
      )
      const canvas = coop.page.locator('#cabinet canvas').first()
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
          path: path.join(shots, 'two-needles-' + width + '.png'),
        })
      await coop.page.evaluate(() => {
        const game = window.__quilts.filter((e) => !e.demo).at(-1).game
        game.startWar()
        game.banner = null
      })
      assert.equal(
        await coop.page.evaluate(
          () => window.__quilts.filter((e) => !e.demo).at(-1).game.war,
        ),
        true,
      )
      if (shots)
        await canvas.screenshot({
          path: path.join(shots, 'quilt-war-' + width + '.png'),
        })
      assert.deepEqual(coop.errors, [])
    } finally {
      await coop.context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Quilt Quest: thirty-one authored blocks and gallery at three widths',
)
