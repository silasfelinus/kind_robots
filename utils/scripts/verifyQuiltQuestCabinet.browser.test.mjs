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
const shots = process.env.QUILT_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'quilt-quest',
      width,
      height,
      seats: 1,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.__quilts?.some((e) => !e.demo))
      const canvas = page.locator('#cabinet canvas').first()
      const snapshot = async (name) => {
        await wait(70)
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
      await snapshot('mode-select')
      await page.evaluate(() => {
        const g = window.__quilts.filter((e) => !e.demo).at(-1).game
        g.menu = null
        g.startCampaign()
      })
      for (let level = 1; level <= 24; level++) {
        await page.evaluate((level) => {
          const g = window.__quilts.filter((e) => !e.demo).at(-1).game
          g.startLevel(level)
          g.banner = null
          g.pausePin = 1000
        }, level)
        await snapshot('block-' + level)
      }
      await page.evaluate(() => {
        const g = window.__quilts.filter((e) => !e.demo).at(-1).game
        g.menu = 'gallery'
      })
      await snapshot('heirloom-gallery')
      await page.evaluate(() => {
        const g = window.__quilts.filter((e) => !e.demo).at(-1).game
        g.menu = 'workroom'
        g.workroom.buttons = 5
      })
      await snapshot('workroom')
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Quilt Quest: twenty-four authored blocks and gallery at three widths',
)
