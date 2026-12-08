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
      for (let wave = 1; wave <= 36; wave++) {
        await page.evaluate((wave) => {
          const game = window.__glooms.filter((e) => !e.demo).at(-1).game
          game.startWave(wave)
          game.dead = 0
          game.banner = null
        }, wave)
        await snapshot('front-' + wave)
      }
      for (const wave of [9, 18, 27, 36]) {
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
        game.startWave(18)
        game.startBoss()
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
      for (const wave of [37, 38, 39]) {
        await page.evaluate((wave) => {
          const game = window.__glooms.filter((e) => !e.demo).at(-1).game
          game.charms = 4095
          game.startWave(wave)
          game.dead = 0
          game.banner = null
        }, wave)
        await snapshot('rainbow-' + wave)
      }
      for (const festival of [false, true]) {
        await page.evaluate((festival) => {
          const game = window.__glooms.filter((e) => !e.demo).at(-1).game
          game.beginEnding(festival)
        }, festival)
        await snapshot(festival ? 'festival-ending' : 'spring-ending')
      }
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'gloom-invaders',
      width,
      height,
      seats: 2,
      storage: { 'kr-arcade-prefs': { players: { 'gloom-invaders': 2 } } },
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.__glooms?.some((e) => !e.demo))
      assert.equal(
        await page.evaluate(
          () => window.__glooms.filter((e) => !e.demo).at(-1).game.seatCount,
        ),
        2,
      )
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
      await page.evaluate(() => {
        const game = window.__glooms.filter((e) => !e.demo).at(-1).game
        game.menu = { cursor: 3 }
      })
      await tap('KeyF')
      await page.waitForFunction(
        () =>
          window.__glooms.filter((e) => !e.demo).at(-1).game.mode === 'endless',
      )
      assert.equal(
        await page.evaluate(
          () => window.__glooms.filter((e) => !e.demo).at(-1).game.scoreBoard,
        ),
        'gloom-invaders',
      )
      await snapshot('endless')
      await page.evaluate(() => {
        const game = window.__glooms.filter((e) => !e.demo).at(-1).game
        game.menu = { cursor: 4 }
      })
      await tap('KeyF')
      await page.waitForFunction(
        () =>
          window.__glooms.filter((e) => !e.demo).at(-1).game.mode === 'daily',
      )
      assert.match(
        await page.evaluate(
          () => window.__glooms.filter((e) => !e.demo).at(-1).game.scoreBoard,
        ),
        /^gloom-invaders-daily-\d{4}-\d{2}-\d{2}$/,
      )
      await snapshot('daily')
      await page.evaluate(() => {
        const game = window.__glooms.filter((e) => !e.demo).at(-1).game
        game.menu = { cursor: 5 }
      })
      await tap('KeyF')
      await page.waitForFunction(
        () =>
          window.__glooms.filter((e) => !e.demo).at(-1).game.mode === 'coop',
      )
      const before = await page.evaluate(() => {
        const game = window.__glooms.filter((e) => !e.demo).at(-1).game
        return { x: game.secondX, p1: game.px, shots: game.beamsShone }
      })
      await page.keyboard.down('ArrowRight')
      await tap('Slash')
      await page.keyboard.up('ArrowRight')
      const after = await page.evaluate(() => {
        const game = window.__glooms.filter((e) => !e.demo).at(-1).game
        return { x: game.secondX, p1: game.px, shots: game.beamsShone }
      })
      assert.ok(after.x > before.x && after.shots > before.shots)
      assert.equal(after.p1, before.p1)
      await snapshot('two-sunnys')
      await page.evaluate(() => {
        const game = window.__glooms.filter((e) => !e.demo).at(-1).game
        game.menu = { cursor: 0 }
      })
      await tap('KeyG')
      await page.waitForFunction(
        () => window.__glooms.filter((e) => !e.demo).at(-1).game.medalBoard,
      )
      for (let i = 0; i < 4; i++) {
        await snapshot('medals-' + i)
        await tap('KeyD')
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
  'Gloom Invaders: 36 fronts, twelve boss phases, both endings, forecasts, co-op and medals at three sizes',
)
