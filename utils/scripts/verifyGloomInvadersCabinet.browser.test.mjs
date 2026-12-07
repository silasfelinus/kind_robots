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
const shots = process.env.GLOOM_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'gloom-invaders',
      width,
      height,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.__glooms?.some((e) => !e.demo))
      const canvas = page.locator('#cabinet canvas').first()
      const snapshot = async (name) => {
        await wait(80)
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
      const tap = async (key) => {
        await page.keyboard.down(key)
        await wait(70)
        await page.keyboard.up(key)
        await wait(90)
      }
      await snapshot('mode-menu')
      await tap('ArrowDown')
      await tap('ArrowDown')
      await tap('Space')
      await page.waitForFunction(
        () =>
          window.__glooms.filter((e) => !e.demo).at(-1).game.mode ===
          'calendar',
      )
      for (let wave = 1; wave <= 18; wave++) {
        await page.evaluate((wave) => {
          const game = window.__glooms.filter((e) => !e.demo).at(-1).game
          game.startWave(wave)
          game.dead = 0
          game.banner = null
        }, wave)
        await snapshot('front-' + wave)
      }
      for (const wave of [9, 18]) {
        for (const phase of [1, 2, 3]) {
          await page.evaluate(
            ({ wave, phase }) => {
              const game = window.__glooms.filter((e) => !e.demo).at(-1).game
              game.startWave(wave)
              game.startBoss()
              if (phase >= 2) game.startBossGusts()
              if (phase === 3) {
                game.boss.phase = 3
                game.boss.ticks = 0
                game.boss.nodes = wave === 18 ? [2, 2, 2] : [0, 0, 0]
                game.clouds = []
              }
              game.banner = null
            },
            { wave, phase },
          )
          await snapshot('boss-' + wave + '-' + phase)
        }
      }
      await page.evaluate(() => {
        const game = window.__glooms.filter((e) => !e.demo).at(-1).game
        game.seedProgress.seeds = 100
        game.finishBoss()
        game.seedShed.next = 10
      })
      await snapshot('seed-shed')
      await tap('Space')
      assert.equal(
        await page.evaluate(
          () =>
            window.__glooms.filter((e) => !e.demo).at(-1).game.seedProgress
              .seeds,
        ),
        45,
      )
      await tap('Enter')
      await page.waitForFunction(
        () => window.__glooms.filter((e) => !e.demo).at(-1).game.level === 10,
      )
      await snapshot('summer-resume')
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Gloom Invaders: 18 fronts, six boss phases and Seed Shed at three sizes',
)
