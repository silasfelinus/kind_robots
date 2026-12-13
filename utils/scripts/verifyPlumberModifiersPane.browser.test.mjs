// Save the Plumber Golden Gear modifiers pane and unranked HUD (conductor save-the-plumber t-107) at
// phone, tablet and desktop widths: locked rows, thresholds, the active indicator, exclusive gravity,
// reset, and a modified game drawing its UNRANKED label and Big Head. Screenshots go to
// PLUMBER_MODS_CAPTURES (default test-results/plumber-modifiers).
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const output =
  process.env.PLUMBER_MODS_CAPTURES ?? 'test-results/plumber-modifiers'
await mkdir(output, { recursive: true })

// Seven unique Gears: Big Head (3) and Heavy Gravity (6) unlock; Low Gravity (9) and No Damage (12) do not.
const SEVEN_GEARS = ['1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '2-3']
const save = {
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 1,
      stage: 0,
      node: '1-1',
      done: [],
      secrets: [],
      score: 1200,
      lives: 4,
      tokens: 7,
      cleared: false,
      gears: SEVEN_GEARS,
      deaths: 0,
      time: 30,
    },
    null,
    null,
  ],
  endlessBest: 0,
  album: {
    done: [],
    secrets: [],
    gears: SEVEN_GEARS,
    heroines: [1],
    endings: [],
  },
}
const SAVE_KEY = 'kr-plumber-save-guest'
const publicDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../public',
)
// The heroine's reviewed motion atlas ships in public/, so Big Head can be seen on the real sprite.
const servePublic = [
  /\/save-the-plumber\/[a-z-]+-motion\.(?:json|webp)$/,
  async (route) => {
    const file = path.join(
      publicDir,
      decodeURIComponent(new URL(route.request().url()).pathname),
    )
    try {
      await route.fulfill({
        body: await readFile(file),
        contentType: file.endsWith('.json') ? 'application/json' : 'image/webp',
      })
    } catch {
      await route.fulfill({ status: 404, body: '' })
    }
  },
]

const fixture = await bundleCabinetFixture({
  realArcadeStore: true,
  plumberModifiers: true,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
const storedMods = (page) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.save?.mods,
    SAVE_KEY,
  )
const pressed = (page, key) =>
  page.getAttribute(`[data-mod="${key}"]`, 'aria-pressed')

try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'save-the-plumber',
      width,
      height,
      storage: { [SAVE_KEY]: { save, baseline: null } },
      routes: [servePublic],
    })
    try {
      // The page gives the pane its dark guide backdrop; the fixture mirrors it.
      await page.addStyleTag({
        content:
          '#modifiers{display:flex;justify-content:center;padding:12px;background:radial-gradient(ellipse at center,#174357,#071521)}',
      })
      await page.waitForFunction(() =>
        document.querySelector('[data-mods-status]'),
      )
      await page.waitForFunction(
        () =>
          !document
            .querySelector('[data-mod="heavy-gravity"]')
            ?.hasAttribute('disabled'),
      )
      const pane = page.locator('#modifiers .plumber-mods')
      const box = await pane.boundingBox()
      assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1)
      const scrollWidth = await page.evaluate(
        () => document.documentElement.scrollWidth,
      )
      assert.ok(scrollWidth <= width, `${width}px: no sideways scroll`)
      assert.match(
        await page.textContent('[data-mods-status]'),
        /^\s*RANKED\s*All modifiers off/,
      )
      assert.equal(
        await page.isDisabled('[data-mod="low-gravity"]'),
        true,
        'Low Gravity is locked at 7 Gears',
      )
      assert.equal(await page.isDisabled('[data-mod="no-damage"]'), true)
      assert.match(
        await page.textContent('[data-mod="no-damage"]'),
        /LOCKED[\s\S]*Pits and water still can[\s\S]*12 GEARS · 5 TO GO/,
      )
      assert.equal(
        await page.locator('[data-mods-reset]').count(),
        0,
        'Reset appears only while a modifier is on',
      )
      await pane.screenshot({
        path: path.join(output, `${width}x${height}-pane-off.png`),
      })

      await page.click('[data-mod="big-head"]')
      await page.click('[data-mod="heavy-gravity"]')
      await page.click('[data-mod="no-damage"]', { force: true })
      assert.equal(await pressed(page, 'big-head'), 'true')
      assert.equal(await pressed(page, 'heavy-gravity'), 'true')
      assert.equal(await pressed(page, 'no-damage'), 'false')
      assert.match(
        await page.textContent('[data-mods-status]'),
        /^\s*UNRANKED\s*Big Head · Heavy Gravity · saves nothing/,
      )
      assert.deepEqual(await storedMods(page), {
        bigHead: true,
        gravity: 'heavy',
        noDamage: false,
      })
      await pane.screenshot({
        path: path.join(output, `${width}x${height}-pane-on.png`),
      })

      // A game started now is frozen unranked, with the chosen modifiers.
      await page.locator('#cabinet canvas').scrollIntoViewIfNeeded()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        (window.__plumbers ?? []).some((entry) => !entry.demo),
      )
      const game = await page.evaluate(() => {
        const run = window.__plumbers.filter((e) => !e.demo).at(-1).game
        return { unranked: run.unranked, mods: { ...run.mods }, save: run.save }
      })
      assert.equal(game.unranked, true)
      assert.deepEqual(game.mods, {
        bigHead: true,
        gravity: 'heavy',
        noDamage: false,
      })
      assert.equal(game.save, undefined)
      await page.evaluate(() => {
        const run = window.__plumbers.filter((e) => !e.demo).at(-1).game
        run.mode = 'map'
        run.mapNodeId = '1-1'
        run.mapWalk = null
        run.mapRevealTimer = 0
      })
      await page.waitForTimeout(300)
      await page.locator('#cabinet canvas').screenshot({
        path: path.join(output, `${width}x${height}-map-unranked.png`),
      })
      await page.evaluate(() => {
        const run = window.__plumbers.filter((e) => !e.demo).at(-1).game
        run.updateMap({ pressed: { a: true }, held: {} })
        run.mode = 'play'
        run.update = () => {}
        run.foes = []
        run.camera = run.cameraTarget()
        run.cameraY = run.cameraTargetY()
      })
      await page.waitForTimeout(300)
      await page.locator('#cabinet canvas').screenshot({
        path: path.join(output, `${width}x${height}-course-unranked.png`),
      })

      // Reset turns everything off and the file stores no modifiers.
      await page.click('[data-mods-reset]')
      assert.match(
        await page.textContent('[data-mods-status]'),
        /^\s*RANKED\s*All modifiers off/,
      )
      assert.equal(await storedMods(page), undefined)
      assert.deepEqual(errors, [])
      console.log(`Plumber modifiers ${width}x${height}: pane and HUD OK`)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
