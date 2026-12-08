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
const shots = process.env.STATION_SWEEP_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height, seats] of [
    [390, 844, 1],
    [768, 1024, 1],
    [1440, 900, 3],
    [1440, 900, 1],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'station-sweep',
      width,
      height,
      seats,
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.__sweeps?.some((e) => !e.demo))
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
            path: path.join(shots, name + '-' + width + '-' + seats + '.png'),
          })
      }
      for (const station of [3, 4, 5]) {
        const deckCount = await page.evaluate((station) => {
          const game = window.__sweeps.filter((e) => !e.demo).at(-1).game
          game.startStation(station)
          game.banner = null
          return game.decks.length
        }, station)
        for (let deck = 0; deck < deckCount; deck++) {
          await page.evaluate((deck) => {
            const game = window.__sweeps.filter((e) => !e.demo).at(-1).game
            const d = game.decks[deck]
            const me = game.mops[0]
            me.deck = deck
            me.x = d.bosses.length ? d.bosses[0].x - 65 : 120
            me.y = 206
            me.camX = Math.max(0, me.x - 150)
            me.ride = null
            me.lamp = true
            me.facing = 1
            game.use(deck)
          }, deck)
          await snapshot('station-' + station + '-deck-' + deck)
        }
        for (const phase of [1, 2, 3]) {
          await page.evaluate((phase) => {
            const game = window.__sweeps.filter((e) => !e.demo).at(-1).game
            const deck = game.decks.findIndex((d) => d.room?.kind === 'boss')
            const boss = game.decks[deck].bosses[0]
            boss.phase = phase
            boss.t = 10
            const me = game.mops[0]
            me.deck = deck
            me.x = boss.x - 60
            me.camX = Math.max(0, me.x - 150)
            me.facing = 1
            game.use(deck)
          }, phase)
          await snapshot('station-' + station + '-queen-' + phase)
        }
        await page.evaluate(() => {
          const game = window.__sweeps.filter((e) => !e.demo).at(-1).game
          const me = game.mops[0]
          const deck = game.decks[0]
          me.deck = 0
          me.x = deck.lifts.find((l) => l.down).x
          me.y = 206
          me.vy = 0
          me.onGround = true
          me.camX = 0
          me.ride = null
          game.tick = 0
          game.use(0)
        })
        await page.keyboard.down('ArrowDown')
        await wait(60)
        await page.keyboard.up('ArrowDown')
        await page.waitForFunction(() =>
          Boolean(
            window.__sweeps.filter((e) => !e.demo).at(-1).game.mops[0].ride,
          ),
        )
        await snapshot('station-' + station + '-infestation-map')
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
  'Station Sweep: Observatory, Cargo Dock, Queens and ride map at three widths',
)
