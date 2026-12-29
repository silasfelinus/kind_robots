// server/utils/chatFriendEncounterService.ts
//
// Serendipity's fuller chance encounters. A chance encounter deals the
// viewer a Character they have not met into a scene drawn from World
// resources (a SETTING facet for the place, a MOOD facet for the vibe, and a
// hook), and the Character texts first. Crossover deals two strangers into
// one scene with the viewer as the third voice.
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
  crossoverKey,
  dealScene,
  parseScene,
  serializeScene,
  type ChatScene,
  type EncounterKind,
  type ScenePoolItem,
} from '@/utils/chatFriendEncounter'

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
 * with art and a written personality. */
export async function dealUnmetCharacters(
  auth: ChatAuth,
  mode: ChatCompanionMode,
  count: number,
  options: {
    exclude?: ReadonlySet<number>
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
  const tiers = [[...base, ...preferred], base]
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
