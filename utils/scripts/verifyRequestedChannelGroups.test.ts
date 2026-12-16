import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const read = (path: string) => readFileSync(path, 'utf8')
const nav = (path: string) => read(`content/channels/${path}.md`)

const channel = nav('projects/index')
assert.match(channel, /\nlabel: Projects\n/)
assert.match(channel, /\ndefaultTab: projects\n/)
assert.equal(existsSync('content/channels/storybook/index.md'), false)
assert.equal(existsSync('content/channels/zuzu/index.md'), false)
assert.match(nav('admin/retired/story-storybook'), /\ntabKey: storybook\n/)
assert.match(nav('admin/retired/story-storybook'), /\nparentTabKey: retired\n/)

for (const key of [
  'bots',
  'characters',
  'facets',
  'gallery',
  'model-builder',
  'rewards',
  'scenarios',
]) {
  const file = key === 'gallery' ? 'story-gallery' : `story-${key}`
  const moved = nav(`admin/retired/${file}`)
  assert.match(moved, /\nchannelKey: admin\n/)
  assert.match(moved, /\nparentTabKey: retired\n/)
  assert.match(moved, /\nallowDirectAccess: true\n/)
  assert.equal(existsSync(`content/channels/projects/${file}.md`), false)
}

for (const key of [
  'zuzu-gamebook',
  'zuzu-showdown',
  'zuzu-shifting-lands',
  'zuzu-pinball',
  'emperor-of-dust',
  'zuzu-ghost-trail',
  'crystal-street',
]) {
  assert.match(nav(`arcade/${key}`), /\nchannelKey: arcade\n/)
}
for (const key of ['zuzu-lair']) {
  assert.match(nav(`admin/${key}`), /\nchannelKey: admin\n/)
  assert.match(nav(`admin/${key}`), /\nrequiredRole: ADMIN\n/)
  assert.equal(existsSync(`content/channels/arcade/${key}.md`), false)
}

assert.match(
  nav('arcade/emperor-of-dust'),
  /\nroute: \/play\/emperor-of-dust\n/,
)
assert.doesNotMatch(nav('arcade/emperor-of-dust'), /requiredRole: ADMIN/)
for (const key of [
  'sliding-tile-gallery',
  'save-the-plumber',
  'rainbow-bullet-hell-space-princess',
]) {
  const tab = nav(`arcade/${key}`)
  assert.match(tab, /\nchannelKey: arcade\n/)
  assert.match(tab, /Work in progress/)
  assert.doesNotMatch(tab, /requiredRole: ADMIN/)
  assert.ok(tab.includes(`route: /play/${key}`))
  assert.equal(existsSync(`content/channels/admin/${key}.md`), false)
}

for (const key of ['hybridizer', 'slime-city'] as const) {
  const channelKey = key === 'hybridizer' ? 'projects' : 'arcade'
  const playTab = nav(`${channelKey}/${key}`)
  const adminTab = nav(`admin/${key}`)
  const playPage = read(`pages/play/${key}.vue`)
  assert.ok(playTab.includes(`\nchannelKey: ${channelKey}\n`))
  // Silas, 2026-11-14: Hybridizer is browsable without an account; only
  // creating a hybrid or reviewing art needs sign-in (in the lab itself).
  if (key === 'hybridizer')
    assert.doesNotMatch(playTab, /\nrequiredPermission: /)
  else assert.match(playTab, /\nrequiredPermission: authenticated\n/)
  assert.ok(playTab.includes(`route: /play/${key}`))
  assert.doesNotMatch(playTab, /\nrequiredRole: ADMIN\n/)
  assert.match(adminTab, /\nnavigation: false\n/)
  assert.match(adminTab, /\nrequiredRole: ADMIN\n/)
  assert.ok(adminTab.includes(`route: /admin/${key}`))
  assert.ok(
    playPage.includes(`~/pages/admin/${key}.vue`),
    'Play route reuses the existing game surface and Pinia state',
  )
  assert.ok(existsSync(`pages/admin/${key}.vue`))
}
assert.equal(existsSync('content/channels/arcade/hybridizer.md'), false)
assert.doesNotMatch(nav('arcade/index'), /Hybridizer/)
assert.match(nav('projects/index'), /Hybridizer/)
assert.match(nav('projects/tarot'), /\nlabel: Kind Tarot\n/)
assert.equal(existsSync('content/channels/projects/k8-wildlife.md'), false)
assert.equal(existsSync('content/channels/admin/k8-wildlife.md'), false)
assert.equal(existsSync('content/k8-wildlife.md'), false)
assert.match(
  read('utils/projectPlacements.ts'),
  /hybridizer: \{\s*channelKey: 'projects'/,
)

const featuredHome = read('components/home/home-visitor-directory.vue')
for (const [title, slug] of [
  ['Slime City', 'slime-city'],
  ['Hybridizer', 'hybridizer'],
] as const) {
  const start = featuredHome.indexOf(`    title: '${title}',`)
  assert.ok(start >= 0, `${title} must appear in featured dashboard`)
  const entry = featuredHome.slice(start, featuredHome.indexOf('\n  },', start))
  const category = slug === 'hybridizer' ? 'create' : 'play'
  assert.ok(entry.includes(`category: '${category}'`))
  assert.ok(
    entry.includes(`route: '/play/${slug}'`),
    `${title} must link to its active Play route`,
  )
  if (slug === 'hybridizer')
    assert.ok(
      !entry.includes('Sign in') &&
        entry.includes("tag: 'Creature fusion · Browse free'"),
      'Hybridizer is browsable without an account (Silas, 2026-11-14)',
    )
  else
    assert.ok(
      entry.includes("tag: 'Tactical card battles · Sign in'"),
      'Login gate is disclosed',
    )
  if (slug === 'slime-city') {
    assert.ok(
      entry.includes(
        "image: '/images/slime-city/slime-city-01-radioactive-gutter-desktop.webp'",
      ),
      'Slime City uses the Gutter Glam cover',
    )
  } else {
    assert.ok(
      entry.includes("image: '/api/art/images/271458/file'"),
      'Hybridizer uses its delivered, public painted homepage highlight',
    )
    assert.ok(
      !entry.includes('montage: ['),
      'Hybridizer no longer falls back to the starter-painting montage',
    )
  }
}
assert.match(
  featuredHome,
  /v-if="\s*feature\.montage\?\.length\s*&&\s*!hasCuratedFeatureHero\(feature\)\s*"/,
)
assert.match(featuredHome, /v-else-if="featureArt\(feature\)"/)
assert.match(featuredHome, /v-else\s+class="flex h-full items-center/)

assert.match(nav('admin/retired'), /\nsort: 9999\n/)
for (const key of ['abode-desk', 'brainstorm-party']) {
  const retired = nav(`admin/retired/${key}`)
  assert.match(retired, /\nchannelKey: admin\n/)
  assert.match(retired, /\nparentTabKey: retired\n/)
  assert.equal(existsSync(`content/channels/projects/${key}.md`), false)
}
assert.match(nav('arcade/deepheart'), /\nroute: \/play\/deepheart\n/)
assert.doesNotMatch(nav('arcade/deepheart'), /\nrequiredRole: ADMIN\n/)
assert.match(nav('admin/deepheart'), /\nnavigation: false\n/)
assert.match(
  read('pages/play/tarot.vue'),
  /v-if="userStore\.isAdmin"\s+to="\/admin\/tarot"/,
)
assert.match(nav('admin/zuzu-lair'), /\nroute: \/admin\/zuzu-lair\n/)
assert.equal(existsSync('pages/play/zuzu-lair.vue'), false)
assert.equal(existsSync('pages/admin/zuzu-lair.vue'), true)
assert.match(
  nav('arcade/zuzu-ghost-trail'),
  /\nroute: \/play\/zuzu-ghost-trail\n/,
)
assert.match(
  read('pages/play/zuzu-ghost-trail.vue'),
  /<ArcadeCabinet slug="zuzu-ghost-trail" \/>/,
)

for (const [route, cabinetSlug] of [
  ['zuzu-ghost-trail', 'zuzu-ghost-trail'],
  ['zuzu-pinball', 'zuzu-pinball'],
] as const) {
  const source = read(`pages/play/${route}.vue`)
  assert.match(source, /h-full min-h-0/)
  assert.match(source, /kr-scroll min-h-0 flex-1/)
  assert.equal((source.match(/kr-scroll/g) ?? []).length, 1)
  assert.ok(source.includes(`<ArcadeCabinet slug="${cabinetSlug}" />`))
}
const showdown = read('pages/play/zuzu-showdown.vue')
assert.match(showdown, /<details class="kr-panel/)
assert.match(showdown, /Match setup &amp; training/)
assert.doesNotMatch(showdown, /<h2 class="mb-2 font-bold">Controls<\/h2>/)
assert.match(nav('arcade/zuzu-showdown'), /Gamepad|gamepad/i)
const sitewideAudit = read('utils/scripts/auditResponsiveLayout.mjs')
assert.match(sitewideAudit, /clippedGalleries/)
assert.match(sitewideAudit, /viewportReadings/)
assert.match(
  read('.github/workflows/responsive-layout-audit.yml'),
  /--viewport-report audit-shots\/viewport-ownership\.json/,
)

for (const tab of ['aquarium', 'experiments', 'shifting-desks']) {
  assert.match(nav(`arcade/${tab}`), /\nchannelKey: arcade\n/)
  assert.equal(existsSync(`content/channels/projects/${tab}.md`), false)
}

for (const tab of ['art', 'video-generator', 'mandarin', 'button']) {
  assert.match(nav(`projects/${tab}`), /\nchannelKey: projects\n/)
}

assert.equal(existsSync('content/channels/projects/daily-pitches.md'), false)
assert.match(nav('admin/daily-pitches'), /\nchannelKey: admin\n/)
assert.match(nav('admin/daily-pitches'), /\nrequiredRole: ADMIN\n/)
for (const key of [
  'dead-air',
  'emperor-art-review',
  'lora-studio',
  'project-progress',
  'arcade-audio',
  'site-stats',
  'adverts',
  'daily-pitches',
  'tarot',
  'comic-studio',
  'zuzu-lair',
  'coat-dance',
  'zuzu-world',
  'zuzu-pinball-workshop',
  'butterfly-gallery',
  'art-archive',
  'art-review',
  'playbook-manager',
  'playbook-kit',
]) {
  assert.match(nav(`admin/${key}`), /\nparentTabKey: retired\n/)
  assert.match(nav(`admin/${key}`), /\nrequiredRole: ADMIN\n/)
}
for (const key of [
  'zuzu-ghost-trail',
  'zuzu-pinball',
  'zuzu-showdown',
  'save-the-plumber',
  'rainbow-bullet-hell-space-princess',
  'sliding-tile-gallery',
]) {
  assert.match(nav(`arcade/${key}`), /\nnavigation: false\n/)
}

assert.equal(existsSync('content/channels/projects/music-video.md'), false)
const videoStudio = nav('projects/video-generator')
assert.ok(videoStudio.includes('route: /play/video-generator'))
assert.match(videoStudio, /Music Videos tab/)
assert.equal(existsSync('content/channels/admin/music-video.md'), false)
assert.match(
  read('utils/projectPlacements.ts'),
  /route: '\/play\/video-generator\?studio=music'/,
)
assert.doesNotMatch(featuredHome, /title: 'Art Gallery & Studio'/)
assert.doesNotMatch(featuredHome, /title: 'Daily Dreams'/)
assert.doesNotMatch(featuredHome, /title: 'Music Videos'/)
assert.match(nav('projects/art'), /\nroute: \/art\n/)
assert.match(nav('home/dashboard'), /\nroute: \/\n/)
assert.equal(existsSync('components/music-video/music-video-studio.vue'), true)

console.log('Requested navigation grouping contract passed')

for (const path of [
  'arcade/slime-city',
  'arcade/slime-city-duels',
  'admin/slime-city',
  'admin/slime-city-review',
  'admin/slime-city-radio',
]) {
  const tab = nav(path)
  const cover =
    '/images/slime-city/slime-city-01-radioactive-gutter-desktop.webp'
  assert.ok(tab.includes(`\nimage: ${cover}\n`), `${path} navigation cover`)
  assert.ok(
    tab.includes(`\ntutorial:\n  image: ${cover}\n`),
    `${path} tutorial cover`,
  )
}

const kindRadioStudio = nav('admin/slime-city-radio')
assert.match(kindRadioStudio, /\nlabel: Kind Radio Studio\n/)
assert.match(kindRadioStudio, /\nroute: \/admin\/slime-city-radio\n/)
assert.match(kindRadioStudio, /\nrequiredRole: ADMIN\n/)
assert.match(kindRadioStudio, /\nparentTabKey: retired\n/)
assert.doesNotMatch(kindRadioStudio, /\nnavigation: false\n/)
