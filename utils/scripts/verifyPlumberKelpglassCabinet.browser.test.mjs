import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const names = [
  'kelpglass-glass-kelp',
  'kelpglass-wreck-planks',
  'kelpglass-air-bell',
]
const sourceDir = process.env.PLUMBER_KELPGLASS_ORIGINALS
const images = new Map()
for (const [i, name] of names.entries()) {
  if (sourceDir) {
    const bytes = await readFile(path.join(sourceDir, name + '.webp'))
    assert.equal((await sharp(bytes).metadata()).format, 'webp')
    images.set(name, bytes)
  } else {
    // Only the PR smoke test uses generated rectangles, never as game art.
    const w = 128
    const h = 96
    const pixels = Buffer.alloc(w * h * 3, 255)
    for (let y = 16; y < 80; y++)
      for (let x = 24; x < 104; x++) {
        const p = (y * w + x) * 3
        pixels[p] = 35 + i * 60
        pixels[p + 1] = 100
        pixels[p + 2] = 135
      }
    images.set(
      name,
      await sharp(pixels, {
        raw: { width: w, height: h, channels: 3 },
      })
        .webp()
        .toBuffer(),
    )
  }
}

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
          /\/images\/arcade\/save-the-plumber\/(?:tiles|props)\/kelpglass-[a-z-]+\.webp$/,
          (route) => {
            const name = new URL(route.request().url()).pathname
              .split('/')
              .at(-1)
              .replace(/\.webp$/, '')
            const bytes = images.get(name)
            return route.fulfill(
              bytes
                ? { contentType: 'image/webp', body: bytes }
                : { status: 404, body: '' },
            )
          },
        ],
      ],
    })
    try {
      await page.evaluate(() => {
        // Tile images are resampled into a canvas, then become CanvasPatterns.
        // Track that provenance through the final visible fill, not just a
        // successful image request or an offscreen pattern creation.
        const sources = new WeakMap()
        const patterns = new WeakMap()
        window.__kelpglassDraws = {}
        const proto = CanvasRenderingContext2D.prototype
        function record(ctx, name, x, y, w, h) {
          if (
            !name?.startsWith('kelpglass-') ||
            !ctx.canvas.closest('#cabinet')
          )
            return
          const m = ctx.getTransform()
          const a = new DOMPoint(x, y).matrixTransform(m)
          const b = new DOMPoint(x + w, y + h).matrixTransform(m)
          if (
            Math.min(a.x, b.x) < ctx.canvas.width &&
            Math.max(a.x, b.x) > 0 &&
            Math.min(a.y, b.y) < ctx.canvas.height &&
            Math.max(a.y, b.y) > 0
          )
            window.__kelpglassDraws[name] = true
        }
        const draw = proto.drawImage
        proto.drawImage = function (image, ...args) {
          const name =
            image instanceof HTMLImageElement
              ? new URL(image.src, location.href).pathname
                  .split('/')
                  .at(-1)
                  .replace(/\.webp$/, '')
              : sources.get(image)
          if (name?.startsWith('kelpglass-')) {
            sources.set(this.canvas, name)
            if (args.length === 4) record(this, name, ...args)
          }
          return draw.call(this, image, ...args)
        }
        const create = proto.createPattern
        proto.createPattern = function (image, repetition) {
          const pattern = create.call(this, image, repetition)
          const name = sources.get(image)
          if (pattern && name) patterns.set(pattern, name)
          return pattern
        }
        const fill = proto.fillRect
        proto.fillRect = function (x, y, w, h) {
          record(this, patterns.get(this.fillStyle), x, y, w, h)
          return fill.call(this, x, y, w, h)
        }
      })
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        (window.__plumbers ?? []).some((entry) => !entry.demo),
      )
      await page.evaluate(() => {
        const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
        // Enter the authored map-node course, not legacy stage code 2-2.
        game.mapNodeId = '2-2'
        game.mapWalk = null
        game.mapRevealTimer = 0
        game.updateMap({ pressed: { a: true }, held: {} })
        if (game.stage.code !== '2-kelp')
          throw new Error('Kelpglass map-node fixture lost its authored course')
        game.mode = 'play'
        // Freeze simulation for visual staging; genuine input is verified
        // separately by verifyCabinetSavePlumberKelpglass.
        game.update = () => {}
        game.highContrast = false
        game.foes = []
      })
      for (const [name, col, row] of [
        ['kelpglass-glass-kelp', 24, 15],
        ['kelpglass-air-bell', 70, 15],
        ['kelpglass-wreck-planks', 150, 15],
      ]) {
        await page.evaluate(
          ([col, row]) => {
            const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
            game.hero.x = col * 16
            game.hero.y = row * 16
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__kelpglassDraws = {}
          },
          [col, row],
        )
        await page.waitForFunction(
          (name) => window.__kelpglassDraws[name],
          name,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `Kelpglass ${width}x${height}: ${sourceDir ? 'original' : 'synthetic'} kelp, air bell and wreck drawn`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
