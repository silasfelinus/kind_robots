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
}

function privateTab(channel: Channel, tab: Tab, path: string) {
  return (
    channel.channelKey === 'admin' ||
    channel.channelKey === 'home' ||
    channel.channelKey === 'projects' ||
    path === '/play/tarot' ||
    path === '/admin' ||
    path.startsWith('/admin/') ||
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
      let row: SpatialInventoryRow
      if (tab.parentTabKey === 'retired' || tab.tabKey === 'retired') {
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
      } else if (privateSubstations[path] && paths.has(path)) {
        row = {
          ...base,
          destination: namedRooms[privateSubstations[path]] ?? null,
          kind: 'private',
          reason: 'Source-specific private substation; no shared screen access',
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

  const accounted = new Set(rows.map((row) => row.path))
  for (const path of paths) {
    if (accounted.has(path)) continue
    const destination = substation(path)
    rows.push({
      key: `page:${path}`,
      label: path,
      path,
      destination,
      kind: destination ? 'private' : 'review',
      visibility: 'unverified',
      reason: destination
        ? 'Source-specific private substation; resolve source access'
        : 'Source page without an explicit spatial classification',
    })
  }
  for (const pattern of new Set(input.patterns)) {
    const destination = substation(pattern.replace(/\(\)/g, ''))
    const dispatcher = pattern === '/:slug(.*)*'
    rows.push({
      key: `pattern:${pattern}`,
      label: pattern,
      path: null,
      destination,
      kind: dispatcher ? 'excluded' : destination ? 'private' : 'review',
      visibility: 'unverified',
      reason: dispatcher
        ? 'Content dispatcher; concrete content paths are audited separately'
        : 'Dynamic route family; concrete instances require source access',
    })
  }

  rows.sort((a, b) => a.key.localeCompare(b.key))
  return {
    sourceCommit: input.sourceCommit,
    rows,
    reviewCount: rows.filter((row) => row.kind === 'review').length,
  }
}
