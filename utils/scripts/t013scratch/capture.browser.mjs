// Scratch only (never merged): t-095, t-023 and t-013 device evidence in the real cabinet.
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { chromium } from 'playwright'
import { bundleCabinetFixture, openCabinet } from '../arcadeCabinetFixture.mjs'

const SIZE = process.env.SIZE
const [width, height, touch] = {
  phone: [375, 812, true],
  tablet: [768, 1024, true],
  desktop: [1440, 900, false],
  landscape: [844, 390, true],
}[SIZE]
const out =
  process.env.PLUMBER_ART_CAPTURES ?? 'test-results/plumber-world7/t013'
await mkdir(out, { recursive: true })
const types = {
  webp: 'image/webp',
  webm: 'video/webm',
  mp4: 'video/mp4',
  json: 'application/json',
  png: 'image/png',
  mp3: 'audio/mpeg',
}
const live = new Map(),
  missing = new Set()
let artMs = []
async function liveArt(route) {
  const p = new URL(route.request().url()).pathname
  if (!live.has(p))
    live.set(
      p,
      (async () => {
        for (let i = 0; i < 3; i++) {
          try {
            const t = Date.now()
            const r = await fetch('https://kindrobots.org' + p, {
              headers: { 'user-agent': 'cabinet-acceptance' },
            })
            if (r.ok) {
              const body = Buffer.from(await r.arrayBuffer())
              artMs.push([Date.now() - t, body.length])
              return {
                status: 200,
                contentType:
                  r.headers.get('content-type') ?? types[p.split('.').at(-1)],
                body,
              }
            }
            if (r.status === 404) break
          } catch {}
          await new Promise((r) => setTimeout(r, 500))
        }
        missing.add(p)
        return { status: 404, body: '' }
      })(),
    )
  await route.fulfill(await live.get(p)).catch(() => {})
}
async function disk(route) {
  const p = new URL(route.request().url()).pathname
  try {
    await route.fulfill({
      contentType: types[p.split('.').at(-1)],
      body: await readFile(path.join('public', p)),
    })
  } catch {
    missing.add(p)
    await route.fulfill({ status: 404, body: '' }).catch(() => {})
  }
}
const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const t0 = Date.now()
const { page, context, errors } = await openCabinet(browser, fixture, {
  slug: 'save-the-plumber',
  width,
  height,
  touch,
  routes: [
    [/\/images\/.+/, liveArt],
    [/\/save-the-plumber\/.+\.(webp|webm|mp4|json)$/, disk],
  ],
})
console.log('LOAD', SIZE, 'canvas after', Date.now() - t0, 'ms')
const wait = (ms) => page.waitForTimeout(ms)
const G = (fn, arg) =>
  page.evaluate(
    `(()=>{const game=window.__plumbers.filter(e=>!e.demo).at(-1)?.game;const arg=${JSON.stringify(arg ?? null)};return (${fn.toString()})(game,arg)})()`,
  )
const state = () =>
  G(
    (g) =>
      g && {
        mode: g.mode,
        code: g.stage?.code,
        x: g.hero.x / 16,
        y: g.hero.y / 16,
        vy: g.hero.vy,
        ground: g.ground,
        node: g.mapNodeId,
        over: g.over,
      },
  )
async function shot(name) {
  const png = await page.screenshot({
    path: path.join(out, `${SIZE}-${name}.png`),
  })
  const jpg = (
    await sharp(png)
      .resize({
        width: SIZE === 'desktop' ? 800 : 480,
        height: 900,
        fit: 'inside',
      })
      .jpeg({ quality: 70 })
      .toBuffer()
  ).toString('base64')
  for (let i = 0, n = 0; i < jpg.length; i += 4000, n++)
    console.log(`REVIEW ${SIZE}-${name} ${n} ${jpg.slice(i, i + 4000)}`)
}
const fail = []
async function step(name, fn) {
  try {
    const r = await fn()
    console.log('OK', SIZE, name, r === undefined ? '' : JSON.stringify(r))
  } catch (e) {
    fail.push(name)
    console.log('FAIL', SIZE, name, String(e).slice(0, 300).replace(/\n/g, ' '))
    await shot('FAIL-' + name.replace(/\W+/g, '-'))
  }
}

// --- Real controls, from the start screen into Rainy Courtyard ---------------
const cdp = await context.newCDPSession(page)
const sel = {
  a: '.cabinet-ball-a',
  b: '.cabinet-ball-b',
  x: '.cabinet-ball-x',
  y: '.cabinet-ball-y',
}
async function point(button) {
  if (sel[button]) {
    const b = await page.locator(sel[button]).first().boundingBox()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
  const b = await page.locator('.cabinet-dpad').first().boundingBox()
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[
    button
  ]
  return [
    b.x + b.width / 2 + dx * b.width * 0.34,
    b.y + b.height / 2 + dy * b.height * 0.34,
  ]
}
const fingers = new Map()
const touchPoints = () =>
  [...fingers.values()].map(([x, y, id]) => ({ x, y, id }))
const KEY = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
}
const keys = await page.evaluate(() => null)
const pad = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  start: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
}
let way = touch ? 'touch' : 'keyboard'
async function hold(button, on) {
  if (way === 'touch') {
    if (on) {
      fingers.set(button, [...(await point(button)), pad[button] + 1])
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: touchPoints(),
      })
    } else {
      fingers.delete(button)
      await cdp.send('Input.dispatchTouchEvent', {
        type: fingers.size ? 'touchMove' : 'touchEnd',
        touchPoints: touchPoints(),
      })
    }
  } else if (way === 'keyboard') {
    const k =
      KEY[button] ?? { a: 'KeyZ', b: 'KeyX', x: 'KeyC', y: 'KeyV' }[button]
    await page.keyboard[on ? 'down' : 'up'](k)
  } else
    await page.evaluate(
      ([i, on]) => {
        window.__pads ||= []
        const p = (window.__pads[0] ||= {
          index: 0,
          connected: true,
          mapping: 'standard',
          axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 17 }, () => ({
            pressed: false,
            value: 0,
          })),
          id: 'pad',
          timestamp: 0,
        })
        p.buttons[i] = { pressed: on, value: on ? 1 : 0 }
        p.timestamp++
      },
      [pad[button], on],
    )
}
const tap = async (button, ms = 90) => {
  await hold(button, true)
  await wait(ms)
  await hold(button, false)
  await wait(120)
}
await wait(1200)
await shot('00-start')
await step('start a run', async () => {
  if (touch) {
    const b = page.getByRole('button', { name: /start/i }).first()
    if (await b.count()) await b.tap()
    else await page.touchscreen.tap(width / 2, height / 3)
  } else await page.keyboard.press('Enter')
  await page.waitForFunction(
    () => (window.__plumbers ?? []).some((e) => !e.demo),
    null,
    { timeout: 15000 },
  )
  return state()
})
await wait(700)
await step('to the map', async () => {
  const seen = []
  for (let i = 0; i < 40; i++) {
    const s = await state()
    if (seen.at(-1) !== s.mode) seen.push(s.mode)
    if (s.mode === 'map') return seen
    if (['name', 'naming', 'initials'].includes(s.mode))
      await G((g) => {
        g.nameDraft ??= 'KATE'
      })
    await tap(i % 3 === 2 ? 'x' : 'a')
    if (i === 25) await page.keyboard.press('Enter')
  }
  throw new Error('modes ' + seen)
})
await wait(500)
await shot('01-map-new-file')
async function course(label) {
  way = label
  await step(label + ': walk to 1-1 and enter', async () => {
    let s = await state()
    for (let i = 0; i < 8 && s.node === 'w1-start'; i++) {
      for (const d of ['up', 'right']) {
        await tap(d)
        await wait(900)
      }
      s = await state()
    }
    for (let i = 0; i < 14 && s.mode !== 'play'; i++) {
      await tap('a')
      await wait(350)
      s = await state()
    }
    if (s.mode !== 'play' || s.code !== '1-1')
      throw new Error(JSON.stringify(s))
    return s
  })
  await step(label + ': run and jump', async () => {
    const a = await state()
    await hold('right', true)
    await wait(500)
    await hold('a', true)
    await wait(200)
    const mid = await state()
    await wait(200)
    await hold('a', false)
    await wait(700)
    await hold('right', false)
    await wait(200)
    const b = await state()
    if (!(b.x > a.x + 3))
      throw new Error('did not run ' + JSON.stringify([a, b]))
    if (!(mid.y < a.y - 0.4 || !mid.ground))
      throw new Error('did not jump ' + JSON.stringify([a, mid]))
    return {
      from: +a.x.toFixed(1),
      to: +b.x.toFixed(1),
      rose: +(a.y - mid.y).toFixed(1),
    }
  })
}
await course(touch ? 'touch' : 'keyboard')
await shot('02-play-controls')
if (!touch) {
  await step('back to the map', async () => {
    await G((g) => {
      g.mode = 'map'
      g.mapNodeId = 'w1-start'
      g.mapWalk = null
      g.done = new Set()
    })
    await wait(300)
  })
  await course('gamepad')
  await shot('03-play-gamepad')
}
await step('fits the screen', async () =>
  page.evaluate(() => {
    const box = (s) => {
      const r = document.querySelector(s)?.getBoundingClientRect()
      return r && [r.left, r.top, r.right, r.bottom].map(Math.round)
    }
    const r = {
      win: [innerWidth, innerHeight],
      canvas: box('#cabinet canvas'),
      dpad: box('.cabinet-dpad'),
      a: box('.cabinet-ball-a'),
      scrollW: document.documentElement.scrollWidth,
    }
    if (r.canvas[2] > innerWidth + 1 || r.canvas[0] < -1)
      throw new Error(JSON.stringify(r))
    return r
  }),
)

// --- Scenes ------------------------------------------------------------------
const W = (a, b) => {
  const o = []
  for (let w = a; w <= b; w++)
    for (const n of w === 1
      ? ['1', '2', 'h', '3', 'f', '4', 'castle']
      : w === 8
        ? ['1', '2', 'h', 'f', '3', 'castle']
        : ['1', '2', '3', 'h', 'f', '4', 'castle'])
      o.push(`${w}-${n}`)
  return o
}
const sky = [1, 2, 3, 4, 5].map((k) => 'sky-' + k)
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
const scenes = [
  ['10-sky-map-first', { map: 'sky-1', done: W(1, 1), secrets: ['2-h'] }],
  [
    '11-sky-map-open',
    { map: 'sky-5', done: [...W(1, 8), ...sky], secrets: valves },
  ],
  ...[1, 2, 3, 4, 5, 6].map((k) => [
    `12-sky-${k}`,
    {
      play: 'sky-' + k,
      done: [...W(1, 8), ...sky.slice(0, k - 1)],
      secrets: valves,
      flag: 0.5,
    },
  ]),
  [
    '13-sky-map-downstream',
    { map: 'sky-6', done: [...W(1, 8), ...sky, 'sky-6'], secrets: valves },
  ],
  ...[5, 6, 7, 8].map((w) => [
    `14-world-${w}-map-downstream`,
    {
      map: `${w}-castle`,
      done: [...W(1, 8), ...sky, 'sky-6'],
      secrets: valves,
    },
  ]),
  ...[
    ['5-2', 0.4],
    ['6-4', 0.5],
    ['7-3', 0.5],
    ['8-3', 0.4],
  ].map(([n, f]) => [
    `15-${n}-downstream`,
    { play: n, done: [...W(1, 8), ...sky, 'sky-6'], secrets: valves, flag: f },
  ]),
  ...[
    ['1-3', 0.5],
    ['2-4', 0.5],
    ['3-3', 0.4],
    ['4-4', 0.5],
    ['8-castle', 0.9],
  ].map(([n, f]) => [
    `16-${n}`,
    { play: n, done: W(1, 8), secrets: [], flag: f },
  ]),
  ['17-map-2-4-roads', { map: '2-4', done: W(1, 8), secrets: ['2-h', '3-3'] }],
  [
    '18-coda-downstream',
    { play: 'sky-6', done: [...W(1, 8), ...sky], secrets: valves, coda: 0 },
  ],
  ['19-coda-valves', { coda: 1 }],
]
const perf = {}
for (const [name, s] of scenes)
  await step(name, async () => {
    await G((g, s) => {
      if (s.done) {
        g.done = new Set(s.done)
        g.secrets = new Set(s.secrets)
      }
      g.mapWalk = null
      g.mapRevealTimer = 0
      g.mapReveal = []
      g.lives = 9
      g.power = null
      g.reserve = null
      g.travelWithGurgle = false
      if (s.map || s.play) {
        g.mapNodeId = s.map ?? s.play
        g.mode = 'map'
      }
    }, s)
    if (s.coda === 1) {
      await G((g) => g.turnCodaPage())
      await wait(900)
      await shot(name)
      return state()
    }
    if (s.play) {
      way = touch ? 'touch' : 'keyboard'
      await wait(150)
      for (let i = 0; i < 16; i++) {
        if ((await state()).mode === 'play') break
        await tap('a', 60)
        await wait(200)
      }
      if (s.coda === 0) {
        await G((g) => {
          g.slot.cleared = true
          g.nextStage('normal')
        })
        await wait(1200)
        await shot(name)
        return state()
      }
      const at = await G((g, s) => {
        if (g.mode !== 'play') throw new Error('mode ' + g.mode)
        const cps = [...g.checkpoints].sort((a, b) => a.x - b.x)
        const c = cps[Math.min(cps.length - 1, Math.floor(cps.length * s.flag))]
        if (c) {
          g.hero.x = c.x
          g.hero.y = c.y - 24
          g.hero.vx = g.hero.vy = 0
          g.immune = 600
          g.hearts = 3
          if (g.cameraTarget) g.camera = g.cameraTarget()
          if (g.cameraTargetY) g.cameraY = g.cameraTargetY()
        }
        return [g.stage.code, c && Math.round(c.x / 16)]
      }, s)
      await wait(1600)
      const p = await G((g) => {
        const c = document.querySelector('#cabinet canvas')
        const off = document.createElement('canvas')
        off.width = c.width
        off.height = c.height
        const ctx = off.getContext('2d')
        ctx.setTransform(c.width / 480, 0, 0, c.height / 270, 0, 0)
        const up = [],
          dr = []
        const none = { held: {}, pressed: {}, released: {} }
        g.immune = 9999
        for (let i = 0; i < 180; i++) {
          const a = performance.now()
          g.update(none)
          const b = performance.now()
          g.render(ctx)
          ctx.getImageData(0, 0, 1, 1)
          const d = performance.now()
          up.push(b - a)
          dr.push(d - b)
        }
        const q = (v, k) =>
          +[...v].sort((x, y) => x - y)[Math.floor(v.length * k)].toFixed(2)
        return {
          update: [q(up, 0.5), q(up, 0.95)],
          draw: [q(dr, 0.5), q(dr, 0.95)],
        }
      })
      perf[name] = p
      await wait(100)
      await shot(name)
      return { at, ...p }
    }
    await wait(1500)
    await shot(name)
    return state()
  })
const fps = await page.evaluate(
  () =>
    new Promise((done) => {
      let n = 0
      const t = performance.now()
      const f = () => {
        n++
        performance.now() - t > 3000
          ? done(+(n / 3).toFixed(1))
          : requestAnimationFrame(f)
      }
      requestAnimationFrame(f)
    }),
)
artMs = artMs.sort((a, b) => a[0] - b[0])
console.log(
  'SUMMARY',
  SIZE,
  JSON.stringify({
    failed: fail,
    errors,
    fps,
    liveArt: live.size,
    bytes: artMs.reduce((n, a) => n + a[1], 0),
    medianArtMs: artMs[artMs.length >> 1]?.[0],
    missing: [...missing].slice(0, 40),
    missingCount: missing.size,
  }),
)
await context.close()
await browser.close()
if (errors.length) process.exitCode = 1
