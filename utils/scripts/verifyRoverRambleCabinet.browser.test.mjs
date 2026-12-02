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
const shots = process.env.ROVER_RALLY_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
const save = {
  v: 1,
  section: 6,
  score: 0,
  lives: 3,
  goodwill: 3,
  garage: true,
  tyres: false,
  paint: 0,
  scout: false,
  pods: [],
}
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'rover-ramble',
      width,
      height,
      storage: { 'kr-arcade-saves': { 'rover-ramble': save } },
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        window.__rovers?.some((entry) => !entry.demo),
      )
      const canvas = page.locator('#cabinet canvas').first()
      await page.waitForFunction(
        () => window.__rovers.filter((entry) => !entry.demo).at(-1).game.garage,
      )
      if (shots)
        await canvas.screenshot({
          path: path.join(shots, `garage-${width}.png`),
        })
      await page.keyboard.down('Space')
      await wait(80)
      await page.keyboard.up('Space')
      await page.waitForFunction(() =>
        window.__rovers
          .filter((entry) => !entry.demo)
          .at(-1)
          .game.pods.some((p) => p.kind === 'turret'),
      )
      // Let the first A release reach the cabinet poll before the next action.
      await wait(120)
      await page.keyboard.down('ArrowUp')
      await wait(120)
      await page.keyboard.up('ArrowUp')
      await page.waitForFunction(
        () =>
          window.__rovers.filter((entry) => !entry.demo).at(-1).game
            .garageChoice === 11,
      )
      await wait(120)
      await page.keyboard.down('KeyZ')
      await wait(120)
      await page.keyboard.up('KeyZ')
      await page.waitForFunction(
        () =>
          window.__rovers.filter((entry) => !entry.demo).at(-1).game.route ===
          'canyon',
      )
      if (shots)
        await canvas.screenshot({
          path: path.join(shots, `canyon-fork-${width}.png`),
        })
      await page.evaluate(() => {
        const game = window.__rovers.filter((entry) => !entry.demo).at(-1).game
        game.route = undefined
        game.departGarage()
      })
      for (let section = 1; section <= 26; section++) {
        await page.evaluate((section) => {
          const game = window.__rovers
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.startSection(section)
          game.banner = null
        }, section)
        await wait(60)
        const rect = await canvas.boundingBox()
        assert.ok(rect && rect.width > 0 && rect.height > 0)
        assert.ok(rect.x >= -1 && rect.x + rect.width <= width + 1)
        if (shots)
          await canvas.screenshot({
            path: path.join(shots, `section-${section}-${width}.png`),
          })
      }
      for (const [section, kind] of [
        [5, 'tumble'],
        [10, 'grinder'],
        [15, 'kiln'],
        [20, 'geode'],
        [26, 'mischief'],
      ]) {
        await page.evaluate(
          ({ section, kind }) => {
            const game = window.__rovers
              .filter((entry) => !entry.demo)
              .at(-1).game
            game.startSection(section)
            game.beginGuardian(kind)
          },
          { section, kind },
        )
        await wait(120)
        if (shots)
          await canvas.screenshot({
            path: path.join(shots, `${kind}-${width}.png`),
          })
      }
      await page.evaluate(() => {
        const game = window.__rovers.filter((entry) => !entry.demo).at(-1).game
        game.won = true
        game.over = true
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
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'rover-ramble',
      width,
      height,
      storage: {
        'kr-arcade-saves': {
          'rover-ramble': {
            ...save,
            section: 1,
            garage: false,
            rallyCleared: true,
            gems: Array.from({ length: 25 }, (_, i) => i + 1),
            splits: { 'time:1': 420 },
            stamps: { 'time:1': 7 },
          },
        },
      },
    })
    try {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        window.__rovers?.some(
          (entry) => !entry.demo && entry.game.modeMenu !== null,
        ),
      )
      const canvas = page.locator('#cabinet canvas').first()
      const snapshot = async (name) => {
        await wait(60)
        const rect = await canvas.boundingBox()
        assert.ok(rect && rect.x >= -1 && rect.x + rect.width <= width + 1)
        if (shots)
          await canvas.screenshot({
            path: path.join(shots, name + '-' + width + '.png'),
          })
      }
      const key = async (name) => {
        await page.keyboard.down(name)
        await wait(100)
        await page.keyboard.up(name)
        await wait(100)
      }
      await snapshot('mode-menu')
      await key('ArrowUp')
      await key('Space')
      await page.waitForFunction(
        () =>
          window.__rovers.filter((entry) => !entry.demo).at(-1).game
            .medalPicker === 0,
      )
      await key('ArrowLeft')
      await key('ArrowRight')
      await snapshot('medal-board')
      await key('KeyX')
      await page.waitForFunction(
        () =>
          window.__rovers.filter((entry) => !entry.demo).at(-1).game
            .modeMenu === 5,
      )
      await key('ArrowUp')
      await key('ArrowUp')
      await key('Space')
      await page.waitForFunction(
        () =>
          window.__rovers.filter((entry) => !entry.demo).at(-1).game
            .moonPicker === 0,
      )
      await snapshot('moon-picker')
      await key('Space')
      await page.waitForFunction(
        () =>
          window.__rovers.filter((entry) => !entry.demo).at(-1).game.runMode ===
          'time',
      )
      assert.equal(
        await page.evaluate(
          () =>
            window.__rovers.filter((entry) => !entry.demo).at(-1).game.pods
              .length,
        ),
        3,
      )
      await snapshot('time-attack')
      for (const [menu, mode] of [
        [2, 'championship'],
        [4, 'endless'],
      ]) {
        await page.evaluate((menu) => {
          const game = window.__rovers
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.modeMenu = menu
        }, menu)
        await key('Space')
        await page.waitForFunction(
          (mode) =>
            window.__rovers.filter((entry) => !entry.demo).at(-1).game
              .runMode === mode,
          mode,
        )
        await snapshot(mode)
      }
      await page.evaluate(() => {
        const game = window.__rovers.filter((entry) => !entry.demo).at(-1).game
        game.startMode('championship')
        game.startSection(26)
        game.guardianCleared = true
        game.checkpoint()
      })
      await page.waitForFunction(
        () =>
          window.__rovers.filter((entry) => !entry.demo).at(-1).game.trueEnding,
      )
      await snapshot('golden-ending')
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Rover Ramble: 26 sections, five Guardians, mode menus, replay modes, medals and golden ending at 390/768/1440',
)
