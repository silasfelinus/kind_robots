import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import {
  bundleCabinetFixture,
  openCabinet,
  reopenCabinet,
  wait,
} from './arcadeCabinetFixture.mjs'

const fixture = await bundleCabinetFixture()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
})
const snapshot = (page) =>
  page.evaluate(() => {
    const game = (window.__plumbers ?? [])
      .filter((entry) => !entry.demo)
      .at(-1)?.game
    return game
      ? {
          x: game.hero.x,
          vy: game.hero.vy,
          cameraLead: game.cameraLead,
          mode: game.mode,
        }
      : null
  })
async function stage(page) {
  await page.evaluate(() => {
    const game = (window.__plumbers ?? [])
      .filter((entry) => !entry.demo)
      .at(-1).game
    game.loadStage(0)
    game.mode = 'play'
    game.foes = []
    game.hero.x = game.checkpoint.x
    game.hero.y = game.checkpoint.y
    game.hero.vx = game.hero.vy = 0
    game.ground = true
    game.immune = 1000
  })
  await wait(50)
}
function pointer(page, selector, type, pointerId, fx = 0.5, fy = 0.5) {
  return page.evaluate(
    ({ selector, type, pointerId, fx, fy }) => {
      const el = document.querySelector(selector)
      if (!el) throw new Error('Missing touch control: ' + selector)
      const r = el.getBoundingClientRect()
      el.dispatchEvent(
        new PointerEvent(type, {
          pointerId,
          pointerType: 'touch',
          isPrimary: pointerId === 1,
          clientX: r.left + r.width * fx,
          clientY: r.top + r.height * fy,
          bubbles: true,
          cancelable: true,
        }),
      )
    },
    { selector, type, pointerId, fx, fy },
  )
}
async function setPad(page, buttons = [], axes = [0, 0, 0, 0]) {
  await page.evaluate(
    ({ buttons, axes }) => {
      window.__pads = [
        {
          index: 0,
          id: 'fixture controller',
          connected: true,
          mapping: 'standard',
          axes,
          buttons: Array.from({ length: 17 }, (_, i) => ({
            pressed: buttons.includes(i),
            value: buttons.includes(i) ? 1 : 0,
          })),
        },
      ]
      window.dispatchEvent(new Event('gamepadconnected'))
    },
    { buttons, axes },
  )
}
const results = []
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, errors, context } = await openCabinet(browser, fixture, {
      slug: 'save-the-plumber',
      width,
      height,
      help: 'save-the-plumber',
    })
    try {
      const guide = page.locator('#help')
      await guide.getByText('Your rescue starts here').first().waitFor()
      const layout = await page.evaluate(() => ({
        help: document.querySelector('#help').innerText,
        pageWidth: document.documentElement.scrollWidth,
        canvas: document
          .querySelector('#cabinet canvas')
          .getBoundingClientRect()
          .toJSON(),
      }))
      for (const phrase of [
        'Movement lab',
        'hold B with a direction to run',
        'Press A or Up to jump',
        'preserve horizontal momentum',
        'Down + X',
        'gamepad, touch, pause and sound',
      ])
        assert.ok(
          layout.help.includes(phrase),
          `${width}px: guide shows ${phrase}`,
        )
      assert.ok(layout.canvas.width > 0 && layout.canvas.right <= width + 1)
      assert.ok(layout.pageWidth <= width + 1, `${width}px: no sideways scroll`)
      assert.deepEqual(errors, [])
      results.push(width + 'px rendered tutorial')
    } finally {
      await context.close()
    }
  }
  for (const width of [1440, 768, 390]) {
    const touch = width !== 1440
    const height = width === 390 ? 844 : 900
    const { page, errors, context } = await openCabinet(browser, fixture, {
      slug: 'save-the-plumber',
      width,
      height,
      touch,
    })
    try {
      if (touch) {
        await pointer(page, '.cabinet-canvas', 'pointerdown', 9)
        await pointer(page, '.cabinet-canvas', 'pointerup', 9)
      } else await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        (window.__plumbers ?? []).some((entry) => !entry.demo),
      )
      await stage(page)
      assert.equal((await snapshot(page)).mode, 'play')
      const before = await snapshot(page)
      if (touch) {
        const dpad = '.cabinet-cluster-1 .cabinet-dpad'
        await pointer(page, dpad, 'pointerdown', 1, 0.92, 0.5)
        await wait(250)
        await pointer(page, dpad, 'pointerup', 1, 0.92, 0.5)
        const boxes = await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              '.cabinet-overlay .cabinet-dpad, .cabinet-overlay .cabinet-ball',
            ),
          ].map((el) => {
            const r = el.getBoundingClientRect()
            return {
              left: r.left,
              right: r.right,
              top: r.top,
              bottom: r.bottom,
            }
          }),
        )
        assert.ok(boxes.length > 1, 'touch controls exist')
        assert.ok(
          boxes.every(
            (b) =>
              b.left >= -1 &&
              b.right <= width + 1 &&
              b.top >= -1 &&
              b.bottom <= height + 1,
          ),
          'touch controls fit the ' + width + 'px screen',
        )
      } else {
        await page.keyboard.down('ArrowRight')
        await wait(250)
        await page.keyboard.up('ArrowRight')
      }
      const moved = await snapshot(page)
      assert.ok(
        moved.x > before.x + 2,
        'real cabinet horizontal input works at ' + width,
      )
      assert.ok(moved.cameraLead > 0, 'look-ahead follows momentum at ' + width)
      await stage(page)
      if (touch) {
        const a = '.cabinet-cluster-1 .cabinet-ball-a'
        await pointer(page, a, 'pointerdown', 2)
        await wait(70)
        await pointer(page, a, 'pointerup', 2)
      } else {
        await page.keyboard.down('Space')
        await wait(70)
        await page.keyboard.up('Space')
      }
      assert.ok((await snapshot(page)).vy < 0, 'jump maps to A at ' + width)
      assert.deepEqual(errors, [])
      results.push(width + 'px ' + (touch ? 'touch' : 'keyboard'))
    } finally {
      await context.close()
    }
  }
  const { page, errors, context } = await openCabinet(browser, fixture, {
    slug: 'save-the-plumber',
    width: 1440,
    height: 900,
  })
  try {
    await page.keyboard.press('Enter')
    await page.waitForFunction(() =>
      (window.__plumbers ?? []).some((entry) => !entry.demo),
    )
    await stage(page)
    const before = await snapshot(page)
    await setPad(page, [], [0.95, 0, 0, 0])
    await wait(250)
    assert.ok((await snapshot(page)).x > before.x + 2, 'gamepad moves heroine')
    await setPad(page)
    await stage(page)
    await setPad(page, [0])
    await wait(70)
    assert.ok((await snapshot(page)).vy < 0, 'gamepad A jumps')
    await setPad(page)
    assert.deepEqual(errors, [])
    results.push('gamepad movement and jump')
  } finally {
    await context.close()
  }
  const audioFixture = await bundleCabinetFixture({ realArcadeStore: true })
  // Decode actual browser image resources and observe the real canvas draws.
  // These deliberately synthetic plates validate the renderer and viewport,
  // not the visual quality or availability of the production artwork.
  const interior = await openCabinet(browser, audioFixture, {
    slug: 'save-the-plumber',
    width: 1440,
    height: 900,
    routes: [
      [
        /\/images\/arcade\/save-the-plumber\/level-types\/(fortress|hush-house|valve-chapel)\.webp$/,
        (route) =>
          route.fulfill({
            contentType: 'image/svg+xml',
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="768"><rect width="1344" height="768" fill="#385b6f"/></svg>',
          }),
      ],
    ],
  })
  try {
    const { page, errors } = interior
    await page.keyboard.press('Enter')
    await page.waitForFunction(() =>
      (window.__plumbers ?? []).some((entry) => !entry.demo),
    )
    await page.evaluate(() => {
      window.__interiorDraws = []
      const drawImage = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
        if (
          image instanceof HTMLImageElement &&
          image.src.includes('/level-types/')
        ) {
          const run = (window.__plumbers ?? [])
            .filter((entry) => !entry.demo)
            .at(-1)?.game
          if (run?.mode === 'play' && this.canvas.closest('#cabinet'))
            window.__interiorDraws.push({
              code: run.stage.code,
              path: new URL(image.src).pathname,
              loaded: image.complete && image.naturalWidth === 1344,
            })
        }
        return drawImage.call(this, image, ...args)
      }
    })
    for (const [width, height] of [
      [390, 844],
      [768, 1024],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height })
      for (const [node, code, plate] of [
        ['1-h', '1-h', 'hush-house'],
        ['1-c', '1-c', 'valve-chapel'],
        ['1-f', '1-f', 'fortress'],
        ['1-castle', '1-4', 'fortress'],
      ]) {
        await page.evaluate((id) => {
          const game = (window.__plumbers ?? [])
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.mode = 'map'
          game.mapWalk = null
          game.mapRevealTimer = 0
          game.mapNodeId = id
          game.updateMap({ held: {}, pressed: { a: true } })
          game.mode = 'play'
          game.immune = 1000
          window.__interiorDraws = []
        }, node)
        await page.waitForFunction(
          ({ code, plate }) =>
            window.__interiorDraws.some(
              (draw) =>
                draw.code === code &&
                draw.loaded &&
                draw.path.endsWith('/' + plate + '.webp'),
            ),
          { code, plate },
        )
        const bounds = await page.locator('#cabinet canvas').boundingBox()
        assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
        assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      }
      results.push(width + 'px decoded interior plates drawn in-stage')
    }
    assert.deepEqual(errors, [])
  } finally {
    await interior.context.close()
  }
  const audio = await openCabinet(browser, audioFixture, {
    slug: 'save-the-plumber',
    width: 1440,
    height: 900,
    audioProbe: true,
    storage: { 'kr-arcade-prefs': { muted: false, volume: 0.65 } },
  })
  try {
    const { page, errors } = audio
    const volume = page.getByRole('slider', { name: 'Arcade volume' })
    const mixer = () =>
      page.evaluate(() => {
        const run = (window.__plumbers ?? [])
          .filter((entry) => !entry.demo)
          .at(-1)?.game
        return {
          unlocked: run?.sound.unlocked,
          muted: run?.sound.muted,
          volume: run?.sound.volume,
        }
      })
    await volume.waitFor()
    assert.equal(await volume.inputValue(), '0.65')
    assert.equal(await page.evaluate(() => window.__arcadeAudioContexts), 0)
    await page.locator('.cabinet-start').click()
    await page.waitForFunction(() =>
      (window.__plumbers ?? []).some((entry) => !entry.demo),
    )
    assert.ok(await page.evaluate(() => window.__arcadeAudioContexts > 0))
    assert.deepEqual(await mixer(), {
      unlocked: true,
      muted: false,
      volume: 0.65,
    })
    await volume.fill('0.35')
    assert.equal((await mixer()).volume, 0.35)
    await page.getByRole('button', { name: 'Sound on', exact: true }).click()
    assert.equal((await mixer()).muted, true)
    assert.equal(await volume.isDisabled(), true)
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('kr-arcade-prefs')),
    )
    assert.equal(saved.muted, true)
    assert.equal(saved.volume, 0.35)
    await reopenCabinet(page, audioFixture, { slug: 'save-the-plumber' })
    assert.equal(await volume.inputValue(), '0.35')
    assert.equal(await volume.isDisabled(), true)
    await page.getByRole('button', { name: 'Sound off', exact: true }).click()
    assert.equal(await volume.isEnabled(), true)
    assert.deepEqual(errors, [])
    results.push('real audio unlock, mute, volume and persisted settings')
  } finally {
    await audio.context.close()
  }
} finally {
  await browser.close()
}
console.log('Save the Plumber cabinet browser: ok (' + results.join(', ') + ')')
