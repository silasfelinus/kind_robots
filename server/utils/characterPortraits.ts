// /server/utils/characterPortraits.ts
//
// Gives the site owner's Characters the portrait they are missing. One that
// their game already has is connected; for anyone else Krea 2 is asked to draw
// one through the owner's own art queue, up to three times.
//
// Safe to run any number of times. Only a Character without a picture is ever
// touched, and a portrait somebody took off again is not drawn twice.
import prisma from './prisma'
import { enqueueArtForUser } from './artEnqueueForUser'
import {
  ART_REQUEST_KEY_REUSABLE_STATUSES,
  artRequestKeyFingerprint,
} from './artRequestKey'
import {
  buildEntityArtPrompt,
  getEntityArtFieldConfig,
  type EntityArtMetadata,
} from './entityArt'
import { resolveCouchAlienArtEntries } from './spaceCouchAlienArt'
import {
  CHARACTER_PORTRAITS_HELD,
  FOUND_PORTRAITS,
  PORTRAITS_BY_HAND_BEFORE,
  PORTRAITS_TO_LOOK_AT,
} from '~/utils/characterPortraits'
import { ecotoneReviewedArtKey } from '~/utils/ecotone/reviewHold'
import { CHARACTER_PLACEHOLDER } from '~/utils/characterFields'
import type { FoundPortrait } from '~/utils/gameCastPortraits'

const SITE_OWNER = 1
const PORTRAIT_TRIES = 3
/** Ahead of the ordinary backlog, behind the films. */
const PORTRAIT_PRIORITY = 105
const PORTRAITS_AT_ONCE = 20
/** Time for whoever makes a character to pick a picture themselves. */
const SETTLING_MS = 60 * 60_000
const TEND_EVERY_MS = 10 * 60_000
const PORTRAIT_FIELD = 'imagePath'

const WITHOUT_PORTRAIT = {
  userId: SITE_OWNER,
  isActive: true,
  artImageId: null,
  // The editor saves its stand-in picture with a character that has none.
  OR: [{ imagePath: null }, { imagePath: { in: ['', CHARACTER_PLACEHOLDER] } }],
}

/** Whose turn it is to be drawn without anyone asking. */
export function drawsItself(
  character: { slug: string | null; isPublic: boolean; createdAt: Date },
  now: Date,
): boolean {
  if (character.slug && CHARACTER_PORTRAITS_HELD.has(character.slug))
    return false
  if (now.getTime() - character.createdAt.getTime() < SETTLING_MS) return false
  return !character.isPublic || character.createdAt >= PORTRAITS_BY_HAND_BEFORE
}

async function givePortrait(
  character: { id: number; isPublic: boolean; isMature: boolean },
  found: FoundPortrait,
): Promise<boolean> {
  const where = { ...WITHOUT_PORTRAIT, id: character.id }
  if (found.imagePath !== undefined) {
    const { count } = await prisma.character.updateMany({
      where,
      data: { imagePath: found.imagePath },
    })
    return count > 0
  }
  const image = await prisma.artImage.findFirst({
    where: {
      id: found.artImageId,
      userId: SITE_OWNER,
      isActive: true,
      isMature: false,
    },
    select: { id: true, imagePath: true, isPublic: true },
  })
  if (!image) return false
  const shown = character.isPublic && !character.isMature
  const { count } = await prisma.character.updateMany({
    where,
    data: {
      artImageId: image.id,
      imagePath:
        (shown && image.imagePath) || `/api/art/images/${image.id}/file`,
    },
  })
  if (count && shown && !image.isPublic) {
    await prisma.artImage.update({
      where: { id: image.id },
      data: { isPublic: true },
    })
  }
  return count > 0
}

/** Connect every portrait that was looked at or that a game already has.
 * Returns how many were new. */
export async function connectCharacterPortraits(): Promise<number> {
  const characters = await prisma.character.findMany({
    where: WITHOUT_PORTRAIT,
    select: { id: true, slug: true, isPublic: true, isMature: true },
  })
  let connected = 0
  const waiting: typeof characters = []
  for (const character of characters) {
    if (character.slug && CHARACTER_PORTRAITS_HELD.has(character.slug)) {
      const reviewed =
        character.slug === 'ecotone-mara'
          ? ecotoneReviewedArtKey('companions/mara')
          : null
      if (
        reviewed &&
        (await givePortrait(character, {
          imagePath: `/ecotone/styles/krea2/${reviewed}.webp`,
        }))
      )
        connected += 1
      continue
    }
    const artImageId = character.slug && FOUND_PORTRAITS[character.slug]
    if (artImageId && (await givePortrait(character, { artImageId })))
      connected += 1
    else waiting.push(character)
  }
  const appearances = waiting.length
    ? await prisma.gameAppearance.findMany({
        where: {
          entityType: 'character',
          entityId: { in: waiting.map((character) => character.id) },
          gameEntityKey: { not: null },
        },
        orderBy: { id: 'asc' },
        select: { entityId: true, gameKey: true, gameEntityKey: true },
      })
    : []
  if (!appearances.length) return connected
  // The casts read every game's writing: loaded only when somebody needs it.
  const { gameCastPortrait } = await import('~/utils/gameCastPortraits')
  const aliens = new Map(await resolveCouchAlienArtEntries())
  for (const character of waiting) {
    for (const { entityId, gameKey, gameEntityKey } of appearances) {
      if (entityId !== character.id || !gameEntityKey) continue
      const alien =
        gameKey === 'game-of-captains' && aliens.get(`aliens/${gameEntityKey}`)
      const found = alien
        ? { artImageId: alien }
        : gameCastPortrait(gameKey, gameEntityKey)
      if (!found || !(await givePortrait(character, found))) continue
      connected += 1
      break
    }
  }
  return connected
}

async function showPortraitsToLookAt(): Promise<void> {
  await prisma.artImage.updateMany({
    where: {
      id: { in: Object.values(PORTRAITS_TO_LOOK_AT) },
      userId: SITE_OWNER,
      isMature: false,
      isPublic: false,
    },
    data: { isPublic: true },
  })
}

type Sitter = NonNullable<
  Awaited<ReturnType<typeof prisma.character.findFirst>>
>

/** Which try is next, or null while one is under way, done or given up. */
async function nextTry(characterId: number): Promise<number | null> {
  for (let attempt = 1; attempt <= PORTRAIT_TRIES; attempt += 1) {
    const job = await prisma.artJob.findFirst({
      where: {
        userId: SITE_OWNER,
        attemptFingerprint: artRequestKeyFingerprint(
          portraitKey(characterId, attempt),
        ),
      },
      orderBy: { id: 'desc' },
      select: { status: true },
    })
    if (!job) return attempt
    if (
      job.status === 'CANCELLED' ||
      (ART_REQUEST_KEY_REUSABLE_STATUSES as readonly string[]).includes(
        job.status,
      )
    )
      return null
  }
  return null
}

const portraitKey = (characterId: number, attempt: number) =>
  `character-portrait:${characterId}:${attempt}`

const BACKSTORY_LEAD = 240

/** What to draw, or null when nothing says what the character looks like. */
export function characterPortraitPrompt(character: Sitter): string | null {
  const [lead] = character.backstory?.trim().split(/(?<=[.!?])\s/) ?? []
  const looks =
    character.artPrompt?.trim() ||
    [
      [character.species, character.class].filter(Boolean).join(', '),
      character.presentation,
    ]
      .filter((part): part is string => Boolean(part?.trim()))
      .join('. ') ||
    lead?.slice(0, BACKSTORY_LEAD)
  if (!looks) return null
  return buildEntityArtPrompt(looks, {
    entityType: 'character',
    field: PORTRAIT_FIELD,
    record: character,
  })
}

async function drawPortrait(character: Sitter): Promise<boolean> {
  const promptString = characterPortraitPrompt(character)
  const attempt = promptString && (await nextTry(character.id))
  if (!attempt) return false
  const { width, height } = getEntityArtFieldConfig('character', PORTRAIT_FIELD)
  // The finished job hangs the picture up itself (applyEntityArtCompletion)
  // and keeps it as private or mature as the Character is.
  const entityArt: EntityArtMetadata = {
    entityType: 'character',
    entityId: character.id,
    field: PORTRAIT_FIELD,
    preserveOriginal: true,
    mode: 'recreate',
  }
  await enqueueArtForUser(
    SITE_OWNER,
    {
      engine: 'krea2',
      promptString,
      width,
      height,
      isPublic: character.isPublic,
      isMature: character.isMature,
      designer: character.designer || 'Character portraits',
      priority: PORTRAIT_PRIORITY,
      requestKey: portraitKey(character.id, attempt),
    },
    { entityArt },
  )
  return true
}

let tending: Promise<void> | null = null
let tendedAt = 0

/** Connect what exists and queue what does not. Never throws. */
export function tendCharacterPortraits(now = new Date()): Promise<void> {
  // One round at a time, so no portrait is queued twice.
  tending ??= tendPortraits(now)
    .catch((error: unknown) => {
      console.warn('[characters] portraits:', error)
    })
    .finally(() => {
      tending = null
    })
  return tending
}

async function tendPortraits(now: Date): Promise<void> {
  tendedAt = now.getTime()
  await showPortraitsToLookAt()
  const connected = await connectCharacterPortraits()
  if (connected) console.log(`[characters] connected ${connected} portraits`)
  // Dream Studio brings its own picture, and only to a character without one.
  const inTheStudio = await prisma.dailyDreamOutput.findMany({
    where: {
      entityType: 'character',
      entityId: { not: null },
      status: 'RENDERING',
    },
    select: { entityId: true },
  })
  const missing = await prisma.character.findMany({
    where: {
      ...WITHOUT_PORTRAIT,
      id: { notIn: inTheStudio.flatMap(({ entityId }) => entityId ?? []) },
    },
    orderBy: { id: 'asc' },
  })
  let asked = 0
  for (const character of missing) {
    if (asked >= PORTRAITS_AT_ONCE) break
    if (!drawsItself(character, now)) continue
    try {
      if (await drawPortrait(character)) asked += 1
    } catch (error) {
      console.warn(`[characters] portrait of ${character.id}:`, error)
    }
  }
  if (asked) console.log(`[characters] asked for ${asked} portraits`)
}

/** From the home computer's polls: reaches characters made since. */
export async function tendCharacterPortraitsSometimes(
  now: Date,
): Promise<void> {
  if (now.getTime() - tendedAt < TEND_EVERY_MS) return
  await tendCharacterPortraits(now)
}
