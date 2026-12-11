import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { compileScript, compileStyle, parse } from '@vue/compiler-sfc'
import postcss from 'postcss'
import tailwindcss from '@tailwindcss/postcss'
import { chromium } from 'playwright'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
// Mount the actual City Versus SFC and board, not a simulated UI.
// Account identity and private art bytes are isolated fixtures, never production.
const entry = [
  "import { createApp, h } from 'vue'",
  "import { createPinia } from 'pinia'",
  "import City from '~/components/superfamous/superfamous-city-versus.vue'",
  "import Board from '~/components/superfamous/superfamous-city-board.vue'",
  "import Comics from '~/components/superfamous/superfamous-showdown-comics.vue'",
  "import { sfStarterDeal, sfHandCandidates, sfFormArt } from '~/utils/superfamous/starter'",
  "import { SF_NPC_DECK } from '~/utils/superfamous/deck'",
  "import { SF_INTERIM_CARD_ART } from '~/utils/superfamous/art'",
  "import { SF_QUEST_DECK } from '~/utils/superfamous/quests'",
  "import { SF_SCRAPBOOK_ENDINGS } from '~/utils/superfamous/scrapbook'",
  "import { SF_EVENT_DECK } from '~/utils/superfamous/events'",
  "import { SF_EXPANDED_PATROL_DECK, SF_EXPANDED_UNKNOWN_DECK } from '~/utils/superfamous/draftContent'",
  "window.sfStaticArtRows = () => [{id:'interim-card',url:SF_INTERIM_CARD_ART}, ...SF_NPC_DECK.flatMap(npc=>[...npc.roles.map(role=>({id:npc.signature+'/'+role.role.id,url:role.art})), ...[1,2,3].flatMap(form=>['hero','villain'].map(side=>({id:npc.signature+'/'+form+'/'+side,url:sfFormArt(npc.signature,form,side).url})))]), ...Object.entries(SF_LEGACY_ENDING_ART).map(([id,url])=>({id:'ending/'+id,url})), ...Object.entries(SF_SCRAPBOOK_ENDINGS).map(([id,entry])=>({id:'collection/'+id,url:entry.art})), ...SF_QUEST_DECK.map(card=>({id:'quest/'+card.id,url:card.art})), ...SF_EVENT_DECK.map(card=>({id:'event/'+card.id,url:card.art})), ...[...SF_EXPANDED_PATROL_DECK,...SF_EXPANDED_UNKNOWN_DECK].filter(card=>card.art).map(card=>({id:'encounter/'+card.id,url:card.art}))]",
  "import { sfNewCitySave, sfCityFromPicks, sfApplyCityEvent, sfParseCitySave } from '~/utils/superfamous/citySave'",
  "import { SF_DRAFT_STATS } from '~/utils/superfamous/draftMatch'",
  'const query = new URLSearchParams(location.search)',
  "import { sfNewLegacyRun, sfLegacyEvent, SF_LEGACY_ENDING_ART } from '~/utils/superfamous/legacyRun'",
  "import { sfNewLegacySave } from '~/utils/superfamous/legacySave'",
  "import { sfCityCpuCommand, sfCityView } from '~/utils/superfamous/cityGame'",
  "if (query.has('legacy-fixture') && !localStorage.getItem('kr-superfamous-legacy-v1')) { const save=sfNewLegacySave(432,'tech-fire'); const run=sfNewLegacyRun(save.seed,save.hero); const add=(event)=>{if(!sfLegacyEvent(run,event)) throw Error('Invalid Legacy fixture '+JSON.stringify(event)); save.events.push(event)}; while(run.game.match.phase!=='done'){for(let seat=0;seat<2;seat++)add({type:'command',seat,command:sfCityCpuCommand(sfCityView(run.game,seat),seat)});add({type:'resolve'});if(sfCityView(run.game,null).psychic.reading){for(let seat=0;seat<2;seat++){const command=sfCityCpuCommand(sfCityView(run.game,seat),seat);if(command)add({type:'command',seat,command})}add({type:'resolve'})}for(let seat=0;seat<2;seat++){for(let i=0;i<40;i++){const command=sfCityCpuCommand(sfCityView(run.game,seat),seat);if(!command)break;add({type:'command',seat,command})}}add({type:'advance'})}localStorage.setItem('kr-superfamous-legacy-v1',JSON.stringify(save)) }",
  "if (query.has('psychic')) { const seed = Array.from({length:1000}, (_,i)=>i).find(seed=>sfHandCandidates(sfStarterDeal(seed,2)[0]).includes('psychic-birthright')); const save = sfNewCitySave(seed,2,2); save.picks = ['psychic-birthright', sfHandCandidates(sfStarterDeal(seed,2)[1])[0]]; const game=sfCityFromPicks(save); const add=(event)=>{ if(!sfApplyCityEvent(game,event)) throw Error('Invalid psychic fixture '+JSON.stringify(event)); save.events.push(event) }; add({type:'command',seat:0,command:{type:'seal',allocations:[{id:'training',tokens:1,armor:0}]}}); add({type:'command',seat:1,command:{type:'seal',allocations:[]}}); add({type:'resolve'}); add({type:'command',seat:0,command:{type:'training',stat:SF_DRAFT_STATS.find(stat=>game.match.seats[0].stats[stat]===2)}}); add({type:'advance'}); add({type:'command',seat:0,command:{type:'seal',allocations:[{id:'training',tokens:1,armor:1}],readTarget:1}}); add({type:'command',seat:1,command:{type:'seal',allocations:[{id:'villain',tokens:1,armor:2}]}}); add({type:'resolve'}); localStorage.setItem('kr-superfamous-city-v2',JSON.stringify(save)) }",
  "const app = createApp({ render: () => h(City, { seats: Number(query.get('seats')), humans: Number(query.get('humans')), reducedMotion: true, legacy: query.has('legacy-fixture') }) })",
  'app.use(createPinia())',
  "app.component('SuperfamousCityBoard', Board)",
  "app.component('SuperfamousShowdownComics', Comics)",
  "window.sfJournalMetrics = (key) => { const game = sfParseCitySave(localStorage.getItem(key))?.game; if (!game) throw Error('Missing replayed game'); const match = game.match; const outcomes = match.outcomes; const high = Math.max(...match.seats.map(seat=>seat.renown)); return { phase: match.phase, round: match.round, contested: outcomes.filter(lane=>lane.contested).length, claimed: outcomes.reduce((n,lane)=>n+lane.grants.filter(grant=>grant.ordinary).length,0), contestedClaims: outcomes.filter(lane=>lane.contested).reduce((n,lane)=>n+lane.grants.filter(grant=>grant.ordinary).length,0), cleared: outcomes.reduce((n,lane)=>n+lane.grants.reduce((sum,grant)=>sum+grant.cleared,0),0), leaders: match.seats.flatMap((seat,index)=>seat.renown===high?[index]:[]) } }",
  "app.mount('#app')",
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
      name: 'superfamous-city-browser',
      setup(builder) {
        builder.onLoad(
          { filter: /\.vue$/, namespace: 'file' },
          ({ path: filename }) => {
            const { descriptor, errors } = parse(
              readFileSync(filename, 'utf8'),
              { filename },
            )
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
        builder.onResolve({ filter: /^~\/stores\/achievementStore$/ }, () => ({
          path: 'achievements',
          namespace: 'city-awards',
        }))
        builder.onLoad({ filter: /.*/, namespace: 'city-awards' }, () => ({
          contents:
            'export function useAchievementStore() { return { rewardAchievementByCode: async () => {} } }',
          loader: 'ts',
        }))
        builder.onResolve({ filter: /^\.\/userStore$/ }, ({ importer }) =>
          importer.endsWith('/stores/superfamousArtStore.ts')
            ? { path: 'user', namespace: 'city-fixture' }
            : undefined,
        )
        builder.onLoad({ filter: /.*/, namespace: 'city-fixture' }, () => ({
          contents:
            "export function useUserStore() { return { token: 'fixture-only' } }",
          loader: 'ts',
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

const shared = readFileSync(path.join(root, 'assets/css/tailwind.css'), 'utf8')
const primitive = (name) => {
  const start = shared.indexOf('.' + name + ' {')
  assert.ok(start >= 0, name)
  return shared.slice(start, shared.indexOf('}', start) + 1)
}
const css = await postcss([tailwindcss()]).process(
  '@import "tailwindcss" source(none);\n' +
    '@source "./components/superfamous/superfamous-city-versus.vue";\n' +
    '@source "./components/superfamous/superfamous-city-board.vue";\n' +
    '@source "./components/superfamous/superfamous-showdown-comics.vue";\n' +
    '@plugin "daisyui";\n' +
    ['kr-panes', 'kr-pane-scroll'].map(primitive).join('\n'),
  { from: path.join(root, 'superfamous-browser.css') },
)
const html =
  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
  css.css +
  readFileSync(path.join(root, 'assets/css/superfamous-table.css'), 'utf8') +
  scopedStyles.join('\n') +
  'html,body,#app{width:100%;height:100%;margin:0;overflow:hidden}' +
  '</style></head><body><div id="app" class="sf-table" data-still="true"></div><script>' +
  bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
  '</script></body></html>'
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aI1sAAAAASUVORK5CYII=',
  'base64',
)
const out = 'test-results/superfamous-city'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const results = []
const key = 'kr-superfamous-city-v2'
try {
  const auditContext = await browser.newContext()
  try {
    const page = await auditContext.newPage()
    await page.route('https://superfamous.test/**', (route) => {
      const request = route.request()
      if (request.resourceType() === 'document')
        return route.fulfill({ contentType: 'text/html', body: html })
      const relative = new URL(request.url()).pathname.replace(/^\/+/, '')
      const image = path.resolve(root, 'public', relative)
      if (
        image.startsWith(path.join(root, 'public') + path.sep) &&
        image.endsWith('.webp') &&
        existsSync(image)
      )
        return route.fulfill({
          contentType: 'image/webp',
          body: readFileSync(image),
        })
      return route.fulfill({ status: 404, body: '' })
    })
    await page.goto('https://superfamous.test/?seats=2&humans=1')
    const rows = await page.evaluate(() => window.sfStaticArtRows())
    assert.ok(rows.length >= 48 * 12 + 30 + 38)
    const decoded = new Map()
    const delivery = []
    for (const { id, url } of rows) {
      if (!url) {
        delivery.push({ id, url, status: 'missing-source' })
        continue
      }
      if (!decoded.has(url)) {
        const result = await page.evaluate(async (src) => {
          try {
            const image = new Image()
            image.src = src
            await image.decode()
            return {
              status: image.naturalWidth ? 'decoded' : 'empty',
              width: image.naturalWidth,
              height: image.naturalHeight,
            }
          } catch {
            return { status: 'decode-failed' }
          }
        }, url)
        decoded.set(url, result)
      }
      delivery.push({ id, url, ...decoded.get(url) })
    }
    writeFileSync(
      path.join(out, 'static-art-delivery.json'),
      JSON.stringify(delivery, null, 2),
    )
    const failures = delivery.filter((row) => row.status !== 'decoded')
    console.log(
      'Superfamous static art:',
      delivery.length,
      'bindings,',
      decoded.size,
      'distinct files;',
      failures.length,
      'failed',
    )
    assert.deepEqual(failures, [])
  } finally {
    await auditContext.close()
  }
  for (const [width, height, seats, humans] of [
    [390, 844, 2, 2],
    [768, 1024, 3, 1],
    [1280, 800, 4, 1],
    [1024, 768, 3, 1],
    [844, 390, 2, 1],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    const roundMetrics = []
    const started = Date.now()
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('https://superfamous.test/**', (route) => {
      const request = route.request()
      if (request.resourceType() === 'document')
        return route.fulfill({ contentType: 'text/html', body: html })
      if (new URL(request.url()).pathname.startsWith('/api/art/images/')) {
        assert.equal(request.headers().authorization, 'Bearer fixture-only')
        return route.fulfill({ contentType: 'image/png', body: pixel })
      }
      if (request.resourceType() === 'image') {
        const relative = new URL(request.url()).pathname.replace(/^\/+/, '')
        const image = path.resolve(root, 'public', relative)
        if (
          image.startsWith(path.join(root, 'public') + path.sep) &&
          image.endsWith('.webp') &&
          existsSync(image)
        )
          return route.fulfill({
            contentType: 'image/webp',
            body: readFileSync(image),
          })
        return route.fulfill({ contentType: 'image/png', body: pixel })
      }
      return route.fulfill({ status: 404, body: '' })
    })
    await page.addInitScript(
      ({ key, seats, humans }) => {
        if (!localStorage.getItem(key))
          localStorage.setItem(
            key,
            JSON.stringify({
              version: 9,
              cpuDifficulty: 'normal',
              seed: 432,
              seats,
              humans,
              picks: [],
              events: [],
            }),
          )
      },
      { key, seats, humans },
    )
    const button = (name) => page.getByRole('button', { name, exact: true })
    const board = page.getByTestId('superfamous-city-board')
    const cover = button('Ready')
    const seal = button('Seal bid')
    const read = button('Seal adjustment')
    const reward = page.locator('.kr-panes > .sf-panel').last()
    const save = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
    async function inside(locator, label) {
      await locator.waitFor({ state: 'visible' })
      await locator.scrollIntoViewIfNeeded()
      const box = await locator.boundingBox()
      assert.ok(box && box.width > 0 && box.height > 0, label)
      assert.ok(
        box.x >= -1 &&
          box.y >= -1 &&
          box.x + box.width <= width + 1 &&
          box.y + box.height <= height + 1,
        label + ' clipped: ' + JSON.stringify(box),
      )
    }
    async function handoff() {
      if (await cover.isVisible()) {
        assert.equal(await board.count(), 0)
        await inside(cover, 'hotseat curtain')
        await cover.click()
      }
    }
    try {
      await page.goto(
        'https://superfamous.test/?seats=' + seats + '&humans=' + humans,
      )
      for (let player = 0; player < humans; player += 1) {
        await handoff()
        const pick = page.getByRole('button', { name: /^Choose / }).first()
        await inside(pick, 'starter pick')
        await pick.click()
      }
      for (let round = 1; round <= 8; round += 1) {
        for (let player = 0; player < humans; player += 1) {
          await handoff()
          await inside(board, 'seven-location board')
          assert.equal(await board.locator('article').count(), 7)
          const scheme = board.getByTestId('superfamous-scheme-space')
          await inside(scheme, 'separate public scheme space')
          assert.equal(await scheme.getByRole('button').count(), 0)
          assert.match(await scheme.innerText(), /No bid/i)
          const capacities = await board
            .getByTestId('superfamous-reward-spaces')
            .evaluateAll((nodes) =>
              nodes.map(
                (node) => node.querySelectorAll('.sf-city-space').length,
              ),
            )
          assert.deepEqual(
            capacities,
            seats === 4 ? [2, 2, 2, 2, 1, 1, 2] : [1, 1, 1, 1, 1, 1, 1],
          )
          for (const card of await board.locator('article').all())
            await inside(card, 'location card')
          if (round === 1)
            assert.equal(
              await board.getByTestId('superfamous-doom-incident').count(),
              1,
            )
          await inside(seal, 'seal bid')
          const location = page
            .getByTestId('superfamous-location-villain')
            .getByRole('button')
          await inside(location, 'villain recovery activity')
          await location.click()
          await button('+ token').click()
          await button('+ token').click()
          await button('− token').click()
          await button('+ token').click()
          assert.equal(
            await board
              .locator('.sf-city-bid')
              .first()
              .evaluate((node) => getComputedStyle(node).animationName),
            'none',
          )
          if (round === 1) {
            await page.waitForFunction(
              ({ key, player }) =>
                JSON.parse(localStorage.getItem(key))?.draft?.seat === player,
              { key, player },
            )
            const draftBefore = (await save()).draft
            assert.equal(draftBefore.allocations[0].tokens, 2)
            await page.reload()
            if (humans > 1) {
              await cover.waitFor()
              assert.equal(await board.count(), 0)
            }
            await handoff()
            await inside(seal, 'resumed unsealed bid')
            assert.deepEqual((await save()).draft, draftBefore)
            assert.equal(await board.locator('.sf-city-bid').count(), 1)
            assert.equal(await board.locator('.is-selected').count(), 1)
          }
          await seal.click()
          assert.equal((await save()).draft, undefined)
        }
        for (let attempt = 0; attempt < 100; attempt += 1) {
          await handoff()
          const next = button(round === 8 ? 'Final standings' : 'Next round')
          if (await next.isVisible()) {
            const metrics = await page.evaluate(
              (key) => window.sfJournalMetrics(key),
              key,
            )
            assert.equal(metrics.phase, 'reward')
            assert.equal(metrics.round, round)
            assert.equal(
              await page.getByTestId('superfamous-showdown-comic').count(),
              metrics.contested,
            )
            roundMetrics.push(metrics)
            await inside(next, 'advance round')
            await next.click()
            break
          }
          if (await read.isVisible()) {
            await inside(read, 'psychic adjustment')
            await read.click()
          } else {
            const choices = reward.getByRole('button')
            await choices.first().waitFor()
            const foil = reward.getByRole('button', { name: 'Foil · heroic' })
            const choice = (await foil.count()) ? foil : choices.last()
            await inside(choice, 'reward decision')
            await choice.click()
          }
          assert.ok(attempt < 99, 'reward loop did not terminate')
        }
        const journal = await save()
        assert.equal(
          journal.events.filter((event) => event.type === 'advance').length,
          round,
        )
        if (round === 3) {
          await page.screenshot({
            path: path.join(out, width + '-round-3.png'),
          })
          await page.reload()
          await handoff()
          await inside(seal, 'resumed bid')
          assert.deepEqual(await save(), journal)
        }
      }
      await inside(button('Back to Versus'), 'final standings')
      assert.equal(await page.getByText(/Final dossier · Place/).count(), seats)
      assert.equal(await page.getByText('The fame awards').count(), 1)
      const matchElapsedMs = Date.now() - started
      assert.equal(roundMetrics.length, 8)
      const journal = await save()
      assert.equal(journal.picks.length, humans)
      assert.equal(journal.version, 9)
      assert.equal(journal.cpuDifficulty, 'normal')
      assert.equal(
        journal.events.filter((event) => event.type === 'advance').length,
        8,
      )
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      )
      assert.deepEqual(errors, [])
      await page.screenshot({ path: path.join(out, width + '-final.png') })
      // Force a real replayed psychic window instead of depending on a
      // random identity or a CPU requesting one in the ordinary smoke game.
      await page.goto('https://superfamous.test/?seats=2&humans=2&psychic=1')
      await cover.waitFor()
      assert.equal(await board.count(), 0)
      assert.equal(
        await page.getByTestId('superfamous-psychic-tokens').count(),
        0,
      )
      await handoff()
      await inside(board, 'psychic board')
      await inside(read, 'seal psychic adjustment')
      assert.equal(await board.locator('article').count(), 7)
      const marker = board.getByTestId('superfamous-psychic-tokens')
      assert.equal(await marker.count(), 1)
      assert.match(await marker.innerText(), /Read: 1/)
      assert.equal(
        await page
          .getByTestId('superfamous-location-villain')
          .locator('.sf-city-bid')
          .count(),
        0,
      )
      assert.equal(
        await page
          .getByTestId('superfamous-location-training')
          .locator('.sf-city-bid')
          .count(),
        1,
      )
      assert.equal(
        await marker.evaluate((node) => getComputedStyle(node).animationName),
        'none',
      )
      assert.deepEqual(errors, [])
      await read.click()
      assert.equal(
        await page.getByTestId('superfamous-psychic-tokens').count(),
        0,
      )
      const standardBefore = await save()
      await page.goto(
        'https://superfamous.test/?seats=2&humans=1&legacy-fixture=1',
      )
      const branch = page.getByTestId('superfamous-legacy-choice-spotlight')
      await inside(branch, 'Legacy chapter choice')
      await branch.click()
      await inside(seal, 'Legacy second act bid')
      await page.reload()
      await inside(seal, 'Legacy resumed second act')
      assert.match(
        await page.getByTestId('superfamous-city-versus').innerText(),
        /Act 2\/3/,
      )
      assert.deepEqual(await save(), standardBefore)
      assert.deepEqual(errors, [])
      results.push({
        width,
        height,
        seats,
        humans,
        completedRounds: 8,
        matchElapsedMs,
        deadRounds: roundMetrics.filter(
          (r) => r.claimed === 0 && r.cleared === 0,
        ).length,
        noConflictRounds: roundMetrics.filter((r) => r.contested === 0).length,
        claims: roundMetrics.reduce((n, r) => n + r.claimed, 0),
        contestedClaims: roundMetrics.reduce(
          (n, r) => n + r.contestedClaims,
          0,
        ),
        leadChanges: roundMetrics
          .slice(1)
          .filter(
            (r, i) => r.leaders.join(',') !== roundMetrics[i].leaders.join(','),
          ).length,
        roundMetrics,
        replayed: true,
      })
    } finally {
      await page.screenshot({ path: path.join(out, width + '-last.png') })
      await context.close()
    }
  }
} finally {
  writeFileSync(
    path.join(out, 'results.json'),
    JSON.stringify(results, null, 2),
  )
  await browser.close()
}
console.log('Superfamous City Versus browser matrix:', JSON.stringify(results))
