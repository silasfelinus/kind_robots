import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const origin = 'https://kindrobots.org'
const output = 'test-results/plumber-title-live'
const route = origin + '/play/save-the-plumber'
const clip = '/save-the-plumber/cinematics/title-performance.webm'
const sizes = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 932, height: 430 },
  { width: 820, height: 1180 },
  { width: 1280, height: 800 },
]

await mkdir(output, { recursive: true })
const browser = await chromium.launch()
try {
  for (const viewport of sizes) {
    const context = await browser.newContext({
      viewport,
      reducedMotion: 'no-preference',
    })
    try {
      const page = await context.newPage()
      const response = await page.goto(route, {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      })
      assert.ok(response?.ok(), 'production title route loads')
      const video = page.locator('.plumber-motion--title video')
      await video.waitFor({ state: 'visible', timeout: 60000 })
      await page.waitForFunction(
        () => {
          const v = document.querySelector('.plumber-motion--title video')
          return v && v.readyState >= 3 && !v.paused && v.videoWidth > 0
        },
        null,
        { timeout: 60000 },
      )
      const state = await video.evaluate((v) => ({
        source: new URL(v.currentSrc).pathname,
        width: v.videoWidth,
        muted: v.muted,
        inline: v.playsInline,
        loop: v.loop,
        position: getComputedStyle(v).objectPosition,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
      }))
      assert.equal(state.source, clip)
      assert.equal(state.width, 832)
      assert.ok(state.muted && state.inline && state.loop)
      assert.equal(state.overflow, false)
      assert.equal(await page.locator('.plumber-motion video').count(), 1)
      if (viewport.height <= 520 && viewport.width > viewport.height) {
        assert.equal(state.position, '50% 12%', 'live landscape crop')
        assert.equal(
          await page
            .locator('.plumber-motion--title img')
            .evaluate((img) => getComputedStyle(img).objectPosition),
          '50% 12%',
          'poster crop matches the motion',
        )
      }
      await page.screenshot({
        path: `${output}/${viewport.width}x${viewport.height}.png`,
      })
      console.log(JSON.stringify({ viewport, ...state }))
    } finally {
      await context.close()
    }
  }

  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    const response = await page.goto(route, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    })
    assert.ok(response?.ok())
    const poster = page.locator('.plumber-motion--title img')
    await poster.waitFor({ state: 'visible', timeout: 60000 })
    await page.waitForFunction(
      () => {
        const img = document.querySelector('.plumber-motion--title img')
        return img?.complete && img.naturalWidth > 0
      },
      null,
      { timeout: 60000 },
    )
    assert.equal(await page.locator('.plumber-motion video').count(), 0)
    assert.equal(
      await poster.evaluate((img) => getComputedStyle(img).objectPosition),
      '50% 12%',
    )
    await page.screenshot({ path: `${output}/reduced-motion.png` })
    console.log('Reduced-motion title poster loaded; no video')
  } finally {
    await context.close()
  }
} finally {
  await browser.close()
}
