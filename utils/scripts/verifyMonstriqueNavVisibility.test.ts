// Silas, 2026-12-01 PT: "We seem to have fully lost the link to [Monstrique]
// even on admin accounts. It should only be visible on admin accounts, but I
// should see it and the links."
// Silas, 2026-12-05 PT: move Monstrique to Admin navigation. Preserve the
// public general-edition direct route and the Studio's existing access gates.
//
// Pins the navigation matrix for both MONSTRIQUE tabs through the same
// pipeline channelContentStore.visibleChannels runs: role filter, permission
// filter, then the launcher's destinations and the route guard.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parse as parseYaml } from 'yaml'
import {
  filterChannelsByRole,
  resolveChannels,
  type ChannelContentItem,
  type ResolvedChannel,
} from '../../stores/helpers/channelContent'
import {
  accessContextRoles,
  filterChannelsByPermission,
  navigationPermissions,
  type NavigationAccessContext,
} from '../../stores/helpers/navigationAccess'
import { evaluateNavigationRouteAccess } from '../../stores/helpers/navigationRouteAccess'
import { navigationDestinations } from '../channelTabGroups'
import {
  effectiveShowMature,
  isMaturityRestricted,
  isUserAdmin,
  primaryUserRole,
  resolveUserRoles,
} from '../userRoles'

function repo(path: string): string {
  return readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
}

function frontmatter(path: string): ChannelContentItem {
  const yaml = repo(path).match(/^---\n([\s\S]*?)\n---/)?.[1]
  assert.ok(yaml, `${path} has frontmatter`)
  return parseYaml(yaml) as ChannelContentItem
}

const items: ChannelContentItem[] = []
for (const channel of ['admin', 'arcade'])
  for (const file of readdirSync(
    new URL(`../../content/channels/${channel}`, import.meta.url),
  ).filter((name) => name.endsWith('.md')))
    items.push(frontmatter(`content/channels/${channel}/${file}`))
const channels = resolveChannels(items)

type Viewer = {
  Role: string
  roles: string[]
  showMature: boolean
} | null

// Mirrors channelContentStore.accessContext.
function accessContext(user: Viewer): NavigationAccessContext {
  const isAdmin = isUserAdmin(user)
  return {
    role: isAdmin ? 'ADMIN' : primaryUserRole(user),
    roles: [...resolveUserRoles(user)],
    isAdmin,
    permissions: navigationPermissions({
      isLoggedIn: user !== null,
      isMember: false,
      isFamily: false,
      showMature: effectiveShowMature(user),
      isAdmin,
      isAdult: !isMaturityRestricted(user),
    }),
  }
}

function visibleFor(user: Viewer): ResolvedChannel[] {
  const context = accessContext(user)
  return filterChannelsByPermission(
    filterChannelsByRole(channels, accessContextRoles(context)),
    context,
  )
}

const GAME = '/play/monstrique'
const STUDIO = '/admin/monstrique'

function navRoutes(user: Viewer): string[] {
  return visibleFor(user).flatMap((channel) =>
    navigationDestinations(channel).map((tab) => tab.route),
  )
}

const viewers: Record<string, { user: Viewer; studio: boolean }> = {
  guest: { user: null, studio: false },
  user: {
    user: { Role: 'USER', roles: ['USER'], showMature: false },
    studio: false,
  },
  'mature user': {
    user: { Role: 'USER', roles: ['USER'], showMature: true },
    studio: false,
  },
  child: {
    user: { Role: 'CHILD', roles: ['CHILD'], showMature: false },
    studio: false,
  },
  'admin, mature on': {
    user: { Role: 'ADMIN', roles: ['ADMIN'], showMature: true },
    studio: true,
  },
  'admin, mature off': {
    user: { Role: 'ADMIN', roles: ['ADMIN'], showMature: false },
    studio: true,
  },
  'CHILD+ADMIN, mature on': {
    user: { Role: 'ADMIN', roles: ['ADMIN', 'CHILD'], showMature: true },
    studio: false,
  },
  'CHILD+ADMIN (primary CHILD)': {
    user: { Role: 'CHILD', roles: ['CHILD', 'ADMIN'], showMature: false },
    studio: false,
  },
}

for (const [name, { user, studio }] of Object.entries(viewers)) {
  const routes = navRoutes(user)
  const visible = visibleFor(user)
  for (const [route, sees, role] of [
    [GAME, false, ''],
    [STUDIO, studio, 'ADMIN'],
  ] as const) {
    assert.equal(
      routes.includes(route),
      sees,
      `${name}: nav link ${route} should be ${sees ? 'shown' : 'hidden'}`,
    )
    const access = evaluateNavigationRouteAccess(channels, visible, {
      path: route,
    })
    assert.equal(access.matched, true, `${route} is in the navigation graph`)
    assert.equal(
      access.allowed,
      route === GAME || sees,
      `${name}: direct route access must preserve the edition gates`,
    )
    assert.equal(access.requiredRole || '', role)
  }
}

const game = channels
  .find((channel) => channel.channelKey === 'arcade')
  ?.tabs.find((tab) => tab.route === GAME)
assert.ok(game, 'the Play tab for the general edition exists')
assert.equal(game.navigation, false)
assert.ok(!game.requiredRole, 'the Play tab is public: no requiredRole')
assert.ok(
  !game.requiredPermission,
  'the Play tab is public: the edition, not the link, is mature-gated',
)
const studio = channels
  .find((channel) => channel.channelKey === 'admin')
  ?.tabs.find((tab) => tab.route === STUDIO)
assert.ok(studio, 'the Admin Studio tab exists')
assert.equal(studio.navigation, true)
assert.equal(studio.parentTabKey, 'retired')
assert.match(
  repo('pages/play/monstrique.vue'),
  /v-if="user\.isLoggedIn && user\.isAdmin"[\s\S]*?to="\/admin\/monstrique"/,
)
assert.equal(
  studio.requiredPermission,
  'adult',
  'the Studio link is not mature-gated; its page and API are',
)

// The store and the route guard wire the CHILD restriction through `adult`.
const store = repo('stores/channelContentStore.ts')
assert.match(store, /isAdult: !userStore\.isMaturityRestricted/)
const middleware = repo('middleware/navigation-access.global.ts')
assert.match(middleware, /'adult',/)

// The mature gate moved from the link to the content: the Studio page still
// requires mature, and offers the opt-in where the link now lands.
const studioPage = repo('pages/admin/monstrique.vue')
assert.match(
  studioPage,
  /caseStore\.authorized && user\.isAdmin && user\.showMature/,
)
assert.match(
  studioPage,
  /<MaturityToggle[\s\S]*?v-if="user\.isAdmin && !user\.showMature"/,
)
assert.match(
  repo('server/api/monstress-convention/access.get.ts'),
  /viewerShowsMature\(auth\.user\)/,
)

console.log(
  'Monstrique nav visibility: Play direct route preserved; Studio is under Admin Retired, with adult access gates preserved',
)
