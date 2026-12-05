// /server/utils/artSlots.ts
//
// Art slots: every render made for one place an image is used, kept side by side
// as candidates, with one chosen by an admin. Schema and rationale:
// prisma/art-slots.prisma. Silas, 2026-11-11 PT: "support having multiple art
// sources for art ... manageable from a back end, so that the admin interfaces
// can choose a better choice. If the art is actually duplicated (same seed),
// they can be deleted."
//
// "Duplicated" is decided by renderFingerprint: same normalized prompt, negative
// prompt, seed, checkpoint, sampler, steps and cfg is the same picture. A render
// with no seed has no fingerprint and is never removed automatically. Removal is
// recycleArtImage (isActive=false), so the Recycle Bin can restore it.
import { createError } from 'h3'
import prisma from './prisma'
import { recycleArtImage, type RecycleBinActor } from './artRecycleBin'
import { galleryThumbnailUrl } from './artGalleryArchiveMedia'
import { renderableArtPath } from '../../utils/artImageSrc'
import { ADVERT_SLOT_PREFIX } from '../../utils/adverts/posters'
import {
  ART_CHOICES_PAGE_MAX,
  ART_REVIEW_PAGE_MAX,
  badRequestError,
  choosableCandidates,
  planDuplicates,
  renderFingerprint,
  slotChoice,
  slotNeedsReview,
  slotReviewState,
  type ArtCandidateVerdict,
  type CandidateInput,
  type ChoiceCandidate,
  type ReviewCandidate,
} from './artSlotRules'

export * from './artSlotRules'

// ---------------------------------------------------------------- database

const RENDER_SELECT = {
  id: true,
  seed: true,
  promptString: true,
  negativePrompt: true,
  checkpoint: true,
  sampler: true,
  steps: true,
  cfg: true,
} as const

export async function registerCandidates(
  inputs: CandidateInput[],
  actorId: number,
) {
  const imageIds = [...new Set(inputs.map((i) => i.artImageId))]
  const images = await prisma.artImage.findMany({
    where: { id: { in: imageIds } },
    select: RENDER_SELECT,
  })
  const imageById = new Map(images.map((image) => [image.id, image]))

  const keys = [...new Set(inputs.map((i) => i.slotKey))]
  const existing = await prisma.artSlot.findMany({
    where: { slotKey: { in: keys } },
  })
  const slotByKey = new Map(existing.map((slot) => [slot.slotKey, slot]))
  for (const input of inputs) {
    if (slotByKey.has(input.slotKey)) continue
    const slot = await prisma.artSlot.upsert({
      where: { slotKey: input.slotKey },
      create: {
        slotKey: input.slotKey,
        projectSlug: input.projectSlug ?? null,
        label: input.label ?? null,
      },
      update: {},
    })
    slotByKey.set(input.slotKey, slot)
  }

  const results = []
  for (const input of inputs) {
    const slot = slotByKey.get(input.slotKey)!
    const image = imageById.get(input.artImageId)
    if (!image) {
      results.push({
        slotKey: input.slotKey,
        artImageId: input.artImageId,
        status: 'missing-image',
      })
      continue
    }
    const fingerprint = renderFingerprint(image)
    const before = await prisma.artCandidate.findUnique({
      where: {
        slotId_artImageId: { slotId: slot.id, artImageId: input.artImageId },
      },
    })
    const candidate = await prisma.artCandidate.upsert({
      where: {
        slotId_artImageId: { slotId: slot.id, artImageId: input.artImageId },
      },
      create: {
        slotId: slot.id,
        artImageId: input.artImageId,
        artJobId: input.artJobId ?? null,
        source: input.source ?? 'manual',
        sourceRef: input.sourceRef ?? null,
        seed: image.seed,
        checkpoint: image.checkpoint,
        renderFingerprint: fingerprint,
      },
      update: {
        artJobId: before?.artJobId ?? input.artJobId ?? null,
        renderFingerprint: fingerprint,
      },
    })
    if (input.selectIfEmpty && !slot.selectedArtImageId) {
      const updated = await prisma.artSlot.update({
        where: { id: slot.id },
        data: {
          selectedArtImageId: input.artImageId,
          selectedAt: new Date(),
          selectedBy: actorId,
        },
      })
      slotByKey.set(input.slotKey, updated)
    }
    results.push({
      slotKey: input.slotKey,
      slotId: slot.id,
      artImageId: input.artImageId,
      candidateId: candidate.id,
      status: before ? 'exists' : 'created',
      renderFingerprint: fingerprint,
    })
  }
  return results
}

/**
 * `approve` is a person's choice on the Art Slots page, in Review or Browse:
 * choosing a render and approving it are one decision, so it also marks the
 * candidate liked. That is the visual approval Space Couch asks for before a
 * chosen render replaces a shipped one, and what Conductor waits for before it
 * delivers a choice into a game. The slot's earlier choice stops being liked,
 * so a slot has one liked render: the person's current choice. A machine
 * choice never passes it.
 */
export async function selectCandidate(
  slotId: number,
  artImageId: number,
  actorId: number,
  approve = false,
) {
  const candidate = await prisma.artCandidate.findUnique({
    where: { slotId_artImageId: { slotId, artImageId } },
  })
  if (!candidate)
    throw createError({
      statusCode: 404,
      message: `ArtImage ${artImageId} is not a candidate for slot ${slotId}.`,
    })
  if (candidate.verdict === 'duplicate')
    badRequestError(
      'That candidate was removed as a duplicate; restore it from the Recycle Bin first.',
    )
  return prisma.$transaction(async (tx) => {
    if (approve) {
      await tx.artCandidate.updateMany({
        where: { slotId, verdict: 'liked', NOT: { id: candidate.id } },
        data: { verdict: 'none' },
      })
      await tx.artCandidate.update({
        where: { id: candidate.id },
        data: { verdict: 'liked' },
      })
    }
    return tx.artSlot.update({
      where: { id: slotId },
      data: {
        selectedArtImageId: artImageId,
        selectedAt: new Date(),
        selectedBy: actorId,
      },
    })
  })
}

export async function setCandidateVerdict(
  candidateId: number,
  verdict: ArtCandidateVerdict,
  note: string | null | undefined,
) {
  const candidate = await prisma.artCandidate.findUnique({
    where: { id: candidateId },
  })
  if (!candidate)
    throw createError({ statusCode: 404, message: 'No such candidate.' })
  return prisma.artCandidate.update({
    where: { id: candidateId },
    data: {
      verdict,
      ...(note !== undefined
        ? { note: note ? String(note).slice(0, 500) : null }
        : {}),
    },
  })
}

type CandidateRow = {
  id: number
  artImageId: number
  artJobId: number | null
  source: string
  sourceRef: string | null
  seed: number | null
  checkpoint: string | null
  renderFingerprint: string | null
  verdict: string
  note: string | null
  createdAt: Date
}

type CandidateImage = {
  isActive: boolean | null
  isMature: boolean | null
  imagePath: string | null
}

function candidateView(c: CandidateRow, image: CandidateImage | undefined) {
  return {
    id: c.id,
    artImageId: c.artImageId,
    artJobId: c.artJobId,
    source: c.source,
    sourceRef: c.sourceRef,
    seed: c.seed,
    checkpoint: c.checkpoint,
    renderFingerprint: c.renderFingerprint,
    verdict: c.verdict,
    note: c.note,
    createdAt: c.createdAt,
    isActive: image ? image.isActive !== false : false,
    isMature: image?.isMature === true,
    thumbnailUrl: image ? galleryThumbnailUrl(c.artImageId) : null,
    imageUrl: image ? renderableArtPath(image.imagePath) || null : null,
  }
}

export type SlotQuery = {
  projectSlug?: string | null
  prefix?: string | null
  multipleOnly?: boolean
  page?: number
  pageSize?: number
}

export async function listSlots(query: SlotQuery) {
  const pageSize = Math.min(Math.max(query.pageSize ?? 24, 1), 100)
  const page = Math.max(query.page ?? 1, 1)
  const where = {
    ...(query.projectSlug ? { projectSlug: query.projectSlug } : {}),
    ...(query.prefix ? { slotKey: { startsWith: query.prefix } } : {}),
  }
  let slotIds: number[] | null = null
  if (query.multipleOnly) {
    const grouped = await prisma.artCandidate.groupBy({
      by: ['slotId'],
      where: { verdict: { not: 'duplicate' }, Slot: where },
      _count: { _all: true },
    })
    slotIds = grouped.filter((g) => g._count._all > 1).map((g) => g.slotId)
  }
  const filter = slotIds ? { ...where, id: { in: slotIds } } : where
  const [totalCount, slots] = await Promise.all([
    prisma.artSlot.count({ where: filter }),
    prisma.artSlot.findMany({
      where: filter,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { Candidates: { orderBy: { artImageId: 'asc' } } },
    }),
  ])
  const imageIds = [
    ...new Set(slots.flatMap((s) => s.Candidates.map((c) => c.artImageId))),
  ]
  const images = await prisma.artImage.findMany({
    where: { id: { in: imageIds } },
    select: { id: true, isActive: true, isMature: true, imagePath: true },
  })
  const imageById = new Map(images.map((image) => [image.id, image]))
  return {
    totalCount,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(totalCount / pageSize)),
    slots: slots.map((slot) => ({
      id: slot.id,
      slotKey: slot.slotKey,
      projectSlug: slot.projectSlug,
      label: slot.label,
      selectedArtImageId: slot.selectedArtImageId,
      selectedAt: slot.selectedAt,
      updatedAt: slot.updatedAt,
      candidates: slot.Candidates.map((c) =>
        candidateView(c, imageById.get(c.artImageId)),
      ),
    })),
  }
}

export type ReviewQuery = {
  projectSlug?: string | null
  prefix?: string | null
  /** The last slot key already shown; the next page starts after it. */
  after?: string | null
  limit?: number
}

/**
 * The slots that still need a person to choose (artSlotRules slotReviewState),
 * a page at a time in slot-key order so renders of related art arrive together.
 * Only choosable candidates are returned. `counts` covers the query's scope;
 * `projects` covers every project, for the picker. Advert posters stay out:
 * Advert Studio chooses those, because its choice also publishes the image.
 */
export async function reviewQueue(query: ReviewQuery) {
  const limit = Math.min(Math.max(query.limit ?? 20, 1), ART_REVIEW_PAGE_MAX)
  const scope = {
    ...(query.projectSlug ? { projectSlug: query.projectSlug } : {}),
    ...(query.prefix ? { slotKey: { startsWith: query.prefix } } : {}),
  }
  const prefix = query.prefix?.toLowerCase() ?? ''
  const contested = await prisma.artCandidate.groupBy({
    by: ['slotId'],
    where: { verdict: { notIn: ['duplicate', 'rejected'] } },
    having: { slotId: { _count: { gt: 1 } } },
  })
  const contestedIds = contested.map((group) => group.slotId)
  const [slots, candidates, slotCount] = await Promise.all([
    prisma.artSlot.findMany({
      where: { id: { in: contestedIds } },
      select: {
        id: true,
        slotKey: true,
        projectSlug: true,
        label: true,
        selectedArtImageId: true,
        selectedAt: true,
      },
    }),
    prisma.artCandidate.findMany({
      where: { slotId: { in: contestedIds } },
      select: {
        slotId: true,
        artImageId: true,
        verdict: true,
        createdAt: true,
      },
    }),
    prisma.artSlot.count({
      where: {
        ...scope,
        NOT: { slotKey: { startsWith: ADVERT_SLOT_PREFIX } },
      },
    }),
  ])
  const activeImages = await prisma.artImage.findMany({
    where: {
      id: { in: [...new Set(candidates.map((c) => c.artImageId))] },
      NOT: { isActive: false },
    },
    select: { id: true },
  })
  const activeIds = new Set(activeImages.map((image) => image.id))
  const candidatesBySlot = new Map<number, ReviewCandidate[]>()
  for (const candidate of candidates) {
    const list = candidatesBySlot.get(candidate.slotId) ?? []
    list.push({ ...candidate, isActive: activeIds.has(candidate.artImageId) })
    candidatesBySlot.set(candidate.slotId, list)
  }

  const projectTotals = new Map<string, number>()
  const pending: Array<{ slot: (typeof slots)[number]; state: string }> = []
  let contestedInScope = 0
  for (const slot of slots) {
    if (slot.slotKey.startsWith(ADVERT_SLOT_PREFIX)) continue
    const state = slotReviewState(slot, candidatesBySlot.get(slot.id) ?? [])
    if (state === 'nothing-to-choose') continue
    const inScope =
      (!query.projectSlug || slot.projectSlug === query.projectSlug) &&
      (!prefix || slot.slotKey.toLowerCase().startsWith(prefix))
    if (inScope) contestedInScope += 1
    if (!slotNeedsReview(state)) continue
    const project = slot.projectSlug ?? ''
    projectTotals.set(project, (projectTotals.get(project) ?? 0) + 1)
    if (inScope) pending.push({ slot, state })
  }
  pending.sort((a, b) =>
    a.slot.slotKey < b.slot.slotKey
      ? -1
      : a.slot.slotKey > b.slot.slotKey
        ? 1
        : 0,
  )
  const after = query.after ?? ''
  const start = after
    ? pending.findIndex((entry) => entry.slot.slotKey > after)
    : 0
  const page = start < 0 ? [] : pending.slice(start, start + limit)
  const hasMore = start >= 0 && start + limit < pending.length

  const pageCandidates = await prisma.artCandidate.findMany({
    where: { slotId: { in: page.map((entry) => entry.slot.id) } },
    orderBy: { artImageId: 'asc' },
  })
  const images = await prisma.artImage.findMany({
    where: { id: { in: pageCandidates.map((c) => c.artImageId) } },
    select: { id: true, isActive: true, isMature: true, imagePath: true },
  })
  const imageById = new Map(images.map((image) => [image.id, image]))
  return {
    counts: {
      remaining: pending.length,
      chosen: contestedInScope - pending.length,
      nothingToChoose: Math.max(0, slotCount - contestedInScope),
    },
    projects: [...projectTotals]
      .map(([projectSlug, remaining]) => ({ projectSlug, remaining }))
      .sort(
        (a, b) =>
          b.remaining - a.remaining ||
          a.projectSlug.localeCompare(b.projectSlug),
      ),
    slots: page.map(({ slot, state }) => ({
      id: slot.id,
      slotKey: slot.slotKey,
      projectSlug: slot.projectSlug,
      label: slot.label,
      selectedArtImageId: slot.selectedArtImageId,
      selectedAt: slot.selectedAt,
      reviewState: state,
      candidates: choosableCandidates(
        pageCandidates
          .filter((c) => c.slotId === slot.id)
          .map((c) => candidateView(c, imageById.get(c.artImageId))),
      ),
    })),
    nextAfter: hasMore ? (page.at(-1)?.slot.slotKey ?? null) : null,
  }
}

export type ChoiceQuery = {
  projectSlug?: string | null
  /** The last slot key already read; the next page starts after it. */
  after?: string | null
  limit?: number
}

/**
 * Every slot with a chosen render, a page at a time in slot-key order, for
 * Conductor to deliver into the games (conductor scripts/sync_art_choices.py).
 * Advert posters stay out: Advert Studio delivers its own.
 */
export async function slotChoices(query: ChoiceQuery) {
  const limit = Math.min(Math.max(query.limit ?? 500, 1), ART_CHOICES_PAGE_MAX)
  const slots = await prisma.artSlot.findMany({
    where: {
      selectedArtImageId: { not: null },
      ...(query.projectSlug ? { projectSlug: query.projectSlug } : {}),
      AND: [
        { NOT: { slotKey: { startsWith: ADVERT_SLOT_PREFIX } } },
        ...(query.after ? [{ slotKey: { gt: query.after } }] : []),
      ],
    },
    orderBy: { slotKey: 'asc' },
    take: limit + 1,
    select: {
      id: true,
      slotKey: true,
      projectSlug: true,
      label: true,
      selectedArtImageId: true,
      selectedAt: true,
    },
  })
  const page = slots.slice(0, limit)
  const candidates = await prisma.artCandidate.findMany({
    where: { slotId: { in: page.map((slot) => slot.id) } },
    orderBy: { artImageId: 'asc' },
    select: {
      slotId: true,
      artImageId: true,
      artJobId: true,
      source: true,
      sourceRef: true,
      verdict: true,
      createdAt: true,
    },
  })
  const activeImages = await prisma.artImage.findMany({
    where: {
      id: { in: [...new Set(candidates.map((c) => c.artImageId))] },
      NOT: { isActive: false },
    },
    select: { id: true },
  })
  const activeIds = new Set(activeImages.map((image) => image.id))
  const candidatesBySlot = new Map<number, ChoiceCandidate[]>()
  for (const candidate of candidates) {
    const list = candidatesBySlot.get(candidate.slotId) ?? []
    list.push({ ...candidate, isActive: activeIds.has(candidate.artImageId) })
    candidatesBySlot.set(candidate.slotId, list)
  }
  return {
    slots: page.map((slot) =>
      slotChoice(
        { ...slot, selectedArtImageId: slot.selectedArtImageId! },
        candidatesBySlot.get(slot.id) ?? [],
      ),
    ),
    nextAfter: slots.length > limit ? (page.at(-1)?.slotKey ?? null) : null,
  }
}

export async function selectedArt(query: {
  projectSlug?: string | null
  prefix?: string | null
}) {
  if (!query.projectSlug && !query.prefix)
    badRequestError('projectSlug or prefix is required.')
  const slots = await prisma.artSlot.findMany({
    where: {
      selectedArtImageId: { not: null },
      ...(query.projectSlug ? { projectSlug: query.projectSlug } : {}),
      ...(query.prefix ? { slotKey: { startsWith: query.prefix } } : {}),
    },
    select: { slotKey: true, selectedArtImageId: true, selectedAt: true },
    orderBy: { slotKey: 'asc' },
  })
  return slots.map((s) => ({
    slotKey: s.slotKey,
    artImageId: s.selectedArtImageId!,
    selectedAt: s.selectedAt,
  }))
}

export async function dedupeSlots(options: {
  projectSlug?: string | null
  slotKeys?: string[]
  protectArtImageIds?: number[]
  apply: boolean
  actor: RecycleBinActor
}) {
  if (!options.projectSlug && !options.slotKeys?.length)
    badRequestError('projectSlug or slotKeys is required.')
  const slots = await prisma.artSlot.findMany({
    where: {
      ...(options.projectSlug ? { projectSlug: options.projectSlug } : {}),
      ...(options.slotKeys?.length
        ? { slotKey: { in: options.slotKeys } }
        : {}),
    },
    include: { Candidates: true },
  })
  const protectedIds = new Set(options.protectArtImageIds ?? [])
  const report = []
  let removed = 0
  for (const slot of slots) {
    const groups = planDuplicates(
      slot.Candidates,
      slot.selectedArtImageId,
      protectedIds,
    )
    if (!groups.length) continue
    if (options.apply) {
      for (const group of groups) {
        for (const artImageId of group.removeArtImageIds) {
          await recycleArtImage(artImageId, options.actor)
          await prisma.artCandidate.update({
            where: { slotId_artImageId: { slotId: slot.id, artImageId } },
            data: {
              verdict: 'duplicate',
              note: `Same render as ArtImage ${group.keepArtImageId}; moved to the Recycle Bin.`,
            },
          })
          removed += 1
        }
      }
    }
    report.push({ slotId: slot.id, slotKey: slot.slotKey, groups })
  }
  return { apply: options.apply, slots: report, removed }
}

/** Admins and server keys only: these routes curate everyone's art. */
export function assertCurator(auth: {
  isAdmin?: boolean
  isServerKey?: boolean
}) {
  if (!auth.isAdmin && !auth.isServerKey)
    throw createError({ statusCode: 403, message: 'Admin access required.' })
}
