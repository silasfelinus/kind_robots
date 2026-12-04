import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const names = [
  'wharves-market-stall',
  'wharves-rain-barrel-full',
  'wharves-rain-barrel-empty',
]
const sourceDir = process.env.PLUMBER_WHARVES_ORIGINALS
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
          /\/images\/arcade\/save-the-plumber\/props\/wharves-[a-z-]+\.webp$/,
          (route) => {
            const name = new URL(route.request().url())
              .pathname.split('/')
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
        // Trace image provenance through both background-keying canvases.
        // Only a visible draw to the actual game canvas counts as evidence.
        const source = new WeakMap()
        window.__wharvesDraws = {}
        const draw = CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage = function (
          image,
          ...args
        ) {
          const name =
            image instanceof HTMLImageElement
              ? new URL(image.src, location.href).pathname
                  .split('/')
                  .at(-1)
                  .replace(/\.webp$/, '')
              : source.get(image)
          if (name?.startsWith('wharves-')) {
            source.set(this.canvas, name)
            if (this.canvas.closest('#cabinet') && args.length === 4) {
              const [x, y, w, h] = args
              const m = this.getTransform()
              const corners = [
                new DOMPoint(x, y).matrixTransform(m),
                new DOMPoint(x + w, y + h).matrixTransform(m),
              ]
              if (
                Math.min(...corners.map((p) => p.x)) < this.canvas.width &&
                Math.max(...corners.map((p) => p.x)) > 0 &&
                Math.min(...corners.map((p) => p.y)) < this.canvas.height &&
                Math.max(...corners.map((p) => p.y)) > 0
              )
                window.__wharvesDraws[name] = { mirrored: m.a < 0 }
            }
          }
          return draw.call(this, image, ...args)
        }
      })
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        (window.__plumbers ?? []).some((entry) => !entry.demo),
      )
      await page.evaluate(() => {
        const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
        game.loadStage(4)
        if (game.stage.code !== '2-1' || !game.rainBarrel)
          throw new Error('Floating Wharves fixture lost its market')
        game.mode = 'play'
        game.foes = []
        game.immune = 1000
        const barrel = game.rainBarrel
        game.hero.x = barrel.x - 72
        game.hero.y = barrel.y - 32
        game.hero.vx = game.hero.vy = 0
        game.camera = barrel.x - 160
        game.cameraY = Math.max(0, barrel.y - 160)
        barrel.hatched = false
        window.__wharvesDraws = {}
      })
      await page.waitForFunction(
        () =>
          window.__wharvesDraws['wharves-market-stall'] &&
          window.__wharvesDraws['wharves-rain-barrel-full'],
      )
      assert.equal(
        await page.evaluate(
          () => window.__wharvesDraws['wharves-rain-barrel-full'].mirrored,
        ),
        false,
      )
      // Visual state staging only; actual hatch input is covered separately.
      await page.evaluate(() => {
        const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
        game.rainBarrel.hatched = true
        window.__wharvesDraws = {}
      })
      await page.waitForFunction(
        () =>
          window.__wharvesDraws['wharves-market-stall'] &&
          window.__wharvesDraws['wharves-rain-barrel-empty']?.mirrored,
      )
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `Floating Wharves ${width}x${height}: ${sourceDir ? 'original' : 'synthetic'} stall, full barrel and mirrored empty barrel drawn`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
