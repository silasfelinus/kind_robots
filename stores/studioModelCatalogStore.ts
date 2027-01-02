import { defineStore } from 'pinia'
import { ref } from 'vue'
import { performFetch } from '@/stores/utils'
import type {
  StudioCatalogModel,
  StudioModelCatalogSource,
} from '@/utils/studioModelCatalog'

export const useStudioModelCatalogStore = defineStore(
  'studioModelCatalog',
  () => {
    const models = ref<StudioCatalogModel[]>([])
    const loading = ref(false)
    const error = ref('')
    let requestId = 0

    async function load(source: StudioModelCatalogSource) {
      if (loading.value || models.value.length) return
      const request = ++requestId
      loading.value = true
      error.value = ''
      try {
        const result = await performFetch<{ models: StudioCatalogModel[] }>(
          `/api/animator-studio/model-catalog?source=${source}`,
          {},
          1,
          15000,
        )
        if (request !== requestId) return
        if (!result.success || !Array.isArray(result.data?.models))
          throw new Error('Catalog unavailable.')
        models.value = result.data.models
      } catch {
        if (request === requestId)
          error.value =
            source === 'poly-haven'
              ? 'Could not load the Poly Haven catalog. Try again.'
              : source === 'eidoverse'
                ? 'Could not load the Eidoverse Worlds catalog. Try again.'
                : 'Could not load the Eidoverse Toolkit catalog. Try again.'
      } finally {
        if (request === requestId) loading.value = false
      }
    }

    function reset() {
      requestId++
      models.value = []
      error.value = ''
      loading.value = false
    }

    return { models, loading, error, load, reset }
  },
)
