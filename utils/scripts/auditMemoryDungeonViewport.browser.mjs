import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const flag = process.argv.indexOf('--base')
const base = new URL(
  flag === -1 ? 'http://127.0.0.1:44672' : process.argv[flag + 1],
)
const viewports = [
  [390, 750],
  [768, 941],
  [820, 1036],
  [1180, 720],
  [1440, 900],
  [1920, 1080],
]

const browser = await chromium.launch({
  ...(process.env.PLAYWRIGHT_CHANNEL
    ? { channel: process.env.PLAYWRIGHT_CHANNEL }
    : {}),
})
try {
  for (const [width, height] of viewports) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 1200,
      isMobile: width < 900,
      reducedMotion: 'reduce',
    })
    try {
      await page.route('**/*', async (route) => {
        const request = route.request()
        const url = new URL(request.url())
        if (
          url.origin !== base.origin ||
          request.resourceType() === 'media' ||
          /\.(mp3|wav|ogg|m4a|flac)$/i.test(url.pathname)
        )
          await route.abort()
        else await route.continue()
      })
      await page.addInitScript(() =>
        localStorage.setItem(
          'memoryDungeonBriarCampV1',
          JSON.stringify({
            version: 2,
            revealed: ['3,2', '4,2', '3,3', '4,3'],
            visited: ['3,2'],
            player: '3,2',
            attempts: 39,
            hearts: 3,
            waveIndex: 1,
            wavePhase: 'exploring',
            room: 'map',
            wildflowers: 2,
          }),
        ),
      )
      await page.goto(new URL('/play/memory', base).href, {
        waitUntil: 'domcontentloaded',
        timeout: 120_000,
      })
      const begin = page.getByTestId('memory-launcher-begin')
      await begin.waitFor({ timeout: 90_000 })
      for (const text of ['Skip', 'Pause & explore']) {
        const dismiss = page
          .getByRole('button', { name: text, exact: true })
          .first()
        if (await dismiss.isVisible())
          await dismiss.click({ force: true }).catch(() => {})
      }
      assert.ok(await isInView(begin), 'continue fits on the title screen')
      await page.getByTestId('memory-launcher-classic').click({ force: true })
      assert.ok(
        await isInView(page.locator('[data-testid^="memory-classic-"]').last()),
        'last Classic choice fits',
      )
      await page
        .getByRole('button', { name: 'Back', exact: true })
        .click({ force: true })
      await page.getByTestId('memory-launcher-journal').click({ force: true })
      assert.ok(
        await isInView(page.getByTestId('memory-open-ending-gallery')),
        'Journal actions fit',
      )
      await page
        .getByRole('button', { name: 'Back', exact: true })
        .click({ force: true })
      await begin.click({ force: true })
      const stage = page.getByTestId('memory-world-console-stage')
      await stage.waitFor({ timeout: 45_000 })
      const map = page.locator('.md-overworld-map')
      const art = page.locator('.md-scene-art')
      const choices = page.locator(
        'button[data-testid^="memory-world-choice-"]',
      )
      const next = page.getByRole('button', { name: /Begin next memory round/ })
      assert.match(
        await page.locator('.md-scene-copy h3').textContent(),
        /Vesper and the Unsent Map/,
      )
      const rectangles = await page.evaluate(() => {
        const data = (s) => {
          const el = document.querySelector(s)
          const r = el.getBoundingClientRect()
          return {
            x: r.x,
            y: r.y,
            w: r.width,
            h: r.height,
            right: r.right,
            bottom: r.bottom,
            sw: el.scrollWidth,
            sh: el.scrollHeight,
            cw: el.clientWidth,
            ch: el.clientHeight,
          }
        }
        return {
          shell: data('.content-host'),
          map: data('.md-overworld-map'),
          viewport: data('.md-map-viewport'),
          pane: data('.md-encounter-pane'),
          copy: data('.md-scene-copy'),
          art: data('.md-scene-art'),
        }
      })
      const label = JSON.stringify({ width, height, ...rectangles })
      const { shell, map: board, viewport, pane, copy, art: image } = rectangles
      assert.ok(shell.sh <= shell.ch + 2 && shell.sw <= shell.cw + 2, label)
      assert.ok(
        viewport.sh <= viewport.ch + 2 && viewport.sw <= viewport.cw + 2,
        label,
      )
      assert.ok(board.h > 184 && Math.abs(board.h - board.w) <= 2, label)
      assert.ok(copy.h > 38 && image.h <= image.w * 1.26 + 2, label)
      if (width <= 820) assert.ok(pane.y >= board.bottom - 1, label)
      else assert.ok(pane.x >= board.right - 1, label)
      assert.ok(
        (await isInView(map)) &&
          (await isInView(art)) &&
          (await isInView(next)),
        label,
      )
      assert.ok(
        (await choices.count()) >= 2 && (await isInView(choices.first())),
        'playable story choices fit',
      )
      await page.locator('[data-memory-cell="3,2"]').focus()
      await page.keyboard.press('ArrowRight')
      assert.equal(
        await page.evaluate(() =>
          document.activeElement?.getAttribute('data-memory-cell'),
        ),
        '4,2',
      )
      if (width === 820) {
        await choices.first().click()
        assert.ok(
          await page
            .getByText('Story decision remembered', { exact: false })
            .isVisible(),
        )
      }
      console.log(
        'PASS',
        width + '×' + height,
        'title, Classic and Journal menus, Round 2 map and choices',
      )
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
}

async function isInView(locator) {
  if (!(await locator.isVisible())) return false
  return await locator.evaluate((el) => {
    const r = el.getBoundingClientRect()
    const shell = el.closest('.content-host')?.getBoundingClientRect()
    return (
      !!shell &&
      r.width > 0 &&
      r.height > 0 &&
      r.top >= shell.top - 1 &&
      r.bottom <= shell.bottom + 1 &&
      r.left >= shell.left - 1 &&
      r.right <= shell.right + 1 &&
      r.bottom <= window.innerHeight + 1
    )
  })
}
