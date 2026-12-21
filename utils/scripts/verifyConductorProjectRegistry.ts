import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { projectDestination, projectSheetPath } from '../projectDestination'
import {
  conductorPriorityToProjectPriority,
  conductorStatusToProjectStatus,
  parseConductorProjectOverrides,
  projectPriorityToConductorPriority,
  projectStatusToConductorStatus,
  updateConductorProjectOverride,
} from '../../server/utils/conductorProjectRegistry'
import {
  assertConductorProjectionSnapshot,
  buildConductorData,
  type ConductorProjectionSnapshot,
} from '../../server/utils/conductorProjection'

let failures = 0

function check(name: string, condition: boolean, detail = '') {
  if (condition) {
    console.log(`  PASS  ${name}`)
  } else {
    failures += 1
    console.error(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const fixture = `# Human-managed project overrides.
overrides:
  - slug: active-project
    status: active
    priority: high
    kind: software
    liveUrl: /legacy-active
    channelKey: legacy-channel
    tabKey: legacy-tab
  - slug: continuous-project
    status: continuous
    priority: normal
  - slug: playtest-project
    status: playtest
    priority: high
  - slug: paused-project
    status: paused # tabled by Silas
    priority: low
  - slug: completed-project
    status: finished
    priority: urgent
  - slug: retired-project
    status: retired # historical record
    priority: normal
`

console.log('Conductor registry parsing')
const parsed = parseConductorProjectOverrides(fixture)
check(
  'all lifecycle entries are parsed',
  parsed.length === 6,
  String(parsed.length),
)
check(
  'active maps to ACTIVE',
  conductorStatusToProjectStatus(parsed[0]!.status) === 'ACTIVE',
)
check(
  'continuous maps to CONTINUOUS',
  conductorStatusToProjectStatus(parsed[1]!.status) === 'CONTINUOUS',
)
check(
  'playtest maps to PLAYTEST',
  conductorStatusToProjectStatus(parsed[2]!.status) === 'PLAYTEST',
)
check(
  'paused maps to PAUSED',
  conductorStatusToProjectStatus(parsed[3]!.status) === 'PAUSED',
)
check(
  'finished maps to DONE',
  conductorStatusToProjectStatus(parsed[4]!.status) === 'DONE',
)
check(
  'retired maps to ARCHIVED',
  conductorStatusToProjectStatus(parsed[5]!.status) === 'ARCHIVED',
)
check(
  'urgent maps to HIGH',
  conductorPriorityToProjectPriority(parsed[4]!.priority) === 'HIGH',
)
check(
  'ACTIVE maps back to active',
  projectStatusToConductorStatus('ACTIVE') === 'active',
)
check(
  'CONTINUOUS maps back to continuous',
  projectStatusToConductorStatus('CONTINUOUS') === 'continuous',
)
check(
  'PLAYTEST maps back to playtest',
  projectStatusToConductorStatus('PLAYTEST') === 'playtest',
)
check(
  'DONE maps back to finished',
  projectStatusToConductorStatus('DONE') === 'finished',
)
check(
  'BRAINSTORM stays database-only',
  projectStatusToConductorStatus('BRAINSTORM') === null,
)
check(
  'HIGH maps back to high',
  projectPriorityToConductorPriority('HIGH') === 'high',
)

console.log('Conductor registry updates')
const updated = updateConductorProjectOverride(fixture, 'paused-project', {
  status: 'active',
  priority: 'urgent',
})
check(
  'status is replaced',
  /slug: paused-project[\s\S]*status: active # tabled by Silas/.test(updated),
)
check(
  'priority is replaced',
  /slug: paused-project[\s\S]*priority: urgent/.test(updated),
)
check('inline human note is preserved', updated.includes('# tabled by Silas'))
check(
  'unrelated placement survives',
  updated.includes('liveUrl: /legacy-active'),
)
check(
  'registry remains one overrides document',
  (updated.match(/^overrides:/gm) ?? []).length === 1,
)

const appended = updateConductorProjectOverride(fixture, 'new-project', {
  status: 'paused',
  priority: 'normal',
})
check(
  'missing project can be appended',
  appended.includes('  - slug: new-project'),
)
check(
  'appended lifecycle is explicit',
  appended.includes(
    'slug: new-project\n    status: paused\n    priority: normal',
  ),
)

console.log('Conductor materialized projection')
const snapshot: ConductorProjectionSnapshot = {
  version: 1,
  sourceRepo: 'silasfelinus/conductor',
  sourceRef: 'main',
  sourceCommitSha: 'a'.repeat(40),
  generatedAt: '2026-08-03T11:30:00Z',
  registryYaml: fixture,
  roadmaps: {
    'active-project': `project: Roadmap title
kind: software
goal: Ship the coordination layer
milestones:
  - id: m1
    title: Coordination
    weight: 100
    status: in-progress
tasks:
  - id: t-001
    milestone: m1
    title: Await decision
    status: needs-human
    gate_human: true
`,
  },
  pitches: {
    '2026-08-03-projection.md': `# Pitch: Projection contract
status: awaiting-silas
project-target: conductor
## The idea
Use one-way authority.
## Why do it
Avoid split-brain state.
## Rough effort
Small
`,
  },
  imageVersions: {
    'active-project-card.webp': 'b'.repeat(64),
  },
}
assertConductorProjectionSnapshot(snapshot)
const data = buildConductorData(
  snapshot,
  new Map([
    [
      'active-project',
      {
        title: 'Kind Robots title',
        liveUrl: '/projects/active',
        channelKey: 'plan',
        tabKey: 'projects',
        cardPath: '/media/projects/active-card.webp',
      },
    ],
  ]),
  '2026-08-03T11:31:00Z',
)
const active = data.projects.find(
  (project) => project.slug === 'active-project',
)!
check(
  'coordination status comes from Conductor',
  active.conductorStatus === 'active',
)
check(
  'coordination priority comes from Conductor',
  active.conductorPriority === 'high',
)
check(
  'roadmap task state comes from Conductor',
  active.tasks[0]?.status === 'needs-human',
)
check(
  'Kind Robots title wins over roadmap title',
  active.name === 'Kind Robots title',
)
check(
  'Kind Robots route wins over legacy registry route',
  active.liveUrl === '/projects/active',
)
check(
  'Kind Robots placement wins over legacy registry placement',
  active.channelKey === 'plan' && active.tabKey === 'projects',
)
check(
  'Kind Robots artwork wins over projected fallback',
  active.cardPath === '/media/projects/active-card.webp',
)
check(
  'projection carries exact source SHA',
  data.projection.sourceCommitSha === 'a'.repeat(40),
)
check('pitches are projected', data.pitches[0]?.title === 'Projection contract')

let invalidSourceRejected = false
try {
  assertConductorProjectionSnapshot({
    ...snapshot,
    sourceRef: 'feature-branch',
  })
} catch {
  invalidSourceRejected = true
}
check('non-main projections are rejected', invalidSourceRejected)

console.log('Projection wiring')
const syncRoute = readFileSync(
  resolve('server/api/conductor/sync.post.ts'),
  'utf8',
)
const readRoute = readFileSync(
  resolve('server/api/conductor/projects.get.ts'),
  'utf8',
)
const migration = readFileSync(
  resolve(
    'prisma/migrations/20260803113000_add_conductor_projection/migration.sql',
  ),
  'utf8',
)
const ignoredModel = readFileSync(
  resolve('prisma/conductorProjection.prisma'),
  'utf8',
)
const agents = readFileSync(resolve('AGENTS.md'), 'utf8')
const updateStart = syncRoute.indexOf('await tx.project.update')
const updateEnd = syncRoute.indexOf('updatedProjects += 1')
const existingProjectUpdate = syncRoute.slice(updateStart, updateEnd)
check(
  'sync route requires an admin API user',
  syncRoute.includes('requireAdminApiUser(event)'),
)
check(
  'existing Project update block is found',
  updateStart >= 0 && updateEnd > updateStart,
)
check(
  'sync route preserves active Project presentation fields',
  ![
    'title:',
    'description:',
    'repoUrl:',
    'imagePath:',
    'cardPath:',
    'heroPath:',
    'liveUrl: project.liveUrl',
    'channelKey: project.channelKey',
    'tabKey: project.tabKey',
  ].some((field) => existingProjectUpdate.includes(field)),
)
check(
  'archived Projects become inactive and lose dead placement',
  existingProjectUpdate.includes('isActive: !isArchived') &&
    ['liveUrl: null', 'channelKey: null', 'tabKey: null'].every((field) =>
      existingProjectUpdate.includes(field),
    ),
)
check(
  'new archived Projects are inactive from creation',
  syncRoute.includes("isActive: project.status !== 'ARCHIVED'"),
)
check(
  'read route uses local projection storage',
  readRoute.includes('readConductorProjection()'),
)
check(
  'read route no longer fetches GitHub content',
  !readRoute.includes('api.github.com'),
)
check(
  'projection table migration is additive',
  migration.includes('CREATE TABLE `ConductorProjection`'),
)
check(
  'projection table is protected from future migration drift',
  ignoredModel.includes('model ConductorProjection') &&
    ignoredModel.includes('@@ignore'),
)
check(
  'agent contract names one-way projection authority',
  agents.includes('commit-stamped materialized read projection'),
)

console.log('Front-door progress stays slim')
const homePage = readFileSync(resolve('components/home/home-page.vue'), 'utf8')
const progressRoute = readFileSync(
  resolve('server/api/conductor/progress.get.ts'),
  'utf8',
)
check(
  'home page asks for progress only, not the full projection',
  homePage.includes('conductorStore.fetchProgress()') &&
    !homePage.includes('conductorStore.fetchProjects('),
)
check(
  'progress route serves only active/continuous slugs and no task lists',
  progressRoute.includes("new Set(['active', 'continuous', 'playtest'])") &&
    !progressRoute.includes('tasks:') &&
    !progressRoute.includes('.tasks'),
)

console.log('Member apps and viewer-aware project access (2026-11-01)')
const homeShowcaseRoute = readFileSync(
  resolve('server/api/showcase/home.get.ts'),
  'utf8',
)
const projectsRoute = readFileSync(
  resolve('server/api/conductor/projects.get.ts'),
  'utf8',
)
const conductorManager = readFileSync(
  resolve('components/pages/conductor-manager.vue'),
  'utf8',
)
const galleryPage = readFileSync(
  resolve('components/pages/conductor-project-gallery-page.vue'),
  'utf8',
)
const publicProjectsPage = readFileSync(
  resolve('components/pages/conductor-public-projects.vue'),
  'utf8',
)
const memberRegistry = parseConductorProjectOverrides(
  'overrides:\n  - slug: hub\n    status: continuous\n  - slug: app\n    status: continuous # member\n    parent: hub\n',
)
check(
  'registry parses a member parent slug',
  memberRegistry.find((entry) => entry.slug === 'app')?.parent === 'hub' &&
    !memberRegistry.find((entry) => entry.slug === 'hub')?.parent,
)
check(
  'front-door strip drops Conductor member apps',
  homeShowcaseRoute.includes('conductorMemberSlugs()') &&
    homeShowcaseRoute.includes('members.has(project.conductorSlug)'),
)
check(
  'public projects page shelves member apps instead of listing them first-tier',
  publicProjectsPage.includes(
    'conductor.isMemberProject(project.conductorSlug)',
  ),
)
check(
  'conductor projects API redacts coordination text for non-admins',
  projectsRoute.includes('getOptionalApiUser(event)') &&
    projectsRoute.includes('viewerShowsMature(viewer?.user)') &&
    projectsRoute.includes('canExposeConductorProject(') &&
    projectsRoute.includes('redactConductorDataForPublic(accessible)'),
)
check(
  'admins deep-link to the manage screen via ?project=',
  conductorManager.includes('route.query.project') &&
    conductorManager.includes('slug && !utilityKeys.has(slug)') &&
    conductorManager.includes('pageStore.setWorkspaceCardKey(target)'),
)
check(
  'Honey Do deep link activates only when no project is requested',
  conductorManager.includes(
    "!requestedProject.value && route.query.view === 'human-tasks'",
  ) &&
    conductorManager.includes(':start-with-human-tasks="requestedHumanTasks"'),
)
check(
  'home strip and gallery route admins to manage, visitors to the project',
  homePage.includes('projectOpenHref(project, userStore.isAdmin)') &&
    galleryPage.includes('if (!userStore.isAdmin)'),
)

console.log('Projects public navigation')
const publicTab = readFileSync(
  resolve('content/channels/projects/projects.md'),
  'utf8',
)
const manager = readFileSync(
  resolve('components/pages/conductor-manager.vue'),
  'utf8',
)
const gallery = readFileSync(
  resolve('components/pages/conductor-public-projects.vue'),
  'utf8',
)
const sheet = readFileSync(resolve('pages/projects/sheet/[slug].vue'), 'utf8')
const adminGallery = readFileSync(
  resolve('components/pages/conductor-project-gallery-page.vue'),
  'utf8',
)
const detail = readFileSync(
  resolve('components/conductor/project-detail.vue'),
  'utf8',
)
check(
  'Projects tab is public and in Projects',
  publicTab.includes('channelKey: projects') &&
    !publicTab.includes('requiredRole: ADMIN'),
)
check(
  'retired admin tab is absent',
  !existsSync(resolve('content/channels/admin/projects.md')),
)
check(
  'nonadmins have a different manager surface',
  manager.includes('v-if="!userStore.isAdmin"') &&
    manager.includes('ConductorPublicProjects'),
)
check(
  'public list uses published, safe projects',
  gallery.includes('store.publicProjects') &&
    !gallery.includes('includeInactive: true'),
)
check(
  'data sheet is read-only and private projects are hidden',
  !sheet.includes('<textarea') &&
    !sheet.includes('patchProject') &&
    sheet.includes('store.publicProjects.some'),
)
check(
  'admin gets sheet and endpoint controls',
  detail.includes('projectSheetPath(props.slug)') &&
    detail.includes('No project endpoint'),
)
check(
  'admin can filter projects with no endpoint',
  adminGallery.includes('NEEDS_ENDPOINT') &&
    adminGallery.includes('missingEndpoint'),
)
check(
  'internal valid destination',
  projectDestination('/play/ecotone') === '/play/ecotone',
)
check(
  'valid external HTTPS destination',
  projectDestination('https://example.com/path') === 'https://example.com/path',
)
check(
  'unassigned project has no destination',
  projectDestination(null) === null,
)
check(
  'generic Conductor page is not an endpoint',
  projectDestination('/conductor') === null,
)
check(
  'legacy project wrapper is not an endpoint',
  projectDestination('/plan/projects/foo') === null,
)
check(
  'unsafe scheme is rejected',
  projectDestination('javascript:alert(1)') === null,
)
check(
  'protocol-relative URL is rejected',
  projectDestination('//evil.example') === null,
)
check(
  'encoded project sheet route is stable',
  projectSheetPath('a b') === '/projects/sheet/a%20b',
)

console.log('')
if (failures) {
  console.error(`Project registry contract: ${failures} check(s) FAILED`)
  process.exit(1)
}
console.log('Project registry contract: all checks passed')
