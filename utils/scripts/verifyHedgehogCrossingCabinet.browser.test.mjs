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
      const state = () =>
        page.evaluate(() => {
          const game = window.__hedgehogs.filter((e) => !e.demo).at(-1).game
          return {
            mode: game.runMode,
            cursor: game.modeMenu,
            medalPage: game.medalPage,
            board: game.scoreBoard,
          }
        })
      const tap = async (key) => {
        await page.keyboard.down(key)
        await wait(70)
        await page.keyboard.up(key)
        await wait(90)
      }
      await page.waitForFunction(
        () =>
          window.__hedgehogs.filter((e) => !e.demo).at(-1).game.modeMenu === 0,
      )
      await snapshot('mode-selector')
      await tap('ArrowDown')
      assert.equal((await state()).cursor, 1)
      await tap('Space')
      assert.equal((await state()).mode, 'endless')
      assert.equal((await state()).board, 'hedgehog-crossing')
      await snapshot('endless')
      for (const mode of ['daily', 'classic', 'coop']) {
        await page.evaluate((mode) => {
          const game = window.__hedgehogs.filter((e) => !e.demo).at(-1).game
          if (mode === 'coop') game.seatCount = 4
          game.startMode(mode)
        }, mode)
        assert.equal((await state()).mode, mode)
        if (mode === 'daily')
          assert.match((await state()).board, /^hedgehog-crossing-daily-/)
        await snapshot(mode)
      }
      await page.evaluate(() => {
        const game = window.__hedgehogs.filter((e) => !e.demo).at(-1).game
        game.startMode('journey')
        game.modeMenu = 5
      })
      // A short key press can land entirely between frames on a loaded CI runner.
      // Retry only while the intended menu item is still selected.
      for (let attempt = 0; attempt < 3; attempt++) {
        const current = await state()
        if (current.medalPage) break
        assert.equal(current.cursor, 5, 'medal board remains selected')
        await tap('Space')
        await page
          .waitForFunction(
            () =>
              window.__hedgehogs.filter((e) => !e.demo).at(-1).game.medalPage,
            null,
            { timeout: 1000 },
          )
          .catch(() => {})
      }
      assert.equal((await state()).medalPage, true)
      await snapshot('medals')
      await tap('ArrowDown')
      await snapshot('medals-region-2')
      await page.evaluate(() => {
        const game = window.__hedgehogs.filter((e) => !e.demo).at(-1).game
        game.startMode('journey')
      })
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
