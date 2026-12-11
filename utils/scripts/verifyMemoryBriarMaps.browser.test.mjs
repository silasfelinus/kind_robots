import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { compileScript, compileStyle, parse } from '@vue/compiler-sfc'
import postcss from 'postcss'
import tailwindcss from '@tailwindcss/postcss'
import { chromium } from 'playwright'

// Arcade t-164 (kind_robots#4062): the three Briar eight-by-eight maps and
// every Memory Dungeon match grid rendered as real SFCs in Chromium across
// phone, tablet, desktop, rotated landscape and an emulated 200% browser zoom.
// Maps stay square with >= 44 CSS px squares and pan inside a bounded
// viewport; match grids size to their own pane, independent of the map.
// Headless emulation is not a physical-device or real browser-zoom claim.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const entry = [
  "import { createPinia, setActivePinia } from 'pinia'",
  "import { createApp, h } from 'vue'",
  "import Overworld from '@/components/pages/memory-dungeon-overworld.vue'",
  "import Collision from '@/components/pages/memory-dungeon-briar-collision.vue'",
  "import Header from '@/components/navigation/header-page-bar.vue'",
  "import ChoiceHand from '@/components/memory-dungeon/memory-dungeon-choice-hand.vue'",
  "import KrChoiceHand from '@/components/narrative/kr-choice-hand.vue'",
  "import Settings from '@/components/memory-dungeon/memory-dungeon-stage-settings.vue'",
  "import ActionBeacon from '@/components/memory-dungeon/action-beacon.vue'",
  "import { useMemoryWorldStore } from '@/stores/memoryWorldStore'",
  "import { useMemoryBriarCollisionStore } from '@/stores/memoryBriarCollisionStore'",
  "import { newBriarSave, BRIAR_TILES } from '@/utils/memoryDungeonWorld'",
  "import { newDarkBriarProgress, DARK_BRIAR_WAVES, DARK_BRIAR_KEYS } from '@/utils/memoryDungeon/darkBriar'",
  "import { BRIAR_REVEAL_WAVES, createBriarWaveCards } from '@/utils/memoryDungeonWaves'",
  "import { startCombatRoom, combatRoomPairs } from '@/utils/memoryDungeon/rooms'",
  "import { completeMemoryExperience, rememberMemoryWish, chooseMemoryPairEnding, chooseMemoryScyllaDeparture, commitToMemoryFinale } from '@/utils/memoryDungeon/reimaginerCampaign'",
  'const pinia = createPinia()',
  'setActivePinia(pinia)',
  'const view = new URLSearchParams(location.search).get("view")',
  'const world = useMemoryWorldStore()',
  'world.hydrate()',
  'const pictures = Array.from({ length: 12 }, (_, i) => "/memory-picture-" + i + ".webp")',
  'const all = BRIAR_TILES.map((t) => t.key)',
  'const explored = { ...newBriarSave(), prologueChoice: "anchor", wavePhase: "exploring", waveIndex: 3, revealed: all, visited: ["2,4"], status: "Fixture: every Briar square charted." }',
  'if (view === "briar") world.state = explored',
  'if (view === "briar-match") world.state = { ...newBriarSave(), prologueChoice: "anchor", mapCards: createBriarWaveCards(BRIAR_REVEAL_WAVES[0], pictures.slice(0, 6), () => 0.5), mapDeckSignature: JSON.stringify(world.deck) }',
  'if (view === "vault") world.state = { ...explored, room: "memory", roomId: "vault-1", cards: pictures.slice(0, 3).flatMap((image, pairId) => [0, 1].map((n) => ({ id: pairId * 2 + n, pairId, image, flipped: false, matched: false }))) }',
  'if (view === "combat") world.state = { ...explored, room: "memory", roomId: "twinned-guard", combat: startCombatRoom("twinned-guard", 42, pictures.slice(0, combatRoomPairs("twinned-guard"))) }',
  'if (view === "dark" || view === "dark-match") {',
  '  world.campaign = completeMemoryExperience(world.campaign, "e01")',
  '  world.activeReality = "e02"',
  '  const dark = newDarkBriarProgress()',
  '  if (view === "dark") Object.assign(dark, { phase: "exploring", waveIndex: 3, revealed: [...DARK_BRIAR_KEYS], visited: [dark.player] })',
  '  else Object.assign(dark, { mapCards: createBriarWaveCards(DARK_BRIAR_WAVES[0], pictures.slice(0, 8), () => 0.5), seenImages: pictures.slice(0, 8) })',
  '  world.dark = dark',
  '}',
  'if (view === "collision") {',
  '  let c = completeMemoryExperience(world.campaign, "e01")',
  '  c = completeMemoryExperience(c, "e02")',
  '  c = rememberMemoryWish(c, "morrow-magic-attempt")',
  '  c = completeMemoryExperience(c, "e03")',
  '  c = chooseMemoryPairEnding(c, "e04", "seal-the-tide-gate")',
  '  c = completeMemoryExperience(c, "e04")',
  '  c = rememberMemoryWish(c, "scylla-home-wish")',
  '  c = chooseMemoryScyllaDeparture(c, "stay")',
  '  c = completeMemoryExperience(c, "e05")',
  '  c = rememberMemoryWish(c, "char-possible-future")',
  '  c = chooseMemoryPairEnding(c, "e06", "protect-private-memory")',
  '  c = completeMemoryExperience(c, "e06")',
  '  c = completeMemoryExperience(c, "e07")',
  '  c = chooseMemoryPairEnding(c, "e08", "unbar-all-doors")',
  '  c = completeMemoryExperience(c, "e08")',
  '  world.campaign = commitToMemoryFinale(c)',
  '}',
  'const collision = useMemoryBriarCollisionStore()',
  'window.__briar = {',
  '  player() { return view === "collision" ? collision.position : view.startsWith("dark") ? world.dark.player : world.state.player },',
  '  reachable() { return collision.tiles.filter((t) => t.reachable && !t.current).map((t) => t.key) },',
  '}',
  "const app = createApp({ setup: () => () => h('div', { class: 'flex h-full min-h-0 flex-col' }, [h('header', { id: 'kr-header-page-bar', class: 'flex min-w-0 shrink-0 [container-type:inline-size]' }), h('main', { class: 'min-h-0 flex-1 overflow-hidden' }, [view === 'collision' ? h(Collision) : h(Overworld)])]) })",
  "app.component('HeaderPageBar', Header)",
  "app.component('MemoryDungeonChoiceHand', ChoiceHand)",
  "app.component('KrChoiceHand', KrChoiceHand)",
  "app.component('MemoryDungeonStageSettings', Settings)",
  "app.component('MemoryDungeonActionBeacon', ActionBeacon)",
  "app.component('MemoryDungeonHouseMapArt', { render: () => null })",
  "app.component('ClientOnly', { setup: (_props, { slots }) => () => slots.default?.() })",
  "app.use(pinia).mount('#app')",
].join('\n')

const scopedStyles = []
const bundle = await build({
  stdin: { contents: entry, resolveDir: root, loader: 'ts' },
  bundle: true,
  write: false,
  format: 'iife',
  define: {
    'import.meta.client': 'true',
    'import.meta.server': 'false',
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [
    {
      name: 'memory-briar-maps-browser',
      setup(builder) {
        builder.onLoad(
          { filter: /\.vue$/, namespace: 'file' },
          ({ path: filename }) => {
            let source = readFileSync(filename, 'utf8')
            // Template-only SFCs (the action beacon) compile as empty setup.
            if (!/<script[\s>]/.test(source))
              source +=
                '\n<script setup lang="ts">\nconst __templateOnly = true\n</script>\n'
            const { descriptor, errors } = parse(source, { filename })
            assert.deepEqual(errors, [])
            const id = 'data-v-' + scopedStyles.length
            const script = compileScript(descriptor, {
              id,
              inlineTemplate: true,
              genDefaultAs: '__sfc__',
            })
            for (const style of descriptor.styles) {
              const compiled = compileStyle({
                source: style.content,
                filename,
                id,
                scoped: style.scoped,
              })
              assert.deepEqual(compiled.errors, [])
              scopedStyles.push(compiled.code)
            }
            return {
              contents:
                script.content +
                '\n__sfc__.__scopeId = ' +
                JSON.stringify(id) +
                '\nexport default __sfc__',
              loader: 'ts',
              resolveDir: path.dirname(filename),
            }
          },
        )
        // Account, navigation and site-achievement services and the Chronicle
        // modal are isolated;
        // maps, match grids, the combat board and choice cards are real SFCs.
        builder.onResolve(
          {
            filter:
              /^(~\/components\/(?:memory-dungeon\/(?:chronicle-trigger|deck-selector)|saves\/kr-save-panel|achievements\/game-achievement-strip)\.vue|(?:[@~]\/stores\/|\.\/)(?:navStore|achievementStore|userStore))$/,
          },
          ({ path: name }) => ({ path: name, namespace: 'memory-ui-stub' }),
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'memory-ui-stub' },
          ({ path: name }) => ({
            contents: name.endsWith('navStore')
              ? 'export function useNavStore() { return { registerPageBar: () => 1, releasePageBar: () => {} } }'
              : name.endsWith('achievementStore')
                ? 'export function useAchievementStore() { return { rewardAchievementByCode: async () => {} } }'
                : name.endsWith('userStore')
                  ? 'export function useUserStore() { return { isLoggedIn: false, isChild: false, showMature: false, user: null } }'
                  : 'export default { render: () => null }',
            loader: 'ts',
          }),
        )
        builder.onResolve(
          { filter: /^\.\/helpers\/memoryDungeonDeckSource$/ },
          ({ path: name, importer }) => {
            if (!importer.includes('/stores/')) return
            return { path: name, namespace: 'memory-deck-stub' }
          },
        )
        builder.onLoad({ filter: /.*/, namespace: 'memory-deck-stub' }, () => ({
          contents:
            'export async function resolveMemoryDungeonDeck(_deck, count) { return Array.from({ length: count }, (_, i) => "/test-picture-" + i + ".webp") }',
          loader: 'ts',
          resolveDir: root,
        }))
        builder.onResolve(
          { filter: /^[@~]\// },
          ({ path: name, kind, importer }) =>
            builder.resolve('./' + name.slice(2), {
              resolveDir: root,
              kind,
              importer,
            }),
        )
      },
    },
  ],
  logLevel: 'error',
})
const css = await postcss([tailwindcss()]).process(
  '@import "tailwindcss" source(none);\n' +
    '@source "./components/memory-dungeon";\n' +
    '@source "./components/pages/memory-dungeon-overworld.vue";\n' +
    '@source "./components/pages/memory-dungeon-briar-collision.vue";\n' +
    '@source "./components/navigation/header-page-bar.vue";\n' +
    '@source "./components/narrative/kr-choice-hand.vue";\n' +
    '@source inline("flex h-full min-h-0 flex-col min-w-0 shrink-0 flex-1 overflow-hidden [container-type:inline-size]");\n' +
    '@plugin "daisyui";\n',
  { from: path.join(root, 'memory-browser.css') },
)
// The shared pane primitives come from the app stylesheet's components layer.
const panes =
  '@layer components{.kr-panes{display:grid;min-height:0;flex:1 1 0%;gap:1rem;overflow:hidden}' +
  '.kr-pane-scroll{min-height:0;flex:1 1 0%;overflow-y:auto;overscroll-behavior:contain}}'
const html =
  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
  panes +
  css.css +
  readFileSync(path.join(root, 'assets/css/memory-dungeon.css'), 'utf8') +
  scopedStyles.join('\n') +
  'html,body,#app{width:100%;height:100%;margin:0;overflow:hidden}' +
  '</style></head><body><div id="app"></div><script>' +
  bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
  '</script></body></html>'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
const fixture = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aI1sAAAAASUVORK5CYII=',
  'base64',
)

// 200% browser zoom on a 1440x900 window is emulated honestly as what the page
// sees under that zoom: a 720x450 CSS-pixel layout viewport rendered at twice
// the device pixel ratio (1440x900 physical pixels). Chromium headless has no
// zoom UI; this is the layout the zoomed page lays out against.
const profiles = [
  ...[
    [360, 640],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1440, 900],
  ].flatMap(([width, height]) =>
    [1, 2, 3].map((dpr) => ({
      name: `${width}x${height}`,
      width,
      height,
      dpr,
    })),
  ),
  { name: '667x375', width: 667, height: 375, dpr: 2 },
  { name: '1024x768', width: 1024, height: 768, dpr: 2 },
  { name: '1920x1080', width: 1920, height: 1080, dpr: 3 },
  { name: 'zoom200-1440x900', width: 720, height: 450, dpr: 2, zoom: 2 },
]
const maps = {
  briar: {
    viewport: 'memory-world-map-viewport',
    map: 'Briar map squares. Arrow keys move focus; Enter activates.',
    tile: (key) => `[data-memory-cell="${key}"]`,
    step: '3,4',
  },
  dark: {
    viewport: 'memory-dark-briar-map-viewport',
    map: 'Mirrored eight by eight Briar map',
    tile: (key) => `[data-memory-cell="${key}"]`,
    step: '3,4',
  },
  collision: {
    viewport: 'memory-briar-collision-map-viewport',
    map: 'Move one adjacent square to explore the collision',
    tile: (key) => `[data-testid="memory-briar-collision-tile-${key}"]`,
  },
}
const grids = {
  'briar-match': {
    cells: 'Briar map squares. Arrow keys move focus; Enter activates.',
    count: 12,
  },
  'dark-match': {
    cells: 'Sixteen memory pictures in the current Dark Briar reveal round',
    count: 16,
  },
  vault: { cells: '[data-testid="memory-vault-grid"]', count: 6 },
  combat: { cells: '[role="grid"]', count: 24 },
}
const results = []
const shots = 'test-results/memory-browser/briar'
mkdirSync(shots, { recursive: true })
try {
  // BRIAR_PROFILE=zoom200 (any substring) reruns one slice locally.
  for (const profile of profiles.filter((p) =>
    p.name.includes(process.env.BRIAR_PROFILE ?? ''),
  )) {
    const { width, height, dpr } = profile
    for (const view of [...Object.keys(maps), ...Object.keys(grids)]) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: dpr,
        hasTouch: width < 1024 && !profile.zoom,
        reducedMotion: 'reduce',
      })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push('console: ' + msg.text())
      })
      await page.route('https://memory.test/**', (route) => {
        const request = route.request()
        if (request.resourceType() === 'document')
          return route.fulfill({
            status: 200,
            contentType: 'text/html',
            body: html,
          })
        if (request.resourceType() === 'image')
          return route.fulfill({
            status: 200,
            contentType: 'image/png',
            body: fixture,
          })
        return route.fulfill({ status: 404, body: '' })
      })
      const label = `${view} ${profile.name} dpr${dpr}`
      try {
        await page.goto('https://memory.test/?view=' + view)
        await page.waitForFunction(() => !!window.__briar)
        assert.equal(
          await page.evaluate(() => window.devicePixelRatio),
          dpr,
          label,
        )
        const inside = (box, clip, slack = 1) =>
          box &&
          clip &&
          box.x >= clip.x - slack &&
          box.y >= clip.y - slack &&
          box.x + box.width <= clip.x + clip.width + slack &&
          box.y + box.height <= clip.y + clip.height + slack
        const screen = { x: 0, y: 0, width, height }
        const noDocumentScroll = async () => {
          const doc = await page.evaluate(() => ({
            sw: document.documentElement.scrollWidth,
            sh: document.documentElement.scrollHeight,
            x: window.scrollX,
            y: window.scrollY,
          }))
          assert.deepEqual(
            doc,
            { sw: width, sh: height, x: 0, y: 0 },
            label + ' document never scrolls',
          )
        }
        let geometry
        if (maps[view]) {
          const spec = maps[view]
          const viewport = page.getByTestId(spec.viewport)
          await viewport.waitFor()
          const map = page.getByRole('group', { name: spec.map, exact: true })
          const clip = await viewport.boundingBox()
          assert.ok(inside(clip, screen), label + ' map viewport on screen')
          geometry = await map.evaluate((el) => {
            const r = el.getBoundingClientRect()
            const style = getComputedStyle(el)
            const cells = Array.from(el.children).filter(
              (c) => c.getBoundingClientRect().width > 0,
            )
            const sizes = cells.map((c) => c.getBoundingClientRect())
            return {
              width: r.width,
              height: r.height,
              cols: style.gridTemplateColumns.split(' ').length,
              rows: style.gridTemplateRows.split(' ').length,
              cells: cells.length,
              minWidth: Math.min(...sizes.map((s) => s.width)),
              minHeight: Math.min(...sizes.map((s) => s.height)),
            }
          })
          assert.equal(geometry.cols, 8, label)
          assert.equal(geometry.rows, 8, label)
          assert.equal(geometry.cells, 64, label)
          assert.ok(
            Math.abs(geometry.width - geometry.height) < 1,
            label + ' square ' + JSON.stringify(geometry),
          )
          assert.ok(
            geometry.minWidth >= 44 && geometry.minHeight >= 44,
            label + ' 44px squares ' + JSON.stringify(geometry),
          )
          // Every corner, including the far 8,8 square, pans into the bounded
          // viewport without moving the document.
          for (const key of ['1,1', '8,1', '1,8', '8,8']) {
            const cell = page.locator(spec.tile(key)).first()
            await cell.scrollIntoViewIfNeeded()
            assert.ok(
              inside(await cell.boundingBox(), clip),
              label + ' reaches ' + key,
            )
            await noDocumentScroll()
          }
          await viewport.evaluate((el) => el.scrollTo(0, 0))
          // Keyboard progress: a neighbouring square is focused and entered.
          const before = await page.evaluate(() => window.__briar.player())
          const step =
            spec.step ??
            (await page.evaluate(() => window.__briar.reachable()))[0]
          assert.ok(step, label + ' has a reachable square')
          const target = page.locator(spec.tile(step)).first()
          assert.equal(await target.isEnabled(), true, label + ' ' + step)
          await target.focus()
          await page.keyboard.press('Enter')
          await page.waitForFunction(
            (key) => window.__briar.player() === key,
            step,
          )
          assert.notEqual(before, step)
          await noDocumentScroll()
        } else {
          const spec = grids[view]
          const grid = spec.cells.startsWith('[')
            ? page.locator(spec.cells)
            : page.getByRole('group', { name: spec.cells, exact: true })
          await grid.waitFor()
          const cards = grid.locator('button')
          for (let tries = 0; (await cards.count()) < spec.count; tries += 1) {
            assert.ok(tries < 50, label + ' cards rendered')
            await page.waitForTimeout(100)
          }
          await grid.evaluate((el) => el.setAttribute('data-match-grid', ''))
          const boxes = []
          for (let i = 0; i < (await cards.count()); i += 1) {
            const box = await cards.nth(i).boundingBox()
            if (box && box.width > 0) boxes.push(box)
          }
          assert.ok(boxes.length >= spec.count, label + ' ' + boxes.length)
          const pane =
            view === 'briar-match'
              ? await page
                  .getByTestId('memory-world-map-viewport')
                  .boundingBox()
              : screen
          // Map-matching cards are the map's squares and pan with it; the
          // independent grids must show every card on screen at once.
          for (const box of boxes) {
            if (view !== 'briar-match')
              assert.ok(inside(box, screen), label + ' card visible')
            assert.ok(
              box.width >= 44 && box.height >= 44,
              label + ' 44px card ' + JSON.stringify(box),
            )
          }
          // No card overlaps any other control on the stage.
          const controls = await page.evaluate(() =>
            Array.from(document.querySelectorAll('button, [role="button"]'))
              .filter(
                (el) =>
                  !el.closest('[data-match-grid]') &&
                  el.getBoundingClientRect().width > 0,
              )
              .map((el) => {
                const r = el.getBoundingClientRect()
                return { x: r.x, y: r.y, width: r.width, height: r.height }
              }),
          )
          const overlaps = (a, b) =>
            a.x < b.x + b.width - 1 &&
            b.x < a.x + a.width - 1 &&
            a.y < b.y + b.height - 1 &&
            b.y < a.y + a.height - 1
          const clipped = boxes.filter((box) => inside(box, pane, 1))
          for (const box of clipped)
            for (const control of controls)
              assert.ok(
                !overlaps(box, control),
                label +
                  ' card overlaps control ' +
                  JSON.stringify({ box, control }),
              )
          geometry = {
            cards: boxes.length,
            minWidth: Math.min(...boxes.map((b) => b.width)),
            minHeight: Math.min(...boxes.map((b) => b.height)),
          }
          // One real turn: the first card flips by keyboard.
          const first = cards.first()
          await first.scrollIntoViewIfNeeded()
          await first.focus()
          await page.keyboard.press('Enter')
          await noDocumentScroll()
        }
        await noDocumentScroll()
        await page.screenshot({
          path: `${shots}/${view}-${profile.name}-dpr${dpr}.png`,
        })
        assert.deepEqual(errors, [], label)
        results.push({ view, ...profile, geometry, passed: true })
      } catch (error) {
        console.error(label, errors)
        await page
          .screenshot({
            path: `${shots}/FAILED-${view}-${profile.name}-dpr${dpr}.png`,
          })
          .catch(() => {})
        throw error
      } finally {
        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}
writeFileSync(
  'test-results/memory-browser/briar-maps-summary.json',
  JSON.stringify({ cases: results }, null, 2) + '\n',
)
console.log(
  'Rendered Briar maps and match grids: ' + results.length + ' cases passed',
)
