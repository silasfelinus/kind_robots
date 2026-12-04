import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import {
  bundleCabinetFixture,
  openCabinet,
  wait,
} from './arcadeCabinetFixture.mjs'

// Staged renderer fixtures, not a claim of a continuous campaign clear.
const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
})
const shots = process.env.SEED_BURST_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'seed-burst',
      width,
      height,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        window.__seedBursts?.some((entry) => !entry.demo),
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
      for (let step = 0; step < 37; step++) {
        const state = await page.evaluate((step) => {
          const game = window.__seedBursts
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.offer = null
          game.shed = null
          game.ending = null
          game.clear = 0
          game.over = false
          game.buildStep(step)
          game.card = 0
          game.banner = null
          return { level: game.level, id: game.step.plan.plot.id }
        }, step)
        assert.equal(state.level, step + 1)
        assert.ok(state.id)
        await snapshot('tour-' + step + '-' + state.id)
      }
      await page.evaluate(() => {
        const game = window.__seedBursts
          .filter((entry) => !entry.demo)
          .at(-1).game
        game.buildStep(32)
        game.card = 0
        game.litLamps = new Set(game.lamps)
      })
      await snapshot('midnight-lit')
      await page.evaluate(() => {
        const game = window.__seedBursts
          .filter((entry) => !entry.demo)
          .at(-1).game
        game.buildStep(7)
        game.card = 0
        game.shed = { cursor: 0, note: '', ticks: 600 }
      })
      await snapshot('potting-shed')
      await page.keyboard.press('KeyX')
      // Stage the medal page independently of the user's customized key map.
      await page.evaluate(() => {
        const game = window.__seedBursts
          .filter((entry) => !entry.demo)
          .at(-1).game
        game.medalBoard = true
      })
      await snapshot('medal-board')
      for (const ending of ['normal', 'true']) {
        await page.evaluate((ending) => {
          const game = window.__seedBursts
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.shed = null
          game.medalBoard = false
          game.finishTour(ending)
        }, ending)
        await snapshot(ending + '-ending')
      }
      await page.evaluate(() => {
        const game = window.__seedBursts
          .filter((entry) => !entry.demo)
          .at(-1).game
        game.ending = null
        game.modeMenu = true
        game.modeCursor = 0
      })
      await snapshot('mode-menu')
      await page.evaluate(() => {
        const game = window.__seedBursts
          .filter((entry) => !entry.demo)
          .at(-1).game
        game.medalBoard = true
        game.medalSeason = 3
      })
      await snapshot('winter-medals-from-menu')
      await page.evaluate(() => {
        const game = window.__seedBursts
          .filter((entry) => !entry.demo)
          .at(-1).game
        game.medalBoard = false
      })
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Space')
      await page.waitForFunction(
        () =>
          window.__seedBursts.filter((entry) => !entry.demo).at(-1).game
            .mode === 'endless',
      )
      await snapshot('endless')
      await page.evaluate(() => {
        const game = window.__seedBursts
          .filter((entry) => !entry.demo)
          .at(-1).game
        game.modeMenu = true
        game.trialMenu = true
        game.modeCursor = 2
      })
      await snapshot('plot-trials-menu')
      await page.keyboard.press('Space')
      await page.waitForFunction(
        () =>
          window.__seedBursts.filter((entry) => !entry.demo).at(-1).game
            .mode === 'trial',
      )
      await snapshot('plot-trial')
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Seed Burst: 37 Tour stages, two endings, medals, shed and modes at 390/768/1440',
)
