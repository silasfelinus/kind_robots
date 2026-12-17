import './verifyGlobalOverride.test'
import assert from 'node:assert/strict'
import { plexCounts, plexFailure, plexSnapshot } from '../plexSummary'
import { readFileSync } from 'node:fs'
import { completedTiming, seconds } from '../../server/utils/artQueueTiming'
import {
  githubOperationsAllowlist,
  githubOperationsPage,
  githubOperationsRepo,
  pullReadiness,
  headCheckEvidence,
  type PullEvidence,
} from '../../server/utils/serendipityGithubReadiness'
import {
  ART_QUEUE_STALE_MS,
  HABITATS,
  defaultLayout,
  defaultDeviceLayout,
  layoutDevice,
  normalizeDeviceLayouts,
  habitatHealth,
  plexHabitatHealth,
  normalizeLayout,
  type ArtQueueSummary,
} from '../commandCenterHabitats'

const read = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

const legacyPage = read('pages/admin/command-center.vue')
const page = read('components/command-center/command-center-habitats.vue')
const serendipity = read('components/pages/serendipity-page.vue')
const habitat = read('components/command-center/command-center-artqueue.vue')
const route = read('server/api/art/queue/command-summary.get.ts')
const tab = read('content/channels/admin/command-center.md')
const placements = read('utils/projectPlacements.ts')

// Admin-only route, discoverable admin tab and Conductor placement.
assert.match(tab, /route: \/admin\/command-center/)
assert.match(tab, /requiredRole: ADMIN/)
assert.match(tab, /channelKey: admin/)
assert.match(
  placements,
  /'kind-command-center': \{\s+channelKey: 'admin',\s+tabKey: 'command-center',\s+route: '\/admin\/command-center',/,
)
assert.match(route, /await requireAdminApiUser\(event\)/)
assert.match(page, /v-else-if="!userStore\.isAdmin"/)

// One shell header, bounded internal scrolling, no new viewport wrapper.
assert.match(legacyPage, /<header-page-bar compact>/)
assert.match(legacyPage, /<command-center-habitats/)
assert.doesNotMatch(page, /<header-page-bar/)
assert.match(
  serendipity,
  /<command-center-habitats\s+v-else-if="activePanel === 'operations' && user\.isAdmin"/,
)
assert.match(serendipity, /panel\.key !== 'operations' \|\| user\.isAdmin/)
assert.match(serendipity, /key === 'operations' && !user\.isAdmin/)
assert.match(
  serendipity,
  /if \(activePanel\.value === 'operations'\) activePanel\.value = 'chat'/,
)
assert.match(page, /if \(!mounted\) return/)
assert.doesNotMatch(page, /100vh|h-screen/)
assert.match(page, /cc-mosaic kr-scroll min-h-0 flex-1 overflow-y-auto/)
assert.match(habitat, /kr-scroll min-h-0 flex-1/)

// Components never call APIs or storage directly.
for (const source of [page, habitat]) {
  assert.doesNotMatch(source, /\$fetch|performFetch|localStorage|fetch\(/)
}

// Keyboard/touch: Escape and Back leave focus and restore the entry button.
assert.match(page, /@keydown\.esc="leaveFocus"/)
assert.match(page, /enterRefs\.get\(returnFocusKey\)\?\.focus\(\)/)
assert.match(page, /min-h-11 min-w-11/)
assert.match(page, /motion-safe:transition-all/)

// Real numbers only: durations are measured from claimedAt/updatedAt and the
// window uses completion time rather than creation time.
assert.match(route, /completedTiming\(recentDone\)/)
assert.match(route, /status: 'DONE',\s*updatedAt: \{ gte: since \}/)
assert.match(route, /orderBy: \[\{ createdAt: 'asc' \}, \{ id: 'asc' \}\]/)
assert.match(route, /seconds\(job\.claimedAt, now\)/)
assert.match(route, /status: 'FAILED', updatedAt: \{ gte: since \}/)
assert.match(route, /error\.slice\(0, ERROR_EXCERPT\)/)

const created = new Date('2026-12-15T01:00:00Z')
const claimed = new Date('2026-12-15T01:10:00Z')
const finished = new Date('2026-12-15T01:10:42Z')
const later = new Date('2026-12-15T01:11:00Z')

// Pending age, live claim age and completed processing are different clocks.
assert.equal(seconds(created, finished), 642)
assert.equal(seconds(claimed, later), 60)
assert.equal(seconds(null, later), null)
assert.equal(seconds(claimed, null), null)
assert.equal(seconds(claimed, created), null)
assert.equal(seconds(new Date('invalid'), finished), null)
assert.equal(seconds(claimed, claimed), 0)

const finishedRows = [
  { createdAt: created, claimedAt: claimed, updatedAt: finished },
  { createdAt: created, claimedAt: claimed, updatedAt: later },
  { createdAt: created, claimedAt: null, updatedAt: finished },
]
assert.deepEqual(completedTiming(finishedRows), {
  sampled: 2,
  medianRenderSeconds: 51,
  medianWaitSeconds: 600,
})
assert.deepEqual(completedTiming([]), {
  sampled: 0,
  medianRenderSeconds: null,
  medianWaitSeconds: null,
})
assert.deepEqual(
  completedTiming([
    { createdAt: created, claimedAt: claimed, updatedAt: null },
  ]),
  {
    sampled: 0,
    medianRenderSeconds: null,
    medianWaitSeconds: 600,
  },
)

// Habitats without an adapter read as not connected, never as live.
const artqueue = HABITATS.find((h) => h.key === 'artqueue')!
assert.equal(artqueue.pending, undefined)
for (const def of HABITATS.filter(
  (h) =>
    h.key !== 'artqueue' &&
    h.key !== 'plex' &&
    h.key !== 'media' &&
    h.key !== 'kind-robots',
)) {
  assert.ok(def.pending, `${def.key} explains its missing source`)
  assert.equal(habitatHealth(def, null, '', Date.now()), 'unconfigured')
}

const now = Date.parse('2026-12-15T02:00:00Z')
const summary = (counts: Partial<ArtQueueSummary['counts']>, at = now) =>
  ({
    refreshedAt: new Date(at).toISOString(),
    windowHours: 24,
    paused: false,
    counts: {
      PENDING: 0,
      RUNNING: 0,
      FAILED: 0,
      DONE: 0,
      CANCELLED: 0,
      ...counts,
    },
    active: [],
    oldestPendingSeconds: null,
    window: {
      done: 0,
      failed: 0,
      sampled: 0,
      medianRenderSeconds: null,
      medianWaitSeconds: null,
    },
    recentFailures: [],
  }) satisfies ArtQueueSummary

assert.equal(habitatHealth(artqueue, null, '', now), 'unknown')
assert.equal(habitatHealth(artqueue, null, 'boom', now), 'error')
assert.equal(
  habitatHealth(artqueue, null, 'Skipped x: API unreachable, cooling off', now),
  'offline',
)
assert.equal(habitatHealth(artqueue, summary({}), '', now), 'empty')
assert.equal(habitatHealth(artqueue, summary({ DONE: 3 }), '', now), 'live')
assert.equal(
  habitatHealth(artqueue, summary({ DONE: 3 }), 'later failure', now),
  'stale',
)
assert.equal(
  habitatHealth(
    artqueue,
    summary({ DONE: 3 }, now - ART_QUEUE_STALE_MS - 1),
    '',
    now,
  ),
  'stale',
)

// Default layout: ArtQueue leads expanded, every habitat visible and open.
const layout = defaultLayout()
assert.deepEqual(
  layout.map((h) => h.key),
  HABITATS.map((h) => h.key),
)
assert.ok(layout.every((h) => !h.hidden && !h.minimized))
assert.deepEqual(
  layout.filter((h) => h.size === 'expanded').map((h) => h.key),
  ['artqueue'],
)
const storeSource = read('stores/commandCenterStore.ts')
assert.match(
  storeSource,
  /function resetLayout\(\) \{\s+layouts\.value\[device\.value\] = defaultDeviceLayout\(device\.value\)/,
)
assert.match(
  storeSource,
  /if \(focusedKey\.value === key\) focusedKey\.value = null/,
)
assert.match(storeSource, /if \(document\.hidden\) return/)

// Account-persisted layout: normalizer keeps stored order, drops unknown or
// duplicate keys, appends habitats added since the save, rejects bad shapes.
const reordered = [
  { key: 'plex', size: 'expanded', minimized: true, hidden: false },
  { key: 'artqueue', size: 'compact', minimized: false, hidden: true },
  { key: 'plex', size: 'compact', minimized: false, hidden: false },
  { key: 'retired', size: 'compact', minimized: false, hidden: false },
]
const normalized = normalizeLayout(reordered)!
assert.deepEqual(normalized.slice(0, 2), [
  { key: 'plex', size: 'expanded', minimized: true, hidden: false },
  { key: 'artqueue', size: 'compact', minimized: false, hidden: true },
])
assert.equal(normalized.length, HABITATS.length)
assert.deepEqual(
  [...normalized.map((h) => h.key)].sort(),
  HABITATS.map((h) => h.key).sort(),
)
assert.equal(normalizeLayout(null), null)
assert.equal(normalizeLayout({ key: 'plex' }), null)
assert.equal(
  normalizeLayout([{ key: 'plex', size: 'huge', minimized: 0, hidden: 0 }]),
  null,
)
assert.deepEqual(normalizeLayout([]), defaultLayout())

const layoutGet = read('server/api/users/me/command-center-layout.get.ts')
const layoutPatch = read('server/api/users/me/command-center-layout.patch.ts')
const schema = read('prisma/schema.prisma')
for (const source of [layoutGet, layoutPatch]) {
  assert.match(source, /await requireAdminApiUser\(event\)/)
  assert.match(source, /where: \{ id: user\.id \}/)
  assert.match(source, /parseDeviceLayouts\(/)
}
assert.match(layoutPatch, /LAYOUT_MAX_CHARS/)
assert.match(schema, /commandCenterLayout\s+String\?\s+@db\.Text/)
assert.match(storeSource, /if \(userStore\.userId !== actor\) return/)
assert.match(storeSource, /if \(!editedDevices\.has\(key\)\)/)
assert.match(layoutPatch, /commandCenterLayout: row\.commandCenterLayout/)
assert.match(layoutPatch, /updateMany\(/)
assert.match(storeSource, /device: key, layout: value/)
assert.match(layoutPatch, /body\.device === undefined \? 'desktop'/)
assert.doesNotMatch(layoutPatch, /prisma\.user\.update\(/)
const focusSource = storeSource
  .split('function focus(')[1]!
  .split('function unfocus(')[0]!
assert.doesNotMatch(focusSource, /item\.minimized =/)
assert.match(page, /window\.addEventListener\('resize', syncDevice\)/)
assert.equal(layoutDevice(390), 'phone')
assert.equal(layoutDevice(768), 'tablet')
assert.equal(layoutDevice(1440), 'desktop')
const profiles = normalizeDeviceLayouts(null)!
assert.deepEqual(profiles.phone, defaultDeviceLayout('phone'))
assert.ok(
  profiles.phone.filter((h) => h.key !== 'artqueue').every((h) => h.minimized),
)
assert.ok(profiles.desktop.every((h) => !h.minimized))
const legacyProfiles = normalizeDeviceLayouts(reordered)!
assert.deepEqual(legacyProfiles.phone, legacyProfiles.desktop)
legacyProfiles.phone[0]!.hidden = true
assert.equal(legacyProfiles.desktop[0]!.hidden, false)
assert.deepEqual(normalizeDeviceLayouts({ version: 1, ...profiles }), profiles)
assert.equal(normalizeDeviceLayouts({ version: 2, ...profiles }), null)
assert.match(storeSource, /flushSave\(\)/)

console.log('Command Center shell, habitat health and ArtQueue summary: ok')

const githubRoute = read('server/api/serendipity/github.get.ts')
const githubAdapter = read('server/utils/serendipityGithubOperations.ts')
assert.match(githubRoute, /await requireAdminApiUser\(event\)/)
assert.match(githubRoute, /private, no-store/)
assert.match(githubRoute, /githubOperationsRepo\(query.repo, allowlist\)/)
assert.match(githubAdapter, /method: 'GET'/)
assert.match(githubAdapter, /redirect: 'error'/)
assert.match(githubAdapter, /requiredChecks: null/)

const repos = githubOperationsAllowlist(
  'Silasfelinus/conductor, silasfelinus/conductor, x/y, https://x/y, x/..',
)
assert.deepEqual(repos, ['silasfelinus/conductor', 'x/y'])
assert.equal(githubOperationsRepo('SILASFELINUS/Conductor', repos), repos[0])
assert.equal(githubOperationsRepo('x/other', repos), null)
assert.equal(githubOperationsRepo('x/y/../z', repos), null)
assert.equal(githubOperationsRepo(['x/y'], repos), null)
assert.equal(githubOperationsPage(undefined), 1)
assert.equal(githubOperationsPage('100'), 100)
assert.equal(githubOperationsPage('101'), null)
assert.equal(githubOperationsPage('0'), null)
assert.equal(githubOperationsPage(['1']), null)

const head = 'a'.repeat(40)
const previousHead = 'b'.repeat(40)
const evidence: PullEvidence = {
  draft: false,
  mergeable: true,
  mergeableState: 'clean',
  headSha: head,
  complete: true,
  requiredChecks: ['TypeScript'],
  review: 'satisfied',
  checks: [
    {
      name: 'TypeScript',
      headSha: head,
      status: 'completed',
      conclusion: 'success',
    },
  ],
}
assert.equal(pullReadiness(evidence), 'ready')
assert.equal(pullReadiness({ ...evidence, draft: true }), 'draft')
assert.equal(pullReadiness({ ...evidence, mergeable: false }), 'conflict')
assert.equal(pullReadiness({ ...evidence, complete: false }), 'unknown')
assert.equal(pullReadiness({ ...evidence, requiredChecks: null }), 'unknown')
assert.equal(pullReadiness({ ...evidence, review: 'unknown' }), 'unknown')
assert.equal(pullReadiness({ ...evidence, review: 'pending' }), 'pending')
assert.equal(pullReadiness({ ...evidence, checks: [] }), 'unknown')
assert.equal(
  pullReadiness({
    ...evidence,
    checks: [{ ...evidence.checks[0]!, headSha: previousHead }],
  }),
  'unknown',
)
assert.equal(
  pullReadiness({
    ...evidence,
    checks: [{ ...evidence.checks[0]!, conclusion: 'failure' }],
  }),
  'failed',
)
assert.equal(
  pullReadiness({
    ...evidence,
    checks: [{ ...evidence.checks[0]!, status: 'queued', conclusion: null }],
  }),
  'pending',
)
assert.equal(
  pullReadiness({
    ...evidence,
    checks: [{ ...evidence.checks[0]!, conclusion: 'skipped' }],
  }),
  'unknown',
)

console.log('Serendipity GitHub operations read-only contract: ok')

const plexRoute = read('server/api/serendipity/plex.get.ts')
const plexAdapter = read('server/utils/serendipityPlex.ts')
assert.match(plexRoute, /await requireAdminApiUser\(event\)/)
assert.match(plexRoute, /private, no-store/)
assert.match(plexAdapter, /method: 'GET'/)
assert.match(plexAdapter, /redirect: 'error'/)
assert.match(plexAdapter, /AbortSignal.timeout\(5000\)/)
assert.match(plexAdapter, /'X-Plex-Token': token/)
assert.doesNotMatch(plexRoute, /getQuery|readBody/)
const idlePlex = plexCounts({ MediaContainer: { size: 0 } })!
assert.equal(idlePlex.sessions, 0)
assert.equal(plexSnapshot(idlePlex, '2026-12-16T00:00:00Z').state, 'idle')
const activePlex = plexCounts({
  MediaContainer: {
    size: 3,
    Metadata: [
      {
        User: { id: 1, title: 'Private user' },
        title: 'Private movie',
        Player: { state: 'playing' },
        TranscodeSession: { videoDecision: 'transcode' },
      },
      {
        User: { id: '1' },
        Player: { state: 'paused' },
        TranscodeSession: { videoDecision: 'copy', audioDecision: 'copy' },
      },
      { User: { id: 2 }, Player: { state: 'buffering' } },
    ],
  },
})!
assert.deepEqual(activePlex, {
  sessions: 3,
  uniqueViewers: 2,
  playing: 1,
  paused: 1,
  buffering: 1,
  unknownState: 0,
  transcoding: 1,
})
assert.doesNotMatch(JSON.stringify(activePlex), /Private/)
const livePlex = plexSnapshot(activePlex, '2026-12-16T00:00:00Z')
assert.equal(livePlex.state, 'active')
assert.equal(plexFailure('unavailable', livePlex).state, 'stale')
assert.equal(plexFailure('unavailable', livePlex).counts?.sessions, 3)
assert.equal(plexFailure('unavailable', null).counts, null)
assert.equal(plexFailure('unauthorized', livePlex).counts, null)
assert.equal(plexFailure('unconfigured', livePlex).counts, null)
assert.equal(plexCounts({ MediaContainer: { size: 2, Metadata: [] } }), null)
assert.equal(plexCounts({}), null)
assert.equal(
  plexCounts({ MediaContainer: { size: 1, Metadata: [null] } }),
  null,
)
const unknownPlex = plexCounts({
  MediaContainer: { size: 1, Metadata: [{ TranscodeSession: {} }] },
})!
assert.equal(unknownPlex.uniqueViewers, null)
assert.equal(unknownPlex.transcoding, null)
assert.equal(unknownPlex.unknownState, 1)
console.log('Serendipity Plex aggregate privacy and state contract: ok')

const plexPanel = read('components/command-center/command-center-plex.vue')
assert.match(
  page,
  /<command-center-plex\s+v-else-if="store.focused.key === 'plex'"/,
)
assert.match(page, /<command-center-plex\s+v-else-if="habitat.key === 'plex'"/)
assert.match(storeSource, /\/api\/serendipity\/plex/)
assert.match(
  storeSource,
  /version === plexVersion && userStore.isAdmin && userStore.userId === actor/,
)
assert.match(storeSource, /plexVersion\+\+\s+plex.value = null/)
assert.doesNotMatch(plexPanel, /\$fetch|performFetch|localStorage|fetch\(/)
assert.equal(plexHabitatHealth(null, now), 'unknown')
assert.equal(
  plexHabitatHealth(plexSnapshot(idlePlex, new Date(now).toISOString()), now),
  'empty',
)
assert.equal(
  plexHabitatHealth(plexSnapshot(activePlex, new Date(now).toISOString()), now),
  'live',
)
assert.equal(
  plexHabitatHealth(livePlex, Date.parse('2026-12-16T00:03:00Z')),
  'stale',
)
assert.equal(
  plexHabitatHealth(plexFailure('unavailable', null), now),
  'offline',
)
assert.equal(
  plexHabitatHealth(plexFailure('unauthorized', livePlex), now),
  'error',
)
assert.equal(
  plexHabitatHealth(plexFailure('unconfigured', null), now),
  'unconfigured',
)

const downloadPanel = read(
  'components/command-center/command-center-downloads.vue',
)
const downloadStore = read('stores/commandCenterDownloadsStore.ts')
assert.match(
  page,
  /<command-center-downloads\s+v-if="store.focused.key === 'media'"/,
)
assert.match(page, /<command-center-downloads\s+v-if="habitat.key === 'media'"/)
assert.match(downloadStore, /\/api\/serendipity\/arr-queues/)
assert.match(downloadStore, /\/api\/serendipity\/kapowarr\?page=/)
assert.match(downloadStore, /revision === epoch/)
assert.match(downloadStore, /sonarr.value = null/)
assert.doesNotMatch(downloadPanel, /\$fetch|performFetch|localStorage|fetch\(/)

const checkRun = {
  name: 'TypeScript',
  head_sha: head,
  status: 'completed',
  conclusion: 'success',
}
const commitStatus = {
  sha: head,
  total_count: 1,
  statuses: [{ context: 'external CI', state: 'success' }],
}
const runEnvelope = { total_count: 1, check_runs: [checkRun] }
const normalizedChecks = headCheckEvidence(
  head,
  runEnvelope,
  commitStatus,
  false,
)
assert.equal(normalizedChecks.complete, true)
assert.deepEqual(
  normalizedChecks.checks.map((check) => check.name),
  ['TypeScript', 'external CI'],
)
assert.equal(
  headCheckEvidence(
    head,
    { ...runEnvelope, total_count: 2 },
    commitStatus,
    false,
  ).complete,
  false,
)
assert.equal(
  headCheckEvidence(
    head,
    { ...runEnvelope, check_runs: [{ ...checkRun, head_sha: previousHead }] },
    commitStatus,
    false,
  ).complete,
  false,
)
assert.equal(
  headCheckEvidence(
    head,
    runEnvelope,
    { ...commitStatus, sha: previousHead },
    false,
  ).complete,
  false,
)
assert.equal(
  headCheckEvidence(head, runEnvelope, commitStatus, true).complete,
  false,
)
assert.equal(
  headCheckEvidence(
    head,
    runEnvelope,
    {
      ...commitStatus,
      total_count: 2,
      statuses: [...commitStatus.statuses, ...commitStatus.statuses],
    },
    false,
  ).complete,
  false,
)
assert.equal(
  headCheckEvidence(
    head,
    runEnvelope,
    { ...commitStatus, statuses: [{ context: 'external CI', state: 'error' }] },
    false,
  ).checks[1]?.conclusion,
  'failure',
)
assert.equal(
  headCheckEvidence(
    head,
    runEnvelope,
    {
      ...commitStatus,
      statuses: [{ context: 'external CI', state: 'pending' }],
    },
    false,
  ).checks[1]?.status,
  'pending',
)
assert.match(githubAdapter, /checksComplete: complete/)
assert.match(githubAdapter, /protectionVerified: false/)

const inboxRoute = read('server/api/serendipity/inbox.get.ts')
const inboxStore = read('stores/operationsInboxStore.ts')
const inboxPanel = read('components/command-center/command-center-inbox.vue')
assert.match(inboxRoute, /await requireAdminApiUser\(event\)/)
assert.match(inboxRoute, /where: \{ userId: user.id, type:/)
assert.doesNotMatch(inboxRoute, /deleteMany|updateMany|\.create\(/)
assert.match(inboxStore, /user\.userId === owner &&\s*epoch === revision/)
assert.match(inboxStore, /receipt.data\?\.userId !== user.userId/)
assert.match(inboxPanel, /does not resolve its underlying issue/)
assert.match(
  read('server/api/notifications/[id]/read.post.ts'),
  /where: \{ id, userId: user.id \}/,
)
