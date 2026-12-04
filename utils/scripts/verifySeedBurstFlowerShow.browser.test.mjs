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
const shots = process.env.SEED_BURST_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height, seats] of [
    [390, 844, 2],
    [768, 1024, 3],
    [1440, 900, 4],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'seed-burst',
      width,
      height,
      seats,
      touch: seats > 2,
      storage: { 'kr-arcade-prefs': { players: { 'seed-burst': seats } } },
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        window.__seedBursts?.some((entry) => !entry.demo),
      )
      assert.equal(
        await page.evaluate(
          () =>
            window.__seedBursts.filter((entry) => !entry.demo).at(-1).game
              .gardeners.length,
        ),
        seats,
        'the real arcade store seated the requested players',
      )
      const canvas = page.locator('#cabinet canvas').first()
      const snapshot = async (name) => {
        await wait(80)
        const rect = await canvas.boundingBox()
        assert.ok(rect && rect.width > 0 && rect.height > 0)
        assert.ok(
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
      await page.keyboard.press('KeyS')
      await page.waitForFunction(
        () =>
          window.__seedBursts.filter((e) => !e.demo).at(-1).game.modeCursor ===
          1,
      )
      await page.keyboard.press('Space')
      await page.waitForFunction(
        () =>
          window.__seedBursts.filter((e) => !e.demo).at(-1).game.flower
            ?.phase === 'select',
      )
      await snapshot('flower-select')
      await page.keyboard.press('Space')
      await page.waitForFunction(
        () =>
          window.__seedBursts.filter((e) => !e.demo).at(-1).game.flower
            ?.phase === 'regulation',
      )
      assert.equal(
        await page.evaluate(
          () =>
            window.__seedBursts.filter((e) => !e.demo).at(-1).game.flower
              .players.length,
        ),
        seats,
      )
      for (let arena = 0; arena < 8; arena++) {
        await page.evaluate((arena) => {
          const flower = window.__seedBursts.filter((e) => !e.demo).at(-1)
            .game.flower
          flower.arenaIndex = arena
          flower.start()
          flower.beds.set(16, 0)
          flower.beds.set(28, 1)
        }, arena)
        await snapshot('flower-arena-' + arena)
      }
      await page.evaluate(() => {
        const flower = window.__seedBursts.filter((e) => !e.demo).at(-1)
          .game.flower
        flower.ticks = 7199
      })
      await page.waitForFunction(
        () =>
          window.__seedBursts.filter((e) => !e.demo).at(-1).game.flower
            .phase === 'last',
      )
      await snapshot('flower-last-bloom')
      await page.evaluate(() => {
        const flower = window.__seedBursts.filter((e) => !e.demo).at(-1)
          .game.flower
        flower.ticks = 8999
      })
      await page.waitForFunction(
        () =>
          window.__seedBursts.filter((e) => !e.demo).at(-1).game.flower
            .phase === 'podium',
      )
      await snapshot('flower-podium')
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Flower Show: local seats, arena picker, eight arenas and podium at 390/768/1440',
)
