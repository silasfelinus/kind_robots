// Throwaway (checkmate-chaos t-028): capture the shared board in real play at three sizes.
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'

const out = process.env.OUT ?? 'test-results/chaos-board'
const base = 'http://127.0.0.1:3311'
await mkdir(out, { recursive: true })
const sizes = [
  ['phone', 390, 844, 2],
  ['tablet', 768, 1024, 1],
  ['desktop', 1440, 900, 1],
]
const worlds = ['ashen', 'sugarbomb', 'jackpot', 'contrast']
const report = []
const browser = await chromium.launch({ args: ['--no-sandbox'] })

function settings(world, extra = {}) {
  return {
    version: 1,
    board: world,
    pieces: 'classic',
    coordinates: true,
    largePieces: false,
    music: false,
    effects: false,
    musicVolume: 0,
    effectsVolume: 0,
    textSize: 'normal',
    ...extra,
  }
}

async function open(size, prefs) {
  const [, width, height, scale] = size
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    reducedMotion: 'reduce',
  })
  await context.addCookies([
    { name: 'kr-skip-startup-v1', value: 'true', url: base },
  ])
  await context.addInitScript((value) => {
    localStorage.setItem('kr-checkmate-settings-v1:guest', value)
    localStorage.setItem(
      'kindrobots:game-intro:v1',
      JSON.stringify({
        'checkmate-chaos': {
          version: 1,
          status: 'completed',
          at: new Date().toISOString(),
        },
      }),
    )
  }, JSON.stringify(prefs))
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)))
  await page.goto(base + '/play/checkmate-chaos', {
    waitUntil: 'domcontentloaded',
    timeout: 240000,
  })
  return { context, page, errors }
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(out, name + '.png') })
}

async function toBoard(page, label) {
  const classic = page.locator('[data-testid="chaos-mode-classic"]')
  await classic.waitFor({ state: 'visible', timeout: 240000 })
  await page.waitForTimeout(2500)
  await shot(page, label + '-0-launcher')
  for (let attempt = 0; attempt < 4; attempt++) {
    await classic.click({ timeout: 15000 }).catch(() => {})
    const setup = page.locator('[data-testid="chaos-classic-setup"]')
    if (await setup.isVisible().catch(() => false)) break
    await page.waitForTimeout(1500)
  }
  await page
    .locator('[data-testid="chaos-classic-setup"] select')
    .first()
    .selectOption('local')
    .catch(() => {})
  await page
    .getByRole('button', { name: /Start match|Replace match/ })
    .click({ timeout: 20000 })
  await page
    .locator('[data-testid="chaos-board"]')
    .waitFor({ state: 'visible', timeout: 30000 })
  await page.waitForTimeout(600)
}

async function measure(page) {
  return page.evaluate(() => {
    const board = document.querySelector('[data-testid="chaos-board"]')
    const grid = board?.querySelector('.chaos-grid')
    const square = board?.querySelector('.chaos-square')
    const piece = board?.querySelector('.chaos-piece')
    const box = (node) => {
      if (!node) return null
      const r = node.getBoundingClientRect()
      return [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10) / 10)
    }
    return {
      viewport: [innerWidth, innerHeight],
      board: box(board),
      grid: box(grid),
      square: box(square),
      piece: box(piece),
      pieceFont: piece ? getComputedStyle(piece).fontFamily : null,
      scrolls:
        document.documentElement.scrollHeight > innerHeight + 1 ||
        document.documentElement.scrollWidth > innerWidth + 1,
    }
  })
}

for (const size of sizes) {
  for (const world of worlds) {
    const label = `${size[0]}-${world}`
    const entry = { label }
    const { context, page, errors } = await open(size, settings(world))
    try {
      await toBoard(page, label)
      await shot(page, label + '-1-start')
      await page.locator('button[aria-label="g1 N"]').click()
      await page.waitForTimeout(300)
      await shot(page, label + '-2-knight-selected')
      await page.locator('button[aria-label="f3 ."]').click()
      await page.waitForTimeout(500)
      await page
        .getByRole('button', { name: 'Ready' })
        .click({ timeout: 3000 })
        .catch(() => {})
      await page.waitForTimeout(400)
      await shot(page, label + '-3-after-move')
      entry.measure = await measure(page)
    } catch (error) {
      entry.error = String(error).slice(0, 400)
      await shot(page, label + '-error').catch(() => {})
    }
    entry.pageErrors = errors.slice(0, 5)
    report.push(entry)
    await context.close()
  }
}

const variants = [
  ['letters', settings('jackpot', { pieces: 'letters' })],
  ['large-no-coordinates', settings('ashen', { largePieces: true, coordinates: false })],
  ['painted-legacy', settings('ashen', { pieces: 'painted' })],
]
for (const [name, prefs] of variants) {
  for (const size of [sizes[0], sizes[2]]) {
    const label = `${size[0]}-variant-${name}`
    const entry = { label }
    const { context, page, errors } = await open(size, prefs)
    try {
      await toBoard(page, label)
      await page.locator('button[aria-label^="e2 "]').click()
      await page.waitForTimeout(300)
      await shot(page, label)
      entry.measure = await measure(page)
    } catch (error) {
      entry.error = String(error).slice(0, 400)
      await shot(page, label + '-error').catch(() => {})
    }
    entry.pageErrors = errors.slice(0, 5)
    report.push(entry)
    await context.close()
  }
}

for (const size of sizes) {
  const label = `${size[0]}-tutorial`
  const entry = { label }
  const { context, page, errors } = await open(size, settings('sugarbomb'))
  try {
    await page
      .locator('[data-testid="chaos-mode-classic"]')
      .waitFor({ state: 'visible', timeout: 240000 })
    await page.waitForTimeout(2500)
    await page.getByRole('button', { name: 'Tutorial', exact: true }).click()
    for (let step = 0; step < 14; step++) {
      if (
        await page
          .locator('[data-testid="chaos-board"]')
          .isVisible()
          .catch(() => false)
      )
        break
      await shot(page, `${label}-step-${step}`)
      const next = page
        .getByRole('button', { name: /Next|Continue|Start|Got it/ })
        .first()
      if (await next.isVisible().catch(() => false)) await next.click()
      else {
        const choice = page.locator('main button').nth(2 + (step % 3))
        await choice.click({ timeout: 3000 }).catch(() => {})
      }
      await page.waitForTimeout(500)
    }
    await shot(page, label)
    entry.measure = await measure(page)
  } catch (error) {
    entry.error = String(error).slice(0, 400)
    await shot(page, label + '-error').catch(() => {})
  }
  entry.pageErrors = errors.slice(0, 5)
  report.push(entry)
  await context.close()
}

await browser.close()
await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
