// server/utils/serendipityHost.ts
//
// The meeting point between this site and Serendipity's hands on Ferngrotto
// (serendipity/t-067; Conductor ops/home-server/folder_agent.py). The reader
// calls in and waits here for work, so nothing dials into the home network.
//
// She reads every drive and share unless the owner stopped one. She changes
// files and runs programs only in the folders he gave her full access to. A
// choice counts only once the computer confirms the same revision. It is
// checked when a question is accepted, by the computer before each file and
// each change, and again before an answer is used. Waiting questions live in
// memory only. A site restart drops them.
import { randomUUID } from 'node:crypto'
import { createError } from 'h3'
import type { SerendipityHost } from '~/prisma/generated/prisma/client'
import {
  hostScopeState,
  type HostAccountPolicy,
  type HostInventory,
  type HostPolicyAck,
  type HostScopeAction,
} from '@/utils/serendipityHostPolicy'
import {
  cleanSpot,
  covers,
  FOLDER_PERSONAS,
  parseFolderFound,
  SERENDIPITY_PERSONA,
  spotLabel,
  type FolderFound,
  type FolderHostView,
  type FolderLook,
  type FolderPlace,
  type FolderState,
  type FolderSpot,
} from '@/utils/serendipityFolders'
import prisma from './prisma'

const ONLINE_MS = 75_000
const ACK_MS = 90_000
const LOOK_SECONDS = 14
const LOOK_WAIT_MS = 24_000
const MAX_WAIT_S = 20
const LAST_SEEN_MS = 10 * 60_000
const MAX_HOSTS = 8
const MAX_PLACES = 60
const MAX_OPENED = 20
const MAX_FULL = 60
const WAITING_LIMIT = 8

/** Closed until the owner opens it. The apps on Alexandria keep their data and
 * keys there, and she reaches them through their own services instead. */
const readByDefault = (place: string) => place !== 'share-appdata'

const OPAQUE = /^[A-Za-z0-9_-]{4,40}$/

type Place = FolderPlace & {
  ready: boolean
  change: 'full' | 'write' | null
  mapped: boolean
  files: number
}
type Report = {
  host: string
  name: string
  epoch: string
  revision: number
  places: Place[]
  policyRevision: number
  confirmed: string[]
  full: string[]
  refused: Map<string, string>
  leftOut: string[]
  opens: boolean
  wait: number
}
/** What the computer can be asked. Each kind has its own fixed fields there. */
export type HostAsk =
  | ({ kind: 'look' } & FolderLook)
  | { kind: 'browse' | 'read'; spot: FolderSpot }
  | {
      kind: 'resolve'
      name: string
      want: 'file' | 'folder' | 'any'
      under: FolderSpot | null
    }
  | { kind: 'progress'; key: string }
  | {
      kind: 'change'
      key: string
      action: string
      spot: FolderSpot | null
      to: FolderSpot | null
      text: string
      edits: { find: string; replace: string }[]
      arguments: string[]
      script: string | null
      keys: string[]
    }
export type HostOutcome =
  | { state: 'ok'; data: Record<string, unknown> }
  | { state: 'denied' | 'slow' | 'failed' | 'busy' | 'offline' | 'gone' }
type Waiting = {
  id: string
  epoch: string
  persona: string
  ask: HostAsk
  sent: boolean
  finish: (outcome: HostOutcome) => void
}
type Live = {
  epoch: string
  seenAt: number
  places: Place[]
  revision: number
  refused: Map<string, string>
  leftOut: string[]
  opens: boolean
  ack: { revision: number; confirmed: string[]; full: string[]; at: number }
  waiting: Map<string, Waiting>
  wake: Set<() => void>
  /** Counts news, so that none is slept through before the wait begins. */
  news: number
}

const live = new Map<string, Live>()

const record = (value: unknown) =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
const bad = (message = 'Invalid folder report.') =>
  createError({ statusCode: 400, message })
const count = (value: unknown, limit: number) => {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > limit
  )
    throw bad()
  return value
}
const words = (value: unknown, limit: number) =>
  typeof value === 'string'
    ? value
        .replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')
        .trim()
        .slice(0, limit)
    : ''
const ids = (value: unknown) =>
  Array.isArray(value)
    ? value
        .slice(0, 100)
        .filter((id): id is string => typeof id === 'string' && !!id)
    : []

export function parseHostReport(value: unknown): Report {
  const row = record(value)
  if (row && row.version !== 2)
    throw createError({
      statusCode: 409,
      message: 'This folder reader is out of date.',
    })
  if (
    !row ||
    typeof row.host !== 'string' ||
    !OPAQUE.test(row.host) ||
    typeof row.epoch !== 'string' ||
    !OPAQUE.test(row.epoch) ||
    typeof row.name !== 'string' ||
    !Array.isArray(row.places) ||
    row.places.length > MAX_PLACES
  )
    throw bad()
  const places = row.places.map((entry) => {
    const place = record(entry)
    const name = words(place?.name, 40)
    const label = words(place?.label, 60)
    if (
      !place ||
      typeof place.id !== 'string' ||
      !OPAQUE.test(place.id) ||
      !name ||
      !label
    )
      throw bad()
    return {
      id: place.id,
      name,
      label,
      alias:
        typeof place.alias === 'string' && /^[A-Z]$/.test(place.alias)
          ? place.alias
          : null,
      ready: place.ready === true,
      change:
        place.change === 'full' || place.change === 'write'
          ? (place.change as 'full' | 'write')
          : null,
      mapped: place.mapped === true,
      files: count(place.files, 2 ** 31 - 1),
    }
  })
  if (new Set(places.map(({ id }) => id)).size !== places.length) throw bad()
  return {
    host: row.host,
    name:
      row.name.replace(/[^\p{L}\p{N} '-]/gu, '').slice(0, 40) ||
      'Home computer',
    epoch: row.epoch,
    revision: count(row.revision, 2 ** 31 - 1),
    places,
    policyRevision: count(row.policyRevision, 2 ** 31 - 1),
    confirmed: ids(row.confirmed),
    full: ids(row.full),
    refused: new Map(
      (Array.isArray(row.refused) ? row.refused.slice(0, 100) : []).flatMap(
        (entry): [string, string][] => {
          const item = record(entry)
          return typeof item?.id === 'string'
            ? [[item.id, words(item.why, 200)]]
            : []
        },
      ),
    ),
    leftOut: (Array.isArray(row.leftOut) ? row.leftOut.slice(0, 10) : [])
      .map((entry) => words(entry, 60))
      .filter(Boolean),
    opens: row.opens === true,
    wait: Math.min(MAX_WAIT_S, count(row.wait, 60)),
  }
}

const exceptions = (value: string) => value.split(',').filter(Boolean)
const fullId = (id: number) => `full-${id}`
const openId = (id: number) => `open-${id}`
const isOpened = (id: string) => id.startsWith('open-')
const joinPath = (...parts: string[]) => parts.filter(Boolean).join('/')

type SavedPlace = Omit<Place, 'ready' | 'mapped' | 'files'>

function savedPlaces(host: Pick<SerendipityHost, 'folders'>): SavedPlace[] {
  try {
    const rows: unknown = JSON.parse(host.folders)
    return Array.isArray(rows)
      ? rows.flatMap((value) => {
          const row = record(value)
          return typeof row?.id === 'string' &&
            typeof row.name === 'string' &&
            typeof row.label === 'string'
            ? [
                {
                  id: row.id,
                  name: row.name,
                  label: row.label,
                  alias: typeof row.alias === 'string' ? row.alias : null,
                  change:
                    row.change === 'full' || row.change === 'write'
                      ? (row.change as 'full' | 'write')
                      : null,
                },
              ]
            : []
        })
      : []
  } catch {
    return []
  }
}

/** The drives and shares, each followed by the single folders opened in it. */
function withOpened(
  saved: readonly SavedPlace[],
  opened: readonly { id: number; place: string; path: string }[],
): SavedPlace[] {
  return saved.flatMap((place) => [
    place,
    ...opened
      .filter((row) => row.place === place.id)
      .map((row) => ({
        id: openId(row.id),
        name: `${row.path.split('/').at(-1)} in ${place.name}`,
        label: spotLabel([place], row),
        alias: null,
        change: place.change,
        inside: { place: row.place, path: row.path },
      })),
  ])
}

/** The owner's choices as they stand: every place but appdata is read unless he
 * said otherwise, and nothing has full access unless he gave it. */
async function policyOf(hostKey: string) {
  return prisma.$transaction(async (tx) => {
    const host = await tx.serendipityHost.findUniqueOrThrow({
      where: { hostKey },
    })
    const mine = { hostKey, userId: host.userId ?? 0 }
    const rows = await tx.serendipityFolderGrant.findMany({ where: mine })
    const folders = await tx.serendipityFullFolder.findMany({
      where: mine,
      orderBy: { path: 'asc' },
      take: MAX_FULL + MAX_OPENED,
    })
    const saved = savedPlaces(host)
    const reads = saved.map(({ id }) => {
      const row = rows.find(({ folderId }) => folderId === id)
      return {
        place: id,
        enabled: host.userId !== null && (row?.enabled ?? readByDefault(id)),
        except: exceptions(row?.except ?? ''),
      }
    })
    // A single folder counts while the drive or share around it is closed. Who
    // is kept out of that is kept out of the folder.
    const opened = folders.flatMap((row) => {
      const around = reads.find(({ place }) => place === row.place)
      return row.readOnly && around && !around.enabled && host.userId !== null
        ? [{ ...row, except: around.except }]
        : []
    })
    return {
      revision: host.policyRevision,
      userId: host.userId,
      places: withOpened(saved, opened),
      reads: [
        ...reads,
        ...opened.map(({ id, except }) => ({
          place: openId(id),
          enabled: true,
          except,
        })),
      ],
      open: opened.map(({ id, place, path, except }) => ({
        id: openId(id),
        place,
        path,
        except,
      })),
      full: folders
        .filter(({ readOnly }) => !readOnly)
        .map(({ id, place, path }) => ({
          id: fullId(id),
          row: id,
          place,
          path,
        })),
    }
  })
}

type Policy = Awaited<ReturnType<typeof policyOf>>

async function saveInventory(report: Report, ownerId: number) {
  const folders = JSON.stringify(
    report.places
      .filter(({ id }) => !isOpened(id))
      .map(({ id, name, label, alias, change }) => ({
        id,
        name,
        label,
        alias,
        change,
      })),
  )
  const now = new Date()
  const known = await prisma.serendipityHost.findUnique({
    where: { hostKey: report.host },
  })
  if (!known) {
    if ((await prisma.serendipityHost.count()) >= MAX_HOSTS)
      throw createError({
        statusCode: 409,
        message: 'Too many computers are offering folders.',
      })
    return prisma.serendipityHost.upsert({
      where: { hostKey: report.host },
      create: {
        hostKey: report.host,
        // The computer signs in with its owner's own key.
        userId: ownerId,
        name: report.name,
        folders,
        inventoryRevision: report.revision,
        lastSeenAt: now,
      },
      update: {},
    })
  }
  if (known.userId !== null && known.userId !== ownerId)
    throw createError({
      statusCode: 403,
      message: 'This computer belongs to another account.',
    })
  if (
    known.userId === ownerId &&
    known.folders === folders &&
    known.name === report.name &&
    known.inventoryRevision === report.revision &&
    now.getTime() - known.lastSeenAt.getTime() < LAST_SEEN_MS
  )
    return known
  return prisma.serendipityHost.update({
    where: { hostKey: report.host },
    data: {
      userId: ownerId,
      name: report.name,
      folders,
      inventoryRevision: report.revision,
      lastSeenAt: now,
    },
  })
}

function wakeUp(host: Live) {
  host.news++
  for (const wake of host.wake) wake()
}

function hand(host: Live, epoch: string) {
  return [...host.waiting.values()]
    .filter((entry) => !entry.sent && entry.epoch === epoch)
    .map((entry) => {
      entry.sent = true
      return {
        id: entry.id,
        epoch: entry.epoch,
        persona: entry.persona,
        ...entry.ask,
        seconds: LOOK_SECONDS,
      }
    })
}

/** One check-in. It answers at once when there is something new to say, and
 * otherwise holds the line for a while so that a question starts right away. */
export async function pollHost(value: unknown, ownerId: number) {
  const report = parseHostReport(value)
  await saveInventory(report, ownerId)
  let host = live.get(report.host)
  if (!host) {
    host = {
      epoch: report.epoch,
      seenAt: 0,
      places: [],
      revision: 0,
      refused: new Map(),
      leftOut: [],
      opens: false,
      ack: { revision: 0, confirmed: [], full: [], at: 0 },
      waiting: new Map(),
      wake: new Set(),
      news: 0,
    }
    live.set(report.host, host)
  }
  if (host.epoch !== report.epoch) {
    // The reader started again and forgot what it was asked.
    for (const entry of [...host.waiting.values()])
      entry.finish({ state: 'failed' })
    host.epoch = report.epoch
  }
  Object.assign(host, {
    seenAt: Date.now(),
    places: report.places,
    revision: report.revision,
    refused: report.refused,
    leftOut: report.leftOut,
    opens: report.opens,
    ack: {
      revision: report.policyRevision,
      confirmed: report.confirmed,
      full: report.full,
      at: Date.now(),
    },
  })
  const news = host.news
  let policy = await policyOf(report.host)
  let requests = hand(host, report.epoch)
  if (
    report.wait &&
    !requests.length &&
    host.news === news &&
    policy.revision === report.policyRevision
  ) {
    const current = host
    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer)
        current.wake.delete(done)
        resolve()
      }
      const timer = setTimeout(done, report.wait * 1000)
      current.wake.add(done)
    })
    policy = await policyOf(report.host)
    requests = hand(host, report.epoch)
  }
  if (host.epoch === report.epoch) host.seenAt = Date.now()
  return {
    policy: {
      revision: policy.revision,
      read: policy.reads
        .filter(({ place, enabled }) => enabled && !isOpened(place))
        .map(({ place, except }) => ({ id: place, except })),
      open: policy.open,
      full: policy.full.map(({ id, place, path }) => ({ id, place, path })),
    },
    requests,
  }
}

const OUTCOMES = ['denied', 'slow', 'failed', 'busy', 'gone'] as const

export function takeHostResult(value: unknown): boolean {
  const row = record(value)
  const outcome = record(row?.outcome)
  if (
    !row ||
    !outcome ||
    typeof row.host !== 'string' ||
    typeof row.request !== 'string'
  )
    throw bad('Invalid folder answer.')
  const host = live.get(row.host)
  const entry = host?.waiting.get(row.request)
  if (!host || !entry || entry.epoch !== row.epoch) return false
  const known = OUTCOMES.find((state) => state === outcome.state)
  entry.finish(
    outcome.state === 'ok'
      ? { state: 'ok', data: outcome }
      : { state: known ?? 'failed' },
  )
  return true
}

/** The same evaluator for the page, for accepting a question and for using its
 * answer. `persona` null asks about the choice itself. */
function stateOf(
  host: SerendipityHost,
  policy: Policy,
  scopeId: string,
  action: Extract<HostScopeAction, 'folder-read' | 'folder-full'>,
  persona: string | null,
  userId: number,
) {
  const now = Date.now()
  const here = live.get(host.hostKey)
  const forever = now + ACK_MS
  const scopes = [
    ...policy.places.map(({ id }) => ({
      id,
      action: 'folder-read' as const,
    })),
    ...policy.full.map(({ id }) => ({ id, action: 'folder-full' as const })),
  ]
  const inventory: HostInventory = {
    id: host.hostKey,
    ownerId: host.userId ?? -1,
    enrolled: true,
    online: !!here && now - here.seenAt < ONLINE_MS,
    epoch: here?.epoch ?? 'offline',
    revision: Math.max(1, here?.revision ?? host.inventoryRevision),
    scopes: scopes.map((scope) => ({
      id: scope.id,
      kind: 'folder',
      actions: [scope.action],
    })),
  }
  const reads = policy.reads.map(({ place, enabled }) => ({
    scopeId: place,
    action: 'folder-read' as const,
    enabled,
    expiresAt: forever,
  }))
  // Full access stops where reading does.
  const full = policy.full.map(({ id, place }) => ({
    scopeId: id,
    action: 'folder-full' as const,
    enabled: reads.some((read) => read.scopeId === place && read.enabled),
    expiresAt: forever,
  }))
  const kept = (place: string) =>
    !!persona &&
    !!policy.reads
      .find((read) => read.place === place)
      ?.except.includes(persona)
  const accountPolicy: HostAccountPolicy = {
    accountId: host.userId ?? -1,
    hostId: host.hostKey,
    revision: policy.revision,
    grants: [...reads, ...full],
    restrictions: persona
      ? [
          {
            persona,
            allow: [
              ...reads.filter(({ scopeId: place }) => !kept(place)),
              ...full.filter(
                ({ scopeId: id }) =>
                  !kept(policy.full.find((row) => row.id === id)!.place),
              ),
            ],
          },
        ]
      : [],
  }
  const ack: HostPolicyAck | null = here
    ? {
        accountId: accountPolicy.accountId,
        hostId: host.hostKey,
        epoch: here.epoch,
        inventoryRevision: inventory.revision,
        policyRevision: here.ack.revision,
        checkedAt: here.ack.at,
        expiresAt: here.ack.at + ACK_MS,
        confirmed: [
          ...here.ack.confirmed.map((id) => ({
            scopeId: id,
            action: 'folder-read' as const,
          })),
          ...here.ack.full.map((id) => ({
            scopeId: id,
            action: 'folder-full' as const,
          })),
        ],
      }
    : null
  return hostScopeState(
    {
      accountId: userId,
      hostId: host.hostKey,
      scopeId,
      action,
      persona: persona ?? SERENDIPITY_PERSONA,
      policyRevision: policy.revision,
      origin: 'companion',
    },
    { accountId: userId, active: true, admin: true },
    inventory,
    accountPolicy,
    ack,
    now,
  )
}

async function hostsOf(userId: number) {
  return prisma.serendipityHost.findMany({
    where: { userId },
    orderBy: { lastSeenAt: 'desc' },
    take: MAX_HOSTS,
  })
}

const isOnline = (hostKey: string) =>
  Date.now() - (live.get(hostKey)?.seenAt ?? 0) < ONLINE_MS

export async function folderHosts(userId: number): Promise<FolderHostView[]> {
  return Promise.all(
    (await hostsOf(userId)).map(async (host) => {
      const policy = await policyOf(host.hostKey)
      const here = live.get(host.hostKey)
      const online = isOnline(host.hostKey)
      const shown = (
        state: ReturnType<typeof stateOf>,
        gone: boolean,
      ): FolderState =>
        state === 'effective'
          ? gone
            ? 'gone'
            : 'open'
          : state === 'proposed' || state === 'stale'
            ? online
              ? 'confirming'
              : 'offline'
            : 'closed'
      const { places } = policy
      return {
        key: host.hostKey,
        name: host.name,
        online,
        lastSeenAt: new Date(
          Math.max(host.lastSeenAt.getTime(), here?.seenAt ?? 0),
        ).toISOString(),
        revision: policy.revision,
        leftOut: here?.leftOut ?? [],
        opens: here?.opens ?? false,
        places: places.map(({ id, name, label, change, inside }) => {
          const why = here?.refused.get(id) ?? ''
          const there = here?.places.find((place) => place.id === id)
          const state = shown(
            stateOf(host, policy, id, 'folder-read', null, userId),
            there?.ready === false,
          )
          return {
            id,
            name,
            label,
            change,
            ...(inside ? { inside } : {}),
            why,
            state: why && state === 'confirming' ? ('gone' as const) : state,
            enabled: state !== 'closed',
            except:
              policy.reads.find(({ place }) => place === id)?.except ?? [],
            mapped: there?.mapped ?? false,
            files: there?.files ?? 0,
          }
        }),
        full: policy.full.map(({ id, place, path }) => {
          const why = here?.refused.get(id)
          const state = shown(
            stateOf(host, policy, id, 'folder-full', null, userId),
            false,
          )
          return {
            id,
            place,
            path,
            label: spotLabel(places, { place, path }),
            state: why && state === 'confirming' ? ('gone' as const) : state,
            why: why ?? '',
          }
        }),
      }
    }),
  )
}

type Choice = { host: string; revision: number } & (
  | { do: 'read'; place: string; enabled: boolean; except: string[] }
  | { do: 'give' | 'open'; spot: FolderSpot }
  | { do: 'end'; id: string }
)

export function parseFolderChoice(value: unknown): Choice {
  const row = record(value)
  const personas: readonly string[] = FOLDER_PERSONAS.map(({ key }) => key)
  const no = () => bad('Invalid folder choice.')
  if (
    !row ||
    typeof row.host !== 'string' ||
    !OPAQUE.test(row.host) ||
    typeof row.revision !== 'number' ||
    !Number.isSafeInteger(row.revision)
  )
    throw no()
  const base = { host: row.host, revision: row.revision }
  const fields = Object.keys(row).sort().join()
  if (row.do === 'read') {
    if (
      fields !== 'do,enabled,except,host,place,revision' ||
      typeof row.place !== 'string' ||
      typeof row.enabled !== 'boolean' ||
      !Array.isArray(row.except) ||
      !row.except.every(
        (key) => typeof key === 'string' && personas.includes(key),
      )
    )
      throw no()
    return {
      ...base,
      do: 'read',
      place: row.place,
      enabled: row.enabled,
      except: [...new Set(row.except as string[])].sort(),
    }
  }
  if (row.do === 'give' || row.do === 'open') {
    const spot = cleanSpot(row.spot)
    if (fields !== 'do,host,revision,spot' || !spot) throw no()
    return { ...base, do: row.do, spot }
  }
  if (
    row.do !== 'end' ||
    fields !== 'do,host,id,revision' ||
    typeof row.id !== 'string'
  )
    throw no()
  return { ...base, do: 'end', id: row.id }
}

/** Saves one choice, only on top of the choices the person was looking at. */
export async function chooseFolder(userId: number, choice: Choice) {
  const missing = () =>
    createError({ statusCode: 404, message: 'Folder not found.' })
  const no = (message: string) => createError({ statusCode: 409, message })
  await prisma.$transaction(async (tx) => {
    const host = await tx.serendipityHost.findUnique({
      where: { hostKey: choice.host },
    })
    if (!host || host.userId !== userId) throw missing()
    const mine = { hostKey: choice.host, userId }
    const rows = await tx.serendipityFullFolder.findMany({ where: mine })
    const opened = rows.filter(({ readOnly }) => readOnly)
    const places = withOpened(savedPlaces(host), opened)
    const revision = choice.revision + 1
    const won = await tx.serendipityHost.updateMany({
      where: {
        hostKey: choice.host,
        policyRevision: choice.revision,
        userId,
      },
      data: { policyRevision: revision },
    })
    if (won.count !== 1)
      throw no(
        'The folders changed meanwhile. Look again and choose once more.',
      )
    const change = (folderId: string, folderName: string, what: string) =>
      tx.serendipityFolderChange.create({
        data: {
          userId,
          hostKey: choice.host,
          folderId,
          folderName: folderName.slice(-40),
          change: what,
          policyRevision: revision,
        },
      })
    /** What had full access in these single folders keeps it, said from the
     * wider place that takes them in. */
    const takeIn = async (
      folders: typeof opened,
      into: string,
      below: string,
    ) => {
      for (const folder of folders) {
        const start = folder.path.slice(below.length).replace(/^\//, '')
        for (const row of rows.filter(
          ({ place }) => place === openId(folder.id),
        ))
          await tx.serendipityFullFolder.update({
            where: { id: row.id },
            data: { place: into, path: joinPath(start, row.path) },
          })
        await tx.serendipityFullFolder.deleteMany({
          where: { ...mine, id: folder.id },
        })
      }
    }
    if (choice.do === 'read') {
      const place = places.find(
        ({ id, inside }) => id === choice.place && !inside,
      )
      if (!place) throw missing()
      if (choice.enabled)
        await takeIn(
          opened.filter((row) => row.place === place.id),
          place.id,
          '',
        )
      const where = {
        hostKey_folderId: { hostKey: choice.host, folderId: choice.place },
      }
      const before = await tx.serendipityFolderGrant.findUnique({ where })
      const data = {
        userId,
        enabled: choice.enabled,
        except: choice.except.join(','),
        // Kept for the column. Reading has no end date.
        expiresAt: new Date('2100-01-01T00:00:00Z'),
      }
      await tx.serendipityFolderGrant.upsert({
        where,
        create: { hostKey: choice.host, folderId: choice.place, ...data },
        update: data,
      })
      await change(
        choice.place,
        place.name,
        !choice.enabled
          ? 'closed'
          : (before?.enabled ?? readByDefault(choice.place))
            ? 'changed'
            : 'opened',
      )
      return
    }
    if (choice.do === 'end') {
      const [, kind, row] = /^(full|open)-(\d{1,9})$/.exec(choice.id) ?? []
      const known = rows.find(
        ({ id, readOnly }) =>
          id === Number(row) && readOnly === (kind === 'open'),
      )
      if (!known) throw missing()
      await tx.serendipityFullFolder.deleteMany({
        where: {
          ...mine,
          // Full access in a single folder ends with it.
          OR: [
            { id: known.id },
            ...(known.readOnly ? [{ place: choice.id }] : []),
          ],
        },
      })
      await change(
        choice.id,
        spotLabel(places, known),
        known.readOnly ? 'closed' : 'full-ended',
      )
      return
    }
    const { spot } = choice
    const place = places.find(({ id }) => id === spot.place)
    if (!place) throw missing()
    if (choice.do === 'open') {
      if (place.inside || !spot.path)
        throw no('Pick a folder in it, or open all of it.')
      const grant = await tx.serendipityFolderGrant.findUnique({
        where: {
          hostKey_folderId: { hostKey: choice.host, folderId: place.id },
        },
      })
      if (grant?.enabled ?? readByDefault(place.id))
        throw no(`She can already read all of ${place.name}.`)
      if (opened.some((row) => covers(row, spot)))
        throw no('She can already read that folder.')
      const inside = opened.filter((row) => covers(spot, row))
      if (opened.length - inside.length >= MAX_OPENED)
        throw no(`That is the most folders there can be, ${MAX_OPENED}.`)
      const made = await tx.serendipityFullFolder.create({
        data: { ...mine, ...spot, readOnly: true },
      })
      await takeIn(inside, openId(made.id), spot.path)
      await change(openId(made.id), spotLabel(places, spot), 'opened')
      return
    }
    if (!place.change)
      throw no(`Windows runs from ${place.label}, so it stays read only.`)
    if (place.change === 'full' && !spot.path && !place.inside)
      throw no('Pick a folder on the drive, not the whole drive.')
    const full = rows.filter(({ readOnly }) => !readOnly)
    const already = full.find((row) => covers(row, spot))
    if (already)
      throw no(
        `She already has full access there, through ${spotLabel(places, already)}.`,
      )
    // A wider folder takes the place of the ones inside it.
    const inside = full.filter((row) => covers(spot, row))
    if (full.length - inside.length >= MAX_FULL)
      throw no(`That is the most folders there can be, ${MAX_FULL}.`)
    await tx.serendipityFullFolder.deleteMany({
      where: { id: { in: inside.map(({ id }) => id) } },
    })
    const made = await tx.serendipityFullFolder.create({
      data: { userId, hostKey: choice.host, ...spot },
    })
    await change(fullId(made.id), spotLabel(places, spot), 'full')
  })
  const here = live.get(choice.host)
  if (here) wakeUp(here)
}

export type FolderAccess = {
  host: SerendipityHost
  online: boolean
  revision: number
  /** Every drive and share, with what this companion may do with it now. */
  places: (FolderPlace & {
    access: 'open' | 'closed' | 'kept-out' | 'confirming' | 'offline'
    mapped: boolean
    files: number
  })[]
  /** The folders where this companion may change things right now. */
  full: FolderSpot[]
}

/** What one companion may do right now, or null when no computer is set up.
 * The most recently seen computer counts. */
export async function folderAccess(
  userId: number,
  persona: string,
): Promise<FolderAccess | null> {
  const seen = (host: SerendipityHost) =>
    Math.max(host.lastSeenAt.getTime(), live.get(host.hostKey)?.seenAt ?? 0)
  const host = (await hostsOf(userId)).sort((a, b) => seen(b) - seen(a))[0]
  if (!host) return null
  const policy = await policyOf(host.hostKey)
  const online = isOnline(host.hostKey)
  const here = live.get(host.hostKey)
  return {
    host,
    online,
    revision: policy.revision,
    places: policy.places.map(({ id, name, label, alias, inside }) => {
      const mine = stateOf(host, policy, id, 'folder-read', persona, userId)
      const any = stateOf(host, policy, id, 'folder-read', null, userId)
      const there = here?.places.find((place) => place.id === id)
      return {
        id,
        name,
        label,
        alias,
        ...(inside ? { inside } : {}),
        mapped: there?.mapped ?? false,
        files: there?.files ?? 0,
        access:
          mine === 'effective'
            ? 'open'
            : any === 'available' || any === 'revoked' || any === 'denied'
              ? 'closed'
              : mine === 'denied'
                ? 'kept-out'
                : online
                  ? 'confirming'
                  : 'offline',
      }
    }),
    full: policy.full.flatMap(({ id, place, path }) =>
      stateOf(host, policy, id, 'folder-full', persona, userId) === 'effective'
        ? [{ place, path }]
        : [],
    ),
  }
}

/** Whose computer it is, when it checks in with another account's key. */
export async function computerElsewhere(userId: number) {
  const host = await prisma.serendipityHost.findFirst({
    where: { userId: { not: userId } },
    orderBy: { lastSeenAt: 'desc' },
    select: { userId: true },
  })
  if (!host?.userId) return null
  const owner = await prisma.user.findUnique({
    where: { id: host.userId },
    select: { username: true },
  })
  return owner?.username ?? null
}

/** The drives and shares for recognizing a question. Never fails a chat. */
export async function offeredPlaces(userId: number): Promise<FolderPlace[]> {
  try {
    const [host] = await hostsOf(userId)
    return host ? (await policyOf(host.hostKey)).places : []
  } catch {
    return []
  }
}

/** Whether every one of these places is still open to this companion. */
export async function placesStillOpen(
  userId: number,
  persona: string,
  wanted: readonly string[],
) {
  const host = (await hostsOf(userId))[0]
  if (!host) return false
  const { reads } = await policyOf(host.hostKey)
  return wanted.every((id) =>
    reads.some(
      ({ place, enabled, except }) =>
        place === id && enabled && !except.includes(persona),
    ),
  )
}

/** Hands one question to the computer and waits for it. */
export async function askHost(
  hostKey: string,
  persona: string,
  ask: HostAsk,
): Promise<HostOutcome> {
  const here = live.get(hostKey)
  if (!here || !isOnline(hostKey)) return { state: 'offline' }
  if (here.waiting.size >= WAITING_LIMIT) return { state: 'busy' }
  return new Promise<HostOutcome>((resolve) => {
    const id = randomUUID().replace(/-/g, '')
    const finish = (result: HostOutcome) => {
      clearTimeout(timer)
      if (here.waiting.delete(id)) resolve(result)
    }
    const timer = setTimeout(() => finish({ state: 'slow' }), LOOK_WAIT_MS)
    here.waiting.set(id, {
      id,
      epoch: here.epoch,
      persona,
      ask,
      sent: false,
      finish,
    })
    wakeUp(here)
  })
}

export type LookOutcome =
  { state: 'ok'; found: FolderFound } | Exclude<HostOutcome, { state: 'ok' }>

/** Looks in the places open to this companion now, and drops the answer if
 * one that it came from was taken back meanwhile. */
export async function lookInFolders(
  access: FolderAccess,
  userId: number,
  persona: string,
  look: FolderLook,
): Promise<LookOutcome> {
  if (!access.places.some((place) => place.access === 'open'))
    return { state: 'denied' }
  const outcome = await askHost(access.host.hostKey, persona, {
    kind: 'look',
    ...look,
  })
  if (outcome.state !== 'ok') return outcome
  const found = parseFolderFound(
    outcome.data,
    access.places.map(({ id }) => id),
  )
  if (!found) return { state: 'failed' }
  const used = [...found.matches, ...found.entries].map(({ place }) => place)
  return (await placesStillOpen(userId, persona, used))
    ? { state: 'ok', found }
    : { state: 'denied' }
}

/** The folders inside one folder, for the picker on the page. */
export async function browseHost(
  userId: number,
  hostKey: string,
  spot: FolderSpot,
) {
  const host = (await hostsOf(userId)).find((row) => row.hostKey === hostKey)
  if (!host) throw createError({ statusCode: 404, message: 'Not found.' })
  const outcome = await askHost(hostKey, SERENDIPITY_PERSONA, {
    kind: 'browse',
    spot,
  })
  if (outcome.state !== 'ok') return { state: outcome.state }
  return {
    state: 'ok' as const,
    folders: (Array.isArray(outcome.data.folders) ? outcome.data.folders : [])
      .slice(0, 400)
      .filter((name): name is string => typeof name === 'string'),
    why: words(outcome.data.why, 200),
  }
}
