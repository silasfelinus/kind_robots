// /stores/wikiStore.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { performFetch } from './utils'
import type { WikiAudience, WikiIndex, WikiPage } from '~/utils/wiki'

function indexUrl(audience: WikiAudience): string {
  return audience === 'admin' ? '/api/admin/wiki' : '/api/wiki'
}

function pageUrl(audience: WikiAudience, slug: string): string {
  return `${indexUrl(audience)}/${encodeURIComponent(slug)}`
}

function pageKey(audience: WikiAudience, slug: string): string {
  return `${audience}:${slug}`
}

export const useWikiStore = defineStore('wiki', () => {
  const indexes = ref<Partial<Record<WikiAudience, WikiIndex>>>({})
  const pages = ref<Record<string, WikiPage>>({})
  const loading = ref(false)
  const error = ref('')

  function cachedPage(audience: WikiAudience, slug: string): WikiPage | null {
    return pages.value[pageKey(audience, slug)] ?? null
  }

  async function fetchIndex(audience: WikiAudience): Promise<boolean> {
    if (indexes.value[audience]) return true
    loading.value = true
    error.value = ''
    try {
      const res = await performFetch<WikiIndex>(indexUrl(audience))
      if (!res.success || !res.data)
        throw new Error(res.message || 'Could not load the wiki.')
      indexes.value = { ...indexes.value, [audience]: res.data }
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Could not load the wiki.'
      return false
    } finally {
      loading.value = false
    }
  }

  async function fetchPage(
    audience: WikiAudience,
    slug: string,
  ): Promise<boolean> {
    if (cachedPage(audience, slug)) return true
    loading.value = true
    error.value = ''
    try {
      const res = await performFetch<WikiPage>(pageUrl(audience, slug))
      if (!res.success || !res.data)
        throw new Error(res.message || 'Could not load that guide.')
      pages.value = { ...pages.value, [pageKey(audience, slug)]: res.data }
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'Could not load that guide.'
      return false
    } finally {
      loading.value = false
    }
  }

  return {
    indexes,
    pages,
    loading,
    error,
    cachedPage,
    fetchIndex,
    fetchPage,
  }
})
