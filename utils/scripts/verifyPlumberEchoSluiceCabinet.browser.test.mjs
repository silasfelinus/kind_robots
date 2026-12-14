import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const names = [
  'echo-sluice-backdrop',
  'echo-sluice-flooded-gallery',
  'echo-sluice-noise-gate',
  'echo-sluice-hush-gate',
  'echo-sluice-control',
]
const sourceDir = process.env.PLUMBER_ECHO_SLUICE_ORIGINALS
const output =
  process.env.PLUMBER_ECHO_SLUICE_CAPTURES ??
  'test-results/plumber-echo-sluice/synthetic'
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
        window.__echoSluiceDraws = {}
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
            window.__echoSluiceDraws[name] = {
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
            if (args.length === 8) record(this, name, ...args.slice(4))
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
      for (const name of names) {
        await page.evaluate((name) => {
          const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
          game.mode = 'map'
          game.mapNodeId = '6-3'
          game.mapWalk = null
          game.mapRevealTimer = 0
          game.updateMap({ pressed: { a: true }, held: {} })
          if (game.stage?.code !== '6-3' || !game.echoGates?.length)
            throw new Error('Incorrect Echo Sluice fixture')
          game.mode = 'play'
          game.update = () => {}
          game.highContrast = false
          game.foes = []
          const focus = (col, row) => {
            game.hero.x = col * 16
            game.hero.y = row * 16 - 20
          }
          // Aqueduct: the bell yard past the splice; flooded gallery: its
          // dry exit ledge; noise gate: the yard's first gate (closed);
          // hush gate: in the hush loft; control: by the control wheel.
          for (const gate of game.echoGates) gate.open = 0
          if (name === 'echo-sluice-flooded-gallery') focus(661.5, 8)
          else if (name === 'echo-sluice-noise-gate') focus(293.5, 17)
          else if (name === 'echo-sluice-hush-gate') focus(933.5, 9)
          else if (name === 'echo-sluice-control') focus(678.5, 17)
          else focus(300.5, 17)
          game.camera = game.cameraTarget()
          game.cameraY = game.cameraTargetY()
          window.__echoSluiceDraws = {}
        }, name)
        await page.waitForFunction(
          (name) => window.__echoSluiceDraws[name],
          name,
        )
        const shot = await page.locator('#cabinet canvas').screenshot({
          path: path.join(output, `${width}x${height}-${name}.png`),
        })
        const sha = createHash('sha256').update(shot).digest('hex')
        console.log(
          `Echo Sluice ${width}x${height} ${name}: canvas sha256=${sha}`,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `Echo Sluice ${width}x${height}: ${sourceDir ? 'original' : 'synthetic'} five assets drawn`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
