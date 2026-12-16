// t-073 visual acceptance: actual cabinet canvas, not a substitute renderer.
// Map media is checked-in original art; the host is synthetic only on PRs.
// Gameplay completion is separately proved by the connected Maker replay.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const output = 'test-results/plumber-world-six'
await mkdir(output, { recursive: true })
const origin = 'https://kindrobots.org'
const live = process.env.PLUMBER_RECEIPTS_LIVE === '1'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const mapBase = '/save-the-plumber/maps/world-6'
const mapMedia = new Map()
for (const ext of ['webp', 'webm', 'mp4']) {
  const url = mapBase + '.' + ext
  const bytes = await readFile('public' + url)
  assert.ok(bytes.length > 1000, url)
  if (ext === 'webp')
    assert.equal((await sharp(bytes).metadata()).format, 'webp')
  if (live) {
    const response = await fetch(origin + url, {
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    })
    assert.equal(response.status, 200, url)
    assert.equal(
      sha(Buffer.from(await response.arrayBuffer())),
      sha(bytes),
      url,
    )
  }
  mapMedia.set(url, bytes)
  console.log(`World 6 map ${ext}: sha256=${sha(bytes)}`)
}
const hostPath = '/images/arcade/save-the-plumber/bosses/prism-mole-idle.webp'
let host
if (live) {
  const response = await fetch(origin + hostPath, {
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })
  assert.equal(response.status, 200, hostPath)
  host = Buffer.from(await response.arrayBuffer())
} else {
  // Credential-free marker with a white keyable border and solid center.
  const pixels = Buffer.alloc(96 * 96 * 3, 255)
  for (let y = 16; y < 80; y++)
    for (let x = 24; x < 72; x++) {
      const i = (y * 96 + x) * 3
      pixels[i] = 70
      pixels[i + 1] = 50
      pixels[i + 2] = 150
    }
  host = await sharp(pixels, {
    raw: { width: 96, height: 96, channels: 3 },
  })
    .webp()
    .toBuffer()
}
assert.equal((await sharp(host).metadata()).format, 'webp')
console.log(`Prism Mole ${live ? 'served' : 'synthetic'} sha256=${sha(host)}`)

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
    for (const motion of [false, true]) {
      const { page, context, errors } = await openCabinet(browser, fixture, {
        slug: 'save-the-plumber',
        width,
        height,
        routes: [
          [
            /\/save-the-plumber\/maps\/world-6\.(webp|webm|mp4)$/,
            (route) => {
              const url = new URL(route.request().url()).pathname
              const ext = url.split('.').at(-1)
              if (!motion && ext !== 'webp')
                return route.fulfill({ status: 404, body: '' })
              return route.fulfill({
                contentType: ext === 'webp' ? 'image/webp' : 'video/' + ext,
                body: mapMedia.get(url),
              })
            },
          ],
          [
            /\/images\/arcade\/save-the-plumber\/bosses\/prism-mole-idle\.webp$/,
            (route) => route.fulfill({ contentType: 'image/webp', body: host }),
          ],
        ],
      })
      try {
        // Keep provenance through the sprite-keying offscreen canvas.
        await page.evaluate(
          ({ mapBase, hostPath }) => {
            const sources = new WeakMap()
            const trace = { still: false, video: [], host: false, text: [] }
            window.__worldSixTrace = trace
            const proto = CanvasRenderingContext2D.prototype
            const draw = proto.drawImage
            proto.drawImage = function (source, ...args) {
              const name =
                source instanceof HTMLImageElement ||
                source instanceof HTMLVideoElement
                  ? new URL(source.currentSrc || source.src, location.href)
                      .pathname
                  : sources.get(source)
              if (name) sources.set(this.canvas, name)
              if (this.canvas.closest('#cabinet')) {
                if (name === mapBase + '.webp') trace.still = true
                if (
                  source instanceof HTMLVideoElement &&
                  name?.startsWith(mapBase + '.') &&
                  source.muted &&
                  source.loop
                ) {
                  if (trace.video.length < 100)
                    trace.video.push(source.currentTime)
                }
                if (name === hostPath) trace.host = true
              }
              return draw.call(this, source, ...args)
            }
            const fillText = proto.fillText
            proto.fillText = function (label, ...args) {
              if (
                this.canvas.closest('#cabinet') &&
                !trace.text.includes(label)
              )
                trace.text.push(label)
              return fillText.call(this, label, ...args)
            }
          },
          { mapBase, hostPath },
        )
        await page.keyboard.press('Enter')
        await page.waitForFunction(() =>
          (window.__plumbers ?? []).some((entry) => !entry.demo),
        )
        await page.evaluate(() => {
          // Explicit visual-only fixture of the completed world. It cannot
          // award acceptance for earned clears; that is the Maker contract.
          const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
          game.done = new Set([
            '6-1',
            '6-2',
            '6-c',
            '6-h',
            '6-3',
            '6-f',
            '6-4',
            '6-castle',
          ])
          game.secrets = new Set(['6-2', '6-h'])
          game.mapNodeId = '6-b'
          game.mode = 'map'
          game.mapWalk = null
          game.mapRevealTimer = 0
          game.mapToast = 0
          game.toolRoll = []
          game.prospector = 0
        })
        if (motion) {
          await page.waitForFunction(() => {
            const v = window.__worldSixTrace.video
            return v.length > 1 && Math.max(...v) - Math.min(...v) > 0.1
          })
        } else {
          await page.waitForFunction(() => window.__worldSixTrace.still)
        }
        await page.waitForFunction(() =>
          window.__worldSixTrace.text.some((s) => s.includes('STAGES 8/8')),
        )
        const canvas = page.locator('#cabinet canvas')
        const mapShot = await canvas.screenshot({
          path: path.join(
            output,
            `${width}x${height}-map-${motion ? 'motion' : 'still'}.png`,
          ),
        })
        console.log(`World 6 ${width}x${height} map sha256=${sha(mapShot)}`)
        if (motion) {
          await page.evaluate(() => {
            const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
            game.updateMap({ pressed: { a: true }, held: {} })
            if (game.mode !== 'chimes' || !game.chimeHost)
              throw new Error('Cabin or post-castle host unavailable')
          })
          await page.waitForFunction(() => {
            const trace = window.__worldSixTrace
            return (
              trace.host &&
              trace.text.includes('PRISM MOLE') &&
              trace.text.includes("PROSPECTOR'S CABIN") &&
              trace.text.includes('D-PAD  ECHO    A  HEAR AGAIN    B  LEAVE')
            )
          })
          const cabin = await canvas.screenshot({
            path: path.join(output, `${width}x${height}-cabin.png`),
          })
          console.log(`World 6 ${width}x${height} cabin sha256=${sha(cabin)}`)
        }
        const bounds = await canvas.boundingBox()
        assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
        assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
        assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
        assert.deepEqual(errors, [])
      } finally {
        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}
