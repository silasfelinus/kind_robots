// server/utils/serendipityHost.ts
//
// The meeting point between this site and the folder reader on Ferngrotto
// (serendipity/t-067; Conductor ops/home-server/folder_agent.py). The reader
// calls in and waits here for work, so nothing dials into the home network.
//
// What the site keeps: folder names, opaque ids and the owner's choices. What
// it never gets: a real path. A choice counts as open only after the computer
// confirms the same revision, and it is checked when a question is accepted,
// by the computer before each file, and again before an answer is used.
// Waiting questions live in memory only. A site restart drops them.
import { randomUUID } from 'node:crypto'
import { createError } from 'h3'
import type { SerendipityHost } from '~/prisma/generated/prisma/client'
import {
  hostScopeState,
  type HostAccountPolicy,
  type HostInventory,
  type HostPolicyAck,
} from '@/utils/serendipityHostPolicy'
import {
  FOLDER_PERSONAS,
  parseFolderFound,
  SERENDIPITY_PERSONA,
  type FolderFound,
  type FolderHostView,
  type FolderLook,
  type FolderState,
} from '@/utils/serendipityFolders'
import prisma from './prisma'

const ONLINE_MS = 75_000
const ACK_MS = 90_000
const LOOK_SECONDS = 14
const LOOK_WAIT_MS = 24_000
const MAX_WAIT_S = 20
const GRANT_MS = 365 * 24 * 60 * 60_000
const LAST_SEEN_MS = 10 * 60_000
const MAX_HOSTS = 8
const MAX_FOLDERS = 40
const WAITING_LIMIT = 4

const OPAQUE = /^[A-Za-z0-9_-]{4,40}$/

type Folder = { id: string; name: string; ready: boolean }
type Report = {
  host: string
  name: string
  epoch: string
  revision: number
  folders: Folder[]
  policyRevision: number
  confirmed: string[]
  wait: number
}
type Outcome =
  | { state: 'ok'; found: FolderFound }
  | { state: 'denied' | 'slow' | 'failed' | 'busy' | 'offline' }
type Waiting = {
  id: string
  epoch: string
  persona: string
  folders: string[]
  look: FolderLook
  sent: boolean
  finish: (outcome: Outcome) => void
}
type Live = {
  epoch: string
  seenAt: number
  folders: Folder[]
  revision: number
  ack: { revision: number; confirmed: string[]; at: number }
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

export function parseHostReport(value: unknown): Report {
  const row = record(value)
  if (
    !row ||
    typeof row.host !== 'string' ||
    !OPAQUE.test(row.host) ||
    typeof row.epoch !== 'string' ||
    !OPAQUE.test(row.epoch) ||
    typeof row.name !== 'string' ||
    !Array.isArray(row.folders) ||
    row.folders.length > MAX_FOLDERS ||
    !Array.isArray(row.confirmed) ||
    row.confirmed.length > MAX_FOLDERS
  )
    throw bad()
  const folders = row.folders.map((entry) => {
    const folder = record(entry)
    const name =
      typeof folder?.name === 'string'
        ? folder.name.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim()
        : ''
    // A name is a label. Anything shaped like a path is a mistake over there.
    if (
      !folder ||
      typeof folder.id !== 'string' ||
      !OPAQUE.test(folder.id) ||
      !name ||
      name.length > 40 ||
      /[\\/:]/.test(name)
    )
      throw bad()
    return { id: folder.id, name, ready: folder.ready === true }
  })
  if (new Set(folders.map(({ id }) => id)).size !== folders.length) throw bad()
  return {
    host: row.host,
    name:
      row.name.replace(/[^\p{L}\p{N} '-]/gu, '').slice(0, 40) ||
      'Home computer',
    epoch: row.epoch,
    revision: count(row.revision, 2 ** 31 - 1),
    folders,
    policyRevision: count(row.policyRevision, 2 ** 31 - 1),
    confirmed: row.confirmed.filter(
      (id): id is string => typeof id === 'string' && OPAQUE.test(id),
    ),
    wait: Math.min(MAX_WAIT_S, count(row.wait, 60)),
  }
}

const exceptions = (value: string) => value.split(',').filter(Boolean)

async function policyOf(host: Pick<SerendipityHost, 'hostKey'>) {
  return prisma.$transaction(async (tx) => {
    const { policyRevision, userId } =
      await tx.serendipityHost.findUniqueOrThrow({
        where: { hostKey: host.hostKey },
        select: { policyRevision: true, userId: true },
      })
    const grants = userId
      ? await tx.serendipityFolderGrant.findMany({
          where: { hostKey: host.hostKey, userId },
        })
      : []
    return { revision: policyRevision, userId, grants }
  })
}

type Policy = Awaited<ReturnType<typeof policyOf>>

async function saveInventory(report: Report) {
  const folders = JSON.stringify(
    report.folders.map(({ id, name }) => ({ id, name })),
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
        name: report.name,
        folders,
        inventoryRevision: report.revision,
        lastSeenAt: now,
      },
      update: {},
    })
  }
  if (
    known.folders === folders &&
    known.name === report.name &&
    known.inventoryRevision === report.revision &&
    now.getTime() - known.lastSeenAt.getTime() < LAST_SEEN_MS
  )
    return known
  return prisma.serendipityHost.update({
    where: { hostKey: report.host },
    data: {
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
        folders: entry.folders,
        words: entry.look.words,
        files: entry.look.files,
        list: entry.look.list,
        seconds: LOOK_SECONDS,
      }
    })
}

/** One check-in. It answers at once when there is something new to say, and
 * otherwise holds the line for a while so that a question starts right away. */
export async function pollHost(value: unknown) {
  const report = parseHostReport(value)
  const saved = await saveInventory(report)
  let host = live.get(report.host)
  if (!host) {
    host = {
      epoch: report.epoch,
      seenAt: 0,
      folders: [],
      revision: 0,
      ack: { revision: 0, confirmed: [], at: 0 },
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
    folders: report.folders,
    revision: report.revision,
    ack: {
      revision: report.policyRevision,
      confirmed: report.confirmed,
      at: Date.now(),
    },
  })
  const news = host.news
  let policy = await policyOf(saved)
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
    policy = await policyOf(saved)
    requests = hand(host, report.epoch)
  }
  if (host.epoch === report.epoch) host.seenAt = Date.now()
  const offered = new Set(report.folders.map(({ id }) => id))
  return {
    policy: {
      revision: policy.revision,
      allowed: policy.grants
        .filter(
          (grant) =>
            grant.enabled &&
            offered.has(grant.folderId) &&
            grant.expiresAt.getTime() > Date.now(),
        )
        .map((grant) => ({
          id: grant.folderId,
          expiresAt: grant.expiresAt.getTime(),
          except: exceptions(grant.except),
        })),
    },
    requests,
  }
}

const OUTCOMES = ['denied', 'slow', 'failed', 'busy'] as const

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
  const found =
    outcome.state === 'ok' ? parseFolderFound(outcome, entry.folders) : null
  entry.finish(found ? { state: 'ok', found } : { state: known ?? 'failed' })
  return true
}

function savedFolders(host: SerendipityHost): { id: string; name: string }[] {
  try {
    const rows: unknown = JSON.parse(host.folders)
    return Array.isArray(rows)
      ? rows.flatMap((value) => {
          const row = record(value)
          return typeof row?.id === 'string' && typeof row.name === 'string'
            ? [{ id: row.id, name: row.name }]
            : []
        })
      : []
  } catch {
    return []
  }
}

/** The same evaluator for the page, for accepting a question and for using its
 * answer. `persona` null asks about the folder itself. */
function stateOf(
  host: SerendipityHost,
  policy: Policy,
  folderId: string,
  persona: string | null,
  userId: number,
) {
  const now = Date.now()
  const here = live.get(host.hostKey)
  const online = !!here && now - here.seenAt < ONLINE_MS
  const action = 'folder-read' as const
  const inventory: HostInventory = {
    id: host.hostKey,
    ownerId: host.userId ?? userId,
    enrolled: true,
    online,
    epoch: here?.epoch ?? 'offline',
    revision: Math.max(1, here?.revision ?? host.inventoryRevision),
    scopes: savedFolders(host).map(({ id }) => ({
      id,
      kind: 'folder',
      actions: [action],
    })),
  }
  const accountPolicy: HostAccountPolicy = {
    accountId: host.userId ?? userId,
    hostId: host.hostKey,
    revision: policy.revision,
    grants: policy.grants.map((grant) => ({
      scopeId: grant.folderId,
      action,
      enabled: grant.enabled,
      expiresAt: grant.expiresAt.getTime(),
    })),
    restrictions: persona
      ? [
          {
            persona,
            allow: policy.grants
              .filter((grant) => !exceptions(grant.except).includes(persona))
              .map((grant) => ({ scopeId: grant.folderId, action })),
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
        confirmed: here.ack.confirmed.map((scopeId) => ({ scopeId, action })),
      }
    : null
  return hostScopeState(
    {
      accountId: userId,
      hostId: host.hostKey,
      scopeId: folderId,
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

/** The computers whose folders this account may open: its own, and one that
 * nobody has opened a folder on yet. */
async function hostsOf(userId: number) {
  return prisma.serendipityHost.findMany({
    where: { OR: [{ userId }, { userId: null }] },
    orderBy: { lastSeenAt: 'desc' },
    take: MAX_HOSTS,
  })
}

export async function folderHosts(userId: number): Promise<FolderHostView[]> {
  return Promise.all(
    (await hostsOf(userId)).map(async (host) => {
      const policy = await policyOf(host)
      const here = live.get(host.hostKey)
      const online = !!here && Date.now() - here.seenAt < ONLINE_MS
      return {
        key: host.hostKey,
        name: host.name,
        online,
        lastSeenAt: new Date(
          Math.max(host.lastSeenAt.getTime(), here?.seenAt ?? 0),
        ).toISOString(),
        revision: policy.revision,
        folders: savedFolders(host).map(({ id, name }) => {
          const grant = policy.grants.find(({ folderId }) => folderId === id)
          const agreed = stateOf(host, policy, id, null, userId)
          const there = here?.folders.find((folder) => folder.id === id)
          const state: FolderState =
            agreed === 'effective'
              ? there?.ready === false
                ? 'gone'
                : 'open'
              : agreed === 'proposed' || agreed === 'stale'
                ? online
                  ? 'confirming'
                  : 'offline'
                : 'closed'
          return {
            id,
            name,
            state,
            enabled: state !== 'closed',
            except: exceptions(grant?.except ?? ''),
            expiresAt:
              state === 'closed'
                ? null
                : (grant?.expiresAt.toISOString() ?? null),
          }
        }),
      }
    }),
  )
}

export function parseFolderChoice(value: unknown) {
  const row = record(value)
  const personas: readonly string[] = FOLDER_PERSONAS.map(({ key }) => key)
  if (
    !row ||
    Object.keys(row).sort().join() !== 'enabled,except,folder,host,revision' ||
    typeof row.host !== 'string' ||
    !OPAQUE.test(row.host) ||
    typeof row.folder !== 'string' ||
    !OPAQUE.test(row.folder) ||
    typeof row.enabled !== 'boolean' ||
    !Array.isArray(row.except) ||
    row.except.length > personas.length ||
    !row.except.every(
      (key) => typeof key === 'string' && personas.includes(key),
    ) ||
    typeof row.revision !== 'number' ||
    !Number.isSafeInteger(row.revision)
  )
    throw bad('Invalid folder choice.')
  return {
    host: row.host,
    folder: row.folder,
    enabled: row.enabled,
    except: [...new Set(row.except as string[])].sort(),
    revision: row.revision,
  }
}

/** Saves one choice, only on top of the choices the person was looking at. */
export async function chooseFolder(
  userId: number,
  choice: ReturnType<typeof parseFolderChoice>,
) {
  const conflict = () =>
    createError({
      statusCode: 409,
      message:
        'The folders changed meanwhile. Look again and choose once more.',
    })
  await prisma.$transaction(async (tx) => {
    const host = await tx.serendipityHost.findUnique({
      where: { hostKey: choice.host },
    })
    if (!host || (host.userId !== null && host.userId !== userId))
      throw createError({ statusCode: 404, message: 'Folder not found.' })
    const folder = savedFolders(host).find(({ id }) => id === choice.folder)
    if (!folder)
      throw createError({ statusCode: 404, message: 'Folder not found.' })
    const revision = choice.revision + 1
    const won = await tx.serendipityHost.updateMany({
      where: {
        hostKey: choice.host,
        policyRevision: choice.revision,
        userId: host.userId,
      },
      data: { policyRevision: revision, userId },
    })
    if (won.count !== 1) throw conflict()
    const where = {
      hostKey_folderId: { hostKey: choice.host, folderId: choice.folder },
    }
    const before = await tx.serendipityFolderGrant.findUnique({ where })
    const data = {
      userId,
      enabled: choice.enabled,
      except: choice.except.join(','),
      expiresAt: new Date(Date.now() + GRANT_MS),
    }
    await tx.serendipityFolderGrant.upsert({
      where,
      create: { hostKey: choice.host, folderId: choice.folder, ...data },
      update: data,
    })
    await tx.serendipityFolderChange.create({
      data: {
        userId,
        hostKey: choice.host,
        folderId: choice.folder,
        folderName: folder.name,
        change: !choice.enabled
          ? 'closed'
          : before?.enabled
            ? 'changed'
            : 'opened',
        policyRevision: revision,
      },
    })
  })
  const here = live.get(choice.host)
  if (!here) return
  for (const entry of [...here.waiting.values()])
    if (
      entry.folders.includes(choice.folder) &&
      (!choice.enabled || choice.except.includes(entry.persona))
    )
      entry.finish({ state: 'denied' })
  wakeUp(here)
}

export type FolderAccess = {
  host: SerendipityHost
  policy: Policy
  online: boolean
  /** Every folder on the list, with what this companion may do with it now. */
  folders: {
    id: string
    name: string
    access: 'open' | 'closed' | 'kept-out' | 'confirming' | 'offline'
  }[]
}

/** What one companion may read right now, or null when no computer offers a
 * folder. The most recently seen computer counts. */
export async function folderAccess(
  userId: number,
  persona: string,
): Promise<FolderAccess | null> {
  const hosts = await hostsOf(userId)
  const seen = (host: SerendipityHost) =>
    Math.max(host.lastSeenAt.getTime(), live.get(host.hostKey)?.seenAt ?? 0)
  const host = hosts.sort((a, b) => seen(b) - seen(a))[0]
  if (!host) return null
  const policy = await policyOf(host)
  const online = Date.now() - (live.get(host.hostKey)?.seenAt ?? 0) < ONLINE_MS
  return {
    host,
    policy,
    online,
    folders: savedFolders(host).map(({ id, name }) => {
      const mine = stateOf(host, policy, id, persona, userId)
      const any = stateOf(host, policy, id, null, userId)
      return {
        id,
        name,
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
  }
}

/** Folder names for recognizing a question. Never fails a chat over them. */
export async function offeredFolders(userId: number) {
  try {
    return (await hostsOf(userId)).flatMap(savedFolders)
  } catch {
    return []
  }
}

/** Whether every one of these folders is still open to this companion. */
export async function foldersStillOpen(
  userId: number,
  persona: string,
  ids: readonly string[],
) {
  const access = await folderAccess(userId, persona)
  return ids.every((id) =>
    access?.policy.grants.some(
      (grant) =>
        grant.folderId === id &&
        grant.enabled &&
        grant.expiresAt.getTime() > Date.now() &&
        !exceptions(grant.except).includes(persona),
    ),
  )
}

/** Asks the computer to look in folders that are open to this companion now,
 * and drops the answer if one of them was taken back meanwhile. */
export async function lookInFolders(
  access: FolderAccess,
  userId: number,
  persona: string,
  folders: readonly string[],
  look: FolderLook,
): Promise<Outcome> {
  const here = live.get(access.host.hostKey)
  if (!here || !access.online) return { state: 'offline' }
  if (
    !folders.length ||
    !folders.every((id) =>
      access.folders.some(
        (folder) => folder.id === id && folder.access === 'open',
      ),
    )
  )
    return { state: 'denied' }
  if (here.waiting.size >= WAITING_LIMIT) return { state: 'busy' }
  const outcome = await new Promise<Outcome>((resolve) => {
    const id = randomUUID().replace(/-/g, '')
    const finish = (result: Outcome) => {
      clearTimeout(timer)
      if (here.waiting.delete(id)) resolve(result)
    }
    const timer = setTimeout(() => finish({ state: 'slow' }), LOOK_WAIT_MS)
    here.waiting.set(id, {
      id,
      epoch: here.epoch,
      persona,
      folders: [...folders],
      look,
      sent: false,
      finish,
    })
    wakeUp(here)
  })
  return outcome.state === 'ok' &&
    !(await foldersStillOpen(userId, persona, folders))
    ? { state: 'denied' }
    : outcome
}
