import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const names = [
  'cider-house-interior',
  'pressroom-keep-interior',
  'old-pulpjaw-idle',
  'old-pulpjaw-tell',
  'windfall-ridge-storm',
  'windfall-fruit-cart',
  'carry-lantern',
  'rootcellar-roots',
  'canopy-treehouse-planks',
]
const sourceDir = process.env.PLUMBER_LANTERN_ORIGINALS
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
        window.__lanternDraws = {}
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
            window.__lanternDraws[name] = {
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
            if (args.length === 4 || args.length === 8)
              record(this, name, ...args.slice(-4))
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
        ['3-h', '3-h', 'cider-house-interior'],
        ['3-f', '3-f', 'pressroom-keep-interior'],
        ['3-f', '3-f', 'old-pulpjaw-idle'],
        ['3-f', '3-f', 'old-pulpjaw-tell'],
        ['3-4', '3-windfall', 'windfall-ridge-storm'],
        ['3-4', '3-windfall', 'windfall-fruit-cart'],
        ['3-2', '3-2', 'carry-lantern'],
        ['3-2', '3-2', 'rootcellar-roots'],
        ['3-3', '3-3', 'canopy-treehouse-planks'],
      ]
      for (const [node, code, name] of scenes) {
        await page.evaluate(
          ({ node, code, name }) => {
            const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
            game.mode = 'map'
            game.mapNodeId = node
            game.mapWalk = null
            game.mapRevealTimer = 0
            game.updateMap({ pressed: { a: true }, held: {} })
            if (game.stage.code !== code)
              throw new Error('Incorrect visual fixture stage: ' + node)
            game.mode = 'play'
            // Stage only the camera and relevant visual state, not gameplay.
            game.update = () => {}
            game.highContrast = false
            game.foes = []
            const focus = (x, y) => {
              game.hero.x = x
              game.hero.y = y
            }
            if (name.startsWith('old-pulpjaw')) {
              if (!game.boss) throw new Error('Missing Pulpjaw')
              game.boss.state = name.endsWith('tell') ? 'tell' : 'idle'
              focus(game.boss.x, game.boss.y - 20)
            } else if (name === 'windfall-fruit-cart') {
              const cart = game.orchardCarts[0]?.deck
              if (!cart) throw new Error('Missing orchard cart')
              focus(cart.x + cart.w / 2, cart.y - 20)
            } else if (name === 'carry-lantern') {
              const lantern = game.fruits.find((fruit) => fruit.lantern)
              if (!lantern) throw new Error('Missing carry lantern')
              focus(lantern.x, lantern.y - 20)
            } else if (name === 'rootcellar-roots') {
              const span = game.wildwater?.rootsWake?.[0]
              if (!span) throw new Error('Missing Roots Wake span')
              game.wildwaterActive = true
              game.wildwaterCells.add(span.row * game.stage.cols + span.from)
              focus(span.from * 16 + 8, span.row * 16 - 20)
            } else if (name === 'canopy-treehouse-planks') {
              const handle = game.ziplines?.[0]?.from
              if (!handle) throw new Error('Missing treehouse zipline')
              focus((handle.col - 2) * 16 + 8, (handle.row + 2) * 16 - 20)
            }
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__lanternDraws = {}
          },
          { node, code, name },
        )
        await page.waitForFunction((name) => window.__lanternDraws[name], name)
        const shot = await page.locator('#cabinet canvas').screenshot()
        const sha = createHash('sha256').update(shot).digest('hex')
        console.log(
          `Lantern Orchard ${width}x${height} ${name}: canvas sha256=${sha}`,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `Lantern Orchard ${width}x${height}: ${sourceDir ? 'original' : 'synthetic'} nine assets drawn`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
