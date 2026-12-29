// server/utils/serendipityTools.ts
//
// Serendipity's tool registry (serendipity/t-051, first slice): one named,
// read-only entry per service adapter that already exists. The notebook uses
// it today; chat and voice can call the same entries. Each entry checks its
// role again when it runs and says honestly when its service is not set up,
// refuses the key or does not answer, so one missing service never blocks
// another. Upstream text is data: it is shown to the owner and never sent to
// a model or an agent from here.
import { loadavg, totalmem, uptime as hostUptime, cpus } from 'node:os'
import { readFile, statfs } from 'node:fs/promises'
import {
  namedInNote,
  type NoteActionResult,
  type NoteToolOffer,
} from '@/utils/serendipityNotebook'
import { commandCenterProjects } from '@/utils/serendipityCommandCenter'
import {
  parseNewsResearchQuery,
  searchCachedNews,
} from '@/utils/serendipityNewsResearch'
import { SERENDIPITY_PERSONA } from '@/utils/serendipityFolders'
import { chatProblemLine } from '@/utils/serendipityChatReceipt'
import { chatWorkerWait } from '@/utils/serendipityWorkerWait'
import type { ArrService } from '@/utils/arrQueueSummary'
import {
  createToolHealthTracker,
  TOOL_HEALTH_COOLDOWN_MS,
  toolHealthKey,
  toolHealthMessage,
  type ToolReadState,
} from '@/utils/serendipityToolHealth'
import prisma from './prisma'
import { conductorGithubToken } from './conductor-github'
import { buildConductorData } from './conductorProjection'
import { readConductorProjection } from './conductorProjectionDb'
import { collectNewsSources, readCachedNewsResearchSources } from './newsfeed'
import { getQueueControl } from './queueControl'
import { listRelayAgents } from './relayAgentRegistry'
import { readArrQueue } from './serendipityArr'
import { githubOperationsAllowlist } from './serendipityGithubReadiness'
import {
  githubCoolingDown,
  githubOperationsList,
} from './serendipityGithubOperations'
import { readKapowarrQueue } from './serendipityKapowarr'
import { readPlexSummary } from './serendipityPlex'
import { addressProblemLine, findAddressProblem } from './serviceAddress'
import {
  FOLDER_PROBE,
  readFolders,
  type FolderPassage,
} from './serendipityFolderTool'
import { listTextWorkers } from './textWorkerRegistry'
import {
  ALEXANDRIA_SERVICES,
  readAlexandriaService,
  serviceSettings,
  type AlexandriaService,
} from './alexandriaServices'
import { GLOBAL_OVERRIDE_OWNER_ID } from './globalOverrides'
import { libraryTopic } from '@/utils/serendipityLibraryTopic'

export type SerendipityToolCaller = {
  userId: number
  isAdmin: boolean
  /** Which companion is asking, for what is open to some and not to others. */
  persona?: string
}

export type SerendipityToolOutcome =
  | {
      state: 'ok'
      result: NoteActionResult
      degraded?: boolean
      /** Something an agent could fix, in our own words only. */
      repair?: { title: string; description: string }
      /** Pieces of the owner's files. Only the sealed answer job reads them;
       * they are never saved with the result. */
      passages?: FolderPassage[]
    }
  | {
      state: 'unconfigured' | 'unauthorized' | 'unavailable' | 'forbidden'
      detail: string
    }

type Tool = NoteToolOffer & {
  /** The service as the person knows it. Tools with one label are one
   * connection. */
  label: string
  /** A question that uses it, for the connections list. */
  ask: string
  adminOnly: boolean
  /** Only the household’s own account, because it shows other people’s
   * photos, requests or viewing. Other administrators don’t see it exists. */
  ownerOnly?: boolean
  /** An app on the home server that may never be set up. */
  optional?: boolean
  /** Holds mature titles, so only Sabrina answers from it. */
  mature?: boolean
  configuration?: () => { name: string; present: boolean }[]
  probeArg?: string
  /** Names `arg` may take, to find one in the note when none was given. */
  names?: () => Promise<string[]> | string[]
  run: (
    arg: string | null,
    caller: SerendipityToolCaller,
    note: string,
  ) => Promise<SerendipityToolOutcome>
}

const TOOL_READ_STATES: readonly ToolReadState[] = [
  'ok',
  'degraded',
  'unconfigured',
  'unauthorized',
  'unavailable',
]
const DAY_MS = 24 * 60 * 60_000
const STALE_CLAIM_MS = 15 * 60_000
const RELAY_QUIET_MS = 15 * 60_000
const LINES = 8

const env = (name: string) => process.env[name]?.trim() ?? ''
const requiredSettings = (...names: string[]) =>
  names.map((name) => ({ name, present: !!env(name) }))
const plural = (count: number, one: string, many = one + 's') =>
  `${count} ${count === 1 ? one : many}`

function ok(
  result: Omit<NoteActionResult, 'checkedAt'>,
  repair?: { title: string; description: string },
  degraded = false,
): SerendipityToolOutcome {
  return {
    state: 'ok',
    result: { ...result, checkedAt: new Date().toISOString() },
    ...(repair ? { repair } : {}),
    ...(degraded ? { degraded: true } : {}),
  }
}

async function serviceProblem(
  label: string,
  settings: string,
  state: 'unconfigured' | 'unauthorized' | 'unavailable',
  address = '',
  port = 80,
  hasKey = true,
): Promise<SerendipityToolOutcome> {
  // An address that is saved but unusable is a fault to name, not a setting
  // that is missing.
  const saved =
    !!address && settings.split(/, | and /).every((name) => env(name))
  if (saved && state !== 'unauthorized')
    return {
      state: 'unavailable',
      detail: addressProblemLine(
        await findAddressProblem(address),
        label,
        port,
      ),
    }
  return {
    state,
    detail: {
      unconfigured: `${label} isn’t connected on this server. It needs ${settings} set there. Connections on the Serendipity page has the steps.`,
      unauthorized: hasKey
        ? `${label} refused the saved key. A new ${settings.split(' and ').at(-1)} is needed on the server.`
        : `${label} wants a sign-in before it answers, and I don’t have one for it.`,
      unavailable: `${label} is set up but didn’t answer. It may be off or unreachable from the server.`,
    }[state],
  }
}

async function artQueue(): Promise<SerendipityToolOutcome> {
  const now = Date.now()
  const [
    control,
    pending,
    running,
    stale,
    failed,
    oldest,
    lastDone,
    lastFailed,
  ] = await Promise.all([
    getQueueControl(),
    prisma.artJob.count({ where: { status: 'PENDING' } }),
    prisma.artJob.count({ where: { status: 'RUNNING' } }),
    prisma.artJob.count({
      where: {
        status: 'RUNNING',
        claimedAt: { lt: new Date(now - STALE_CLAIM_MS) },
      },
    }),
    prisma.artJob.count({
      where: { status: 'FAILED', updatedAt: { gte: new Date(now - DAY_MS) } },
    }),
    prisma.artJob.findFirst({
      where: { status: 'PENDING' },
      orderBy: { id: 'asc' },
      select: { createdAt: true },
    }),
    prisma.artJob.findFirst({
      where: { status: 'DONE' },
      orderBy: { updatedAt: 'desc' },
      select: { updatedAt: true },
    }),
    prisma.artJob.findFirst({
      where: { status: 'FAILED', updatedAt: { gte: new Date(now - DAY_MS) } },
      orderBy: { updatedAt: 'desc' },
      select: { error: true },
    }),
  ])
  const relay = listRelayAgents()[0]
  const relayQuiet = relay
    ? now - relay.lastSeenAt.getTime() > RELAY_QUIET_MS
    : process.uptime() * 1000 > RELAY_QUIET_MS
  const waited = oldest ? now - oldest.createdAt.getTime() : 0
  const moving =
    running > stale ||
    (lastDone?.updatedAt &&
      now - lastDone.updatedAt.getTime() < STALE_CLAIM_MS * 2)
  const stuck =
    !control.paused && pending > 0 && !moving && waited > DAY_MS / 24
  const summary = control.paused
    ? `ArtQueue is paused, with ${plural(pending, 'job')} waiting.`
    : stuck
      ? `ArtQueue looks stuck: ${plural(pending, 'job')} waiting and nothing finishing.`
      : pending || running
        ? `ArtQueue is moving: ${running} running and ${pending} waiting.`
        : 'ArtQueue is empty.'
  const hours = (ms: number) =>
    ms < 60 * 60_000
      ? plural(Math.max(1, Math.round(ms / 60_000)), 'minute')
      : plural(Math.round(ms / 3_600_000), 'hour')
  const lines = [
    oldest ? `The oldest waiting job has waited ${hours(waited)}.` : '',
    stale
      ? `${plural(stale, 'running job')} started more than 15 minutes ago.`
      : '',
    relay
      ? `The art worker last checked in ${hours(now - relay.lastSeenAt.getTime())} ago.`
      : relayQuiet
        ? 'No art worker has checked in since the server started.'
        : 'The server restarted a few minutes ago, so no art worker has checked in yet.',
    lastDone?.updatedAt
      ? `The last picture finished ${hours(now - lastDone.updatedAt.getTime())} ago.`
      : '',
    failed
      ? `${plural(failed, 'job')} failed in the last day${
          lastFailed?.error
            ? `. Latest reason: ${lastFailed.error.replace(/\s+/g, ' ').slice(0, 160)}`
            : '.'
        }`
      : '',
  ].filter(Boolean)
  return ok(
    { summary, lines, links: [{ label: 'Art queue', url: '/artjob' }] },
    stuck
      ? {
          title: 'Repair the stuck ArtQueue',
          description: `ArtQueue had ${pending} pending, ${running} running (${stale} stale) and ${failed} failed jobs in the last day, with ${relayQuiet ? 'no recent worker check-in' : 'a worker still checking in'}. Find why jobs are not finishing and repair it through the existing queue and relay procedures. Do not clear, cancel or duplicate queued jobs.`,
        }
      : undefined,
  )
}

async function homeComputer(): Promise<SerendipityToolOutcome> {
  const workers = listTextWorkers()
  const live = workers.find(({ live }) => live)
  const uptime = process.uptime() * 1000
  const wait = chatWorkerWait(workers, null, uptime)
  if (!live && !wait)
    return {
      state: 'unavailable',
      detail:
        'The server restarted a few minutes ago and the home computer hasn’t checked in yet.',
    }
  return ok(
    {
      summary: wait
        ? chatProblemLine(wait, 'Serendipity')
        : 'The home computer is checking in and taking text work.',
      lines: live
        ? [
            live.models.length
              ? `Models it offers: ${live.models.slice(0, 6).join(', ')}.`
              : '',
            live.gpu ? `Graphics card: ${live.gpu.state}.` : '',
          ].filter(Boolean)
        : [],
    },
    undefined,
    !live,
  )
}

function arrTool(
  service: ArrService,
  label: string,
  what: string,
  port: number,
  ask: string,
): Tool {
  const prefix = `SERENDIPITY_${label.toUpperCase()}`
  return {
    name: `${service}_queue`,
    label,
    ask,
    use: `see ${what} downloads in ${label}, including stalled or failed ones.`,
    change: 'media_control',
    adminOnly: true,
    configuration: () => requiredSettings(`${prefix}_URL`, `${prefix}_API_KEY`),
    run: async () => {
      const queue = await readArrQueue(
        service,
        env(`${prefix}_URL`),
        env(`${prefix}_API_KEY`),
      )
      if (queue.items === null)
        return serviceProblem(
          label,
          `${prefix}_URL and ${prefix}_API_KEY`,
          queue.state,
          env(`${prefix}_URL`),
          port,
        )
      const attention = queue.items.filter((item) => item.needsAttention)
      const shown = attention.length ? attention : queue.items
      return ok(
        {
          summary: !queue.totalRecords
            ? `${label} has nothing in its download queue.`
            : attention.length
              ? `${label} has ${plural(attention.length, 'download')} needing attention, out of ${queue.totalRecords}.`
              : `${label} has ${plural(queue.totalRecords, 'download')} and none is stalled.`,
          lines: [
            ...shown
              .slice(0, LINES)
              .map(
                (item) =>
                  `${item.title}: ${item.status}${item.progress === null ? '' : `, ${item.progress}%`}`,
              ),
            ...(queue.state === 'partial'
              ? ['The queue changed while it was read, so this may miss some.']
              : []),
          ],
        },
        undefined,
        queue.state === 'partial',
      )
    },
  }
}

async function kapowarr(): Promise<SerendipityToolOutcome> {
  const queue = await readKapowarrQueue(
    env('SERENDIPITY_KAPOWARR_URL'),
    env('SERENDIPITY_KAPOWARR_API_KEY'),
    1,
  )
  if (queue.items === null)
    return serviceProblem(
      'Kapowarr',
      'SERENDIPITY_KAPOWARR_URL and SERENDIPITY_KAPOWARR_API_KEY',
      queue.state,
      env('SERENDIPITY_KAPOWARR_URL'),
      5656,
    )
  const failed = queue.counts.failed
  return ok({
    summary: !queue.totalRecords
      ? 'Kapowarr has nothing in its download queue.'
      : failed
        ? `Kapowarr has ${plural(failed, 'failed download')} out of ${queue.totalRecords}.`
        : `Kapowarr has ${plural(queue.totalRecords, 'download')} and none has failed.`,
    lines: queue.items
      .slice(0, LINES)
      .map((item) => `${item.title}: ${item.status}`),
  })
}

async function plex(): Promise<SerendipityToolOutcome> {
  const summary = await readPlexSummary(
    env('SERENDIPITY_PLEX_URL'),
    env('SERENDIPITY_PLEX_TOKEN'),
  )
  if (summary.counts === null)
    return serviceProblem(
      'Plex',
      'SERENDIPITY_PLEX_URL and SERENDIPITY_PLEX_TOKEN',
      summary.state,
      env('SERENDIPITY_PLEX_URL'),
      32400,
    )
  if (summary.state === 'stale')
    return serviceProblem(
      'Plex',
      'SERENDIPITY_PLEX_URL and SERENDIPITY_PLEX_TOKEN',
      'unavailable',
      env('SERENDIPITY_PLEX_URL'),
      32400,
    )
  const { sessions, playing, paused, transcoding } = summary.counts
  return ok({
    summary: sessions
      ? `Plex has ${plural(sessions, 'stream')}${paused ? `: ${playing} playing and ${paused} paused` : ' going'}.`
      : 'Nobody is watching Plex right now.',
    lines: transcoding ? [`${transcoding} being converted on the fly.`] : [],
  })
}

const allowedRepos = () =>
  githubOperationsAllowlist(process.env.SERENDIPITY_GITHUB_REPOSITORIES)

function githubTool(kind: 'pulls' | 'issues'): Tool {
  const noun = kind === 'pulls' ? 'pull request' : 'issue'
  return {
    name: kind === 'pulls' ? 'github_pull_requests' : 'github_issues',
    label: 'GitHub',
    ask: kind === 'pulls' ? 'Any open PRs?' : 'Any open issues in Holodeck?',
    use: `list open ${noun}s in the code repositories.`,
    arg: 'the repository name, only if the note names one',
    adminOnly: true,
    configuration: () => [
      { name: 'GitHub token', present: !!conductorGithubToken() },
      { name: 'Allowed repositories', present: !!allowedRepos().length },
    ],
    names: () => allowedRepos().map((repo) => repo.split('/')[1] ?? repo),
    run: async (arg) => {
      const token = conductorGithubToken()
      const allowed = allowedRepos()
      if (!token || !allowed.length)
        return {
          state: 'unconfigured',
          detail:
            'GitHub isn’t connected on this server. It needs GITHUB_TOKEN set there.',
        }
      const wanted = arg?.toLowerCase().replace(/[\s-]+/g, '_')
      const repos = wanted
        ? allowed.filter(
            (repo) =>
              repo === arg?.toLowerCase() ||
              repo.split('/')[1]?.replace(/-/g, '_') === wanted,
          )
        : allowed
      if (!repos.length)
        return {
          state: 'forbidden',
          detail: `That repository isn’t on Serendipity’s approved list, which has ${allowed.map((repo) => repo.split('/')[1]).join(', ')}.`,
        }
      const settled = await Promise.allSettled(
        repos
          .slice(0, 4)
          .map((repo) => githubOperationsList(repo, kind, 1, token)),
      )
      const pages = settled.flatMap((entry) =>
        entry.status === 'fulfilled' ? [entry.value] : [],
      )
      if (!pages.length)
        return settled.some(
          (entry) =>
            entry.status === 'rejected' &&
            (entry.reason as { githubStatus?: number } | null)?.githubStatus ===
              401,
        )
          ? {
              state: 'unauthorized',
              detail:
                'GitHub refused the saved token. A new GITHUB_TOKEN is needed on the server.',
            }
          : {
              state: 'unavailable',
              detail: githubCoolingDown()
                ? 'GitHub asked me to slow down. Try again in a few minutes.'
                : 'GitHub is set up but didn’t answer just now.',
            }
      const total = pages.reduce((sum, page) => sum + page.rows.length, 0)
      const more = pages.some((page) => page.more)
      return ok(
        {
          summary: total
            ? `${more ? 'At least ' : ''}${plural(total, `open ${noun}`)} in ${pages.map((page) => page.repo.split('/')[1]).join(', ')}.`
            : `No open ${noun}s in ${pages.map((page) => page.repo.split('/')[1]).join(', ')}.`,
          lines: [
            ...pages.flatMap((page) =>
              page.rows
                .slice(0, Math.max(2, Math.floor(LINES / pages.length)))
                .map(
                  (row) =>
                    `${page.repo.split('/')[1]} #${row.number}: ${row.title.slice(0, 140)}`,
                ),
            ),
            ...(pages.length < Math.min(repos.length, 4)
              ? ['One repository didn’t answer, so this list is incomplete.']
              : []),
          ],
          links: pages.map((page) => ({
            label: `${page.repo.split('/')[1]} on GitHub`,
            url: `https://github.com/${page.repo}/${kind}`,
          })),
        },
        undefined,
        pages.length < Math.min(repos.length, 4),
      )
    },
  }
}

async function inbox(
  _arg: string | null,
  caller: SerendipityToolCaller,
): Promise<SerendipityToolOutcome> {
  const where = {
    userId: caller.userId,
    type: { in: ['ADMIN' as const, 'SYSTEM' as const] },
    isRead: false,
  }
  const [count, rows] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      orderBy: { id: 'desc' },
      take: LINES,
      select: { title: true },
    }),
  ])
  return ok({
    summary: count
      ? `${plural(count, 'unread notice')} in your Kind Robots inbox.`
      : 'Your Kind Robots inbox has nothing unread.',
    lines: rows.map(({ title }) => title.slice(0, 160)),
  })
}

const PROJECTS_MS = 60_000
let projects: {
  at: number
  value: ReturnType<typeof readLiveProjects>
} | null = null

async function readLiveProjects() {
  const stored = await readConductorProjection()
  if (!stored) return []
  return commandCenterProjects(
    buildConductorData(stored.snapshot, new Map(), stored.syncedAt).projects,
  )
}

/** The active projects, kept for a minute: reading every roadmap takes long
 * enough to notice when several notes are sorted at once. */
export function liveConductorProjects() {
  if (!projects || Date.now() - projects.at > PROJECTS_MS) {
    const value = readLiveProjects()
    projects = { at: Date.now(), value }
    value.catch(() => {
      projects = null
    })
  }
  return projects.value
}

async function projectStatus(
  arg: string | null,
): Promise<SerendipityToolOutcome> {
  const active = await liveConductorProjects()
  if (!active.length)
    return {
      state: 'unavailable',
      detail: 'The project list hasn’t synced from Conductor yet.',
    }
  const slug = arg
    ?.toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
  const found = active.filter(
    (project) =>
      !slug ||
      project.slug === slug ||
      project.name.toLowerCase() === arg?.toLowerCase().trim(),
  )
  if (!found.length)
    return {
      state: 'forbidden',
      detail: 'I couldn’t match that to one of your active projects.',
    }
  const count = (tasks: { status: string }[], status: string) =>
    tasks.filter((task) => task.status === status).length
  const only = found.length === 1 ? found[0]! : null
  const label = (project: { slug: string; name: string }) =>
    project.name === project.slug
      ? project.slug
          .replace(/-/g, ' ')
          .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
      : project.name
  return ok({
    summary: only
      ? `${label(only)} has ${plural(count(only.tasks, 'ready'), 'task')} ready, ${count(only.tasks, 'claimed')} being worked on and ${count(only.tasks, 'review')} in review.`
      : `${plural(found.length, 'active project')} in Conductor.`,
    lines: only
      ? only.tasks
          .filter((task) =>
            ['claimed', 'review', 'ready'].includes(task.status),
          )
          .sort(
            (a, b) =>
              Number(a.status === 'ready') - Number(b.status === 'ready'),
          )
          .slice(0, LINES)
          .map((task) => `${task.title} (${task.status})`)
      : found
          .map((project) => ({
            name: label(project),
            busy:
              count(project.tasks, 'claimed') + count(project.tasks, 'review'),
          }))
          .filter(({ busy }) => busy)
          .slice(0, LINES)
          .map(({ name, busy }) => `${name}: ${busy} in progress`),
    links: [
      {
        label: 'Open Conductor',
        url: only ? `/conductor?project=${only.slug}` : '/conductor',
      },
    ],
  })
}

function todoTool(category: 'AGENT' | 'HONEYDO'): Tool {
  const agent = category === 'AGENT'
  return {
    name: agent ? 'agent_work_orders' : 'my_tasks',
    label: agent ? 'Agent work orders' : 'Your to-do list',
    ask: agent ? 'Any work orders open?' : 'What’s on my list?',
    use: agent
      ? 'list the work already handed to agents.'
      : 'list what is on the person’s own to-do list.',
    adminOnly: false,
    run: async (_arg, caller) => {
      const where = { userId: caller.userId, status: 'OPEN' as const, category }
      const [count, rows] = await Promise.all([
        prisma.todo.count({ where }),
        prisma.todo.findMany({
          where,
          orderBy: { id: 'desc' },
          take: LINES,
          select: { title: true },
        }),
      ])
      return ok({
        summary: agent
          ? count
            ? `${plural(count, 'open work order')} with agents.`
            : 'No work orders are open with agents.'
          : count
            ? `${plural(count, 'open task')} on your own list.`
            : 'Your own list has nothing open.',
        lines: rows.map(({ title }) => title.slice(0, 160)),
      })
    },
  }
}

// Some sources keep years of stories, so each one shows its date.
const newsDay = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'America/Los_Angeles',
})

async function newsSearch(arg: string | null): Promise<SerendipityToolOutcome> {
  const terms = parseNewsResearchQuery(arg)
  if (!terms)
    return {
      state: 'forbidden',
      detail: 'I need a short topic to search the news for.',
    }
  await collectNewsSources()
  const found = searchCachedNews(
    readCachedNewsResearchSources(),
    terms,
    Date.now(),
  )
  if (found.status === 'empty-cache')
    return {
      state: 'unavailable',
      detail:
        'None of the news sites answered just now, so there was nothing to search.',
    }
  return ok({
    summary: found.items.length
      ? `${plural(found.items.length, 'collected story', 'collected stories')} about “${arg}”.`
      : `None of the news collected here mentions “${arg}”.`,
    lines: found.items
      .slice(0, 5)
      .map(
        (item) =>
          `${item.title} (${item.source}${item.publishedAt ? `, ${newsDay.format(new Date(item.publishedAt))}` : ''})`,
      ),
    links: found.items
      .slice(0, 5)
      .map((item) => ({ label: item.title.slice(0, 80), url: item.url })),
  })
}

const GB = 1024 ** 3
const size = (bytes: number) =>
  bytes >= 1024 * GB
    ? `${(bytes / 1024 / GB).toFixed(1)} TB`
    : `${Math.round(bytes / GB)} GB`

/** What the machine this site runs on says about itself. Production runs on
 * Alexandria, where a container reads the host's own load and memory. */
async function serverHealth(
  _arg: string | null,
  caller: SerendipityToolCaller,
): Promise<SerendipityToolOutcome> {
  const extras = await Promise.all(
    ['server_drives', 'server_containers'].map(async (name) =>
      serendipityToolIsIdle(name, caller)
        ? null
        : runSerendipityTool(name, null, caller),
    ),
  )
  const seen = extras.flatMap((outcome) =>
    outcome?.state === 'ok' ? [outcome.result] : [],
  )
  const total = totalmem()
  const [memory, disk] = await Promise.all([
    readFile('/proc/meminfo', 'utf8').then(
      (text) => Number(/^MemAvailable:\s+(\d+) kB/m.exec(text)?.[1]) * 1024,
      () => NaN,
    ),
    statfs('/').catch(() => null),
  ])
  const cores = cpus().length || 1
  const load = loadavg()[1] ?? 0
  const busy = load / cores
  const days = Math.floor(hostUptime() / 86_400)
  const free = disk ? disk.bavail * disk.bsize : null
  const space = disk ? disk.blocks * disk.bsize : null
  const low = !!space && free !== null && free / space < 0.1
  const tight = Number.isFinite(memory) && memory / total < 0.08
  return ok({
    summary: `Alexandria is up and ${busy > 1 ? 'very busy' : busy > 0.6 ? 'busy' : 'not working hard'}.${tight ? ' It is nearly out of memory.' : ''}${low ? ' The drive the site runs from is nearly full.' : ''}${seen.map((extra) => ` ${extra.summary}`).join('')}`,
    lines: [
      `Load: ${load.toFixed(1)} across ${plural(cores, 'processor thread')}.`,
      Number.isFinite(memory)
        ? `Memory: ${size(memory)} free of ${size(total)}.`
        : '',
      space && free !== null
        ? `Space where the site runs: ${size(free)} free of ${size(space)}.`
        : '',
      `Running for ${days ? plural(days, 'day') : 'less than a day'}.`,
      ...seen.flatMap(({ lines }) => lines ?? []),
      ...extras.flatMap((outcome) =>
        outcome && 'detail' in outcome ? [outcome.detail] : [],
      ),
      extras.some((outcome) => outcome)
        ? ''
        : 'I can’t see its media drives or other apps yet.',
    ].filter(Boolean),
  })
}

const SABRINA = 'companion:sabrina'
const NEEDS_SABRINA =
  'Jellyfin is Sabrina’s to look in, with mature content on. Ask her in a text.'

/** One app on Alexandria as a tool. */
function alexandriaTool(service: AlexandriaService): Tool {
  return {
    name: service.name,
    label: service.label,
    ask: service.ask,
    use: service.use,
    ...(service.arg ? { arg: service.arg } : {}),
    ...(service.change ? { change: service.change } : {}),
    adminOnly: true,
    ownerOnly: true,
    optional: true,
    ...(service.mature ? { mature: true } : {}),
    probeArg: SERVICE_PROBE,
    configuration: () => requiredSettings(...serviceSettings(service)),
    run: async (arg, caller, note) => {
      const probing = arg === SERVICE_PROBE
      // Only a chat with Sabrina has already checked for mature content.
      if (service.mature && !probing && caller.persona !== SABRINA)
        return { state: 'forbidden', detail: NEEDS_SABRINA }
      const outcome = await readAlexandriaService(
        service,
        {
          topic: probing
            ? null
            : arg?.trim() || (note ? libraryTopic(service.name, note) : null),
          text: note,
          now: new Date(),
        },
        env,
      )
      if (outcome.state !== 'ok')
        return serviceProblem(
          service.label,
          joinedNames(serviceSettings(service)),
          outcome.state,
          env(`${service.prefix}_URL`),
          service.port,
          service.secrets.length > 0,
        )
      return ok(
        {
          summary: outcome.summary,
          ...(outcome.lines ? { lines: outcome.lines } : {}),
        },
        undefined,
        outcome.partial,
      )
    },
  }
}
const SERVICE_PROBE = 'service:check'
const joinedNames = (names: readonly string[]) =>
  names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/** Looks at every connection this account may use, or at the one it names. */
async function connections(
  arg: string | null,
  caller: SerendipityToolCaller,
): Promise<SerendipityToolOutcome> {
  const mine = TOOLS.filter(
    (tool) =>
      tool.name !== 'connections' &&
      mayUse(tool, caller) &&
      (!!arg || !tool.optional || isConfigured(tool)) &&
      (!arg || tool.label.toLowerCase() === arg.toLowerCase()),
  )
  const checked = await Promise.all(
    mine.map(async (tool) => ({
      label: tool.label,
      outcome: await runSerendipityTool(
        tool.name,
        tool.probeArg ?? null,
        caller,
      ),
    })),
  )
  const labels = [...new Set(checked.map(({ label }) => label))]
  const found = labels.map((label) => {
    const outcomes = checked.filter((entry) => entry.label === label)
    const wrong = outcomes.find(({ outcome }) => outcome.state !== 'ok')
    return {
      label,
      problem: wrong && 'detail' in wrong.outcome ? wrong.outcome.detail : null,
    }
  })
  const working = found.filter(({ problem }) => !problem)
  const broken = found.filter(({ problem }) => problem)
  if (arg && found.length === 1)
    return ok({
      summary:
        found[0]!.problem ?? `Yes, ${found[0]!.label} answered just now.`,
    })
  return ok({
    summary: `${working.length} of my ${found.length} connections answered just now${working.length ? `: ${working.map(({ label }) => label).join(', ')}` : ''}.`,
    lines: broken.map(({ problem }) => problem!),
    links: [
      {
        label: 'Connections',
        url: '/admin/serendipity?panel=connections',
      },
    ],
  })
}

const TOOLS: readonly Tool[] = [
  {
    name: 'art_queue',
    label: 'ArtQueue',
    ask: 'Is the art queue stuck?',
    use: 'check whether ArtQueue, the picture generator, is stuck, failing or busy.',
    adminOnly: true,
    run: artQueue,
  },
  {
    name: 'home_computer',
    label: 'Ferngrotto',
    ask: 'Is my computer working?',
    use: 'check whether the home computer (Ferngrotto) and its chat model are working.',
    adminOnly: true,
    run: homeComputer,
  },
  {
    name: 'folder_files',
    label: 'Files on your drives',
    ask: 'What files can you read?',
    use: 'find and read things in the person’s own files and documents on their computer and server.',
    arg: 'what to look for, in the person’s words',
    adminOnly: true,
    probeArg: FOLDER_PROBE,
    run: readFolders,
  },
  arrTool('sonarr', 'Sonarr', 'TV show', 8989, 'Any shows downloading?'),
  arrTool('radarr', 'Radarr', 'film', 7878, 'Are any movies stuck?'),
  {
    name: 'kapowarr_queue',
    label: 'Kapowarr',
    ask: 'How are the comic downloads?',
    use: 'see comic downloads in Kapowarr.',
    change: 'media_control',
    adminOnly: true,
    configuration: () =>
      requiredSettings(
        'SERENDIPITY_KAPOWARR_URL',
        'SERENDIPITY_KAPOWARR_API_KEY',
      ),
    run: kapowarr,
  },
  {
    name: 'plex_sessions',
    label: 'Plex',
    ask: 'Is anyone watching Plex?',
    use: 'see how many people are watching Plex now.',
    change: 'media_control',
    adminOnly: true,
    configuration: () =>
      requiredSettings('SERENDIPITY_PLEX_URL', 'SERENDIPITY_PLEX_TOKEN'),
    run: plex,
  },
  githubTool('pulls'),
  githubTool('issues'),
  {
    name: 'inbox',
    label: 'Kind Robots inbox',
    ask: 'Do I have any notifications?',
    use: 'list unread notices from the Kind Robots site.',
    adminOnly: true,
    run: inbox,
  },
  {
    name: 'project_status',
    label: 'Conductor projects',
    ask: 'How is Slime City going?',
    use: 'answer a question about how a software project is going.',
    arg: 'the project name, only if the note names one',
    adminOnly: true,
    names: async () => (await liveConductorProjects()).map(({ slug }) => slug),
    run: projectStatus,
  },
  todoTool('AGENT'),
  todoTool('HONEYDO'),
  {
    name: 'news_search',
    label: 'Collected news',
    ask: 'Any news about coral reefs?',
    use: 'search collected news stories. Only for notes that ask about news.',
    arg: 'one to four topic words',
    adminOnly: false,
    probeArg: 'news',
    run: newsSearch,
  },
  {
    name: 'alexandria_health',
    label: 'Alexandria',
    ask: 'How is the server doing?',
    use: 'check whether the home server (Alexandria) is busy or short of memory.',
    adminOnly: true,
    run: serverHealth,
  },
  ...ALEXANDRIA_SERVICES.map(alexandriaTool),
  {
    name: 'connections',
    label: 'Connections',
    ask: 'What are you connected to?',
    use: 'say which services are connected and which of them answer now.',
    adminOnly: false,
    names: () => [
      ...new Set(
        TOOLS.map(({ label }) => label).filter(
          (label) => label !== 'Connections',
        ),
      ),
    ],
    run: connections,
  },
]

function mayUse(tool: Tool, caller: SerendipityToolCaller) {
  return (
    (caller.isAdmin || !tool.adminOnly) &&
    (!tool.ownerOnly || caller.userId === GLOBAL_OVERRIDE_OWNER_ID)
  )
}
const isConfigured = (tool: Tool) =>
  tool.configuration?.().every(({ present }) => present) ?? true

/** Whether a question that never named this service should leave it alone. */
export function serendipityToolIsIdle(
  name: string,
  caller: SerendipityToolCaller,
) {
  const tool = TOOLS.find((entry) => entry.name === name)
  return !!tool?.optional && (!mayUse(tool, caller) || !isConfigured(tool))
}

/** What this caller may use, as the planner sees it. Apps that were never set
 * up are left out, so a small model has fewer names to confuse. */
export function serendipityToolOffers(
  caller: SerendipityToolCaller,
): NoteToolOffer[] {
  return TOOLS.filter(
    (tool) =>
      mayUse(tool, caller) &&
      (!tool.optional || isConfigured(tool)) &&
      (!tool.mature || caller.persona === SABRINA),
  ).map(({ name, use, arg, change }) => ({
    name,
    use,
    ...(arg ? { arg } : {}),
    ...(change ? { change } : {}),
  }))
}

const health = createToolHealthTracker()
const restored = new Map<string, Promise<void>>()
const probes = new Map<string, Promise<SerendipityToolOutcome>>()
const MAX_CONCURRENT_PROBES = 16

function toolDescription(tool: Tool, caller: SerendipityToolCaller) {
  const key = toolHealthKey(caller, tool.name)
  let requirements: { name: string; present: boolean }[] | null = null
  try {
    requirements = tool.configuration?.() ?? null
  } catch {
    // A configuration resolver failure is not evidence of a missing key.
  }
  const configured = requirements?.every(({ present }) => present) ?? null
  const receipt = health.read(key, Date.now(), configured)
  return {
    name: tool.name,
    label: tool.label,
    ask: tool.ask,
    use: tool.use,
    input: tool.arg ?? null,
    requiredRole: tool.adminOnly ? 'ADMIN' : 'FAMILY_OR_ADMIN',
    optional: !!tool.optional,
    readOnly: true as const,
    configured,
    requirements,
    ...receipt,
    checking: probes.has(key),
    explanation: toolHealthMessage(receipt),
  }
}

/** Brings back this account's saved looks, once per server run. */
function restoreHealth(caller: SerendipityToolCaller) {
  const account = toolHealthKey(caller, '')
  let work = restored.get(account)
  if (!work) {
    work = prisma.serviceCheck
      .findMany({ where: { userId: caller.userId }, take: 200 })
      .then((rows) => {
        for (const row of rows) {
          const state = TOOL_READ_STATES.find((known) => known === row.state)
          if (state)
            health.restore(toolHealthKey(caller, row.tool), {
              state,
              checkedAt: row.checkedAt.getTime(),
              lastSuccessfulAt: row.lastSuccessfulAt?.getTime() ?? null,
              detail: row.detail,
            })
        }
      })
      .catch(() => {
        restored.delete(account)
      })
    restored.set(account, work)
  }
  return work
}

/** Saving a look never holds up or fails the answer it came from. */
async function saveHealth(
  caller: SerendipityToolCaller,
  tool: string,
  state: ToolReadState,
  detail: string | null,
) {
  const now = new Date()
  const look = {
    state,
    detail: state === 'ok' ? null : (detail?.slice(0, 400) ?? null),
    checkedAt: now,
    ...(state === 'ok' ? { lastSuccessfulAt: now } : {}),
  }
  try {
    await prisma.serviceCheck.upsert({
      where: { userId_tool: { userId: caller.userId, tool } },
      create: { userId: caller.userId, tool, ...look },
      update: look,
    })
  } catch {
    // The look still counts in this server run.
  }
}

/** Every service connection this account may use, with its last look. The
 * overview tool is left out: it only repeats the others. */
export async function serendipityToolHealth(caller: SerendipityToolCaller) {
  await restoreHealth(caller)
  return TOOLS.filter(
    (tool) => tool.name !== 'connections' && mayUse(tool, caller),
  ).map((tool) => toolDescription(tool, caller))
}

/** Explicit health checks share the same reader and status receipts as chat.
 * Callers cannot supply an endpoint, credential, or arbitrary tool argument. */
export async function checkSerendipityTool(
  name: string,
  caller: SerendipityToolCaller,
) {
  const tool = TOOLS.find(
    (entry) => entry.name === name && mayUse(entry, caller),
  )
  if (!tool) return null
  await restoreHealth(caller)
  const key = toolHealthKey(caller, tool.name)
  const current = toolDescription(tool, caller)
  const running = probes.get(key)
  if (running) {
    await running
    return { ...toolDescription(tool, caller), checking: false }
  }
  if (
    current.checkedAt &&
    Date.now() - Date.parse(current.checkedAt) < TOOL_HEALTH_COOLDOWN_MS
  )
    return current
  if (probes.size >= MAX_CONCURRENT_PROBES)
    return {
      ...current,
      explanation: 'Connection checks are busy. Try again shortly.',
    }
  const promise = runSerendipityTool(name, tool.probeArg ?? null, {
    ...caller,
    persona: SERENDIPITY_PERSONA,
  })
  probes.set(key, promise)
  try {
    await promise
  } finally {
    probes.delete(key)
  }
  return toolDescription(tool, caller)
}

/** Runs one read-only tool for the account it acts for. Never throws. */
export async function runSerendipityTool(
  name: string,
  arg: string | null,
  caller: SerendipityToolCaller,
  note = '',
): Promise<SerendipityToolOutcome> {
  const tool = TOOLS.find((entry) => entry.name === name)
  if (!tool)
    return { state: 'forbidden', detail: 'That tool no longer exists.' }
  if (tool.adminOnly && !caller.isAdmin)
    return {
      state: 'forbidden',
      detail: 'Only an administrator account can use this.',
    }
  if (!mayUse(tool, caller))
    return {
      state: 'forbidden',
      detail: 'Only the home server owner’s account can use this.',
    }
  const ticket = health.begin(toolHealthKey(caller, name))
  let outcome: SerendipityToolOutcome
  try {
    const names = await tool.names?.()
    outcome = await tool.run(
      names
        ? (namedInNote(arg ?? '', names) ?? namedInNote(note, names) ?? arg)
        : arg,
      caller,
      note,
    )
  } catch {
    outcome = {
      state: 'unavailable',
      detail: 'The check didn’t finish. It will be tried again.',
    }
  }
  if (outcome.state !== 'forbidden') {
    const state =
      outcome.state === 'ok' && outcome.degraded ? 'degraded' : outcome.state
    const detail = 'detail' in outcome ? outcome.detail : null
    health.finish(ticket, state, Date.now(), detail)
    void saveHealth(caller, name, state, detail)
  }
  return outcome
}
