import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { compileScript, compileStyle, parse } from '@vue/compiler-sfc'
import postcss from 'postcss'
import tailwindcss from '@tailwindcss/postcss'
import { chromium } from 'playwright'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const seaComponent = readFileSync(
  path.join(root, 'components/pages/memory-dungeon-sea.vue'),
  'utf8',
)
const gameComponent = readFileSync(
  path.join(root, 'components/pages/memory-dungeon.vue'),
  'utf8',
)
const dungeonComponent = readFileSync(
  path.join(root, 'components/pages/memory-dungeon-sublevel.vue'),
  'utf8',
)
assert.match(
  seaComponent,
  /sea\.active === 'e06'[\s\S]*?sea\.position === '4,6'[\s\S]*?sea\.e06Choices\['4,6'\][\s\S]*?data-testid="memory-enter-choking"[\s\S]*?@click="emit\('choking'\)"/,
  'e06 4,6 must expose a choice-gated Choking Works button',
)
assert.match(
  gameComponent,
  /@choking="\(\(chokingMode = true\), \(seaMode = false\)\)"/,
  'the sea-stage button must switch to the Choking Works stage',
)
assert.match(
  gameComponent,
  /v-else-if="chokingMode"[\s\S]*?dungeon="choking"/,
  'the Choking Works stage must use the choking dungeon store',
)
assert.match(
  dungeonComponent,
  /props\.dungeon === 'choking'[\s\S]*?useMemoryChokingWorksStore\(\)/,
  'the shared dungeon stage must bind the Choking Works store',
)
assert.match(
  dungeonComponent,
  /data-layout="console-fixed"[\s\S]*?grid-rows-\[minmax\(0,0\.8fr\)_minmax\(0,1\.2fr\)\]/,
  'the dungeon stage must retain a bounded phone layout',
)
const entry = [
  "import { createPinia, setActivePinia } from 'pinia'",
  "import { createApp, h, ref } from 'vue'",
  "import Sea from '@/components/pages/memory-dungeon-sea.vue'",
  "import Dungeon from '@/components/pages/memory-dungeon-sublevel.vue'",
  "import Header from '@/components/navigation/header-page-bar.vue'",
  "import ChoiceHand from '@/components/memory-dungeon/memory-dungeon-choice-hand.vue'",
  "import KrChoiceHand from '@/components/narrative/kr-choice-hand.vue'",
  "import { useMemoryWorldStore } from '@/stores/memoryWorldStore'",
  "import { useMemorySeaStore } from '@/stores/memorySeaStore'",
  "import { useMemoryChokingWorksStore } from '@/stores/memoryChokingWorksStore'",
  'const pinia = createPinia()',
  'setActivePinia(pinia)',
  'const world = useMemoryWorldStore()',
  "world.campaign.completed = [...new Set([...world.campaign.completed, 'e04', 'e05'])]",
  'const sea = useMemorySeaStore()',
  'sea.hydrate()',
  'const works = useMemoryChokingWorksStore()',
  'works.hydrate()',
  'window.__choking = { sea, works,',
  '  snapshot() { return { unlocked: works.unlocked, entry: works.entry, current: works.progress.current, visited: [...works.progress.visited], order: [...works.progress.order], decisions: { ...works.progress.decisions }, seaChoice: sea.e06Choices["4,6"] || null } },',
  '  approach() { sea.select("e06"); for (const key of ["2,1", "3,1", "4,1", "4,2", "4,3", "4,4", "4,5", "4,6"]) sea.travel(key); return { position: sea.position, choice: sea.e06Choices["4,6"] || null, unlocked: works.unlocked } },',
  '  seaChoiceId() { return sea.current.choices[0].id },',
  '  dungeonChoiceId() { return works.hand.find((item) => !item.disabled)?.id ?? null },',
  '  exitId() { return works.exits[0] ?? null },',
  '}',
  'const choking = ref(false)',
  "const app = createApp({ setup: () => () => h('div', { class: 'flex h-full min-h-0 flex-col' }, [h('header', { id: 'kr-header-page-bar', class: 'flex min-w-0 shrink-0 [container-type:inline-size]' }), h('main', { class: 'min-h-0 flex-1 overflow-hidden' }, [choking.value ? h(Dungeon, { dungeon: 'choking', onLeave: () => choking.value = false }) : h(Sea, { onChoking: () => choking.value = true })])]) })",
  "app.component('HeaderPageBar', Header)",
  "app.component('MemoryDungeonChoiceHand', ChoiceHand)",
  "app.component('KrChoiceHand', KrChoiceHand)",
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
      name: 'memory-choking-browser',
      setup(builder) {
        builder.onLoad(
          { filter: /\.vue$/, namespace: 'file' },
          ({ path: filename }) => {
            const source = readFileSync(filename, 'utf8')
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
        // Isolate account/navigation services and the unrelated Chronicle modal.
        // The sea, dungeon, header teleport and choice cards are real SFCs.
        builder.onResolve(
          {
            filter:
              /^(~\/components\/memory-dungeon\/chronicle-trigger\.vue|@\/stores\/navStore)$/,
          },
          ({ path: name }) => ({ path: name, namespace: 'memory-ui-stub' }),
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'memory-ui-stub' },
          ({ path: name }) => ({
            contents: name.endsWith('navStore')
              ? 'export function useNavStore() { return { registerPageBar: () => 1, releasePageBar: () => {} } }'
              : 'export default { render: () => null }',
            loader: 'ts',
          }),
        )
        builder.onResolve(
          { filter: /^\.\/(userStore|helpers\/memoryDungeonDeckSource)$/ },
          ({ path: name, importer }) => {
            if (!importer.endsWith('/stores/memoryWorldStore.ts')) return
            return { path: name, namespace: 'memory-stub' }
          },
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'memory-stub' },
          ({ path: name }) => ({
            contents:
              name === './userStore'
                ? 'export function useUserStore() { return { isLoggedIn: false, isChild: false, showMature: false } }'
                : 'export async function resolveMemoryDungeonDeck(_deck, count) { return Array.from({ length: count }, (_, i) => "/test-picture-" + i + ".webp") }',
            loader: 'ts',
            resolveDir: root,
          }),
        )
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
    '@source "./components/pages/memory-dungeon-sea.vue";\n' +
    '@source "./components/pages/memory-dungeon-sublevel.vue";\n' +
    '@source "./components/navigation/header-page-bar.vue";\n' +
    '@source "./components/memory-dungeon/memory-dungeon-choice-hand.vue";\n' +
    '@source "./components/narrative/kr-choice-hand.vue";\n' +
    '@source inline("flex h-full min-h-0 flex-col min-w-0 shrink-0 flex-1 overflow-hidden [container-type:inline-size]");\n' +
    '@plugin "daisyui";\n',
  { from: path.join(root, 'memory-browser.css') },
)
const html =
  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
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
const results = []
try {
  for (const width of [390, 820, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('https://memory.test/**', (route) =>
      route.request().resourceType() === 'document'
        ? route.fulfill({ status: 200, contentType: 'text/html', body: html })
        : route.fulfill({ status: 404, body: '' }),
    )
    try {
      await page.goto('https://memory.test/')
      await page.waitForFunction(() => Boolean(window.__choking))
      assert.equal(
        await page.evaluate(() => window.__choking.works.unlocked),
        false,
      )
      const gated = await page.evaluate(() => window.__choking.approach())
      assert.equal(gated.position, '4,6')
      assert.equal(
        gated.choice,
        null,
        width + 'px: entrance needs a resolved choice',
      )
      assert.equal(
        gated.unlocked,
        false,
        width + 'px: arrival cannot unlock dungeon',
      )
      const entrance = page.getByTestId('memory-enter-choking')
      assert.equal(await entrance.count(), 0)
      const seaChoice = await page.evaluate(() =>
        window.__choking.seaChoiceId(),
      )
      // Arrival re-deals the hand: wait for the outgoing card's leave
      // transition so the choice id resolves to the newly dealt card only.
      await page.waitForFunction(
        (id) => document.querySelectorAll(`[data-testid="${id}"]`).length === 1,
        'memory-sea-choice-' + seaChoice,
      )
      await page.getByTestId('memory-sea-choice-' + seaChoice).click()
      await entrance.waitFor({ state: 'visible' })
      assert.equal(
        await page.evaluate(() => window.__choking.works.unlocked),
        true,
      )
      await entrance.click()
      const stage = page.getByTestId('memory-sublevel')
      await stage.waitFor({ state: 'visible' })
      assert.equal(await page.getByTestId('memory-sublevel-locked').count(), 0)
      const before = await page.evaluate(() => window.__choking.snapshot())
      assert.ok(before.seaChoice)
      const choice = await page.evaluate(() =>
        window.__choking.dungeonChoiceId(),
      )
      assert.ok(choice, 'the entrance has an actionable choice')
      await page.getByTestId('memory-sublevel-choice-' + choice).click()
      await page.getByTestId('memory-sublevel-consequence').waitFor()
      const exit = await page.evaluate(() => window.__choking.exitId())
      assert.ok(exit, 'the entrance has a reachable exit')
      await page.getByTestId('memory-sublevel-room-' + exit).click()
      const saved = await page.evaluate(() => window.__choking.snapshot())
      assert.notEqual(saved.current, before.current)
      assert.ok(saved.visited.length > before.visited.length)
      const geometry = await stage.evaluate((el) => {
        const bounds = el.getBoundingClientRect()
        const tiles = [
          ...el.querySelectorAll('[data-testid^="memory-sublevel-room-"]'),
        ]
        return {
          width: bounds.width,
          height: bounds.height,
          horizontalOverflow: el.scrollWidth - el.clientWidth,
          tiles: tiles.length,
          contained: tiles.every((tile) => {
            const rect = tile.getBoundingClientRect()
            return (
              rect.width > 0 &&
              rect.height > 0 &&
              rect.left >= bounds.left - 1 &&
              rect.right <= bounds.right + 1 &&
              rect.top >= bounds.top - 1 &&
              rect.bottom <= bounds.bottom + 1
            )
          }),
        }
      })
      assert.ok(geometry.width > 0 && geometry.width <= width)
      assert.ok(geometry.height > 0 && geometry.height <= 900)
      assert.ok(geometry.horizontalOverflow <= 1)
      assert.equal(geometry.tiles, 36)
      assert.equal(geometry.contained, true)
      await page.reload()
      await page.waitForFunction(() => Boolean(window.__choking))
      // Reload the real stores, then re-enter through the same rendered button.
      await entrance.click()
      await stage.waitFor({ state: 'visible' })
      const restored = await page.evaluate(() => window.__choking.snapshot())
      assert.deepEqual(
        restored,
        saved,
        width + 'px: restore room, choices, flags and entry',
      )
      assert.deepEqual(errors, [], width + 'px: no uncaught browser errors')
      results.push({ width, passed: true, room: restored.current, geometry })
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
mkdirSync('test-results/memory-browser', { recursive: true })
writeFileSync(
  'test-results/memory-browser/choking-summary.json',
  JSON.stringify({ cases: results }, null, 2) + '\n',
)
console.log(
  'Choking Works Chromium save/restore: ' +
    results.length +
    ' viewport cases passed',
)
