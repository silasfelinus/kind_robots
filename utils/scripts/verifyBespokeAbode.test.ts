import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  ABODE_DYES,
  ABODE_ITEMS,
  ABODE_ITEM_MAP,
  ABODE_SURFACES,
  ABODE_THEMES,
  ABODE_THEME_MAP,
  type AbodeItem,
} from '../bespokeAbode/catalog'
import {
  canPlace,
  footprintFor,
  isoToScreen,
  screenToIso,
  sortByDepth,
  WALL_H,
} from '../bespokeAbode/iso'
import {
  ABODE_MAX_ITEMS,
  ABODE_SAVE_VERSION,
  ABODE_SLOT_COUNT,
  emptyRoom,
  emptySave,
  newHome,
  newerSave,
  parseAbodeSave,
  parseProgress,
  parseRoom,
  showcaseRoom,
} from '../bespokeAbode/save'
import {
  fitsInRoom,
  footprintOfPlaced,
  isStretchable,
  supportFor,
  topItemsOn,
} from '../bespokeAbode/placement'
import { flipRoom } from '../bespokeAbode/transform'
import {
  ABODE_SHOP,
  STARTING_COINS,
  STREAK_CAP,
  STREAK_STEP,
  applyEvent,
  buy,
  claimEvergreen,
  claimQuest,
  dailyQuests,
  EVERGREEN_GOALS,
  EVERGREEN_IDS,
  evergreenProgress,
  evergreenReady,
  refreshQuests,
  dayKey,
  emptyProgress,
  extendStreak,
  hasDyePack,
  liveStreak,
  maxRoomSize,
  maxRooms,
  questDefs,
  weekKey,
  weeklyQuests,
} from '../bespokeAbode/progress'
import { earnedAchievements } from '../bespokeAbode/achievements'
import { dyePixel, wallArtSize } from '../bespokeAbode/render'
import { BESPOKE_ABODE_ACHIEVEMENTS } from '../achievements/catalog/main/bespoke-abode'
import {
  ABODE_MEDALS,
  CONTEST_BRIEFS,
  briefFor,
  briefRules,
  cleanShareTitle,
  contestKey,
  eloUpdate,
  meetsBrief,
  previousContestKey,
} from '../bespokeAbode/community'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const exists = (path: string) => existsSync(new URL(path, root))

let checks = 0
const check = (name: string, fn: () => void) => {
  fn()
  checks++
  console.log('ok -', name)
}

const fixture = (
  key: string,
  mount: AbodeItem['mount'],
  footprint: [number, number],
  surface = 0,
): AbodeItem => ({
  key,
  title: key,
  theme: 'conventional',
  category: 'decor',
  mount,
  src: '/bespoke-abode/items/conventional-round-dining-table.webp',
  artImageId: 1,
  footprint,
  fit: 0.9,
  symmetric: true,
  surface,
})
ABODE_ITEM_MAP['fixture-clock'] = fixture('fixture-clock', 'wall', [1, 1])
ABODE_ITEM_MAP['fixture-painting'] = fixture('fixture-painting', 'wall', [2, 1])
ABODE_ITEM_MAP['fixture-rug'] = fixture('fixture-rug', 'rug', [2, 2])
ABODE_ITEM_MAP['fixture-cup'] = fixture('fixture-cup', 'surface', [1, 1])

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

check(
  'mount layers: rugs, tabletops and walls collide only in their layer',
  () => {
    const room = emptyRoom('conventional', 8)
    room.items.push(
      {
        uid: 'table',
        item: 'conventional-round-dining-table',
        x: 2,
        y: 2,
        facing: 0,
        scale: 1,
        dye: null,
      },
      {
        uid: 'rug',
        item: 'fixture-rug',
        x: 2,
        y: 2,
        facing: 0,
        scale: 1,
        dye: null,
      },
    )
    assert.equal(
      fitsInRoom(room, { item: 'fixture-rug', x: 3, y: 3, facing: 0 }),
      false,
      'rugs overlap rugs',
    )
    assert.equal(
      fitsInRoom(room, {
        item: 'kawaii-bunny-armchair',
        x: 3,
        y: 3,
        facing: 0,
      }),
      false,
      'floor pieces overlap the table',
    )
    const cup = {
      uid: 'cup',
      item: 'fixture-cup',
      x: 3,
      y: 3,
      facing: 0 as const,
    }
    assert.equal(fitsInRoom(room, cup), true, 'a cup can sit on the table')
    assert.equal(supportFor(room, cup)?.uid, 'table')
    room.items.push({ ...cup, scale: 1, dye: null })
    assert.deepEqual(
      topItemsOn(room, 'table').map((entry) => entry.uid),
      ['cup'],
    )
    assert.equal(
      fitsInRoom(room, { item: 'fixture-cup', x: 3, y: 3, facing: 0 }),
      false,
      'two cups cannot share one spot',
    )
    assert.equal(
      fitsInRoom(room, { item: 'fixture-cup', x: 6, y: 6, facing: 0 }),
      true,
      'a cup on bare floor is a floor piece',
    )
    assert.equal(
      fitsInRoom(room, { item: 'fixture-painting', x: 7, y: 0, facing: 0 }),
      false,
      'wall pieces stay on the wall',
    )
    room.items.push({
      uid: 'p',
      item: 'fixture-painting',
      x: 2,
      y: 1,
      facing: 0,
      scale: 1,
      dye: null,
    })
    assert.equal(
      fitsInRoom(room, { item: 'fixture-clock', x: 3, y: 1, facing: 0 }),
      false,
    )
    assert.equal(
      fitsInRoom(room, { item: 'fixture-clock', x: 3, y: 2, facing: 0 }),
      true,
      'another height is free',
    )
    assert.equal(
      fitsInRoom(room, { item: 'fixture-clock', x: 3, y: 1, facing: 1 }),
      true,
      'the other wall is free',
    )
    assert.equal(
      fitsInRoom(room, { item: 'fixture-clock', x: 0, y: 3, facing: 0 }),
      false,
      'three wall heights',
    )
  },
)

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
          dye: { hue: 400, sat: 5, light: 2, mode: 'rainbow', hue2: 900 },
        },
      ],
    })
    assert.ok(room)
    assert.equal(room.name.includes('<'), false)
    assert.equal(room.items.length, 2)
    const stool = room.items.find(
      (item) => item.item === 'treehouse-mushroom-stool',
    )!
    assert.notEqual(stool.uid, 'a')
    assert.equal(stool.scale, 1.5)
    assert.deepEqual(stool.dye, {
      hue: 360,
      sat: 2,
      light: 0.5,
      mode: 'rainbow',
      hue2: 360,
    })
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

check('v2 saves hold homes of rooms and progress; v1 saves migrate', () => {
  assert.equal(ABODE_SAVE_VERSION, 2)
  assert.equal(parseAbodeSave({ version: 3, slots: [] }), null)
  assert.equal(parseAbodeSave('nope'), null)
  const v1 = {
    version: 1,
    updatedAt: new Date().toISOString(),
    activeSlot: 0,
    slots: [
      {
        id: 'old',
        name: 'Old lair',
        savedAt: new Date().toISOString(),
        room: showcaseRoom('villain'),
        starter: ['place'],
      },
    ],
  }
  const migrated = parseAbodeSave(JSON.parse(JSON.stringify(v1)))
  assert.ok(migrated)
  assert.equal(migrated.version, 2)
  assert.equal(migrated.slots[0]?.rooms.length, 1)
  assert.equal(migrated.slots[0]?.rooms[0]?.theme, 'villain')
  assert.equal(migrated.progress.coins, STARTING_COINS)

  const save = emptySave()
  assert.equal(save.slots.length, ABODE_SLOT_COUNT)
  const home = newHome('kawaii', 'Pastel place')
  home.rooms.push(emptyRoom('treehouse', 7), emptyRoom('opulent', 9))
  home.activeRoom = 2
  home.starter = ['place', 'bogus' as never]
  save.slots[1] = home
  save.activeSlot = 1
  save.progress.coins = 999
  save.progress.used = ['kawaii-bunny-armchair', 42 as never]
  save.updatedAt = new Date().toISOString()
  const parsed = parseAbodeSave(JSON.parse(JSON.stringify(save)))
  assert.ok(parsed)
  assert.equal(parsed.activeSlot, 1)
  assert.equal(parsed.slots[1]?.rooms.length, 3)
  assert.equal(parsed.slots[1]?.activeRoom, 2)
  assert.deepEqual(parsed.slots[1]?.starter, ['place'])
  assert.equal(parsed.progress.coins, 999)
  assert.deepEqual(parsed.progress.used, ['kawaii-bunny-armchair'])
  const older = { ...parsed, updatedAt: new Date(0).toISOString() }
  assert.equal(newerSave(older, parsed), 'remote')
  assert.equal(newerSave(parsed, null), 'local')
  assert.equal(parseAbodeSave({ ...parsed, activeSlot: 0 })?.activeSlot, null)
})

check('evergreen goals never reset, count real actions and pay once', () => {
  assert.ok(EVERGREEN_GOALS.length >= 5, 'at least five evergreen goals')
  assert.equal(new Set(EVERGREEN_IDS).size, EVERGREEN_GOALS.length)
  const day = new Date('2026-12-01T12:00:00')
  const progress = emptyProgress(day)
  assert.deepEqual(progress.evergreen, [])
  assert.equal(evergreenReady(progress).length, 0)
  const dyes = EVERGREEN_GOALS.find((goal) => goal.id === 'dyes-50')!
  let announced: string[] = []
  for (let step = 0; step < dyes.target; step++)
    announced = applyEvent(progress, { type: 'dye', mode: 'solid' })
  assert.ok(announced.includes(dyes.title), 'announced on the finishing dye')
  assert.equal(evergreenProgress(progress, dyes), dyes.target)
  assert.equal(
    applyEvent(progress, { type: 'dye', mode: 'solid' }).includes(dyes.title),
    false,
    'announced only once',
  )
  assert.deepEqual(
    evergreenReady(progress).map((goal) => goal.id),
    ['dyes-50'],
  )
  assert.equal(claimEvergreen(progress, 'photos-25'), 0, 'unfinished goal')
  const before = progress.coins
  assert.equal(claimEvergreen(progress, 'dyes-50'), dyes.reward)
  assert.equal(progress.coins, before + dyes.reward)
  assert.equal(progress.stats.evergreenDone, 1)
  assert.equal(claimEvergreen(progress, 'dyes-50'), 0, 'claimed once')
  refreshQuests(progress, new Date('2026-12-15T12:00:00'))
  assert.deepEqual(progress.evergreen, ['dyes-50'], 'survives day and week')
  const saved = JSON.parse(JSON.stringify(progress))
  const reloaded = parseProgress(saved)
  assert.deepEqual(reloaded.evergreen, ['dyes-50'])
  assert.equal(reloaded.stats.evergreenDone, 1)
  assert.deepEqual(
    parseProgress({ ...saved, evergreen: ['dyes-50', 'bogus', 7] }).evergreen,
    ['dyes-50'],
  )
  const legacy = { ...saved }
  delete legacy.evergreen
  assert.deepEqual(parseProgress(legacy).evergreen, [], 'older saves load')
  const panel = read('components/bespoke-abode/abode-progress-panel.vue')
  assert.match(panel, /abode-evergreen/)
  assert.match(panel, /abode\.claim\('evergreen'/)
})

check('quests are seeded per day and week, progress and pay out once', () => {
  const day = new Date('2026-12-01T12:00:00')
  assert.equal(dayKey(day), '2026-12-01')
  assert.equal(weekKey(day), '2026-W49')
  assert.deepEqual(
    dailyQuests('2026-12-01').map((quest) => quest.id),
    dailyQuests('2026-12-01').map((quest) => quest.id),
  )
  assert.equal(dailyQuests('2026-12-01').length, 3)
  assert.equal(weeklyQuests('2026-W49').length, 3)
  const progress = emptyProgress(day)
  const [quest] = questDefs(progress).daily
  assert.ok(quest)
  const state = progress.daily.find((entry) => entry.id === quest.id)!
  state.progress = quest.target
  const before = progress.coins
  const bonus = STREAK_STEP * Math.min(1, STREAK_CAP)
  assert.equal(
    claimQuest(progress, 'daily', quest.id),
    quest.reward + bonus,
    'the first daily claim of the day starts the streak',
  )
  assert.equal(progress.coins, before + quest.reward + bonus)
  assert.equal(claimQuest(progress, 'daily', quest.id), 0, 'claimed once')
  assert.equal(progress.stats.dailyDone, 1)
  const fresh = emptyProgress(day)
  applyEvent(fresh, {
    type: 'place',
    item: 'kawaii-bunny-armchair',
    theme: 'kawaii',
    mount: 'floor',
    category: 'seating',
  })
  assert.equal(fresh.stats.placed, 1)
  assert.deepEqual(fresh.used, ['kawaii-bunny-armchair'])
})

check('the Boutique unlocks dye packs, room sizes and rooms in order', () => {
  const progress = emptyProgress()
  assert.equal(hasDyePack(progress, 'basic'), true)
  assert.equal(hasDyePack(progress, 'metal'), false)
  assert.equal(maxRoomSize(progress), 8)
  assert.equal(maxRooms(progress), 2)
  assert.equal(buy(progress, 'size-10'), false, 'needs Roomy Rooms first')
  progress.coins = 5000
  for (const entry of ABODE_SHOP) assert.equal(buy(progress, entry.key), true)
  assert.equal(buy(progress, 'size-9'), false, 'no double purchase')
  assert.equal(hasDyePack(progress, 'gradient'), true)
  assert.equal(maxRoomSize(progress), 10)
  assert.equal(maxRooms(progress), 4)
  assert.ok(ABODE_DYES.some((dye) => dye.mode === 'rainbow'))
})

check('achievements: 30 badges, each awarded once from real deeds', () => {
  assert.equal(BESPOKE_ABODE_ACHIEVEMENTS.length, 30)
  const progress = emptyProgress()
  const home = newHome('kawaii')
  assert.deepEqual(earnedAchievements(progress, home), [])
  progress.stats.placed = 1
  home.starter = ['place', 'move', 'rotate', 'dye', 'walls', 'save']
  const codes = earnedAchievements(progress, home)
  assert.ok(codes.includes('bespoke-abode-first-piece'))
  assert.ok(codes.includes('bespoke-abode-housewarming'))
  progress.awarded.push(...codes)
  assert.deepEqual(earnedAchievements(progress, home), [], 'never twice')
  const room = home.rooms[0]!
  for (let i = 0; i < 15; i++)
    room.items.push({
      uid: 'k' + i,
      item: i % 2 ? 'kawaii-bunny-armchair' : 'kawaii-cloud-lamp',
      x: i % 8,
      y: Math.floor(i / 8),
      facing: 0,
      scale: 1,
      dye: null,
    })
  const themed = earnedAchievements(progress, home)
  assert.ok(themed.includes('bespoke-abode-kawaii-overload'))
  assert.ok(themed.includes('bespoke-abode-cozy-corner'))
  const codesInCatalog = BESPOKE_ABODE_ACHIEVEMENTS.map(
    (entry) => `bespoke-abode-${entry.key}`,
  )
  const evaluator = read('utils/bespokeAbode/achievements.ts')
  for (const code of codesInCatalog)
    assert.ok(evaluator.includes(`'${code}'`), code + ' is evaluated')
})

check('every showcase room is valid and furnished', () => {
  for (const theme of ABODE_THEMES) {
    const room = showcaseRoom(theme.key)
    assert.ok(room.items.length >= 3, theme.key + ' showcase furnished')
    assert.equal(room.wall.surface, ABODE_THEME_MAP[theme.key].wall.surface)
  }
})

check(
  'dyes recolour while preserving lightness; gradients vary by height',
  () => {
    const dark = dyePixel(40, 40, 40, { hue: 200, sat: 1.2, light: 0 })
    const light = dyePixel(220, 220, 220, { hue: 200, sat: 1.2, light: 0 })
    assert.ok(dark.reduce((a, b) => a + b) < light.reduce((a, b) => a + b))
    const [r, , b] = dyePixel(200, 170, 150, { hue: 210, sat: 1.3, light: 0 })
    assert.ok(b > r, 'sky dye turns blue')
    const rainbow = { hue: 0, sat: 1.3, light: 0, mode: 'rainbow' as const }
    assert.notDeepEqual(
      dyePixel(200, 170, 150, rainbow, 0),
      dyePixel(200, 170, 150, rainbow, 0.6),
    )
  },
)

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
  'Request Desk is server-gated to admins and superkate and files AGENT todos',
  () => {
    const guard = read('server/utils/bespokeAbodeDesk.ts')
    assert.match(guard, /auth\.isAdmin/)
    assert.match(guard, /1279/)
    assert.match(guard, /statusCode: 403/)
    const post = read('server/api/bespoke-abode/requests.post.ts')
    const get = read('server/api/bespoke-abode/requests.get.ts')
    for (const source of [post, get]) {
      assert.match(source, /requireHumanApiUser/)
      assert.match(source, /requireAbodeDesk\(auth\)/)
    }
    assert.match(post, /category: 'AGENT'/)
    assert.match(post, /userId: workerUserId\(\)/)
    assert.match(post, /conductorSlug: 'bespoke-abode'/)
    assert.match(get, /auth\.isAdmin\s*\?/)
    const tab = read('content/channels/admin/retired/abode-desk.md')
    assert.match(tab, /route: \/abode-desk/)
    const channels = read('stores/channelContentStore.ts')
    assert.match(channels, /tab\.tabKey === 'abode-desk'/)
    assert.match(tab, /parentTabKey: retired/)
    assert.match(
      read('middleware/navigation-access.global.ts'),
      /to\.path === '\/abode-desk'/,
    )
    assert.match(read('content/abode-desk.md'), /:abode-desk-page/)
  },
)

check(
  'public Play route, tab, chat room and store are wired; components never fetch',
  () => {
    const tab = read('content/channels/arcade/bespoke-abode.md')
    assert.match(tab, /channelKey: arcade/)
    assert.match(tab, /route: \/play\/bespoke-abode/)
    assert.doesNotMatch(tab, /requiredRole/)
    assert.ok(!exists('pages/admin/bespoke-abode.vue'))
    assert.match(
      read('nuxt.config.ts'),
      /'\/admin\/bespoke-abode': \{\s*redirect: \{ to: '\/play\/bespoke-abode'/,
    )
    assert.match(
      read('utils/projectPlacements.ts'),
      /route: '\/play\/bespoke-abode'/,
    )
    for (const art of [
      'splash',
      'highlight',
      'link-preview',
      'tutorial',
      'icon',
    ]) {
      assert.ok(exists(`public/bespoke-abode/front/${art}.webp`), art)
    }
    assert.match(tab, /image: \/images\/channels\/arcade\/bespoke-abode\.webp/)
    assert.match(
      read('components/home/home-visitor-directory.vue'),
      /image: '\/bespoke-abode\/front\/highlight\.webp'/,
    )
    assert.match(
      read('utils/sharePreview.ts'),
      /image: '\/bespoke-abode\/front\/link-preview\.webp'/,
    )
    const page = read('pages/play/bespoke-abode.vue')
    assert.match(page, /class="kr-surface/)
    assert.match(page, /<header-page-bar/)
    for (const name of [
      'abode-stage',
      'abode-title-screen',
      'abode-designer',
      'abode-catalog',
      'abode-inspector',
      'abode-sheet',
      'abode-progress-panel',
      'abode-album-panel',
      'abode-home-panel',
      'abode-request-desk',
      'abode-desk-page',
    ]) {
      const source = read(`components/bespoke-abode/${name}.vue`)
      assert.doesNotMatch(source, /\$fetch|localStorage|performFetch/, name)
    }
    assert.match(read('utils/community/rooms.ts'), /slug: 'bespoke-abode'/)
    assert.match(
      read('components/bespoke-abode/abode-sheet.vue'),
      /<kr-group-chat room="bespoke-abode"/,
    )
    const store = read('stores/bespokeAbodeStore.ts')
    assert.match(store, /\/api\/bespoke-abode\/save/)
    assert.match(store, /\/api\/bespoke-abode\/requests/)
    assert.match(store, /expectedRevision/)
    assert.match(store, /rewardAchievementByCode/)
  },
)

check('weekly contest briefs rotate by ISO week and check rooms fairly', () => {
  const now = new Date('2026-12-02T12:00:00')
  assert.equal(contestKey(now), '2026-W49')
  assert.equal(previousContestKey(now), '2026-W48')
  assert.equal(briefFor('2026-W49').key, briefFor('2026-W49').key)
  assert.ok(CONTEST_BRIEFS.length >= 12)
  for (const brief of CONTEST_BRIEFS)
    assert.ok(briefRules(brief).length >= 2, brief.key)
  const brief = CONTEST_BRIEFS.find(
    (entry) => entry.key === 'kawaii-sleepover',
  )!
  const room = emptyRoom('kawaii', 8)
  assert.deepEqual(meetsBrief(brief, room).missing, ['pieces'])
  for (let i = 0; i < 10; i++)
    room.items.push({
      uid: 'k' + i,
      item: 'kawaii-bunny-armchair',
      x: i % 8,
      y: Math.floor(i / 8) * 2,
      facing: 0,
      scale: 1,
      dye: null,
    })
  assert.equal(meetsBrief(brief, room).ok, true)
  assert.deepEqual(meetsBrief(brief, { ...room, theme: 'villain' }).missing, [
    'room style',
  ])
  const tiny = CONTEST_BRIEFS.find((entry) => entry.key === 'tiny-home')!
  assert.ok(meetsBrief(tiny, room).missing.includes('room size'))
})

check('pairwise judging moves Elo scores toward the preferred room', () => {
  const even = eloUpdate(1000, 1000)
  assert.ok(even.winner > 1000 && even.loser < 1000)
  assert.ok(Math.abs(even.winner + even.loser - 2000) < 1e-9)
  const upset = eloUpdate(900, 1100)
  assert.ok(upset.winner - 900 > even.winner - 1000, 'upsets move further')
  assert.equal(cleanShareTitle('  <b>Hi</b>  there ', 'x'), 'bHi/b there')
  assert.equal(cleanShareTitle('', 'Fallback'), 'Fallback')
})

check(
  'community API: signed-in, owner-scoped, rate-limited, additive schema',
  () => {
    const post = read('server/api/bespoke-abode/shares/index.post.ts')
    assert.match(post, /parseRoom\(input\.room\)/)
    assert.match(post, /SHARES_PER_DAY/)
    assert.match(post, /isMaturityRestricted\(user\)/)
    assert.match(post, /user\.isGuest \|\| user\.id === 10/)
    const remove = read('server/api/bespoke-abode/shares/[id].delete.ts')
    assert.match(remove, /share\.userId !== auth\.user\.id && !auth\.isAdmin/)
    assert.match(remove, /hiddenAt: new Date\(\)/)
    const like = read('server/api/bespoke-abode/shares/[id]/like.post.ts')
    assert.match(like, /cannot like your own room/)
    const vote = read('server/api/bespoke-abode/contest/vote.post.ts')
    assert.match(vote, /cannot judge your own room/)
    assert.match(vote, /already judged this pair/)
    assert.match(vote, /VOTES_PER_DAY/)
    assert.match(vote, /eloUpdate/)
    const enter = read('server/api/bespoke-abode/contest/enter.post.ts')
    assert.match(enter, /meetsBrief/)
    assert.match(enter, /userId: user\.id/)
    const migration = read(
      'prisma/migrations/20261129220000_bespoke_abode_community/migration.sql',
    )
    assert.match(migration, /CREATE TABLE `AbodeShare`/)
    assert.doesNotMatch(migration, /DROP|ALTER TABLE `(?!AbodeLike)/)
    const purge = read('server/utils/userPurge.ts')
    for (const model of ['abodeShare', 'abodeLike', 'abodeVote'])
      assert.match(purge, new RegExp(`tx\\.${model}\\.deleteMany`))
    const community = read('stores/bespokeAbodeCommunityStore.ts')
    assert.match(community, /\/api\/bespoke-abode\/contest\/vote/)
    for (const name of [
      'abode-gallery-panel',
      'abode-contest-panel',
      'abode-share-panel',
    ])
      assert.doesNotMatch(
        read(`components/bespoke-abode/${name}.vue`),
        /\$fetch|localStorage|performFetch/,
        name,
      )
  },
)

check(
  'stretchable pieces grow along their long axis; flips are reversible',
  () => {
    const sofa = ABODE_ITEM_MAP['conventional-three-seat-sofa']
    assert.equal(isStretchable(sofa), true)
    assert.equal(isStretchable(ABODE_ITEM_MAP['kawaii-bunny-armchair']), false)
    const long = {
      item: 'conventional-three-seat-sofa',
      x: 1,
      y: 1,
      facing: 0 as const,
      length: 2,
    }
    assert.deepEqual(footprintOfPlaced(long), { x: 1, y: 1, w: 5, d: 1 })
    assert.deepEqual(footprintOfPlaced({ ...long, facing: 1 }), {
      x: 1,
      y: 1,
      w: 1,
      d: 5,
    })
    const room = parseRoom({
      ...emptyRoom('conventional', 8),
      items: [
        { uid: 's', ...long, scale: 1 },
        {
          uid: 'c',
          item: 'kawaii-bunny-armchair',
          x: 0,
          y: 3,
          facing: 0,
          scale: 1,
          length: 3,
        },
        {
          uid: 't',
          item: 'treehouse-mushroom-stool',
          x: 4,
          y: 1,
          facing: 0,
          scale: 1,
        },
      ],
    })!
    assert.equal(room.items.find((item) => item.uid === 's')?.length, 2)
    assert.equal(room.items.find((item) => item.uid === 'c')?.length, undefined)
    assert.equal(
      room.items.some((item) => item.uid === 't'),
      false,
      'stool overlaps the long sofa',
    )
    room.items.push({
      uid: 'w',
      item: 'fixture-clock',
      x: 3,
      y: 1,
      facing: 0,
      scale: 1,
      dye: null,
    })
    room.width = 8
    room.depth = 7
    const before = JSON.stringify(room)
    flipRoom(room)
    assert.equal(room.width, 7)
    const flippedSofa = room.items.find((item) => item.uid === 's')!
    assert.deepEqual(
      [flippedSofa.x, flippedSofa.y, flippedSofa.facing],
      [1, 1, 1],
    )
    assert.equal(room.items.find((item) => item.uid === 'w')!.facing, 1)
    flipRoom(room)
    assert.equal(JSON.stringify(room), before)
  },
)

check('per-part dye: masks ship with pieces and trim/accent dyes save', () => {
  for (const item of ABODE_ITEMS)
    if (item.mask)
      assert.ok(exists('public' + item.mask), 'missing ' + item.mask)
  assert.ok(ABODE_ITEMS.filter((item) => item.mask).length >= 12)
  const room = parseRoom({
    ...emptyRoom('opulent', 8),
    items: [
      {
        uid: 'c',
        item: 'opulent-velvet-chaise',
        x: 1,
        y: 1,
        facing: 0,
        scale: 1,
        dye: { hue: 180, sat: 1.2, light: 0 },
        trim: { hue: 45, sat: 1.1, light: 0.04, mode: 'metal' },
        accent: 'nope',
      },
    ],
  })!
  const chaise = room.items[0]!
  assert.equal(chaise.dye?.hue, 180)
  assert.equal(chaise.trim?.mode, 'metal')
  assert.equal(chaise.accent, undefined)
})

check('pieces with a back render turn through four facings', () => {
  ABODE_ITEM_MAP['fixture-desk'] = {
    ...fixture('fixture-desk', 'floor', [2, 1]),
    back: '/bespoke-abode/items/conventional-round-dining-table.webp',
  }
  const room = parseRoom({
    ...emptyRoom('conventional', 8),
    items: [
      { uid: 'd', item: 'fixture-desk', x: 1, y: 1, facing: 3, scale: 1 },
      {
        uid: 'k',
        item: 'kawaii-bunny-armchair',
        x: 5,
        y: 5,
        facing: 3,
        scale: 1,
      },
    ],
  })!
  const desk = room.items.find((item) => item.uid === 'd')!
  const chair = room.items.find((item) => item.uid === 'k')!
  assert.equal(desk.facing, 3)
  assert.equal(chair.facing, 1, 'no back render: front facings only')
  assert.deepEqual(footprintFor([2, 1], 2), [2, 1])
  assert.deepEqual(footprintFor([2, 1], 3), [1, 2])
  flipRoom(room)
  assert.equal(room.items.find((item) => item.uid === 'd')!.facing, 2)
})

check(
  'the daily streak grows on consecutive days and resets after a gap',
  () => {
    const progress = emptyProgress(new Date(2026, 10, 1))
    assert.equal(extendStreak(progress, new Date(2026, 10, 1, 9)), STREAK_STEP)
    assert.equal(extendStreak(progress, new Date(2026, 10, 1, 20)), 0)
    assert.equal(extendStreak(progress, new Date(2026, 10, 2)), STREAK_STEP * 2)
    assert.equal(liveStreak(progress, new Date(2026, 10, 3)), 2)
    assert.equal(liveStreak(progress, new Date(2026, 10, 5)), 0)
    assert.equal(extendStreak(progress, new Date(2026, 10, 5)), STREAK_STEP)
    assert.equal(progress.streak.best, 2)
    for (let day = 6; day < 20; day++)
      extendStreak(progress, new Date(2026, 10, day))
    assert.equal(
      extendStreak(progress, new Date(2026, 10, 20)),
      STREAK_STEP * STREAK_CAP,
      'the bonus caps',
    )
    const saved = parseAbodeSave(
      JSON.parse(JSON.stringify({ ...emptySave(), progress })),
    )!
    assert.deepEqual(saved.progress.streak, progress.streak)
    const junk = parseAbodeSave({
      ...emptySave(),
      progress: { streak: { count: -4, best: 'x', last: 'drop table' } },
    })!
    assert.deepEqual(junk.progress.streak, { count: 0, best: 0, last: '' })
  },
)

check('contest trophies stay out of the drawer until a podium finish', () => {
  assert.deepEqual([...ABODE_MEDALS], ['gold', 'silver', 'bronze'])
  for (const item of ABODE_ITEMS.filter((entry) => entry.reward))
    assert.match(item.reward!, /^contest-(gold|silver|bronze)$/)
  const catalog = readFileSync(
    'components/bespoke-abode/abode-catalog.vue',
    'utf8',
  )
  assert.match(catalog, /abode\.isUnlocked\(item\.key\)/)
  const store = readFileSync('stores/bespokeAbodeStore.ts', 'utf8')
  assert.match(store, /!ABODE_ITEM_MAP\[item\] \|\| !isUnlocked\(item\)/)
})

check('thematic icons are generated art, not emoji stand-ins', () => {
  const emoji = /[\u{1F300}-\u{1FAFF}]/u
  for (const name of [
    'abode-catalog',
    'abode-contest-panel',
    'abode-designer',
    'abode-gallery-panel',
    'abode-inspector',
    'abode-progress-panel',
    'abode-request-desk',
    'abode-title-screen',
    'abode-sheet',
  ]) {
    const source = readFileSync(`components/bespoke-abode/${name}.vue`, 'utf8')
    assert.ok(!emoji.test(source), `${name} uses an emoji icon`)
  }
})

check('tagged textures stay on their wall or floor list', () => {
  const inspector = readFileSync(
    'components/bespoke-abode/abode-inspector.vue',
    'utf8',
  )
  assert.match(inspector, /surface in wallTextures/)
  assert.match(inspector, /surface in floorTextures/)
  for (const surface of ABODE_SURFACES)
    if (surface.part) assert.ok(['wall', 'floor'].includes(surface.part))
})

check('wall art fills its span and never rises past the wall top', () => {
  for (let level = 0; level < 3; level++)
    for (const aspect of [0.5, 1, 1.6, 3])
      for (const scale of [0.8, 1, 1.25]) {
        const size = wallArtSize(2, aspect, level, scale)
        assert.ok(size.lift + size.h <= WALL_H - 10 + 1e-9)
      }
  const frame = wallArtSize(2, 1.2, 0)
  const clock = wallArtSize(1, 1, 0)
  assert.ok(
    Math.max(frame.w, frame.h) > 110,
    'a two-tile frame reads at furniture scale',
  )
  assert.ok(
    clock.w > 55 && clock.w < 64,
    'one-tile pieces stay inside their tile',
  )
})

check('favourite hearts show their on and off state on the icon art', () => {
  const catalog = readFileSync(
    'components/bespoke-abode/abode-catalog.vue',
    'utf8',
  )
  assert.match(catalog, /\.catalog-heart :deep\(\.abode-icon\)[^}]*grayscale/)
  assert.match(
    catalog,
    /\.catalog-heart\.on :deep\(\.abode-icon\)[^}]*opacity: 1/,
  )
})

console.log(`\n${checks} Bespoke Abode checks passed`)
