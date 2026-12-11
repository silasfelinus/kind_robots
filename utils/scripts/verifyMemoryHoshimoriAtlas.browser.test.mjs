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
  "import { createApp, h, ref } from 'vue'",
  "import Warm from '@/components/pages/memory-dungeon-hoshimori.vue'",
  "import Night from '@/components/pages/memory-dungeon-hoshimori-night.vue'",
  "import Dungeon from '@/components/pages/memory-dungeon-sublevel.vue'",
  "import Header from '@/components/navigation/header-page-bar.vue'",
  "import ChoiceHand from '@/components/memory-dungeon/memory-dungeon-choice-hand.vue'",
  "import KrChoiceHand from '@/components/narrative/kr-choice-hand.vue'",
  "import Settings from '@/components/memory-dungeon/memory-dungeon-stage-settings.vue'",
  "import { useMemoryWorldStore } from '@/stores/memoryWorldStore'",
  "import { useMemoryHoshimoriStore } from '@/stores/memoryHoshimoriStore'",
  "import { useMemoryHoshimoriNightStore } from '@/stores/memoryHoshimoriNightStore'",
  "import { useMemoryFurnaceOfNamesStore } from '@/stores/memoryFurnaceOfNamesStore'",
  "import { HOSHIMORI_ATLAS_ART } from '@/utils/memoryDungeon/hoshimoriAtlas'",
  'const pinia = createPinia()',
  'setActivePinia(pinia)',
  'const world = useMemoryWorldStore()',
  'world.hydrate()',
  'const warm = useMemoryHoshimoriStore()',
  'const night = useMemoryHoshimoriNightStore()',
  'const furnace = useMemoryFurnaceOfNamesStore()',
  'warm.hydrate(); night.hydrate()',
  'const isNight = new URLSearchParams(location.search).get("world") === "night"',
  'const inFurnace = ref(false)',
  'window.__atlas = {',
  '  art: HOSHIMORI_ATLAS_ART,',
  '  snapshot() { return JSON.parse(JSON.stringify(isNight ? night.progress : warm.progress)) },',
  '  available() { const store = isNight ? night : warm; return Array.from({length:64},(_,i)=>String(i%8+1)+","+String(Math.floor(i/8)+1)).filter(k=>store.canMove(k)) },',
  '  nightChoice() { return night.hand[0]?.id },',
  '  dungeonChoice() { return furnace.hand.find(c=>!c.disabled)?.id },',
  '  exit() { return furnace.exits[0] },',
  '  furnaceSnapshot() { return JSON.parse(JSON.stringify(furnace.progress)) },',
  '}',
  "const app = createApp({ setup: () => () => h('div', { class: 'flex h-full min-h-0 flex-col' }, [h('header', { id: 'kr-header-page-bar', class: 'flex min-w-0 shrink-0 [container-type:inline-size]' }), h('main', { class: 'min-h-0 flex-1 overflow-hidden' }, [inFurnace.value ? h(Dungeon,{dungeon:'furnace',onLeave:()=>inFurnace.value=false}) : isNight ? h(Night,{onFurnace:()=>inFurnace.value=true}) : h(Warm)])]) })",
  "app.component('HeaderPageBar', Header)",
  "app.component('MemoryDungeonChoiceHand', ChoiceHand)",
  "app.component('KrChoiceHand', KrChoiceHand)",
  "app.component('MemoryDungeonStageSettings', Settings)",
  "app.component('MemoryDungeonEarthChronicle', { render:()=>null })",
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
      name: 'memory-hoshimori-atlas-browser',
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
        // Isolate account/navigation services (including the account save
        // panel) and the unrelated Chronicle modal. The sea, dungeon, header
        // teleport and choice cards are real SFCs.
        builder.onResolve(
          {
            filter:
              /^(~\/components\/(?:memory-dungeon\/chronicle-trigger|saves\/kr-save-panel)\.vue|@\/stores\/navStore)$/,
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
    '@source "./components/pages/memory-dungeon-hoshimori.vue";\n' +
    '@source "./components/pages/memory-dungeon-hoshimori-night.vue";\n' +
    '@source "./components/memory-dungeon/memory-dungeon-stage-settings.vue";\n' +
    '@source "./components/memory-dungeon/display-settings.vue";\n' +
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
const fixture = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aI1sAAAAASUVORK5CYII=',
  'base64',
)
const results = []
mkdirSync('test-results/memory-browser', { recursive: true })
try {
  for (const [width, height, dpr, zoom = ''] of [
    [360, 640, 1],
    [390, 844, 3],
    [768, 1024, 2],
    [844, 390, 3],
    [1024, 768, 2],
    [1440, 900, 1],
    [1920, 1080, 3],
    [2560, 1440, 2],
    // A 1440x900 window at 200% browser zoom, emulated as the 720x450 CSS
    // layout it produces at twice the device pixel ratio.
    [720, 450, 2, '-zoom200-of-1440x900'],
  ]) {
    for (const world of ['warm', 'night']) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: dpr,
        hasTouch: width < 1024,
        reducedMotion: 'reduce',
      })
      const page = await context.newPage()
      const errors = []
      const seen = new Set()
      page.on('pageerror', (error) => errors.push(error.message))
      await page.route('https://memory.test/**', (route) => {
        const request = route.request()
        if (request.resourceType() === 'document')
          return route.fulfill({
            status: 200,
            contentType: 'text/html',
            body: html,
          })
        if (request.resourceType() === 'image') {
          const pathname = new URL(request.url()).pathname
          seen.add(pathname)
          // Deliberately break the decorative night map; gameplay must remain usable.
          if (pathname.endsWith('/night-overworld-map.webp'))
            return route.fulfill({ status: 404, body: '' })
          return route.fulfill({
            status: 200,
            contentType: 'image/png',
            body: fixture,
          })
        }
        return route.fulfill({ status: 404, body: '' })
      })
      try {
        await page.goto('https://memory.test/?world=' + world)
        await page.waitForFunction(() => !!window.__atlas)
        const snapshot = () => page.evaluate(() => window.__atlas.snapshot())
        const map = page.getByRole('group', {
          name:
            world === 'warm'
              ? 'Hoshimori eight by eight exploration map'
              : 'Hoshimori night exploration map',
        })
        const tile = (key) => page.getByTestId('memory-hoshimori-map-' + key)
        const bounded = async (locator) => {
          const result = await locator.evaluate((el) => {
            const r = el.getBoundingClientRect()
            return {
              x: r.x,
              y: r.y,
              right: r.right,
              bottom: r.bottom,
              width: r.width,
              height: r.height,
              cols: getComputedStyle(el).gridTemplateColumns.split(' ').length,
              rows: getComputedStyle(el).gridTemplateRows.split(' ').length,
            }
          })
          assert.ok(
            result.width > 0 &&
              result.height > 0 &&
              result.x >= -1 &&
              result.y >= -1 &&
              result.right <= width + 1 &&
              result.bottom <= height + 1,
            JSON.stringify(result),
          )
          return result
        }
        const choose = async (prefix, id) => {
          const locator = page.getByTestId(prefix + id)
          await page.waitForFunction(
            (id) =>
              document.querySelectorAll('[data-testid="' + id + '"]').length ===
              1,
            prefix + id,
          )
          await locator.click()
        }
        assert.equal(await map.getByRole('button').count(), 64)
        const viewport = page.getByTestId('memory-hoshimori-map-viewport')
        await bounded(viewport)
        const geometry = await map.evaluate((el) => {
          const r = el.getBoundingClientRect()
          const first = el.querySelector('button').getBoundingClientRect()
          const style = getComputedStyle(el)
          return {
            width: r.width,
            height: r.height,
            cols: style.gridTemplateColumns.split(' ').length,
            rows: style.gridTemplateRows.split(' ').length,
            tileWidth: first.width,
            tileHeight: first.height,
          }
        })
        assert.equal(geometry.cols, 8)
        assert.equal(geometry.rows, 8)
        assert.ok(Math.abs(geometry.width - geometry.height) < 1)
        assert.ok(geometry.tileWidth >= 44 && geometry.tileHeight >= 44)
        const last = tile('8,8')
        await last.scrollIntoViewIfNeeded()
        const end = await last.boundingBox()
        const clip = await viewport.boundingBox()
        assert.ok(end && clip)
        assert.ok(end.x >= clip.x - 1 && end.y >= clip.y - 1)
        assert.ok(end.x + end.width <= clip.x + clip.width + 1)
        assert.ok(end.y + end.height <= clip.y + clip.height + 1)
        await viewport.evaluate((el) => el.scrollTo(0, 0))
        assert.deepEqual(
          await page.evaluate(() => [
            document.documentElement.scrollWidth,
            document.documentElement.scrollHeight,
            scrollX,
            scrollY,
          ]),
          [width, height, 0, 0],
        )
        await page.screenshot({
          path: `test-results/memory-browser/hoshimori-${world}-${width}-${height}-dpr${dpr}${zoom}.png`,
        })
        const available = await page.evaluate(() => window.__atlas.available())
        assert.equal(
          await map.locator('button:enabled').count(),
          available.length,
        )
        for (const key of available)
          assert.equal(await tile(key).isEnabled(), true)
        assert.equal(await tile('8,8').isDisabled(), true)
        assert.equal(await tile('8,8').locator('img').count(), 0)
        const art = await page.evaluate(() => window.__atlas.art)
        const mapArt = world === 'warm' ? art.warmMap : art.nightMap
        await page.waitForFunction(
          (src) =>
            Array.from(document.images).some(
              (i) => i.getAttribute('src') === src && i.complete,
            ) || !document.querySelector('img[src="' + src + '"]'),
          mapArt,
        )
        assert.ok(seen.has(mapArt))
        if (world === 'night')
          assert.equal(
            await map.locator('img[src="' + mapArt + '"]').count(),
            0,
          )
        if (world === 'warm') {
          for (const key of ['2,1', '3,1', '4,1', '4,2']) {
            assert.equal(await tile(key).isEnabled(), true)
            await tile(key).focus()
            await page.keyboard.press('Enter')
            assert.equal((await snapshot()).current, key)
            assert.equal(await tile(key).locator('img').count(), 1)
          }
          await choose('memory-hoshimori-choice-', 'pledge')
          await tile('4,3').click()
          await page
            .getByRole('button', { name: 'Enter the Red Oven', exact: true })
            .click()
          const atlas = page.getByTestId('memory-red-oven-atlas')
          await atlas.waitFor()
          assert.equal(await map.count(), 0)
          assert.equal(await atlas.locator('[aria-label^="OV-"]').count(), 36)
          assert.equal(
            await atlas.locator('[aria-current="location"]').count(),
            1,
          )
          assert.match(
            await atlas
              .locator('[aria-current="location"]')
              .getAttribute('aria-label'),
            /^OV-01 /,
          )
          assert.equal(
            await atlas
              .locator('[aria-label="OV-36, not yet heard"] img')
              .count(),
            0,
          )
          const oven = await bounded(atlas)
          assert.equal(oven.cols, 6)
          assert.equal(oven.rows, 6)
          await choose('memory-hoshimori-oven-choice-', 'audit')
          const saved = await snapshot()
          assert.equal(saved.ovenRoom, 'OV-02')
          assert.equal(saved.ovenChoices['OV-01'], 'audit')
          await page.reload()
          await page.waitForFunction(() => !!window.__atlas)
          await atlas.waitFor()
          assert.deepEqual(await snapshot(), saved)
          assert.match(
            await atlas
              .locator('[aria-current="location"]')
              .getAttribute('aria-label'),
            /^OV-02 /,
          )
        } else {
          // Approach the bakery from the shrine detour, not through the sealed wall.
          for (const key of ['1,2', '1,3', '2,3', '3,3', '4,3']) {
            assert.equal(await tile(key).isEnabled(), true, key)
            await tile(key).focus()
            await page.keyboard.press('Enter')
            assert.equal((await snapshot()).current, key)
          }
          const entrance = page.getByTestId('memory-enter-furnace')
          assert.equal(await entrance.count(), 0)
          await choose(
            'memory-hoshimori-night-choice-',
            await page.evaluate(() => window.__atlas.nightChoice()),
          )
          await entrance.waitFor()
          await entrance.click()
          const stage = page.getByTestId('memory-sublevel')
          await stage.waitFor()
          const rooms = stage.locator('[data-testid^="memory-sublevel-room-"]')
          assert.equal(await rooms.count(), 36)
          await bounded(stage)
          const choice = await page.evaluate(() =>
            window.__atlas.dungeonChoice(),
          )
          assert.ok(choice)
          await choose('memory-sublevel-choice-', choice)
          const exit = await page.evaluate(() => window.__atlas.exit())
          assert.ok(exit)
          await page.getByTestId('memory-sublevel-room-' + exit).click()
          const saved = await page.evaluate(() =>
            window.__atlas.furnaceSnapshot(),
          )
          await page.reload()
          await page.waitForFunction(() => !!window.__atlas)
          await entrance.click()
          await stage.waitFor()
          assert.deepEqual(
            await page.evaluate(() => window.__atlas.furnaceSnapshot()),
            saved,
          )
          assert.equal(await rooms.count(), 36)
        }
        assert.deepEqual(errors, [])
        results.push({
          world,
          width,
          height,
          dpr,
          zoom,
          geometry,
          passed: true,
        })
      } finally {
        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}
mkdirSync('test-results/memory-browser', { recursive: true })
writeFileSync(
  'test-results/memory-browser/hoshimori-atlas-summary.json',
  JSON.stringify({ cases: results }, null, 2) + '\n',
)
console.log(
  'Rendered Hoshimori atlas acceptance: ' + results.length + ' cases passed',
)
