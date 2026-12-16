import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import {
  MEDIA_PAGE_SIZE,
  hasMediaControlCharacters,
  parseMediaLibraries,
  parseMediaPage,
  trustedMediaOrigin,
  type MediaDiscovery,
  type MediaKind,
  type MediaLibrary,
  type MediaSelection,
  type MediaItem,
} from '@/utils/serendipityMediaDiscovery'

export const useSerendipityMediaStore = defineStore('serendipityMedia', () => {
  const user = useUserStore()
  const configuredOrigin = useRuntimeConfig().public.holodeckMediaOrigin
  const origin = trustedMediaOrigin(configuredOrigin)
  const available = computed(() => !!origin)
  const libraries = ref<MediaLibrary[]>([])
  const libraryId = ref('')
  const query = ref('')
  const kind = ref<MediaKind | ''>('')
  const items = ref<MediaItem[]>([])
  const selection = ref<MediaSelection | null>(null)
  const loading = ref(false)
  const loaded = ref(false)
  const searched = ref(false)
  const error = ref('')
  const total = ref(0)
  const offset = ref(0)
  const nextOffset = ref<number | null>(null)
  let applied: {
    library: string
    query: string
    kind?: MediaKind
    revision: string
  } | null = null
  let generation = 0
  let controller: AbortController | null = null

  function actor() {
    const id = user.user?.id
    const token = user.token || user.user?.token
    return user.isLoggedIn &&
      (user.isAdmin || user.isFamily) &&
      id &&
      token &&
      token.split('.').length === 3
      ? { id, token }
      : null
  }

  function clearResults() {
    searched.value = false
    items.value = []
    selection.value = null
    offset.value = 0
    total.value = 0
    nextOffset.value = null
    applied = null
  }

  function clear() {
    generation++
    controller?.abort()
    controller = null
    libraries.value = []
    libraryId.value = ''
    query.value = ''
    kind.value = ''
    loaded.value = false
    loading.value = false
    error.value = ''
    clearResults()
  }

  function begin() {
    controller?.abort()
    const abort = new AbortController()
    controller = abort
    const version = ++generation
    const expected = actor()
    const current = () => {
      const now = actor()
      return (
        version === generation &&
        !abort.signal.aborted &&
        !!expected &&
        now?.id === expected.id &&
        now.token === expected.token
      )
    }
    return { expected, current, abort }
  }

  async function request(path: string, token: string, signal: AbortSignal) {
    if (!origin) throw new Error('Media service not configured')
    const response = await fetch(new URL(path, origin), {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
    })
    if (response.status === 409)
      throw new Error('Library changed; search again.')
    if (!response.ok)
      throw new Error('Private media service unavailable or access denied.')
    if (
      !response.headers
        .get('content-type')
        ?.toLowerCase()
        .startsWith('application/json')
    )
      throw new Error('Invalid media response.')
    const reader = response.body?.getReader()
    if (!reader) throw new Error('Invalid media response.')
    const decoder = new TextDecoder()
    let bytes = 0
    let json = ''
    try {
      while (true) {
        const chunk = await reader.read()
        if (chunk.done) break
        bytes += chunk.value.byteLength
        if (bytes > 256 * 1024) throw new Error('Media response too large.')
        json += decoder.decode(chunk.value, { stream: true })
      }
      return JSON.parse(json + decoder.decode())
    } finally {
      await reader.cancel().catch(() => {})
      reader.releaseLock()
    }
  }

  async function loadLibraries(intent?: MediaDiscovery) {
    if (!import.meta.client || !origin || !actor()) return
    clearResults()
    const turn = begin()
    if (!turn.expected) return
    loading.value = true
    error.value = ''
    loaded.value = false
    libraries.value = []
    libraryId.value = ''
    if (intent) {
      query.value = intent.query
      kind.value = intent.kind || ''
    }
    try {
      const raw = await request(
        '/media/libraries',
        turn.expected.token,
        turn.abort.signal,
      )
      if (!turn.current()) return
      libraries.value = parseMediaLibraries(raw, turn.expected.id)
      const matching = libraries.value.filter(
        (library) => !kind.value || library.kinds.includes(kind.value),
      )
      if (matching.length === 1) libraryId.value = matching[0]!.id
      loaded.value = true
    } catch {
      if (turn.current())
        error.value = 'Private media catalog unavailable. Check service access.'
    } finally {
      if (turn.current()) loading.value = false
    }
  }

  async function search(page?: number) {
    const target = page ?? 0
    if (
      !import.meta.client ||
      !origin ||
      !actor() ||
      !loaded.value ||
      loading.value
    )
      return
    const library = libraries.value.find(
      (entry) => entry.id === libraryId.value,
    )
    const term = query.value.trim()
    const filter = kind.value || undefined
    if (
      !library ||
      (filter && !library.kinds.includes(filter)) ||
      !term ||
      term.length > 120 ||
      hasMediaControlCharacters(term)
    ) {
      clearResults()
      error.value =
        'Choose an authorized library and a search of 1–120 characters.'
      return
    }
    const revision =
      page !== undefined &&
      applied?.library === library.id &&
      applied.query === term &&
      applied.kind === filter
        ? applied.revision
        : undefined
    if (page !== undefined && !revision) return
    const turn = begin()
    if (!turn.expected) return
    loading.value = true
    error.value = ''
    clearResults()
    try {
      const raw = await request(
        '/media/libraries',
        turn.expected.token,
        turn.abort.signal,
      )
      if (!turn.current()) return
      const currentLibraries = parseMediaLibraries(raw, turn.expected.id)
      libraries.value = currentLibraries
      const authorized = currentLibraries.find(
        (entry) => entry.id === library.id,
      )
      if (!authorized || (filter && !authorized.kinds.includes(filter)))
        throw new Error('Library access changed.')
      const params = new URLSearchParams({
        offset: String(target),
        limit: String(MEDIA_PAGE_SIZE),
        query: term,
      })
      if (filter) params.set('kind', filter)
      if (revision) params.set('revision', revision)
      const data = await request(
        '/media/libraries/' + authorized.id + '/items?' + params,
        turn.expected.token,
        turn.abort.signal,
      )
      if (!turn.current()) return
      const result = parseMediaPage(data, authorized, target, filter, revision)
      items.value = result.items
      total.value = result.total
      offset.value = target
      searched.value = true
      nextOffset.value = result.nextOffset
      applied = {
        library: authorized.id,
        query: term,
        kind: filter,
        revision: result.revision,
      }
    } catch (err) {
      if (turn.current()) {
        clearResults()
        error.value =
          err instanceof Error &&
          err.message === 'Library changed; search again.'
            ? err.message
            : 'Media search unavailable or library access changed.'
      }
    } finally {
      if (turn.current()) loading.value = false
    }
  }

  function select(id: string) {
    if (
      !actor() ||
      loading.value ||
      !applied ||
      applied.library !== libraryId.value ||
      !items.value.some((item) => item.id === id)
    )
      return
    selection.value = { libraryId: applied.library, itemId: id }
  }

  watch(
    () => [
      user.user?.id,
      user.token || user.user?.token,
      user.isLoggedIn,
      user.isAdmin,
      user.isFamily,
      user.isMaturityRestricted,
    ],
    clear,
    { flush: 'sync' },
  )
  watch(
    [libraryId, query, kind],
    () => {
      if (!loading.value) clearResults()
    },
    { flush: 'sync' },
  )

  return {
    available,
    libraries,
    libraryId,
    query,
    kind,
    items,
    selection,
    loading,
    loaded,
    searched,
    error,
    total,
    offset,
    nextOffset,
    loadLibraries,
    search,
    select,
    clear,
  }
})
