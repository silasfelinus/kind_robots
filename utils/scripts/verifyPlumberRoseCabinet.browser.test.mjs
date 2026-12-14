import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const plate = '/images/arcade/save-the-plumber/stages/6-c-rose-chapel.webp'
const live = process.env.PLUMBER_ROSE_LIVE === '1'
const output = 'test-results/plumber-rose'
const bytes = live
  ? await fetch('https://kindrobots.org' + plate, {
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    }).then(async (response) => {
      assert.equal(response.status, 200, 'Rose crystal nave is delivered')
      return Buffer.from(await response.arrayBuffer())
    })
  : await sharp({
      create: {
        width: 128,
        height: 96,
        channels: 3,
        background: '#b94c88',
      },
    })
      .webp()
      .toBuffer()
const metadata = await sharp(bytes).metadata()
assert.equal(metadata.format, 'webp')
assert.ok(metadata.width > 0 && metadata.height > 0)
console.log(
  `Rose ${live ? 'served plate' : 'synthetic witness'} ${metadata.width}x${metadata.height} sha256=${createHash('sha256').update(bytes).digest('hex')}`,
)
await mkdir(output, { recursive: true })

const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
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
      routes: [
        [
          /\/images\/arcade\/save-the-plumber\/stages\/[a-z0-9-]+\.webp$/,
          (route) =>
            route.fulfill(
              new URL(route.request().url()).pathname === plate
                ? { contentType: 'image/webp', body: bytes }
                : { status: 404, body: '' },
            ),
        ],
      ],
    })
    try {
      await page.evaluate((plate) => {
        window.__roseDraws = 0
        const proto = CanvasRenderingContext2D.prototype
        const draw = proto.drawImage
        proto.drawImage = function (image, ...args) {
          if (
            image instanceof HTMLImageElement &&
            new URL(image.src, location.href).pathname === plate &&
            this.canvas.closest('#cabinet') &&
            (args.length === 4 || args.length === 8)
          ) {
            const [x, y, w, h] = args.slice(-4)
            const m = this.getTransform()
            const a = new DOMPoint(x, y).matrixTransform(m)
            const b = new DOMPoint(x + w, y + h).matrixTransform(m)
            if (
              Math.min(a.x, b.x) < this.canvas.width &&
              Math.max(a.x, b.x) > 0 &&
              Math.min(a.y, b.y) < this.canvas.height &&
              Math.max(a.y, b.y) > 0
            )
              window.__roseDraws++
          }
          return draw.call(this, image, ...args)
        }
      }, plate)
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        (window.__plumbers ?? []).some((entry) => !entry.demo),
      )
      for (const cache of [false, true]) {
        await page.evaluate((cache) => {
          const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
          game.mode = 'map'
          game.mapNodeId = '6-c'
          game.mapWalk = null
          game.mapRevealTimer = 0
          game.chapelCaches.delete('6-c')
          if (cache) game.done.add('6-c')
          else game.done.delete('6-c')
          game.updateMap({ pressed: { a: true }, held: {} })
          const name = cache ? 'Rose Chapel Cache' : 'Rose Chapel'
          if (game.stage.name !== name)
            throw new Error('Incorrect visual fixture: ' + game.stage.name)
          game.mode = 'play'
          game.update = () => {}
          game.highContrast = false
          game.tick = 200
          game.camera = game.cameraTarget()
          game.cameraY = game.cameraTargetY()
          window.__roseDraws = 0
        }, cache)
        await page.waitForFunction(() => window.__roseDraws > 0)
        await page.locator('#cabinet canvas').screenshot({
          path: `${output}/${width}x${height}-${cache ? 'cache' : 'chapel'}.png`,
        })
      }
      // High contrast keeps the code-drawn World 6 plate, never the nave.
      await page.evaluate(() => {
        const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
        game.highContrast = true
        window.__roseDraws = 0
      })
      await page.waitForTimeout(400)
      assert.equal(
        await page.evaluate(() => window.__roseDraws),
        0,
        'high contrast skips the painted nave',
      )
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(`Rose Chapel and cache: ${width}x${height} drew the nave`)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
