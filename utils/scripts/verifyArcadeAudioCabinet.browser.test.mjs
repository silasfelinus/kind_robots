import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import {
  bundleCabinetFixture,
  openCabinet,
  wait,
} from './arcadeCabinetFixture.mjs'

const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
const dimensions = [
  [390, 844],
  [768, 1024],
  [1440, 900],
]
try {
  for (const [width, height] of dimensions) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'gloom-invaders',
      width,
      height,
      touch: width === 390,
      audioProbe: true,
      storage: { 'kr-arcade-prefs': { muted: false, volume: 0.65 } },
    })
    try {
      await page.waitForFunction(() => window.__soundtracks?.length > 0)
      const mixer = () =>
        page.evaluate(() => {
          const s = window.__soundtracks.at(-1)
          return {
            unlocked: s.unlocked,
            muted: s.muted,
            volume: s.volume,
            source: s.musicSource,
            context: s.context()?.state ?? null,
          }
        })
      assert.equal(await page.evaluate(() => window.__arcadeAudioContexts), 0)
      assert.equal((await mixer()).unlocked, false)
      await page.locator('.cabinet-start').click()
      await page.waitForFunction(() => window.__glooms?.some((e) => !e.demo))
      assert.equal((await mixer()).unlocked, true)
      assert.ok(await page.evaluate(() => window.__arcadeAudioContexts > 0))
      if (width === 768) {
        await page.evaluate(() => {
          window.__pads = [
            {
              index: 0,
              id: 'fixture audio pad',
              connected: true,
              mapping: 'standard',
              axes: [0, 0, 0, 0],
              buttons: Array.from({ length: 17 }, (_, i) => ({
                pressed: i === 0,
                value: i === 0 ? 1 : 0,
              })),
            },
          ]
          window.dispatchEvent(new Event('gamepadconnected'))
        })
        await wait(180)
        await page.evaluate(() => {
          window.__pads[0].buttons[0] = { pressed: false, value: 0 }
        })
      } else await page.keyboard.press('Space')
      await page.waitForFunction(
        () => window.__glooms.filter((e) => !e.demo).at(-1).game.menu === null,
      )
      await page.waitForFunction(
        () =>
          window.__soundtracks.at(-1).musicSource === 'oscillator' ||
          window.__soundtracks.at(-1).musicSource === 'recorded',
      )
      assert.ok(
        await page.evaluate(() => window.__musicScenes.includes('level')),
      )
      // Stage the real engine's pressure tier; the cabinet still performs its own scene sync.
      await page.evaluate(() => {
        const g = window.__glooms.filter((e) => !e.demo).at(-1).game
        g.stepEvery = 2
      })
      await page.waitForFunction(() => window.__musicScenes.includes('level-2'))
      await page.keyboard.press('Escape')
      await wait(150)
      const vol = page.getByRole('slider', { name: 'Arcade volume' })
      await vol.waitFor({ state: 'visible' })
      await vol.fill('0.35')
      assert.equal((await mixer()).volume, 0.35)
      await page.getByRole('button', { name: 'Sound on', exact: true }).click()
      assert.equal((await mixer()).muted, true)
      assert.equal(await vol.isDisabled(), true)
      await page.getByRole('button', { name: 'Sound off', exact: true }).click()
      assert.equal((await mixer()).muted, false)
      await page.evaluate(() => {
        window.__lastAudioContext = window.__soundtracks.at(-1).context()
        window.__app.unmount()
      })
      await page.waitForFunction(
        () =>
          window.__soundtracks.at(-1).musicSource === 'silent' &&
          window.__lastAudioContext.state === 'closed',
      )
      assert.deepEqual(errors, [])
      console.log(
        'Audio cabinet ' +
          width +
          ': gesture, scene, volume, mute and teardown verified',
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
