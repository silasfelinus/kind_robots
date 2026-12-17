import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

import {
  navigationDestinations,
  navigationSubtabs,
  navigationTabs,
} from '../channelTabGroups.js'
import { channelTabsToCards } from '../../stores/helpers/channelCards.js'
import {
  curatedNavigationImage,
  navigationHeroSlotKey,
} from '../adverts/navigationHero.js'
import type {
  ResolvedChannel,
  ResolvedTab,
} from '../../stores/helpers/channelContent.js'

function source(path: string): string {
  return readFileSync(path, 'utf8')
}

const workspaceHeader = source('components/navigation/workspace-header.vue')
const channelSelect = source('components/navigation/channel-select.vue')
const channelTabList = source('components/navigation/channel-tab-list.vue')

const artjobShortcut =
  workspaceHeader.split('to="/artjob"')[1]?.split('</NuxtLink>')[0] ?? ''
assert.match(
  artjobShortcut,
  /min-w-8[^"]*px-1[^"]*xl:min-w-12/,
  'the queue shortcut must grow to fit large counts instead of retaining a fixed square width',
)
assert.doesNotMatch(artjobShortcut, /btn-square|indicator-item/)
assert.match(
  artjobShortcut,
  /grid h-full min-w-5 grid-cols-1 place-items-center/,
  'the count and icon must share a grid cell so the count contributes to the button width',
)
assert.match(
  artjobShortcut,
  /pointer-events-none z-10 col-start-1 row-start-1[^"]*justify-self-end/,
  'the queue badge must stay above its own icon and allow clicks through',
)
assert.match(
  workspaceHeader,
  /absolute right-0 top-0[^"]*z-10[^"]*pointer-events-none/,
  'pinned-game badges must remain above their icons',
)
assert.match(
  source('components/navigation/account-hub.vue'),
  /pointer-events-none absolute right-0 -top-1 z-10/,
  'the notification badge must not extend toward the next header control',
)

assert.equal(
  (workspaceHeader.match(/<channel-select\b/g) ?? []).length,
  2,
  'only the mobile and desktop variants of the same launcher may appear in the header',
)
assert.ok(
  workspaceHeader.includes('unified-mobile') &&
    workspaceHeader.includes(
      'class="nav-launcher-phone min-w-0 flex-1 sm:hidden"',
    ) &&
    workspaceHeader.includes(
      'class="nav-launcher-desktop hidden min-w-0 sm:block"',
    ),
  'phone and desktop must have one active navigation launcher at their respective widths',
)
assert.doesNotMatch(
  workspaceHeader,
  /<tab-select\b/,
  'the separate desktop tab dropdown must not return',
)
assert.ok(
  channelSelect.includes(':name="activeTab?.icon || activeChannel.icon"') &&
    channelSelect.includes('{{ currentPageTitle }}') &&
    channelSelect.includes('{{ currentPageSubtitle }}') &&
    channelSelect.includes('Navigate workspace — ${currentPageTitle}'),
  'both launcher triggers must display the authored page title, description and icon rather than a duplicate header caption',
)
assert.doesNotMatch(
  channelSelect,
  /Now visiting|aria-label="Current page"/,
  'the duplicated in-flyout current-page panel must not return; the trigger already names the page (owner direction 2026-12-15)',
)
assert.ok(
  channelSelect.includes('v-if="unifiedMobile"') &&
    channelSelect.includes('v-for="channel in visibleChannels"') &&
    channelSelect.includes('@select="selectTab(channel, $event)"'),
  'the unified phone dropdown must render a grouped, directly selectable channel/tab list',
)

assert.equal(
  channelTabList.match(
    /class="w-full whitespace-nowrap text-\[0\.7rem\] font-medium tracking-tight opacity-65"/g,
  )?.length,
  2,
  'top-level and nested tab rows must keep full one-line descriptions visible at all widths',
)
assert.doesNotMatch(
  channelTabList,
  /line-clamp/,
  'tab descriptions must never be line-clamped',
)

function channelMarkdownFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`
    if (entry.isDirectory()) return channelMarkdownFiles(path)
    return entry.isFile() && entry.name.endsWith('.md') ? [path] : []
  })
}

for (const path of channelMarkdownFiles('content/channels')) {
  if (path.endsWith('/index.md')) continue
  const content = source(path)
  if (/\nnavigation: false\n/.test(content)) continue
  const summary = content.match(/^summary:\s*['"]?(.+?)['"]?\s*$/m)?.[1]?.trim()
  assert.ok(summary, `${path} must provide a nav summary`)
  assert.ok(
    summary.length <= 40,
    `${path} nav summary must stay at 40 characters or fewer (got ${summary.length})`,
  )
}
assert.ok(
  channelTabList.includes('v-if="tab.route"') &&
    channelTabList.includes("emit('select', tab)") &&
    channelTabList.includes('Open {{ tab.label }}'),
  'A routed submenu parent such as Storybook must retain an Open Storybook destination.',
)
assert.ok(
  channelTabList.includes('navigationSubtabs') &&
    channelTabList.includes("tab.label + ' subtabs'"),
  'the shared tab list must render expandable nested subtabs',
)
const categoryRow = channelSelect.match(
  /<ul\s+class="([^"]+)"\s+data-testid="channel-category-row"[\s\S]*?<\/ul>/,
)
assert.ok(
  categoryRow !== null &&
    (categoryRow?.[1] ?? '').split(' ').includes('shrink-0') &&
    !(categoryRow?.[1] ?? '').includes('flex-col') &&
    !(categoryRow?.[1] ?? '').includes('kr-anchor-scroll') &&
    (categoryRow?.[0] ?? '').includes('v-for="channel in visibleChannels"') &&
    (categoryRow?.[0] ?? '').includes('min-w-0 flex-1') &&
    channelSelect.indexOf('data-testid="channel-category-row"') <
      channelSelect.indexOf('ref="channelFlyout"') &&
    channelSelect.includes('class="channel-submenu @container min-h-0'),
  'the role-filtered category row must remain above the bounded scrolling destination pane at all breakpoints',
)

assert.ok(
  channelSelect.includes(':reset-subtabs-token="mobileSubtabsResetToken"') &&
    channelSelect.includes('mobileSubtabsResetToken.value += 1') &&
    channelTabList.includes('() => props.resetSubtabsToken') &&
    channelTabList.includes("expandedParentKey.value = ''"),
  'the unified phone picker must reopen with nested subtab groups collapsed',
)

assert.ok(
  channelSelect.includes("'--launcher-height': `${channelFlyoutMaxHeight}px`") &&
    channelSelect.includes('height: var(--launcher-hero-height)') &&
    channelSelect.includes('max-height: var(--launcher-card-art-height)') &&
    !channelSelect.includes("scrollbarGutter: 'stable'"),
  'the launcher must size its spotlight and card art to the available height before falling back to overflow scrolling',
)

const contentConfig = source('content.config.ts')
assert.match(
  contentConfig,
  /const channelSchema = sharedNavigationSchema\.extend\(\{[\s\S]*?navigation: contentNavigationSchema\.default\(true\),[\s\S]*?\}\)/,
  'channel content must default navigation to true so ordinary tabs remain in channel submenus unless they explicitly opt out',
)
assert.match(
  contentConfig,
  /const pageSchema = sharedNavigationSchema\.extend\(\{[\s\S]*?navigation: contentNavigationSchema\.default\(false\),[\s\S]*?\}\)/,
  'ordinary page content must keep its existing navigation:false default',
)

const NESTED_TABS = new Set([
  'home:newsfeed',
  'home:friends',
  'home:giving',
  'home:giftshop',
  'admin:project-placement',
  'admin:forum-moderation',
  'admin:navigation-health',
  'admin:user-admin',
])

function tab(
  channelKey: string,
  tabKey: string,
  parentTabKey = '',
): ResolvedTab {
  return {
    channelKey,
    tabKey,
    parentTabKey,
    key: tabKey,
    label: tabKey,
    title: tabKey,
    route: parentTabKey || tabKey !== 'retired' ? `/${tabKey}` : '',
    requiredRole: '',
    navigation: !NESTED_TABS.has(`${channelKey}:${tabKey}`),
  } as ResolvedTab
}

function channel(channelKey: string, tabKeys: string[]): ResolvedChannel {
  return {
    channelKey,
    tabs: tabKeys.map((tabKey) => tab(channelKey, tabKey)),
  } as ResolvedChannel
}

const home = channel('home', [
  'account',
  'newsfeed',
  'friends',
  'about',
  'giving',
  'giftshop',
])
assert.deepEqual(
  navigationTabs(home).map((entry) => entry.tabKey),
  ['account', 'about'],
  'Home navigation must expose the two consolidated hubs instead of their nested destinations',
)
assert.deepEqual(
  channelTabsToCards(home).map((entry) => entry.key),
  ['account', 'about'],
  'fallback navigation card decks must obey the same consolidation as the tab menus',
)

const retiredTabKeys = [
  'shared-with-me',
  'forum',
  'academy',
  'hair-studio',
  'voice-lab',
  'challenges',
  'watchlist',
  'ui-gallery',
  'missing-image-test',
  'achievement-art',
  'social-drafts',
  'appmaker',
  'conductor-app',
  'mermaids',
  'scene-animator',
  'storybook',
  'bots',
  'characters',
  'facets',
  'dreams',
  'model-builder',
  'rewards',
  'scenarios',
]

const admin = {
  channelKey: 'admin',
  tabs: [
    tab('admin', 'artjob'),
    tab('admin', 'project-placement'),
    tab('admin', 'navigation-health'),
    tab('admin', 'user-admin'),
    tab('admin', 'forum-moderation'),
    tab('admin', 'retired'),
    ...retiredTabKeys.map((tabKey) => tab('admin', tabKey, 'retired')),
  ],
} as ResolvedChannel

assert.deepEqual(
  navigationTabs(admin).map((entry) => entry.tabKey),
  ['artjob', 'retired'],
  'Admin navigation must expose Retired while Users & Moderation moves to Account',
)
assert.deepEqual(
  navigationSubtabs(admin, 'retired').map((entry) => entry.tabKey),
  retiredTabKeys,
  'Retired must expose archived surfaces as Admin subtabs',
)
assert.equal(
  navigationDestinations(admin).some((entry) => entry.tabKey === 'retired'),
  false,
  'route-less subtab parents must not become destination links',
)
assert.deepEqual(
  channelTabsToCards(admin).map((entry) => entry.key),
  ['artjob'],
  'hidden tabs, subtab parents, and subtab children must stay out of top-level fallback card decks',
)

for (const path of [
  'content/channels/home/newsfeed.md',
  'content/channels/home/friends.md',
  'content/channels/home/giving.md',
  'content/channels/home/giftshop.md',
  'content/channels/admin/project-placement.md',
  'content/channels/admin/forum-moderation.md',
]) {
  const content = source(path)
  assert.match(
    content,
    /\nnavigation: false\n/,
    `${path} must declare that it is nested, not deleted`,
  )
  assert.doesNotMatch(
    content,
    /\nvisible: false\n/,
    `${path} must remain in the resolved route/access graph`,
  )
}

const accountTab = source('content/channels/home/account.md')
assert.match(accountTab, /\nlabel: Account\n/)
assert.match(accountTab, /\nroute: \/account\n/)
assert.match(accountTab, /\nrequiredPermission: authenticated\n/)

const accountPage = source('content/account.md')
assert.match(accountPage, /\n:account-center\n/)
const accountCenter = source('components/user/account-center.vue')
const accountLinksIndex = accountCenter.indexOf('<home-account-links />')
const accountSettingsIndex = accountCenter.indexOf('<account-settings />')
assert.ok(
  accountLinksIndex >= 0 &&
    accountSettingsIndex >= 0 &&
    accountLinksIndex < accountSettingsIndex,
  'Account center must show Newsfeed and Friends links before the existing account controls',
)
const accountLinks = source('components/home/home-account-links.vue')
for (const route of [
  '/plan/newsfeed',
  '/friends',
  '/build/animation-manager',
]) {
  assert.ok(
    accountLinks.includes(`to="${route}"`),
    `Account hub must link to ${route}`,
  )
}
assert.equal(
  accountLinks.includes('to="/account"'),
  false,
  'Account hub must not link back to itself',
)
assert.match(
  source('content/friends.md'),
  /\nrequiredPermission: authenticated\n/,
  'Friends must keep its direct-route authentication requirement',
)

const aboutTab = source('content/channels/home/about.md')
assert.match(aboutTab, /\nlabel: Support\n/)
assert.match(aboutTab, /\ntitle: Support\n/)
assert.match(aboutTab, /\nroute: \/about\n/)
assert.match(source('content/about.md'), /\ntitle: 'Support'\n/)
assert.match(source('content/about.md'), /\n:about-page\n/)
// Support/Giving/Gift Shop share the giftshop dashboard; the header picker's
// compact related-page links retain those siblings, so the about page no longer
// carries its own in-page tab card (global-ui t-033).
const aboutPage = source('components/pages/about-page.vue')
for (const route of ['/giving', '/sanctuary']) {
  assert.ok(
    !aboutPage.includes(`to="${route}"`),
    `About must not repeat the ${route} tab link in-page`,
  )
}
const channelPicker = source('components/navigation/channel-select.vue')
assert.ok(
  channelPicker.includes('const siblingTabs = computed<ResolvedTab[]>'),
  'Channel picker must retain hidden same-dashboard sibling links',
)
assert.ok(
  channelPicker.includes('tab.dashboardKey === current.dashboardKey'),
  'Sibling tabs must be grouped by dashboardKey',
)
for (const tabFile of ['about', 'giving', 'giftshop']) {
  assert.match(
    source(`content/channels/home/${tabFile}.md`),
    /\ndashboardKey: giftshop\n/,
    `${tabFile} must stay in the giftshop dashboard so the picker lists it`,
  )
}

assert.equal(
  existsSync('content/channels/retired/index.md'),
  false,
  'Retired must not return as a top-level channel',
)
const retiredParent = source('content/channels/admin/retired.md')
assert.match(retiredParent, /\nchannelKey: admin\n/)
assert.match(retiredParent, /\ntabKey: retired\n/)
assert.doesNotMatch(retiredParent, /\nroute: /)

assert.equal(
  existsSync('content/channels/admin/serendipity.md'),
  false,
  'Serendipity lives in Projects, not Admin',
)
assert.equal(existsSync('content/channels/admin/retired/serendipity.md'), false)
const serendipityTab = source('content/channels/projects/serendipity.md')
assert.match(serendipityTab, /\nchannelKey: projects\n/)
assert.doesNotMatch(serendipityTab, /\nparentTabKey: /)
assert.match(serendipityTab, /\nroute: \/serendipity\n/)
assert.match(serendipityTab, /\nrequiredPermission: family\n/)
const serendipityPage = source('content/serendipity.md')
assert.match(serendipityPage, /\nchannelKey: projects\n/)
assert.match(serendipityPage, /\nrequiredPermission: family\n/)

const userAdminTab = source('content/channels/admin/user-admin.md')
assert.match(userAdminTab, /\nlabel: Users & Moderation\n/)
assert.match(userAdminTab, /\nnavigation: false\n/)
assert.match(userAdminTab, /\nrequiredRole: ADMIN\n/)
const userAdminPage = source('content/user-admin.md')
assert.match(userAdminPage, /\nchannelKey: home\n/)
assert.match(userAdminPage, /\ntabKey: account\n/)
assert.match(userAdminPage, /\n:user-admin-center\n/)
assert.ok(accountLinks.includes('to="/user-admin"'))
assert.ok(accountLinks.includes('v-if="userStore.isAdmin"'))
const userAdminCenter = source('components/user/user-admin-center.vue')
assert.ok(userAdminCenter.includes('<user-manager-directory />'))
assert.ok(userAdminCenter.includes('<forum-moderation-panel />'))
assert.ok(
  source('pages/admin/forum-moderation.vue').includes(
    '<forum-moderation-panel />',
  ),
  'the legacy moderation route must reuse the shared moderation panel',
)

const animationManagerTab = source(
  'content/channels/admin/animation-manager.md',
)
assert.match(animationManagerTab, /\nnavigation: false\n/)
assert.doesNotMatch(animationManagerTab, /\nrequiredRole: ADMIN\n/)
const animationManagerPage = source('content/build/animation-manager.md')
assert.match(animationManagerPage, /\nchannelKey: home\n/)
assert.match(animationManagerPage, /\ntabKey: account\n/)

const loraTriageTab = source('content/channels/admin/lora-triage.md')
assert.match(loraTriageTab, /\nnavigation: false\n/)
assert.match(loraTriageTab, /\nrequiredRole: ADMIN\n/)
const resourceManager = source('components/resources/resource-manager.vue')
assert.equal(
  resourceManager.match(/to="\/admin\/lora-triage"/g)?.length,
  2,
  'Resources must expose LoRA Triage from both toolbar states',
)

const loraTriage = source('pages/admin/lora-triage.vue')
assert.match(
  loraTriage,
  /<main class="kr-surface flex h-full min-h-0 flex-col overflow-hidden">/,
  'LoRA Triage must bound its gallery scroll owner inside a flex column',
)
assert.match(
  loraTriage,
  /<div class="kr-scroll kr-container-wide w-full space-y-4 p-4 md:p-6">/,
  'LoRA Triage must retain the gallery scroll owner',
)
assert.match(
  loraTriage,
  /<header-page-bar>\s*<div class="lt-bar" data-testid="lora-triage-bar">/,
  'LoRA Triage toolbar actions must sit on a readable surface: the docked system bar, not loose over page art',
)
assert.ok(
  loraTriage.includes('to="/resources"'),
  'LoRA Triage must link to the installed model library',
)
assert.ok(
  loraTriage.includes('to="/resources?tab=discover"'),
  'LoRA Triage must link to model discovery and downloads',
)
assert.match(
  loraTriage,
  /class="grid grid-cols-3 gap-2 lg:grid-cols-6"/,
  'LoRA Triage mobile counts must use two rows instead of three',
)

for (const path of [
  'content/channels/admin/appmaker.md',
  'content/channels/admin/conductor-app.md',
  'content/channels/admin/mermaids.md',
  'content/channels/admin/scene-animator.md',
]) {
  assert.match(
    source(path),
    /\nparentTabKey: retired\n/,
    `${path} must live under Admin > Retired`,
  )
}

const placement = source('content/channels/admin/project-placement.md')
assert.match(placement, /\nroute: \/project-placement\n/)
assert.match(placement, /\nrequiredRole: ADMIN\n/)

for (const path of ['content/channels/admin/artjob.md', 'content/artjob.md']) {
  assert.match(
    source(path),
    /\nicon: kind-icon:palette-color\n/,
    `${path} must use the art-oriented queue icon`,
  )
}

assert.ok(
  source('components/navigation/navigation-trimmed.vue').includes(
    'navigationDestinations(channel)',
  ),
  'the full navigation directory must link leaf destinations rather than subtab parents',
)

assert.match(
  source('components/navigation/navigation-trimmed.vue'),
  /class="directory-home kr-unbound flex w-full flex-col gap-3"/,
  'the destination directory must use the content page scroll owner',
)
assert.doesNotMatch(
  source('components/navigation/navigation-trimmed.vue'),
  /class="kr-scroll|overflow-y-auto/,
  'do not create nested scrolling inside the content page scroll owner',
)
assert.match(
  source('pages/[...slug].vue'),
  /content-host flex h-full min-h-0 w-full flex-col overflow-y-auto/,
  'the existing content host must remain responsible for reaching the final directory card',
)
assert.match(
  source('components/navigation/navigation-trimmed.vue'),
  /class="directory-grid grid gap-3"/,
  'destinations should render as grouped responsive cards, not compact strips',
)
assert.match(
  source('components/navigation/navigation-trimmed.vue'),
  /min-h-32 min-w-0 items-stretch/,
  'directory cards need legible rectangular artwork and readable copy',
)
assert.match(
  source('components/navigation/navigation-trimmed.vue'),
  /grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 21rem\), 1fr\)\)/,
  'the directory grid must follow the available container width',
)
assert.match(
  source('components/navigation/navigation-trimmed.vue'),
  /@container \(min-width: 80rem\)[\s\S]*?repeat\(4, minmax\(0, 1fr\)\)/,
  'the wide desktop directory must not compress into tiny tiles',
)
assert.doesNotMatch(
  source('components/navigation/navigation-trimmed.vue'),
  /kr-panel-compact-xs|sm:grid-cols-2 lg:grid-cols-3/,
  'the directory must not regress to tiny horizontal strips or viewport-based columns',
)
assert.match(
  source('components/navigation/navigation-trimmed.vue'),
  /navigationDestinations\(channel\)/,
  'all routed navigation destinations must remain available',
)
assert.match(
  source('components/navigation/navigation-trimmed.vue'),
  /v-model="query"/,
  'the destination search field must remain functional',
)
assert.match(
  source('components/navigation/navigation-trimmed.vue'),
  /isAdminOnlyTab\(channel, tab\)/,
  'mixed-channel admin badges must be preserved',
)
assert.match(
  source('components/navigation/navigation-trimmed.vue'),
  /:to="tabTo\(channel, tab\)"/,
  'duplicate tab routes must still be disambiguated',
)

const channelStoreSource = source('stores/channelContentStore.ts')
const pickerSource = source('components/navigation/channel-select.vue')
assert.match(
  pickerSource,
  /kr-text-black-sm line-clamp-2 leading-tight xl:text-base/,
  'visual navigation cards must wrap long game titles instead of truncating them',
)
const siteDirectorySource = source(
  'components/navigation/navigation-trimmed.vue',
)
const accountHubSource = source('components/navigation/account-hub.vue')
assert.ok(
  accountHubSource.includes(
    'class="account-hub static flex min-w-0 justify-center sm:relative"',
  ) &&
    accountHubSource.includes('<div class="relative">') &&
    accountHubSource.includes('class="absolute left-2 right-2 top-full') &&
    accountHubSource.includes('sm:left-auto sm:right-0 sm:w-80'),
  'phone account menu must be anchored to the full header while its avatar badge and desktop dropdown keep their own positioning',
)
const homePageSource = source('components/home/home-page.vue').replace(
  /\s+/g,
  ' ',
)
const visitorDirectorySource = source(
  'components/home/home-visitor-directory.vue',
)
assert.ok(
  channelStoreSource.includes('const navigationChannels = computed(() =>'),
)
assert.ok(channelStoreSource.includes("channel.channelKey !== 'home'"))
assert.ok(pickerSource.includes('channelContentStore.navigationChannels'))
assert.ok(
  siteDirectorySource.includes('channelContentStore.navigationChannels'),
)
assert.ok(
  pickerSource.includes('{{ currentPageTitle }}') &&
    pickerSource.includes('activeTab.value?.title') &&
    pickerSource.includes('activeTab.value?.label'),
  'Home and every other channel should show the authored tab/page title in the launcher',
)
assert.ok(
  homePageSource.includes("route.query.view !== 'dashboard'"),
  'Daily Dream visitors must be able to access the original dashboard by direct link',
)
assert.ok(
  homePageSource.includes('@open-dashboard="homeMode = \'dashboard\'"'),
  'admins must retain a way to open their dashboard from the compact homepage',
)
assert.ok(
  visitorDirectorySource.includes('Admin dashboard →'),
  'the admin dashboard shortcut must appear beside the gallery header',
)
assert.doesNotMatch(
  visitorDirectorySource,
  /aria-label="Welcome to Kind Robots"/,
  'the duplicate welcome banner must not consume the mobile viewport',
)
assert.doesNotMatch(
  visitorDirectorySource,
  /Enter the Arcade/,
  'Arcade is already featured and needs no separate hero button',
)
assert.doesNotMatch(
  visitorDirectorySource,
  /feature\.related/,
  'featured cards must link directly to destinations without nested related-link lists',
)
assert.match(
  source('content/channels/projects/art.md'),
  /\nroute: \/art\n/,
  'Art Gallery must retain its Projects navigation destination',
)
assert.match(
  source('content/channels/home/dashboard.md'),
  /\nroute: \/\n/,
  'Daily Dreams must retain the original Home dashboard navigation destination',
)
assert.ok(homePageSource.includes('<home-visitor-directory v-else'))
assert.ok(homePageSource.includes('v-if="isAdmin"'))
assert.ok(
  homePageSource.includes('flex h-full min-h-0 flex-col gap-2 overflow-hidden'),
)
for (const route of [
  '/play/arcade',
  '/play/tarot',
  '/play/checkmate-chaos',
  '/play/deepheart',
  '/play/shifting-desks',
  '/play/aquarium',
  '/play/memory',
  '/play/emperor-of-dust',
  '/play/crystal-street',
  '/play/zuzu-shifting-lands',
  '/play/zuzu-gamebook',
  '/play/ecotone',
]) {
  assert.ok(
    visitorDirectorySource.includes("route: '" + route + "'"),
    'public showcase must preserve the visitor destination ' + route,
  )
}
assert.ok(
  visitorDirectorySource.includes(
    "image: '/images/slime-city/slime-city-01-radioactive-gutter-desktop.webp'",
  ),
  'Slime City highlight uses the external Gutter Glam cover',
)
assert.match(
  visitorDirectorySource,
  /if \(feature\.route === '\/play\/slime-city'\) return feature\.image/,
  'Slime City highlight cannot revert to a stale curated cover',
)
assert.doesNotMatch(
  visitorDirectorySource,
  /feature\.category|\/ Kind Robots|BLACKOUT CCG/,
  'highlight tiles use a concise genre tag and title, not a category eyebrow',
)
for (const artImageId of [272634, 271458]) {
  assert.ok(
    visitorDirectorySource.includes(`'/api/art/images/${artImageId}/file'`),
    'homepage highlights must reference delivered generated artwork ' +
      artImageId,
  )
}
assert.match(
  visitorDirectorySource,
  /v-if="\s*feature\.montage\?\.length\s*&&\s*!hasCuratedFeatureHero\(feature\)\s*"/,
  'montage highlights (The Arcade) must display their illustrated montage',
)
assert.doesNotMatch(
  visitorDirectorySource,
  /route: '\/play\/(slime-city|hybridizer)',\s*image: ''/,
  'Slime City and Hybridizer must not regress to gradient-only highlights',
)
assert.ok(
  !visitorDirectorySource.includes("image: '/zuzu-pinball/river-croc.webp'"),
  'Zuzu pinball sprite atlas must not be used as a featured cover',
)
for (const internal of [
  '/admin/emperor-of-dust',
  '/admin/crystal-street',
  '/admin/zuzu-lair',
  '/butterfly-gallery',
  '/tzaddik-gallery',
  '/admin/save-the-plumber',
]) {
  assert.equal(
    visitorDirectorySource.includes("route: '" + internal + "'"),
    false,
    'private project must not appear as a playable public feature: ' + internal,
  )
}
for (const route of [
  '/daily-dream-studio',
  '/play/chessweeper',
  '/play/mandarin',
  '/play/ruler-hooked',
  '/play/save-the-plumber',
  '/play/rainbow-bullet-hell-space-princess',
  '/play/zuzu-ghost-trail',
  '/play/zuzu-showdown',
  '/play/zuzu-pinball',
  '/play/arcade?game=kind-pinball',
]) {
  assert.ok(
    !visitorDirectorySource.includes("route: '" + route + "'"),
    'excluded game must not occupy homepage highlights: ' + route,
  )
}
assert.doesNotMatch(visitorDirectorySource, /zuzu-last-bell-title\.webp/)
assert.doesNotMatch(visitorDirectorySource, /title: 'The World of Zuzu'/)
assert.doesNotMatch(visitorDirectorySource, /route: '\/play\/zuzu'/)
for (const title of [
  'Emperor of Dust',
  'Zuzu: Shifting Lands',
  'Zuzu Gamebook',
  'Ecotone: Weird Humboldt',
]) {
  assert.ok(visitorDirectorySource.includes("title: '" + title + "'"))
}
assert.equal(
  visitorDirectorySource.includes("title: 'Rebel Button'"),
  false,
  'Rebel Button may stay in Projects but must not occupy homepage highlights',
)
const storybookTableSource = source('components/storybook/storybook-table.vue')
const serverSelectorSource = source('components/navigation/server-selector.vue')
assert.ok(
  storybookTableSource.includes('button-label="Add OpenAI / Claude key"'),
)
assert.ok(storybookTableSource.includes('<server-selector'))
assert.ok(
  storybookTableSource.includes('Story narration currently requires your own'),
)
assert.ok(serverSelectorSource.includes("buttonLabel || 'Server settings'"))
assert.ok(serverSelectorSource.includes('saveOpenAi'))
assert.ok(serverSelectorSource.includes('saveAnthropic'))
assert.doesNotMatch(
  visitorDirectorySource,
  /visitor-tabs|visitor-updates|visitor-creations|Filter experiences|Development notes #|<footer/,
  'the public home is now a single highlights gallery without redundant tabs or footer',
)
assert.ok(visitorDirectorySource.includes('kr-panes'))
assert.equal(
  visitorDirectorySource.match(/kr-pane-scroll/g)?.length,
  1,
  'both gallery modes share one bounded scroll owner',
)
assert.doesNotMatch(visitorDirectorySource, /\bkr-scroll\b/)
assert.ok(visitorDirectorySource.includes('container-type: inline-size'))
assert.ok(
  visitorDirectorySource.includes(
    'visitor-featured-grid grid grid-cols-1 gap-2',
  ),
  'phone featured experience cards must use a legible single column',
)
assert.match(
  visitorDirectorySource,
  /@container \(min-width: 36rem\)[\s\S]*?\.visitor-featured-grid \{[\s\S]*?repeat\(2, minmax\(0, 1fr\)\)/,
  'wider tablet containers must restore two featured experience columns',
)
const featuredPanel =
  visitorDirectorySource.split('id="visitor-featured"')[1] ?? ''
assert.match(
  featuredPanel,
  /class="kr-pane-scroll min-h-0 pr-1 pb-16"[\s\S]*?data-testid="visitor-mission-trigger"[\s\S]*?Featured experiences[\s\S]*?visitor-featured-grid/,
  'the compact mission invitation and gallery must share the bounded scroll owner',
)
assert.doesNotMatch(
  featuredPanel,
  /visitor-hero|Play Terrors on Crystal Street/,
  'a single game must not consume the opening viewport with a dedicated hero',
)
assert.match(
  featuredPanel,
  /visitor-mission[\s\S]*?https:\/\/www\.againstmalaria\.com\/amibot[\s\S]*?Fight malaria/,
  'the malaria fundraiser must remain available in the note dialog',
)
assert.match(
  visitorDirectorySource,
  /@container \(min-width: 56rem\)[\s\S]*?\.visitor-featured-grid \{[\s\S]*?repeat\(3, minmax\(0, 1fr\)\)/,
  'standard desktop widths must show three readable artwork columns rather than ten tiny tiles',
)
assert.match(
  visitorDirectorySource,
  /@container \(min-width: 84rem\)[\s\S]*?\.visitor-featured-grid \{[\s\S]*?repeat\(4, minmax\(0, 1fr\)\)/,
  'extra-wide desktop widths and browser zoom-out must cap the featured gallery at four columns',
)
assert.match(
  visitorDirectorySource,
  /\.visitor-featured-grid \{[\s\S]*?align-content: start;/,
  'desktop gallery rows must start at the top and scroll inside the bounded feature pane',
)

assert.doesNotMatch(
  visitorDirectorySource,
  /\b(?:sm|md|lg|xl|2xl):grid-cols-/,
  'shared homepage tiles must size their grids to the actual container',
)
assert.doesNotMatch(visitorDirectorySource, /activeSection|selectedCategory/)
assert.match(visitorDirectorySource, /v-for="feature in features"/)
assert.match(
  visitorDirectorySource,
  /const features: FeaturedExperience\[\] = \[\s*\{\s*title: 'Slime City',[\s\S]*?\},\s*\{\s*title: 'The Arcade',/,
  'Slime City must be first and Arcade second in the featured gallery',
)
assert.match(
  visitorDirectorySource,
  /'visitor-feature-card--lead':\s*feature.route === '\/play\/slime-city'/,
)
assert.match(
  featuredPanel,
  /A note from the developer:[\s\S]*?founderNoteParagraphs/,
  'the postcard must display the developer note',
)
assert.match(
  featuredPanel,
  /data-testid="visitor-mission-trigger"[\s\S]*?@click="missionDialog\?\.showModal\(\)"[\s\S]*?src="\/images\/home\/developer-envelope\.png"[\s\S]*?@error="missionArtUnavailable = true"/,
  'the approved envelope must open the dialog and retain a missing-art fallback',
)
assert.match(
  featuredPanel,
  /<img\s+v-if="!missionArtUnavailable"[\s\S]*?src="\/images\/home\/developer-envelope\.png"[\s\S]*?object-contain[\s\S]*?@error="missionArtUnavailable = true"[\s\S]*?<span\s+v-else/,
  'the whole envelope is the trigger, with text only as a missing-art fallback',
)
assert.match(
  visitorDirectorySource,
  /\.visitor-mission-trigger\s*\{\s*max-width: 13rem;/,
  'the envelope should leave room for featured games',
)
assert.match(
  featuredPanel,
  /<dialog\s+ref="missionDialog"[\s\S]*?@click.self="missionDialog\?\.close\(\)"[\s\S]*?aria-label="Close developer note"[\s\S]*?founderNoteParagraphs[\s\S]*?<\/dialog>/,
  'the full note must be inside a dismissible native dialog',
)
assert.doesNotMatch(
  featuredPanel.split('Featured experiences')[0] ?? '',
  /founderNoteParagraphs/,
  'the full note must not consume the homepage viewport',
)
const founderNote = visitorDirectorySource.match(
  /const defaultFounderNote\s*=\s*`([\s\S]*?)`/,
)?.[1]
assert.equal(
  founderNote,
  `Kind Robots was founded on the belief that AI can be used to benefit humanity.  Everything on this site is free and under active development.

Our main purpose is to generate funds for Against Malaria (chosen because they were reported to be the mathematically optimal way to turn donations into human lives). Every $2 buys one mosquito net, which helps a family in need for three months. That cost can be a tiny thing for some of us and a large impact for others. Even without a donation, you can help by playing our games, sharing links, and discussing us on social media.

With the current climate being so aggressively anti-ai (with some very valid reasons), I've been hesitant to share this project extensively. But I do believe that LLMs are the inevitable future, and we are the ones with the power to steer it to benefit humanity.

Poke around. Explore. Enjoy this experience, and this life.`,
  'preserve the developer’s approved wording and paragraph breaks',
)

assert.match(
  visitorDirectorySource,
  /const POSTCARD_NOTE_KEY = '\/developer-postcard'/,
  'postcard edits must not overwrite the homepage tutorial note',
)
assert.match(
  visitorDirectorySource,
  /userStore.isAdmin && userStore.userId === 1/,
  'only the developer account sees the postcard editor',
)
assert.match(
  featuredPanel,
  /v-if="canEditPostcard"[\s\S]*?data-testid="developer-postcard-edit"[\s\S]*?@click="togglePostcardEditor"/,
)
assert.match(
  featuredPanel,
  /data-testid="developer-postcard-save-draft"[\s\S]*?savePostcard\('draft'\)[\s\S]*?data-testid="developer-postcard-publish"[\s\S]*?savePostcard\('publish'\)/,
  'draft and explicit publish are distinct actions',
)
assert.match(
  visitorDirectorySource,
  /tutorialNotesStore.publicNotes\[POSTCARD_NOTE_KEY\] \|\| defaultFounderNote/,
  'unpublished drafts must never replace the public letter',
)
assert.match(
  visitorDirectorySource,
  /tutorialNotesStore.publishedDates\[POSTCARD_NOTE_KEY\]/,
  'the signature date comes from publication, not draft edits',
)
assert.match(
  featuredPanel,
  /data-testid="developer-postcard-signature"[\s\S]*?Silas Knight \{\{ founderNoteDate \}\}/,
)
assert.match(visitorDirectorySource, /DEFAULT_POSTCARD_DATE = '11\/30\/2026'/)

assert.match(
  featuredPanel,
  /<user-avatar\s+:user-id="1"\s+username="Silas Knight"/,
  'the postcard must show the developer, never the visiting user',
)
assert.match(
  visitorDirectorySource,
  /\.visitor-mission\s*\{\s*max-width: 64rem;/,
  'the postcard must constrain its reading width',
)
assert.match(
  featuredPanel,
  /visitor-mission mx-auto w-full/,
  'the postcard must be centered',
)
assert.match(
  featuredPanel,
  /class="visitor-mission-action"[\s\S]*?@click="toggleAmiButterflies"[\s\S]*?<icon[\s\S]*?<\/button>[\s\S]*?<a[\s\S]*?class="visitor-mission-action"[\s\S]*?<icon[\s\S]*?<\/a>/,
  'the two postcard actions must use accessible icon-only controls',
)

assert.match(
  visitorDirectorySource,
  /getAnimationEffectComponent\('butterfly-animation'\)/,
  'reuse the AMI butterfly renderer instead of the startup loader',
)
assert.match(
  featuredPanel,
  /v-if="butterfliesReleased && amiButterflyEffect"[\s\S]*?:aria-pressed="butterfliesReleased"[\s\S]*?@click="toggleAmiButterflies"/,
  'the butterfly action must be a reversible accessible toggle',
)

assert.ok(
  visitorDirectorySource.includes("image: '/api/art/images/272631/file'"),
  'the Elevator highlight must use delivered painted art, not its old SVG',
)
assert.ok(
  visitorDirectorySource.includes("posterSlug: 'the-elevator-only-goes-down'"),
  'the Elevator cover must follow the latest curated Advert Studio selection',
)
assert.ok(
  visitorDirectorySource.includes(
    "'/images/arcade/games/prize-show-panic-title.webp'",
  ) &&
    visitorDirectorySource.includes(
      "'/images/arcade/games/zuzu-ghost-trail-title.webp'",
    ),
  'the Arcade headline must show actual cabinet key art, not the generic splash',
)
assert.ok(
  visitorDirectorySource.includes(
    'function featureArt(feature: FeaturedExperience)',
  ),
  'the gallery must reuse curated Advert Studio hero art when selected',
)
assert.ok(
  visitorDirectorySource.indexOf("title: 'Downward Mobility'") <
    visitorDirectorySource.indexOf("title: 'Cthulhuquarium'"),
  'Downward Mobility must remain a flagship visitor attraction',
)
assert.doesNotMatch(visitorDirectorySource, /title: 'Storybook'/)
assert.doesNotMatch(visitorDirectorySource, /title: 'Music Videos'/)
assert.doesNotMatch(visitorDirectorySource, /title: 'Art Gallery & Studio'/)
assert.doesNotMatch(visitorDirectorySource, /title: 'Daily Dreams'/)
assert.doesNotMatch(
  visitorDirectorySource,
  /\{ key: 'create', label: 'Create' \}/,
  'The homepage must not show a Create filter when no creation highlights remain',
)

for (const route of [
  '/',
  '/account',
  '/achievements',
  '/messages',
  '/friends',
  '/themes',
  '/servers',
  '/plan/newsfeed',
  '/about',
  '/navigation',
]) {
  assert.ok(
    accountHubSource.includes(`route: '${route}'`),
    `Account hub must retain ${route} without a Home channel`,
  )
}
assert.match(accountHubSource, /userStore.isLoggedIn/)
assert.ok(
  source('content/channels/home/index.md').includes('contentType: channel'),
)
assert.ok(
  source('content/channels/home/account.md').includes('route: /account'),
)

// The Play launcher, phone tab list, and navigation directory consume this
// shared channel graph. Only explicitly published selections may supersede art.
const contentStoreSource = source('stores/channelContentStore.ts')
assert.match(contentStoreSource, /'\/api\/adverts\/public-art'/)
assert.match(
  contentStoreSource,
  /curatedNavigationImage\(tab, publicHeroSelections\.value\)/,
)
assert.match(contentStoreSource, /import\.meta\.client/)
const heroCases: Array<[string, string]> = [
  ['arcade', 'adverts/arcade/hero'],
  ['emperor-of-dust', 'adverts/emperor-of-dust/hero'],
  ['zuzu-shifting-lands', 'adverts/shifting-lands/hero'],
  ['ecotone', 'adverts/ecotone/hero'],
  ['comet-city-academy', 'adverts/prom-of-doom/hero'],
  ['ruler-hooked', 'adverts/ruler-hooked/hero'],
  ['shifting-desks', 'adverts/the-elevator-only-goes-down/hero'],
]
for (const [tabKey, slotKey] of heroCases) {
  assert.equal(navigationHeroSlotKey('arcade', tabKey), slotKey)
  const tab = {
    channelKey: 'arcade',
    tabKey,
    image: '/old-cover.webp',
  }
  assert.equal(curatedNavigationImage(tab, {}), tab.image)
  assert.equal(
    curatedNavigationImage(tab, { [slotKey]: 274990 }),
    '/api/art/images/274990/file',
  )
  assert.equal(curatedNavigationImage(tab, { [slotKey]: -1 }), tab.image)
  assert.equal(curatedNavigationImage(tab, { [slotKey]: 2.5 }), tab.image)
  assert.equal(
    curatedNavigationImage(
      { ...tab, channelKey: 'admin' },
      { [slotKey]: 274990 },
    ),
    tab.image,
    'a Play hero must not replace an unrelated Admin illustration',
  )
}
assert.equal(
  navigationHeroSlotKey('arcade', 'zuzu-gamebook'),
  null,
  'unrelated game art must not change',
)

console.log(
  'Navigation consolidation verified: Account tools, Resources triage access, Admin > Retired subtabs, hidden diagnostics, nested routes, access metadata, and ArtJob icon all hold.',
)
