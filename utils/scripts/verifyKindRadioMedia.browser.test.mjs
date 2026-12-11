import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { KIND_RADIO_STATIONS } from '../kindRadio/stations.ts'
import { KIND_RADIO_ART_JOBS, kindRadioArtUrl } from '../kindRadio/art.ts'

const origin = 'https://kindrobots.org'
const output = 'test-results/kind-radio-live'
const stations = KIND_RADIO_STATIONS.filter(
  (station) => station.source === 'generated',
)
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
const results = []
try {
  const context = await browser.newContext()
  const page = await context.newPage()
  const response = await page.goto(origin + '/api/kind-radio/tune', {
    waitUntil: 'domcontentloaded',
    timeout: 45000,
  })
  assert.ok(response?.ok(), 'public tune feed responds')
  const feed = await response.json()
  assert.equal(feed.success, true)
  assert.ok(Array.isArray(feed.data?.entries))
  // Use the same-origin API document as a neutral playback surface. This
  // exercises actual browser decoding, not the app's control interactions.
  await page.evaluate(() => {
    document.body.replaceChildren()
    const button = document.createElement('button')
    button.id = 'play-sample'
    button.textContent = 'Play public sample'
    document.body.append(button)
    const audio = document.createElement('audio')
    audio.id = 'sample-audio'
    audio.preload = 'none'
    document.body.append(audio)
    button.addEventListener('click', () => {
      window.__radioSampleError = null
      void audio.play().catch((error) => {
        window.__radioSampleError = String(error)
      })
    })
  })
  for (const station of stations) {
    for (const kind of ['song', 'segment']) {
      const row = feed.data.entries.find(
        (entry) => entry.station === station.id && entry.kind === kind,
      )
      const report = { station: station.id, kind, id: row?.id, ok: false }
      results.push(report)
      try {
        assert.ok(Number.isSafeInteger(row?.id) && row.id > 0)
        await page.evaluate((id) => {
          const audio = document.querySelector('#sample-audio')
          audio.pause()
          audio.src = '/api/slime-radio/' + id + '/audio'
          window.__radioSampleError = null
        }, row.id)
        await page.locator('#play-sample').click()
        await page.waitForFunction(
          () => {
            const audio = document.querySelector('#sample-audio')
            return (
              window.__radioSampleError ||
              audio.error ||
              (audio.readyState >= 2 && audio.currentTime > 0.2)
            )
          },
          null,
          { timeout: 25000 },
        )
        const state = await page.evaluate(() => {
          const audio = document.querySelector('#sample-audio')
          return {
            time: audio.currentTime,
            duration: audio.duration,
            readyState: audio.readyState,
            error: window.__radioSampleError || audio.error?.message || null,
          }
        })
        Object.assign(report, state)
        assert.ok(!state.error && state.time > 0.2 && state.duration > 0)
        report.ok = true
      } catch (error) {
        report.error = String(error)
      } finally {
        await page.evaluate(() => {
          const audio = document.querySelector('#sample-audio')
          audio.pause()
          audio.removeAttribute('src')
          audio.load()
        })
        console.log(JSON.stringify(report))
      }
    }
  }
  const artResponse = await page.request.get(origin + '/api/kind-radio/art')
  assert.ok(artResponse.ok(), 'public art manifest responds')
  const manifest = await artResponse.json()
  assert.equal(manifest.success, true)
  for (const key of Object.keys(KIND_RADIO_ART_JOBS)) {
    const id = manifest.data?.art?.[key]
    const report = { art: key, id, ok: false }
    results.push(report)
    try {
      const path = kindRadioArtUrl(id)
      assert.ok(path, 'finished public painting in manifest')
      const size = await page.evaluate(async (src) => {
        const img = new Image()
        img.src = src
        await img.decode()
        return { width: img.naturalWidth, height: img.naturalHeight }
      }, path)
      Object.assign(report, size)
      assert.ok(size.width > 0 && size.height > 0)
      report.ok = true
    } catch (error) {
      report.error = String(error)
    }
    console.log(JSON.stringify(report))
  }
  await context.close()
} finally {
  await browser.close()
  await writeFile(
    output + '/media-report.json',
    JSON.stringify(
      { origin, checkedAt: new Date().toISOString(), results },
      null,
      2,
    ),
  )
}
assert.equal(results.filter((row) => row.kind).length, stations.length * 2)
assert.equal(
  results.filter((row) => row.art).length,
  Object.keys(KIND_RADIO_ART_JOBS).length,
)
assert.ok(
  results.every((row) => row.ok),
  'Public media playback or art failed',
)
