import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const origin = 'https://kindrobots.org'
const output = 'test-results/kind-radio-live'
const sizes = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]

async function openPanel(page, viewport) {
  const dial = page.getByTestId('kind-radio-dial')
  await dial.waitFor({ state: 'visible', timeout: 45000 })
  // SSR markup is visible before Vue attaches listeners. Wait for the
  // component's mounted signal, not merely for a rendered button.
  await page
    .locator('[data-testid="kind-radio-dial"][data-radio-ready="true"]')
    .waitFor({ state: 'visible', timeout: 90000 })
  await dial.click()
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="kind-radio-dial"]')
        ?.getAttribute('aria-expanded') === 'true',
    null,
    { timeout: 15000 },
  )
  const panel = page.getByTestId('kind-radio-panel')
  await panel.waitFor({ state: 'visible' })
  const rect = await panel.boundingBox()
  assert.ok(rect, 'panel has geometry')
  assert.ok(rect.x >= 0 && rect.y >= 0, 'panel begins inside viewport')
  assert.ok(rect.x + rect.width <= viewport.width + 1, 'panel fits width')
  assert.ok(rect.y + rect.height <= viewport.height + 1, 'panel fits height')
}

async function checkSlimeCityControls(page) {
  await page.getByTestId('kind-radio-slime-off').click()
  await page.waitForFunction(() =>
    window.__radioAuditAudio.every(
      (audio) => !audio.src.startsWith('blob:') || audio.paused,
    ),
  )
  assert.equal(
    await page.getByTestId('kind-radio-slime-off').getAttribute('aria-pressed'),
    'true',
  )
  await page.getByTestId('kind-radio-slime-chiptunes').click()
  assert.equal(
    await page
      .getByTestId('kind-radio-slime-chiptunes')
      .getAttribute('aria-pressed'),
    'true',
  )
  assert.equal(
    await page.getByTestId('kind-radio-slime-off').getAttribute('aria-pressed'),
    'false',
  )
}

const auditAudio = () => {
  const created = []
  window.__radioAuditAudio = created
  window.Audio = new Proxy(window.Audio, {
    construct(target, args, newTarget) {
      const audio = Reflect.construct(target, args, newTarget)
      created.push(audio)
      return audio
    },
  })
}

await mkdir(output, { recursive: true })
const browser = await chromium.launch()
const results = []
const slimeCity = { ok: false }
try {
  for (const viewport of sizes) {
    const context = await browser.newContext({ viewport })
    const page = await context.newPage()
    const report = { viewport, ok: false }
    results.push(report)
    const pageErrors = []
    const failedRequests = []
    page.on('pageerror', (error) =>
      pageErrors.push(String(error).slice(0, 500)),
    )
    page.on('requestfailed', (request) => {
      const url = new URL(request.url())
      if (url.origin === origin)
        failedRequests.push({
          path: url.pathname,
          error: request.failure()?.errorText,
        })
    })
    try {
      // Observe the real detached HTMLAudioElement without replacing its
      // network, decoder, play/pause methods or browser autoplay policy.
      await page.addInitScript(auditAudio)
      // Signed-out listening is checked on the public home page. Slime City is
      // an account-gated channel on production, so a signed-out visitor is
      // sent to /login before its page (and its CHIPTUNES/OFF controls)
      // renders; that probe runs separately below.
      const response = await page.goto(origin + '/', {
        waitUntil: 'domcontentloaded',
        timeout: 45000,
      })
      assert.ok(response?.ok(), 'home route must load')
      await openPanel(page, viewport)
      report.path = new URL(page.url()).pathname
      // Swap to a station from another family: listeners can tune anywhere.
      await page.getByTestId('kind-radio-world-slime-city').click()
      const station = page.getByTestId('kind-radio-station-kslm')
      await station.waitFor({ state: 'visible' })
      await station.click({ timeout: 30000 })
      await page.waitForFunction(
        () =>
          window.__radioAuditAudio.some(
            (audio) =>
              audio.src.startsWith('blob:') &&
              !audio.paused &&
              audio.readyState >= 2 &&
              audio.currentTime > 0.5,
          ),
        null,
        { timeout: 45000 },
      )
      const sample = () =>
        page.evaluate(() => {
          const audio = window.__radioAuditAudio.find((item) =>
            item.src.startsWith('blob:'),
          )
          return audio
            ? {
                time: audio.currentTime,
                paused: audio.paused,
                duration: audio.duration,
                muted: audio.muted,
              }
            : null
        })
      const first = await sample()
      assert.ok(first && !first.paused && !first.muted && first.duration > 0)
      report.firstPlayback = first
      await page.getByTestId('kind-radio-play').click()
      await page.waitForFunction(() =>
        window.__radioAuditAudio.some(
          (audio) => audio.src.startsWith('blob:') && audio.paused,
        ),
      )
      const paused = await sample()
      await page.waitForTimeout(500)
      const still = await sample()
      assert.ok(paused?.paused && still?.paused)
      assert.ok(Math.abs(still.time - paused.time) < 0.15, 'pause holds clock')
      await page.getByTestId('kind-radio-play').click()
      await page.waitForFunction(
        (time) =>
          window.__radioAuditAudio.some(
            (audio) =>
              audio.src.startsWith('blob:') &&
              !audio.paused &&
              audio.currentTime > time + 0.3,
          ),
        paused.time,
        { timeout: 20000 },
      )
      report.resumed = await sample()
      report.ok = true
    } catch (error) {
      report.error = String(error)
      report.pageErrors = pageErrors.slice(0, 20)
      report.failedRequests = failedRequests.slice(0, 20)
      report.dial = await page
        .getByTestId('kind-radio-dial')
        .evaluate((button) => ({
          ready: button.getAttribute('data-radio-ready'),
          expanded: button.getAttribute('aria-expanded'),
          disabled: button.disabled,
        }))
        .catch(() => null)
    } finally {
      await page
        .screenshot({ path: output + '/' + viewport.width + '.png' })
        .catch(() => {})
      await context.close()
    }
  }

  // Slime City probe. When the page is reachable signed out, its CHIPTUNES
  // and OFF choices must be separate working controls. When production gates
  // the channel behind an account, the visitor must land on /login with a
  // return path; the controls then need a signed-in check (playtest handoff).
  const context = await browser.newContext({ viewport: sizes[0] })
  const page = await context.newPage()
  slimeCity.viewport = sizes[0]
  try {
    await page.addInitScript(auditAudio)
    const response = await page.goto(origin + '/play/slime-city', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    assert.ok(response?.ok(), 'Slime City route must load')
    await page
      .locator('[data-testid="kind-radio-dial"][data-radio-ready="true"]')
      .waitFor({ state: 'visible', timeout: 90000 })
    await page
      .waitForURL((url) => url.pathname === '/login', { timeout: 15000 })
      .catch(() => {})
    const url = new URL(page.url())
    slimeCity.path = url.pathname
    if (url.pathname === '/login') {
      assert.equal(url.searchParams.get('redirect'), '/play/slime-city')
      slimeCity.accountGated = true
      slimeCity.controls = 'not reachable signed out; signed-in check needed'
    } else {
      assert.equal(url.pathname, '/play/slime-city')
      await openPanel(page, sizes[0])
      await page.getByTestId('kind-radio-slime-controls').waitFor()
      await checkSlimeCityControls(page)
      slimeCity.accountGated = false
      slimeCity.controls = 'chiptunes and off verified as separate choices'
    }
    slimeCity.ok = true
  } catch (error) {
    slimeCity.error = String(error)
  } finally {
    await page
      .screenshot({ path: output + '/slime-city-signed-out.png' })
      .catch(() => {})
    await context.close()
  }
} finally {
  await browser.close()
  await writeFile(
    output + '/report.json',
    JSON.stringify(
      { origin, checkedAt: new Date().toISOString(), results, slimeCity },
      null,
      2,
    ),
  )
  console.log(JSON.stringify({ results, slimeCity }, null, 2))
}
assert.ok(
  results.every((result) => result.ok) && slimeCity.ok,
  'Live radio browser checks failed',
)
