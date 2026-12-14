import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

// Production mode fetches exact public media paths, without credentials or writes.
const assets = {
  '3-1-apricot-slope': 'stages/3-1-apricot-slope.webp',
  '3-4-hanging-conservatory': 'stages/3-4-hanging-conservatory.webp',
  'overripe-baron-idle': 'bosses/overripe-baron-idle.webp',
  'overripe-baron-tell': 'bosses/overripe-baron-tell.webp',
}
const names = Object.keys(assets)
const live = process.env.PLUMBER_LANTERN_LIVE === '1'
const root = 'https://kindrobots.org/images/arcade/save-the-plumber/'
const images = new Map()
for (const [i, name] of names.entries()) {
  if (live) {
    const response = await fetch(root + assets[name], {
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    })
    assert.equal(response.status, 200, name)
    const bytes = Buffer.from(await response.arrayBuffer())
    assert.equal((await sharp(bytes).metadata()).format, 'webp', name)
    images.set(name, bytes)
    console.log(
      name +
        ' live media sha256=' +
        createHash('sha256').update(bytes).digest('hex'),
    )
  } else {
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
          /\/images\/arcade\/save-the-plumber\/(?:stages|bosses)\/[a-z0-9-]+\.webp$/,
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
        ['3-1', '3-1', '3-1-apricot-slope'],
        ['3-castle', '3-4', '3-4-hanging-conservatory'],
        ['3-castle', '3-4', 'overripe-baron-idle'],
        ['3-castle', '3-4', 'overripe-baron-tell'],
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
            if (name.startsWith('overripe-baron')) {
              if (!game.boss) throw new Error('Missing Overripe Baron')
              game.boss.state = name.endsWith('tell') ? 'tell' : 'wait'
              focus(game.boss.x, game.boss.y - 20)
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
          `Lantern Orchard endpoints ${width}x${height} ${name}: canvas sha256=${sha}`,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `Lantern Orchard endpoints ${width}x${height}: ${live ? 'live media' : 'synthetic'} four assets drawn`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
