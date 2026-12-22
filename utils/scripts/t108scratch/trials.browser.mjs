// Scratch only (never merged): time trials end to end in the real page, server and database (t-108).
import sharp from 'sharp'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const B = 'http://127.0.0.1:3111'
const api = async (p, body, token, method = body ? 'POST' : 'GET') => {
  const r = await fetch(B + '/api/' + p, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { s: r.status, j: await r.json().catch(() => null) }
}
const { cache, revision } = JSON.parse(
  readFileSync(new URL('./run.json', import.meta.url)),
)
const people = []
for (let i = 0; i < 14; i++) {
  const name = [
    'superkate',
    'pipwick',
    'amibot',
    'zuzu',
    'monstrique',
    'teo-fan',
    'a-very-long-player-name-indeed',
    'odette',
    'hodan',
    'tala',
    'priya',
    'marisol',
    'latecomer',
    'runner',
  ][i]
  const r = await api('users/register', {
    username: name,
    email: `${i}@example.test`,
    password: 'Local-test-1',
  })
  const l = r.j?.token
    ? r
    : await api('auth/login', { username: name, password: 'Local-test-1' })
  const pick = (o) =>
    o?.token ?? o?.data?.token ?? o?.user?.token ?? o?.data?.user?.token
  const id = r.j?.user?.id ?? r.j?.data?.user?.id ?? r.j?.data?.id
  people.push({ name, id, token: pick(l.j) })
}
console.log('PEOPLE', people.map((p) => p.id + (p.token ? '' : '!')).join(' '))
for (const p of people.slice(0, 13)) {
  if (p.id === 10) continue
  const r = await api(
    'plumber-times/runs',
    { course: '3-c:cache', revision, replay: cache, expectedAccountId: p.id },
    p.token,
  )
  console.log('SEED', p.name, r.s, JSON.stringify(r.j?.data ?? r.j?.message))
}
const browser = await chromium.launch({ args: ['--no-sandbox'] })
let shots = 0
async function shot(page, name) {
  const png = await page.screenshot()
  const jpg = await sharp(png)
    .resize({ width: 900, withoutEnlargement: true })
    .jpeg({ quality: 62 })
    .toBuffer()
  const text = jpg.toString('base64')
  for (let i = 0, n = 0; i < text.length; i += 3000, n++)
    console.log(`REVIEW ${name} ${n} ${text.slice(i, i + 3000)}`)
  shots++
}
const sizes = {
  phone: [390, 844, true],
  tablet: [768, 1024, true],
  desktop: [1440, 900, false],
  landscape: [844, 390, true],
}
for (const [size, [width, height, touch]] of Object.entries(sizes)) {
  const me = size === 'desktop' ? people[13] : null
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: 'reduce',
  })
  if (me)
    await ctx.addInitScript((t) => {
      localStorage.setItem('token', t)
      localStorage.setItem('stayLoggedIn', 'true')
    }, me.token)
  else
    await ctx.addInitScript(
      (t) => {
        localStorage.setItem('token', t)
        localStorage.setItem('stayLoggedIn', 'true')
      },
      people[size === 'phone' ? 12 : 1].token,
    )
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
  page.on('response', async (r) => {
    if (r.url().includes('plumber-times'))
      console.log(
        'NET',
        size,
        r.status(),
        r.url().split('/api/')[1],
        JSON.stringify((await r.json().catch(() => null))?.data ?? null).slice(
          0,
          260,
        ),
      )
  })
  const step = async (name, fn) => {
    try {
      await fn()
      console.log('OK', size, name)
    } catch (e) {
      console.log(
        'FAIL',
        size,
        name,
        String(e).slice(0, 400).replace(/\n/g, ' '),
      )
      await shot(page, size + '-FAIL-' + name)
    }
  }
  await step('open', async () => {
    await page.goto(B + '/play/save-the-plumber', {
      waitUntil: 'domcontentloaded',
      timeout: 240000,
    })
    await page.waitForSelector('[data-open-trials]', { timeout: 240000 })
    await page.waitForTimeout(5000)
  })
  for (const text of ['Skip', 'Close', 'Dismiss']) {
    const b = page.getByRole('button', { name: text, exact: true })
    if (await b.count())
      await b
        .first()
        .click({ timeout: 2000 })
        .catch(() => {})
  }
  if (size !== 'landscape') await shot(page, size + '-1-title')
  await step('pane', async () => {
    await page.click('[data-open-trials]', { timeout: 20000 })
    await page.waitForSelector('[data-trial-start]', { timeout: 60000 })
    await page.waitForTimeout(2500)
  })
  await shot(page, size + '-2-pane')
  await step('cache board', async () => {
    await page.getByRole('button', { name: 'Lantern Orchard' }).click()
    await page.click('[data-trial-course="3-c"]')
    await page.getByRole('button', { name: 'CACHE', exact: true }).click()
    await page.waitForSelector('.trials-rows li', { timeout: 20000 })
    await page.waitForTimeout(600)
  })
  await shot(page, size + '-3-board')
  const fit = await page.evaluate(() => {
    const box = (s) => {
      const r = document.querySelector(s)?.getBoundingClientRect()
      return r && [r.left, r.top, r.right, r.bottom].map(Math.round)
    }
    const v = document.querySelector('.plumber-viewport')
    return {
      win: [innerWidth, innerHeight],
      view: box('.plumber-viewport'),
      start: box('[data-trial-start]'),
      board: box('.trials-board'),
      list: box('.trials-courses'),
      scrollW: document.documentElement.scrollWidth,
      viewScroll: v && [
        v.scrollHeight,
        v.clientHeight,
        v.scrollWidth,
        v.clientWidth,
      ],
      small: [...document.querySelectorAll('.trials button')].filter(
        (b) => b.getBoundingClientRect().height < 28,
      ).length,
    }
  })
  console.log('FIT', size, JSON.stringify(fit))
  await step('run', async () => {
    await page.click('[data-trial-start]')
    await page.waitForSelector('.cabinet-canvas', {
      timeout: 60000,
      state: 'attached',
    })
    await page.waitForTimeout(3500)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(600)
    await shot(page, size + '-4-ready')
    await page.waitForTimeout(1200)
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(900)
    await page.keyboard.up('ArrowRight')
    if (size === 'desktop') {
      await page.keyboard.press('p')
      await page.waitForTimeout(4000)
      await shot(page, size + '-5-paused')
      await page.keyboard.press('p')
    }
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(4200)
    await page.keyboard.up('ArrowRight')
    await page.waitForTimeout(1500)
    await shot(page, size + '-6-result')
    await page.waitForTimeout(2500)
    await shot(page, size + '-7-result-late')
  })
  if (size === 'desktop') {
    await step('restart', async () => {
      await page.keyboard.press('f')
      await page.waitForTimeout(1500)
      await page.keyboard.down('ArrowRight')
      await page.waitForTimeout(700)
      await page.keyboard.up('ArrowRight')
      await shot(page, size + '-8-mid')
    })
    await step('back to board', async () => {
      await page
        .locator('.plumber-console-bottom')
        .getByRole('button', { name: 'TIME TRIALS' })
        .click()
      await page.waitForSelector('.trials-rows li', { timeout: 20000 })
      await page.waitForTimeout(1500)
      console.log(
        'BEST',
        await page.textContent('[data-trial-best]'),
        '|',
        (await page.textContent('.trials-board')).replace(/\s+/g, ' '),
      )
      await shot(page, size + '-9-after')
    })
    await step('reload keeps best', async () => {
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForSelector('[data-open-trials]', { timeout: 120000 })
      await page.waitForTimeout(5000)
      await page.click('[data-open-trials]')
      await page.getByRole('button', { name: 'Lantern Orchard' }).click()
      await page.click('[data-trial-course="3-c"]')
      await page.getByRole('button', { name: 'CACHE', exact: true }).click()
      await page.waitForTimeout(1500)
      console.log(
        'BEST AFTER RELOAD',
        await page.textContent('[data-trial-best]'),
      )
      const save = await api('arcade/saves/save-the-plumber', null, me.token)
      console.log(
        'ACCOUNT SAVE TIMES',
        JSON.stringify(save.j?.data?.save?.times),
      )
    })
    await step('scrapbook', async () => {
      await page
        .locator('.plumber-console-bottom')
        .getByRole('button', { name: /title menu/i })
        .click()
      await page.getByRole('button', { name: /WORLD SCRAPBOOK/ }).click()
      await page.waitForTimeout(1500)
      await shot(page, size + '-10-scrapbook')
      await page.locator('.plumber-stage-tile').first().click()
      await page.waitForSelector('[data-trial-start]')
    })
  }
  console.log('ERRORS', size, JSON.stringify(errors))
  await ctx.close()
}
await browser.close()
console.log('DONE', shots)
process.exit(0)
