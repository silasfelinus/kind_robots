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
  "import Earth from '@/components/pages/memory-dungeon-earth.vue'",
  "import Header from '@/components/navigation/header-page-bar.vue'",
  "import ChoiceHand from '@/components/memory-dungeon/memory-dungeon-choice-hand.vue'",
  "import KrChoiceHand from '@/components/narrative/kr-choice-hand.vue'",
  "import { useMemoryWorldStore } from '@/stores/memoryWorldStore'",
  "import { useMemoryEarthStore } from '@/stores/memoryEarthStore'",
  "import { earthPacketArtPath } from '@/utils/memoryDungeon/earthPackets'",
  'const pinia = createPinia()',
  'setActivePinia(pinia)',
  'const world = useMemoryWorldStore()',
  "world.campaign.completed = [...new Set([...world.campaign.completed, 'e02', ...(sessionStorage.getItem('packet-night') ? ['e03'] : [])])]",
  'const earth = useMemoryEarthStore()',
  'earth.hydrate()',
  'window.__earth = { earth,',
  '  snapshot() { return { active: earth.active, position: earth.position, train: earth.trainProgress, letters: earth.letterProgress, rewards: earth.trainRewards, primary: earth.progress, witnesses: earth.witnessComparison, inventory: earth.inventory, platform: earth.secondPlatform, letter: earth.unclaimedLetter } },',
  '  reach(key) { let [x,y] = earth.position.split(",").map(Number); const [a,b] = key.split(",").map(Number); while(x !== a) { x += Math.sign(a-x); earth.travel(x+","+y) } while(y !== b) { y += Math.sign(b-y); earth.travel(x+","+y) } return earth.position },',
  '  enterNight() { sessionStorage.setItem("packet-night","1"); world.campaign.completed = [...new Set([...world.campaign.completed,"e03"])]; earth.select("e04") },',
  '  sceneArt() { return earthPacketArtPath(earth.packet.scene) },',
  '}',
  "const app = createApp({ setup: () => () => h('div', { class: 'flex h-full min-h-0 flex-col' }, [h('header', { id: 'kr-header-page-bar', class: 'flex min-w-0 shrink-0 [container-type:inline-size]' }), h('main', { class: 'min-h-0 flex-1 overflow-hidden' }, [h(Earth)])]) })",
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
      name: 'memory-earth-packet-browser',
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
        // Isolate navigation services; Earth and Chronicle are real SFCs.
        builder.onResolve(
          {
            filter: /^@\/stores\/navStore$/,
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
    '@source "./components/pages/memory-dungeon-earth.vue";\n' +
    '@source "./components/memory-dungeon/earth-chronicle.vue";\n' +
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
// A single-pixel fixture witnesses the requested art binding. Production image
// delivery and visual curation are separate from this isolated component test.
const fixture = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aI1sAAAAASUVORK5CYII=',
  'base64',
)
const results = []
try {
  for (const width of [390, 768, 820, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('https://memory.test/**', (route) => {
      if (route.request().resourceType() === 'document')
        return route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: html,
        })
      if (route.request().resourceType() === 'image')
        return route.fulfill({
          status: 200,
          contentType: 'image/png',
          body: fixture,
        })
      return route.fulfill({ status: 404, body: '' })
    })
    try {
      const ready = async () => {
        await page.waitForFunction(() => Boolean(window.__earth))
        await page.getByTestId('memory-earth-act').waitFor()
      }
      const snapshot = () => page.evaluate(() => window.__earth.snapshot())
      const toggle = page.getByTestId('memory-earth-packet-toggle')
      const stage = page.getByTestId('memory-earth-act')
      const packetCards = page.locator(
        '[data-testid^="memory-earth-packet-choice-"]',
      )

      await page.goto('https://memory.test/')
      await ready()
      assert.equal(await toggle.count(), 0)
      const scenes = [
        ['2,1', 'md.train.e03.wait'],
        ['4,1', 'md.train.e03.return'],
        ['7,6', 'earth-letter-deliver'],
        ['2,3', 'earth-witness-ask'],
        ['2,1', 'md.train.e04.listen'],
        ['4,1', 'md.train.e04.map'],
        ['7,6', 'earth-archive-seal'],
        ['2,3', 'earth-return-witness'],
      ]
      for (const [index, [key, id]] of scenes.entries()) {
        if (index === 4) {
          await page.evaluate(() => {
            window.__earth.reach('5,2')
            window.__earth.earth.choose('care')
            window.__earth.enterNight()
          })
        }
        assert.equal(
          await page.evaluate((key) => window.__earth.reach(key), key),
          key,
        )
        await toggle.waitFor()
        let before = await snapshot()
        await toggle.click()
        await packetCards.first().waitFor()
        assert.equal(await packetCards.count(), 3)
        const art = await page.evaluate(() => window.__earth.sceneArt())
        await page.locator(`img[src="${art}"]`).waitFor()
        if (index === 0) {
          await page.reload()
          await ready()
          assert.deepEqual(
            await snapshot(),
            before,
            'opening a packet commits nothing',
          )
          await toggle.click()
          await packetCards.first().waitFor()
        }
        if (index === 4) {
          const consult = page.getByTestId('memory-earth-platform-consult')
          await consult.waitFor()
          await consult.focus()
          await consult.press('Enter')
          await page
            .getByText(/brass latch leads back to the known concourse/)
            .waitFor()
          const consulted = await snapshot()
          assert.deepEqual(consulted.primary, before.primary)
          assert.deepEqual(consulted.platform, { available: false, used: true })
          await page.reload()
          await ready()
          assert.deepEqual(await snapshot(), consulted)
          await toggle.click()
          assert.equal(await consult.count(), 0)
          const returnDoor = page.getByTestId('memory-earth-platform-return')
          await returnDoor.waitFor()
          await returnDoor.focus()
          await returnDoor.press('Enter')
          assert.equal((await snapshot()).position, '1,1')
          assert.deepEqual((await snapshot()).platform, {
            available: false,
            used: true,
          })
          await page.evaluate(() => window.__earth.reach('2,1'))
          await toggle.click()
          assert.equal(await consult.count(), 0)
          before = await snapshot()
        }
        const card = page.getByTestId('memory-earth-packet-choice-' + id)
        await card.waitFor()
        const geometry = await stage.evaluate((el) => {
          const rect = el.getBoundingClientRect()
          return {
            width: rect.width,
            height: rect.height,
            overflow: el.scrollWidth - el.clientWidth,
            pageOverflow:
              document.documentElement.scrollHeight - window.innerHeight,
          }
        })
        assert.ok(geometry.width > 0 && geometry.width <= width)
        assert.ok(geometry.height > 0 && geometry.height <= 900)
        assert.ok(geometry.overflow <= 1)
        assert.ok(geometry.pageOverflow <= 1)
        if (index === 0) await card.click()
        else {
          await card.focus()
          await card.press('Enter')
        }
        await page.waitForFunction(
          (id) => window.__earth.earth.packetChoice?.id === id,
          id,
        )
        const after = await snapshot()
        assert.equal(Boolean(after.witnesses), index === 7)
        assert.deepEqual(
          after.primary,
          before.primary,
          'packet does not alter primary encounter',
        )
        await page.reload()
        await ready()
        assert.deepEqual(
          await snapshot(),
          after,
          'packet choice survives reload',
        )
        await toggle.click()
        assert.equal(
          await packetCards.count(),
          0,
          'resolved packet has no second choice',
        )
        await toggle.click()
      }
      const final = await snapshot()
      assert.equal(Object.keys(final.train.decisions).length, 4)
      assert.equal(Object.keys(final.letters.decisions).length, 4)
      assert.equal(final.rewards.trainRouteSlip, true)
      assert.equal(final.rewards.trainEchoFragment, true)
      assert.equal(final.rewards.trainToken, false)
      assert.equal(final.witnesses.length, 2)
      await page.getByTestId('memory-open-earth-chronicle').click()
      const witnessButton = page.getByTestId('memory-earth-two-witnesses')
      await witnessButton.waitFor()
      await witnessButton.focus()
      await witnessButton.press('Enter')
      const comparison = page.getByTestId('memory-earth-witness-comparison')
      await comparison.waitFor()
      assert.equal(await comparison.locator('img').count(), 2)
      assert.ok((await comparison.textContent()).includes('Earlier city'))
      assert.ok((await comparison.textContent()).includes('Changed city'))
      await page.keyboard.press('Escape')
      await comparison.waitFor({ state: 'hidden' })
      await page.evaluate(() => window.__earth.reach('1,4'))
      const beforeInventory = await snapshot()
      const preview = page.getByTestId('memory-earth-inventory-1,5')
      await preview.waitFor()
      await preview.focus()
      await preview.press('Enter')
      const inventory = page.getByTestId('memory-earth-inventory')
      await inventory.getByText(/Tool.*consultation spent/).waitFor()
      const afterInventory = await snapshot()
      assert.deepEqual(afterInventory.primary, beforeInventory.primary)
      assert.deepEqual(afterInventory.inventory.used, {
        key: '1,5',
        category: 'Tool',
      })
      await page.reload()
      await ready()
      assert.deepEqual((await snapshot()).inventory, afterInventory.inventory)
      assert.equal(await preview.count(), 0)
      await page.evaluate(() => window.__earth.reach('5,6'))
      const beforeLetter = await snapshot()
      const letter = page.getByTestId('memory-earth-choice-unclaimed-letter')
      await letter.waitFor()
      await letter.focus()
      await letter.press('Enter')
      await page.waitForFunction(
        () => window.__earth.earth.chosen?.id === 'unclaimed-letter',
      )
      const afterLetter = await snapshot()
      assert.deepEqual(afterLetter.letter, { available: false, used: true })
      for (const key of ['supplies', 'trust', 'evidence', 'danger'])
        assert.equal(afterLetter.primary[key], beforeLetter.primary[key])
      await page.reload()
      await ready()
      assert.deepEqual(await snapshot(), afterLetter)
      assert.equal(await letter.count(), 0)
      assert.deepEqual(errors, [], width + 'px: no uncaught browser errors')
      results.push({ width, passed: true, decisions: 8 })
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
mkdirSync('test-results/memory-browser', { recursive: true })
writeFileSync(
  'test-results/memory-browser/earth-packets-summary.json',
  JSON.stringify({ cases: results }, null, 2) + '\n',
)
console.log(
  'Earth packet Chromium acceptance: ' +
    results.length +
    ' viewport cases passed',
)
