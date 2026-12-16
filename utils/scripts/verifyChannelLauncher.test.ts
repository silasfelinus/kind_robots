// /utils/scripts/verifyChannelLauncher.test.ts
//
// Nested folders stay collapsed by default, and the December 15 launcher
// direction supersedes continuous cross-channel scrolling with selection.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import {
  CHANNEL_ARTWORK_FALLBACKS,
  resolveNavigationArtwork,
} from '../navigationArtworkFallback.js'

import {
  initiallyExpandedSections,
  isCollapsibleSection,
  launcherSectionId,
  launcherSections,
  selectedLauncherChannel,
} from '../channelLauncher.js'
import type {
  ResolvedChannel,
  ResolvedTab,
} from '../../stores/helpers/channelContent.js'

function tab(
  channelKey: string,
  tabKey: string,
  options: { parent?: string; route?: string } = {},
): ResolvedTab {
  return {
    channelKey,
    tabKey,
    parentTabKey: options.parent ?? '',
    key: tabKey,
    label: tabKey,
    title: tabKey,
    route: options.route ?? `/${tabKey}`,
    requiredRole: '',
    navigation: true,
  } as ResolvedTab
}

const admin = {
  channelKey: 'admin',
  tabs: [
    tab('admin', 'artjob'),
    tab('admin', 'retired', { route: '' }),
    tab('admin', 'forum', { parent: 'retired' }),
    tab('admin', 'mermaids', { parent: 'retired' }),
  ],
} as ResolvedChannel

const projects = {
  channelKey: 'projects',
  tabs: [
    tab('projects', 'art'),
    tab('projects', 'storybook'),
    tab('projects', 'bots', { parent: 'storybook' }),
    tab('projects', 'characters', { parent: 'storybook' }),
  ],
} as ResolvedChannel

const adminSections = launcherSections(admin)
const retired = adminSections.find(
  (entry) => entry.parent?.tabKey === 'retired',
)
assert.ok(retired, 'Retired renders as its own launcher section')
assert.ok(isCollapsibleSection(retired), 'Retired is a collapsible folder')
assert.deepEqual(
  retired.tabs.map((entry) => entry.tabKey),
  ['forum', 'mermaids'],
  'a route-less parent lists only its children',
)

const projectSections = launcherSections(projects)
const storybook = projectSections.find(
  (entry) => entry.parent?.tabKey === 'storybook',
)
assert.ok(storybook && isCollapsibleSection(storybook))
assert.deepEqual(
  storybook.tabs.map((entry) => entry.tabKey),
  ['storybook', 'bots', 'characters'],
  'a routed parent stays reachable as the first card in its folder',
)
const leaves = projectSections.find((entry) => entry.parent === null)
assert.ok(leaves && !isCollapsibleSection(leaves))
assert.deepEqual(
  leaves.tabs.map((entry) => entry.tabKey),
  ['art'],
)

assert.equal(
  initiallyExpandedSections(projects, tab('projects', 'art')).size,
  0,
  'folders start collapsed',
)
assert.equal(
  initiallyExpandedSections(projects, projects.tabs[1]!).size,
  0,
  'standing on the Storybook parent page does not unfold the folder',
)
assert.deepEqual(
  [...initiallyExpandedSections(projects, projects.tabs[2]!)],
  [launcherSectionId('projects', storybook.key)],
  'the folder holding the current page opens, like the phone menu',
)
assert.equal(initiallyExpandedSections(null, null).size, 0)

const channels = [projects, admin]
assert.equal(selectedLauncherChannel(channels, 'projects', 'admin'), projects)
assert.equal(selectedLauncherChannel(channels, 'admin', 'projects'), admin)
assert.equal(selectedLauncherChannel(channels, '', 'admin'), admin)
assert.equal(selectedLauncherChannel([projects], 'admin', 'admin'), projects)
assert.equal(selectedLauncherChannel(channels, '', 'home'), projects)
assert.equal(selectedLauncherChannel([], 'admin', 'admin'), null)

const missingTabImage = '/images/channels/admin/watchlist.webp'
const adminChannelImage = '/images/channels/admin/channel.webp'
assert.equal(
  resolveNavigationArtwork(
    missingTabImage,
    adminChannelImage,
    'admin',
    new Set(),
  ),
  missingTabImage,
  'a working authored image is always preferred',
)
assert.equal(
  resolveNavigationArtwork(
    missingTabImage,
    adminChannelImage,
    'admin',
    new Set([missingTabImage]),
  ),
  adminChannelImage,
  'a broken card image falls back to its channel illustration',
)
assert.equal(
  resolveNavigationArtwork(
    missingTabImage,
    adminChannelImage,
    'admin',
    new Set([missingTabImage, adminChannelImage]),
  ),
  '/art-archive/link-preview.webp',
  'a broken channel image falls back to a shipped, repo-owned illustration',
)
assert.equal(
  resolveNavigationArtwork(
    missingTabImage,
    adminChannelImage,
    'admin',
    new Set([
      missingTabImage,
      adminChannelImage,
      '/art-archive/link-preview.webp',
      '/arcade/link-preview.webp',
    ]),
  ),
  '',
  'exhausted fallbacks stop requesting images instead of looping',
)

const projectArtworkFiles = [
  'projects/projects.md',
  'projects/art.md',
  'admin/retired/brainstorm-party.md',
  'projects/mandarin.md',
]
const projectArtwork = projectArtworkFiles.map((file) => {
  const source = readFileSync(`content/channels/${file}`, 'utf8')
  const image = source.match(/^image: (.+)$/m)?.[1]
  assert.ok(image?.startsWith('/images/'), `${file}: use authored art`)
  assert.ok(image?.endsWith('.webp'), `${file}: use raster artwork`)
  return image
})
assert.equal(new Set(projectArtwork).size, projectArtworkFiles.length)
assert.equal(
  resolveNavigationArtwork(undefined, undefined, 'projects', new Set()),
  '/images/botcafe.webp',
  'Projects does not fall back to a social-preview graphic',
)
assert.equal(
  resolveNavigationArtwork(
    undefined,
    undefined,
    'projects',
    new Set(['/images/botcafe.webp']),
  ),
  '',
)

// Every repo-owned launcher image must ship in public/. /images/** is
// git-ignored and served from the media host, /api/** is generated at runtime
// and absolute URLs are remote, so those are out of scope for this file check.
function channelContentFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`
    if (entry.isDirectory()) return channelContentFiles(path)
    return entry.name.endsWith('.md') ? [path] : []
  })
}
function isRepoOwnedArtwork(path: string): boolean {
  return (
    path.startsWith('/') &&
    !path.startsWith('//') &&
    !path.startsWith('/images/') &&
    !path.startsWith('/api/')
  )
}
assert.equal(isRepoOwnedArtwork('/arcade/link-preview.webp'), true)
assert.equal(isRepoOwnedArtwork('/images/botcafe.webp'), false)
assert.equal(isRepoOwnedArtwork('/api/deepheart/art/1'), false)
assert.equal(isRepoOwnedArtwork('https://example.com/a.webp'), false)

const missingArtwork: string[] = []
let checkedArtwork = 0
for (const file of channelContentFiles('content/channels')) {
  const source = readFileSync(file, 'utf8')
  for (const match of source.matchAll(
    /^\s*(?:image|titleArt):\s*['"]?([^'"\s#]+)['"]?\s*$/gm,
  )) {
    const path = match[1]!
    if (!isRepoOwnedArtwork(path)) continue
    checkedArtwork += 1
    if (!existsSync(`public${path}`)) missingArtwork.push(`${file}: ${path}`)
  }
}
assert.ok(checkedArtwork > 0, 'channel content declares repo-owned artwork')
assert.deepEqual(
  missingArtwork,
  [],
  'every repo-owned channel image/titleArt path resolves to a public/ file',
)
for (const fallback of Object.values(CHANNEL_ARTWORK_FALLBACKS).concat(
  '/arcade/link-preview.webp',
)) {
  if (!isRepoOwnedArtwork(fallback)) continue
  assert.ok(
    existsSync(`public${fallback}`),
    `navigation fallback ${fallback} resolves to a public/ file`,
  )
}

const launcher = readFileSync(
  'components/navigation/channel-select.vue',
  'utf8',
)
const channelRail = launcher.match(
  /<ul\b[^>]*aria-label="Channels"[\s\S]*?<\/ul>/,
)?.[0]
assert.ok(channelRail)
assert.equal(channelRail.match(/<button\b/g)?.length, 1)
assert.match(channelRail, /@click="previewChannel\(channel\)"/)
assert.match(launcher, /@click="selectTab\(block\.channel, tab\)"/)
assert.match(launcher, /v-for="block in channelBlocks"/)
assert.match(launcher, /imageFor\(tab\.image, block\.channel\)/)
assert.match(launcher, /imageFor\(section\.parent\.image, block\.channel\)/)
assert.match(launcher, /:data-channel-key="block\.channel\.channelKey"/)
assert.match(launcher, /v-for="channel in selectedChannels"/)
assert.match(launcher, /selectedChannels\.value\.map/)
assert.match(
  launcher,
  /previewedChannel\.value \? \[previewedChannel\.value\] : \[\]/,
)
assert.doesNotMatch(launcher, /Now visiting|scheduleScrollSync|channelAtScroll/)
assert.doesNotMatch(launcher, /\{\{ block\.channel\.(?:label|room) \}\}/)
assert.match(launcher, /resetGalleryScroll\(\)/)
assert.match(launcher, /minmax\(15rem,1fr\)/)
assert.match(
  launcher,
  /:aria-expanded="isSectionOpen\(block\.channel, section\)"/,
)
assert.match(launcher, /v-if="isSectionOpen\(block\.channel, section\)"/)
assert.match(launcher, /initiallyExpandedSections\(/)
assert.doesNotMatch(
  launcher,
  /@wheel=/,
  'the active gallery owns ordinary scrolling without a wheel hand-off',
)
assert.equal(existsSync('utils/channelWheelNavigation.ts'), false)

console.log(
  'Channel launcher contract passed: nested folders start collapsed (unless ' +
    'they hold the current page) and only the selected channel is shown.',
)
