import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { includeArcadeGame } from './arcadeCiScope.mjs'
import {
  bundleCabinetFixture,
  openCabinet,
  startRainbowRun,
} from './arcadeCabinetFixture.mjs'
import {
  RAINBOW_SHOT_BODY_RADIUS,
  RAINBOW_SHOT_HALO_RADIUS,
} from '../arcade/games/rainbowShotLooks.ts'

// Real ArcadeCabinet + real game engines with stubbed stores. This is a browser geometry
// and input-surface smoke test, not physical-device or human sprite-legibility approval.
const RAINBOW = 'rainbow-bullet-hell-space-princess'
const PLUMBER = 'save-the-plumber'
const GHOST = 'zuzu-ghost-trail'
const BRICK = 'brick-bloom'
const RAIN = 'rain-catcher'
const HEDGEHOG = 'hedgehog-crossing'
const clearCabinets = [RAIN, HEDGEHOG]
// Conductor rainbow t-063: the smallest phone portrait still draws every hostile pellet body at least this many
// CSS px across (and its dark halo larger still), so a bullet never shrinks below a readable dot.
const HOSTILE_SHOT_MIN_CSS_PX = 8
const cases = [
  { slug: PLUMBER, width: 360, height: 640, touch: true },
  { slug: RAINBOW, width: 360, height: 640, touch: true },
  { slug: RAINBOW, width: 390, height: 844, touch: true },
  { slug: RAINBOW, width: 844, height: 390, touch: true },
  { slug: GHOST, width: 390, height: 844, touch: true },
  { slug: GHOST, width: 844, height: 390, touch: true },
  { slug: GHOST, width: 768, height: 1024, touch: true },
  { slug: GHOST, width: 1440, height: 900, touch: false },
  { slug: RAIN, width: 390, height: 844, touch: true },
  { slug: RAIN, width: 667, height: 375, touch: true },
  { slug: HEDGEHOG, width: 390, height: 844, touch: true },
  { slug: HEDGEHOG, width: 667, height: 375, touch: true },
  { slug: HEDGEHOG, width: 810, height: 1016, touch: true },
  { slug: BRICK, width: 390, height: 844, touch: true },
  { slug: BRICK, width: 768, height: 1024, touch: true },
  { slug: BRICK, width: 1024, height: 1366, touch: true },
  { slug: BRICK, width: 844, height: 390, touch: true },
  { slug: RAINBOW, width: 1024, height: 768, touch: true, seats: 4 },
  { slug: PLUMBER, width: 1440, height: 900, touch: false },
  { slug: RAINBOW, width: 1920, height: 1080, touch: false },
  // 200% browser zoom, a separate case (#4062 criterion 2). Headless Chromium
  // has no zoom UI, so each case emulates what a zoomed page lays out against:
  // the window's CSS viewport halved at twice the device pixel ratio (a
  // 1440x900 window at 200% is a 720x450 CSS layout on 1440x900 device px).
  // This is CSS-layout zoom, not pinch zoom (Emulation.setPageScaleFactor).
  // Game pages mount the cabinet `contained` under the 64 CSS px site header.
  ...[
    [RAINBOW, 720, 450, '1440x900'],
    [GHOST, 720, 450, '1440x900'],
    [PLUMBER, 960, 540, '1920x1080'],
  ].map(([slug, width, height, of]) => ({
    slug,
    width,
    height,
    containedHeight: height - 64,
    zoom: { of, dpr: 2 },
  })),
]
const selectedCases = cases.filter(({ slug }) => includeArcadeGame(slug))
const showdown = includeArcadeGame('zuzu-showdown')
assert.ok(
  showdown || selectedCases.length,
  'the selected games have viewport cases',
)
const dprs = [1, 2, 3]
const shots = process.env.ARCADE_VIEWPORT_SHOTS
if (shots) mkdirSync(shots, { recursive: true })

const fixture = await bundleCabinetFixture({ showdown })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
})
const summary = []
const performanceSummary = []
const adaptiveSummary = []

function visibleWithin(rect, width, height, tolerance = 1) {
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.left >= -tolerance &&
    rect.top >= -tolerance &&
    rect.right <= width + tolerance &&
    rect.bottom <= height + tolerance
  )
}

/** Measure the active engine's actual draw calls and browser frame cadence.
 * Synthetic device profiles are not physical-device FPS certification. Keep
 * the samples separate from the geometry matrix and avoid a flaky timing
 * threshold on shared CI runners. The backing-store cap is a hard invariant. */
/** Criterion 4 of #4062: a slow paint lowers the HD backing budget without
 * touching the simulation. The real engine's render is slowed by a busy-wait
 * (paint cost only); the cabinet must shrink the backing store while the same
 * engine keeps ticking in its fixed 480x270 world, aspect and run state. */
async function verifyRainbowAdaptsQuality(page, label) {
  const result = await page.evaluate(async () => {
    const active = () =>
      (window.__games ?? []).filter((entry) => !entry.demo).at(-1)?.game
    const game = active()
    const canvas = document.querySelector('.cabinet-canvas')
    const state = () => {
      const snap = game.snapshot
      return {
        tick: snap.tick,
        ships: snap.ships.length,
        score: snap.score,
        act: snap.act,
        inWorld: snap.ships.every(
          (ship) =>
            ship.x >= 0 && ship.x <= 480 && ship.y >= 0 && ship.y <= 270,
        ),
        pixels: canvas.width * canvas.height,
        aspect: canvas.width / canvas.height,
      }
    }
    const before = state()
    const render = game.render
    game.render = function (...args) {
      const started = performance.now()
      while (performance.now() - started < 16);
      return render.apply(this, args)
    }
    try {
      await new Promise((resolve, reject) => {
        const deadline = performance.now() + 30000
        const poll = () => {
          if (canvas.width * canvas.height < before.pixels) resolve()
          else if (performance.now() > deadline)
            reject(new Error('Slow paint never lowered the backing budget'))
          else requestAnimationFrame(poll)
        }
        requestAnimationFrame(poll)
      })
    } finally {
      game.render = render
    }
    return { before, after: state(), sameEngine: active() === game }
  })
  const { before, after } = result
  assert.ok(result.sameEngine, `${label}: quality change keeps the engine`)
  assert.ok(after.pixels < before.pixels, `${label}: backing store shrank`)
  assert.ok(after.tick > before.tick, `${label}: simulation kept ticking`)
  assert.ok(
    Math.abs(after.aspect - 480 / 270) < 0.01,
    `${label}: 16:9 world aspect kept`,
  )
  assert.deepEqual(
    [after.ships, after.act, after.inWorld],
    [before.ships, before.act, true],
    `${label}: run state and logical world unchanged`,
  )
  return { label, beforePixels: before.pixels, afterPixels: after.pixels }
}

async function profileRainbow(page, profile) {
  const report = await page.evaluate(async () => {
    const game = (window.__games ?? [])
      .filter((entry) => !entry.demo)
      .at(-1)?.game
    if (!game) throw new Error('No active Rainbow game to profile')
    const canvas = document.querySelector('.cabinet-canvas')
    if (!canvas) throw new Error('No active cabinet canvas')
    const render = game.render
    const drawMs = []
    const frameMs = []
    const backing = []
    const startTick = game.snapshot.tick
    let previousFrame
    game.render = function (...args) {
      const started = performance.now()
      try {
        return render.apply(this, args)
      } finally {
        drawMs.push(performance.now() - started)
        backing.push(canvas.width * canvas.height)
      }
    }
    try {
      await new Promise((resolve, reject) => {
        const deadline = performance.now() + 20000
        const sample = (now) => {
          if (previousFrame !== undefined) frameMs.push(now - previousFrame)
          previousFrame = now
          if (drawMs.length >= 120 && frameMs.length >= 120) resolve()
          else if (performance.now() >= deadline)
            reject(
              new Error('Active cabinet did not produce 120 frame samples'),
            )
          else requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
    } finally {
      game.render = render
    }
    const stats = (values) => {
      const sorted = [...values].sort((a, b) => a - b)
      return {
        samples: sorted.length,
        medianMs: sorted[Math.floor((sorted.length - 1) * 0.5)],
        p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1],
      }
    }
    return {
      draw: stats(drawMs),
      frame: stats(frameMs),
      minimumBackingPixels: Math.min(...backing),
      maximumBackingPixels: Math.max(...backing),
      simulationTicks: game.snapshot.tick - startTick,
    }
  })
  for (const [kind, timing] of Object.entries({
    draw: report.draw,
    frame: report.frame,
  })) {
    assert.ok(timing.samples >= 120, profile + ': ' + kind + ' sample count')
    assert.ok(
      Number.isFinite(timing.medianMs) && timing.medianMs >= 0,
      profile + ': finite median',
    )
    assert.ok(
      Number.isFinite(timing.p95Ms) && timing.p95Ms >= timing.medianMs,
      profile + ': finite p95',
    )
  }
  assert.ok(
    report.simulationTicks > 0,
    profile + ': simulation advanced during profiling',
  )
  assert.ok(
    report.minimumBackingPixels >= 480 * 270,
    profile + ': logical backing floor',
  )
  assert.ok(report.maximumBackingPixels <= 3240000, profile + ': backing cap')
  return { profile, ...report }
}

async function verifyRainbowRotation(page, dpr) {
  const initial = await page.evaluate(() => {
    const active = () => window.__games.filter((entry) => !entry.demo).at(-1)
    const game = active()?.game
    if (!game) throw new Error('No active Rainbow run')
    window.__rotationGame = game
    return game.snapshot.tick
  })
  let previousTick = initial
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport)
    await page.waitForFunction(
      ({ width, height, previousTick, minShot, radius }) => {
        const active = window.__games.filter((entry) => !entry.demo).at(-1)
        const canvas = document.querySelector('.cabinet-canvas')
        if (!canvas || !active || active.game !== window.__rotationGame)
          return false
        const stage = canvas.getBoundingClientRect()
        const controls = [
          ...document.querySelectorAll(
            '.cabinet-overlay .cabinet-dpad, .cabinet-overlay .cabinet-ball, .cabinet-pause-chip, .cabinet-corner-chips',
          ),
        ].map((node) => node.getBoundingClientRect())
        const fits = (rect) =>
          rect.width > 0 &&
          rect.height > 0 &&
          rect.left >= -1 &&
          rect.top >= -1 &&
          rect.right <= width + 1 &&
          rect.bottom <= height + 1
        return (
          fits(stage) &&
          controls.length > 0 &&
          controls.every(fits) &&
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          document.documentElement.style.overflow === 'hidden' &&
          document.body.style.overflow === 'hidden' &&
          canvas.width * canvas.height <= 3240000 &&
          (2 * radius * stage.width) / 480 >= minShot &&
          active.game.snapshot.tick > previousTick
        )
      },
      {
        ...viewport,
        previousTick,
        minShot: HOSTILE_SHOT_MIN_CSS_PX,
        radius: RAINBOW_SHOT_BODY_RADIUS,
      },
    )
    const result = await page.evaluate(() => ({
      tick: window.__rotationGame.snapshot.tick,
      dpr: devicePixelRatio,
      sameGame:
        window.__games.filter((entry) => !entry.demo).at(-1)?.game ===
        window.__rotationGame,
    }))
    assert.equal(result.dpr, dpr, 'rotation preserves device scale')
    assert.ok(result.sameGame, 'rotation preserves the active engine instance')
    assert.ok(result.tick > previousTick, 'simulation advances after rotation')
    previousTick = result.tick
    if (shots)
      await page.screenshot({
        path: path.join(
          shots,
          `rainbow-rotation-${viewport.width}x${viewport.height}-dpr${dpr}.png`,
        ),
      })
  }
}

// Keep the actual run alive across rotation, then prove keyboard input reaches
// the same engine. No direct writes to game position, map, card or health.
async function verifyGhostRotation(page, dpr) {
  await page.keyboard.press('KeyZ')
  await page.waitForFunction(() => {
    const game = window.__ghosts.find((entry) => !entry.demo)?.game
    return game && game.roadNode === null && game.card?.age > 30
  })
  await page.keyboard.press('KeyZ')
  await page.waitForFunction(() => {
    const game = window.__ghosts.find((entry) => !entry.demo)?.game
    return game && !game.card && game.actTick > 0
  })
  const initial = await page.evaluate(() => {
    const game = window.__ghosts.find((entry) => !entry.demo).game
    window.__ghostRotationGame = game
    return game.actTick
  })
  let previousTick = initial
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport)
    await page.waitForFunction(
      ({ width, height, previousTick }) => {
        const game = window.__ghosts.find((entry) => !entry.demo)?.game
        const canvas = document.querySelector('.cabinet-canvas')
        if (!canvas || game !== window.__ghostRotationGame) return false
        const stage = canvas.getBoundingClientRect()
        const controls = [
          ...document.querySelectorAll(
            '.cabinet-overlay .cabinet-dpad, .cabinet-overlay .cabinet-ball, .cabinet-pause-chip, .cabinet-corner-chips',
          ),
        ].map((node) => node.getBoundingClientRect())
        const fits = (rect) =>
          rect.width > 0 &&
          rect.height > 0 &&
          rect.left >= -1 &&
          rect.top >= -1 &&
          rect.right <= width + 1 &&
          rect.bottom <= height + 1
        return (
          game.roadNode === null &&
          game.act.id === 's1a1' &&
          game.actTick > previousTick &&
          fits(stage) &&
          controls.length > 0 &&
          controls.every(fits) &&
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          canvas.width * canvas.height <= 3240000
        )
      },
      { ...viewport, previousTick },
    )
    const result = await page.evaluate(() => ({
      tick: window.__ghostRotationGame.actTick,
      dpr: devicePixelRatio,
      x: window.__ghostRotationGame.x,
    }))
    assert.equal(result.dpr, dpr, 'Ghost rotation preserves device scale')
    assert.ok(result.tick > previousTick, 'Ghost simulation keeps advancing')
    previousTick = result.tick
    await page.keyboard.down('ArrowRight')
    try {
      await page.waitForFunction(
        (startX) => window.__ghostRotationGame.x > startX + 5,
        result.x,
      )
    } finally {
      await page.keyboard.up('ArrowRight')
    }
    if (shots)
      await page.screenshot({
        path: path.join(
          shots,
          `ghost-rotation-${viewport.width}x${viewport.height}-dpr${dpr}.png`,
        ),
      })
  }
}

// Actual standalone fighter stage, not a substitute canvas. Follow the normal
// title/select/VS path and exercise pause/resume after live rotation.
async function verifyShowdown(dpr) {
  const { page, context, errors } = await openCabinet(browser, fixture, {
    slug: 'zuzu-showdown',
    width: 360,
    height: 640,
    touch: true,
    dpr,
  })
  try {
    const snapshot = () => page.evaluate(() => window.__showdownSnapshot())
    const press = async (key) => {
      await page.keyboard.down(key)
      await page.waitForTimeout(80)
      await page.keyboard.up(key)
      await page.waitForTimeout(80)
    }
    await page.waitForFunction(() => window.__showdownSnapshot)
    await press('Enter')
    await page.waitForFunction(
      () => window.__showdownSnapshot().phase === 'select',
    )
    await press('KeyU')
    await page.waitForFunction(() => window.__showdownSnapshot().picked[0])
    await press('KeyU')
    await page.waitForFunction(() => window.__showdownSnapshot().phase === 'vs')
    await page.waitForSelector('.showdown-stage--locked', { timeout: 20000 })
    for (const viewport of [
      { width: 360, height: 640 },
      { width: 844, height: 390 },
      // Narrow layout also covers a 200%-zoom-equivalent CSS viewport.
      { width: 320, height: 568 },
      { width: 768, height: 1024 },
    ]) {
      const before = await snapshot()
      await page.setViewportSize(viewport)
      await page.waitForFunction(
        ({ width, height, frame }) => {
          const canvas = document.querySelector('.showdown-canvas')
          const controls = [
            ...document.querySelectorAll('.showdown-dpad, .showdown-button'),
          ]
          const fits = (node) => {
            const r = node.getBoundingClientRect()
            return (
              r.width > 0 &&
              r.height > 0 &&
              r.left >= -1 &&
              r.top >= -1 &&
              r.right <= width + 1 &&
              r.bottom <= height + 1
            )
          }
          const state = window.__showdownSnapshot()
          return (
            canvas &&
            fits(canvas) &&
            controls.length === 8 &&
            controls.every(fits) &&
            canvas.width * canvas.height <= 3240000 &&
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            state.phase === 'fight' &&
            state.frame > frame
          )
        },
        { ...viewport, frame: before.frame },
      )
      await press('Enter')
      await page.waitForFunction(
        () => window.__showdownSnapshot().phase === 'paused',
      )
      const paused = await snapshot()
      await page.waitForTimeout(100)
      assert.equal((await snapshot()).frame, paused.frame)
      await press('Enter')
      await page.waitForFunction(
        (frame) =>
          window.__showdownSnapshot().phase === 'fight' &&
          window.__showdownSnapshot().frame > frame,
        paused.frame,
      )
      if (shots)
        await page.screenshot({
          path: path.join(
            shots,
            `showdown-${viewport.width}x${viewport.height}-dpr${dpr}.png`,
          ),
        })
      console.log(
        `Showdown live viewport ${viewport.width}x${viewport.height} DPR${dpr} passed`,
      )
    }
    assert.deepEqual(errors, [], 'Showdown has no uncaught browser exceptions')
  } finally {
    await context.close()
  }
}

try {
  if (showdown) {
    for (const dpr of dprs) await verifyShowdown(dpr)
  }
  for (const testCase of selectedCases) {
    for (const dpr of testCase.zoom ? [testCase.zoom.dpr] : dprs) {
      const { page, context, errors } = await openCabinet(browser, fixture, {
        ...testCase,
        dpr,
      })
      const label = testCase.zoom
        ? `${testCase.slug} ${testCase.zoom.of} at 200% zoom (${testCase.width}x${testCase.height} CSS, DPR${dpr})`
        : `${testCase.slug} ${testCase.width}x${testCase.height} DPR${dpr}`
      try {
        await page.waitForFunction(() => {
          const canvas = document.querySelector('.cabinet-canvas')
          const box = canvas?.getBoundingClientRect()
          return box && box.width > 0 && box.height > 0 && canvas.width > 0
        })
        if (testCase.slug === GHOST) {
          await page.keyboard.press('Enter')
          await page.waitForFunction(() =>
            (window.__ghosts ?? []).some(
              (entry) => !entry.demo && entry.game.roadNode === 's1a1',
            ),
          )
          await page.keyboard.press('ArrowLeft')
          await page.waitForFunction(() =>
            window.__ghosts.some(
              (entry) => !entry.demo && entry.game.roadNode === 'bell-road-1',
            ),
          )
          await page.keyboard.press('ArrowRight')
          await page.waitForFunction(() =>
            window.__ghosts.some(
              (entry) => !entry.demo && entry.game.roadNode === 's1a1',
            ),
          )
        }
        if (testCase.slug === BRICK) {
          await page.keyboard.press('Enter')
          await page.waitForFunction(() =>
            (window.__blooms ?? []).some(
              (entry) => !entry.demo && entry.game.menuOpen,
            ),
          )
          await page.keyboard.press('KeyZ')
          await page.waitForSelector('.cabinet-overlay--paddle')
          assert.equal(await page.locator('.cabinet-dpad').count(), 0)
          assert.equal(await page.locator('.cabinet-ball').count(), 0)
          await page.evaluate(() => {
            const game = (window.__blooms ?? []).find(
              (entry) => !entry.demo,
            )?.game
            if (!game) throw new Error('Brick Bloom run never started')
            game.card = null
          })
          const canvas = page.locator('.cabinet-canvas')
          const box = await canvas.boundingBox()
          const lane = await page.locator('.cabinet-paddle-track').boundingBox()
          assert.ok(lane, 'touch lane is visible during Brick Bloom gameplay')
          assert.ok(
            lane.y >= box.y + box.height - 2,
            'finger lane begins below the playable canvas',
          )
          assert.ok(
            lane.width >= testCase.width * 0.9,
            'finger lane spans the device width',
          )
          assert.ok(
            lane.height >= (testCase.width > testCase.height ? 52 : 78),
            'finger lane has a comfortable vertical touch target',
          )
          assert.ok(
            lane.y + lane.height <= testCase.height - 4,
            'finger lane respects the bottom edge',
          )
          const y = lane.y + lane.height * 0.5
          await page.mouse.move(lane.x + lane.width * 0.4, y)
          await page.mouse.down()
          await page.mouse.move(lane.x + lane.width * 0.9, y, { steps: 8 })
          await page.waitForTimeout(450)
          const right = await page.evaluate(
            () => window.__blooms.find((entry) => !entry.demo).game.paddleX,
          )
          assert.ok(right > 165, 'drag right steers the paddle')
          await page.mouse.move(lane.x + lane.width * 0.1, y, { steps: 8 })
          await page.waitForTimeout(450)
          const left = await page.evaluate(
            () => window.__blooms.find((entry) => !entry.demo).game.paddleX,
          )
          assert.ok(left < right - 35, 'drag left steers the paddle')
          await page.mouse.up()
          const canvasY = box.y + box.height * 0.8
          await page.mouse.move(box.x + box.width * 0.5, canvasY)
          await page.mouse.down()
          await page.mouse.move(box.x + box.width * 0.95, canvasY, {
            steps: 8,
          })
          await page.waitForTimeout(250)
          const canvasRight = await page.evaluate(
            () => window.__blooms.find((entry) => !entry.demo).game.paddleX,
          )
          assert.ok(canvasRight > left + 35, 'canvas drag still steers too')
          await page.mouse.up()
          assert.equal(await page.locator('.cabinet-dpad').count(), 0)
        }
        if (clearCabinets.includes(testCase.slug)) {
          await page.keyboard.press('Enter')
          await page.waitForSelector('.cabinet-overlay--clear')
        }
        if (testCase.slug === RAINBOW) {
          await startRainbowRun(page)
          if (testCase.seats === 4)
            await page.waitForFunction(
              () => document.querySelectorAll('.cabinet-dpad').length === 4,
            )
        }
        // Low / mid / high backing profiles, including the real four-seat engine.
        if (testCase.slug === RAINBOW) {
          const profile =
            testCase.width === 360 && dpr === 1
              ? 'compact phone, one seat, DPR1'
              : testCase.seats === 4 && dpr === 2
                ? 'tablet, four seats, DPR2'
                : testCase.width === 1920 && dpr === 3
                  ? 'desktop, one seat, DPR3'
                  : null
          if (profile)
            performanceSummary.push(await profileRainbow(page, profile))
          if (testCase.width === 1920 && dpr === 3)
            adaptiveSummary.push(await verifyRainbowAdaptsQuality(page, label))
        }
        const metrics = await page.evaluate(() => {
          const rect = (node) => {
            const b = node.getBoundingClientRect()
            return {
              left: b.left,
              top: b.top,
              right: b.right,
              bottom: b.bottom,
              width: b.width,
              height: b.height,
            }
          }
          const canvas = document.querySelector('.cabinet-canvas')
          const controls = [
            ...document.querySelectorAll(
              '.cabinet-overlay .cabinet-dpad, .cabinet-overlay .cabinet-ball, .cabinet-pause-chip, .cabinet-corner-chips',
            ),
          ].map(rect)
          return {
            stage: rect(canvas),
            canvasWidth: canvas.width,
            canvasHeight: canvas.height,
            screen: rect(document.querySelector('.cabinet-screen')),
            controls,
            documentWidth: document.documentElement.scrollWidth,
            documentHeight: document.documentElement.scrollHeight,
            viewportWidth: innerWidth,
            viewportHeight: innerHeight,
            scroll: [scrollX, scrollY],
            htmlOverflow: document.documentElement.style.overflow,
            bodyOverflow: document.body.style.overflow,
            dpr: devicePixelRatio,
          }
        })
        assert.equal(metrics.dpr, dpr, `${label}: device scale`)
        assert.ok(
          visibleWithin(metrics.stage, testCase.width, testCase.height),
          `${label}: stage stays visible: ${JSON.stringify(metrics.stage)}`,
        )
        assert.ok(
          metrics.documentWidth <= metrics.viewportWidth + 1,
          `${label}: no horizontal document overflow (${metrics.documentWidth})`,
        )
        assert.ok(
          metrics.stage.left >= metrics.screen.left - 1 &&
            metrics.stage.right <= metrics.screen.right + 1 &&
            metrics.stage.top >= metrics.screen.top - 1 &&
            metrics.stage.bottom <= metrics.screen.bottom + 1,
          `${label}: canvas fits screen bezel`,
        )
        assert.ok(
          metrics.canvasWidth * metrics.canvasHeight <= 3_240_000,
          `${label}: backing pixels stay within shared 3.24MP ceiling`,
        )
        if (testCase.touch && testCase.slug === RAINBOW) {
          assert.equal(
            metrics.htmlOverflow,
            'hidden',
            `${label}: page scroll locked`,
          )
          assert.equal(
            metrics.bodyOverflow,
            'hidden',
            `${label}: body scroll locked`,
          )
          assert.ok(
            metrics.controls.length > 0,
            `${label}: touch controls exist`,
          )
          for (const [index, rect] of metrics.controls.entries()) {
            assert.ok(
              visibleWithin(rect, testCase.width, testCase.height),
              `${label}: control ${index} is reachable: ${JSON.stringify(rect)}`,
            )
          }
        }
        if (testCase.zoom) {
          assert.deepEqual(
            [metrics.viewportWidth, metrics.viewportHeight],
            [testCase.width, testCase.height],
            `${label}: zoomed CSS viewport`,
          )
          assert.ok(
            metrics.documentHeight <= metrics.viewportHeight + 1,
            `${label}: no vertical document overflow (${metrics.documentHeight})`,
          )
          const switches = await page.evaluate(() =>
            [...document.querySelectorAll('.cabinet-switch')]
              .filter((node) => node.getClientRects().length)
              .map((node) => {
                const b = node.getBoundingClientRect()
                return {
                  left: b.left,
                  top: b.top,
                  right: b.right,
                  bottom: b.bottom,
                  width: b.width,
                  height: b.height,
                }
              }),
          )
          assert.ok(
            switches.length + metrics.controls.length > 0,
            `${label}: cabinet controls exist`,
          )
          for (const [index, rect] of [
            ...switches,
            ...metrics.controls,
          ].entries())
            assert.ok(
              visibleWithin(rect, testCase.width, testCase.height),
              `${label}: control ${index} is reachable: ${JSON.stringify(rect)}`,
            )
          // Game keys and a wheel over the stage must not scroll the page.
          const stage = metrics.stage
          await page.mouse.move(
            stage.left + stage.width / 2,
            stage.top + stage.height / 2,
          )
          await page.mouse.wheel(0, 600)
          for (const key of ['ArrowDown', 'Space', 'PageDown', 'ArrowUp'])
            await page.keyboard.press(key)
          const after = await page.evaluate(() => ({
            scroll: [scrollX, scrollY],
            stage: document
              .querySelector('.cabinet-canvas')
              .getBoundingClientRect().top,
          }))
          assert.deepEqual(
            [metrics.scroll, after.scroll],
            [
              [0, 0],
              [0, 0],
            ],
            `${label}: no accidental page scroll`,
          )
          assert.ok(
            Math.abs(after.stage - stage.top) <= 1,
            `${label}: stage did not move`,
          )
        }
        if (clearCabinets.includes(testCase.slug)) {
          const stage = metrics.stage
          assert.ok(
            metrics.controls.length >= 4,
            `${label}: controls are present`,
          )
          for (const control of metrics.controls) {
            assert.ok(
              visibleWithin(control, testCase.width, testCase.height),
              `${label}: control stays reachable ${JSON.stringify(control)}`,
            )
            assert.ok(
              control.right <= stage.left + 1 ||
                control.left >= stage.right - 1 ||
                control.bottom <= stage.top + 1 ||
                control.top >= stage.bottom - 1,
              `${label}: control does not cover the playfield ${JSON.stringify(control)}`,
            )
          }
        }
        if (shots) {
          await page.screenshot({
            path: path.join(
              shots,
              testCase.zoom
                ? `${testCase.slug}-${testCase.zoom.of}-zoom200-dpr${dpr}.png`
                : `${testCase.slug}-${testCase.width}x${testCase.height}-dpr${dpr}.png`,
            ),
          })
        }
        assert.deepEqual(errors, [], `${label}: no uncaught browser exceptions`)
        const logicalWidth = testCase.slug === GHOST ? 320 : 480
        const nominalSpriteExtent =
          testCase.slug === PLUMBER ? 36 : testCase.slug === RAINBOW ? 34 : null
        const nominalSpriteCssPixels =
          nominalSpriteExtent === null
            ? null
            : Math.round(
                (metrics.stage.width / logicalWidth) * nominalSpriteExtent,
              )
        let hostileShotCssPixels = null
        if (testCase.slug === RAINBOW) {
          const scale = metrics.stage.width / logicalWidth
          const body = 2 * RAINBOW_SHOT_BODY_RADIUS * scale
          const halo = 2 * RAINBOW_SHOT_HALO_RADIUS * scale
          assert.ok(
            body >= HOSTILE_SHOT_MIN_CSS_PX,
            `${label}: hostile pellet body renders ${body.toFixed(1)} CSS px, at least ${HOSTILE_SHOT_MIN_CSS_PX}`,
          )
          assert.ok(halo > body, `${label}: the dark halo frames the pellet`)
          // At high DPR the pellet is drawn with at least as many device pixels as CSS pixels.
          assert.ok(
            body * (metrics.canvasWidth / metrics.stage.width) >=
              HOSTILE_SHOT_MIN_CSS_PX,
            `${label}: hostile pellet keeps its backing pixels`,
          )
          hostileShotCssPixels = Math.round(body * 10) / 10
        }
        summary.push({
          slug: testCase.slug,
          viewport: `${testCase.width}x${testCase.height}`,
          ...(testCase.zoom
            ? { browserZoom: `200% of ${testCase.zoom.of}` }
            : {}),
          dpr,
          stage: `${Math.round(metrics.stage.width)}x${Math.round(metrics.stage.height)}`,
          backingPixels: metrics.canvasWidth * metrics.canvasHeight,
          nominalSpriteCssPixels,
          hostileShotCssPixels,
          touchTargets: metrics.controls.length,
        })
        if (
          testCase.slug === RAINBOW &&
          testCase.width === 390 &&
          testCase.height === 844
        ) {
          await verifyRainbowRotation(page, dpr)
          assert.deepEqual(errors, [], `${label}: no rotation exceptions`)
        }
        if (
          testCase.slug === GHOST &&
          testCase.width === 390 &&
          testCase.height === 844
        ) {
          await verifyGhostRotation(page, dpr)
          assert.deepEqual(errors, [], `${label}: no Ghost rotation exceptions`)
        }
      } finally {
        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}
console.log(
  'Arcade viewport geometry matrix (nominal art-box estimates (Plumber height, Rainbow max width), not visual approval):',
)
console.log(JSON.stringify(summary, null, 2))
if (includeArcadeGame(RAINBOW)) {
  assert.equal(performanceSummary.length, 3)
  assert.equal(adaptiveSummary.length, 1)
  console.log(
    'Rainbow adaptive HD quality under slow paint (gameplay unchanged):',
    JSON.stringify(adaptiveSummary),
  )
  console.log(
    'Rainbow active gameplay performance (headless Chromium; not physical-device certification):',
  )
  console.log(JSON.stringify(performanceSummary, null, 2))
}
console.log(
  `Arcade viewport matrix: ${summary.length} real-cabinet cases passed`,
)
