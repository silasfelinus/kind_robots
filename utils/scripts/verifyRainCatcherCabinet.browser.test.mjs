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
const shots = process.env.RAIN_CATCHER_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'rain-catcher',
      width,
      height,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        window.__rains?.some((entry) => !entry.demo),
      )
      const canvas = page.locator('#cabinet canvas').first()
      const snapshot = async (name) => {
        await wait(100)
        const rect = await canvas.boundingBox()
        assert.ok(rect && rect.width > 0 && rect.height > 0)
        assert.ok(rect.x >= -1 && rect.x + rect.width <= width + 1)
        if (shots)
          await canvas.screenshot({
            path: path.join(shots, name + '-' + width + '.png'),
          })
      }
      await snapshot('mode-menu')
      await page.keyboard.press('Enter')
      await page.waitForFunction(
        () =>
          !window.__rains.filter((entry) => !entry.demo).at(-1).game.menuOpen,
      )
      await page.evaluate(() => {
        const game = window.__rains.filter((entry) => !entry.demo).at(-1).game
        game.setPlayers(2)
        game.ready = 0
      })
      await snapshot('two-sights')
      for (let wave = 1; wave <= 30; wave++) {
        await page.evaluate((wave) => {
          const game = window.__rains.filter((entry) => !entry.demo).at(-1).game
          game.startWave(wave)
          game.banner = null
          game.ready = 0
        }, wave)
        await snapshot('wave-' + wave)
        if (wave % 5 === 0) {
          for (const phase of [1, 2, 3]) {
            const kind = await page.evaluate((phase) => {
              const game = window.__rains
                .filter((entry) => !entry.demo)
                .at(-1).game
              game.spirit.phase = phase
              game.spirit.cooldown = 1
              game.spirit.volley = 0
              return game.spirit.kind
            }, phase)
            await snapshot(kind + '-phase-' + phase)
          }
        }
      }
      await page.evaluate(() => {
        const game = window.__rains.filter((entry) => !entry.demo).at(-1).game
        game.startWave(10)
        game.ready = 0
        game.spirit.lightning = { launcher: 1, ticks: 60 }
      })
      await snapshot('lightning-warning')
      await page.evaluate(() => {
        const game = window.__rains.filter((entry) => !entry.demo).at(-1).game
        game.startWave(31)
        game.ready = 0
        game.banner = null
      })
      await snapshot('rainbow-garden')
      for (const ending of ['normal', 'true']) {
        await page.evaluate((ending) => {
          const game = window.__rains.filter((entry) => !entry.demo).at(-1).game
          game.golden = ending === 'true' ? 63 : 32
          game.finishTour(ending)
        }, ending)
        await snapshot('credits-' + ending)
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
  'Rain Catcher: thirty waves and eighteen Storm Spirit phases at 390/768/1440',
)
