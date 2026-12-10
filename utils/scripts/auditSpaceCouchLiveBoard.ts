/*
 * Live Grand Tour board audit: real site, real manifests, real image bytes,
 * real browser. Nothing is stubbed and no image is substituted.
 *
 * auditSpaceCouchCardDelivery.ts proves every card source decodes over HTTP.
 * That passed while the owner saw four blank destination cards on 2026-12-08:
 * the paintings decoded but were painted behind the card background. This
 * audit seeds local Grand Tour saves until every destination card in the
 * catalog has been dealt on the live board, and fails any card whose painting
 * is missing, undecoded, not the visible layer, or a flat fill on screen.
 *
 *   npx tsx utils/scripts/auditSpaceCouchLiveBoard.ts
 *
 * Before merge, against a local branch build that has no art database, the
 * real production manifests and image files can be passed through unchanged:
 *   SPACE_COUCH_AUDIT_BASE=http://localhost:3000 \
 *   SPACE_COUCH_AUDIT_ART_ORIGIN=https://kindrobots.org npx tsx ...
 */
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium, type Locator, type Page } from 'playwright'
import sharp from 'sharp'
import { EXPEDITION_CARD_FACES } from '../gameOfCaptains/multiplayer/expeditionCatalog'
import {
  newLocalExpedition,
  serializeLocalExpedition,
} from '../gameOfCaptains/multiplayer/localExpedition'

const base = process.env.SPACE_COUCH_AUDIT_BASE || 'https://kindrobots.org'
const artOrigin = process.env.SPACE_COUCH_AUDIT_ART_ORIGIN || ''
const ART_PATHS =
  /^\/(api\/game-of-captains\/(onboarding-art|alien-art)$|images\/generated\/|api\/art\/)/
const out = 'test-results/space-couch-live-board'
const SAVE_KEY = 'space-couch-local-expedition-v1'
// The owner's 2026-12-08 report: Diplomatic Temperature Incident, Twelve-Hour
// Apology, Mandatory Fun and Uninvited Regent are all dealt by this seed.
const REPORTED_SEED = 7465
const MAX_LOADS = 30

const destinations = EXPEDITION_CARD_FACES.filter((card) =>
  /^(planet|casino|other)-/.test(card.id),
)
const idByName = new Map(destinations.map((card) => [card.name, card.id]))
assert.equal(idByName.size, destinations.length, 'destination names unique')

type DeckRows = Record<string, { row: string[] }>
function dealt(seed: number): string[] {
  const state = newLocalExpedition('audit', seed, 'cpu', 2).state as {
    decks: DeckRows
  }
  return ['planets', 'casinos', 'encounters'].flatMap(
    (key) => state.decks[key]!.row,
  )
}

// Seeds ranked greedily by the destinations their opening row deals.
const candidates = Array.from({ length: 4000 }, (_, i) => i + 1).map(
  (seed) => [seed, dealt(seed)] as const,
)
function nextSeed(uncovered: Set<string>, used: Set<number>): number | null {
  let best: number | null = null
  let score = 0
  for (const [seed, row] of candidates) {
    if (used.has(seed)) continue
    const gain = row.filter((id) => uncovered.has(id)).length
    if (gain > score) [best, score] = [seed, gain]
  }
  return best
}

async function paintedCard(card: Locator): Promise<string | null> {
  const picture = card.locator('img')
  if ((await picture.count()) !== 1) return 'no painting bound'
  const decoded = await picture.evaluate(async (img: HTMLImageElement) => {
    try {
      await img.decode()
      return img.naturalWidth > 1 && img.naturalHeight > 1
    } catch {
      return false
    }
  })
  if (!decoded) return 'painting did not decode'
  await card.scrollIntoViewIfNeeded()
  const onTop = await card.evaluate((el) => {
    const img = el.querySelector('img')
    const box = el.getBoundingClientRect()
    return [
      [0.5, 0.3],
      [0.7, 0.35],
    ].every(
      ([x, y]) =>
        document.elementFromPoint(
          box.left + box.width * x!,
          box.top + box.height * y!,
        ) === img,
    )
  })
  if (!onTop) return 'painting hidden under the card'
  const shot = sharp(await card.screenshot({ animations: 'disabled' }))
  const { width = 0, height = 0 } = await shot.metadata()
  const { channels } = await shot
    .extract({
      left: Math.round(width * 0.1),
      top: Math.round(height * 0.2),
      width: Math.max(1, Math.round(width * 0.8)),
      height: Math.max(1, Math.round(height * 0.25)),
    })
    .stats()
  const spread =
    channels.slice(0, 3).reduce((sum, channel) => sum + channel.stdev, 0) / 3
  return spread > 8 ? null : 'art area is a flat fill on screen'
}

async function openSeed(page: Page, seed: number) {
  const save = serializeLocalExpedition(
    newLocalExpedition('audit-' + seed, seed, 'cpu', 2),
  )
  await page.goto(new URL('/play/game-of-captains', base).href, {
    waitUntil: 'domcontentloaded',
    timeout: 120_000,
  })
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key!, value!),
    [SAVE_KEY, save],
  )
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 120_000 })
  await page.waitForFunction(
    () =>
      !!(document.querySelector('#__nuxt') as { __vue_app__?: unknown } | null)
        ?.__vue_app__,
    null,
    { timeout: 120_000 },
  )
  await page.locator('[data-testid=space-couch-expedition-launch]').click()
  const draft = page.locator('[data-testid^=space-couch-expedition-draft-]')
  await draft.first().waitFor({ timeout: 60_000 })
  await draft.first().click()
  const cards = page.locator('[data-testid=space-couch-expedition-destination]')
  await cards.first().waitFor({ timeout: 60_000 })
  await page.mouse.move(1, 1)
  // Let the manifests settle and every dealt painting finish loading.
  await page
    .waitForLoadState('networkidle', { timeout: 30_000 })
    .catch(() => {})
  return cards
}

mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const uncovered = new Set(destinations.map((card) => card.id))
const used = new Set<number>()
const verdicts = new Map<string, string | null>()
const pageProblems: string[] = []
try {
  let seed: number | null = REPORTED_SEED
  while (seed !== null && uncovered.size && used.size < MAX_LOADS) {
    used.add(seed)
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    })
    if (artOrigin)
      await context.route(
        (url) => ART_PATHS.test(url.pathname),
        async (route) => {
          const url = new URL(route.request().url())
          const response = await route.fetch({
            url: new URL(url.pathname + url.search, artOrigin).href,
          })
          await route.fulfill({ response })
        },
      )
    const page = await context.newPage()
    page.on('pageerror', (error) =>
      pageProblems.push('seed ' + seed + ': ' + error.message.split('\n')[0]),
    )
    page.on('response', (response) => {
      if (
        response.request().resourceType() === 'image' &&
        response.status() >= 400
      )
        pageProblems.push(
          'seed ' +
            seed +
            ': image HTTP ' +
            response.status() +
            ' ' +
            new URL(response.url()).pathname,
        )
    })
    try {
      const cards = await openSeed(page, seed)
      for (const card of await cards.all()) {
        const name = (
          await card.locator('.tour-card-name').textContent()
        )?.trim()
        const id = idByName.get(name ?? '')
        assert.ok(id, 'unknown destination on the board: ' + name)
        const problem = await paintedCard(card)
        if (!verdicts.has(id) || problem) verdicts.set(id, problem)
        uncovered.delete(id)
      }
      if (seed === REPORTED_SEED)
        await page.screenshot({ path: path.join(out, 'reported-seed.png') })
    } finally {
      await context.close()
    }
    seed = nextSeed(uncovered, used)
  }
} finally {
  await browser.close()
}

const failures = [...verdicts].filter(([, problem]) => problem)
console.log('| card | ArtImage | live board |')
console.log('| --- | --- | --- |')
for (const card of destinations) {
  const art = card.art.kind === 'existing-slot' ? card.art.artImageId : '-'
  const verdict = verdicts.has(card.id)
    ? (verdicts.get(card.id) ?? 'painted')
    : 'never dealt'
  console.log(`| ${card.id} | ${art} | ${verdict} |`)
}
console.log(
  `Space Couch live board: ${verdicts.size - failures.length}/${destinations.length} destination cards visibly painted over ${used.size} seeded loads`,
)
for (const problem of pageProblems) console.error(problem)
assert.equal(uncovered.size, 0, 'Destinations never dealt: ' + [...uncovered])
assert.equal(failures.length, 0, 'Blank Grand Tour destination cards')
assert.deepEqual(pageProblems, [], 'Live board page or image errors')
