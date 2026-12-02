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
  {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'repair-rampage',
      width: 1024,
      height: 768,
      touch: true,
    })
    try {
      // Repair Rampage selects its local seats on the cabinet title screen.
      const seatSwitch = 'button[title="Same-device co-op: adjust seats here"]'
      await page.click(seatSwitch)
      await page.click(seatSwitch)
      await page
        .getByRole('button', { name: '3 players', exact: true })
        .waitFor()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        window.__repairs?.some((entry) => !entry.demo),
      )
      await page.keyboard.down('Space')
      await wait(80)
      await page.keyboard.up('Space')
      await page.waitForFunction(
        () =>
          !window.__repairs.filter((entry) => !entry.demo).at(-1).game.menuOpen,
      )
      await page.waitForFunction(
        () =>
          window.__repairs.filter((entry) => !entry.demo).at(-1).game.crew
            .length === 2,
      )
      await page.waitForFunction(
        () => document.querySelectorAll('.cabinet-dpad').length === 3,
      )
      const positions = () =>
        page.evaluate(() => {
          const game = window.__repairs
            .filter((entry) => !entry.demo)
            .at(-1).game
          return [game.x, ...game.crew.map((bot) => bot.x)]
        })
      const before = await positions()
      const touch = (type, seat, pointerId, fx) =>
        page.evaluate(
          ({ type, seat, pointerId, fx }) => {
            const pad = document.querySelectorAll('.cabinet-dpad')[seat]
            const rect = pad.getBoundingClientRect()
            pad.dispatchEvent(
              new PointerEvent(type, {
                pointerId,
                pointerType: 'touch',
                clientX: rect.left + rect.width * fx,
                clientY: rect.top + rect.height / 2,
                bubbles: true,
                cancelable: true,
              }),
            )
          },
          { type, seat, pointerId, fx },
        )
      await touch('pointerdown', 1, 41, 0.92)
      await touch('pointerdown', 2, 42, 0.08)
      await wait(350)
      await touch('pointerup', 1, 41, 0.92)
      await touch('pointerup', 2, 42, 0.08)
      const after = await positions()
      assert.equal(after[0], before[0], 'seat one is stationary')
      assert.ok(after[1] > before[1] + 5, 'Rivet moves right')
      assert.ok(after[2] < before[2] - 5, 'Gizmo moves left')
      // Multi-seat cabinets move the screen out of #cabinet into the seat deck.
      if (shots)
        await page
          .locator('.cabinet-screen canvas')
          .first()
          .screenshot({ path: path.join(shots, 'three-seat-team.png') })
      await page.evaluate(() => {
        const game = window.__repairs.filter((entry) => !entry.demo).at(-1).game
        game.menu = game.menuItems.indexOf('FIX-OFF')
      })
      await page.keyboard.press('Space')
      await page.waitForFunction(
        () =>
          window.__repairs.filter((entry) => !entry.demo).at(-1).game
            .runMode === 'fixoff',
      )
      if (shots)
        await page
          .locator('.cabinet-screen canvas')
          .first()
          .screenshot({ path: path.join(shots, 'fix-off.png') })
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
