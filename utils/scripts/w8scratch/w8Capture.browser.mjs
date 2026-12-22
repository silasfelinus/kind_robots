// Scratch only (never merged): World 8 map, Last Tap Room and finale in the real
// cabinet at phone, tablet and desktop sizes, for t-088 device evidence.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { chromium } from 'playwright'
import { bundleCabinetFixture, openCabinet } from '../arcadeCabinetFixture.mjs'

const output =
  process.env.PLUMBER_ART_CAPTURES ?? 'test-results/plumber-world7/w8'
await mkdir(output, { recursive: true })
const types = { webp: 'image/webp', webm: 'video/webm', mp4: 'video/mp4' }
const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
const earlier = [
  ...['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle'],
  ...[2, 3, 4, 5, 6, 7].flatMap((w) =>
    ['1', '2', '3', 'h', 'f', '4', 'castle'].map((n) => `${w}-${n}`),
  ),
]
const road = ['8-1', '8-2', '8-h', '8-f', '8-3']
const valves = [
  '1-3',
  '1-h',
  '2-h',
  '3-2',
  '3-3',
  '4-h',
  '5-2',
  '6-2',
  '6-h',
  '7-3',
  '8-h',
  'sky-2',
  'sky-4',
]
const shots = [
  {
    name: 'map-before-castle',
    node: '8-3',
    secrets: [],
    castle: false,
    map: true,
  },
  {
    name: 'tap-room-before-castle',
    node: '8-s',
    secrets: ['1-3', '7-3'],
    castle: false,
    label: 'Tapkeeper',
  },
  {
    name: 'tap-room-after-castle',
    node: '8-s',
    secrets: valves,
    castle: true,
    label: 'Lady Spigot',
    host: true,
  },
  {
    name: 'map-world-8-clear',
    node: '8-castle',
    secrets: valves,
    castle: true,
    map: true,
  },
  { name: 'finale', node: '8-castle', secrets: [], castle: true, finale: true },
]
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
          /\/save-the-plumber\/maps\/world-8\.(webp|webm|mp4)$/,
          async (route) => {
            const file = new URL(route.request().url()).pathname
            const ext = file.split('.').at(-1)
            return route.fulfill({
              contentType: types[ext],
              body: await readFile(path.join('public', file)),
            })
          },
        ],
      ],
    })
    try {
      await page.evaluate(() => {
        const proto = CanvasRenderingContext2D.prototype
        const fillText = proto.fillText
        window.__w8Labels = new Set()
        proto.fillText = function (label, ...rest) {
          if (this.canvas.closest('#cabinet')) window.__w8Labels.add(label)
          return fillText.call(this, label, ...rest)
        }
      })
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        (window.__plumbers ?? []).some((entry) => !entry.demo),
      )
      for (const shot of shots) {
        await page.evaluate(
          ({ shot, earlier, road }) => {
            const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
            game.done = new Set([
              ...earlier,
              ...road,
              ...(shot.castle ? ['8-castle'] : []),
            ])
            game.secrets = new Set(shot.secrets)
            game.tokens = 40
            game.toolRoll = ['sailwing']
            game.mapNodeId = shot.node
            game.mapWalk = null
            game.mapRevealTimer = 0
            game.mapReveal = []
            game.mode = 'map'
            if (shot.finale) {
              game.loadStage(31)
              game.mode = 'victory'
              game.modeTimer = 100000
            } else if (!shot.map) {
              game.updateMap({ pressed: { a: true }, held: {} })
              if (game.mode !== 'shop') throw new Error('Stall did not open')
            }
            window.__w8Labels.clear()
          },
          { shot, earlier, road },
        )
        if (shot.label)
          await page.waitForFunction(
            (label) => window.__w8Labels.has(label),
            shot.label,
          )
        if (shot.host)
          await page.waitForFunction(() =>
            [...window.__w8Labels].some((l) => l.startsWith('SPIGOT: ')),
          )
        else await page.waitForTimeout(400)
        const labels = await page.evaluate(() => [...window.__w8Labels])
        if (!shot.map && !shot.finale) {
          assert.ok(labels.includes('THE LAST TAP ROOM'), labels.join(' | '))
          assert.ok(
            labels.some((l) => l.startsWith('TEO: ')),
            labels.join(' | '),
          )
          assert.equal(
            labels.some((l) => l.startsWith('SPIGOT: ')),
            !!shot.host,
          )
        }
        const png = await page.locator('#cabinet canvas').screenshot({
          path: path.join(output, `${width}x${height}-${shot.name}.png`),
        })
        const thumb = (
          await sharp(png)
            .resize({ width: 640, height: 640, fit: 'inside' })
            .jpeg({ quality: 80 })
            .toBuffer()
        ).toString('base64')
        for (let i = 0; i < thumb.length; i += 4000)
          console.log(
            `REVIEW ${width}x${height}-${shot.name} ${i / 4000} ${thumb.slice(i, i + 4000)}`,
          )
        const sha = createHash('sha256').update(png).digest('hex')
        console.log(
          `World 8 ${width}x${height} ${shot.name} canvas sha256=${sha} labels=${JSON.stringify(labels.filter((l) => /TAP|Tapkeeper|Spigot|SPIGOT|TEO|RIVERS|STAGES/.test(l)))}`,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `World 8 ${width}x${height}: map, shop and finale drawn, no page errors`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
