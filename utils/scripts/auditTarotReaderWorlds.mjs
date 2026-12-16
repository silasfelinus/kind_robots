import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const base = (process.env.TAROT_AUDIT_BASE || 'https://kindrobots.org').replace(
  /\/$/,
  '',
)
const shots = process.env.TAROT_AUDIT_SHOTS || 'tarot-audit-shots'
const worlds = [
  ['kind', 'Kind Tarot', 'kind-tarot'],
  ['celestine', 'The Dawn Observatory', 'tarot-dawn'],
  ['sprocket', 'The Midnight Cabaret', 'tarot-cabaret'],
  ['nocturne', 'The Moonlit Archive', 'tarot-archive'],
  ['cosmic-rebel', 'Pirate Signal', 'tarot-pirate'],
]
const widths = [
  [390, 844],
  [768, 1024],
  [1440, 900],
  [2560, 1080],
]
const slots = [
  'scenes-hero',
  'scenes-readings',
  'scenes-horoscope',
  'scenes-chart',
  'scenes-deck',
  'scenes-collection',
  'scenes-journal',
  'scenes-circle',
  'ornaments-reading-mat',
  'ornaments-frame',
]
const expectedDecks = ['superkate', 'kind-robots', 'zuzu']
// Original Kind world retains its established public UI art as a fallback.
// The four new worlds still require their own guest-visible job images.
const kindFallback = {
  hero: '/images/generated/2026/11/artimage-283289-a7b50e0b.webp',
  horoscope: '/images/generated/2026/11/artimage-283292-96a576d0.webp',
  deck: '/images/generated/2026/11/artimage-283294-ed5f41e6.webp',
  collection: '/images/generated/2026/11/artimage-283295-09b9157c.webp',
}
const failures = []
const observations = []
const record = (check, error) => {
  failures.push({ check, error: String(error).slice(0, 1000) })
}
const check = async (label, action) => {
  try {
    await action()
  } catch (error) {
    record(label, error)
  }
}

await mkdir(shots, { recursive: true })
const browser = await chromium.launch()
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  const apiArt = await context.request.get(base + '/api/tarot/interface-art')
  const apiDeck = await context.request.get(base + '/api/tarot/reader')
  assert.ok(apiArt.ok(), 'Interface art endpoint failed')
  assert.ok(apiDeck.ok(), 'Public deck endpoint failed')
  const artBody = await apiArt.json()
  const deckBody = await apiDeck.json()
  assert.equal(artBody.success, true)
  assert.equal(deckBody.success, true)
  const art = artBody.data
  const decks = deckBody.data
  await check('all three decks available to guests', async () => {
    for (const slug of expectedDecks) {
      const deck = decks.find((entry) => entry.slug === slug)
      assert.ok(deck, 'Missing public deck ' + slug)
      assert.equal(deck.cards.length, 78, slug)
      assert.equal(new Set(deck.cards.map((card) => card.oracleId)).size, 78)
      for (const card of deck.cards) {
        assert.deepEqual(Object.keys(card).sort(), [
          'imageUrl',
          'key',
          'oracleId',
          'title',
        ])
      }
    }
  })
  const urls = new Set()
  for (const [id] of worlds.slice(1)) {
    for (const slot of slots) {
      const key = id + '-' + slot
      await check('guest art ' + key, async () => {
        const path = art[key]
        assert.ok(
          typeof path === 'string' &&
            (path.startsWith('/images/') ||
              path.startsWith('/api/art/image/archive/')),
          'Missing guest-accessible image',
        )
        assert.ok(!urls.has(path), 'Reused world image ' + path)
        urls.add(path)
        const response = await context.request.get(base + path)
        try {
          assert.ok(response.ok(), 'Image HTTP ' + response.status())
          assert.match(response.headers()['content-type'] || '', /^image\//)
          assert.ok((await response.body()).length > 1000, 'Empty image')
        } finally {
          await response.dispose()
        }
      })
    }
  }

  const root = page.getByTestId('tarot-reader')
  const sanctuary = root.locator('.sanctuary')
  const deck = root.getByTestId('tarot-welcome-deck')
  const guide = (index) => sanctuary.locator('.sanctuary-guide').nth(index)
  const openWelcome = async () => {
    if (!(await sanctuary.isVisible())) {
      const select = page.getByTestId('tarot-view-select')
      if (await select.isVisible()) {
        await select.selectOption('welcome')
      } else {
        await page
          .getByTestId('tarot-view-tabs')
          .getByRole('tab', { name: 'Welcome', exact: true })
          .click()
      }
    }
    await sanctuary.waitFor({ state: 'visible' })
  }
  const selectWorld = async (index) => {
    const [id, title, theme] = worlds[index]
    await openWelcome()
    await guide(index).click()
    await page.waitForFunction(
      ({ id, theme }) => {
        const root = document.querySelector('[data-testid="tarot-reader"]')
        return root?.dataset.readerWorld === id && root.dataset.theme === theme
      },
      { id, theme },
    )
    assert.equal(
      (await sanctuary.locator('.sanctuary-title').textContent())?.trim(),
      title,
    )
    assert.equal(await guide(index).getAttribute('aria-pressed'), 'true')
  }
  const measure = async (label, selectors) => {
    const result = await page.evaluate((selectors) => {
      const root = document.querySelector('[data-testid="tarot-reader"]')
      const bounds = root.getBoundingClientRect()
      const rects = selectors.flatMap((selector) =>
        Array.from(root.querySelectorAll(selector)).map((element) => {
          const rect = element.getBoundingClientRect()
          return {
            selector,
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
            width: rect.width,
            height: rect.height,
          }
        }),
      )
      return {
        width: innerWidth,
        height: innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        bounds: {
          left: bounds.left,
          right: bounds.right,
          top: bounds.top,
          bottom: bounds.bottom,
        },
        rects,
      }
    }, selectors)
    observations.push({ label, ...result })
    await page.screenshot({ path: shots + '/' + label + '.png' })
    assert.ok(result.scrollWidth <= result.width + 2, 'Page scrolls sideways')
    for (const selector of selectors) {
      assert.ok(
        result.rects.some((rect) => rect.selector === selector),
        'Missing layout target: ' + selector,
      )
    }
    for (const r of result.rects) {
      assert.ok(
        r.width >= 20 && r.height >= 20,
        r.selector + ' is missing or crushed',
      )
      assert.ok(
        r.left >= result.bounds.left - 2 &&
          r.right <= result.bounds.right + 2 &&
          r.top >= result.bounds.top - 2 &&
          r.bottom <= result.bounds.bottom + 2,
        r.selector + ' extends outside the tarot console',
      )
    }
  }
  const assertHero = async (id) => {
    const expected =
      id === 'kind'
        ? art['scenes-hero'] || kindFallback.hero
        : art[id + '-scenes-hero']
    assert.ok(expected, 'Missing hero art for ' + id)
    const image = sanctuary.locator('.sanctuary-hero-art')
    await page.waitForFunction((expected) => {
      const img = document.querySelector('.sanctuary-hero-art')
      return (
        img?.getAttribute('src') === expected &&
        img.complete &&
        img.naturalWidth > 0
      )
    }, expected)
    assert.equal(await image.getAttribute('src'), expected)
  }

  await page.goto(base + '/play/tarot', { waitUntil: 'domcontentloaded' })
  await sanctuary.waitFor({ state: 'visible', timeout: 60000 })
  await check('default deck and guest studio access', async () => {
    await page.waitForFunction(() =>
      [
        ...document.querySelectorAll(
          '[data-testid="tarot-welcome-deck"] option',
        ),
      ].some((option) => option.value === 'superkate'),
    )
    assert.equal(await deck.inputValue(), 'superkate')
    assert.equal(await page.getByTestId('tarot-studio-link').count(), 0)
    await deck.selectOption('zuzu')
  })
  for (const [width, height] of widths) {
    await page.setViewportSize({ width, height })
    let daily = null
    const prose = new Set()
    for (const [index, [id]] of worlds.entries()) {
      const label = width + '-' + id
      await check(label + ' welcome', async () => {
        await selectWorld(index)
        assert.equal(await deck.inputValue(), 'zuzu')
        await measure(label + '-welcome', [
          '.sanctuary-hero-art',
          '[data-testid="tarot-enter-reading"]',
          '[data-testid="tarot-welcome-deck"]',
          '.sanctuary-guide',
          '[data-room]',
          '.sanctuary-room-art',
        ])
      })
      await check(label + ' welcome artwork', async () => {
        await selectWorld(index)
        await assertHero(id)
        const rooms = sanctuary.locator('[data-room]')
        assert.equal(await rooms.count(), 3)
        for (const room of ['horoscope', 'deck', 'collection']) {
          const expected =
            id === 'kind'
              ? art['scenes-' + room] || kindFallback[room]
              : art[id + '-scenes-' + room]
          assert.ok(expected, 'Missing room art ' + room)
          const roomImage = sanctuary
            .locator('[data-room="' + room + '"] .sanctuary-room-art img')
            .first()
          await roomImage.waitFor({ state: 'visible' })
          await roomImage.evaluate((img) => img.decode())
          assert.equal(await roomImage.getAttribute('src'), expected)
          assert.ok(await roomImage.evaluate((img) => img.naturalWidth > 0))
        }
        await page.screenshot({ path: shots + '/' + label + '-art.png' })
      })
      await check(label + ' daily reading', async () => {
        await selectWorld(index)
        await root.getByTestId('tarot-enter-reading').click()
        const cardsButton = root.getByRole('button', {
          name: 'Your cards',
          exact: true,
        })
        if (await cardsButton.isVisible()) await cardsButton.click()
        const card = root.locator('.tarot-slot button').first()
        await card.waitFor({ state: 'visible' })
        const actual = await card.getAttribute('aria-label')
        if (daily === null) daily = actual
        assert.equal(actual, daily, 'Reader switch changed the daily draw')
        await measure(label + '-cards', [
          '.tarot-spread-choice',
          '.tarot-slot button',
        ])
        const readingButton = root.getByRole('button', {
          name: 'Your reading',
          exact: true,
        })
        if (await readingButton.isVisible()) await readingButton.click()
        const interpretation = root.locator('.tarot-interpretation')
        await interpretation.waitFor({ state: 'visible' })
        const wording = await interpretation.innerText()
        assert.ok(!prose.has(wording), 'Reader text did not change')
        prose.add(wording)
        await measure(label + '-reading', ['.tarot-interpretation'])
      })
      if (width === 1440) {
        await check(label + ' room navigation', async () => {
          await openWelcome()
          await sanctuary.locator('[data-room="horoscope"]').click()
          const tabs = root.getByTestId('tarot-observatory-tabs')
          await tabs.waitFor({ state: 'visible' })
          await tabs.getByRole('button', { name: 'Birth chart' }).click()
          await root.getByRole('region', { name: 'Birth chart' }).waitFor()
          await openWelcome()
          await sanctuary.locator('[data-room="deck"]').click()
          await root.getByRole('region', { name: 'The full deck' }).waitFor()
          await openWelcome()
          await sanctuary.locator('[data-room="collection"]').click()
          await root
            .getByRole('region', { name: 'Kind Tarot collection' })
            .waitFor()
          await openWelcome()
        })
      }
    }
  }
  await check('reader and deck persist on reload', async () => {
    await selectWorld(4)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await sanctuary.waitFor({ state: 'visible' })
    assert.equal(await root.getAttribute('data-reader-world'), 'cosmic-rebel')
    assert.equal(await deck.inputValue(), 'zuzu')
  })
  await check('failed hero uses correct reader fallback', async () => {
    await selectWorld(0)
    const failed = art['celestine-scenes-hero']
    assert.ok(failed)
    await page.route(base + failed, (route) => route.abort())
    await selectWorld(1)
    await page.waitForFunction((failed) => {
      const img = document.querySelector('.sanctuary-hero-art')
      return (
        img?.getAttribute('src') !== failed &&
        img?.complete &&
        img.naturalWidth > 0
      )
    }, failed)
    const fallback = await sanctuary
      .locator('.sanctuary-hero-art')
      .getAttribute('src')
    assert.notEqual(fallback, art['scenes-hero'])
    await page.unroute(base + failed)
  })
} catch (error) {
  record('audit setup or navigation', error)
} finally {
  await browser.close()
  const report = { base, failures, observations }
  await writeFile(shots + '/report.json', JSON.stringify(report, null, 2))
  console.log(JSON.stringify({ failures, measuredViews: observations.length }))
}
assert.equal(failures.length, 0, 'Tarot reader audit found defects; see report')
