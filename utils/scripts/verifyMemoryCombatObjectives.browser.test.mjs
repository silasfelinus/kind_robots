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
  "import CombatBoard from '@/components/memory-dungeon/combat-board.vue'",
  "import { useMemoryWorldStore } from '@/stores/memoryWorldStore'",
  "import { newBriarSave } from '@/utils/memoryDungeonWorld'",
  "import { startCombatRoom, combatRoomPairs } from '@/utils/memoryDungeon/rooms'",
  "import { nextSealColumn, maskAt } from '@/utils/memoryDungeon/combat'",
  'const pinia = createPinia()',
  'setActivePinia(pinia)',
  'const params = new URLSearchParams(location.search)',
  'const room = params.get("room")',
  'const party = params.get("party")',
  'const key = "memoryDungeonBriarCampV1"',
  'if (!localStorage.getItem(key)) {',
  '  const images = Array.from({length: combatRoomPairs(room)}, (_, i) => "/memory-picture-" + i + ".webp")',
  '  const save = {...newBriarSave(), room: "memory", roomId: room, combat: startCombatRoom(room, 42, images)}',
  '  if (party === "vesper") Object.assign(save,{revealed:["3,2"],visited:["3,2"],sceneChoices:{"3,2":"offer"},wavePhase:"exploring",party:{active:"vesper",equipped:["map"],skills:{0:"survey"},used:[]}})',
  '  localStorage.setItem(key, JSON.stringify(save))',
  '}',
  'const world = useMemoryWorldStore()',
  'world.hydrate()',
  'window.__combat = {',
  '  snapshot() { const {log, ...fight} = world.state.combat.state; return JSON.parse(JSON.stringify({fight, attempts: world.state.attempts, party: world.state.party})) },',
  '  ready() { return !world.turnLocked },',
  '  pair() { const fight = world.state.combat.state; const first = fight.cards.find(c => !c.matched && c.pair !== null); return fight.cards.flatMap((c,i) => c.pair === first.pair ? [i] : []) },',
  '  aimInSeal() { const fight = world.state.combat.state; return fight.sealedColumn },',
  '  announced() { return nextSealColumn(world.state.combat.state) },',
  '  previewAt(i) { const f = world.state.combat.state; return maskAt(f, "twinblade", {row: Math.floor(i/f.cols), col:i%f.cols}, 0).mask.cells.length },',
  '}',
  "const app = createApp({ setup: () => () => h('main', { class: 'flex h-full min-h-0 flex-col overflow-hidden p-2' }, [h(CombatBoard)]) })",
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
      name: 'memory-combat-objectives-browser',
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
        // The Earth stage, header teleport and choice cards are real SFCs.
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
    '@source "./components/memory-dungeon/combat-board.vue";\n' +
    '@source inline("flex h-full min-h-0 flex-col overflow-hidden p-2");\n' +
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
    for (const room of ['collector', 'twinned-guard', 'party-shift']) {
      const context = await browser.newContext({
        viewport: { width, height },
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
        if (route.request().resourceType() === 'image') {
          const pathname = new URL(route.request().url()).pathname
          // Collector: static-to-media; party shift: permission-aware
          // receipt route; twinned guard: every source unavailable.
          if (
            (pathname.includes('/monsters/') &&
              (room !== 'collector' ||
                pathname.startsWith('/memory-dungeon/monsters/'))) ||
            (room === 'twinned-guard' &&
              pathname.startsWith('/api/memory-dungeon/combat-art/'))
          )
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
        const ready = () => page.waitForFunction(() => window.__combat?.ready())
        const snapshot = () => page.evaluate(() => window.__combat.snapshot())
        const cells = page.getByRole('gridcell')
        const grid = page.getByRole('grid')
        const confirm = page.getByTestId('memory-combat-confirm-strike')
        const sword = page.getByRole('button', { name: 'Twinblade Sword' })
        const rotate = page.getByRole('button', { name: /Rotate/ })
        const pair = () => page.evaluate(() => window.__combat.pair())
        async function match() {
          const [a, b] = await pair()
          await cells.nth(a).click()
          await cells.nth(b).click()
          await ready()
        }
        await page.goto(
          'https://memory.test/?room=' +
            (room === 'party-shift' ? 'collector&party=vesper' : room),
        )
        await ready()
        const enemyPlate = page.getByTestId('memory-combat-enemy-plate')
        await enemyPlate.waitFor()
        if (room === 'twinned-guard') {
          await page.getByTestId('memory-combat-enemy-art-fallback').waitFor()
        } else {
          const expected =
            room === 'party-shift'
              ? '/api/memory-dungeon/combat-art/257325'
              : '/images/memory-dungeon/monsters/index-collector.webp'
          await page.waitForFunction((path) => {
            const image = document.querySelector(
              '[data-testid="memory-combat-enemy-plate"] img',
            )
            return (
              image?.getAttribute('src') === path &&
              image.complete &&
              image.naturalWidth > 0
            )
          }, expected)
        }
        assert.equal(await cells.count(), room === 'twinned-guard' ? 24 : 16)
        const geometry = await grid.evaluate((el) => {
          const r = el.getBoundingClientRect()
          return {
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          }
        })
        assert.ok(geometry.width > 0 && geometry.height > 0)
        assert.ok(
          geometry.left >= 0 &&
            geometry.top >= 0 &&
            geometry.right <= width + 1 &&
            geometry.bottom <= height + 1,
          JSON.stringify({ room, width, height, geometry }),
        )
        const before = await snapshot()
        // Touch/mouse aim and keyboard rotation must be noncommitting.
        await sword.click()
        await cells.nth(0).click()
        await confirm.waitFor()
        assert.match(
          await page.getByTestId('memory-combat-preview').innerText(),
          /A1.*A2/,
        )
        await rotate.click()
        assert.equal(await confirm.isDisabled(), true)
        await cells.nth(1).click()
        assert.match(
          await page.getByTestId('memory-combat-preview').innerText(),
          /B1.*A1/,
        )
        assert.equal(await confirm.isEnabled(), true)
        assert.deepEqual(await snapshot(), before)
        await cells.nth(0).focus()
        await page.keyboard.press('ArrowRight')
        assert.equal(
          await cells.nth(1).evaluate((el) => el === document.activeElement),
          true,
        )
        await page.keyboard.press('Escape')
        assert.equal(await confirm.count(), 0)
        if (room === 'party-shift') {
          const action = page.getByTestId('memory-party-move')
          const preview = page.getByTestId('memory-party-preview')
          await action.waitFor()
          assert.match(
            await preview.innerText(),
            /Costs one beat and your wave aid/,
          )
          assert.deepEqual(await snapshot(), before)
          // The keyboard preview has moved aim to B1, still in row one.
          await action.click()
          await ready()
          const shifted = await snapshot()
          assert.equal(shifted.fight.turn, before.fight.turn + 1)
          assert.deepEqual(shifted.party.used, [0])
          assert.equal(shifted.fight.enemy.hp, before.fight.enemy.hp)
          for (let i = 0; i < 4; i++)
            assert.deepEqual(
              shifted.fight.cards[(i + 1) % 4],
              before.fight.cards[i],
            )
          assert.equal(await action.count(), 0)
          await page.reload()
          await ready()
          assert.deepEqual(await snapshot(), shifted)
          assert.equal(await action.count(), 0)
        } else if (room === 'collector') {
          await page.getByTestId('memory-rescue-objective').waitFor()
          assert.match(await page.getByText('0/6 rescued').innerText(), /0\/6/)
          for (let i = 1; i <= 6; i++) {
            await match()
            assert.match(
              await page.getByText(i + '/6 rescued').innerText(),
              /rescued/,
            )
            if (i === 2) {
              const earned = await snapshot()
              await page.reload()
              await ready()
              assert.deepEqual(await snapshot(), earned)
            }
          }
          assert.equal((await snapshot()).fight.outcome, 'victory')
        } else {
          const telegraph = page.getByTestId('memory-seal-telegraph')
          const col = await page.evaluate(() => window.__combat.announced())
          const letter = 'ABCDEF'[col]
          assert.match(
            await telegraph.innerText(),
            new RegExp('Next strike seals column ' + letter),
          )
          for (let i = 0; i < before.fight.enemy.every; i++) await match()
          const sealed = await snapshot()
          assert.equal(sealed.fight.sealedColumn, col)
          assert.match(
            await telegraph.innerText(),
            new RegExp('Column ' + letter + ' sealed'),
          )
          assert.equal(await cells.filter({ hasText: 'SEALED' }).count(), 4)
          assert.equal(
            await page
              .getByRole('gridcell', { name: /sealed against weapon strikes/ })
              .count(),
            4,
          )
          await sword.click()
          await cells.nth(col).click()
          assert.equal(await confirm.isDisabled(), true)
          assert.match(
            await page
              .getByText(
                'That column is sealed for one action. Scout or aim elsewhere.',
              )
              .innerText(),
            /sealed/,
          )
          assert.deepEqual(await snapshot(), sealed)
          await page.reload()
          await ready()
          assert.deepEqual(await snapshot(), sealed)
          assert.equal(await cells.filter({ hasText: 'SEALED' }).count(), 4)
          await match()
          assert.equal(await cells.filter({ hasText: 'SEALED' }).count(), 0)
          const active = await snapshot()
          await sword.click()
          await cells.nth(0).click()
          assert.equal(await confirm.isEnabled(), true)
          assert.deepEqual(await snapshot(), active)
          await confirm.click()
          await ready()
          assert.equal((await snapshot()).fight.turn, active.fight.turn + 1)
        }
        assert.deepEqual(
          errors,
          [],
          room + ' rendered without browser exceptions',
        )
        results.push({ room, width, height, passed: true })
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
  'test-results/memory-browser/combat-objectives-summary.json',
  JSON.stringify({ cases: results }, null, 2) + '\n',
)
console.log('Rendered combat acceptance: ' + results.length + ' cases passed')
