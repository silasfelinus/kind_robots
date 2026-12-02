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
const shots = process.env.REPAIR_RAMPAGE_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'repair-rampage',
      width,
      height,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        window.__repairs?.some((entry) => !entry.demo),
      )
      // Accept the real New Tour menu before staging each authored town.
      await page.keyboard.down('Space')
      await wait(80)
      await page.keyboard.up('Space')
      await page.waitForFunction(
        () =>
          !window.__repairs.filter((entry) => !entry.demo).at(-1).game.menuOpen,
      )
      const canvas = page.locator('#cabinet canvas').first()
      for (let town = 1; town <= 25; town++) {
        await page.evaluate((town) => {
          const game = window.__repairs
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.startCity(town)
          game.banner = null
        }, town)
        await wait(60)
        const rect = await canvas.boundingBox()
        assert.ok(rect && rect.width > 0 && rect.height > 0)
        assert.ok(rect.x >= -1 && rect.x + rect.width <= width + 1)
        if (shots)
          await canvas.screenshot({
            path: path.join(shots, `town-${town}-${width}.png`),
          })
      }
      await page.evaluate(() => {
        const game = window.__repairs.filter((entry) => !entry.demo).at(-1).game
        game.startCity(1)
        for (const tower of game.towers) tower.windows.fill(true)
        game.checkClear()
        game.menu = game.menuItems.indexOf('POSTCARD ALBUM')
      })
      await page.keyboard.down('Space')
      await wait(80)
      await page.keyboard.up('Space')
      await page.waitForFunction(
        () =>
          window.__repairs.filter((entry) => !entry.demo).at(-1).game.album ===
          0,
      )
      const medals = await page.evaluate(() =>
        Object.values(
          window.__repairs.filter((entry) => !entry.demo).at(-1).game.save
            .medals,
        ),
      )
      assert.deepEqual(medals, [5])
      if (shots)
        await canvas.screenshot({
          path: path.join(shots, `medal-board-${width}.png`),
        })
      await page.evaluate(() => {
        window.__repairs.filter((entry) => !entry.demo).at(-1).game.album = null
      })
      // Capture encounters using the real boss renderer.

      for (const [town, kind] of [
        [5, 'wanda'],
        [10, 'sulk'],
        [15, 'blimp'],
        [20, 'ironjaw'],
        [25, 'storm'],
      ]) {
        await page.evaluate(
          ({ town, kind }) => {
            const game = window.__repairs
              .filter((entry) => !entry.demo)
              .at(-1).game
            game.startCity(town)
            game.beginBoss(kind)
          },
          { town, kind },
        )
        await wait(60)
        if (shots)
          await canvas.screenshot({
            path: path.join(shots, `${kind}-${width}.png`),
          })
      }
      await page.evaluate(() => {
        const game = window.__repairs.filter((entry) => !entry.demo).at(-1).game
        game.startCity(5)
        game.hall = { cursor: 0, next: 6 }
        game.letters = 20
      })
      await wait(60)
      if (shots)
        await canvas.screenshot({ path: path.join(shots, `hall-${width}.png`) })
      await page.keyboard.down('Space')
      await wait(80)
      await page.keyboard.up('Space')
      await page.waitForFunction(() =>
        window.__repairs
          .filter((entry) => !entry.demo)
          .at(-1)
          .game.upgrades.has('battery'),
      )
      await page.evaluate(() => {
        const game = window.__repairs.filter((entry) => !entry.demo).at(-1).game
        game.hall = null
        game.startCity(25)
        game.finishTour()
      })
      await wait(60)
      if (shots)
        await canvas.screenshot({
          path: path.join(shots, `credits-${width}.png`),
        })
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Repair Rampage: 25 towns, Wanda, Sulk and Town Hall at 390/768/1440',
)
