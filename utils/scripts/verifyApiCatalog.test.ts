import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import {
  API_AUTH_LABELS,
  API_AUTH_LEVELS,
  API_CATALOG_FALLBACK_SECTION,
  API_CATALOG_SECTIONS,
  apiCatalogBaseGuards,
  apiCatalogClassifyAuth,
  apiCatalogDocComment,
  apiCatalogExtendGuards,
  apiCatalogFallbackSummary,
  apiCatalogRouteFromFile,
  type ApiCatalog,
} from '../apiCatalog'
import { API_CATALOG_OUTPUT, generateApiCatalog } from './generateApiCatalog'

assert.deepEqual(apiCatalogRouteFromFile('art/enqueue.post.ts'), {
  method: 'POST',
  path: '/api/art/enqueue',
  group: 'art',
  isIndex: false,
})
assert.deepEqual(apiCatalogRouteFromFile('bots/[id].patch.ts'), {
  method: 'PATCH',
  path: '/api/bots/:id',
  group: 'bots',
  isIndex: false,
})
assert.deepEqual(apiCatalogRouteFromFile('dreams/index.ts'), {
  method: 'ANY',
  path: '/api/dreams',
  group: 'dreams',
  isIndex: true,
})
assert.equal(
  apiCatalogRouteFromFile('images/[...path].get.ts').path,
  '/api/images/:path*',
)
assert.equal(apiCatalogRouteFromFile('version.get.ts').path, '/api/version')

const handler = (body: string) =>
  `export default defineEventHandler(async (event) => {\n  try {\n${body}\n  } catch (error) {}\n})\n`

assert.equal(
  apiCatalogClassifyAuth(handler('    return 1'), '/api/x'),
  'public',
)
assert.equal(
  apiCatalogClassifyAuth(
    handler('    await requireAdminApiUser(event)'),
    '/api/x',
  ),
  'admin',
)
assert.equal(
  apiCatalogClassifyAuth(handler('    await requireApiUser(event)'), '/api/x'),
  'user',
)
assert.equal(
  apiCatalogClassifyAuth(
    handler('    const auth = await getOptionalApiUser(event)'),
    '/api/x',
  ),
  'optional',
)
assert.equal(
  apiCatalogClassifyAuth(
    handler(
      '    const { isValid, user } = await validateApiKey(event)\n    if (!isValid || !user) {\n      throw createError({ statusCode: 401 })\n    }',
    ),
    '/api/x',
  ),
  'user',
  'validateApiKey followed by a 401 counts as a member route',
)
assert.equal(
  apiCatalogClassifyAuth(
    handler(
      '    const { isValid, user } = await validateApiKey(event)\n    if (!isValid || !user) {\n      throw createError({ statusCode: 401 })\n    }\n    if (!userIsAdmin(user)) {\n      throw createError({ statusCode: 403 })\n    }',
    ),
    '/api/x',
  ),
  'admin',
)
assert.equal(
  apiCatalogClassifyAuth(
    handler(
      "    const auth = await requireMachineUser(event)\n    if (!auth.isAdmin && !auth.isServerKey) {\n      throw createError({ statusCode: 403, message: 'Admin access required.' })\n    }",
    ),
    '/api/x',
  ),
  'worker',
  'admin-or-render-box routes are worker routes',
)
assert.equal(
  apiCatalogClassifyAuth(
    handler(
      '    const auth = await requireApiUser(event)\n    if (wantsEveryone) {\n      if (!auth.isAdmin) {\n        throw createError({ statusCode: 403 })\n      }\n    }',
    ),
    '/api/x',
  ),
  'user',
  'a nested admin-only branch does not make the whole route admin',
)
assert.equal(
  apiCatalogClassifyAuth(
    handler(
      '    const isAdmin = userIsAdmin(user)\n    if (!isAdmin && !isOwner) {\n      throw createError({ statusCode: 403 })\n    }\n    await requireApiUser(event)',
    ),
    '/api/x',
  ),
  'user',
  'owner-or-admin routes are member routes',
)
assert.equal(
  apiCatalogClassifyAuth(handler('    return 1'), '/api/admin/site-stats'),
  'admin',
)

const wrapped = apiCatalogExtendGuards(apiCatalogBaseGuards(), [
  'export async function requireStudio(event: H3Event) {\n  return requireAdminApiUser(event)\n}\n',
  'export async function requireCurator(event: H3Event) {\n  return requireStudio(event)\n}\n',
])
assert.equal(wrapped.get('requireCurator'), 'admin', 'wrapper guards resolve')
assert.equal(
  apiCatalogClassifyAuth(
    handler('    await requireCurator(event)'),
    '/api/x',
    wrapped,
  ),
  'admin',
)

assert.equal(
  apiCatalogDocComment(
    '// /server/api/x.get.ts\n/** Lists the open quests (quests/t-004). More detail here. */\nexport default defineEventHandler(() => 1)\n',
  ),
  'Lists the open quests.',
)
assert.equal(
  apiCatalogDocComment(
    '/** token: abcdefghijklmnop */\nexport default defineEventHandler(() => 1)\n',
  ),
  '',
  'comments that look like they hold a credential are never published',
)
assert.equal(
  apiCatalogFallbackSummary('DELETE', '/api/prompts/:id'),
  'Delete one prompt by id.',
)
assert.equal(apiCatalogFallbackSummary('GET', '/api/themes'), 'Get themes.')

const icons = new Set(
  [
    ...API_CATALOG_SECTIONS.map((section) => section.icon),
    API_CATALOG_FALLBACK_SECTION.icon,
    ...API_AUTH_LEVELS.map((level) => API_AUTH_LABELS[level].icon),
  ].map((icon) => icon.replace(/^kind-icon:/, '')),
)
for (const icon of icons) {
  assert.ok(existsSync(`assets/icons/${icon}.svg`), `kind-icon:${icon} exists`)
}

const allSectionGroups = API_CATALOG_SECTIONS.flatMap(
  (section) => section.groups,
)
assert.equal(
  new Set(allSectionGroups).size,
  allSectionGroups.length,
  'each API group belongs to one section',
)

const catalog = await generateApiCatalog()
assert.ok(catalog.endpointCount > 900, 'the catalog covers the whole API')
assert.equal(catalog.endpointCount, catalog.endpoints.length)
assert.equal(
  Object.values(catalog.authCounts).reduce((sum, count) => sum + count, 0),
  catalog.endpointCount,
)

const find = (method: string, path: string) =>
  catalog.endpoints.find(
    (endpoint) => endpoint.method === method && endpoint.path === path,
  )

assert.equal(find('GET', '/api/api-docs')?.auth, 'public')
assert.equal(find('POST', '/api/auth/login')?.auth, 'public')
assert.equal(find('POST', '/api/bots/seed')?.auth, 'admin')
assert.equal(
  find('PATCH', '/api/stylist/client/:id/photo/:photoId')?.auth,
  'user',
)
assert.equal(find('POST', '/api/art/queue/claim')?.auth, 'worker')
assert.equal(find('POST', '/api/stripe/webhook')?.auth, 'worker')

const sectionKeys = new Set(catalog.sections.map((section) => section.key))
const seen = new Set<string>()
for (const endpoint of catalog.endpoints) {
  const key = `${endpoint.method} ${endpoint.path}`
  assert.ok(!seen.has(key), `${key} is listed once`)
  seen.add(key)
  assert.ok(sectionKeys.has(endpoint.section), `${key} has a known section`)
  assert.ok(API_AUTH_LEVELS.includes(endpoint.auth), `${key} has an auth level`)
  assert.ok(endpoint.summary.length > 0, `${key} has a summary`)
  assert.ok(existsSync(endpoint.file), `${key} points at a real file`)
  assert.doesNotMatch(
    endpoint.summary,
    /(token|secret|password|api[_ -]?key)\s*[:=]\s*\S{8,}/i,
    `${key} summary holds no credential`,
  )
}

const committed = JSON.parse(
  readFileSync(API_CATALOG_OUTPUT, 'utf8'),
) as ApiCatalog
assert.ok(committed.endpointCount > 900, 'the committed catalog is populated')
if (!isDeepStrictEqual(committed, catalog)) {
  console.warn(
    'Note: utils/apiCatalog.generated.json is behind server/api. Production builds regenerate it; run `npm run docs:api` to refresh the committed copy.',
  )
}

const page = readFileSync('components/pages/api-docs-page.vue', 'utf8')
assert.doesNotMatch(
  page,
  /\$fetch|localStorage/,
  'the page leaves data to its store',
)
assert.match(readFileSync('content/api-docs.md', 'utf8'), /:api-docs-page/)
assert.match(
  readFileSync('package.json', 'utf8'),
  /generateApiCatalog\.ts --build/,
)

console.log(`API catalog contract ok (${catalog.endpointCount} endpoints).`)
