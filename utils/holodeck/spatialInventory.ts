import type {
  ResolvedChannel,
  ResolvedTab,
} from '../../stores/helpers/channelContent'

type Tab = Pick<
  ResolvedTab,
  | 'tabKey'
  | 'parentTabKey'
  | 'label'
  | 'route'
  | 'navigation'
  | 'requiredRole'
  | 'requiredPermission'
>
type Channel = Pick<
  ResolvedChannel,
  'channelKey' | 'label' | 'route' | 'requiredRole' | 'requiredPermission'
> & { tabs: readonly Tab[] }

export type SpatialProject = {
  id: number
  title: string
  channelKey: string | null
  tabKey: string | null
  liveUrl: string | null
  isActive: boolean
  isPublic: boolean
  isMature: boolean
  status: string
}

export type SpatialInventoryRow = {
  key: string
  label: string
  path: string | null
  destination: string | null
  kind: 'room' | 'station' | 'private' | 'excluded' | 'review'
  visibility: 'visible' | 'not-visible' | 'unverified'
  reason: string
}

type InventoryInput = {
  sourceCommit: string
  origin: string
  channels: readonly Channel[]
  visibleChannels: readonly Channel[]
  projects: readonly SpatialProject[]
  showMature: boolean
  paths: readonly string[]
  patterns: readonly string[]
  aliases: Readonly<Record<string, { redirect: { to: string } }>>
}

const namedRooms: Readonly<Record<string, string>> = {
  'arcade:arcade': 'kind-arcade',
  'arcade:game-of-captains': 'space-couch',
  'arcade:aquarium': 'cthulhuquarium',
  'arcade:experiments': 'memory-dungeon',
  'projects:art': 'art-studio',
  'projects:hybridizer': 'hybridizer',
  'projects:tarot': 'kind-tarot',
  'arcade:tarot': 'kind-tarot',
  'arcade:ruler-hooked': 'ruler-hooked',
  'arcade:crystal-street': 'crystal-street',
  'arcade:slime-city': 'slime-city',
  'arcade:slime-city-duels': 'slime-city',
  'arcade:slime-city-feedback': 'slime-city',
  'arcade:superfamous': 'superfamous',
  'arcade:zuzu-shifting-lands': 'zuzu-shifting-lands',
  'arcade:shifting-desks': 'downward-mobility',
  'arcade:deepheart': 'deepheart',
  'arcade:checkmate-chaos': 'checkmate-chaos',
  'projects:daily-dream-studio': 'dream-studio',
  'projects:serendipity': 'serendipity',
}

// Inventory paths are descriptive, never a grant to navigate or share a page.
function localPath(value: string): string | null {
  if (!value.startsWith('/') || value.startsWith('//')) return null
  if (
    Array.from(value).some((char) => {
      const code = char.charCodeAt(0)
      return code <= 32 || code === 92 || code === 127
    })
  )
    return null
  const path = value.split(/[?#]/)[0] ?? ''
  if (path.split('/').some((part) => part === '.' || part === '..')) return null
  return path.replace(/\/+$/, '') || '/'
}

function projectPath(value: string | null, origin: string): string | null {
  if (!value) return null
  if (value.startsWith('/')) return localPath(value)
  try {
    const url = new URL(value)
    if (url.origin !== origin || url.username || url.password) return null
    return localPath(url.pathname)
  } catch {
    return null
  }
}

const privateSubstations: Readonly<Record<string, string>> = {
  '/play/slime-city-pvp': 'arcade:slime-city',
  '/play/slime-city-feedback': 'arcade:slime-city',
  '/play/aquarium/browse': 'arcade:aquarium',
  '/play/aquarium/leaderboard': 'arcade:aquarium',
  '/play/aquarium/browse/:username/:slug': 'arcade:aquarium',
  '/checkmate-chaos-invite/:id': 'arcade:checkmate-chaos',
  '/play/mandarin/browse': 'projects:mandarin',
  '/play/mandarin/sound-families': 'projects:mandarin',
  '/play/mandarin/learn/:key': 'projects:mandarin',
}

type RouteDisposition = {
  destination: string | null
  kind: 'private' | 'excluded' | 'review'
  reason: string
}

// These are actual redirect-only Vue pages, separate from the configured
// front-door redirects. The source-tree verifier checks both ends against
// the current page implementation. A missing target remains reviewable.
const sourcePageRedirects: Readonly<Record<string, string>> = {
  '/admin/monstress-convention': '/admin/monstrique',
  '/admin/monstrexx': '/admin/monstrique',
  '/admin/monstrique-bible': '/admin/monstrique',
  '/admin/sliding-tile-gallery': '/play/sliding-tile-gallery',
  '/play/music-video': '/play/video-generator',
  '/play/zuzu': '/play/arcade',
  '/projects/build/stylist': '/stylist',
  '/admin/checkmate-chaos': '/play/checkmate-chaos',
  '/admin/crystal-street': '/play/crystal-street',
  '/admin/emperor-of-dust': '/play/emperor-of-dust',
  '/admin/rainbow-bullet-hell-space-princess':
    '/play/rainbow-bullet-hell-space-princess',
  '/admin/save-the-plumber': '/play/save-the-plumber',
  '/admin/slime-city-pvp': '/play/slime-city-pvp',
  '/admin/zuzu-pinball': '/play/zuzu-pinball',
  '/admin/zuzu-shifting-lands': '/play/zuzu-shifting-lands',
}

// The exact child routes of the two retired Admin shelves. A renamed or
// reactivated parent requires review rather than inheriting a stale decision.
const retiredSubstations: Readonly<Record<string, string>> = {
  '/play/challenges/:slug': 'admin:challenges',
  '/play/challenges/leaderboard': 'admin:challenges',
  '/play/daily-pitches/:slug': 'admin:daily-pitches',
}

const standaloneRoutes: Readonly<Record<string, RouteDisposition>> = {
  '/api-docs': {
    destination: 'home:about',
    kind: 'private',
    reason:
      'Read source API reference; no endpoint invocation from shared space',
  },
  '/build-bench': {
    destination: 'art-studio',
    kind: 'private',
    reason: 'Source A/B generation bench; private prompts and jobs',
  },
  '/cart': {
    destination: 'account-alcove',
    kind: 'private',
    reason: 'Source checkout only; no payment actions through Holodeck',
  },
  '/chats': {
    destination: 'nexus-social',
    kind: 'private',
    reason: 'Personal bot conversation history stays private',
  },
  '/coloring-page': {
    destination: 'art-studio',
    kind: 'private',
    reason: 'Source coloring conversion and private art inputs',
  },
  '/creator-earnings': {
    destination: 'account-alcove',
    kind: 'private',
    reason: 'Private creator earnings; no shared financial display',
  },
  '/dashboard': {
    destination: 'account-alcove',
    kind: 'private',
    reason: 'Personal profile and galleries stay private',
  },
  '/messages': {
    destination: 'nexus-social',
    kind: 'private',
    reason: 'Direct messages and consent settings stay private',
  },
  '/music-mentor': {
    destination: 'serendipity',
    kind: 'private',
    reason: 'Source music mentoring and microphone consent',
  },
  '/navigation': {
    destination: null,
    kind: 'excluded',
    reason: 'Source sitemap; destination registry already supplies navigation',
  },
  '/plan/projects/coat-dance': {
    destination: 'project-library',
    kind: 'private',
    reason: 'Source motion remix project; private inputs and jobs',
  },
  '/plan/projects/humboldt-scoop': {
    destination: 'project-library',
    kind: 'private',
    reason: 'Source real-world service project; booking stays outside Holodeck',
  },
  '/plan/projects/sketchy': {
    destination: 'project-library',
    kind: 'private',
    reason:
      'Source drawing practice project; progress and critique stay private',
  },
  '/privacy': {
    destination: 'home:about',
    kind: 'private',
    reason:
      'Source privacy policy remains accessible without sharing account data',
  },
  '/wallet': {
    destination: 'account-alcove',
    kind: 'private',
    reason: 'Private karma and mana balance',
  },
  '/connect': {
    destination: null,
    kind: 'excluded',
    reason: 'Legacy Account content stub, no independent destination',
  },
  '/for-you': {
    destination: null,
    kind: 'excluded',
    reason: 'Legacy Home content stub, no independent destination',
  },
  '/plan/brainstorm': {
    destination: null,
    kind: 'excluded',
    reason: 'Legacy Brainstorm content stub, not a revived tool',
  },
  '/play/screenfx': {
    destination: null,
    kind: 'excluded',
    reason: 'Legacy Animation Manager content stub, no independent destination',
  },
  '/stages': {
    destination: null,
    kind: 'excluded',
    reason:
      'Legacy Characters stage-manager content stub, no independent destination',
  },
  '/register': {
    destination: 'account-alcove',
    kind: 'private',
    reason: 'Registration remains in the source browser',
  },
  '/error': {
    destination: null,
    kind: 'excluded',
    reason: 'Source not-found presentation, not an independent destination',
  },
  '/dev/missing-image-test': {
    destination: null,
    kind: 'excluded',
    reason: 'Diagnostic page deliberately triggers art-request errors',
  },
  '/admin/wiki': {
    destination: null,
    kind: 'excluded',
    reason: 'Owner removed the Admin wiki from navigation',
  },
  '/play/monstrique': {
    destination: null,
    kind: 'excluded',
    reason: 'Intentionally hidden source game; do not revive it spatially',
  },
  '/admin/deepheart': {
    destination: null,
    kind: 'excluded',
    reason: 'Hidden legacy game surface; Play Deepheart owns the destination',
  },
  '/admin/deepheart/bible': {
    destination: 'admin:deepheart-bible',
    kind: 'private',
    reason: 'Private art direction utility, not a second game room',
  },
  '/admin/deepheart/deck-review': {
    destination: 'admin:deepheart-bible',
    kind: 'private',
    reason: 'Private card review utility; source Admin authorization required',
  },
  '/login': {
    destination: 'account-alcove',
    kind: 'private',
    reason: 'Sign-in remains in the source browser',
  },
  '/reset-password': {
    destination: 'account-alcove',
    kind: 'private',
    reason: 'Password recovery remains in the source browser',
  },
  '/auth/google': {
    destination: null,
    kind: 'excluded',
    reason: 'Authentication callback; never a room or launch target',
  },
  '/email-confirmation': {
    destination: null,
    kind: 'excluded',
    reason: 'Account confirmation callback; no room interaction',
  },
  '/shop/success': {
    destination: null,
    kind: 'excluded',
    reason: 'Payment receipt callback; never a shared surface',
  },
  '/shop/cancel': {
    destination: null,
    kind: 'excluded',
    reason: 'Payment cancellation callback; never a shared surface',
  },
  '/projects/:id/share': {
    destination: 'private-sharing',
    kind: 'private',
    reason: 'Source project sharing and its permissions stay private',
  },
  '/resources/:id/share': {
    destination: 'private-sharing',
    kind: 'private',
    reason: 'Source resource sharing and its permissions stay private',
  },
  '/projects/sheet/:slug': {
    destination: 'project-library',
    kind: 'private',
    reason: 'Project detail; resolve each source project and its visibility',
  },
  '/users/:id': {
    destination: 'nexus-social',
    kind: 'private',
    reason: 'Profile details require source access for each user',
  },
}

// Exact reviewed non-navigation tabs. A changed route or identity must be
// reviewed again. These remain private source-browser fallbacks: hidden
// navigation is not a reason to silently retire a playable source game.
const directTabRoutes: Readonly<
  Record<string, RouteDisposition & { path: string }>
> = {
  'admin:animation-manager': {
    path: '/build/animation-manager',
    destination: 'admin:animation-manager',
    kind: 'private',
    reason: 'Private source animation authoring and render jobs',
  },
  'admin:every-villain-tactics': {
    path: '/admin/every-villain-tactics',
    destination: 'admin:every-villain-tactics',
    kind: 'private',
    reason: 'Private development playtest; no public promotion',
  },
  'admin:forum-moderation': {
    path: '/admin/forum-moderation',
    destination: 'admin:forum-moderation',
    kind: 'private',
    reason: 'Private moderation tools',
  },
  'admin:guest-ratings': {
    path: '/admin/guest-ratings',
    destination: 'admin:guest-ratings',
    kind: 'private',
    reason: 'Private guest feedback review',
  },
  'admin:hybridizer': {
    path: '/admin/hybridizer',
    destination: 'hybridizer',
    kind: 'private',
    reason: 'Legacy private creator surface, not another public room',
  },
  'admin:lora-triage': {
    path: '/admin/lora-triage',
    destination: 'admin:lora-triage',
    kind: 'private',
    reason: 'Private maturity classification',
  },
  'admin:project-placement': {
    path: '/project-placement',
    destination: 'admin:project-placement',
    kind: 'private',
    reason: 'Private Project placement editor',
  },
  'admin:slime-city': {
    path: '/admin/slime-city',
    destination: 'slime-city',
    kind: 'private',
    reason: 'Private lab and legacy source game, not another public room',
  },
  'admin:user-admin': {
    path: '/user-admin',
    destination: 'admin:user-admin',
    kind: 'private',
    reason: 'Private account administration',
  },
  'admin:villain-tactics': {
    path: '/admin/villain-tactics',
    destination: 'admin:villain-tactics',
    kind: 'private',
    reason: 'Private development playtest',
  },
  'admin:villain-tactics-bible': {
    path: '/admin/villain-tactics-bible',
    destination: 'admin:villain-tactics',
    kind: 'private',
    reason: 'Private cast and card authoring utility',
  },
  'arcade:comet-city-academy': {
    path: '/play/comet-city-academy',
    destination: 'comet-city-academy',
    kind: 'private',
    reason: 'Direct source game fallback; no implicit navigation promotion',
  },
  'arcade:rainbow-bullet-hell-space-princess': {
    path: '/play/rainbow-bullet-hell-space-princess',
    destination: 'kind-arcade',
    kind: 'private',
    reason: 'Existing Arcade cabinet; source play and scores only',
  },
  'arcade:save-the-plumber': {
    path: '/play/save-the-plumber',
    destination: 'kind-arcade',
    kind: 'private',
    reason: 'Existing Arcade cabinet; source campaign and saves only',
  },
  'arcade:sliding-tile-gallery': {
    path: '/play/sliding-tile-gallery',
    destination: 'sliding-tile-gallery',
    kind: 'private',
    reason: 'Direct WIP source game fallback',
  },
  'arcade:zuzu-ghost-trail': {
    path: '/play/zuzu-ghost-trail',
    destination: 'kind-arcade',
    kind: 'private',
    reason: 'Existing Arcade cabinet; source save and progress only',
  },
  'arcade:zuzu-pinball': {
    path: '/play/zuzu-pinball',
    destination: 'kind-arcade',
    kind: 'private',
    reason: 'Existing private Arcade preview; no public promotion',
  },
  'arcade:zuzu-showdown': {
    path: '/play/zuzu-showdown',
    destination: 'zuzu-showdown',
    kind: 'private',
    reason: 'Direct source game fallback; retain existing modes',
  },
  'home:friends': {
    path: '/friends',
    destination: 'nexus-social',
    kind: 'private',
    reason: 'Friends and block settings stay private',
  },
  'home:giftshop': {
    path: '/sanctuary',
    destination: 'account-alcove',
    kind: 'private',
    reason: 'Source gift shop and checkout only',
  },
  'home:giving': {
    path: '/giving',
    destination: 'home:giving',
    kind: 'private',
    reason: 'Source donation page; no payments through shared room',
  },
  'home:newsfeed': {
    path: '/plan/newsfeed',
    destination: 'home:newsfeed',
    kind: 'private',
    reason: 'Source news and personal settings',
  },
  'home:silas': {
    path: '/silas',
    destination: 'home:about',
    kind: 'private',
    reason: 'Source biography; no separate room required',
  },
}

function privateTab(channel: Channel, tab: Tab, path: string) {
  return (
    channel.channelKey === 'admin' ||
    channel.channelKey === 'home' ||
    channel.channelKey === 'projects' ||
    path === '/play/tarot' ||
    path === '/admin' ||
    path.startsWith('/admin/') ||
    Boolean(channel.requiredPermission) ||
    Boolean(channel.requiredRole && channel.requiredRole !== 'GUEST') ||
    Boolean(tab.requiredPermission) ||
    Boolean(tab.requiredRole && tab.requiredRole !== 'GUEST')
  )
}

export function buildSpatialInventory(input: InventoryInput) {
  if (!/^[a-f0-9]{40}$/.test(input.sourceCommit)) {
    throw new Error('A verified source build commit is required')
  }
  const origin = new URL(input.origin).origin
  const paths = new Set(
    input.paths.map(localPath).filter((path): path is string => path !== null),
  )
  const visible = new Set(
    input.visibleChannels.flatMap((channel) =>
      channel.tabs.map((tab) => `${channel.channelKey}:${tab.tabKey}`),
    ),
  )
  const rows: SpatialInventoryRow[] = []
  const tabs = new Map<string, SpatialInventoryRow>()

  function routeDisposition(path: string): RouteDisposition | undefined {
    const redirect =
      sourcePageRedirects[path] ?? input.aliases[path]?.redirect.to
    if (redirect) {
      const target = localPath(redirect)
      const valid = Boolean(target && target !== path && paths.has(target))
      return {
        destination: null,
        kind: valid ? 'excluded' : 'review',
        reason: valid ? `Redirect to ${target}` : 'Unresolved redirect target',
      }
    }
    const retiredOwner = retiredSubstations[path]
    if (retiredOwner) {
      const parent = tabs.get(retiredOwner)
      return {
        destination: null,
        kind:
          parent?.kind === 'excluded' &&
          parent.reason === 'Explicit retired navigation group'
            ? 'excluded'
            : 'review',
        reason:
          parent?.kind === 'excluded' &&
          parent.reason === 'Explicit retired navigation group'
            ? 'Child of explicitly retired navigation group'
            : 'Retired child parent changed; review source disposition',
      }
    }
    return standaloneRoutes[path]
  }

  for (const channel of input.channels) {
    const channelPath = localPath(channel.route)
    rows.push({
      key: `channel:${channel.channelKey}`,
      label: channel.label,
      path: channelPath,
      destination: null,
      kind: 'excluded',
      visibility: 'unverified',
      reason: 'Channel index; individual tabs carry destination identity',
    })
    for (const tab of channel.tabs) {
      const id = `${channel.channelKey}:${tab.tabKey}`
      const path = localPath(tab.route)
      const base = {
        key: `tab:${id}`,
        label: tab.label,
        path,
        visibility: visible.has(id) ? 'visible' : 'not-visible',
      } as const
      const destination = namedRooms[id] ?? id
      const explicitlyPrivateSorter =
        id === 'admin:butterfly-gallery' &&
        path === '/butterfly-gallery' &&
        tab.requiredRole === 'ADMIN' &&
        paths.has(path)
      const disposition = path ? routeDisposition(path) : undefined
      const direct = directTabRoutes[id]
      let row: SpatialInventoryRow
      if (explicitlyPrivateSorter) {
        row = {
          ...base,
          destination: 'art-sorter',
          kind: 'private',
          reason: 'Owner-directed private administrator Art Sorter reuse',
        }
      } else if (tab.parentTabKey === 'retired' || tab.tabKey === 'retired') {
        row = {
          ...base,
          destination: null,
          kind: 'excluded',
          reason: 'Explicit retired navigation group',
        }
      } else if (!path) {
        row = {
          ...base,
          destination: null,
          kind: 'excluded',
          reason: 'Group or tab without a concrete local route',
        }
      } else if (disposition && paths.has(path)) {
        row = { ...base, ...disposition }
      } else if (privateSubstations[path] && paths.has(path)) {
        row = {
          ...base,
          destination:
            namedRooms[privateSubstations[path]] ?? privateSubstations[path],
          kind: 'private',
          reason: 'Source-specific private substation; no shared screen access',
        }
      } else if (!tab.navigation && direct?.path === path && paths.has(path)) {
        row = {
          ...base,
          destination: direct.destination,
          kind: direct.kind,
          reason: direct.reason,
        }
      } else if (!tab.navigation || !paths.has(path)) {
        row = {
          ...base,
          destination: null,
          kind: 'review',
          reason: !tab.navigation
            ? 'Non-navigation tab; direct route requires review'
            : 'Route absent from concrete source paths',
        }
      } else {
        row = {
          ...base,
          destination,
          kind: privateTab(channel, tab, path)
            ? 'private'
            : channel.channelKey === 'arcade'
              ? 'room'
              : 'station',
          reason: 'Resolved source tab; all interaction requires source access',
        }
      }
      tabs.set(id, row)
      rows.push(row)
    }
  }

  function substation(path: string) {
    const owner = privateSubstations[path]
    const parent = owner ? tabs.get(owner) : undefined
    return parent?.destination &&
      parent.kind !== 'excluded' &&
      parent.kind !== 'review'
      ? parent.destination
      : null
  }

  // Resolve retired child dispositions after the entire parent graph exists.
  for (const row of rows) {
    if (row.path && retiredSubstations[row.path] && paths.has(row.path)) {
      const disposition = routeDisposition(row.path)
      if (disposition) Object.assign(row, disposition)
    }
  }

  // A non-navigation substation must have an active source parent, too.
  for (const row of rows) {
    if (row.path && privateSubstations[row.path] && row.destination) {
      if (!substation(row.path)) {
        row.destination = null
        row.kind = 'review'
        row.reason = 'Private substation has no classified source parent'
      }
    }
  }

  for (const project of input.projects) {
    const path = projectPath(project.liveUrl, origin)
    const base = {
      key: `project:${project.id}`,
      label: project.title,
      path,
    }
    const placed = tabs.get(`${project.channelKey}:${project.tabKey}`)
    const inactive = !project.isActive || project.status === 'ARCHIVED'
    const matureDenied = project.isMature && !input.showMature
    const restricted = !project.isPublic || project.isMature
    if (inactive || matureDenied || !project.liveUrl || !path) {
      rows.push({
        ...base,
        destination: null,
        kind: 'excluded',
        visibility: 'not-visible',
        reason: inactive
          ? 'Inactive or archived project'
          : matureDenied
            ? 'Maturity permission absent'
            : 'No local frontend; no automatic external launch',
      })
    } else if (
      placed?.path === path &&
      placed.destination &&
      placed.kind !== 'review' &&
      placed.kind !== 'excluded'
    ) {
      rows.push({
        ...base,
        destination: placed.destination,
        kind: restricted ? 'private' : placed.kind,
        visibility: placed.visibility,
        reason: 'Project placement agrees with source tab',
      })
    } else {
      rows.push({
        ...base,
        destination: null,
        kind: 'review',
        visibility: 'unverified',
        reason:
          'Unmatched project placement or dynamic frontend; review needed',
      })
    }
  }

  for (const [alias, rule] of Object.entries(input.aliases)) {
    const path = localPath(alias)
    const target = localPath(rule.redirect.to)
    const valid = Boolean(target && paths.has(target) && path !== target)
    rows.push({
      key: `alias:${alias}`,
      label: alias,
      path,
      destination: null,
      kind: valid ? 'excluded' : 'review',
      visibility: 'unverified',
      reason: valid ? `Redirect to ${target}` : 'Unresolved redirect target',
    })
  }

  // An archived/denied project does not account for an independently
  // reachable page. Keep auditing the page unless a source tab or alias
  // (including an explicitly retired tab) already explains it.
  const accounted = new Set(
    rows
      .filter(
        (row) =>
          !row.key.startsWith('project:') ||
          (row.kind !== 'excluded' && row.kind !== 'review'),
      )
      .map((row) => row.path),
  )
  for (const path of paths) {
    if (accounted.has(path)) continue
    const disposition = routeDisposition(path)
    const destination = disposition?.destination ?? substation(path)
    rows.push({
      key: `page:${path}`,
      label: path,
      path,
      destination,
      kind: disposition?.kind ?? (destination ? 'private' : 'review'),
      visibility: 'unverified',
      reason:
        disposition?.reason ??
        (destination
          ? 'Source-specific private substation; resolve source access'
          : 'Source page without an explicit spatial classification'),
    })
  }
  for (const pattern of new Set(input.patterns)) {
    const normalized = pattern.replace(/\(\)/g, '')
    const disposition = routeDisposition(normalized)
    const destination = disposition?.destination ?? substation(normalized)
    const dispatcher = pattern === '/:slug(.*)*'
    rows.push({
      key: `pattern:${pattern}`,
      label: pattern,
      path: null,
      destination,
      kind:
        disposition?.kind ??
        (dispatcher ? 'excluded' : destination ? 'private' : 'review'),
      visibility: 'unverified',
      reason:
        disposition?.reason ??
        (dispatcher
          ? 'Content dispatcher; concrete content paths are audited separately'
          : 'Dynamic route family; concrete instances require source access'),
    })
  }

  rows.sort((a, b) => a.key.localeCompare(b.key))
  return {
    sourceCommit: input.sourceCommit,
    rows,
    reviewCount: rows.filter((row) => row.kind === 'review').length,
  }
}
