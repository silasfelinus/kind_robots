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
const shots = process.env.HEDGEHOG_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'hedgehog-crossing',
      width,
      height,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.__hedgehogs?.some((e) => !e.demo))
      const canvas = page.locator('#cabinet canvas').first()
      const snapshot = async (name) => {
        await wait(80)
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
            path: path.join(shots, name + '-' + width + '.png'),
          })
      }
      for (const level of [
        11, 13, 16, 18, 21, 23, 26, 28, 31, 32, 33, 34, 35, 36,
      ]) {
        await page.evaluate((level) => {
          const game = window.__hedgehogs.filter((e) => !e.demo).at(-1).game
          game.startLevel(level)
        }, level)
        await snapshot('country-' + level)
      }
      for (const level of [5, 10, 15, 20, 25, 30]) {
        await page.evaluate((level) => {
          const game = window.__hedgehogs.filter((e) => !e.demo).at(-1).game
          game.offer = null
          game.startLevel(level)
        }, level)
        for (const row of [36, 30, 24, 21, 12]) {
          await page.evaluate((row) => {
            const big = window.__hedgehogs.filter((e) => !e.demo).at(-1)
              .game.big
            big.row = row
            big.camera = Math.max(0, row * 20 - 150)
          }, row)
          await snapshot('big-' + level + '-' + row)
        }
      }
      await page.evaluate(() => {
        const game = window.__hedgehogs.filter((e) => !e.demo).at(-1).game
        game.pantryOpen = true
        game.acorns = 12
      })
      await snapshot('pantry')
      for (const ending of ['normal', 'true', 'spring']) {
        await page.evaluate((ending) => {
          const game = window.__hedgehogs.filter((e) => !e.demo).at(-1).game
          game.pantryOpen = false
          game.finishJourney(ending)
          game.endingTick = 260
        }, ending)
        await snapshot('ending-' + ending)
      }
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Hedgehog Crossing: scrolling Ring Road, Fair and Pantry at three sizes',
)
