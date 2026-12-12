// /stores/apiDocsStore.ts
//
// State for the public API docs page (/api-docs). The catalog comes from
// GET /api/api-docs, which serves utils/apiCatalog.generated.json.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { handleError, performFetch } from '@/stores/utils'
import {
  API_AUTH_LEVELS,
  type ApiAuthLevel,
  type ApiCatalog,
  type ApiCatalogEndpoint,
  type ApiCatalogGroup,
  type ApiCatalogSection,
} from '@/utils/apiCatalog'

export type ApiDocsGroupView = ApiCatalogGroup & {
  endpoints: ApiCatalogEndpoint[]
}

export type ApiDocsSectionView = ApiCatalogSection & {
  count: number
  groups: ApiDocsGroupView[]
}

export const useApiDocsStore = defineStore('apiDocsStore', () => {
  const catalog = ref<ApiCatalog | null>(null)
  const loading = ref(false)
  const error = ref('')
  const search = ref('')
  const authFilter = ref<ApiAuthLevel | 'all'>('all')
  const sectionKey = ref<string>('all')
  const openGroups = ref<string[]>([])
  const helpOpen = ref(false)

  const sections = computed(() => catalog.value?.sections ?? [])

  const authCounts = computed(() => {
    const counts = Object.fromEntries(
      API_AUTH_LEVELS.map((level) => [level, 0]),
    ) as Record<ApiAuthLevel, number>
    return catalog.value?.authCounts ?? counts
  })

  const searchTerms = computed(() =>
    search.value.trim().toLowerCase().split(/\s+/).filter(Boolean),
  )

  const filteredEndpoints = computed(() => {
    const endpoints = catalog.value?.endpoints ?? []
    return endpoints.filter((endpoint) => {
      if (authFilter.value !== 'all' && endpoint.auth !== authFilter.value) {
        return false
      }
      if (sectionKey.value !== 'all' && endpoint.section !== sectionKey.value) {
        return false
      }
      if (!searchTerms.value.length) return true
      const haystack =
        `${endpoint.method} ${endpoint.path} ${endpoint.summary} ${endpoint.group}`.toLowerCase()
      return searchTerms.value.every((term) => haystack.includes(term))
    })
  })

  const sectionViews = computed<ApiDocsSectionView[]>(() => {
    const groupsByKey = new Map(
      (catalog.value?.groups ?? []).map((group) => [group.key, group]),
    )
    return sections.value
      .map((section) => {
        const inSection = filteredEndpoints.value.filter(
          (endpoint) => endpoint.section === section.key,
        )
        const groupMap = new Map<string, ApiDocsGroupView>()
        for (const endpoint of inSection) {
          const existing = groupMap.get(endpoint.group)
          if (existing) {
            existing.endpoints.push(endpoint)
            continue
          }
          const base = groupsByKey.get(endpoint.group) ?? {
            key: endpoint.group,
            label: endpoint.group,
            section: section.key,
            count: 0,
          }
          groupMap.set(endpoint.group, { ...base, endpoints: [endpoint] })
        }
        return {
          ...section,
          count: inSection.length,
          groups: [...groupMap.values()].sort((a, b) =>
            a.label.localeCompare(b.label),
          ),
        }
      })
      .filter((section) => section.count > 0)
  })

  const sectionTotals = computed(() => {
    const totals: Record<string, number> = {}
    for (const endpoint of catalog.value?.endpoints ?? []) {
      totals[endpoint.section] = (totals[endpoint.section] ?? 0) + 1
    }
    return totals
  })

  const isFiltering = computed(
    () =>
      searchTerms.value.length > 0 ||
      authFilter.value !== 'all' ||
      sectionKey.value !== 'all',
  )

  async function fetchCatalog(force = false) {
    if (catalog.value && !force) return
    loading.value = true
    error.value = ''
    try {
      const response = await performFetch<ApiCatalog>('/api/api-docs')
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not load the API catalog.'
        return
      }
      catalog.value = response.data
    } catch (caught) {
      handleError(caught, 'loading the API catalog')
      error.value = 'Could not load the API catalog.'
    } finally {
      loading.value = false
    }
  }

  function setAuthFilter(level: ApiAuthLevel | 'all') {
    authFilter.value = authFilter.value === level ? 'all' : level
  }

  function setSection(key: string) {
    sectionKey.value = sectionKey.value === key ? 'all' : key
  }

  function setSearch(value: string) {
    search.value = value
  }

  function clearFilters() {
    search.value = ''
    authFilter.value = 'all'
    sectionKey.value = 'all'
  }

  function isGroupOpen(key: string) {
    return isFiltering.value || openGroups.value.includes(key)
  }

  function toggleGroup(key: string) {
    openGroups.value = openGroups.value.includes(key)
      ? openGroups.value.filter((entry) => entry !== key)
      : [...openGroups.value, key]
  }

  function setHelpOpen(open: boolean) {
    helpOpen.value = open
  }

  return {
    catalog,
    loading,
    error,
    search,
    authFilter,
    sectionKey,
    helpOpen,
    sections,
    authCounts,
    filteredEndpoints,
    sectionViews,
    sectionTotals,
    isFiltering,
    fetchCatalog,
    setAuthFilter,
    setSection,
    setSearch,
    clearFilters,
    isGroupOpen,
    toggleGroup,
    setHelpOpen,
  }
})
