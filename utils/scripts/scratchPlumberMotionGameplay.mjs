// Throwaway (t-025): capture every delivered heroine's motion atlas in real play at three sizes.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const out = process.env.OUT ?? 'test-results/plumber-motion'
await mkdir(out, { recursive: true })
const heroes = ['odette', 'priya', 'tala']
const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const report = {}
const serve = async (route) => {
  const name = new URL(route.request().url()).pathname.split('/').at(-1)
  try {
    const body = await readFile(path.join('public/save-the-plumber', name))
    return route.fulfill({ contentType: name.endsWith('.json') ? 'application/json' : 'image/webp', body })
  } catch {
    return route.fulfill({ status: 404, body: '' })
  }
}
try {
  for (const [width, height] of [[390, 844], [768, 1024], [1440, 900]]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'save-the-plumber', width, height,
      routes: [[/\/save-the-plumber\/[a-z]+-motion\.(json|webp)$/, serve]],
    })
    try {
      await page.evaluate(() => {
        const proto = CanvasRenderingContext2D.prototype
        const draw = proto.drawImage
        window.__motion = []
        proto.drawImage = function (image, ...args) {
          if (image instanceof HTMLImageElement && this.canvas.closest('#cabinet')) {
            const name = new URL(image.src, location.href).pathname.split('/').at(-1)
            if (name.endsWith('-motion.webp') && args.length === 8)
              window.__motion.push({ name, frame: Math.round(args[0] / 160) + 12 * Math.round(args[1] / 160) })
          }
          return draw.call(this, image, ...args)
        }
      })
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => (window.__plumbers ?? []).some((e) => !e.demo))
      await page.evaluate(() => {
        const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
        game.mode = 'map'
        game.mapNodeId = '1-1'
        game.mapWalk = null
        game.mapRevealTimer = 0
        game.updateMap({ pressed: { a: true }, held: {} })
        game.mode = 'play'
        game.foes = []
        game.highContrast = false
      })
      await page.waitForTimeout(500)
      for (const hero of heroes) {
        const ok = await page.evaluate((hero) => {
          const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
          for (let s = 8000; s < 8016; s++) {
            game.heroineSeed = s
            if (game.member.key === hero) return true
          }
          return false
        }, hero)
        if (!ok) throw new Error(`No seed for ${hero}`)
        const shots = {}
        const state = async (label, act) => {
          await page.evaluate(() => { window.__motion = [] })
          await act()
          const draws = await page.evaluate(() => window.__motion)
          const mine = draws.filter((d) => d.name === `${hero}-motion.webp`)
          const png = await page.locator('#cabinet canvas').first().screenshot()
          await writeFile(`${out}/${width}-${hero}-${label}.webp`, await sharp(png).resize({ width: Math.min(720, width) }).webp({ quality: 82 }).toBuffer())
          shots[label] = { draws: mine.length, frames: [...new Set(mine.map((d) => d.frame))].slice(0, 40) }
        }
        await state('idle', () => page.waitForTimeout(700))
        await state('run', async () => {
          await page.keyboard.down('ArrowRight'); await page.waitForTimeout(600)
          await page.keyboard.up('ArrowRight')
        })
        await state('skid', async () => {
          await page.keyboard.down('ArrowRight'); await page.waitForTimeout(500)
          await page.keyboard.up('ArrowRight'); await page.keyboard.down('ArrowLeft')
          await page.waitForTimeout(160); await page.keyboard.up('ArrowLeft')
        })
        await state('jump', async () => {
          await page.keyboard.down('Space'); await page.waitForTimeout(220)
          await page.keyboard.up('Space')
        })
        await page.waitForTimeout(900)
        await state('land', async () => {
          await page.keyboard.down('Space'); await page.waitForTimeout(220)
          await page.keyboard.up('Space'); await page.waitForTimeout(1300)
        })
        await state('climb', async () => {
          await page.evaluate(() => {
            const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
            const draw = game.drawHeroFigure
            game.__draw = draw
            game.drawHeroFigure = function (...args) {
              const was = this.climbing
              this.climbing = true
              this.climbStride += 1
              try { return draw.apply(this, args) } finally { this.climbing = was }
            }
          })
          await page.waitForTimeout(700)
          await page.evaluate(() => {
            const game = window.__plumbers.filter((e) => !e.demo).at(-1).game
            game.drawHeroFigure = game.__draw
          })
        })
        await state('hurt', async () => {
          await page.evaluate(() => { window.__plumbers.filter((e) => !e.demo).at(-1).game.hurtAge = 0 })
          await page.waitForTimeout(150)
        })
        report[`${width}x${height}/${hero}`] = shots
      }
      report[`${width}x${height}/errors`] = errors
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
await writeFile(`${out}/report.json`, JSON.stringify(report, null, 2))
console.log(JSON.stringify(report))
