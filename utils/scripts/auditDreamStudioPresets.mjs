#!/usr/bin/env node
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import {
  auditBrowserOptions,
  openGatedRoute,
  resolveAuditSession,
} from './lib/auditSession.mjs'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf('--' + name)
  return i === -1 || !args[i + 1] ? fallback : args[i + 1]
}
const base = flag('base', 'https://kindrobots.org').replace(/\/$/, '')
const shots = flag('shots', 'audit-shots/dream-studio-presets')
const viewports = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'tablet-landscape', width: 1024, height: 768 },
  { name: 'desktop', width: 1440, height: 900 },
]
const names = [
  'Fang & Fur',
  'Impossible Places',
  'Curiosity Cabinet',
  'Dream Collision',
  'Unlikely Heroes',
  'The Plot Thickens',
]
mkdirSync(shots, { recursive: true })
const session = await resolveAuditSession({
  base,
  storageStatePath: flag('storage-state', undefined),
})
if (!session) {
  console.error('SIGNED_OUT: Dream Studio requires a Family audit session.')
  process.exit(2)
}
const options = auditBrowserOptions(flag('proxy', process.env.AUDIT_PROXY))
const browser = await chromium.launch(options.launch)
const report = []

async function geometry(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="dream-studio-presets"]')
    const footer = root?.querySelector('footer')
    const pane = root?.querySelector('.kr-scroll')
    const box = (element) => {
      if (!element) return null
      const { x, y, width, height } = element.getBoundingClientRect()
      return { x, y, width, height }
    }
    const inside = (rect) =>
      rect &&
      rect.width > 0 &&
      rect.height > 0 &&
      rect.x >= -2 &&
      rect.y >= -2 &&
      rect.x + rect.width <= innerWidth + 2 &&
      rect.y + rect.height <= innerHeight + 2
    const doc = document.scrollingElement
    const rootBox = box(root)
    const footerBox = box(footer)
    const paneBox = box(pane)
    const controls = [...(footer?.querySelectorAll('button') ?? [])].map(box)
    return {
      ok: Boolean(
        inside(rootBox) &&
        inside(footerBox) &&
        inside(paneBox) &&
        controls.length &&
        controls.every(inside) &&
        doc.scrollWidth <= innerWidth + 2 &&
        doc.scrollHeight <= innerHeight + 2 &&
        pane.scrollWidth <= pane.clientWidth + 2,
      ),
      root: rootBox,
      footer: footerBox,
      pane: paneBox,
      documentSize: [doc.scrollWidth, doc.scrollHeight],
      viewport: [innerWidth, innerHeight],
    }
  })
}

try {
  for (const { name, width, height } of viewports) {
    const context = await browser.newContext({
      ...options.context,
      storageState: session.storageState,
      viewport: { width, height },
    })
    const page = await context.newPage()
    const row = { name, ok: false, covers: [], measurements: [] }
    report.push(row)
    let blockedWrites = 0
    try {
      await page.route('**/api/daily-dream-studio/**', async (route) => {
        if (!['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) {
          blockedWrites++
          await route.abort()
          return
        }
        await route.continue()
      })
      await openGatedRoute(
        page,
        base + '/daily-dream-studio',
        '[data-testid="daily-dream-studio"]',
        true,
      )
      const nav = page.getByRole('navigation', { name: 'Dream Studio views' })
      const presets = nav.getByRole('button', { name: 'Presets', exact: true })
      await presets.waitFor({ timeout: 15000 }).catch(() => {
        throw new Error('FAMILY_REQUIRED: audit account lacks Studio access.')
      })
      await presets.click()
      const root = page.getByTestId('dream-studio-presets')
      const footer = root.locator('footer')
      await root.waitFor()
      for (const title of names) {
        const card = root.locator('article').filter({
          has: page.getByRole('heading', { name: title, exact: true }),
        })
        const choice = card.locator('button[aria-pressed]')
        await choice.waitFor({ timeout: 20000 })
        await choice.scrollIntoViewIfNeeded()
        const image = choice.locator('img')
        await image.evaluate((img) => img.decode())
        assert.ok(await image.evaluate((img) => img.naturalWidth > 0))
        row.covers.push(title)
        assert.ok(await choice.isEnabled(), title + ' is not selectable')
        await choice.click()
        assert.equal(await choice.getAttribute('aria-pressed'), 'true')
        assert.ok(
          await card.getByLabel('Requests', { exact: true }).isVisible(),
        )
      }
      await footer.getByText(/^6 recipes · 6 requests ·/).waitFor()
      const last = root.locator('article').filter({
        has: page.getByRole('heading', { name: names.at(-1), exact: true }),
      })
      await last.getByLabel('Requests', { exact: true }).fill('3')
      await footer.getByText(/^6 recipes · 8 requests ·/).waitFor()
      assert.ok(
        await footer
          .getByRole('button', { name: 'Dream this batch' })
          .isEnabled(),
      )
      const collapsed = await geometry(page)
      row.measurements.push({ state: 'six-selected', ...collapsed })
      await page.screenshot({ path: join(shots, name + '-selected.png') })
      assert.ok(collapsed.ok, 'Selected tray or page exceeds viewport')
      await footer
        .getByRole('button', { name: 'Selected', exact: true })
        .click()
      for (const title of names) {
        await root
          .getByRole('button', {
            name: 'Remove ' + title + ' from selection',
            exact: true,
          })
          .waitFor()
      }
      const expanded = await geometry(page)
      row.measurements.push({ state: 'tray-open', ...expanded })
      await page.screenshot({ path: join(shots, name + '-tray.png') })
      assert.ok(expanded.ok, 'Expanded tray or page exceeds viewport')
      await footer.getByRole('button', { name: 'Hide', exact: true }).click()
      await footer.getByRole('button', { name: 'Clear', exact: true }).click()
      await footer.getByText(/^0 recipes · 0 requests ·/).waitFor()
      assert.ok(
        await footer
          .getByRole('button', { name: 'Dream this batch' })
          .isDisabled(),
      )
      await root.getByRole('button', { name: 'Derivative recipes' }).click()
      const derivative = root.getByTestId('dream-studio-derivative-composer')
      for (const title of [
        'Character sheets',
        'Characters in 3D',
        'Walkable worlds',
      ]) {
        const image = derivative
          .getByRole('button', {
            name: title,
            exact: true,
          })
          .locator('img')
        await image.scrollIntoViewIfNeeded()
        await image.evaluate((img) => img.decode())
        assert.ok(await image.evaluate((img) => img.naturalWidth > 0))
        row.covers.push(title)
      }
      await root.getByRole('button', { name: 'Batch recipes' }).click()
      const starter = root.locator('article').filter({
        has: page.getByRole('heading', { name: names[0], exact: true }),
      })
      await starter.getByRole('button', { name: 'Customize' }).click()
      await page
        .getByTestId('dream-studio-compose-actions')
        .getByRole('button', { name: 'Save preset', exact: true })
        .click()
      const dialog = page.getByRole('dialog', { name: 'Save recipe preset' })
      const picker = dialog.getByRole('group', { name: 'Cover illustration' })
      await picker.getByRole('button', { name: 'Choose cover' }).click()
      for (let pageIndex = 0; pageIndex < 3; pageIndex++) {
        const covers = picker.locator('button[aria-pressed] img')
        assert.equal(await covers.count(), 3)
        for (const image of await covers.all()) {
          await image.scrollIntoViewIfNeeded()
          await image.evaluate((img) => img.decode())
          assert.ok(await image.evaluate((img) => img.naturalWidth > 0))
        }
        if (pageIndex < 2)
          await picker
            .getByRole('button', { name: 'Next', exact: true })
            .click()
      }
      await picker
        .getByRole('button', { name: 'Walkable Worlds', exact: true })
        .click()
      await picker.getByText('Walkable Worlds', { exact: true }).waitFor()
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
      await presets.click()
      await root.waitFor()
      assert.equal(blockedWrites, 0, 'Audit attempted a Studio write')
      row.ok = true
    } catch (error) {
      row.error = error instanceof Error ? error.message : 'Audit failed'
      console.error(name + ': ' + row.error)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
  writeFileSync(join(shots, 'report.json'), JSON.stringify(report, null, 2))
}
console.log(JSON.stringify(report, null, 2))
if (report.length !== viewports.length || report.some((row) => !row.ok)) {
  process.exitCode = 1
}
