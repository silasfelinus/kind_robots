// server/utils/chatFriendEncounterService.ts
//
// Serendipity's fuller chance encounters. A chance encounter deals the
// viewer a Character they have not met into a scene drawn from World
// resources (a SETTING facet for the place, a MOOD facet for the vibe, and a
// hook), and the Character texts first. Crossover deals two strangers into
// one scene with the viewer as the third voice. Drift lets a new Character
// walk in when a conversation changes subject, carrying a short handoff.
// Everything goes through the same local text queue as other texts.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { viewerShowsMature } from './contentAccess'
import { loadFacetCatalogEntries } from './facetCatalog'
import {
  characterWhere,
  loadChatPartner,
  queueOpener,
  type requireChatFriendUser,
} from './chatFriendService'
import { partnerKey } from '@/utils/chatFriend'
import type { ChatCompanionMode } from '@/utils/chatFriendPartners'
import {
  CHAT_DRIFT_KIND,
  crossoverKey,
  dealScene,
  driftAllowed,
  parseScene,
  serializeScene,
  topicWords,
  walkInLine,
  type ChatScene,
  type EncounterKind,
  type ScenePoolItem,
} from '@/utils/chatFriendEncounter'
import { withoutServiceDetails } from '@/utils/serendipityChatTools'

type ChatAuth = Awaited<ReturnType<typeof requireChatFriendUser>>

type Dealt = { id: number; name: string; imagePath: string | null }

const dealtSelect = {
  id: true,
  name: true,
  imagePath: true,
  isMature: true,
} as const

/** Every Character the viewer already has a chat with, crossover guests
 * included, so nobody is dealt twice. */
export async function metCharacterIds(userId: number): Promise<Set<number>> {
  const rows = await prisma.chatThread.findMany({
    where: { userId, characterId: { not: null } },
    select: { characterId: true, origin: true, scene: true },
  })
  const met = new Set<number>()
  for (const row of rows) {
    if (row.characterId) met.add(row.characterId)
    if (row.origin === 'CROSSOVER') {
      const guest = parseScene(row.scene)?.guest
      if (guest) met.add(guest.id)
    }
  }
  return met
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

/** Deals up to `count` unmet Characters who fit the mode, preferring ones
 * with art and a written personality, and ones that match `words` when
 * given. Falls back to looser filters before giving up. */
export async function dealUnmetCharacters(
  auth: ChatAuth,
  mode: ChatCompanionMode,
  count: number,
  options: {
    exclude?: ReadonlySet<number>
    words?: readonly string[]
    random?: () => number
  } = {},
): Promise<Dealt[]> {
  const random = options.random ?? Math.random
  const met = await metCharacterIds(auth.user.id)
  for (const id of options.exclude ?? []) met.add(id)
  const visible = await characterWhere(auth)
  const base: Prisma.CharacterWhereInput[] = [
    visible as Prisma.CharacterWhereInput,
    { isActive: true },
    ...(met.size ? [{ id: { notIn: [...met] } }] : []),
    ...(mode === 'standard' ? [{ isMature: false }] : []),
  ]
  const preferred: Prisma.CharacterWhereInput[] = [
    { imagePath: { not: null } },
    { personality: { not: null } },
    { NOT: { personality: '' } },
  ]
  const words = options.words ?? []
  const matching: Prisma.CharacterWhereInput[] = words.length
    ? [
        {
          OR: words.flatMap((word) => [
            { personality: { contains: word } },
            { backstory: { contains: word } },
            { genre: { contains: word } },
            { title: { contains: word } },
            { role: { contains: word } },
          ]),
        },
      ]
    : []
  const tiers: Prisma.CharacterWhereInput[][] = words.length
    ? [
        [...base, ...matching, ...preferred],
        [...base, ...matching],
      ]
    : [[...base, ...preferred], base]
  const dealt: Dealt[] = []
  for (const tier of tiers) {
    if (dealt.length >= count) break
    const where: Prisma.CharacterWhereInput = {
      AND: [
        ...tier,
        ...(dealt.length
          ? [{ id: { notIn: dealt.map((row) => row.id) } }]
          : []),
      ],
    }
    const total = await prisma.character.count({ where })
    if (!total) continue
    const window = 40
    const skip =
      total > window ? Math.floor(random() * (total - window + 1)) : 0
    const rows = await prisma.character.findMany({
      where,
      select: dealtSelect,
      orderBy: { id: 'asc' },
      skip,
      take: window,
    })
    for (const row of shuffled(rows, random)) {
      if (dealt.length >= count) break
      if (mode === 'standard' && row.isMature) continue
      dealt.push({ id: row.id, name: row.name, imagePath: row.imagePath })
    }
  }
  return dealt
}

/** Places and vibes from the World's SETTING and MOOD facets. */
export async function scenePools(
  auth: ChatAuth,
  mode: ChatCompanionMode,
): Promise<{ locations: ScenePoolItem[]; vibes: ScenePoolItem[] }> {
  const includeMature = mode === 'mature' && viewerShowsMature(auth.user)
  const load = async (taxonomy: 'SETTING' | 'MOOD') => {
    try {
      const rows = await loadFacetCatalogEntries({
        taxonomies: [taxonomy],
        randomizableOnly: true,
        includeMature,
        userId: auth.user.id,
        isAdmin: auth.isAdmin,
        take: 200,
      })
      return rows.filter((row) => includeMature || !row.isMature)
    } catch {
      return []
    }
  }
  const [locations, vibes] = await Promise.all([load('SETTING'), load('MOOD')])
  return { locations, vibes }
}

export type EncounterResult =
  | { ok: true; threadId: number; name: string }
  | { ok: false; reason: 'met-everyone' | 'busy' }

async function createThread(
  data: Prisma.ChatThreadUncheckedCreateInput,
): Promise<{
  id: number
  userId: number
  partnerKey: string
  botId: number | null
  characterId: number | null
} | null> {
  try {
    return await prisma.chatThread.create({ data })
  } catch (error) {
    if ((error as { code?: string } | null)?.code === 'P2002') return null
    throw error
  }
}

/** Passes on an encounter (hides it from the list) unless it was kept. */
export async function passEncounter(auth: ChatAuth, threadId: number) {
  if (!Number.isSafeInteger(threadId) || threadId <= 0) return
  await prisma.chatThread.updateMany({
    where: {
      id: threadId,
      userId: auth.user.id,
      isFavorite: false,
      origin: { not: 'DIRECT' },
      passedAt: null,
    },
    data: { passedAt: new Date() },
  })
}

/** Deals a chance encounter or a crossover and asks the partner to speak
 * first. */
export async function startEncounter(
  auth: ChatAuth,
  kind: EncounterKind,
  mode: ChatCompanionMode,
  random: () => number = Math.random,
): Promise<EncounterResult> {
  const needed = kind === 'crossover' ? 2 : 1
  const dealt = await dealUnmetCharacters(auth, mode, needed, { random })
  if (dealt.length < needed) return { ok: false, reason: 'met-everyone' }
  const [host, guest] = dealt as [Dealt, Dealt | undefined]
  const scene: ChatScene = {
    ...dealScene(await scenePools(auth, mode), kind, random),
    host:
      kind === 'crossover'
        ? {
            key: partnerKey('CHARACTER', host.id),
            id: host.id,
            name: host.name,
            imagePath: host.imagePath,
          }
        : null,
    guest:
      kind === 'crossover' && guest
        ? {
            key: partnerKey('CHARACTER', guest.id),
            id: guest.id,
            name: guest.name,
            imagePath: guest.imagePath,
          }
        : null,
  }
  const thread = await createThread({
    userId: auth.user.id,
    partnerKey:
      kind === 'crossover' && guest
        ? crossoverKey(host.id, guest.id)
        : partnerKey('CHARACTER', host.id),
    partnerKind: 'CHARACTER',
    characterId: host.id,
    origin: kind === 'crossover' ? 'CROSSOVER' : 'CHANCE_ENCOUNTER',
    scene: serializeScene(scene),
    lastMessageAt: new Date(),
  })
  if (!thread) return { ok: false, reason: 'busy' }
  const partner = await loadChatPartner(auth, 'CHARACTER', host.id)
  if (partner)
    await queueOpener(auth, thread, partner.system, {
      host: host.name,
      guest: guest?.name ?? null,
    })
  return {
    ok: true,
    threadId: thread.id,
    name: guest ? host.name + ' & ' + guest.name : host.name,
  }
}

export type WalkIn = { threadId: number; name: string }

/**
 * Someone new walks into a conversation. `topic` is the subject a reply
 * flagged (automatic drift) or null when the viewer asked for it. The new
 * Character matches the current partner's rating, gets the end of the
 * conversation as a handoff, keeps drifting and texts first. The old chat
 * gets a note that links to the new one.
 */
export async function walkIn(
  auth: ChatAuth,
  thread: {
    id: number
    origin: string
    scene: string | null
    drift: boolean
    driftPending: string | null
  },
  from: { name: string; isMature: boolean },
  topic: string | null,
): Promise<WalkIn | null> {
  if (thread.origin === 'CROSSOVER') return null
  const automatic = topic !== null
  if (automatic) {
    const claimed = await prisma.chatThread.updateMany({
      where: { id: thread.id, driftPending: topic },
      data: { driftPending: null },
    })
    if (claimed.count !== 1 || !thread.drift) return null
    const lastDrift = await prisma.chatMessage.findFirst({
      where: { threadId: thread.id, sender: 'SYSTEM', kind: CHAT_DRIFT_KIND },
      orderBy: { id: 'desc' },
      select: { id: true },
    })
    const said = await prisma.chatMessage.count({
      where: {
        threadId: thread.id,
        sender: 'USER',
        kind: 'TEXT',
        ...(lastDrift ? { id: { gt: lastDrift.id } } : {}),
      },
    })
    if (!driftAllowed(said)) return null
  }
  const mode: ChatCompanionMode = from.isMature ? 'mature' : 'standard'
  const words = topic ? topicWords(topic) : []
  let dealt = await dealUnmetCharacters(auth, mode, 1, { words })
  if (!dealt.length && words.length)
    dealt = await dealUnmetCharacters(auth, mode, 1)
  const newcomer = dealt[0]
  if (!newcomer) return null
  const viewer = auth.user.username?.trim() || 'You'
  const recent = await prisma.chatMessage.findMany({
    where: {
      threadId: thread.id,
      sender: { in: ['USER', 'PARTNER'] },
      kind: 'TEXT',
    },
    orderBy: { id: 'desc' },
    take: 4,
    select: { sender: true, content: true },
  })
  const lines = recent
    .reverse()
    .map(
      (row) =>
        (row.sender === 'USER' ? viewer : from.name) +
        ': ' +
        withoutServiceDetails(row.content),
    )
  const old = parseScene(thread.scene)
  const fresh = dealScene(await scenePools(auth, mode), 'chance')
  const scene: ChatScene = {
    location: old?.location ?? fresh.location,
    vibe: old?.vibe ?? fresh.vibe,
    hook: '',
    host: null,
    guest: null,
    handoff: {
      fromName: from.name,
      fromThreadId: thread.id,
      topic: topic ?? '',
      lines,
    },
  }
  const created = await createThread({
    userId: auth.user.id,
    partnerKey: partnerKey('CHARACTER', newcomer.id),
    partnerKind: 'CHARACTER',
    characterId: newcomer.id,
    origin: 'DRIFT',
    drift: true,
    scene: serializeScene(scene),
    lastMessageAt: new Date(),
  })
  if (!created) return null
  await prisma.chatMessage.create({
    data: {
      threadId: thread.id,
      sender: 'SYSTEM',
      kind: CHAT_DRIFT_KIND,
      content: walkInLine(newcomer.name, from.name),
      status: 'DONE',
      linkThreadId: created.id,
    },
  })
  const partner = await loadChatPartner(auth, 'CHARACTER', newcomer.id)
  if (partner)
    await queueOpener(auth, created, partner.system, { host: newcomer.name })
  return { threadId: created.id, name: newcomer.name }
}
