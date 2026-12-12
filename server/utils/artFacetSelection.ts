// /server/utils/artFacetSelection.ts
import { createError } from 'h3'
import { loadFacetCatalogEntries } from './facetCatalog'
import prisma from './prisma'
import { userIsAdmin } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { verifyStoredFixedFacets } from '~/utils/artReferenceClaim'
import {
  composeArtPromptWithFacets,
  artReferenceVisibility,
  type ArtReferenceVisibility,
  type ArtFacetPromptEntry,
} from '~/utils/artFacetPrompt'

export type ArtFacetSnapshot = ArtFacetPromptEntry & {
  slug: string | null
  imagePath: string | null
  isPublic?: boolean
  isMature?: boolean
}

type JsonRecord = Record<string, unknown>

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonRecord)
    : {}
}

export function normalizeArtFacetIds(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  return [
    ...new Set(
      value.map(Number).filter((id) => Number.isInteger(id) && id > 0),
    ),
  ].slice(0, 50)
}

export function readArtFacetSnapshots(payload: unknown): ArtFacetSnapshot[] {
  const facets = asRecord(payload).facets
  if (!Array.isArray(facets)) return []
  return facets
    .map((value) => asRecord(value))
    .filter(
      (value) => Number.isInteger(Number(value.id)) && Number(value.id) > 0,
    )
    .map((value) => ({
      id: Number(value.id),
      title: String(value.title || '').trim(),
      slug: typeof value.slug === 'string' ? value.slug : null,
      taxonomy: String(value.taxonomy || 'OTHER'),
      canonicalValue:
        typeof value.canonicalValue === 'string' ? value.canonicalValue : null,
      artPrompt: typeof value.artPrompt === 'string' ? value.artPrompt : null,
      compactArtPrompt:
        typeof value.compactArtPrompt === 'string'
          ? value.compactArtPrompt
          : null,
      isPublic:
        typeof value.isPublic === 'boolean' ? value.isPublic : undefined,
      isMature:
        typeof value.isMature === 'boolean' ? value.isMature : undefined,
      imagePath: typeof value.imagePath === 'string' ? value.imagePath : null,
      cardPath: typeof value.cardPath === 'string' ? value.cardPath : null,
      heroPath: typeof value.heroPath === 'string' ? value.heroPath : null,
    }))
}

export function readArtFacetIds(payload: unknown): number[] {
  return normalizeArtFacetIds(
    readArtFacetSnapshots(payload).map((facet) => facet.id),
  )
}

export async function resolveArtFacetSelection(options: {
  facetIds: unknown
  userId: number
  isAdmin?: boolean
  includeMature?: boolean
}): Promise<ArtFacetSnapshot[]> {
  const facetIds = normalizeArtFacetIds(options.facetIds)
  if (!facetIds.length) return []

  // The output belongs to this account, not to the admin/relay editing it.
  const owner = await prisma.user.findUnique({
    where: { id: options.userId },
    select: {
      id: true,
      isActive: true,
      Role: true,
      showMature: true,
      UserRoles: { select: { role: true } },
    },
  })
  if (!owner?.isActive)
    throw createError({
      statusCode: 403,
      message: 'ArtJob owner is unavailable.',
    })
  const entries = await loadFacetCatalogEntries({
    facetIds,
    userId: owner.id,
    isAdmin: userIsAdmin(owner),
    includeMature: Boolean(options.includeMature) && viewerShowsMature(owner),
    includeInactive: false,
  })
  const byId = new Map(entries.map((entry) => [entry.id, entry]))
  const missing = facetIds.filter((id) => !byId.has(id))
  if (missing.length) {
    throw createError({
      statusCode: 400,
      message: `One or more selected Facets are unavailable: ${missing.join(', ')}.`,
    })
  }

  return facetIds.map((id) => {
    const entry = byId.get(id)!
    return {
      id: entry.id,
      title: entry.title,
      slug: entry.slug,
      taxonomy: entry.taxonomy,
      canonicalValue: entry.canonicalValue,
      artPrompt: entry.artPrompt,
      compactArtPrompt: entry.compactArtPrompt ?? null,
      isPublic: entry.isPublic === true,
      isMature: entry.isMature === true,
      imagePath:
        entry.isPublic === true && entry.isMature !== true
          ? entry.imagePath
          : null,
    }
  })
}

export function applyArtFacetsToPayload(
  payload: Record<string, unknown>,
  basePromptString: string,
  facets: readonly ArtFacetSnapshot[],
  referenceBudget?: number,
): string {
  const basePrompt = String(basePromptString || '')
    .replace(/\s+/g, ' ')
    .trim()
  const promptString = composeArtPromptWithFacets(
    basePrompt,
    facets,
    referenceBudget,
  )
  if (referenceBudget !== undefined)
    payload.facetReferenceBudget = referenceBudget
  payload.basePromptString = basePrompt
  payload.promptString = promptString
  payload.facets = facets.map((facet) => ({ ...facet }))
  return promptString
}

export async function updateArtJobFacetSelection(options: {
  payload: JsonRecord
  facetIds: unknown
  basePromptString: string
  userId: number
  isAdmin?: boolean
  includeMature?: boolean
}): Promise<{ facets: ArtFacetSnapshot[]; promptString: string }> {
  const facets = await resolveArtFacetSelection(options)
  const promptString = applyArtFacetsToPayload(
    options.payload,
    options.basePromptString,
    facets,
    storedArtFacetBudget(options.payload),
  )
  return { facets, promptString }
}

/** Never expand a previously stored compact budget during a queue edit. */
export function storedArtFacetBudget(payload: JsonRecord): number | undefined {
  const budget = payload.facetReferenceBudget
  return typeof budget === 'number' &&
    Number.isInteger(budget) &&
    budget >= 0 &&
    budget <= 480
    ? budget
    : undefined
}

/** Keep original restrictions for previously composed reference clauses that
 * may still be present in the base prompt even if the editor removes a chip. */
export function enforceArtReferenceVisibility(
  payload: JsonRecord,
  facets: readonly ArtFacetSnapshot[],
  original?: JsonRecord,
) {
  const prior = original ?? payload
  const random = asRecord(asRecord(prior.randomReferenceProvenance).selections)
  const priorFacets = readArtFacetSnapshots(prior)
  const references: ArtReferenceVisibility[] = [
    ...facets,
    ...priorFacets,
    ...Object.values(random).map((pick) => asRecord(pick)),
  ]
  payload.save = {
    ...asRecord(payload.save),
    ...artReferenceVisibility(asRecord(payload.save), references),
  }
}

/** Recheck fixed selected Facets at the same boundary as random references.
 * No relay privileges and no replacement of the persisted prompt. */
export async function revalidateArtFixedJobFacets(
  payload: JsonRecord,
  userId: number | null,
): Promise<void> {
  const snapshots = readArtFacetSnapshots(payload)
  if (!snapshots.length) return
  const invalid = (): never => {
    throw createError({
      statusCode: 400,
      message: 'Selected Facet changed or is unavailable. Rebuild the request.',
    })
  }
  if (userId == null) invalid()
  const current = await resolveArtFacetSelection({
    facetIds: snapshots.map((facet) => facet.id),
    userId: userId!,
    includeMature: true,
  })
  const verified = verifyStoredFixedFacets(snapshots, current, invalid)
  enforceArtReferenceVisibility(payload, verified)
}
