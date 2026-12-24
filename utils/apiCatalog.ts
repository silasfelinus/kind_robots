// /utils/apiCatalog.ts
//
// Shared shape and pure helpers for the public API docs page (/api-docs).
// utils/scripts/generateApiCatalog.ts walks server/api with these helpers and
// writes utils/apiCatalog.generated.json; GET /api/api-docs serves that file.
// Auth levels are read from the guard each route calls, so they describe what
// the route enforces today. The server stays the authority: the docs only
// explain it.

export type ApiAuthLevel = 'public' | 'optional' | 'user' | 'worker' | 'admin'

export type ApiCatalogEndpoint = {
  method: string
  path: string
  group: string
  section: string
  auth: ApiAuthLevel
  summary: string
  file: string
}

export type ApiCatalogSection = {
  key: string
  label: string
  icon: string
  blurb: string
}

export type ApiCatalogGroup = {
  key: string
  label: string
  section: string
  count: number
}

export type ApiCatalog = {
  source: string
  endpointCount: number
  authCounts: Record<ApiAuthLevel, number>
  sections: ApiCatalogSection[]
  groups: ApiCatalogGroup[]
  endpoints: ApiCatalogEndpoint[]
}

export const API_AUTH_LEVELS: readonly ApiAuthLevel[] = [
  'public',
  'optional',
  'user',
  'worker',
  'admin',
]

export const API_AUTH_LABELS: Record<
  ApiAuthLevel,
  { label: string; short: string; blurb: string; icon: string }
> = {
  public: {
    label: 'Open to everyone',
    short: 'Public',
    blurb: 'No sign-in needed.',
    icon: 'kind-icon:globe',
  },
  optional: {
    label: 'Everyone, more when signed in',
    short: 'Public+',
    blurb: 'Works for visitors and returns your own items when signed in.',
    icon: 'kind-icon:eye',
  },
  user: {
    label: 'Signed-in members',
    short: 'Member',
    blurb: 'Send your session token or a personal API key.',
    icon: 'kind-icon:user',
  },
  worker: {
    label: 'Render workers and services',
    short: 'Worker',
    blurb: 'For the render boxes and helper services that keep the site going.',
    icon: 'kind-icon:robot',
  },
  admin: {
    label: 'Admins only',
    short: 'Admin',
    blurb: 'Site administration. Everyone else gets a polite 403.',
    icon: 'kind-icon:shield',
  },
}

export const API_CATALOG_SECTIONS: readonly (ApiCatalogSection & {
  groups: readonly string[]
})[] = [
  {
    key: 'art',
    label: 'Art and images',
    icon: 'kind-icon:palette',
    blurb:
      'Queue art, browse galleries and collections, and manage the models the robots paint with.',
    groups: [
      'art',
      'comfy',
      'lora',
      'resources',
      'facets',
      'icons',
      'stylist',
      'davinci',
      'model-builder',
      'generate',
      'themes',
    ],
  },
  {
    key: 'stories',
    label: 'Stories and characters',
    icon: 'kind-icon:storybook',
    blurb:
      'Dreams, characters, scenarios, storybooks, comics and the worlds they live in.',
    groups: [
      'dreams',
      'dream-relations',
      'characters',
      'scenarios',
      'storybook',
      'comics',
      'worlds',
      'prompts',
      'sheets',
      'narrators',
      'brainstorm',
      'serendipity',
      'daily-dream-studio',
      'relations',
      'tarot',
      'text-jobs',
      'text-schedules',
      'suggest',
      'contenders',
      'capes',
    ],
  },
  {
    key: 'games',
    label: 'Games and arcade',
    icon: 'kind-icon:arcade',
    blurb:
      'Scores, saves, matches and content for the Kind Robots arcade and its games.',
    groups: [
      'arcade',
      'aquarium',
      'slime-city',
      'slime-radio',
      'deepheart',
      'checkmate-chaos',
      'game-of-captains',
      'game-saves',
      'online-matches',
      'hybridizer',
      'bespoke-abode',
      'monstrique',
      'monsters',
      'superfamous',
      'every-villain-tactics',
      'villain-tactics',
      'crystal-street',
      'memory-dungeon',
      'zuzu-gamebook',
      'plumber-courses',
      'plumber-levels',
      'plumber-times',
      'ruler-hooked',
      'collectibles',
      'challenges',
      'achievements',
      'monstress-convention',
      'tzaddik',
      'k8',
      'playbook',
      'playbook-forge',
      'rooms',
    ],
  },
  {
    key: 'media',
    label: 'Music and video',
    icon: 'kind-icon:movie',
    blurb: 'Music videos, video restyles, scene animation and Kind Radio.',
    groups: [
      'music-video',
      'video-restyle',
      'video',
      'scene-animator',
      'media-entries',
      'kind-radio',
      'music-mentor',
    ],
  },
  {
    key: 'community',
    label: 'Community and chat',
    icon: 'kind-icon:people',
    blurb:
      'Chats, bots, reactions, the forum, notifications and the people behind them.',
    groups: [
      'chats',
      'conversations',
      'bots',
      'botcafe',
      'reactions',
      'forum',
      'notifications',
      'newsfeed',
      'newsletter',
      'social',
      'showcase',
      'site-feedback',
      'karma',
      'rainbow',
    ],
  },
  {
    key: 'agents',
    label: 'Agents and automation',
    icon: 'kind-icon:bot',
    blurb:
      'The versioned agent API, agent profiles and credentials, and the ChatGPT action.',
    groups: [
      'v1',
      'agent-profiles',
      'agent-credentials',
      'chatgpt',
      'conductor',
      'appmaker',
      'projects',
      'todos',
      'logs',
      'tutorial-notes',
    ],
  },
  {
    key: 'accounts',
    label: 'Accounts and sign-in',
    icon: 'kind-icon:key',
    blurb: 'Register, sign in, manage your profile and connect other apps.',
    groups: ['auth', 'users', 'oauth', 'server'],
  },
  {
    key: 'giving',
    label: 'Giving, shop and rewards',
    icon: 'kind-icon:hand-heart',
    blurb:
      'Fundraisers, the gift shop, rewards, grants and the jellybean economy.',
    groups: [
      'fundraisers',
      'stripe',
      'store',
      'rewards',
      'grants',
      'economy',
      'mana',
      'adverts',
    ],
  },
  {
    key: 'learning',
    label: 'Learning',
    icon: 'kind-icon:language',
    blurb: 'Mandarin lessons and other study tools.',
    groups: ['mandarin'],
  },
  {
    key: 'site',
    label: 'Site and admin',
    icon: 'kind-icon:settings',
    blurb:
      'Health checks, site stats, start-up tracing and the administrator tools.',
    groups: ['admin', 'health', 'site-stats', 'startup', 'version'],
  },
]

export const API_CATALOG_FALLBACK_SECTION: ApiCatalogSection = {
  key: 'more',
  label: 'More tools',
  icon: 'kind-icon:toolbox',
  blurb: 'Smaller corners of Kind Robots that have a few endpoints each.',
}

const GROUP_LABELS: Record<string, string> = {
  v1: 'Agent API v1',
  k8: 'K8 Wildlife',
  lora: 'LoRA',
  comfy: 'ComfyUI',
  chatgpt: 'ChatGPT action',
  oauth: 'OAuth',
  davinci: 'DaVinci',
  server: 'Servers',
}

const HTTP_METHODS = new Set([
  'get',
  'post',
  'put',
  'patch',
  'delete',
  'head',
  'options',
])

export function apiCatalogGroupLabel(group: string): string {
  if (GROUP_LABELS[group]) return GROUP_LABELS[group]
  return group
    .split('-')
    .map((word) => (word ? word[0]!.toUpperCase() + word.slice(1) : word))
    .join(' ')
}

export function apiCatalogSectionFor(group: string): string {
  const match = API_CATALOG_SECTIONS.find((section) =>
    section.groups.includes(group),
  )
  return match?.key ?? API_CATALOG_FALLBACK_SECTION.key
}

function paramSegment(segment: string): string {
  const catchAll = /^\[\.\.\.(.+)\]$/.exec(segment)
  const catchAllName = catchAll?.[1]
  if (catchAllName) return `:${catchAllName}*`
  return segment.replace(/\[([^\]]+)\]/g, ':$1')
}

export function apiCatalogRouteFromFile(relativeFile: string): {
  method: string
  path: string
  group: string
  isIndex: boolean
} {
  const withoutExtension = relativeFile.replace(/\.(ts|js|mjs)$/, '')
  const segments = withoutExtension.split('/').filter(Boolean)
  const last = segments.pop() ?? ''
  const dot = last.lastIndexOf('.')
  let method = 'ANY'
  let name = last
  if (dot > 0 && HTTP_METHODS.has(last.slice(dot + 1).toLowerCase())) {
    method = last.slice(dot + 1).toUpperCase()
    name = last.slice(0, dot)
  }
  if (name !== 'index') segments.push(name)
  const path = `/api${segments.length ? '/' : ''}${segments
    .map(paramSegment)
    .join('/')}`
  const group = (segments[0] ?? 'api').replace(/\.(get|post)$/, '')
  return { method, path, group, isIndex: name === 'index' }
}

function words(segment: string): string {
  return segment
    .replace(/\.json$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
}

function singular(phrase: string): string {
  return phrase
    .replace(/ies$/, 'y')
    .replace(/(ch|sh|x)es$/, '$1')
    .replace(/([^s])s$/, '$1')
}

function capitalize(text: string): string {
  return text ? text[0]!.toUpperCase() + text.slice(1) : text
}

export function apiCatalogFallbackSummary(
  method: string,
  path: string,
  isIndex = false,
): string {
  const segments = path
    .replace(/^\/api\/?/, '')
    .split('/')
    .filter(Boolean)
  const literals = segments
    .filter((segment) => !segment.startsWith(':'))
    .map(words)
  const last = segments.at(-1) ?? ''
  const param = last.startsWith(':') ? last.slice(1).replace(/\*$/, '') : ''
  const subject = literals.join(' ') || 'the API'
  const one = singular(subject)
  const byParam = param ? ` by ${words(param)}` : ''
  switch (method) {
    case 'GET':
      return param ? `Get one ${one}${byParam}.` : `Get ${subject}.`
    case 'POST': {
      if (param) return `Act on one ${one}${byParam}.`
      if (isIndex || literals.length < 2) return `Create ${subject}.`
      const action = literals.at(-1)!
      return `${capitalize(action)} (${literals.slice(0, -1).join(' ')}).`
    }
    case 'PUT':
    case 'PATCH':
      return param ? `Update one ${one}${byParam}.` : `Update ${subject}.`
    case 'DELETE':
      return param ? `Delete one ${one}${byParam}.` : `Delete ${subject}.`
    default:
      return `Handle ${subject}.`
  }
}

function cleanCommentText(raw: string): string {
  return raw
    .split('\n')
    .map((line) =>
      line
        .replace(/^\s*\/\*\*?/, '')
        .replace(/\*\/\s*$/, '')
        .replace(/^\s*\*\s?/, '')
        .replace(/^\s*\/\/\s?/, '')
        .trim(),
    )
    .filter(
      (line) => line && !line.startsWith('@') && !/^\/server\//.test(line),
    )
    .join(' ')
    .replace(/\b[a-z0-9-]+\/t-\d+[a-z0-9-]*\b:?/gi, '')
    .replace(/\([^()]*(?:\d{4}-\d{2}-\d{2}|Silas|\bt-\d+)[^()]*\)/g, '')
    .replace(/\(\s*[,;:]?\s*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:;,.-]+/, '')
    .trim()
}

function firstSentence(text: string, limit = 180): string {
  const sentence = /^(.+?[.!?])(\s|$)/.exec(text)?.[1] ?? text
  if (sentence.length <= limit) return sentence
  return `${sentence.slice(0, limit - 1).replace(/\s+\S*$/, '')}…`
}

const SECRETISH = /(token|secret|password|api[_ -]?key)\s*[:=]\s*\S{8,}/i

export function apiCatalogDocComment(source: string): string {
  const exportIndex = source.search(/export\s+default\b/)
  if (exportIndex < 0) return ''
  const before = source.slice(0, exportIndex).trimEnd()
  const jsdoc = /\/\*\*([\s\S]*?)\*\/$/.exec(before)
  let text = ''
  const comment = jsdoc?.[0]
  if (comment) text = cleanCommentText(comment)
  if (!text) {
    const lines = before.split('\n')
    const comments: string[] = []
    for (let index = lines.length - 1; index >= 0; index--) {
      const line = lines[index]!.trim()
      if (!line.startsWith('//')) break
      comments.unshift(line)
    }
    text = cleanCommentText(comments.join('\n'))
  }
  if (!text || SECRETISH.test(text)) return ''
  return firstSentence(text)
}

const ADMIN_GUARDS = ['requireAdminApiUser']
const WORKER_GUARDS: string[] = []
const USER_GUARDS = [
  'requireApiUser',
  'requireHumanApiUser',
  'requireHumanOrRainbowApiUser',
  'requireHumanOrDelegatedApiUser',
  'requireScopedApiUser',
  'requireMachineUser',
  'requireAuthUser',
  'getCurrentUserId',
  'resolveChatGptActor',
  'authAndGate',
]
const OPTIONAL_GUARDS = [
  'getOptionalApiUser',
  'getOptionalAuthUser',
  'validateApiKey',
]

export type ApiCatalogGuardIndex = Map<string, ApiAuthLevel>

export function apiCatalogBaseGuards(): ApiCatalogGuardIndex {
  const index: ApiCatalogGuardIndex = new Map()
  for (const name of ADMIN_GUARDS) index.set(name, 'admin')
  for (const name of WORKER_GUARDS) index.set(name, 'worker')
  for (const name of USER_GUARDS) index.set(name, 'user')
  for (const name of OPTIONAL_GUARDS) index.set(name, 'optional')
  return index
}

const LEVEL_RANK: Record<ApiAuthLevel, number> = {
  public: 0,
  optional: 1,
  user: 2,
  worker: 3,
  admin: 4,
}

function strongest(levels: ApiAuthLevel[]): ApiAuthLevel {
  return levels.reduce<ApiAuthLevel>(
    (best, level) => (LEVEL_RANK[level] > LEVEL_RANK[best] ? level : best),
    'public',
  )
}

function calledGuards(
  source: string,
  guards: ApiCatalogGuardIndex,
): ApiAuthLevel[] {
  const found: ApiAuthLevel[] = []
  for (const match of source.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)) {
    const level = guards.get(match[1]!)
    if (level) found.push(level)
  }
  return found
}

function enforcesApiKey(source: string): boolean {
  return /!\s*isValid\b|isValid\s*===\s*false|!\s*(?:auth|result|validation|keyResult)\??\.isValid\b/.test(
    source,
  )
}

const ADMIN_FLAG = String.raw`!\s*[\w$.?]*(?:isAdmin\b|userIsAdmin\([^)]*\))`
const SERVER_FLAG = String.raw`!\s*[\w$.?]*isServerKey\b`

function enforcesAdminFlag(source: string): boolean {
  return new RegExp(
    String.raw`^ {0,4}if\s*\(\s*${ADMIN_FLAG}(?:\s*\|\|[^)]*)?\s*\)\s*\{?\s*(?:throw|return\s+(?:errorHandler|createError|sendError|\{\s*success:\s*false))`,
    'm',
  ).test(source)
}

function workerShaped(source: string): boolean {
  return (
    new RegExp(
      String.raw`if\s*\(\s*(?:${ADMIN_FLAG}\s*&&\s*${SERVER_FLAG}|${SERVER_FLAG}\s*&&\s*${ADMIN_FLAG}|${SERVER_FLAG})\s*\)`,
    ).test(source) ||
    /requireLoraOperator\(|require\w*Worker\(|require\w*Relay\w*\(/.test(source)
  )
}

export function apiCatalogClassifyAuth(
  source: string,
  path: string,
  guards: ApiCatalogGuardIndex = apiCatalogBaseGuards(),
): ApiAuthLevel {
  const levels = calledGuards(source, guards).map((level) =>
    level === 'optional' &&
    /validateApiKey\s*\(/.test(source) &&
    enforcesApiKey(source)
      ? 'user'
      : level,
  )
  if (workerShaped(source)) levels.push('worker')
  if (enforcesAdminFlag(source)) levels.push('admin')
  if (path.startsWith('/api/admin/') || path === '/api/admin') {
    levels.push('admin')
  }
  if (/\/webhook$/.test(path)) levels.push('worker')
  return strongest(levels)
}

export function apiCatalogExportedFunctions(
  source: string,
): { name: string; body: string }[] {
  const results: { name: string; body: string }[] = []
  const pattern =
    /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(|export\s+const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/g
  const starts: { name: string; index: number }[] = []
  for (const match of source.matchAll(pattern)) {
    starts.push({ name: match[1] ?? match[2]!, index: match.index ?? 0 })
  }
  starts.forEach((start, position) => {
    const end = starts[position + 1]?.index ?? source.length
    results.push({ name: start.name, body: source.slice(start.index, end) })
  })
  return results
}

export function apiCatalogExtendGuards(
  guards: ApiCatalogGuardIndex,
  helperSources: string[],
): ApiCatalogGuardIndex {
  const functions = helperSources.flatMap(apiCatalogExportedFunctions)
  let changed = true
  while (changed) {
    changed = false
    for (const { name, body } of functions) {
      if (guards.has(name)) continue
      const headerEnd = body.indexOf('{')
      const inner = headerEnd >= 0 ? body.slice(headerEnd) : body
      const levels = calledGuards(inner, guards).filter(
        (level) => level !== 'optional',
      )
      if (workerShaped(inner)) levels.push('worker')
      if (!levels.length) continue
      guards.set(name, strongest(levels))
      changed = true
    }
  }
  return guards
}

export function apiCatalogBuild(
  routes: { file: string; source: string }[],
  guards: ApiCatalogGuardIndex,
): ApiCatalog {
  const endpoints: ApiCatalogEndpoint[] = routes
    .filter(({ source }) => /export\s+default\b/.test(source))
    .map(({ file, source }) => {
      const { method, path, group, isIndex } = apiCatalogRouteFromFile(file)
      return {
        method,
        path,
        group,
        section: apiCatalogSectionFor(group),
        auth: apiCatalogClassifyAuth(source, path, guards),
        summary:
          apiCatalogDocComment(source) ||
          apiCatalogFallbackSummary(method, path, isIndex),
        file: `server/api/${file}`,
      }
    })
    .sort(
      (a, b) =>
        a.path.localeCompare(b.path) || a.method.localeCompare(b.method),
    )

  const authCounts = Object.fromEntries(
    API_AUTH_LEVELS.map((level) => [
      level,
      endpoints.filter((endpoint) => endpoint.auth === level).length,
    ]),
  ) as Record<ApiAuthLevel, number>

  const groupMap = new Map<string, ApiCatalogGroup>()
  for (const endpoint of endpoints) {
    const existing = groupMap.get(endpoint.group)
    if (existing) existing.count += 1
    else
      groupMap.set(endpoint.group, {
        key: endpoint.group,
        label: apiCatalogGroupLabel(endpoint.group),
        section: endpoint.section,
        count: 1,
      })
  }

  const usedSections = new Set(endpoints.map((endpoint) => endpoint.section))
  const sections = [
    ...API_CATALOG_SECTIONS.map(({ key, label, icon, blurb }) => ({
      key,
      label,
      icon,
      blurb,
    })),
    API_CATALOG_FALLBACK_SECTION,
  ].filter((section) => usedSections.has(section.key))

  return {
    source: 'server/api',
    endpointCount: endpoints.length,
    authCounts,
    sections,
    groups: [...groupMap.values()].sort((a, b) =>
      a.label.localeCompare(b.label),
    ),
    endpoints,
  }
}
