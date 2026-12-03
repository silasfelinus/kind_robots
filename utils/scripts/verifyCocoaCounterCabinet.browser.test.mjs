import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import {
  bundleCabinetFixture,
  openCabinet,
  wait,
} from './arcadeCabinetFixture.mjs'

const slug = 'cocoa-counter'
const layouts = [
  [390, 844],
  [768, 1024],
  [1440, 900],
]
const venues = [
  { index: 2, id: 'moonbase', boss: 'mothership' },
  { index: 3, id: 'clocktower', boss: 'clock' },
  { index: 4, id: 'campfire', boss: 'picnic' },
]
const saveKey = 'kr-arcade-saves'
const shots = process.env.COCOA_COUNTER_SHOTS

const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
})

async function press(page, key, hold = 80) {
  await page.keyboard.down(key)
  await wait(hold)
  await page.keyboard.up(key)
}

async function capture(page, label, width, height) {
  await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  )
  const canvas = page.getByRole('img', { name: 'Cocoa Counter game screen' })
  const bounds = await canvas.boundingBox()
  assert.ok(bounds && bounds.width > 0 && bounds.height > 0, label)
  assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1, label)
  assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1, label)
  if (shots)
    await canvas.screenshot({ path: path.join(shots, `${label}-${width}.png`) })
}

if (shots) mkdirSync(shots, { recursive: true })
try {
  for (const [width, height] of layouts) {
    for (const venue of venues) {
      const checkpoint = {
        v: 1,
        golden: ['snowdrop', 'seaside'],
        tour: {
          venue: venue.index,
          score: 90_000,
          lives: 3,
          fund: 12,
          upgrades: ['pour'],
        },
      }
      const { page, context, errors } = await openCabinet(browser, fixture, {
        slug,
        width,
        height,
        storage: { [saveKey]: { [slug]: checkpoint } },
      })
      try {
        await press(page, 'Enter')
        await page.waitForFunction(() => {
          window.__cocoa = window.__cocoas?.find((entry) => !entry.demo)?.game
          return window.__cocoa?.menu?.items[0] === 'continue'
        })
        await press(page, 'Space')
        await page.waitForFunction(
          (index) =>
            window.__cocoa.stage === 'title' &&
            window.__cocoa.venueIndex === index,
          venue.index,
        )
        assert.deepEqual(
          await page.evaluate(() => window.__cocoa.save),
          {
            ...checkpoint,
            bonusUnlocked: ['mixup', 'coconuts', 'stack', 'leaves'].slice(
              0,
              venue.index,
            ),
          },
          'Continue preserves the venue checkpoint and recovers reached bonuses',
        )
        await capture(page, `${venue.id}-title`, width, height)
        await press(page, 'Space')
        await page.waitForFunction(
          () => window.__cocoa.stage === 'play' && window.__cocoa.shift === 1,
        )
        await page.waitForFunction(() => window.__cocoa.robots.length > 0)
        const order = await page.evaluate(() => window.__cocoa.robots[0].order)
        const initial = await page.evaluate(() => window.__cocoa.score)
        await press(page, 'Space', order === 'plain' ? 55 : 500)
        await page.waitForFunction(
          (score) => window.__cocoa.score > score,
          initial,
        )
        await capture(page, `${venue.id}-shift-1`, width, height)

        // The input-only engine replay covers every transition. Stage the
        // remaining render states here so captures do not depend on wall time.
        await page.evaluate(() => {
          window.__advanceCocoa = window.__cocoa.update.bind(window.__cocoa)
          window.__cocoa.update = () => {}
        })
        for (let shift = 2; shift <= 4; shift++) {
          await page.evaluate((number) => {
            const game = window.__cocoa
            game.startShift(number)
            for (let i = 0; i < 260; i++)
              window.__advanceCocoa(game.demoInput())
          }, shift)
          await capture(page, `${venue.id}-shift-${shift}`, width, height)
        }
        await page.evaluate(() => window.__cocoa.startShift(5))
        await capture(page, `${venue.id}-rush-hour`, width, height)
        for (let phase = 0; phase < 3; phase++) {
          const kind = await page.evaluate((stage) => {
            const game = window.__cocoa
            const patron = game.robots.find((robot) => robot.boss)
            game.banner = null
            patron.boss.stage = stage
            patron.boss.tell = 65
            return patron.boss.kind
          }, phase)
          assert.equal(kind, venue.boss)
          await capture(page, `${venue.boss}-phase-${phase + 1}`, width, height)
        }
        await page.evaluate(() => window.__cocoa.nextStep())
        await capture(page, `${venue.id}-bonus`, width, height)
        if (venue.id === 'campfire') {
          await page.evaluate(() => {
            const game = window.__cocoa
            game.golden = new Set([
              'snowdrop',
              'seaside',
              'moonbase',
              'clocktower',
              'campfire',
            ])
            game.openVenue(5)
          })
          await capture(page, 'rainbow-title', width, height)
          await page.evaluate(() => window.__cocoa.startShift(5))
          await capture(page, 'rainbow-rush', width, height)
          await page.evaluate(() => window.__cocoa.finishTour(true))
          await capture(page, 'rainbow-photo', width, height)
        }
        assert.deepEqual(errors, [])
      } finally {
        await context.close()
      }
    }
  }
  for (const [width, height] of layouts) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug,
      width,
      height,
      seats: 2,
      storage: {
        // The real arcade store seats players from saved preferences.
        'kr-arcade-prefs': { players: { [slug]: 2 } },
        [saveKey]: {
          [slug]: { v: 1, golden: [], tour: null, bonusUnlocked: ['mixup'] },
        },
      },
    })
    try {
      await press(page, 'Enter')
      await page.waitForFunction(() => {
        window.__cocoa = window.__cocoas?.find((entry) => !entry.demo)?.game
        return window.__cocoa?.menu?.items.includes('battle')
      })
      await capture(page, 'two-barista-menu', width, height)
      await page.evaluate(() => {
        const game = window.__cocoa
        game.menu.cursor = game.menu.items.indexOf('battle')
      })
      await press(page, 'Space')
      await page.waitForFunction(() => window.__cocoa.mode === 'battle')
      const row = await page.evaluate(() => window.__cocoa.partner.row)
      await press(page, 'ArrowUp')
      await page.waitForFunction(
        (row) => window.__cocoa.partner.row !== row,
        row,
      )
      assert.equal(await page.evaluate(() => window.__cocoa.row), 0)
      await capture(page, 'barista-battle', width, height)
      await page.evaluate(() => {
        const game = window.__cocoa
        game.update = () => {}
        game.battleResult()
      })
      await capture(page, 'battle-result', width, height)
      for (const stage of ['medals', 'bonusMenu']) {
        await page.evaluate((stage) => {
          window.__cocoa.stage = stage
          window.__cocoa.extraCursor = 0
        }, stage)
        await capture(page, stage, width, height)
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
  'Cocoa Counter: both venue checkpoints, all shifts, regular phases and bonuses at 390/768/1440',
)
