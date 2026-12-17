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
const flag = (key, fallback) => {
  const i = args.indexOf('--' + key)
  return i < 0 ? fallback : args[i + 1] || fallback
}
const base = flag('base', 'https://kindrobots.org').replace(/\/$/, '')
const shots = flag('shots', 'audit-shots/dream-studio-galleries')
const viewports = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'landscape', width: 1024, height: 768 },
  { name: 'desktop', width: 1440, height: 900 },
]
mkdirSync(shots, { recursive: true })
const session = await resolveAuditSession({
  base,
  storageStatePath: flag('storage-state', undefined),
})
if (!session) throw new Error('SIGNED_OUT: Family audit session required.')
const options = auditBrowserOptions(flag('proxy', process.env.AUDIT_PROXY))
const browser = await chromium.launch(options.launch)
const report = []

async function scrollBottom(locator) {
  await locator.evaluate((el) => {
    el.scrollTop = el.scrollHeight
    el.dispatchEvent(new Event('scroll'))
  })
}

async function viewportCheck(page, dialog) {
  const metrics = await dialog.evaluate((el) => {
    const b = el.getBoundingClientRect()
    const doc = document.scrollingElement
    return {
      inside:
        b.x >= -2 &&
        b.y >= -2 &&
        b.right <= innerWidth + 2 &&
        b.bottom <= innerHeight + 2,
      documentFits:
        doc.scrollWidth <= innerWidth + 2 &&
        doc.scrollHeight <= innerHeight + 2,
      width: b.width,
      height: b.height,
    }
  })
  assert.ok(
    metrics.inside && metrics.documentFits,
    'Gallery or document exceeds viewport',
  )
  return metrics
}

try {
  for (const { name, width, height } of viewports) {
    const context = await browser.newContext({
      ...options.context,
      storageState: session.storageState,
      viewport: { width, height },
    })
    const page = await context.newPage()
    page.setDefaultTimeout(18000)
    const row = { name, ok: false, resourcePages: 0, facets: 0, categories: 0 }
    report.push(row)
    let blockedWrites = 0
    try {
      // Nothing in this audit may submit a dream, mutate the catalog or request art.
      await page.route('**/api/**', async (route) => {
        if (!['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) {
          blockedWrites++
          await route.abort()
        } else await route.continue()
      })
      page.on('response', (response) => {
        const url = new URL(response.url())
        if (
          url.pathname === '/api/daily-dream-studio/references' &&
          response.ok() &&
          url.searchParams.has('after')
        )
          row.resourcePages++
      })
      await openGatedRoute(
        page,
        base + '/daily-dream-studio',
        '[data-testid="daily-dream-studio"]',
        true,
      )
      await page
        .getByRole('navigation', { name: 'Dream Studio views' })
        .getByRole('button', { name: 'Custom', exact: true })
        .click()
      const table = page.getByTestId('dream-studio-table')
      await table.getByRole('button', { name: 'Resource', exact: true }).click()
      const dialog = page.getByRole('dialog', {
        name: 'Add a resource to Resources',
      })
      const types = dialog.getByRole('navigation', { name: 'Resource type' })
      await types
        .getByRole('button', { name: 'Character', exact: true })
        .click()
      const pane = dialog.locator('.kr-scroll').first()
      const cards = pane.locator('[data-kr-gallery-item]')
      await cards.first().waitFor()
      await scrollBottom(pane)
      // Actual second page, not a click on the fallback More button.
      await page.waitForFunction(
        () =>
          document
            .querySelector(
              '[role="dialog"][aria-label="Add a resource to Resources"] .kr-scroll',
            )
            ?.querySelectorAll('[data-kr-gallery-item]').length > 24,
      )
      row.resourceCount = await cards.count()
      assert.ok(row.resourcePages > 0, 'No real cursor response observed')
      const card = cards.nth(24)
      await card.scrollIntoViewIfNeeded()
      const title = await card.locator('h2').innerText()
      await card.focus()
      const position = await pane.evaluate((el) => el.scrollTop)
      await card.press('Enter')
      await dialog.getByRole('heading', { name: title, exact: true }).waitFor()
      const add = dialog.getByRole('button', { name: 'Add', exact: true })
      await add.click()
      await dialog
        .getByRole('button', { name: 'Remove', exact: true })
        .waitFor()
      await page.screenshot({
        path: join(shots, name + '-resource-detail.png'),
      })
      row.resourceGeometry = await viewportCheck(page, dialog)
      await dialog.getByRole('button', { name: 'Back to gallery' }).click()
      assert.ok(
        await card.evaluate((el) => document.activeElement === el),
        'Resource focus not restored',
      )
      assert.ok(
        Math.abs((await pane.evaluate((el) => el.scrollTop)) - position) <= 4,
        'Resource scroll not restored',
      )
      await card.press('Enter')
      await dialog.getByRole('button', { name: 'Remove', exact: true }).click()
      await dialog.getByRole('button', { name: 'Add', exact: true }).waitFor()
      await dialog.getByRole('button', { name: 'Done', exact: true }).click()
      const search = table.getByPlaceholder(
        'Search or browse styles, themes, moods, materials, traits…',
      )
      await search.click()
      const categories = table.getByRole('navigation', {
        name: 'Facet categories',
      })
      const buttons = categories.getByRole('button')
      await buttons.nth(15).waitFor()
      row.categories = (await buttons.count()) - 1
      assert.ok(
        row.categories > 14,
        'Live catalog lacks >14 eligible taxonomies',
      )
      const facetPane = categories.locator('..')
      const facets = facetPane.locator('button[aria-pressed]')
      // Find a category with real large results; never fabricate catalog rows.
      let found = false
      for (let i = 1; i <= row.categories; i++) {
        await buttons.nth(i).click()
        const count = await facets.count()
        if (count > 24) {
          found = true
          break
        }
      }
      assert.ok(found, 'Live catalog lacks a category with >24 eligible facets')
      await scrollBottom(facetPane)
      row.facets = await facets.count()
      const facet = facets.nth(24)
      await facet.scrollIntoViewIfNeeded()
      await facet.focus()
      await facet.press('Enter')
      await facetPane
        .getByRole('button', { name: 'Add Facet', exact: true })
        .click()
      await facetPane
        .getByRole('button', { name: 'Remove Facet', exact: true })
        .waitFor()
      await page.screenshot({ path: join(shots, name + '-facet-detail.png') })
      await facetPane.getByRole('button', { name: 'Back', exact: true }).click()
      // Vue may recreate rows; the component promises either restored focus or search fallback.
      assert.ok(
        (await facet.evaluate((el) => document.activeElement === el)) ||
          (await search.evaluate((el) => document.activeElement === el)),
        'Facet focus not restored',
      )
      await facet.click()
      await facetPane
        .getByRole('button', { name: 'Remove Facet', exact: true })
        .click()
      await facetPane
        .getByRole('button', { name: 'Add Facet', exact: true })
        .waitFor()
      await facetPane.getByRole('button', { name: 'Back', exact: true }).click()
      await search.press('Escape')
      assert.equal(blockedWrites, 0, 'Audit attempted an API write')
      row.ok = true
    } catch (error) {
      row.error = error instanceof Error ? error.message : 'Audit failed'
      row.blockedWrites = blockedWrites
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
if (report.length !== viewports.length || report.some((row) => !row.ok))
  process.exitCode = 1
