import { CAPES_ADDITIONAL_REFILL_REVIEW } from '../capesRuntimeRefillArt'
import {
  CAPES_FRANCHISE_SAFE_REVIEW,
  CAPES_RUNTIME_REFILL_REVIEW,
} from '../capesProductionArt'
import { identityArtKey, reviewedIdentityArtwork } from './artSlots'
import type { SignaturePowerId } from './specialPowers'

export const IDENTITY_CONTEXTS = ['student', 'hero', 'villain'] as const

// Existing DONE and VERIFIED media receipts, not artistic approvals.
const candidates = new Map(
  [
    ...CAPES_ADDITIONAL_REFILL_REVIEW,
    ...CAPES_RUNTIME_REFILL_REVIEW,
    ...CAPES_FRANCHISE_SAFE_REVIEW,
  ]
    .filter((row) =>
      /^comet-city-academy\/identities\/[^/]+\/(student|hero|villain)$/.test(
        row.asset,
      ),
    )
    .map(
      (row) =>
        [
          row.asset.replace('comet-city-academy/', ''),
          { artJobId: row.artJobId, artImageId: row.artImageId },
        ] as const,
    ),
)

export function identityContextReceipt(key: string) {
  return candidates.get(key) ?? null
}

export function identityContextSlots(signature: SignaturePowerId) {
  return IDENTITY_CONTEXTS.map((form) => {
    const key = identityArtKey(signature, form)
    return {
      form,
      key,
      shipped: reviewedIdentityArtwork(key),
      candidate: identityContextReceipt(key),
    }
  })
}
