import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_SHARE_IMAGE,
  NAV_SHARE_PREVIEWS,
  SHARE_PREVIEWS,
  SITEMAP_PATHS,
  SITE_ORIGIN,
  STANDALONE_GAME_PATHS,
  absoluteSiteUrl,
  buildRobotsTxt,
  buildSitemapXml,
  buildWebsiteJsonLd,
  findSharePreview,
  normalizeSharePath,
  sharePreviewImageUrl,
  siteTabTitle,
} from '../sharePreview'
import { GAME_LINK_PREVIEWS } from '../gameLinkPreview'

const repoPath = (path: string) =>
  fileURLToPath(new URL(`../../${path}`, import.meta.url))
const read = (path: string) => readFileSync(repoPath(path), 'utf8')

assert.equal(SITE_ORIGIN, 'https://kindrobots.org')

const publicRoutes = [
  '/play/arcade',
  '/play/superfamous',
  '/play/comet-city-academy',
  '/play/game-of-captains',
  '/play/crystal-street',
  '/play/emperor-of-dust',
  '/play/save-the-plumber',
  '/play/rainbow-bullet-hell-space-princess',
  '/play/zuzu-pinball',
  '/play/zuzu-shifting-lands',
  '/play/zuzu-gamebook',
  '/play/zuzu-showdown',
  '/play/ecotone',
  '/play/shifting-desks',
  '/play/aquarium',
  '/play/memory',
  '/play/mandarin',
  '/play/chessweeper',
  '/play/hopeful-hues',
  '/play/bespoke-abode',
  '/play/ruler-hooked',
  '/play/tarot',
  '/play/deepheart',
  '/play/checkmate-chaos',
  '/storybook',
  '/art',
]
assert.deepEqual(
  SHARE_PREVIEWS.map((preview) => preview.route),
  publicRoutes,
)
assert.equal(
  new Set(SHARE_PREVIEWS.map((preview) => preview.route)).size,
  SHARE_PREVIEWS.length,
)

for (const preview of [
  ...SHARE_PREVIEWS,
  ...NAV_SHARE_PREVIEWS,
  { image: DEFAULT_SHARE_IMAGE },
]) {
  assert.match(preview.image, /^\/[^?#]+\.(webp|png|jpe?g)$/i, preview.image)
  if (!preview.image.startsWith('/images/')) {
    assert.ok(
      existsSync(repoPath(`public${preview.image}`)),
      `${preview.image} must exist in public/`,
    )
  }
}

// 2026-11-21 PT: Memory Dungeon (643 KB), Chessweeper (582 KB) and the Art
// gallery (310 KB) shared full-size backdrops from the media volume. Chat apps
// skip or truncate previews that heavy (WhatsApp stops near 300 KB), so each
// now points at a committed link-preview card, and committed cards stay light.
const SHARE_IMAGE_BUDGET_BYTES = 250_000
for (const preview of [
  ...SHARE_PREVIEWS,
  ...NAV_SHARE_PREVIEWS,
  { image: DEFAULT_SHARE_IMAGE },
]) {
  if (preview.image.startsWith('/images/')) continue
  const bytes = statSync(repoPath(`public${preview.image}`)).size
  assert.ok(
    bytes <= SHARE_IMAGE_BUDGET_BYTES,
    `${preview.image} is ${bytes} bytes; share images must stay under ${SHARE_IMAGE_BUDGET_BYTES}`,
  )
}
for (const route of ['/play/memory', '/play/chessweeper', '/art']) {
  const image = findSharePreview(route)?.image ?? ''
  assert.ok(
    !image.startsWith('/images/'),
    `${route} must share a committed, size-checked card, not ${image}`,
  )
}
const homeDirectory = read('components/home/home-visitor-directory.vue')
for (const heavy of [
  '/images/background/memorydungeon.webp',
  '/images/chessweeper/highlight.webp',
  '/images/art/generate.webp',
]) {
  assert.ok(
    !homeDirectory.includes(`image: '${heavy}'`),
    `front-door directory card must not load the full-size ${heavy}`,
  )
}

for (const preview of [...SHARE_PREVIEWS, ...NAV_SHARE_PREVIEWS]) {
  assert.ok(preview.title, `${preview.route} needs a share title`)
  assert.ok(preview.description, `${preview.route} needs a share description`)
}

assert.equal(normalizeSharePath(''), '/')
assert.equal(normalizeSharePath('/'), '/')
assert.equal(normalizeSharePath('/play/memory/'), '/play/memory')
assert.equal(normalizeSharePath('/play//memory?level=2#top'), '/play/memory')
assert.equal(normalizeSharePath('play/memory'), '/play/memory')

assert.equal(absoluteSiteUrl('/'), 'https://kindrobots.org/')
assert.equal(
  absoluteSiteUrl('/play/crystal-street?utm_source=chat'),
  'https://kindrobots.org/play/crystal-street',
)
assert.equal(
  absoluteSiteUrl('https://example.com/a.webp'),
  'https://example.com/a.webp',
)

assert.equal(
  findSharePreview('/play/crystal-street')?.image,
  '/crystal-street/cover.webp',
)
assert.equal(
  findSharePreview('/play/arcade/bumper-bubbles?mode=boss')?.route,
  '/play/arcade',
)
assert.equal(findSharePreview('/play/aquarium/browse')?.route, '/play/aquarium')
assert.equal(findSharePreview('/art/gallery')?.route, '/art')
assert.equal(findSharePreview('/art-archive'), null)
assert.equal(findSharePreview('/play/memory-dungeon'), null)
// 2026-11-20 PT: both public games shared as "Kind Robots" / "Welcome to Kind
// Robots" or "Ruler Hooked" with the generic arcade splash.
const chessweeperPreview = findSharePreview('/play/chessweeper')
assert.equal(chessweeperPreview?.title, 'Chessweeper: Triple Threat')
assert.match(
  chessweeperPreview?.description ?? '',
  /chess, sweep mines, and dodge discs/,
)
assert.equal(
  findSharePreview('/play/chessweeper?mode=classic'),
  chessweeperPreview,
)
assert.equal(
  findSharePreview('/play/ruler-hooked')?.title,
  'The Ruler Is Hooked',
)
for (const [route, title, image] of [
  ['/play/tarot', 'Kind Tarot', '/title-art/projects-tarot.webp'],
  ['/play/deepheart', 'Deepheart', '/deepheart/title/deepheart-title.webp'],
  [
    '/play/checkmate-chaos',
    'Checkmate Chaos',
    '/title-art/arcade-checkmate-chaos.webp',
  ],
]) {
  const preview = findSharePreview(route!)
  assert.equal(preview?.title, title)
  assert.equal(preview?.image, image)
  assert.equal(sharePreviewImageUrl(route!), `${SITE_ORIGIN}${image}`)
  assert.notEqual(preview?.image, DEFAULT_SHARE_IMAGE)
  assert.ok(!STANDALONE_GAME_PATHS.includes(route!))
}
assert.equal(findSharePreview('/')?.title, 'Kind Robots')

assert.equal(
  sharePreviewImageUrl('/play/emperor-of-dust'),
  'https://kindrobots.org/emperor-of-dust/link-preview.webp',
)
assert.equal(
  sharePreviewImageUrl('/about'),
  'https://kindrobots.org/title-art/home-about.webp',
)
assert.equal(
  sharePreviewImageUrl('/play/comet-city-academy'),
  'https://kindrobots.org/comet-city-academy/front/dashboard-highlight.webp',
)

// A public tab must have a route-specific share card even if it is hidden
// from the main menu. Private workspaces and role-gated tabs are not advertised.
const registeredGameRoutes = new Set(
  Object.entries(GAME_LINK_PREVIEWS).map(
    ([slug, preview]) => preview.path ?? `/play/${slug}`,
  ),
)
const privateWorkspaceRoutes = new Set(['/stylist'])
for (const channel of ['home', 'projects', 'arcade']) {
  for (const file of readdirSync(repoPath(`content/channels/${channel}`))) {
    if (!file.endsWith('.md')) continue
    const frontmatter =
      read(`content/channels/${channel}/${file}`).split('---')[1] ?? ''
    if (!/^contentType:\s*tab\s*$/m.test(frontmatter)) continue
    if (/^required(?:Role|Permission):\s*\S/m.test(frontmatter)) continue
    const route = frontmatter.match(/^route:\s*['"]?(\/[^\s'"]*)/m)?.[1]
    if (!route || privateWorkspaceRoutes.has(route)) continue
    const preview = findSharePreview(route)
    assert.ok(
      preview?.route === route || registeredGameRoutes.has(route),
      `${channel}/${file}: ${route} needs a route-specific share preview`,
    )
    if (route !== '/' && !registeredGameRoutes.has(route)) {
      assert.notEqual(preview?.image, DEFAULT_SHARE_IMAGE, route)
    }
  }
}
const allSharePreviews = [...SHARE_PREVIEWS, ...NAV_SHARE_PREVIEWS]
assert.equal(
  new Set(allSharePreviews.map((preview) => preview.route)).size,
  allSharePreviews.length,
)
assert.equal(
  new Set(allSharePreviews.map((preview) => preview.image)).size,
  allSharePreviews.length,
  'registered pages should not reuse unrelated artwork',
)
assert.equal(
  sharePreviewImageUrl('/unknown'),
  `${SITE_ORIGIN}${DEFAULT_SHARE_IMAGE}`,
)
assert.equal(findSharePreview('/stylist'), null)

const robots = buildRobotsTxt()
assert.match(robots, /^User-agent: \*$/m)
assert.match(robots, /^Allow: \/$/m)
assert.match(robots, /^Disallow: \/admin$/m)
assert.match(robots, /^Disallow: \/api\/$/m)
assert.match(robots, /^Sitemap: https:\/\/kindrobots\.org\/sitemap\.xml$/m)

assert.deepEqual(SITEMAP_PATHS.slice(0, 4), [
  '/',
  '/about',
  '/giving',
  '/navigation',
])
const sitemap = buildSitemapXml()
assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/)
assert.match(
  sitemap,
  /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/,
)
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => match[1],
)
assert.deepEqual(
  locs,
  SITEMAP_PATHS.map((path) => absoluteSiteUrl(path)),
)
for (const loc of locs) {
  assert.match(loc ?? '', /^https:\/\/kindrobots\.org\/[^?&#]*$/)
}
for (const route of publicRoutes) {
  assert.ok(locs.includes(`https://kindrobots.org${route}`), route)
}
// Trust pages a first visitor looks for are listed, are real content pages
// and are never gated behind an account (added 2026-11-23 PT).
for (const route of ['/silas', '/privacy', '/register']) {
  assert.ok(locs.includes(`https://kindrobots.org${route}`), route)
  assert.ok(existsSync(repoPath(`content${route}.md`)), `${route} page`)
}
// Standalone public experiences have a real page and their assigned nav tab.
for (const route of STANDALONE_GAME_PATHS) {
  assert.ok(locs.includes(`https://kindrobots.org${route}`), route)
  const slug = route.replace('/play/', '')
  assert.ok(existsSync(repoPath(`pages/play/${slug}.vue`)), `${route} page`)
  assert.ok(
    existsSync(
      repoPath(
        `content/channels/${slug === 'hybridizer' ? 'projects' : 'arcade'}/${slug}.md`,
      ),
    ),
    `${route} navigation tab`,
  )
}
assert.equal(
  existsSync(repoPath('content/channels/arcade/hybridizer.md')),
  false,
)
// Every arcade tab backed by its own play page is in the sitemap, so a new
// public game can't ship invisible to search (Slime City, Monstrique and
// Hybridizer were missing until 2026-11-21 PT). A role-gated tab is the
// opposite: an admin-only game must not be advertised (Monstrique, 2026-12-01).
for (const file of readdirSync(repoPath('content/channels/arcade'))) {
  const slug = file.replace(/\.md$/, '')
  if (!existsSync(repoPath(`pages/play/${slug}.vue`))) continue
  const gated = /^requiredRole:\s*\S/m.test(
    readFileSync(repoPath(`content/channels/arcade/${file}`), 'utf8'),
  )
  assert.equal(
    locs.includes(`https://kindrobots.org/play/${slug}`),
    !gated,
    gated
      ? `role-gated arcade game /play/${slug} must stay out of the sitemap`
      : `arcade game /play/${slug} must be listed in the sitemap`,
  )
}
// The navigation map is in the sitemap; its share copy says what it is.
const navigation = read('content/navigation.md')
assert.doesNotMatch(navigation, /All roads lead to here/)
assert.match(
  navigation,
  /\ndescription: Every Kind Robots game, story and studio/,
)
assert.equal(new Set(locs).size, locs.length, 'sitemap has no duplicates')

const robotsRoute = read('server/routes/robots.txt.ts')
assert.match(robotsRoute, /buildRobotsTxt/)
assert.match(robotsRoute, /'text\/plain; charset=utf-8'/)
const sitemapRoute = read('server/routes/sitemap.xml.ts')
assert.match(sitemapRoute, /buildSitemapXml/)
assert.match(sitemapRoute, /'application\/xml; charset=utf-8'/)
assert.doesNotMatch(sitemapRoute, /prisma/)
assert.equal(existsSync(repoPath('public/robots.txt')), false)
assert.equal(existsSync(repoPath('public/sitemap.xml')), false)

const app = read('app.vue')
assert.match(app, /from '@\/utils\/sharePreview'/)
for (const key of [
  'ogType',
  'ogSiteName',
  'ogTitle',
  'ogDescription',
  'ogUrl',
  'ogImage',
  'twitterCard',
  'twitterTitle',
  'twitterDescription',
  'twitterImage',
]) {
  assert.match(app, new RegExp(`\\b${key}:`), `app.vue useSeoMeta ${key}`)
}
assert.match(app, /twitterCard: 'summary_large_image'/)
// Share descriptions never fall back to a stale store subtitle ("Welcome to
// Kind Robots") on dedicated pages that don't describe this route.
assert.doesNotMatch(app, /^\s*pageStore\.subtitle \|\|/m)
assert.match(
  app,
  /pageStore\.describesPath\(route\.path\) \? pageStore\.subtitle : ''/,
)
// Every page declares one canonical URL built from the query-free share URL.
assert.match(app, /rel: 'canonical', href: \(\) => shareUrl\.value/)

// Home page names the site for search results (schema.org WebSite).
const website = JSON.parse(buildWebsiteJsonLd())
assert.equal(website['@type'], 'WebSite')
assert.equal(website.name, 'Kind Robots')
assert.equal(website.url, 'https://kindrobots.org/')
assert.match(app, /type: 'application\/ld\+json'/)
assert.match(app, /route\.path === '\/'/)
assert.equal(
  absoluteSiteUrl('/play/arcade/?game=zuzu-ghost-trail'),
  'https://kindrobots.org/play/arcade',
)

// Tabs, bookmarks and search results name the site exactly once.
assert.equal(siteTabTitle('Storybook'), 'Storybook | Kind Robots')
assert.equal(siteTabTitle('  Support '), 'Support | Kind Robots')
assert.equal(siteTabTitle(''), 'Kind Robots')
assert.equal(siteTabTitle(undefined), 'Kind Robots')
assert.equal(siteTabTitle('Kind Robots'), 'Kind Robots')
assert.equal(
  siteTabTitle('Mandarin Tutor | Kind Robots'),
  'Mandarin Tutor | Kind Robots',
)
assert.equal(
  siteTabTitle('Battery Maze · Kind Robots Arcade'),
  'Battery Maze · Kind Robots Arcade',
)
assert.match(app, /titleTemplate: \(title\) => siteTabTitle\(title\)/)

// The installed-app / home-screen description matches the front door.
const nuxtConfig = read('nuxt.config.ts')
assert.doesNotMatch(nuxtConfig, /friendly AI playground/)
assert.match(nuxtConfig, /description:\s*'Free handmade browser games/)

// kr-arcade/t-169 + t-171: manual checks default to strict unfurls and
// cold-open every showcase cabinet link.
const shareCheckWorkflow = read('.github/workflows/arcade-share-live-check.yml')
assert.match(shareCheckWorkflow, /workflow_dispatch:/)
assert.doesNotMatch(shareCheckWorkflow, /^\s*schedule:/m)
assert.match(shareCheckWorkflow, /strict_unfurl:[\s\S]*?default: true/)
assert.match(shareCheckWorkflow, /inputs\.strict_unfurl && '--strict-unfurl'/)
assert.match(shareCheckWorkflow, /checkArcadeColdOpenLive\.mjs/)

console.log('share preview contract OK')
