import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const names = [
  'boneyard-hull-planks',
  'boneyard-nest-wicker',
  'boneyard-ghost-hull',
]
// Candidate texture rendering is not a visual keeper decision or publication.
const sourceDir = process.env.PLUMBER_BONEYARD_ORIGINALS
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
          /\/images\/arcade\/save-the-plumber\/(?:tiles|props)\/boneyard-[a-z-]+\.webp$/,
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
        window.__boneyardDraws = {}
        const proto = CanvasRenderingContext2D.prototype
        function record(ctx, name, x, y, w, h) {
          if (
            !name?.startsWith('boneyard-') ||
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
            window.__boneyardDraws[name] = true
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
          if (name?.startsWith('boneyard-')) {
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
        // Ghost Fleet paints a polygon rather than a rectangle. Track its
        // path bounds so the patterned fill must intersect the game canvas.
        const paths = new WeakMap()
        const begin = proto.beginPath
        proto.beginPath = function () {
          paths.set(this, [])
          return begin.call(this)
        }
        for (const method of ['moveTo', 'lineTo']) {
          const original = proto[method]
          proto[method] = function (x, y) {
            paths.get(this)?.push([x, y])
            return original.call(this, x, y)
          }
        }
        const fillPath = proto.fill
        proto.fill = function (...args) {
          const name = patterns.get(this.fillStyle)
          const points = paths.get(this) ?? []
          if (name && points.length >= 3 && this.globalAlpha > 0) {
            const xs = points.map(([x]) => x)
            const ys = points.map(([, y]) => y)
            const x = Math.min(...xs)
            const y = Math.min(...ys)
            record(this, name, x, y, Math.max(...xs) - x, Math.max(...ys) - y)
          }
          return fillPath.call(this, ...args)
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
        // The campaign's legacy stage 2-2 is now map node 2-3.
        game.loadStage(5)
        if (game.stage.code !== '2-2' || !game.waterspout)
          throw new Error('Boneyard campaign fixture lost its shipyard')
        game.mode = 'play'
        // Visual staging only; actual-input Gear/fleet/raft tests are separate.
        game.update = () => {}
        game.highContrast = false
        game.foes = []
      })
      for (const [name, col, row] of [
        ['boneyard-hull-planks', 32, 6],
        ['boneyard-nest-wicker', 114, 7],
        ['boneyard-ghost-hull', 120, 7],
      ]) {
        await page.evaluate(
          ([name, col, row]) => {
            const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
            if (name === 'boneyard-ghost-hull') {
              const fleet = game.wildwater.fleet
              game.wildwaterActive = true
              game.launchGhostFleet(fleet, game.wildwater.tap.col)
              game.fleetTick = fleet.refloat
            }
            game.hero.x = col * 16
            game.hero.y = row * 16
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__boneyardDraws = {}
          },
          [name, col, row],
        )
        await page.waitForFunction(
          (name) => window.__boneyardDraws[name],
          name,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `Boneyard ${width}x${height}: ${sourceDir ? 'original' : 'synthetic'} hull KEEP, nest and ghost candidates drawn`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
