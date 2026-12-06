import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const names = [
  'bulwark-interior',
  'bulwark-barnacle-holds',
  'bosun-brine-idle',
  'bosun-brine-tell',
]
const sourceDir = process.env.PLUMBER_BULWARK_ORIGINALS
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
        pixels[p] = 35 + i * 45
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
          /\/images\/arcade\/save-the-plumber\/(?:props|bosses)\/(?:bulwark-[a-z-]+|bosun-brine-[a-z-]+)\.webp$/,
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
        // Track original provenance through both keyed sprite canvases.
        const sources = new WeakMap()
        window.__bulwarkDraws = {}
        const proto = CanvasRenderingContext2D.prototype
        const draw = proto.drawImage
        proto.drawImage = function (image, ...args) {
          const name =
            image instanceof HTMLImageElement
              ? new URL(image.src, location.href).pathname
                  .split('/')
                  .at(-1)
                  .replace(/\.webp$/, '')
              : sources.get(image)
          if (
            name?.startsWith('bulwark-') ||
            name?.startsWith('bosun-brine-')
          ) {
            sources.set(this.canvas, name)
            if (this.canvas.closest('#cabinet')) {
              const rect = args.length === 8 ? args.slice(4) : args
              const [x, y, w, h] = rect
              const m = this.getTransform()
              const a = new DOMPoint(x, y).matrixTransform(m)
              const b = new DOMPoint(x + w, y + h).matrixTransform(m)
              if (
                Math.min(a.x, b.x) < this.canvas.width &&
                Math.max(a.x, b.x) > 0 &&
                Math.min(a.y, b.y) < this.canvas.height &&
                Math.max(a.y, b.y) > 0
              )
                window.__bulwarkDraws[name] = true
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
        game.mapNodeId = '2-f'
        game.mapWalk = null
        game.mapRevealTimer = 0
        game.updateMap({ pressed: { a: true }, held: {} })
        if (game.stage.code !== '2-f' || game.boss?.name !== 'Bosun Brine')
          throw new Error('Bulwark map-node fixture lost its authored course')
        game.mode = 'play'
        // Stage rendering only; the actual-input fortress test covers play.
        game.update = () => {}
        game.highContrast = false
        game.foes = []
      })
      await page.waitForFunction(
        () => window.__bulwarkDraws['bulwark-interior'],
      )
      await page.evaluate(() => {
        const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
        game.hero.x = 41 * 16 + 8
        game.hero.y = 21 * 16 - 20
        game.ground = true
        if (!game.turnWildTap() || !game.wildwaterActive)
          throw new Error('Barnacle Bloom fixture could not activate the tap')
        game.camera = game.cameraTarget()
        game.cameraY = game.cameraTargetY()
        window.__bulwarkDraws = {}
      })
      await page.waitForFunction(
        () => window.__bulwarkDraws['bulwark-barnacle-holds'],
      )
      for (const pose of ['idle', 'tell']) {
        await page.evaluate((pose) => {
          const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
          game.hero.x = game.boss.x - 32
          game.hero.y = game.boss.y - 20
          game.boss.state = pose === 'idle' ? 'wait' : 'tell'
          game.camera = game.cameraTarget()
          game.cameraY = game.cameraTargetY()
          window.__bulwarkDraws = {}
        }, pose)
        await page.waitForFunction(
          (name) => window.__bulwarkDraws[name],
          'bosun-brine-' + pose,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `Bulwark ${width}x${height}: ${sourceDir ? 'original' : 'synthetic'} interior, handholds and both boss poses drawn`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
