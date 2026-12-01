import { defineStore } from 'pinia'
import { useArtJobStore } from '~/stores/artJobStore'
import { useUserStore } from '~/stores/userStore'
import { identityContextReceipt } from '~/utils/cometAcademy/identityContextArt'
import { relationshipArtReceipt } from '~/utils/cometAcademy/relationshipArtReceipts'
import {
  patrolArtReceipt,
  patrolOutcomeArtReceipt,
} from '~/utils/cometAcademy/patrolArtReceipts'
import {
  endingArtReceipt,
  locationArtReceipt,
} from '~/utils/cometAcademy/locationArtReceipts'

/** Load only the current night's existing private paintings for admin QA. */
export const usePromPatrolArtStore = defineStore('promPatrolArt', () => {
  const artJobs = useArtJobStore()
  const user = useUserStore()

  async function loadFor(
    caseIds: readonly string[],
    outcomeKeys: readonly string[] = [],
    locationKeys: readonly string[] = [],
    relationshipKeys: readonly string[] = [],
  ): Promise<void> {
    if (!user.isAdmin) return
    const imageIds = new Set([
      ...caseIds.flatMap((id) => {
        const receipt = patrolArtReceipt(id)
        return receipt ? [receipt.artImageId] : []
      }),
      ...outcomeKeys.flatMap((key) => {
        const receipt = patrolOutcomeArtReceipt(key)
        return receipt ? [receipt.artImageId] : []
      }),
      ...locationKeys.flatMap((key) => {
        const receipt = locationArtReceipt(key) ?? endingArtReceipt(key)
        return receipt ? [receipt.artImageId] : []
      }),
      ...relationshipKeys.flatMap((key) => {
        const receipt = relationshipArtReceipt(key)
        return receipt ? [receipt.artImageId] : []
      }),
    ])
    await Promise.all([...imageIds].map((id) => artJobs.loadJobImage(id)))
  }

  function imageFor(caseId: string): string | null {
    if (!user.isAdmin) return null
    const receipt = patrolArtReceipt(caseId)
    return receipt ? artJobs.imageSrcById[receipt.artImageId] || null : null
  }

  function outcomeImageFor(key: string): string | null {
    if (!user.isAdmin) return null
    const receipt = patrolOutcomeArtReceipt(key)
    return receipt ? artJobs.imageSrcById[receipt.artImageId] || null : null
  }

  function locationImageFor(key: string): string | null {
    if (!user.isAdmin) return null
    const receipt = locationArtReceipt(key) ?? endingArtReceipt(key)
    return receipt ? artJobs.imageSrcById[receipt.artImageId] || null : null
  }

  function relationshipImageFor(key: string): string | null {
    if (!user.isAdmin) return null
    const receipt = relationshipArtReceipt(key)
    return receipt ? artJobs.imageSrcById[receipt.artImageId] || null : null
  }

  async function loadIdentityContexts(keys: readonly string[]): Promise<void> {
    if (!user.isAdmin) return
    const ids = new Set(
      keys.flatMap((key) => {
        const receipt = identityContextReceipt(key)
        return receipt ? [receipt.artImageId] : []
      }),
    )
    await Promise.all([...ids].map((id) => artJobs.loadJobImage(id)))
  }

  function identityContextImageFor(key: string): string | null {
    if (!user.isAdmin) return null
    const receipt = identityContextReceipt(key)
    return receipt ? artJobs.imageSrcById[receipt.artImageId] || null : null
  }

  return {
    loadFor,
    imageFor,
    outcomeImageFor,
    locationImageFor,
    relationshipImageFor,
    loadIdentityContexts,
    identityContextImageFor,
  }
})
