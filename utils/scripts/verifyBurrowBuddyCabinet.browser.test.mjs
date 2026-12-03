import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import {
  bundleCabinetFixture,
  openCabinet,
  wait,
} from './arcadeCabinetFixture.mjs'

// Render the actual cabinet at all three viewport sizes. Gardens are staged by
// their authored level loader; these screenshots are not evidence of a full run.
const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
})
const shots = process.env.BURROW_BUDDY_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'burrow-buddy',
      width,
      height,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        window.__burrows?.some((entry) => !entry.demo),
      )
      await wait(80)
      if (shots)
        await page
          .locator('#cabinet canvas')
          .first()
          .screenshot({
            path: path.join(shots, 'mode-menu-' + width + '.png'),
          })
      await page.keyboard.press('Enter')
      await page.evaluate(() => {
        const game = window.__burrows.filter((entry) => !entry.demo).at(-1).game
        game.setPlayers(2)
      })
      await wait(80)
      if (shots)
        await page
          .locator('#cabinet canvas')
          .first()
          .screenshot({
            path: path.join(shots, 'two-buddies-' + width + '.png'),
          })
      await page.evaluate(() => {
        const game = window.__burrows.filter((entry) => !entry.demo).at(-1).game
        game.startLevel(25)
        game.dead = 0
        game.levelClear = 0
        game.deep.setPlayers(2)
      })
      await wait(80)
      assert.equal(
        await page.evaluate(() =>
          Boolean(
            window.__burrows.filter((entry) => !entry.demo).at(-1).game.deep
              .partner,
          ),
        ),
        true,
      )
      if (shots)
        await page
          .locator('#cabinet canvas')
          .first()
          .screenshot({
            path: path.join(shots, 'two-buddies-descent-' + width + '.png'),
          })
      await page.evaluate(() => {
        const game = window.__burrows.filter((entry) => !entry.demo).at(-1).game
        game.setPlayers(1)
      })
      for (let garden = 1; garden <= 24; garden++) {
        await page.evaluate((garden) => {
          const game = window.__burrows
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.startLevel(garden)
          game.banner = null
          game.levelClear = 0
          game.dead = 0
        }, garden)
        await wait(60)
        const canvas = page.locator('#cabinet canvas').first()
        const rect = await canvas.boundingBox()
        assert.ok(rect && rect.width > 0 && rect.height > 0)
        assert.ok(rect.x >= -1 && rect.x + rect.width <= width + 1)
        if (shots)
          await canvas.screenshot({
            path: path.join(shots, `garden-${garden}-${width}.png`),
          })
      }
      for (const [garden, kind] of [
        [18, 'tangle'],
        [24, 'glacier'],
      ]) {
        for (const phase of [1, 2, 3]) {
          await page.evaluate(
            ({ garden, kind, phase }) => {
              const game = window.__burrows
                .filter((entry) => !entry.demo)
                .at(-1).game
              game.startLevel(garden)
              game.dead = 0
              game.levelClear = 0
              game.beginBoss(kind)
              for (let p = 1; p < phase; p++) game.advanceBoss()
              game.banner = null
              game.boss.ticks = 20
            },
            { garden, kind, phase },
          )
          await wait(60)
          const canvas = page.locator('#cabinet canvas').first()
          const rect = await canvas.boundingBox()
          assert.ok(rect && rect.width > 0 && rect.height > 0)
          assert.ok(rect.x >= -1 && rect.x + rect.width <= width + 1)
          if (shots)
            await canvas.screenshot({
              path: path.join(shots, `${kind}-phase-${phase}-${width}.png`),
            })
        }
      }
      for (const stage of [
        'descent',
        'wiggleworth',
        'escape',
        'greenhouse',
        'ending',
      ]) {
        await page.evaluate((stage) => {
          const game = window.__burrows
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.startLevel(25)
          game.dead = 0
          game.levelClear = 0
          game.banner = null
          if (stage === 'wiggleworth' || stage === 'escape') {
            game.deep = null
            game.beginBoss('wiggleworth')
            if (stage === 'escape') {
              game.advanceBoss()
              game.advanceBoss()
              game.advanceBoss()
            }
          }
          if (stage === 'greenhouse') game.startLevel(26)
          if (stage === 'ending') game.finishYear('true')
        }, stage)
        await wait(80)
        if (shots)
          await page
            .locator('#cabinet canvas')
            .first()
            .screenshot({
              path: path.join(shots, stage + '-' + width + '.png'),
            })
      }
      await page.evaluate(() => {
        const game = window.__burrows.filter((entry) => !entry.demo).at(-1).game
        game.ending = null
        game.startLevel(7)
        game.restored = 6
        game.seeds = 14
        game.shed = true
      })
      await wait(100)
      if (shots)
        await page
          .locator('#cabinet canvas')
          .first()
          .screenshot({ path: path.join(shots, `shed-${width}.png`) })
      await page.keyboard.down('Space')
      await wait(80)
      await page.keyboard.up('Space')
      await page.waitForFunction(
        () =>
          window.__burrows.filter((entry) => !entry.demo).at(-1).game.seeds ===
          10,
      )
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Burrow Buddy: 24 gardens, six late boss phases and shed at 390/768/1440',
)
