// Scratch only (never merged): World 7 map and Lantern Stall in the real
// cabinet at phone, tablet and desktop sizes, for t-081 device evidence.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import { bundleCabinetFixture, openCabinet } from '../arcadeCabinetFixture.mjs'

const output =
  process.env.PLUMBER_ART_CAPTURES ?? 'test-results/plumber-world7/w7'
await mkdir(output, { recursive: true })
const types = { webp: 'image/webp', webm: 'video/webm', mp4: 'video/mp4' }
const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
const earlier = [
  ...['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle'],
  ...[2, 3, 4, 5, 6].flatMap((w) =>
    ['1', '2', '3', 'h', 'f', '4', 'castle'].map((n) => `${w}-${n}`),
  ),
]
const road = ['7-1', '7-2', '7-3', '7-h', '7-f', '7-4']
const shots = [
  { name: 'map-7-3-after-secret', node: '7-3', castle: false, map: true },
  {
    name: 'stall-before-castle',
    node: '7-s',
    castle: false,
    label: 'Lantern Keeper',
  },
  {
    name: 'stall-after-castle',
    node: '7-s',
    castle: true,
    label: 'The Umbrella Dragon',
    host: true,
  },
  { name: 'map-world-7-clear', node: '7-castle', castle: true, map: true },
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
          /\/save-the-plumber\/maps\/world-7\.(webp|webm|mp4)$/,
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
        window.__w7Labels = new Set()
        proto.fillText = function (label, ...rest) {
          if (this.canvas.closest('#cabinet')) window.__w7Labels.add(label)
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
              ...(shot.castle ? ['7-castle'] : []),
            ])
            game.secrets = new Set(['7-3'])
            game.tokens = 40
            game.toolRoll = ['sailwing']
            game.mapNodeId = shot.node
            game.mapWalk = null
            game.mapRevealTimer = 0
            game.mapReveal = []
            game.mode = 'map'
            if (!shot.map) {
              game.updateMap({ pressed: { a: true }, held: {} })
              if (game.mode !== 'shop') throw new Error('Stall did not open')
            }
            window.__w7Labels.clear()
          },
          { shot, earlier, road },
        )
        if (shot.label)
          await page.waitForFunction(
            (label) => window.__w7Labels.has(label),
            shot.label,
          )
        if (shot.host)
          await page.waitForFunction(() =>
            [...window.__w7Labels].some((l) => l.startsWith('DRAGON: ')),
          )
        else await page.waitForTimeout(400)
        const labels = await page.evaluate(() => [...window.__w7Labels])
        if (!shot.map) {
          assert.ok(labels.includes('LANTERN STALL'), labels.join(' | '))
          assert.ok(
            labels.some((l) => l.includes('X  TRADE')),
            labels.join(' | '),
          )
          assert.equal(
            labels.some((l) => l.startsWith('DRAGON: ')),
            !!shot.host,
          )
        }
        const png = await page.locator('#cabinet canvas').screenshot({
          path: path.join(output, `${width}x${height}-${shot.name}.png`),
        })
        const sha = createHash('sha256').update(png).digest('hex')
        console.log(
          `World 7 ${width}x${height} ${shot.name} canvas sha256=${sha} labels=${JSON.stringify(labels.filter((l) => /STALL|Keeper|Dragon|DRAGON|TRADE|Lantern|Bazaar|Teahouse/.test(l)))}`,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `World 7 ${width}x${height}: map and stall drawn, no page errors`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
