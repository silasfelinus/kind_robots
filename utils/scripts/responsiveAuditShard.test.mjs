// interface-vision/t-154: the daily responsive audit must finish inside its
// job budget without dropping routes, and a slow sweep must not skip the
// Slime City Clash, gallery-chrome or tablet-menu audits.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parseShard, selectShard } from './responsiveAuditShard.mjs'
import { rotationProblems } from './auditTabletRotation.mjs'
import { layoutViewportHeight, layoutViewportWidth } from '../layoutViewport.ts'

const audit = readFileSync(
  new URL('./auditResponsiveLayout.mjs', import.meta.url),
  'utf8',
)
const workflow = readFileSync(
  new URL(
    '../../.github/workflows/responsive-layout-audit.yml',
    import.meta.url,
  ),
  'utf8',
)

test('shards are disjoint and together cover every route', () => {
  const routes = Array.from({ length: 79 }, (_, i) => `/r${i}`)
  const parts = [1, 2, 3].map((index) =>
    selectShard(routes, { index, total: 3 }),
  )
  assert.deepEqual(parts.flat().sort(), [...routes].sort())
  assert.equal(new Set(parts.flat()).size, routes.length)
  for (const part of parts) assert.ok(Math.abs(part.length - 79 / 3) < 1)
  assert.deepEqual(selectShard(routes, null), routes)
})

test('shard flag parsing rejects malformed or out-of-range input', () => {
  assert.equal(parseShard(''), null)
  assert.deepEqual(parseShard('2/3'), { index: 2, total: 3 })
  for (const bad of ['0/3', '4/3', '1/0', 'two', '1-3'])
    assert.throws(() => parseShard(bad))
})

test('per-route waits are bounded instead of a 90s networkidle navigation', () => {
  assert.doesNotMatch(audit, /waitUntil: 'networkidle'/)
  assert.match(audit, /waitUntil: 'load', timeout: NAVIGATION_MS/)
  assert.match(
    audit,
    /waitForLoadState\('networkidle', \{ timeout: NETWORK_IDLE_MS \}\)/,
  )
  assert.match(audit, /const ROUTES = selectShard\(ALL_ROUTES, SHARD\)/)
  assert.match(audit, /Slowest:/)
})

test('Space Couch gets rendered 390/768/1440 responsive coverage', () => {
  assert.match(audit, /\/play\/game-of-captains,\/play\/zuzu-showdown/)
  assert.match(audit, /name: 'phone', width: 390/)
  assert.match(audit, /name: 'desktop', width: 1440/)
  assert.match(audit, /name: 'tablet-768'/)
  assert.match(audit, /const EXTRA_TABLET_ROUTES = new Set\(\[/)
  assert.match(audit, /'\/play\/game-of-captains'/)
  assert.match(
    audit,
    /ROUTES\.filter\(\(route\) => EXTRA_TABLET_ROUTES\.has\(route\)\)/,
  )
  assert.match(audit, /await page\.screenshot\(/)
})

test('workflow shards the sweep and isolates the follow-on audits', () => {
  assert.match(workflow, /shard: \[1, 2, 3, 4, 5, 6\]/)
  assert.match(workflow, /max-parallel: 3/)
  assert.match(workflow, /SHARD: \$\{\{ matrix\.shard \}\}\/6/)
  assert.match(workflow, /--shard "\$SHARD"/)
  assert.match(workflow, /fail-fast: false/)
  const controls = workflow.slice(workflow.indexOf('\n  controls:'))
  assert.ok(controls.length > 20, 'a separate controls job exists')
  assert.match(controls, /npm run audit:slime-city-clash-layout -- --base/)
  assert.match(controls, /npm run audit:gallery-chrome/)
  assert.match(controls, /npm run audit:tablet-nav/)
  assert.doesNotMatch(controls, /npm run audit:responsive/)
  for (const minutes of workflow.matchAll(/timeout-minutes: (\d+)/g))
    assert.ok(Number(minutes[1]) <= 45, 'no job leans on a longer timeout')
})

test('tablet rotation detects a stale portrait-width workspace in landscape', () => {
  const width = 1194
  const viewport = { name: 'landscape', width, height: 834 }
  const box = (gutter) => ({
    left: gutter,
    right: width - gutter,
    width: width - gutter * 2,
    top: gutter,
    bottom: viewport.height - gutter,
    height: viewport.height - gutter * 2,
  })
  const metrics = {
    viewportWidth: width,
    visualWidth: width,
    viewportHeight: viewport.height,
    visualHeight: viewport.height,
    scrollWidth: width,
    shell: box(0),
    header: box(16),
    main: box(16),
    hall: box(32),
    columns: 4,
  }
  assert.deepEqual(rotationProblems(metrics, viewport, 2), [])
  const stale = {
    ...metrics,
    shell: { ...metrics.shell, left: 0, right: 834, width: 834 },
    header: { left: 16, right: 818, width: 802 },
    main: { left: 16, right: 818, width: 802 },
    hall: { left: 32, right: 802, width: 770 },
    columns: 2,
  }
  assert.equal(rotationProblems(stale, viewport, 2).length, 5)
  assert.ok(rotationProblems(null, viewport, 2).length)
  const short = {
    ...metrics,
    shell: { ...metrics.shell, height: 600, bottom: 600 },
  }
  assert.match(rotationProblems(short, viewport, 2).join(' '), /height/)
})

test('tablet rotation checks the same WebKit tab and the live shell width', () => {
  const rotation = readFileSync(
    new URL('./auditTabletRotation.mjs', import.meta.url),
    'utf8',
  )
  const app = readFileSync(new URL('../../app.vue', import.meta.url), 'utf8')
  const css = readFileSync(
    new URL('../../assets/css/tailwind.css', import.meta.url),
    'utf8',
  )
  // Width must never come from a measured px snapshot: on a real iPad it can
  // stay at the portrait width after rotating to landscape.
  assert.match(app, /\.kr-shell \{\s*width: 100%;/)
  assert.doesNotMatch(app, /--kr-layout-width/)
  assert.doesNotMatch(css, /--kr-layout-width/)
  assert.match(app, /watchLayoutViewportHeight\(window\)/)
  assert.match(rotation, /webkit\.launch\(/)
  assert.match(rotation, /await page\.setViewportSize\(/)
  assert.match(rotation, /name: 'portrait-return'/)
  assert.match(workflow, /playwright install --with-deps chromium webkit/)
  assert.match(workflow, /node utils\/scripts\/auditTabletRotation\.mjs/)
})

test('live visual viewport repairs stale layout width without pinch shrink', () => {
  assert.equal(layoutViewportWidth(834, { width: 1194, scale: 1 }), 1194)
  assert.equal(layoutViewportWidth(1194, { width: 834, scale: 1 }), 834)
  assert.equal(layoutViewportWidth(1194, { width: 597, scale: 2 }), 1194)
  assert.equal(layoutViewportWidth(600, { width: 600, scale: 1 }), 600)
  assert.equal(layoutViewportWidth(834, null), 834)
  assert.equal(layoutViewportWidth(834, { width: 0, scale: 1 }), 834)
  assert.equal(layoutViewportWidth(0, null), 0)
})

test('live visual viewport repairs stale height without pinch shrink', () => {
  assert.equal(layoutViewportHeight(834, { height: 1194, scale: 1 }), 1194)
  assert.equal(layoutViewportHeight(1194, { height: 597, scale: 2 }), 1194)
  assert.equal(layoutViewportHeight(1194, null), 1194)
  assert.equal(layoutViewportHeight(1194, { height: 0, scale: 1 }), 1194)
  const app = readFileSync(new URL('../../app.vue', import.meta.url), 'utf8')
  assert.match(app, /height: var\(--kr-layout-height, 100dvh\)/)
})

test('Slime City bounds the centered splash and its mode tiles', () => {
  const splash = readFileSync(
    new URL('../../components/slime-city-splash.vue', import.meta.url),
    'utf8',
  )
  assert.match(splash, /grid-template-rows: minmax\(0, 1fr\) minmax\(0, 24%\);/)
  assert.match(splash, /\.scs-modes \{\s*align-self: stretch;/)
  assert.match(splash, /\.scs-head \{[^}]*justify-content: center;/)
  assert.match(splash, /\.scs-focus-toggle \{\s*position: absolute;/)
  assert.doesNotMatch(splash, /padding-top: 3\.5rem;/)
  assert.doesNotMatch(splash, /\.scs-content \{[^}]*overflow-y: auto;/)
  assert.match(splash, /Six crews\. One radioactive megacity\./)
  assert.doesNotMatch(splash, /TOXIC BY DESIGN|Seven districts/)
  // Achievements moved into Collection (Silas, 2026-12-07 PT).
  assert.doesNotMatch(splash, /scs-achievements-corner/)
  assert.doesNotMatch(splash, /Six rival crews/)
})
