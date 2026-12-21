import { createError, type H3Event } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { parseArtJobPayload } from '~/server/utils/artJobPayload'
import {
  meshShowcaseItem,
  isPublicMesh,
  type MeshShowcaseJob,
} from '~/server/utils/meshShowcase'
import {
  isCostumeSlot,
  readCostumeSelection,
  suggestCostumeSlot,
  type CostumeCandidate,
} from '~/utils/holodeck/costumeCatalog'
import source from './eidoverseCostumeSources.json'
import starter from './starterCostumeSources.json'

export async function requireCostumeAdmin(event: H3Event) {
  const auth = await requireAdminApiUser(event)
  if (auth.kind !== 'jwt' || auth.user.isGuest || auth.user.isRestricted)
    throw createError({
      statusCode: 403,
      message: 'Administrator session required.',
    })
  return auth
}

export function costumeCandidate(
  job: MeshShowcaseJob,
): CostumeCandidate | null {
  const item = meshShowcaseItem(job)
  if (!item?.catalog || !item.runtime) return null
  const payload = parseArtJobPayload(job.payload)
  return {
    id: item.jobId,
    title: item.catalog.title,
    runtimeSha256: item.runtime.sha256,
    triangles: item.runtime.triangles,
    bytes: item.runtime.bytes,
    previewable: isPublicMesh(item) && item.runtime.bytes <= 16 * 1024 * 1024,
    isMature: item.isMature,
    suggestedSlot: suggestCostumeSlot(item.catalog.title),
    selection: readCostumeSelection(
      payload.costumeSelection,
      item.runtime.sha256,
    ),
  }
}

export const eidoverseCostumeSources = {
  repository: source.repository,
  treeSha: source.treeSha,
  entries: source.entries.map((entry) => ({
    ...entry,
    suggestedSlot:
      entry.kind === 'glb'
        ? suggestCostumeSlot(entry.path.split('/').at(-1) || '')
        : null,
  })),
}

// Metadata-only view of the CC0 starter pack, not runtime admission.
export const starterCostumeSources = {
  ...starter,
  entries: starter.entries.map((entry) => ({
    ...entry,
    suggestedSlot: isCostumeSlot(entry.suggestedSlot)
      ? entry.suggestedSlot
      : null,
  })),
}
