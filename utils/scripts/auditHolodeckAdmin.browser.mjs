/**
 * Private Holodeck acceptance, against a running Kind Robots build.
 * Requires an existing authorized Playwright storage state outside the repo.
 * Never writes storage state, screenshots, traces, or private inventory rows.
 */
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const state = process.env.HOLODECK_AUTH_STATE
const origin = 'https://kindrobots.org'
const viewports = [
  ['phone', 390, 844],
  ['tablet', 768, 1024],
  ['desktop', 1440, 900],
]
const timeout = 30000
let stage = 'configuration'
let browser

function requireState() {
  if (!state) throw new Error('Existing authorized storage state required')
}

async function textReceipt(locator, pattern) {
  await locator.waitFor({ state: 'visible', timeout })
  await locator
    .filter({ hasText: pattern })
    .waitFor({ state: 'visible', timeout })
}

async function fitsViewport(page) {
  const fits = await page.evaluate(() => {
    const root = document.scrollingElement || document.documentElement
    return (
      root.scrollWidth <= window.innerWidth + 1 &&
      root.scrollHeight <= window.innerHeight + 1
    )
  })
  assert.equal(fits, true)
}

async function verifyViewport(label, width, height) {
  stage = label + ': initialize'
  const context = await browser.newContext({
    storageState: state,
    viewport: { width, height },
    serviceWorkers: 'block',
  })
  try {
    await context.route('**/*', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (
        url.origin !== origin ||
        !['GET', 'HEAD', 'OPTIONS'].includes(request.method())
      ) {
        await route.abort()
        return
      }
      await route.continue()
    })
    // Prevent live room or other socket writes during this read-only check.
    await context.routeWebSocket('**/*', (socket) => socket.close())
    const page = await context.newPage()
    page.setDefaultTimeout(timeout)
    await page.goto(origin + '/admin/holodeck', {
      waitUntil: 'domcontentloaded',
      timeout,
    })
    const console = page.getByTestId('holodeck-admin')
    stage = label + ': authorized receipts'
    await console.waitFor()
    await textReceipt(
      console.getByTestId('holodeck-threshold-art-receipt'),
      /Threshold art:\s*Loaded/,
    )
    await textReceipt(
      console.getByTestId('holodeck-picker-art-receipt'),
      /Picker art:\s*Loaded/,
    )
    await textReceipt(
      console.getByTestId('holodeck-project-receipt'),
      /Project:\s*Placement verified/,
    )
    await fitsViewport(page)
    stage = label + ': unsaved draft'
    const location = console.locator('aside button[aria-pressed]').first()
    await location.click()
    const name = console.locator('#holodeck-room-name')
    await name.fill('Holodeck acceptance draft')
    await console
      .getByRole('button', { name: 'Threshold', exact: true })
      .click()
    assert.equal(await name.inputValue(), 'Holodeck acceptance draft')
    await page.getByRole('button', { name: 'Refresh', exact: true }).click()
    await textReceipt(
      console.getByTestId('holodeck-project-receipt'),
      /Placement verified/,
    )
    await textReceipt(
      console.getByTestId('holodeck-threshold-art-receipt'),
      /Threshold art:\s*Loaded/,
    )
    await page.waitForFunction(
      () =>
        document.querySelector('#holodeck-room-name')?.value ===
        'Holodeck acceptance draft',
    )
    for (const action of ['Create room', 'Edit room']) {
      assert.equal(
        await console.getByRole('button', { name: action }).isDisabled(),
        true,
      )
    }
    await fitsViewport(page)
    stage = label + ': current inventory'
    await page.getByRole('button', { name: 'Inventory', exact: true }).click()
    const audit = console.getByRole('region', {
      name: 'Private spatial inventory audit',
    })
    await audit.getByRole('button', { name: 'Capture current build' }).click()
    const commit = audit.getByText(/^Source commit:/)
    await commit.waitFor()
    const commitText = await commit.textContent()
    assert.match(commitText || '', /^Source commit:\s*[a-f0-9]{7,64}\s*$/i)
    const count = audit.getByText(/\d+ rows\s*·\s*\d+ need review/)
    await count.waitFor()
    const match = (await count.textContent())?.match(
      /(\d+) rows\s*·\s*(\d+) need review/,
    )
    if (!match) throw new Error('Inventory count receipt unavailable')
    assert.ok(Number(match[1]) > 0)
    assert.equal(Number(match[2]), 0)
    await fitsViewport(page)
    // Only commit and counts are emitted, never labels, paths or account data.
    process.stdout.write(
      JSON.stringify({
        viewport: label,
        commit: commitText.trim().split(/\s+/).at(-1),
        rows: Number(match[1]),
        review: Number(match[2]),
        result: 'passed',
      }) + '\n',
    )
  } finally {
    await context.close()
  }
}

try {
  requireState()
  stage = 'launch'
  browser = await chromium.launch()
  for (const [label, width, height] of viewports)
    await verifyViewport(label, width, height)
} catch {
  // Playwright errors may contain private locators or URLs. Report only stage.
  process.stderr.write('Holodeck acceptance failed: ' + stage + '\n')
  process.exitCode = 1
} finally {
  await browser?.close()
}
