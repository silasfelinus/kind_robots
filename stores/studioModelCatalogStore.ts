import { defineStore } from 'pinia'
import { ref } from 'vue'
import { performFetch } from '@/stores/utils'
import type {
  StudioCatalogModel,
  StudioModelCatalogSource,
  StudioModelProvider,
  StudioModelSourceCount,
} from '@/utils/studioModelCatalog'

export const useStudioModelCatalogStore = defineStore(
  'studioModelCatalog',
  () => {
    const models = ref<StudioCatalogModel[]>([])
    const counts = ref<StudioModelSourceCount[]>([])
    const unavailable = ref<StudioModelProvider[]>([])
    const loading = ref(false)
    const error = ref('')
    let requestId = 0

    async function load(source: StudioModelCatalogSource) {
      if (loading.value || models.value.length) return
      const request = ++requestId
      loading.value = true
      error.value = ''
      try {
        const result = await performFetch<{
          models: StudioCatalogModel[]
          counts?: StudioModelSourceCount[]
          unavailable?: StudioModelProvider[]
        }>(`/api/animator-studio/model-catalog?source=${source}`, {}, 1, 15000)
        if (request !== requestId) return
        if (!result.success || !Array.isArray(result.data?.models))
          throw new Error('Catalog unavailable.')
        models.value = result.data.models
        counts.value = result.data.counts ?? []
        unavailable.value = result.data.unavailable ?? []
      } catch {
        if (request === requestId)
          error.value =
            source === 'poly-haven'
              ? 'Could not load the Poly Haven catalog. Try again.'
              : source === 'eidoverse'
                ? 'Could not load the Eidoverse Worlds catalog. Try again.'
                : source === 'eidoverse-toolkit'
                  ? 'Could not load the Eidoverse Toolkit catalog. Try again.'
                  : 'Could not load the model catalogs. Try again.'
      } finally {
        if (request === requestId) loading.value = false
      }
    }

    function reset() {
      requestId++
      models.value = []
      counts.value = []
      unavailable.value = []
      error.value = ''
      loading.value = false
    }

    return { models, counts, unavailable, loading, error, load, reset }
  },
)
