/**
 * The shared choice hand stays inside its own box: every card, at rest and
 * lifted, for 1-10 cards across hand widths from a narrow phone column to a
 * wide desktop panel: untucked, tucked, and with Memory Dungeon's big lift
 * (--hand-focus-scale: 1.32). Run:
 *   node utils/scripts/verifyKrChoiceHandGeometry.browser.test.mjs
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { compileScript, compileStyle, parse } from '@vue/compiler-sfc'
import { chromium } from 'playwright'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const WIDTHS = [280, 340, 390, 520, 768, 1024, 1400]
const COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
// Sub-pixel rounding and the focus ring's 2px outline are not overflow.
const TOLERANCE = 2.5

const entry = [
  "import { createApp, h } from 'vue'",
  "import Hand from '~/components/narrative/kr-choice-hand.vue'",
  `const WIDTHS = ${JSON.stringify(WIDTHS)}`,
  `const COUNTS = ${JSON.stringify(COUNTS)}`,
  'const cells = []',
  'for (const mode of ["flat", "tuck", "lift"]) for (const w of WIDTHS) for (const n of COUNTS) cells.push({ w, n, mode })',
  'const app = createApp({ render: () => h("main", cells.map(({ w, n, mode }) =>',
  '  h("section", { class: "cell", "data-cell": `${w}:${n}:${mode}`, style: { width: w + "px", "--hand-focus-scale": mode === "lift" ? "1.32" : undefined } }, [',
  '    h(Hand, {',
  '      tuck: mode === "tuck", animate: false, dealKey: "geometry", testidPrefix: `c${w}-${n}-${mode}`,',
  '      choices: Array.from({ length: n }, (_, i) => ({ id: "k" + i, label: "Choice " + (i + 1), hint: "A longer hint for card " + (i + 1), icon: "★", badge: "◉ " + i })),',
  '    }),',
  '  ])',
  ')) })',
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
      name: 'kr-choice-hand-geometry',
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

const html =
  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
  scopedStyles.join('\n') +
  'html,body{margin:0;font-family:sans-serif}main{display:flex;flex-direction:column;align-items:flex-start;gap:16rem;padding:14rem 2rem 4rem}.cell{outline:1px dashed #888}' +
  '</style></head><body><div id="app"></div><script>' +
  bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
  '</script></body></html>'

/** Worst horizontal overhang of any card past its hand's box, in px. */
function measure() {
  const rows = []
  for (const cell of document.querySelectorAll('.cell')) {
    const hand = cell.querySelector('.krh').getBoundingClientRect()
    let over = 0
    for (const card of cell.querySelectorAll('.krh-card')) {
      const r = card.getBoundingClientRect()
      over = Math.max(over, hand.left - r.left, r.right - hand.right)
    }
    rows.push({ cell: cell.dataset.cell, over: Math.round(over * 10) / 10 })
  }
  return rows
}

const browser = await chromium.launch({ args: ['--no-sandbox'] })
const failures = []
let checked = 0
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.setContent(html, { waitUntil: 'load' })
  await page.waitForSelector('.krh-card')
  assert.deepEqual(errors, [])

  // At rest.
  for (const row of await page.evaluate(measure)) {
    checked++
    if (row.over > TOLERANCE) failures.push(`rest ${row.cell}: ${row.over}px`)
  }

  // Lifted: the outermost cards grow the most past the edge, so lift each
  // end of every hand (the hand lifts a card on mouseenter or focus).
  for (const side of ['first', 'last']) {
    await page.evaluate((side) => {
      for (const cell of document.querySelectorAll('.cell')) {
        const cards = cell.querySelectorAll('.krh-card')
        const card = side === 'first' ? cards[0] : cards[cards.length - 1]
        card.dispatchEvent(new MouseEvent('mouseenter'))
      }
    }, side)
    await page.waitForTimeout(400)
    assert.equal(
      await page.locator('.krh-card.is-focused').count(),
      WIDTHS.length * COUNTS.length * 3,
      'one lifted card per hand',
    )
    for (const row of await page.evaluate(measure)) {
      checked++
      if (row.over > TOLERANCE)
        failures.push(`lifted ${side} ${row.cell}: ${row.over}px`)
    }
    await page.evaluate(() => {
      for (const card of document.querySelectorAll('.krh-card'))
        card.dispatchEvent(new MouseEvent('mouseleave'))
    })
  }

  // Fitting never collapses a card.
  const narrow = await page.evaluate(() =>
    [...document.querySelectorAll('.cell')].map((cell) => ({
      cell: cell.dataset.cell,
      card: cell.querySelector('.krh-card').getBoundingClientRect().width,
    })),
  )
  for (const { cell, card } of narrow)
    assert.ok(card > 20, `${cell} card collapsed to ${card}px`)
} finally {
  await browser.close()
}

assert.deepEqual(failures, [], failures.join('\n'))
console.log(
  `KrChoiceHand geometry verified: ${checked} hand states, ${WIDTHS.length} widths, 1-${COUNTS.length} cards, untucked, tucked and big-lift`,
)
