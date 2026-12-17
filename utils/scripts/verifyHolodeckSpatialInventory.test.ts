import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parse as parseYaml } from 'yaml'
import {
  filterChannelsByRole,
  resolveChannels,
  type ChannelContentItem,
} from '../../stores/helpers/channelContent'
import {
  filterChannelsByPermission,
  navigationPermissions,
} from '../../stores/helpers/navigationAccess'
import { buildSpatialInventory } from '../holodeck/spatialInventory'
import { FRONT_DOOR_ALIASES } from '../routing/frontDoorAliases'

function readContent(path: string): ChannelContentItem {
  return parseYaml(
    readFileSync(`content/channels/${path}.md`, 'utf8').split('---')[1]!,
  ) as ChannelContentItem
}

const channels = resolveChannels([
  ...[
    'arcade/index',
    'arcade/aquarium',
    'arcade/experiments',
    'arcade/game-of-captains',
    'arcade/slime-city',
    'arcade/slime-city-duels',
    'arcade/slime-city-feedback',
    'arcade/superfamous',
    'arcade/zuzu-shifting-lands',
    'arcade/shifting-desks',
    'arcade/checkmate-chaos',
    'arcade/deepheart',
    'arcade/ruler-hooked',
    'arcade/crystal-street',
    'projects/index',
    'projects/art',
    'projects/hybridizer',
    'projects/tarot',
    'projects/mandarin',
    'admin/index',
    'admin/butterfly-gallery',
  ].map(readContent),
  {
    contentType: 'channel',
    channelKey: 'fixture',
    label: 'Fixture',
    route: '/fixture',
  },
  {
    contentType: 'tab',
    channelKey: 'fixture',
    tabKey: 'private',
    label: 'Private',
    route: '/fixture/private',
    requiredRole: 'ADMIN',
    requiredPermission: 'mature',
  },
  {
    contentType: 'tab',
    channelKey: 'fixture',
    tabKey: 'family',
    label: 'Family',
    route: '/fixture/family',
    requiredPermission: 'family',
  },
  {
    contentType: 'tab',
    channelKey: 'fixture',
    tabKey: 'adult',
    label: 'Adult',
    route: '/fixture/adult',
    requiredPermission: 'adult',
  },
  {
    contentType: 'tab',
    channelKey: 'fixture',
    tabKey: 'callback',
    label: 'Callback',
    route: '/auth/google',
  },
  {
    contentType: 'tab',
    channelKey: 'fixture',
    tabKey: 'old',
    parentTabKey: 'retired',
    label: 'Old',
    route: '/fixture/old',
  },
  {
    contentType: 'tab',
    channelKey: 'fixture',
    tabKey: 'missing',
    label: 'Missing',
    route: '/missing',
  },
])
const sourceCommit = 'a'.repeat(40)
const paths = [
  '/play/aquarium',
  '/play/memory',
  '/play/game-of-captains',
  '/play/slime-city',
  '/play/slime-city-pvp',
  '/play/slime-city-feedback',
  '/play/superfamous',
  '/play/zuzu-shifting-lands',
  '/play/shifting-desks',
  '/play/checkmate-chaos',
  '/play/deepheart',
  '/play/tarot',
  '/play/mandarin',
  '/play/mandarin/browse',
  '/play/mandarin/sound-families',
  '/butterfly-gallery',
  '/auth/google',
  '/shop/success',
  '/shop/cancel',
  '/login',
  '/play/aquarium/browse',
  '/play/aquarium/leaderboard',
  '/play/ruler-hooked',
  '/play/crystal-street',
  '/art',
  '/play/hybridizer',
  '/fixture',
  '/fixture/private',
  '/fixture/family',
  '/fixture/adult',
  '/archived-project-route',
  '/fixture/old',
  '/new-page',
]
const project = {
  id: 1,
  title: 'Cthulhuquarium',
  channelKey: 'arcade',
  tabKey: 'aquarium',
  liveUrl: 'https://kindrobots.org/play/aquarium',
  isActive: true,
  isPublic: true,
  isMature: false,
  status: 'PLAYTEST',
}
function inventory(
  isAdmin: boolean,
  showMature: boolean,
  role = isAdmin ? 'ADMIN' : 'GUEST',
) {
  const visibleChannels = filterChannelsByPermission(
    filterChannelsByRole(channels, role),
    {
      role,
      isAdmin,
      permissions: navigationPermissions({
        isLoggedIn: role !== 'GUEST',
        isMember: role === 'USER',
        isFamily: role === 'FAMILY',
        isAdult: role === 'USER' || role === 'FAMILY' || isAdmin,
        isAdmin,
        showMature,
      }),
    },
  )
  return buildSpatialInventory({
    sourceCommit,
    origin: 'https://kindrobots.org',
    channels,
    visibleChannels,
    paths,
    patterns: [
      '/projects/:slug',
      '/:slug(.*)*',
      '/play/aquarium/browse/:username()/:slug()',
      '/checkmate-chaos-invite/:id()',
      '/play/mandarin/learn/:key()',
      '/projects/:id()/share',
      '/resources/:id()/share',
      '/projects/sheet/:slug()',
      '/users/:id()',
    ],
    aliases: FRONT_DOOR_ALIASES,
    showMature,
    projects: [
      project,
      { ...project, id: 2, status: 'ARCHIVED' },
      { ...project, id: 3, isMature: true },
      { ...project, id: 4, liveUrl: 'https://example.test/play/aquarium' },
      { ...project, id: 5, liveUrl: '/projects/example' },
      {
        ...project,
        id: 6,
        status: 'ARCHIVED',
        liveUrl: '/archived-project-route',
      },
    ],
  })
}
const guest = inventory(false, false)
const admin = inventory(true, true)
const restrictedAdmin = inventory(true, false)
const family = inventory(false, false, 'FAMILY')
const child = inventory(false, false, 'CHILD')
const member = inventory(false, false, 'USER')
const row = (snapshot: typeof guest, key: string) =>
  snapshot.rows.find((item) => item.key === key)!
assert.equal(guest.sourceCommit, sourceCommit)
for (const [key, path, room] of [
  ['arcade:aquarium', '/play/aquarium', 'cthulhuquarium'],
  ['arcade:experiments', '/play/memory', 'memory-dungeon'],
  ['arcade:game-of-captains', '/play/game-of-captains', 'space-couch'],
  ['arcade:ruler-hooked', '/play/ruler-hooked', 'ruler-hooked'],
  ['arcade:crystal-street', '/play/crystal-street', 'crystal-street'],
  ['projects:art', '/art', 'art-studio'],
  ['projects:hybridizer', '/play/hybridizer', 'hybridizer'],
]) {
  assert.equal(row(admin, `tab:${key}`).path, path)
  assert.equal(row(admin, `tab:${key}`).destination, room)
}
assert.equal(row(guest, 'tab:fixture:private').visibility, 'not-visible')
assert.equal(
  row(restrictedAdmin, 'tab:fixture:private').visibility,
  'not-visible',
)
assert.equal(row(admin, 'tab:fixture:private').kind, 'private')
assert.equal(row(admin, 'tab:fixture:private').visibility, 'visible')
assert.equal(row(admin, 'tab:fixture:old').kind, 'excluded')
assert.equal(row(admin, 'tab:fixture:missing').kind, 'review')
assert.equal(row(admin, 'page:/new-page').kind, 'review')
assert.equal(row(admin, 'pattern:/projects/:slug').kind, 'review')
assert.equal(row(admin, 'alias:/gallery').kind, 'excluded')
assert.equal(row(admin, 'project:1').destination, 'cthulhuquarium')
assert.equal(row(admin, 'project:2').kind, 'excluded')
assert.equal(row(guest, 'project:3').kind, 'excluded')
assert.equal(row(admin, 'project:3').kind, 'private')
assert.equal(row(admin, 'project:4').kind, 'excluded')
assert.equal(row(admin, 'project:5').kind, 'review')
assert.equal(row(admin, 'tab:arcade:slime-city').destination, 'slime-city')
assert.equal(
  row(admin, 'tab:arcade:slime-city-duels').destination,
  'slime-city',
)
assert.equal(row(admin, 'tab:arcade:slime-city-duels').kind, 'private')
assert.equal(
  row(admin, 'tab:arcade:shifting-desks').destination,
  'downward-mobility',
)
assert.equal(row(admin, 'tab:projects:tarot').kind, 'private')
assert.equal(
  row(admin, 'page:/play/aquarium/browse').destination,
  'cthulhuquarium',
)
assert.equal(
  row(admin, 'pattern:/play/aquarium/browse/:username()/:slug()').kind,
  'private',
)
assert.equal(row(admin, 'pattern:/:slug(.*)*').kind, 'excluded')
assert.equal(
  row(admin, 'pattern:/checkmate-chaos-invite/:id()').destination,
  'checkmate-chaos',
)
assert.equal(
  row(admin, 'tab:admin:butterfly-gallery').destination,
  'art-sorter',
)
assert.equal(row(admin, 'tab:admin:butterfly-gallery').kind, 'private')
assert.equal(
  row(guest, 'tab:admin:butterfly-gallery').visibility,
  'not-visible',
)
assert.equal(row(admin, 'tab:fixture:callback').kind, 'excluded')
assert.equal(row(admin, 'tab:fixture:callback').destination, null)
assert.equal(row(admin, 'project:6').kind, 'excluded')
assert.equal(row(admin, 'page:/archived-project-route').kind, 'review')
assert.equal(row(family, 'tab:fixture:family').visibility, 'visible')
assert.equal(row(member, 'tab:fixture:family').visibility, 'not-visible')
assert.equal(row(child, 'tab:fixture:adult').visibility, 'not-visible')
assert.equal(row(member, 'tab:fixture:adult').visibility, 'visible')
assert.equal(row(admin, 'page:/shop/success').kind, 'excluded')
assert.equal(row(admin, 'page:/shop/cancel').destination, null)
assert.equal(row(admin, 'page:/login').destination, 'account-alcove')
assert.equal(row(admin, 'pattern:/projects/:id()/share').kind, 'private')
assert.equal(
  row(admin, 'pattern:/resources/:id()/share').destination,
  'private-sharing',
)
assert.equal(row(admin, 'pattern:/projects/sheet/:slug()').kind, 'private')
assert.equal(row(admin, 'pattern:/users/:id()').kind, 'private')
assert.equal(
  row(admin, 'page:/play/mandarin/browse').destination,
  'projects:mandarin',
)
assert.equal(
  row(admin, 'pattern:/play/mandarin/learn/:key()').destination,
  'projects:mandarin',
)
assert.ok(admin.reviewCount > 0)
// Exercise the actual checked-out source tree, not a hand-maintained subset.
// This is a static approximation of Nuxt routes, not a deployed capture.
function sourceFiles(root: string, extension: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = root + '/' + entry.name
    return entry.isDirectory()
      ? sourceFiles(path, extension)
      : entry.isFile() && entry.name.endsWith(extension)
        ? [path]
        : []
  })
}
function sourceRoute(file: string, root: string, extension: string): string {
  const relative = file.slice(root.length, -extension.length)
  return relative.replace(/\/index$/, '') || '/'
}
const sourceChannels = resolveChannels(
  sourceFiles('content/channels', '.md').map((path) =>
    readContent(path.slice('content/channels/'.length, -3)),
  ),
)
const sourcePaths = [
  ...sourceFiles('content', '.md')
    .filter((path) => !path.startsWith('content/channels/'))
    .map((path) => sourceRoute(path, 'content', '.md')),
  ...sourceFiles('pages', '.vue')
    .filter((path) => !path.includes('['))
    .map((path) => sourceRoute(path, 'pages', '.vue')),
]
const sourcePatterns = sourceFiles('pages', '.vue')
  .filter((path) => path.includes('['))
  .map((path) =>
    sourceRoute(path, 'pages', '.vue')
      .replace(/\[\.\.\.(\w+)\]/g, ':$1(.*)*')
      .replace(/\[(\w+)\]/g, ':$1()'),
  )
const sourceAudit = buildSpatialInventory({
  sourceCommit,
  origin: 'https://kindrobots.org',
  channels: sourceChannels,
  visibleChannels: sourceChannels,
  projects: [],
  paths: sourcePaths,
  patterns: sourcePatterns,
  aliases: FRONT_DOOR_ALIASES,
  showMature: false,
})
for (const path of new Set(sourcePaths))
  assert.ok(
    sourceAudit.rows.some((item) => item.path === path),
    path,
  )
for (const pattern of new Set(sourcePatterns))
  assert.ok(
    sourceAudit.rows.some((item) => item.key === 'pattern:' + pattern),
    pattern,
  )
assert.equal(
  row(sourceAudit, 'tab:arcade:game-of-captains').destination,
  'space-couch',
)
console.log(
  'Holodeck static source coverage:',
  new Set(sourcePaths).size,
  'paths,',
  new Set(sourcePatterns).size,
  'patterns,',
  sourceAudit.reviewCount,
  'review rows (live inventory still required)',
)
// Verify the actual redirect implementation, target and inventory decision.
for (const [path, target] of [
  ['/admin/checkmate-chaos', '/play/checkmate-chaos'],
  ['/admin/crystal-street', '/play/crystal-street'],
  ['/admin/emperor-of-dust', '/play/emperor-of-dust'],
  [
    '/admin/rainbow-bullet-hell-space-princess',
    '/play/rainbow-bullet-hell-space-princess',
  ],
  ['/admin/save-the-plumber', '/play/save-the-plumber'],
  ['/admin/slime-city-pvp', '/play/slime-city-pvp'],
  ['/admin/zuzu-pinball', '/play/zuzu-pinball'],
  ['/admin/zuzu-shifting-lands', '/play/zuzu-shifting-lands'],
] as const) {
  const source = readFileSync(`pages${path}.vue`, 'utf8')
  assert.ok(source.includes(`navigateTo('${target}'`), path)
  assert.ok(sourcePaths.includes(target), target)
  const entries = sourceAudit.rows.filter((item) => item.path === path)
  assert.ok(entries.length, path)
  assert.ok(
    entries.every((item) => item.kind === 'excluded'),
    path,
  )
  assert.ok(
    entries.every((item) => item.destination === null),
    path,
  )
}
for (const key of [
  'pattern:/play/challenges/:slug()',
  'page:/play/challenges/leaderboard',
  'pattern:/play/daily-pitches/:slug()',
  'tab:admin:wiki',
  'tab:arcade:monstrique',
]) {
  assert.equal(row(sourceAudit, key).kind, 'excluded', key)
  assert.equal(row(sourceAudit, key).destination, null, key)
}
assert.equal(
  row(sourceAudit, 'page:/admin/deepheart/deck-review').kind,
  'private',
)
const changedParent = buildSpatialInventory({
  sourceCommit,
  origin: 'https://kindrobots.org',
  channels,
  visibleChannels: channels,
  projects: [],
  paths: ['/admin/checkmate-chaos', '/play/challenges/leaderboard'],
  patterns: ['/play/daily-pitches/:slug()'],
  aliases: {},
  showMature: false,
})
assert.equal(row(changedParent, 'page:/admin/checkmate-chaos').kind, 'review')
assert.equal(
  row(changedParent, 'page:/play/challenges/leaderboard').kind,
  'review',
)
assert.equal(
  row(changedParent, 'pattern:/play/daily-pitches/:slug()').kind,
  'review',
)
// Static source keys only: CI can tell us exactly which routes remain,
// without ever publishing a live private Project list or user snapshot.
for (const item of sourceAudit.rows.filter(
  (entry) => entry.kind === 'review',
)) {
  console.log('Holodeck source review:', item.key, '|', item.reason)
}
console.log('Holodeck spatial inventory source and access fixtures passed')
