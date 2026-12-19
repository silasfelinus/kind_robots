import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityMediaPlayerStore } from '@/stores/serendipityMediaPlayerStore'
import {
  MEDIA_PAGE_SIZE,
  hasMediaControlCharacters,
  parseMediaLibraries,
  parseMediaPage,
  parseMusicGroupPage,
  parseMediaFolderPage,
  type MediaFolder,
  trustedMediaOrigin,
  type MediaDiscovery,
  type MediaKind,
  type MediaLibrary,
  type MediaSelection,
  type MediaItem,
  type MusicGroup,
  type MusicGroupBy,
} from '@/utils/serendipityMediaDiscovery'

export const useSerendipityMediaStore = defineStore('serendipityMedia', () => {
  const user = useUserStore()
  const player = useSerendipityMediaPlayerStore()
  const configuredOrigin = useRuntimeConfig().public.holodeckMediaOrigin
  const origin = trustedMediaOrigin(configuredOrigin)
  const available = computed(() => !!origin)
  const libraries = ref<MediaLibrary[]>([])
  const libraryId = ref('')
  const query = ref('')
  const kind = ref<MediaKind | ''>('')
  const items = ref<MediaItem[]>([])
  const groupBy = ref<MusicGroupBy | 'folder' | ''>('')
  const folders = ref<MediaFolder[]>([])
  const folderTrail = ref<MediaFolder[]>([])
  const folderRevision = ref('')
  const folderFiles = ref(false)
  const folderListing = computed(
    () => groupBy.value === 'folder' && !folderFiles.value,
  )
  const activeFolder = computed(() => folderTrail.value.at(-1))
  const groups = ref<MusicGroup[]>([])
  const activeGroup = ref<(MusicGroup & { revision: string }) | null>(null)
  const canGroup = computed(
    () =>
      (!kind.value || kind.value === 'audio') &&
      libraries.value.some(
        (library) =>
          library.id === libraryId.value && library.kinds.includes('audio'),
      ),
  )
  const selection = ref<MediaSelection | null>(null)
  const loading = ref(false)
  const loaded = ref(false)
  const searched = ref(false)
  const error = ref('')
  const notice = ref('')
  const total = ref(0)
  const offset = ref(0)
  const nextOffset = ref<number | null>(null)
  let applied: {
    library: string
    query: string
    kind?: MediaKind
    groupBy: MusicGroupBy | 'folder' | ''
    groupId: string
    folderId: string
    folderFiles: boolean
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
    groups.value = []
    folders.value = []
    selection.value = null
    offset.value = 0
    total.value = 0
    nextOffset.value = null
    applied = null
  }

  function resetFolder() {
    folderTrail.value = []
    folderRevision.value = ''
    folderFiles.value = false
  }

  function clear() {
    generation++
    controller?.abort()
    controller = null
    libraries.value = []
    libraryId.value = ''
    query.value = ''
    kind.value = ''
    groupBy.value = ''
    activeGroup.value = null
    resetFolder()
    loaded.value = false
    loading.value = false
    error.value = ''
    notice.value = ''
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
    notice.value = ''
    loaded.value = false
    libraries.value = []
    libraryId.value = ''
    groupBy.value = ''
    activeGroup.value = null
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
    const by = groupBy.value
    const group = activeGroup.value
    const musicBy = by === 'artist' || by === 'album' ? by : undefined
    const folder = activeFolder.value
    const files = folderFiles.value
    const listingFolders = by === 'folder' && !files
    const listingGroups = !!musicBy && !group
    const term = listingGroups || listingFolders ? '' : query.value.trim()
    const filter = musicBy ? 'audio' : kind.value || undefined
    if (
      !library ||
      (filter && !library.kinds.includes(filter)) ||
      (musicBy && !canGroup.value) ||
      (by === 'folder' && files && !folder) ||
      (!by && !term) ||
      term.length > 120 ||
      hasMediaControlCharacters(term)
    ) {
      clearResults()
      error.value =
        'Choose an authorized library and search or browse its music groups.'
      return
    }
    const revision =
      page !== undefined &&
      applied?.library === library.id &&
      applied.query === term &&
      applied.kind === filter &&
      applied.groupBy === by &&
      applied.groupId === (group?.id ?? '') &&
      applied.folderId === (folder?.id ?? '') &&
      applied.folderFiles === files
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
      })
      const expectedRevision =
        revision ??
        group?.revision ??
        (by === 'folder' ? folderRevision.value || undefined : undefined)
      if (expectedRevision) params.set('revision', expectedRevision)
      if (listingFolders) params.set('parentId', folder?.id ?? 'root')
      else if (listingGroups && musicBy) params.set('by', musicBy)
      else {
        if (term) params.set('query', term)
        if (filter) params.set('kind', filter)
        if (by === 'folder' && folder) {
          params.set('folderId', folder.id)
          params.set('recursive', 'false')
        }
        if (musicBy && group) {
          params.set('groupBy', musicBy)
          params.set('groupId', group.id)
        }
      }
      const endpoint = listingFolders
        ? '/folders?'
        : listingGroups
          ? '/groups?'
          : '/items?'
      const data = await request(
        '/media/libraries/' + authorized.id + endpoint + params,
        turn.expected.token,
        turn.abort.signal,
      )
      if (
        !turn.current() ||
        libraryId.value !== authorized.id ||
        groupBy.value !== by ||
        activeGroup.value?.id !== group?.id ||
        activeFolder.value?.id !== folder?.id ||
        folderFiles.value !== files ||
        (!listingGroups && !listingFolders && query.value.trim() !== term) ||
        (groupBy.value === 'artist' || groupBy.value === 'album'
          ? 'audio'
          : kind.value || undefined) !== filter
      )
        return
      const result = listingFolders
        ? parseMediaFolderPage(
            data,
            folder?.id ?? null,
            target,
            expectedRevision,
          )
        : listingGroups
          ? parseMusicGroupPage(data, target, expectedRevision)
          : parseMediaPage(data, authorized, target, filter, expectedRevision)
      if ('folders' in result) {
        folders.value = result.folders
        folderRevision.value = result.revision
      } else if ('groups' in result) groups.value = result.groups
      else items.value = result.items
      total.value = 'total' in result ? result.total : 0
      offset.value = target
      searched.value = true
      nextOffset.value = result.nextOffset
      applied = {
        library: authorized.id,
        query: term,
        kind: filter,
        groupBy: by,
        groupId: group?.id ?? '',
        folderId: folder?.id ?? '',
        folderFiles: files,
        revision: result.revision,
      }
    } catch (err) {
      if (turn.current()) {
        clearResults()
        activeGroup.value = null
        resetFolder()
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

  function openFolder(id: string) {
    if (
      !actor() ||
      loading.value ||
      !applied ||
      applied.library !== libraryId.value ||
      !folderListing.value
    )
      return
    const folder = folders.value.find((entry) => entry.id === id)
    if (
      !folder ||
      folderTrail.value.some((entry) => entry.id === id) ||
      folderTrail.value.length >= 64
    )
      return
    folderTrail.value = [...folderTrail.value, folder]
    query.value = ''
    void search()
  }

  function upFolder() {
    if (loading.value || groupBy.value !== 'folder') return
    if (folderFiles.value) folderFiles.value = false
    else folderTrail.value = folderTrail.value.slice(0, -1)
    query.value = ''
    void search()
  }

  function showFolderFiles() {
    if (loading.value || !folderListing.value || !activeFolder.value) return
    folderFiles.value = true
    query.value = ''
    void search()
  }

  function openGroup(id: string) {
    if (
      !actor() ||
      loading.value ||
      !applied ||
      applied.library !== libraryId.value ||
      applied.groupBy !== groupBy.value ||
      !groupBy.value ||
      activeGroup.value
    )
      return
    const group = groups.value.find((entry) => entry.id === id)
    if (!group) return
    activeGroup.value = { ...group, revision: applied.revision }
    query.value = ''
    void search()
  }

  function backToGroups() {
    if (!groupBy.value || loading.value) return
    activeGroup.value = null
    query.value = ''
    void search()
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

  function play(id: string) {
    if (
      !actor() ||
      loading.value ||
      !applied ||
      applied.library !== libraryId.value ||
      !items.value.some((item) => item.id === id)
    )
      return
    notice.value = ''
    selection.value = { libraryId: applied.library, itemId: id }
    player.play(applied.library, items.value, id)
  }

  async function findAndPlay(intent: MediaDiscovery) {
    await loadLibraries(intent)
    if (!loaded.value) return
    if (!libraryId.value) {
      notice.value = 'Choose a library and search, then pick what to play.'
      return
    }
    await search()
    if (!searched.value) return
    if (items.value.length === 1 && nextOffset.value === null)
      play(items.value[0]!.id)
    else if (!items.value.length) notice.value = 'Nothing matched that request.'
    else notice.value = 'Several files match. Pick the one to play.'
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
    [libraryId, kind, groupBy],
    () => {
      activeGroup.value = null
      resetFolder()
      if (groupBy.value && groupBy.value !== 'folder' && !canGroup.value)
        groupBy.value = ''
      clearResults()
    },
    { flush: 'sync' },
  )
  watch([query, activeGroup, folderTrail, folderFiles], clearResults, {
    flush: 'sync',
  })

  return {
    available,
    libraries,
    libraryId,
    query,
    kind,
    items,
    groupBy,
    groups,
    activeGroup,
    folders,
    activeFolder,
    folderListing,
    folderFiles,
    openFolder,
    upFolder,
    showFolderFiles,
    canGroup,
    selection,
    loading,
    loaded,
    searched,
    error,
    total,
    offset,
    nextOffset,
    notice,
    loadLibraries,
    search,
    play,
    findAndPlay,
    openGroup,
    backToGroups,
    select,
    clear,
  }
})
