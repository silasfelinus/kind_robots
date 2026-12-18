// /stores/helpers/ownerFacetStore.ts
//
// Facet assignments for one kind of owner (a Character, a Reward). Each
// owner's /api/<path>/:id/facets endpoints take and return the same thing,
// with one difference: Character's wrap every Facet in its assignment link
// (`{ facetId, fieldKey, ..., facet }`, see server/utils/facetCatalog.ts's
// loadOwnerFacetCatalog) where Reward's return a flat Facet array. `linked`
// says which, so callers always get plain Facets.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { handleError, performFetch } from '@/stores/utils'
import { useFacetStore, type FacetWithAliases } from '@/stores/facetStore'

export type OwnerFacetResult = {
  success: boolean
  data?: FacetWithAliases[]
  message?: string
}

type FacetLink = { facet: FacetWithAliases | null }

function normalizeOwnerId(value: unknown): number | null {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function normalizeFacetIds(values: number[]): number[] {
  return Array.from(
    new Set(values.map(Number).filter((id) => Number.isInteger(id) && id > 0)),
  )
}

export function defineOwnerFacetStore(options: {
  storeId: string
  /** How the owner is named to the player, e.g. `Character`. */
  label: string
  /** The owner's API collection, e.g. `characters`. */
  path: string
  linked: boolean
}) {
  const { label, path, linked } = options

  return defineStore(options.storeId, () => {
    const facetStore = useFacetStore()
    const assignmentsById = ref<Record<number, number[]>>({})
    const loadingById = ref<Record<number, boolean>>({})
    const savingById = ref<Record<number, boolean>>({})
    const errorsById = ref<Record<number, string>>({})

    function mergeFacets(facets: FacetWithAliases[]): void {
      for (const facet of facets) {
        const index = facetStore.facets.findIndex(
          (entry) => entry.id === facet.id,
        )
        if (index >= 0) facetStore.facets[index] = facet
        else facetStore.facets.push(facet)
      }
    }

    function isLoading(ownerId?: number | null): boolean {
      const id = normalizeOwnerId(ownerId)
      return id ? Boolean(loadingById.value[id]) : false
    }

    function isSaving(ownerId?: number | null): boolean {
      const id = normalizeOwnerId(ownerId)
      return id ? Boolean(savingById.value[id]) : false
    }

    function errorFor(ownerId?: number | null): string {
      const id = normalizeOwnerId(ownerId)
      return id ? errorsById.value[id] || '' : ''
    }

    /** Reads the owner's Facets, or replaces them when `facetIds` is given. */
    async function request(
      ownerId: number,
      facetIds?: number[],
    ): Promise<OwnerFacetResult> {
      const id = normalizeOwnerId(ownerId)
      if (!id) return { success: false, message: `Invalid ${label} ID.` }

      const saving = facetIds !== undefined
      const busy = saving ? savingById : loadingById
      const failed = `${label} Facets could not be ${saving ? 'saved' : 'loaded'}.`
      busy.value[id] = true
      errorsById.value[id] = ''

      try {
        const response = await performFetch<
          Array<FacetWithAliases | FacetLink>
        >(
          `/api/${path}/${id}/facets`,
          saving
            ? {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  facetIds: normalizeFacetIds(facetIds),
                }),
              }
            : undefined,
        )

        if (!response.success || !response.data) {
          throw new Error(response.message || failed)
        }

        const facets = linked
          ? (response.data as FacetLink[])
              .map((link) => link.facet)
              .filter((facet): facet is FacetWithAliases => Boolean(facet))
          : (response.data as FacetWithAliases[])
        mergeFacets(facets)
        assignmentsById.value[id] = facets.map((facet) => facet.id)

        return {
          success: true,
          data: facets,
          message:
            response.message ||
            `${label} Facets ${saving ? 'updated' : 'loaded'}.`,
        }
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : failed
        errorsById.value[id] = message
        handleError(
          cause,
          `${saving ? 'saving' : 'loading'} Facets for ${label} ${id}`,
        )
        return { success: false, message }
      } finally {
        busy.value[id] = false
      }
    }

    const fetchFacets = (ownerId: number) => request(ownerId)
    const replaceFacets = (ownerId: number, facetIds: number[]) =>
      request(ownerId, facetIds)

    return {
      assignmentsById,
      loadingById,
      savingById,
      errorsById,
      isLoading,
      isSaving,
      errorFor,
      fetchFacets,
      replaceFacets,
    }
  })
}
