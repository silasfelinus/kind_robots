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
  readings: '/images/generated/2026/11/artimage-283291-aaa8a970.webp',
  chart: '/images/generated/2026/11/artimage-283293-88e398d7.webp',
  horoscope: '/images/generated/2026/11/artimage-283292-96a576d0.webp',
  deck: '/images/generated/2026/11/artimage-283294-ed5f41e6.webp',
  collection: '/images/generated/2026/11/artimage-283295-09b9157c.webp',
}
const questScenes = {
  'daily-companion': 'hero',
  'daily-shuffle': 'readings',
  'daily-sky': 'chart',
  'daily-study': 'deck',
  'weekly-spreads': 'hero',
  'weekly-study': 'deck',
  'weekly-sky': 'chart',
  'weekly-draws': 'readings',
  'ever-first-spread': 'readings',
  'ever-chart': 'horoscope',
  'ever-arcana': 'deck',
  'ever-collection': 'collection',
  'ever-wanderer': 'hero',
}
const questPaths = [
  ['daily', 3],
  ['weekly', 3],
  ['evergreen', 5],
]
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
  const questChamber = root.getByTestId('tarot-quest-chamber')
  const questReturn = root.getByTestId('tarot-quest-return')
  const openQuests = async () => {
    await openWelcome()
    await root.getByTestId('tarot-welcome-quests').click()
    await questChamber.waitFor({ state: 'visible' })
  }
  const assertQuestPath = async (id, cadence, count, label) => {
    const path = questChamber.getByTestId('quest-path-' + cadence)
    await path.click()
    assert.equal(await path.getAttribute('aria-pressed'), 'true')
    const group = questChamber.locator('[data-cadence="' + cadence + '"]')
    await group.waitFor({ state: 'visible' })
    const cards = group.locator('li[data-testid^="quest-"]')
    assert.equal(await cards.count(), count, 'Unexpected quest count')
    assert.equal(
      await questChamber.locator('.kr-quests-group:visible').count(),
      1,
      'More than one quest path is displayed',
    )
    const expected = new Set()
    for (const card of await cards.all()) {
      const key = (await card.getAttribute('data-testid')).slice(6)
      const scene = questScenes[key]
      assert.ok(scene, 'Unknown quest ' + key)
      const src =
        id === 'kind'
          ? art['scenes-' + scene] || kindFallback[scene]
          : art[id + '-scenes-' + scene]
      assert.ok(src, 'Missing quest art for ' + key)
      assert.ok(!expected.has(key), 'Duplicate quest ' + key)
      expected.add(key)
      const image = card.locator('.kr-quest-illustration img')
      await image.waitFor({ state: 'visible' })
      await image.evaluate((img) => img.decode())
      assert.equal(await image.getAttribute('src'), src, 'Wrong oracle art')
      assert.ok(await image.evaluate((img) => img.naturalWidth > 0))
      const progress = card.getByRole('progressbar')
      const value = Number(await progress.getAttribute('aria-valuenow'))
      const target = Number(await progress.getAttribute('aria-valuemax'))
      assert.ok(target > 0 && value >= 0 && value <= target)
      const claimed = (await card.getAttribute('class')).includes('is-claimed')
      const claim = card.getByTestId('quest-claim-' + key)
      assert.equal(
        await claim.count(),
        value === target && !claimed ? 1 : 0,
        'Claim action disagrees with quest state',
      )
      await card.scrollIntoViewIfNeeded()
      const box = await card.boundingBox()
      const scroll = await questChamber
        .locator('.kr-quests-groups')
        .boundingBox()
      assert.ok(box && scroll && box.width >= 100 && box.height >= 80)
      assert.ok(
        box.x >= scroll.x - 2 &&
          box.x + box.width <= scroll.x + scroll.width + 2,
        'Quest card overflows its scrolling area',
      )
    }
    await questChamber.locator('.kr-quests-groups').evaluate((el) => {
      el.scrollTop = 0
    })
    await measure(label + '-quests-' + cadence, [
      '[data-testid="tarot-quest-return"]',
      '.kr-quests-head',
      '.kr-quest-paths',
      '.kr-quests-groups',
    ])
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
      await check(label + ' illustrated quest paths', async () => {
        await selectWorld(index)
        await openQuests()
        for (const [cadence, count] of questPaths) {
          await assertQuestPath(id, cadence, count, label)
        }
        // The fixed return must work from the bottom of the lifetime path.
        const last = questChamber
          .locator('[data-cadence="evergreen"] li')
          .last()
        await last.scrollIntoViewIfNeeded()
        await questReturn.focus()
        assert.ok(
          await questReturn.evaluate((el) => el === document.activeElement),
        )
        await questReturn.press('Enter')
        await sanctuary.waitFor({ state: 'visible' })
        assert.equal(await root.getAttribute('data-reader-world'), id)
        assert.equal(await deck.inputValue(), 'zuzu')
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
  await check('guest quest reward claim and reload', async () => {
    await selectWorld(1)
    await root.getByTestId('tarot-enter-reading').click()
    await root.getByRole('button', { name: 'Draw again', exact: true }).click()
    await openQuests()
    await questChamber.getByTestId('quest-path-evergreen').click()
    const stars = questChamber.getByTestId('quest-stars').locator('strong')
    const before = Number(await stars.innerText())
    const claim = questChamber.getByTestId('quest-claim-ever-first-spread')
    await claim.click()
    assert.equal(Number(await stars.innerText()), before + 2)
    assert.equal(await claim.count(), 0, 'Quest can be claimed twice')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await sanctuary.waitFor({ state: 'visible' })
    await openQuests()
    await questChamber.getByTestId('quest-path-evergreen').click()
    assert.equal(Number(await stars.innerText()), before + 2)
    assert.equal(await claim.count(), 0, 'Claim was lost after reload')
    await questReturn.click()
  })
  await check('quest comfort settings', async () => {
    await selectWorld(1)
    await root.getByTestId('tarot-settings-button').click()
    const contrast = root.getByLabel('High contrast', { exact: true })
    const scene = root.getByLabel('Painted scene art above each view')
    await contrast.check()
    await scene.uncheck()
    try {
      await openQuests()
      assert.equal(await root.getAttribute('data-contrast'), 'high')
      assert.equal(
        await questChamber.locator('.kr-quest-illustration').count(),
        0,
      )
      await measure('comfort-quests', [
        '[data-testid="tarot-quest-return"]',
        '.kr-quest-paths',
        '.kr-quests-groups',
      ])
    } finally {
      await openWelcome()
      await root.getByTestId('tarot-settings-button').click()
      await contrast.uncheck()
      await scene.check()
      await openWelcome()
    }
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
