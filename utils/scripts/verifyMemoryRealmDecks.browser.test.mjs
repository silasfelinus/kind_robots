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
const entry = [
  "import { createPinia, setActivePinia } from 'pinia'",
  "import { createApp, h } from 'vue'",
  "import Selector from '@/components/memory-dungeon/deck-selector.vue'",
  "import { useMemoryWorldStore } from '@/stores/memoryWorldStore'",
  "import { newBriarSave } from '@/utils/memoryDungeonWorld'",
  "import { realmGallery, mergeRealmUnlocks } from '@/utils/memoryDungeon/realmGallery'",
  "import { resolveMemoryDungeonDeck } from '@/stores/helpers/memoryDungeonDeckSource'",
  'const pinia = createPinia()',
  'setActivePinia(pinia)',
  'const key = "memoryDungeonBriarCampV1"',
  'if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({...newBriarSave(), wavePhase: "exploring"}))',
  'const world = useMemoryWorldStore()',
  'world.hydrate()',
  'window.__decks = {',
  '  snapshot() { return JSON.parse(JSON.stringify({ deck: world.deck, unlocked: world.unlockedRealms, ready: world.readyRealms, progress: world.state })) },',
  '  async earn(count) { const completed = Array.from({length:count},(_,i)=>"e"+String(i+1).padStart(2,"0")); world.unlockedRealms = mergeRealmUnlocks(world.unlockedRealms,completed); localStorage.setItem("memoryDungeonRealmGalleryUnlocksV1",JSON.stringify(world.unlockedRealms)); await world.checkRealmGalleryReady() },',
  '  check() { return world.checkRealmGalleryReady() },',
  '  paths(id) { return realmGallery(id).map(c=>c.artPath) },',
  '  localPaths(id) { return realmGallery(id).filter(c=>c.role!=="collaboration").map(c=>c.artPath) },',
  '  async deal() { const seen = []; const waves = []; for(const size of [6,7,8,9]) { const images = await resolveMemoryDungeonDeck(world.deck,size,0,seen); seen.push(...images); waves.push(images) } return waves },',
  '  attemptLocked(id) { world.selectDeck({family:"realm",realmId:id}) },',
  '  restart() { world.reset() },',
  '}',
  "const app = createApp({ setup: () => () => h('main', { class: 'w-full p-2' }, [h(Selector,{ selected: world.deck, matureAvailable: false, unlockedRealms: world.unlockedRealms, readyRealms: world.readyRealms, onChange: world.selectDeck })]) })",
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
      name: 'memory-realm-decks-browser',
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
        // Real deck resolver and Pinia store, isolate only unrelated account
        // and entity/gallery API services. The realm branch never calls them.
        builder.onResolve(
          {
            filter:
              /^(?:[~@]\/stores\/|\.\.?\/)(?:artStore|userStore|dreamStore|characterStore|botStore|rewardStore|scenarioStore|facetStore|utils)$/,
          },
          ({ path: name, importer }) => {
            if (
              !/memoryWorldStore\.ts$|memoryDungeonDeckSource\.ts$|deck-selector\.vue$/.test(
                importer,
              )
            )
              return
            return {
              path: name.split('/').at(-1),
              namespace: 'memory-deck-services',
            }
          },
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'memory-deck-services' },
          ({ path: name }) => {
            if (name === 'utils')
              return {
                contents:
                  'export async function performFetch(){throw Error("Unexpected API call in realm fixture")}',
                loader: 'js',
              }
            const fn = 'use' + name[0].toUpperCase() + name.slice(1)
            return {
              contents:
                'export function ' +
                fn +
                '(){return {artImages:[],isLoggedIn:false,isChild:false,showMature:false}}',
              loader: 'js',
            }
          },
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
    '@source "./components/memory-dungeon/deck-selector.vue";\n' +
    '@source inline("w-full p-2");\n' +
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
// A single-pixel fixture witnesses the requested art binding. Production image
// delivery and visual curation are separate from this isolated component test.
const fixture = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aI1sAAAAASUVORK5CYII=',
  'base64',
)
const results = []
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [844, 390],
    [1440, 900],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    let missing = null
    const observed = new Set()
    await page.route('https://memory.test/**', (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (request.resourceType() === 'document')
        return route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: html,
        })
      if (request.resourceType() === 'image') {
        observed.add(url.pathname)
        if (url.pathname === missing)
          return route.fulfill({ status: 404, body: '' })
        // Committed art exports use actual file bytes; media-hosted paths
        // use a deterministic image fixture, not a claim of live delivery.
        if (url.pathname.startsWith('/memory-dungeon/')) {
          return route.fulfill({
            status: 200,
            contentType: 'image/webp',
            body: readFileSync(path.join(root, 'public', url.pathname)),
          })
        }
        return route.fulfill({
          status: 200,
          contentType: 'image/png',
          body: fixture,
        })
      }
      return route.fulfill({ status: 404, body: '' })
    })
    try {
      const snapshot = () => page.evaluate(() => window.__decks.snapshot())
      const realm = page.getByRole('button', { name: /Realm Gallery/ })
      const select = page.getByLabel('Earned realm:')
      await page.goto('https://memory.test/')
      await page.waitForFunction(() => !!window.__decks)
      assert.equal(await realm.isDisabled(), true)
      await page.evaluate(() => window.__decks.attemptLocked(12))
      assert.equal((await snapshot()).deck.family, 'designed')
      await page.evaluate(() => window.__decks.earn(1))
      assert.equal(await realm.isEnabled(), true)
      await realm.focus()
      await realm.press('Enter')
      await select.waitFor()
      assert.equal(await select.locator('option').count(), 1)
      assert.equal(await select.inputValue(), '1')
      // A completed world must still fail closed if even one face cannot load.
      missing = (await page.evaluate(() => window.__decks.paths(2)))[31]
      await page.evaluate(() => window.__decks.earn(12))
      assert.equal((await snapshot()).unlocked.length, 12)
      assert.equal((await snapshot()).ready.length, 11)
      assert.equal(await select.locator('option[value="2"]').count(), 0)
      await page.evaluate(() => window.__decks.attemptLocked(2))
      assert.equal(await select.inputValue(), '1')
      missing = null
      await page.evaluate(() => window.__decks.check())
      assert.equal(await select.locator('option').count(), 12)
      for (const id of Array.from({ length: 12 }, (_, i) => i + 1)) {
        await select.selectOption(String(id))
        assert.equal((await snapshot()).deck.realmId, id)
        const local = await page.evaluate(
          (id) => window.__decks.localPaths(id),
          id,
        )
        const cards = await page.evaluate((id) => window.__decks.paths(id), id)
        assert.equal(cards.length, 32)
        assert.equal(local.length, 30)
        assert.ok(cards.every((p) => observed.has(p)))
        const rect = await select.boundingBox()
        assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= width + 1)
        if (width === 1440 || id === 1 || id === 12) {
          const waves = await page.evaluate(() => window.__decks.deal())
          assert.deepEqual(
            waves.map((w) => w.length),
            [6, 7, 8, 9],
          )
          assert.equal(new Set(waves.flat()).size, 30)
          assert.deepEqual(waves.flat().sort(), local.sort())
        }
      }
      await page.reload()
      await page.waitForFunction(
        () => window.__decks?.snapshot().ready.length === 12,
      )
      assert.equal(await select.inputValue(), '12')
      // New expedition retains the earned selection and deals actual realm art.
      await page.evaluate(() => window.__decks.restart())
      await page.waitForFunction(
        () => window.__decks.snapshot().progress.mapCards.length === 12,
      )
      const restarted = await snapshot()
      assert.equal(restarted.deck.realmId, 12)
      const local = await page.evaluate(() => window.__decks.localPaths(12))
      assert.ok(
        restarted.progress.mapCards.every((card) => local.includes(card.image)),
      )
      assert.deepEqual(errors, [])
      results.push({ width, height, unlocked: 12, ready: 12, passed: true })
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
mkdirSync('test-results/memory-browser', { recursive: true })
writeFileSync(
  'test-results/memory-browser/realm-decks-summary.json',
  JSON.stringify({ cases: results }, null, 2) + '\n',
)
console.log(
  'Rendered realm deck acceptance: ' +
    results.length +
    ' viewport cases passed',
)
