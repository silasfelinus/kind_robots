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
  "import Launcher from '@/components/pages/memory-dungeon-launcher.vue'",
  "import StageSettings from '@/components/memory-dungeon/memory-dungeon-stage-settings.vue'",
  "import { useMemoryWorldStore } from '@/stores/memoryWorldStore'",
  "import { useMemoryDisplayStore } from '@/stores/memoryDisplayStore'",
  "import { newBriarSave } from '@/utils/memoryDungeonWorld'",
  "import { EARTH_PHOTOS } from '@/utils/memoryDungeon/chronicle'",
  "import { memoryAchievementGallery } from '@/utils/memoryDungeon/achievements'",
  "import { MEMORY_PROGRESS_KEYS } from '@/utils/memoryDungeon/resetProgress'",
  "import { MEMORY_PROFILE_KEY } from '@/utils/memoryDungeon/profile'",
  "import { realmGallery } from '@/utils/memoryDungeon/realmGallery'",
  'const pinia = createPinia()',
  'setActivePinia(pinia)',
  'const key = "memoryDungeonBriarCampV1"',
  'if (!sessionStorage.getItem("fixture-seeded")) {',
  '  sessionStorage.setItem("fixture-seeded","1")',
  '  localStorage.setItem(key, JSON.stringify({...newBriarSave(), prologueChoice:"anchor", wavePhase:"exploring", revealed:["3,5"], visited:["3,5"], sceneChoices:{"3,5":"light"}}))',
  '  localStorage.setItem("memoryDungeonRealmGalleryUnlocksV1",JSON.stringify([1]))',
  '  localStorage.setItem("memoryDungeonEarthChronicleV1",JSON.stringify({version:1,found:[EARTH_PHOTOS[0].id],responses:{[EARTH_PHOTOS[0].id]:"hold"}}))',
  '  localStorage.setItem("memoryDungeonAchievementsV1",JSON.stringify([memoryAchievementGallery([])[0].id]))',
  '  for (const k of MEMORY_PROGRESS_KEYS.slice(12)) localStorage.setItem(k,"fixture-only")',
  '  localStorage.setItem("other-game-progress","preserve")',
  '}',
  'const world = useMemoryWorldStore()',
  'const settings = useMemoryDisplayStore()',
  'world.hydrate()',
  'settings.hydrate()',
  'if (world.state.prologueChoice && !world.saveSlots[0]) world.saveCheckpoint(0)',
  'window.__quality = {',
  '  snapshot() { return JSON.parse(JSON.stringify({campaign:world.campaign,save:world.state,slots:world.saveSlots,unlocked:world.unlockedRealms,photos:world.earthPhotos.map(p=>p.id),medals:world.briarAchievements.filter(m=>m.earned).map(m=>m.id),endings:world.endingGallery,display:settings.display})) },',
  '  keys() { return Object.fromEntries(MEMORY_PROGRESS_KEYS.map(k=>[k,localStorage.getItem(k)])) },',
  '  profileKey: MEMORY_PROFILE_KEY,',
  '  photoTitle: EARTH_PHOTOS[0].title,',
  '  hiddenPhoto: EARTH_PHOTOS[23].title,',
  '  hiddenCard: realmGallery(12)[0].title,',
  '  medalTitle: memoryAchievementGallery([])[0].title,',
  '}',
  "const app = createApp({ setup: () => () => h('main', { class: ['flex h-full min-h-0 flex-col overflow-hidden', ...settings.classes] }, [h('div', { class: 'shrink-0' }, [h(StageSettings)]), h('div', { class: 'min-h-0 flex-1' }, [h(Launcher)])]) })",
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
      name: 'memory-quality-browser',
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
        // The actual launcher and every tested control use production
        // Vue components. Isolate only account achievements, the account
        // save panel and quest board (signed-in services with their own
        // tests), and Classic store difficulty (Classic play is outside this
        // acceptance scope).
        builder.onResolve(
          {
            filter:
              /^(?:[~@]\/components\/(?:achievements\/game-achievement-strip|saves\/kr-save-panel|quests\/kr-quest-board)\.vue|[~@]\/stores\/memoryStore)$/,
          },
          ({ path: name }) => ({
            path: name,
            namespace: 'memory-quality-stubs',
          }),
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'memory-quality-stubs' },
          ({ path: name }) => ({
            contents: name.endsWith('.vue')
              ? 'export default {render(){return null}}'
              : 'import {reactive} from "vue"; export function useMemoryStore(){const difficulties=[{label:"Standard"}];return reactive({difficulties, selectedDifficulty:difficulties[0]})}',
            loader: 'js',
            resolveDir: root,
          }),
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
              !/memoryWorldStore\.ts$|memoryDungeonDeckSource\.ts$|deck-selector\.vue$|memory-dungeon-launcher\.vue$/.test(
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
    '@source "./components/memory-dungeon";\n' +
    '@source "./components/pages/memory-dungeon-launcher.vue";\n' +
    '@source inline("flex h-full min-h-0 flex-col overflow-hidden shrink-0 flex-1");\n' +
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
    [2560, 1440],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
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
    try {
      const snapshot = () => page.evaluate(() => window.__quality.snapshot())
      const keys = () => page.evaluate(() => window.__quality.keys())
      const settingsButton = page.getByTestId('memory-launcher-settings')
      const settingsDialog = page.getByTestId('memory-launcher-settings-dialog')
      const bookButton = page.getByTestId('memory-open-scrapbook')
      const book = page.getByTestId('memory-scrapbook')
      const tab = (id) => book.getByTestId('memory-scrapbook-tab-' + id)
      const bounded = async (locator) => {
        const r = await locator.boundingBox()
        assert.ok(
          r &&
            r.width > 0 &&
            r.height > 0 &&
            r.x >= -1 &&
            r.y >= -1 &&
            r.x + r.width <= width + 1 &&
            r.y + r.height <= height + 1,
          JSON.stringify({ width, height, r }),
        )
      }
      await page.goto('https://memory.test/')
      await page.waitForFunction(() => !!window.__quality)
      const before = await snapshot()
      assert.equal(
        await page.locator('.md-title-menu .md-title-item').count(),
        4,
        'The title screen offers four menu choices',
      )
      assert.equal(await page.getByText('Continue', { exact: true }).count(), 1)
      assert.equal(before.save.prologueChoice, 'anchor')
      assert.ok(before.slots[0])
      assert.deepEqual(before.unlocked, [1])
      assert.equal(before.photos.length, 1)
      assert.ok(before.medals.length >= 1)
      await settingsButton.click()
      await settingsDialog.waitFor()
      await bounded(settingsDialog)
      await settingsDialog
        .getByRole('button', { name: 'Largest', exact: true })
        .click()
      await settingsDialog.getByTestId('memory-display-reduced-motion').check()
      await settingsDialog.getByTestId('memory-display-high-contrast').check()
      await settingsDialog.getByTestId('memory-audio-mute').check()
      await settingsDialog.getByTestId('memory-music-volume').fill('0.15')
      await settingsDialog.getByTestId('memory-effects-volume').fill('0.8')
      await settingsDialog
        .getByTestId('memory-reading-pace')
        .selectOption('fast')
      const chosen = (await snapshot()).display
      assert.deepEqual(chosen, {
        readingPace: 'fast',
        textSize: 'larger',
        reducedMotion: true,
        highContrast: true,
        musicVolume: 0.15,
        effectsVolume: 0.8,
        muted: true,
      })
      await page.keyboard.press('Escape')
      assert.equal(await settingsDialog.count(), 0)
      assert.equal(
        await settingsButton.evaluate((el) => el === document.activeElement),
        true,
      )
      const journalButton = page.getByTestId('memory-launcher-journal')
      await journalButton.click()
      const achievementsButton = page.getByTestId('memory-open-achievements')
      await achievementsButton.click()
      await book.waitFor()
      assert.equal(await tab('medals').getAttribute('aria-pressed'), 'true')
      await page.keyboard.press('Escape')
      assert.equal(
        await achievementsButton.evaluate(
          (el) => el === document.activeElement,
        ),
        true,
      )
      await bookButton.click()
      await book.waitFor()
      await bounded(book)
      assert.match(await book.getAttribute('class'), /md-text-larger/)
      assert.match(await book.getAttribute('class'), /md-high-contrast/)
      assert.match(await book.getAttribute('class'), /md-reduce-motion/)
      assert.equal(
        await book.getByText('Checkpoint 1', { exact: true }).count(),
        1,
      )
      await tab('cast').click()
      assert.equal(
        await book.getByRole('heading', { name: 'Pip', exact: true }).count(),
        1,
      )
      assert.equal(
        await book
          .getByRole('heading', { name: 'Vesper', exact: true })
          .count(),
        0,
      )
      await tab('decks').click()
      assert.match(await tab('decks').innerText(), /32\/384/)
      assert.equal(await book.locator('select option').count(), 1)
      assert.equal(await book.locator('article').count(), 32)
      const hiddenCard = await page.evaluate(() => window.__quality.hiddenCard)
      assert.equal(await book.getByText(hiddenCard, { exact: true }).count(), 0)
      await tab('photos').click()
      assert.match(await tab('photos').innerText(), /1\/24/)
      assert.equal(
        await book
          .getByRole('heading', {
            name: await page.evaluate(() => window.__quality.photoTitle),
            exact: true,
          })
          .count(),
        1,
      )
      assert.equal(
        await book
          .getByRole('heading', {
            name: await page.evaluate(() => window.__quality.hiddenPhoto),
            exact: true,
          })
          .count(),
        0,
      )
      await tab('endings').click()
      assert.match(await tab('endings').innerText(), /0\/32/)
      assert.equal(await book.locator('article').count(), 0)
      await tab('medals').click()
      assert.equal(
        await book
          .getByRole('heading', {
            name: await page.evaluate(() => window.__quality.medalTitle),
            exact: true,
          })
          .count(),
        1,
      )
      assert.equal(await book.locator('article').count(), before.medals.length)
      // Tab and Shift+Tab stay in the teleported dialog.
      await tab('medals').focus()
      await page.keyboard.press('Tab')
      assert.equal(
        await book
          .getByRole('button', { name: 'Close', exact: true })
          .evaluate((el) => el === document.activeElement),
        true,
      )
      await page.keyboard.press('Shift+Tab')
      assert.equal(
        await tab('medals').evaluate((el) => el === document.activeElement),
        true,
      )
      await page.keyboard.press('Escape')
      assert.equal(await book.count(), 0)
      assert.equal(
        await bookButton.evaluate((el) => el === document.activeElement),
        true,
      )
      assert.deepEqual(await snapshot(), { ...before, display: chosen })
      await page.reload()
      await page.waitForFunction(() => !!window.__quality)
      assert.deepEqual((await snapshot()).display, chosen)
      // Later stages use the same preference store and native modal.
      const stage = page.getByRole('button', {
        name: 'Memory Dungeon settings',
        exact: true,
      })
      await stage.click()
      const native = page.getByTestId('memory-stage-settings-dialog')
      await native.waitFor({ state: 'visible' })
      assert.equal(
        await native.getByTestId('memory-audio-mute').isChecked(),
        true,
      )
      await native.getByTestId('memory-audio-mute').uncheck()
      await native.getByRole('button', { name: 'Close', exact: true }).click()
      assert.equal(await native.isVisible(), false)
      const finalPrefs = (await snapshot()).display
      assert.equal(finalPrefs.muted, false)
      // Reset only in isolated browser fixtures, never a real account.
      const previousKeys = await keys()
      await settingsButton.click()
      await settingsDialog.getByTestId('memory-reset-arm').click()
      const confirm = settingsDialog.getByTestId('memory-reset-confirm')
      const input = settingsDialog.getByTestId('memory-reset-confirmation')
      assert.equal(await confirm.isDisabled(), true)
      await input.fill('reset')
      assert.equal(await confirm.isDisabled(), true)
      await settingsDialog
        .getByRole('button', { name: 'Cancel', exact: true })
        .click()
      assert.deepEqual(await keys(), previousKeys)
      await settingsDialog.getByTestId('memory-reset-arm').click()
      await input.fill('RESET')
      assert.equal(await confirm.isEnabled(), true)
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
        confirm.click(),
      ])
      await page.waitForFunction(() => !!window.__quality)
      const after = await snapshot()
      assert.equal(after.save.prologueChoice, null)
      assert.equal(after.slots.filter(Boolean).length, 0)
      assert.equal(after.unlocked.length, 0)
      assert.equal(after.photos.length, 0)
      assert.equal(after.medals.length, 0)
      assert.equal(after.endings.length, 0)
      assert.deepEqual(after.display, finalPrefs)
      const resetKeys = Object.entries(await keys()).slice(12)
      assert.ok(resetKeys.every(([, value]) => value === null))
      await page.getByRole('button', { name: /Begin the tale/ }).click()
      // A fresh run opens character creation (Silas, 2026-12-08 PT).
      const creation = page.getByTestId('memory-character-creation')
      await creation.waitFor()
      assert.equal(
        await page.getByTestId('memory-creation-begin').isDisabled(),
        true,
        'a keepsake is required',
      )
      await page.getByTestId('memory-keepsake-notebook').click()
      await page.getByTestId('memory-difficulty-gentle').click()
      await page.getByTestId('memory-creation-begin').click()
      const intro = page.getByTestId('memory-dungeon-intro')
      await intro.waitFor()
      const pause = page.getByTestId('memory-intro-pause')
      await pause.click()
      assert.match(await pause.innerText(), /Resume/)
      const title = await intro
        .getByTestId('memory-dungeon-intro-title')
        .innerText()
      await intro.getByTestId('memory-dungeon-intro-next').click()
      assert.notEqual(
        await intro.getByTestId('memory-dungeon-intro-title').innerText(),
        title,
      )
      assert.match(await pause.innerText(), /Resume/)
      await page.reload()
      await page.waitForFunction(() => !!window.__quality)
      assert.equal(
        await page.evaluate(() => localStorage.getItem('other-game-progress')),
        'preserve',
      )
      const profileKey = await page.evaluate(() => window.__quality.profileKey)
      const reloadedKeys = await keys()
      const profile = JSON.parse(reloadedKeys[profileKey])
      assert.equal(profile.created, true)
      assert.equal(profile.difficulty, 'gentle')
      assert.deepEqual(profile.keepsakes, ['notebook'])
      for (const [key] of resetKeys) {
        if (key !== profileKey) assert.equal(reloadedKeys[key], null, key)
      }
      await journalButton.click()
      await bookButton.click()
      await tab('decks').click()
      assert.match(await tab('decks').innerText(), /0\/384/)
      assert.equal(await book.locator('article').count(), 0)
      assert.deepEqual(errors, [])
      results.push({ width, height, passed: true })
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
mkdirSync('test-results/memory-browser', { recursive: true })
writeFileSync(
  'test-results/memory-browser/main-game-quality-summary.json',
  JSON.stringify({ cases: results }, null, 2) + '\n',
)
console.log(
  'Rendered Memory Dungeon main-game acceptance: ' +
    results.length +
    ' cases passed',
)
