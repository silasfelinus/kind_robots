import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  ABODE_ITEMS,
  ABODE_SURFACES,
  ABODE_THEMES,
  ABODE_THEME_MAP,
} from '../bespokeAbode/catalog'
import {
  canPlace,
  footprintFor,
  isoToScreen,
  screenToIso,
  sortByDepth,
} from '../bespokeAbode/iso'
import {
  ABODE_MAX_ITEMS,
  ABODE_SLOT_COUNT,
  emptyRoom,
  emptySave,
  newerSave,
  parseAbodeSave,
  parseRoom,
  showcaseRoom,
} from '../bespokeAbode/save'
import { dyePixel } from '../bespokeAbode/render'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const exists = (path: string) => existsSync(new URL(path, root))

let checks = 0
const check = (name: string, fn: () => void) => {
  fn()
  checks++
  console.log('ok -', name)
}

check('iso projection round-trips tile coordinates', () => {
  for (const [x, y] of [
    [0, 0],
    [3, 5],
    [7.5, 2.25],
  ] as const) {
    const screen = isoToScreen(x, y)
    const back = screenToIso(screen.x, screen.y)
    assert.ok(Math.abs(back.x - x) < 1e-9 && Math.abs(back.y - y) < 1e-9)
  }
})

check('facing swaps the footprint', () => {
  assert.deepEqual(footprintFor([3, 1], 0), [3, 1])
  assert.deepEqual(footprintFor([3, 1], 1), [1, 3])
})

check('placement rejects overlaps and out-of-room footprints', () => {
  const sofa = { x: 2, y: 2, w: 3, d: 1 }
  assert.equal(canPlace({ x: 4, y: 2, w: 1, d: 1 }, [sofa], 8, 8), false)
  assert.equal(canPlace({ x: 5, y: 2, w: 1, d: 1 }, [sofa], 8, 8), true)
  assert.equal(canPlace({ x: 6, y: 0, w: 3, d: 1 }, [], 8, 8), false)
  assert.equal(canPlace({ x: -1, y: 0, w: 1, d: 1 }, [], 8, 8), false)
})

check('depth sort draws back pieces before front pieces', () => {
  const back = { id: 'back', x: 1, y: 0, w: 3, d: 1 }
  const front = { id: 'front', x: 2, y: 3, w: 1, d: 1 }
  const side = { id: 'side', x: 5, y: 1, w: 1, d: 1 }
  const order = sortByDepth([front, side, back]).map((entry) => entry.id)
  assert.ok(order.indexOf('back') < order.indexOf('front'))
  const wide = { id: 'wide', x: 0, y: 4, w: 4, d: 1 }
  const tall = { id: 'tall', x: 4, y: 0, w: 1, d: 6 }
  const pair = sortByDepth([tall, wide]).map((entry) => entry.id)
  assert.equal(pair.indexOf('wide') < pair.indexOf('tall'), true)
})

check('catalog covers all six launch styles with real art files', () => {
  assert.deepEqual(ABODE_THEMES.map((theme) => theme.key).sort(), [
    'conventional',
    'haunted',
    'kawaii',
    'opulent',
    'treehouse',
    'villain',
  ])
  for (const theme of ABODE_THEMES) {
    assert.ok(
      ABODE_ITEMS.some((item) => item.theme === theme.key),
      theme.key + ' has items',
    )
    assert.ok(
      ABODE_ITEMS.some((item) => item.key === theme.signature),
      theme.key + ' signature exists',
    )
  }
  for (const item of ABODE_ITEMS) {
    assert.ok(exists('public' + item.src), 'missing ' + item.src)
    assert.ok(item.artImageId > 0)
    assert.ok(!item.src.endsWith('.svg'))
  }
  for (const surface of ABODE_SURFACES)
    if (surface.src)
      assert.ok(exists('public' + surface.src), 'missing ' + surface.src)
})

check(
  'parseRoom drops unknown items, overlaps and out-of-bounds pieces',
  () => {
    const room = parseRoom({
      ...emptyRoom('kawaii', 8),
      name: '<b>My room</b>',
      items: [
        {
          uid: 'a',
          item: 'kawaii-bunny-armchair',
          x: 1,
          y: 1,
          facing: 0,
          scale: 1,
        },
        {
          uid: 'b',
          item: 'kawaii-bunny-armchair',
          x: 1,
          y: 1,
          facing: 0,
          scale: 1,
        },
        { uid: 'c', item: 'not-a-real-item', x: 3, y: 3, facing: 0, scale: 1 },
        {
          uid: 'd',
          item: 'conventional-three-seat-sofa',
          x: 7,
          y: 0,
          facing: 0,
          scale: 9,
        },
        {
          uid: 'a',
          item: 'treehouse-mushroom-stool',
          x: 5,
          y: 5,
          facing: 1,
          scale: 9,
          dye: { hue: 400, sat: 5, light: 2 },
        },
      ],
    })
    assert.ok(room)
    assert.equal(room.name.includes('<'), false)
    assert.equal(room.items.length, 3)
    const stool = room.items.find(
      (item) => item.item === 'treehouse-mushroom-stool',
    )!
    assert.notEqual(stool.uid, 'a')
    assert.equal(stool.scale, 1.5)
    assert.deepEqual(stool.dye, { hue: 360, sat: 2, light: 0.5 })
    const sofa = room.items.find(
      (item) => item.item === 'conventional-three-seat-sofa',
    )!
    assert.equal(sofa.x + 3 <= room.width, true)
  },
)

check('parseRoom caps pieces per room', () => {
  const items = Array.from({ length: ABODE_MAX_ITEMS + 50 }, (_, index) => ({
    uid: 'i' + index,
    item: 'treehouse-mushroom-stool',
    x: index % 10,
    y: Math.floor(index / 10) % 10,
    facing: 0,
    scale: 1,
  }))
  const room = parseRoom({
    ...emptyRoom('treehouse', 10),
    width: 10,
    depth: 10,
    items,
  })
  assert.ok(room && room.items.length <= 100)
})

check(
  'save documents validate, keep three slots and pick the newer copy',
  () => {
    assert.equal(parseAbodeSave({ version: 2, slots: [] }), null)
    assert.equal(parseAbodeSave('nope'), null)
    const save = emptySave()
    assert.equal(save.slots.length, ABODE_SLOT_COUNT)
    save.slots[1] = {
      id: 'x',
      name: 'Lair',
      savedAt: new Date().toISOString(),
      room: showcaseRoom('villain'),
      starter: ['place', 'bogus'],
    }
    save.activeSlot = 1
    save.updatedAt = new Date().toISOString()
    const parsed = parseAbodeSave(JSON.parse(JSON.stringify(save)))
    assert.ok(parsed)
    assert.equal(parsed.activeSlot, 1)
    assert.deepEqual(parsed.slots[1]?.starter, ['place'])
    assert.equal(parsed.slots[0], null)
    const older = { ...parsed, updatedAt: new Date(0).toISOString() }
    assert.equal(newerSave(older, parsed), 'remote')
    assert.equal(newerSave(parsed, null), 'local')
    assert.equal(parseAbodeSave({ ...parsed, activeSlot: 0 })?.activeSlot, null)
  },
)

check('every showcase room is valid and furnished', () => {
  for (const theme of ABODE_THEMES) {
    const room = showcaseRoom(theme.key)
    assert.ok(room.items.length >= 3, theme.key + ' showcase furnished')
    assert.equal(room.wall.surface, ABODE_THEME_MAP[theme.key].wall.surface)
  }
})

check('dyes recolour while preserving relative lightness', () => {
  const dark = dyePixel(40, 40, 40, { hue: 200, sat: 1.2, light: 0 })
  const light = dyePixel(220, 220, 220, { hue: 200, sat: 1.2, light: 0 })
  assert.ok(dark.reduce((a, b) => a + b) < light.reduce((a, b) => a + b))
  const [r, , b] = dyePixel(200, 170, 150, { hue: 210, sat: 1.3, light: 0 })
  assert.ok(b > r, 'sky dye turns blue')
})

check('save API is account-scoped, revisioned and size-capped', () => {
  const put = read('server/api/bespoke-abode/save.put.ts')
  const get = read('server/api/bespoke-abode/save.get.ts')
  for (const source of [put, get]) {
    assert.match(source, /requireHumanApiUser/)
    assert.match(source, /user\.isGuest \|\| user\.id === 10/)
    assert.match(source, /ABODE_GAME_SLUG/)
  }
  assert.match(put, /parseAbodeSave\(input\.save\)/)
  assert.match(put, /ABODE_MAX_BYTES/)
  assert.match(put, /revision: prior/)
  assert.match(put, /statusCode: 409/)
})

check(
  'admin route, tab and store are wired without direct API calls in components',
  () => {
    const tab = read('content/channels/admin/bespoke-abode.md')
    assert.match(tab, /route: \/admin\/bespoke-abode/)
    assert.match(tab, /requiredRole: ADMIN/)
    const page = read('pages/admin/bespoke-abode.vue')
    assert.match(page, /class="kr-surface/)
    assert.match(page, /<header-page-bar/)
    for (const name of [
      'abode-stage',
      'abode-title-screen',
      'abode-designer',
      'abode-catalog',
      'abode-inspector',
      'abode-sheet',
    ]) {
      const source = read(`components/bespoke-abode/${name}.vue`)
      assert.doesNotMatch(source, /\$fetch|localStorage|performFetch/, name)
    }
    const store = read('stores/bespokeAbodeStore.ts')
    assert.match(store, /\/api\/bespoke-abode\/save/)
    assert.match(store, /expectedRevision/)
  },
)

console.log(`\n${checks} Bespoke Abode checks passed`)
