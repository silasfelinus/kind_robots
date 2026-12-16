import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
  '/play/aquarium/browse',
  '/play/aquarium/leaderboard',
  '/play/ruler-hooked',
  '/play/crystal-street',
  '/art',
  '/play/hybridizer',
  '/fixture',
  '/fixture/private',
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
function inventory(isAdmin: boolean, showMature: boolean) {
  const role = isAdmin ? 'ADMIN' : 'GUEST'
  const visibleChannels = filterChannelsByPermission(
    filterChannelsByRole(channels, role),
    {
      role,
      isAdmin,
      permissions: navigationPermissions({
        isLoggedIn: isAdmin,
        isMember: false,
        isFamily: false,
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
    ],
    aliases: FRONT_DOOR_ALIASES,
    showMature,
    projects: [
      project,
      { ...project, id: 2, status: 'ARCHIVED' },
      { ...project, id: 3, isMature: true },
      { ...project, id: 4, liveUrl: 'https://example.test/play/aquarium' },
      { ...project, id: 5, liveUrl: '/projects/example' },
    ],
  })
}
const guest = inventory(false, false)
const admin = inventory(true, true)
const restrictedAdmin = inventory(true, false)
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
assert.ok(admin.reviewCount > 0)
console.log('Holodeck spatial inventory source and access fixtures passed')
