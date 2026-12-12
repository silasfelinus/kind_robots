import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const names = [
  'parade-float-hull',
  'parade-bandstand-hull',
  'parade-balloon-hull',
  'parade-stilt-walker-upper',
  'parade-interior-panel',
]
const sourceDir = process.env.PLUMBER_PARADE_ORIGINALS
const output =
  process.env.PLUMBER_PARADE_CAPTURES ?? 'test-results/plumber-parade/synthetic'
await mkdir(output, { recursive: true })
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
        pixels[p] = 35 + i * 20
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
          /\/images\/arcade\/save-the-plumber\/(?:tiles|props|bosses)\/[a-z-]+\.webp$/,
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
      await page.evaluate((names) => {
        // Trace candidate provenance through keyed sprites and tile patterns.
        // Track that provenance through the final visible fill, not just a
        // successful image request or an offscreen pattern creation.
        const sources = new WeakMap()
        const patterns = new WeakMap()
        window.__paradeDraws = {}
        const proto = CanvasRenderingContext2D.prototype
        function record(ctx, name, x, y, w, h) {
          if (!names.includes(name) || !ctx.canvas.closest('#cabinet')) return
          const m = ctx.getTransform()
          const a = new DOMPoint(x, y).matrixTransform(m)
          const b = new DOMPoint(x + w, y + h).matrixTransform(m)
          if (
            Math.min(a.x, b.x) < ctx.canvas.width &&
            Math.max(a.x, b.x) > 0 &&
            Math.min(a.y, b.y) < ctx.canvas.height &&
            Math.max(a.y, b.y) > 0
          )
            window.__paradeDraws[name] = {
              flipped: m.a < 0 && m.d < 0,
            }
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
          if (names.includes(name)) {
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
      }, names)
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        (window.__plumbers ?? []).some((entry) => !entry.demo),
      )
      const scenes = [
        ['parade-float-hull', 0],
        ['parade-bandstand-hull', 2],
        ['parade-balloon-hull', 4],
        ['parade-stilt-walker-upper', 4],
        ['parade-interior-panel', 1],
      ]
      for (const [name, index] of scenes) {
        await page.evaluate(
          ({ name, index }) => {
            const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
            game.mode = 'map'
            game.mapNodeId = '4-1'
            game.mapWalk = null
            game.mapRevealTimer = 0
            game.updateMap({ pressed: { a: true }, held: {} })
            if (game.stage.code !== '4-1')
              throw new Error('Incorrect Parade Street fixture')
            game.mode = 'play'
            // Stage only the camera and visual state; gameplay is covered by
            // the connected Parade Street input replay.
            game.update = () => {}
            game.highContrast = false
            game.foes = []
            const deck = game.paradeFloats[index]
            if (!deck) throw new Error('Missing authored parade float')
            game.paradeInterior = null
            game.hero.x = deck.x + deck.w / 2
            game.hero.y = deck.y - 20
            if (name === 'parade-stilt-walker-upper') {
              const stilt = game.paradeStilt
              if (!stilt) throw new Error('Missing stilt walker')
              game.hero.x = stilt.x + stilt.w / 2
              game.hero.y = stilt.y - 20
            } else if (name === 'parade-interior-panel') {
              game.paradeInterior = { index, offset: deck.w / 2 }
              game.hero.y = deck.y + 16
            }
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__paradeDraws = {}
          },
          { name, index },
        )
        await page.waitForFunction((name) => window.__paradeDraws[name], name)
        const shot = await page.locator('#cabinet canvas').screenshot({
          path: path.join(output, `${width}x${height}-${name}.png`),
        })
        const sha = createHash('sha256').update(shot).digest('hex')
        console.log(
          `Parade Street ${width}x${height} ${name}: canvas sha256=${sha}`,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `Parade Street ${width}x${height}: ${sourceDir ? 'original' : 'synthetic'} five assets drawn`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
