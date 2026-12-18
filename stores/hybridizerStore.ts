import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useFacetCatalogStore } from '@/stores/facetCatalogStore'
import { useUserStore } from '@/stores/userStore'
import { useAchievementStore } from '@/stores/achievementStore'
import { performFetch } from '@/stores/utils'
import catalog from '@/utils/hybridizer/starterCatalog.json'
import { localHybridizerStudies } from '@/utils/hybridizer/studyPersistence'

export type HybridizerIngredient = {
  key: string
  title: string
  taxonomy: string
  facetId?: number | null
  facetGroup?: string
  artState?: string
  sources?: [string, string]
  depth?: number
  status?: string
  artImageId?: number | null
  artJobId?: number | null
  imagePath?: string | null
  canRetry?: boolean
  isPublic?: boolean
  // Player uploads (taxonomy UPLOAD): owner-only, never shared.
  description?: string
  kind?: 'creature' | 'object'
}

export type HybridizerDiscovery = HybridizerIngredient & {
  sources: [string, string]
  depth: number
  createdAt: string
  status?: string
  artImageId?: number | null
  artJobId?: number | null
  imagePath?: string | null
}

export type HybridizerVersion = {
  jobId: number
  revision: number
  createdAt: string
  status: string
  imagePath: string | null
  artImageId: number | null
  isPrimary: boolean
}

const STARTERS = catalog.entries as HybridizerIngredient[]
const LEGACY_STORAGE_KEY = 'kind-robots-hybridizer-lab-studies-v1'
const STORAGE_KEY = 'kind-robots-hybridizer-lab-studies-v2'
const MAX_STUDY_DEPTH = 4
const MAX_SHELF = 10000
const PAGE_SIZE = 120

export type HybridizerAtlasFilter =
  | 'ALL'
  | 'MINE'
  | 'RECENT'
  | 'READY'
  | 'IN_PROGRESS'
  | 'OTHER'

type AtlasMeta = {
  total: number
  ready: number
  rendering: number
  filteredTotal: number
}

function pairKey(a: string, b: string): string {
  return JSON.stringify([a, b].sort())
}

function displayName(a: HybridizerIngredient, b: HybridizerIngredient): string {
  const names = [a.title, b.title].sort()
  if (names.includes('Banana') && names.includes('Cat')) return 'Bananacat'
  if (names.includes('Vampire') && names.includes('Bananacat'))
    return 'Vampire Bananacat'
  return names[0] + '–' + names[1] + ' Hybrid'
}

export const useHybridizerStore = defineStore('hybridizer', () => {
  const catalogStore = useFacetCatalogStore()
  const userStore = useUserStore()
  const achievementStore = useAchievementStore()
  const leftKey = ref('cat')
  const rightKey = ref('banana')
  const discoveries = ref<HybridizerDiscovery[]>([])
  const resultKey = ref<string | null>(null)
  const working = ref(false)
  const status = ref('Select two ingredients and activate the chamber.')
  const needsSignIn = ref(false)
  const availableArt = ref<Record<string, string>>({})
  const pendingKeys = ref<string[]>([])
  const readyNotice = ref<HybridizerDiscovery | null>(null)
  // Only renders this player asked for (fusion, retry, remix, re-roll) earn a
  // "ready" toast; shared atlas entries finishing in the background do not.
  const notifyKeys = new Set<string>()
  const discoveryTotal = ref<number | null>(null)
  const readyTotal = ref(0)
  const renderingTotal = ref(0)
  const remoteLoaded = ref(0)
  const loadingShared = ref(false)
  const atlasEntries = ref<HybridizerDiscovery[]>([])
  const atlasFilteredTotal = ref(0)
  const atlasLoading = ref(false)
  const favoriteKeys = ref<string[]>([])
  const randomStartersOnly = ref(false)
  const randomizing = ref(false)
  let atlasRequestSerial = 0
  let atlasQuery = ''
  let selectionSerial = 0
  const reusedArtwork = ref(false)
  let sharedRequestSerial = 0
  const versions = ref<HybridizerVersion[]>([])
  const versionsFor = ref<string | null>(null)
  const canEditResult = ref(false)
  // Signed-in players who did not create a public discovery may ask for a
  // fresh attempt when it does not read as a hybrid (server fixes the prompt).
  const canRerollResult = ref(false)
  // The signed-in player's own uploaded ingredients. Their images are private
  // ArtImages, fetched with the player's token into blob URLs; nothing about
  // them is cached in localStorage or shown to anyone else.
  const uploads = ref<HybridizerIngredient[]>([])
  const uploadBusy = ref(false)
  const uploadMessage = ref('')
  const uploadUrls = new Map<string, string>()
  const versionBusy = ref(false)
  const enqueuing = new Set<string>()
  let pollTimer: ReturnType<typeof setInterval> | null = null
  let pollTicks = 0

  const inputs = computed<HybridizerIngredient[]>(() => [
    ...uploads.value,
    ...STARTERS,
    ...discoveries.value,
  ])
  const byKey = computed(
    () => new Map(inputs.value.map((entry) => [entry.key, entry])),
  )
  const left = computed(() => byKey.value.get(leftKey.value) ?? null)
  const right = computed(() => byKey.value.get(rightKey.value) ?? null)
  const result = computed(() =>
    resultKey.value ? (byKey.value.get(resultKey.value) ?? null) : null,
  )
  const starterCount = STARTERS.length
  const atlasCanLoadMore = computed(
    () => atlasEntries.value.length < atlasFilteredTotal.value,
  )
  const favoriteEntries = computed(() =>
    favoriteKeys.value
      .map((key) => byKey.value.get(key))
      .filter(
        (entry): entry is HybridizerIngredient => !!entry && !!imageFor(entry),
      ),
  )
  const canLoadMore = computed(
    () =>
      discoveryTotal.value !== null &&
      remoteLoaded.value < discoveryTotal.value,
  )

  function scopedStorageKey() {
    return STORAGE_KEY + ':' + (userStore.authenticatedUserId ?? 'guest')
  }

  function preferencesKey() {
    return (
      'kind-robots-hybridizer-preferences-v1:' +
      (userStore.authenticatedUserId ?? 'guest')
    )
  }

  function savePreferences() {
    if (!import.meta.client) return
    try {
      localStorage.setItem(
        preferencesKey(),
        JSON.stringify({
          favorites: favoriteKeys.value,
          randomStartersOnly: randomStartersOnly.value,
        }),
      )
    } catch {
      status.value = 'This browser cannot save favorites or settings.'
    }
  }

  function setRandomStartersOnly(value: boolean) {
    randomStartersOnly.value = value
    savePreferences()
  }

  function isFavorite(key: string) {
    return favoriteKeys.value.includes(key)
  }

  function toggleFavorite(key: string) {
    const entry = byKey.value.get(key)
    if (!entry || !imageFor(entry)) return
    favoriteKeys.value = isFavorite(key)
      ? favoriteKeys.value.filter((item) => item !== key)
      : [...favoriteKeys.value, key]
    savePreferences()
  }

  function save() {
    if (!import.meta.client) return
    try {
      localStorage.setItem(
        scopedStorageKey(),
        JSON.stringify(
          localHybridizerStudies<HybridizerDiscovery>(discoveries.value),
        ),
      )
    } catch {
      status.value = 'This browser cannot save studies between visits.'
    }
  }

  function hydrate() {
    if (!import.meta.client) return
    favoriteKeys.value = []
    randomStartersOnly.value = false
    try {
      const preferences = JSON.parse(
        localStorage.getItem(preferencesKey()) || '{}',
      )
      favoriteKeys.value = Array.isArray(preferences.favorites)
        ? ([
            ...new Set(
              preferences.favorites.filter(
                (key: unknown) =>
                  typeof key === 'string' &&
                  (STARTERS.some((starter) => starter.key === key) ||
                    /^fusion:[a-f0-9]{64}$/.test(key)),
              ),
            ),
          ].slice(0, 1000) as string[])
        : []
      randomStartersOnly.value = preferences.randomStartersOnly === true
    } catch {
      favoriteKeys.value = []
    }
    try {
      // v1 mixed private server data across all accounts. Drop it rather
      // than displaying an earlier account's discoveries to the next user.
      localStorage.removeItem(LEGACY_STORAGE_KEY)
      const saved = JSON.parse(localStorage.getItem(scopedStorageKey()) || '[]')
      discoveries.value = localHybridizerStudies<HybridizerDiscovery>(
        saved,
        MAX_STUDY_DEPTH,
      )
    } catch {
      discoveries.value = []
    }
  }

  async function loadSharedStudies(loadMore = false) {
    if (loadMore && (loadingShared.value || !canLoadMore.value)) return
    const viewerId = userStore.authenticatedUserId
    const requestId = ++sharedRequestSerial
    const skip = loadMore ? remoteLoaded.value : 0
    loadingShared.value = true
    try {
      const response = await performFetch<HybridizerDiscovery[], AtlasMeta>(
        '/api/hybridizer/fusions?take=' + PAGE_SIZE + '&skip=' + skip,
      )
      if (
        requestId !== sharedRequestSerial ||
        viewerId !== userStore.authenticatedUserId
      )
        return
      if (!response.success || !response.data) {
        status.value =
          'Shared library unavailable. Local studies remain accessible.'
        return
      }
      remoteLoaded.value = Math.max(
        remoteLoaded.value,
        skip + response.data.length,
      )
      discoveryTotal.value = response.meta?.total ?? remoteLoaded.value
      readyTotal.value = response.meta?.ready ?? 0
      renderingTotal.value = response.meta?.rendering ?? 0
      const merged = new Map<string, HybridizerDiscovery>()
      for (const entry of [...discoveries.value, ...response.data]) {
        if (entry.key && entry.title && entry.sources?.length === 2) {
          merged.set(entry.key, entry)
        }
      }
      discoveries.value = [...merged.values()]
      const listedArt: Record<string, string> = {}
      for (const entry of response.data)
        if (entry.imagePath) listedArt[entry.key] = entry.imagePath
      availableArt.value = { ...availableArt.value, ...listedArt }
      pendingKeys.value = [
        ...new Set([
          ...pendingKeys.value,
          ...response.data
            .filter(
              (entry) =>
                entry.artJobId &&
                entry.status !== 'READY' &&
                entry.status !== 'FAILED' &&
                entry.status !== 'CANCELLED',
            )
            .map((entry) => entry.key),
        ]),
      ]
      for (const entry of response.data.slice(0, 10)) {
        if (entry.artJobId && entry.key.startsWith('fusion:'))
          void refreshArtwork(entry.key)
      }
      save()
    } finally {
      if (requestId === sharedRequestSerial) loadingShared.value = false
    }
  }

  async function loadAtlas(
    reset = true,
    filter: HybridizerAtlasFilter = 'ALL',
    search = '',
  ) {
    const signature = filter + ':' + search.trim()
    if (reset) {
      atlasEntries.value = []
      atlasFilteredTotal.value = 0
      atlasQuery = signature
    } else if (
      atlasLoading.value ||
      !atlasCanLoadMore.value ||
      signature !== atlasQuery
    ) {
      return
    }
    const requestId = ++atlasRequestSerial
    const viewerId = userStore.authenticatedUserId
    const skip = reset ? 0 : atlasEntries.value.length
    atlasLoading.value = true
    try {
      const params = new URLSearchParams({
        take: String(PAGE_SIZE),
        skip: String(skip),
        search: search.trim().slice(0, 100),
      })
      if (filter === 'RECENT') params.set('sort', 'recent')
      else if (filter !== 'MINE') params.set('status', filter)
      const response = await performFetch<HybridizerDiscovery[], AtlasMeta>(
        (filter === 'MINE'
          ? '/api/hybridizer/fusions/mine?'
          : '/api/hybridizer/fusions?') + params,
      )
      if (
        requestId !== atlasRequestSerial ||
        viewerId !== userStore.authenticatedUserId ||
        signature !== atlasQuery
      )
        return
      if (!response.success || !response.data) {
        status.value = 'Could not load this gallery page.'
        return
      }
      atlasFilteredTotal.value =
        response.meta?.filteredTotal ?? response.data.length
      atlasEntries.value = reset
        ? response.data
        : [...atlasEntries.value, ...response.data]
      const merged = new Map(
        discoveries.value.map((entry) => [entry.key, entry]),
      )
      for (const entry of response.data) merged.set(entry.key, entry)
      discoveries.value = [...merged.values()].slice(-MAX_SHELF)
      const images: Record<string, string> = {}
      for (const entry of response.data) {
        if (entry.imagePath) images[entry.key] = entry.imagePath
      }
      availableArt.value = { ...availableArt.value, ...images }
    } finally {
      if (requestId === atlasRequestSerial) atlasLoading.value = false
    }
  }

  async function loadFavoriteRecords() {
    const viewerId = userStore.authenticatedUserId
    const ids = favoriteKeys.value
      .filter((key) => key.startsWith('fusion:'))
      .map((key) => key.slice(7))
    for (let offset = 0; offset < ids.length; offset += 80) {
      const params = new URLSearchParams({
        ids: ids.slice(offset, offset + 80).join(','),
        take: '100',
      })
      const response = await performFetch<HybridizerDiscovery[], AtlasMeta>(
        '/api/hybridizer/fusions?' + params,
      )
      if (viewerId !== userStore.authenticatedUserId) return
      if (!response.success || !response.data) continue
      const merged = new Map(
        discoveries.value.map((entry) => [entry.key, entry]),
      )
      for (const entry of response.data) merged.set(entry.key, entry)
      discoveries.value = [...merged.values()].slice(-MAX_SHELF)
      const images: Record<string, string> = {}
      for (const entry of response.data) {
        if (entry.imagePath) images[entry.key] = entry.imagePath
      }
      availableArt.value = { ...availableArt.value, ...images }
    }
  }

  async function randomize() {
    if (working.value || randomizing.value) return
    const viewerId = userStore.authenticatedUserId
    randomizing.value = true
    const selectionId = ++selectionSerial
    try {
      if (!STARTERS.some((entry) => imageFor(entry))) await loadArtwork()
      const starters = STARTERS.filter((entry) => !!imageFor(entry))
      let hybrids: HybridizerDiscovery[] = []
      let hybridCount = 0
      if (!randomStartersOnly.value) {
        const initial = await performFetch<HybridizerDiscovery[], AtlasMeta>(
          '/api/hybridizer/fusions?take=1&status=READY&maxDepth=3',
        )
        hybridCount = initial.success ? (initial.meta?.filteredTotal ?? 0) : 0
        if (hybridCount) {
          const offset = Math.floor(Math.random() * hybridCount)
          const params = new URLSearchParams({
            status: 'READY',
            maxDepth: '3',
            take: '30',
            skip: String(Math.max(0, offset - 15)),
          })
          const sample = await performFetch<HybridizerDiscovery[], AtlasMeta>(
            '/api/hybridizer/fusions?' + params,
          )
          hybrids =
            sample.success && sample.data
              ? sample.data.filter((entry) => !!entry.imagePath)
              : []
        }
      }
      if (
        viewerId !== userStore.authenticatedUserId ||
        selectionId !== selectionSerial ||
        working.value
      )
        return
      const available = [...starters, ...hybrids]
      if (available.length < 2) {
        status.value =
          'Not enough illustrated ingredients yet. Try again as art arrives.'
        return
      }
      const chooseRandom = (excluded?: string) => {
        const selectHybrid =
          hybrids.length > 0 &&
          Math.random() * (starters.length + hybridCount) >= starters.length
        const primary = selectHybrid ? hybrids : starters
        const remaining = primary.filter((entry) => entry.key !== excluded)
        const pool = remaining.length
          ? remaining
          : available.filter((entry) => entry.key !== excluded)
        return pool[Math.floor(Math.random() * pool.length)]!
      }
      const first = chooseRandom()
      const second = chooseRandom(first.key)
      const merged = new Map(
        discoveries.value.map((entry) => [entry.key, entry]),
      )
      const images: Record<string, string> = {}
      for (const entry of hybrids) {
        merged.set(entry.key, entry)
        if (entry.imagePath) images[entry.key] = entry.imagePath
      }
      discoveries.value = [...merged.values()].slice(-MAX_SHELF)
      availableArt.value = { ...availableArt.value, ...images }
      leftKey.value = first.key
      rightKey.value = second.key
      resultKey.value = null
      reusedArtwork.value = false
      versions.value = []
      canEditResult.value = false
      canRerollResult.value = false
      status.value = 'Two illustrated ingredients selected. Ready to fuse!'
      void showKnownPair()
    } finally {
      randomizing.value = false
    }
  }

  async function loadArtwork() {
    try {
      const records = await catalogStore.fetchCatalogSlice({
        taxonomies: ['ANIMAL', 'SPECIES', 'OTHER', 'ARCHETYPE'],
      })
      const imageMap: Record<string, string> = {}
      const byId = new Map(records.map((record) => [record.id, record]))
      for (const entry of inputs.value) {
        // A pinned starter uses its own Facet only: a title lookup could hand
        // "Orange" the COLOR swatch. Every starter is pinned (hybridizer t-006);
        // the title fallback stays for unpinned inputs.
        const matching =
          entry.facetId != null
            ? byId.get(entry.facetId)
            : records.find(
                (record) =>
                  record.title.toLowerCase() === entry.title.toLowerCase(),
              )
        if (matching?.imagePath) imageMap[entry.key] = matching.imagePath
      }
      availableArt.value = { ...availableArt.value, ...imageMap }
    } catch {
      status.value =
        'The Facet artwork library is unavailable; lab studies still work.'
    }
  }

  function clearUploads() {
    if (import.meta.client)
      for (const url of uploadUrls.values()) URL.revokeObjectURL(url)
    uploadUrls.clear()
    uploads.value = []
    uploadMessage.value = ''
  }

  async function loadUploadArt(entry: HybridizerIngredient): Promise<void> {
    if (!import.meta.client || !entry.artImageId || uploadUrls.has(entry.key))
      return
    const viewerId = userStore.authenticatedUserId
    const token = userStore.token || ''
    if (!token) return
    try {
      const response = await fetch(
        '/api/art/images/' + entry.artImageId + '/file',
        { headers: { Authorization: 'Bearer ' + token } },
      )
      const type = response.headers.get('content-type') ?? ''
      if (!response.ok || !type.startsWith('image/')) return
      const blob = await response.blob()
      if (viewerId !== userStore.authenticatedUserId) return
      const url = URL.createObjectURL(blob)
      uploadUrls.set(entry.key, url)
      availableArt.value = { ...availableArt.value, [entry.key]: url }
    } catch {
      // The tile keeps its glyph; the ingredient still works for fusing.
    }
  }

  async function loadUploads(): Promise<void> {
    const viewerId = userStore.authenticatedUserId
    if (!userStore.isLoggedIn || !viewerId) {
      clearUploads()
      return
    }
    const response = await performFetch<HybridizerIngredient[]>(
      '/api/hybridizer/uploads',
    )
    if (viewerId !== userStore.authenticatedUserId) return
    if (!response.success || !response.data) return
    uploads.value = response.data
    for (const entry of response.data) void loadUploadArt(entry)
  }

  async function addUpload(input: {
    file: File
    title: string
    description: string
    kind: 'creature' | 'object'
    consent: boolean
  }): Promise<HybridizerIngredient | null> {
    if (uploadBusy.value || !userStore.isLoggedIn) return null
    const viewerId = userStore.authenticatedUserId
    uploadBusy.value = true
    uploadMessage.value = 'Adding your ingredient…'
    try {
      const form = new FormData()
      form.append('file', input.file)
      form.append('title', input.title)
      form.append('description', input.description)
      form.append('kind', input.kind)
      form.append('consent', input.consent ? 'true' : 'false')
      const response = await performFetch<HybridizerIngredient>(
        '/api/hybridizer/uploads',
        { method: 'POST', body: form },
        1,
        60000,
      )
      if (viewerId !== userStore.authenticatedUserId) return null
      if (!response.success || !response.data) {
        uploadMessage.value = response.message || 'Upload failed.'
        return null
      }
      uploads.value = [
        response.data,
        ...uploads.value.filter((entry) => entry.key !== response.data!.key),
      ]
      void loadUploadArt(response.data)
      uploadMessage.value =
        response.data.title + ' added. It is private to your account.'
      return response.data
    } finally {
      uploadBusy.value = false
    }
  }

  async function removeUpload(key: string): Promise<void> {
    const id = /^upload:([a-f0-9]{24})$/.exec(key)?.[1]
    if (!id || uploadBusy.value) return
    uploadBusy.value = true
    try {
      const response = await performFetch('/api/hybridizer/uploads/' + id, {
        method: 'DELETE',
      })
      if (!response.success) {
        uploadMessage.value = response.message || 'Could not remove it.'
        return
      }
      const url = uploadUrls.get(key)
      if (url && import.meta.client) URL.revokeObjectURL(url)
      uploadUrls.delete(key)
      uploads.value = uploads.value.filter((entry) => entry.key !== key)
      const { [key]: _removed, ...rest } = availableArt.value
      availableArt.value = rest
      if (leftKey.value === key) leftKey.value = 'cat'
      if (rightKey.value === key) rightKey.value = 'banana'
      uploadMessage.value = 'Removed. It can no longer start new fusions.'
    } finally {
      uploadBusy.value = false
    }
  }

  function imageFor(ingredient: HybridizerIngredient | null): string | null {
    return ingredient ? (availableArt.value[ingredient.key] ?? null) : null
  }

  // True while a starter's Facet art is queued but not yet delivered, so the
  // placeholder can say so instead of implying the art exists.
  function artPending(ingredient: HybridizerIngredient | null): boolean {
    return (
      !!ingredient &&
      ingredient.artState === 'art-queued' &&
      !imageFor(ingredient)
    )
  }

  function updateDiscovery(key: string, patch: Partial<HybridizerDiscovery>) {
    discoveries.value = discoveries.value.map((entry) =>
      entry.key === key ? { ...entry, ...patch } : entry,
    )
    save()
  }

  async function loadVersions(key: string): Promise<void> {
    const viewerId = userStore.authenticatedUserId
    if (!key.startsWith('fusion:')) {
      versions.value = []
      versionsFor.value = null
      canEditResult.value = false
      canRerollResult.value = false
      return
    }
    const response = await performFetch<{
      versions: HybridizerVersion[]
      canEdit: boolean
      canReroll?: boolean
    }>('/api/hybridizer/fusions/' + key.slice(7) + '/versions')
    if (resultKey.value !== key || viewerId !== userStore.authenticatedUserId)
      return
    if (response.success && response.data) {
      versions.value = response.data.versions
      versionsFor.value = key
      canEditResult.value = response.data.canEdit
      canRerollResult.value = response.data.canReroll === true
    }
  }

  async function openSharedFusion(id: string): Promise<void> {
    if (!/^[a-f0-9]{64}$/.test(id)) return
    const viewerId = userStore.authenticatedUserId
    const response = await performFetch<HybridizerDiscovery>(
      '/api/hybridizer/fusions/' + id,
    )
    if (viewerId !== userStore.authenticatedUserId) return
    if (!response.success || !response.data) {
      status.value = 'That discovery is unavailable or private.'
      return
    }
    const discovery = response.data
    discoveries.value = [
      ...discoveries.value.filter((entry) => entry.key !== discovery.key),
      discovery,
    ].slice(-MAX_SHELF)
    resultKey.value = discovery.key
    reusedArtwork.value = discovery.status === 'READY'
    save()
    await Promise.all([
      refreshArtwork(discovery.key),
      loadVersions(discovery.key),
    ])
  }

  async function resubmit(
    options: {
      focusKey?: string
      focusWeight?: number
      direction?: string
    } = {},
  ): Promise<void> {
    const viewerId = userStore.authenticatedUserId
    const key = resultKey.value
    const community = !canEditResult.value
    if (
      !key?.startsWith('fusion:') ||
      (community && !canRerollResult.value) ||
      versionBusy.value
    )
      return
    versionBusy.value = true
    try {
      const response = await performFetch<{ jobId: number; status: string }>(
        '/api/hybridizer/fusions/' + key.slice(7) + '/resubmit',
        { method: 'POST', body: JSON.stringify(community ? {} : options) },
      )
      if (viewerId !== userStore.authenticatedUserId) return
      if (!response.success || !response.data) {
        status.value = response.message || 'Could not queue a new version.'
        return
      }
      updateDiscovery(key, {
        artJobId: response.data.jobId,
        status: 'QUEUED',
      })
      notifyKeys.add(key)
      if (!pendingKeys.value.includes(key))
        pendingKeys.value = [...pendingKeys.value, key]
      status.value = community
        ? 'Re-roll queued. Everyone will see the new attempt once it renders; the old artwork stays in the revision gallery.'
        : 'New version queued. Previous artwork is saved in the revision gallery.'
      await loadVersions(key)
      void loadSharedStudies()
      void achievementStore.rewardAchievementByCode('hybridizer-art-critic')
    } finally {
      versionBusy.value = false
    }
  }

  async function makePrimary(jobId: number): Promise<void> {
    const viewerId = userStore.authenticatedUserId
    const key = resultKey.value
    if (
      !key?.startsWith('fusion:') ||
      !canEditResult.value ||
      versionBusy.value
    )
      return
    versionBusy.value = true
    try {
      const response = await performFetch<{
        jobId: number
        artImageId: number
        imagePath: string
      }>(
        '/api/hybridizer/fusions/' +
          key.slice(7) +
          '/versions/' +
          jobId +
          '/promote',
        { method: 'POST' },
      )
      if (viewerId !== userStore.authenticatedUserId) return
      if (!response.success || !response.data) {
        status.value = response.message || 'This version cannot become primary.'
        return
      }
      availableArt.value = {
        ...availableArt.value,
        [key]: response.data.imagePath,
      }
      updateDiscovery(key, {
        artJobId: jobId,
        artImageId: response.data.artImageId,
        imagePath: response.data.imagePath,
        status: 'READY',
      })
      pendingKeys.value = pendingKeys.value.filter((entry) => entry !== key)
      status.value =
        'Primary illustration updated. Every earlier version remains available.'
      await loadVersions(key)
    } finally {
      versionBusy.value = false
    }
  }

  async function refreshArtwork(key: string): Promise<void> {
    if (!key.startsWith('fusion:')) return
    const viewerId = userStore.authenticatedUserId
    const response = await performFetch<{
      key: string
      status: string
      artJobId: number | null
      artImageId: number | null
      imagePath: string | null
      canRetry: boolean
    }>('/api/hybridizer/fusions/' + key.slice(7) + '/status')
    if (viewerId !== userStore.authenticatedUserId) return
    if (!response.success || !response.data) return
    const data = response.data
    const prior = discoveries.value.find((entry) => entry.key === key)
    if (data.imagePath) {
      availableArt.value = { ...availableArt.value, [key]: data.imagePath }
    }
    updateDiscovery(key, {
      status: data.status,
      artJobId: data.artJobId,
      artImageId: data.artImageId,
      imagePath: data.imagePath,
      canRetry: data.canRetry,
    })
    if (
      data.status === 'READY' &&
      prior?.status !== 'READY' &&
      notifyKeys.delete(key)
    ) {
      readyNotice.value =
        discoveries.value.find((entry) => entry.key === key) ?? null
    }
    if (
      data.status === 'QUEUED' ||
      data.status === 'RENDERING' ||
      data.status === 'DELIVERING'
    ) {
      if (!pendingKeys.value.includes(key))
        pendingKeys.value = [...pendingKeys.value, key]
    } else {
      pendingKeys.value = pendingKeys.value.filter((entry) => entry !== key)
    }
    if (resultKey.value === key) void loadVersions(key)
  }

  async function enqueueArtwork(key: string): Promise<void> {
    if (!key.startsWith('fusion:') || enqueuing.has(key)) return
    const viewerId = userStore.authenticatedUserId
    const discovery = discoveries.value.find((entry) => entry.key === key)
    if (!discovery || discovery.status === 'READY') {
      if (discovery?.status === 'READY') void refreshArtwork(key)
      return
    }
    enqueuing.add(key)
    try {
      const response = await performFetch<{
        key: string
        artJobId: number
        status: string
      }>('/api/hybridizer/fusions/' + key.slice(7) + '/enqueue', {
        method: 'POST',
      })
      if (viewerId !== userStore.authenticatedUserId) return
      if (response.success && response.data) {
        updateDiscovery(key, {
          artJobId: response.data.artJobId,
          status: response.data.status,
        })
        notifyKeys.add(key)
        if (!pendingKeys.value.includes(key))
          pendingKeys.value = [...pendingKeys.value, key]
        status.value =
          'Fusion study saved. The artwork is rendering in the background.'
      } else {
        status.value =
          'Fusion saved. Artwork could not be queued: ' +
          (response.message || 'generation unavailable')
      }
    } finally {
      enqueuing.delete(key)
    }
  }

  async function pollArtwork(): Promise<void> {
    await Promise.all(
      pendingKeys.value.slice(0, 5).map((key) => refreshArtwork(key)),
    )
  }

  function startArtworkWatch() {
    if (!import.meta.client || pollTimer) return
    pollTimer = setInterval(() => {
      void pollArtwork()
      pollTicks += 1
      if (pollTicks % 6 === 0 && !loadingShared.value) void loadSharedStudies()
    }, 10000)
    void pollArtwork()
  }

  function stopArtworkWatch() {
    if (pollTimer) clearInterval(pollTimer)
    pollTimer = null
  }

  function dismissNotice() {
    readyNotice.value = null
  }

  // The launch set (and every earlier discovery) is pregenerated: show a pair's
  // shared hybrid as soon as both ingredients are chosen, for visitors too.
  async function fetchKnownPair(
    leftIngredient: string,
    rightIngredient: string,
  ): Promise<HybridizerDiscovery | null> {
    const response = await performFetch<HybridizerDiscovery>(
      '/api/hybridizer/fusions/pair?left=' +
        encodeURIComponent(leftIngredient) +
        '&right=' +
        encodeURIComponent(rightIngredient),
    )
    return response.success && response.data ? response.data : null
  }

  function adoptDiscovery(discovery: HybridizerDiscovery) {
    discoveries.value = [
      ...discoveries.value.filter((entry) => entry.key !== discovery.key),
      discovery,
    ].slice(-MAX_SHELF)
    resultKey.value = discovery.key
    save()
    void refreshArtwork(discovery.key)
    void loadVersions(discovery.key)
  }

  async function showKnownPair(): Promise<void> {
    const a = left.value
    const b = right.value
    if (working.value || !a || !b || a.key === b.key || resultKey.value) return
    const viewerId = userStore.authenticatedUserId
    const known = await fetchKnownPair(a.key, b.key)
    if (
      working.value ||
      resultKey.value ||
      viewerId !== userStore.authenticatedUserId ||
      left.value?.key !== a.key ||
      right.value?.key !== b.key
    )
      return
    if (!known) return
    reusedArtwork.value = known.status === 'READY'
    adoptDiscovery(known)
    status.value =
      'Already discovered: ' +
      known.title +
      '. Change an ingredient to try a new fusion.'
  }

  function choose(side: 'left' | 'right', key: string) {
    if (working.value || !byKey.value.has(key)) return
    selectionSerial += 1
    if (side === 'left') leftKey.value = key
    else rightKey.value = key
    resultKey.value = null
    reusedArtwork.value = false
    versions.value = []
    canEditResult.value = false
    canRerollResult.value = false
    status.value = 'Ready to combine two specimens.'
    if (key.startsWith('fusion:')) void refreshArtwork(key)
    void showKnownPair()
  }

  async function fuse() {
    const a = left.value
    const b = right.value
    if (working.value || !a || !b) return
    if (a.key === b.key) {
      status.value = 'Choose two different ingredients.'
      return
    }
    const depth = Math.max(a.depth ?? 0, b.depth ?? 0) + 1
    if (depth > MAX_STUDY_DEPTH) {
      status.value = 'Maximum fusion depth reached.'
      return
    }

    const viewerId = userStore.authenticatedUserId
    selectionSerial += 1
    working.value = true
    reusedArtwork.value = false
    resultKey.value = null
    versions.value = []
    canEditResult.value = false
    canRerollResult.value = false
    needsSignIn.value = false
    status.value = 'Checking the shared discovery archive…'
    if (!userStore.isLoggedIn) {
      try {
        const known = await fetchKnownPair(a.key, b.key)
        if (userStore.isLoggedIn) return
        if (known) {
          adoptDiscovery(known)
          status.value = 'Shared illustrated discovery retrieved.'
          return
        }
        needsSignIn.value = true
        status.value =
          'Nobody has discovered this hybrid yet. Sign in to fuse it and add it to the shared archive.'
      } finally {
        working.value = false
      }
      return
    }
    try {
      const animation = import.meta.client
        ? new Promise<void>((resolve) => {
            const reducedMotion = window.matchMedia(
              '(prefers-reduced-motion: reduce)',
            ).matches
            window.setTimeout(resolve, reducedMotion ? 120 : 1250)
          })
        : Promise.resolve()
      const request = performFetch<HybridizerDiscovery>(
        '/api/hybridizer/fusions',
        {
          method: 'POST',
          body: JSON.stringify({ leftKey: a.key, rightKey: b.key }),
        },
      )
      const [response] = await Promise.all([request, animation])
      if (viewerId !== userStore.authenticatedUserId) return

      if (!response.success || !response.data) {
        const known = await fetchKnownPair(a.key, b.key)
        if (known && viewerId === userStore.authenticatedUserId) {
          adoptDiscovery(known)
          status.value = 'Shared illustrated discovery retrieved.'
          return
        }
        const existing = discoveries.value.find(
          (entry) => entry.key === 'hybrid:' + pairKey(a.key, b.key),
        )
        const local: HybridizerDiscovery = existing ?? {
          key: 'hybrid:' + pairKey(a.key, b.key),
          title: displayName(a, b),
          taxonomy: 'HYBRID',
          sources: [a.key, b.key].sort() as [string, string],
          depth,
          createdAt: new Date().toISOString(),
          status: 'LOCAL',
        }
        if (!existing)
          discoveries.value = [...discoveries.value, local].slice(-MAX_SHELF)
        resultKey.value = local.key
        status.value =
          'Local study only. Shared archive is unavailable: ' +
          (response.message || 'request failed')
        save()
        return
      }

      const discovery = response.data
      discoveries.value = [
        ...discoveries.value.filter((entry) => entry.key !== discovery.key),
        discovery,
      ].slice(-MAX_SHELF)
      resultKey.value = discovery.key
      status.value =
        discovery.status === 'READY'
          ? 'Shared illustrated discovery retrieved.'
          : 'Shared discovery saved. Artwork will render in the background.'
      save()
      void loadSharedStudies()
      void loadVersions(discovery.key)
      void achievementStore.rewardAchievementByCode('hybridizer-first-fusion')
      if (a.depth || b.depth)
        void achievementStore.rewardAchievementByCode(
          'hybridizer-recursive-discovery',
        )
      if (discovery.status === 'READY') void refreshArtwork(discovery.key)
      else if (discovery.artJobId) void refreshArtwork(discovery.key)
      else void enqueueArtwork(discovery.key)
    } finally {
      working.value = false
    }
  }

  function selectAtlasDiscovery(key: string) {
    const entry = discoveries.value.find((item) => item.key === key)
    if (!entry) return
    selectionSerial += 1
    leftKey.value = entry.sources[0]
    rightKey.value = entry.sources[1]
    resultKey.value = key
    reusedArtwork.value = entry.status === 'READY'
    versions.value = []
    canEditResult.value = false
    canRerollResult.value = false
    status.value =
      entry.status === 'READY'
        ? 'Existing artwork retrieved from the discovery atlas.'
        : 'Saved discovery selected. Artwork status: ' +
          (entry.status || 'STUDY')
    if (key.startsWith('fusion:')) {
      void refreshArtwork(key)
      void loadVersions(key)
    }
  }

  function remix(side: 'left' | 'right') {
    if (!result.value) return
    choose(side, result.value.key)
  }

  watch(
    () => userStore.authenticatedUserId,
    () => {
      if (!import.meta.client) return
      discoveries.value = []
      atlasEntries.value = []
      atlasFilteredTotal.value = 0
      atlasRequestSerial += 1
      favoriteKeys.value = []
      discoveryTotal.value = null
      remoteLoaded.value = 0
      readyTotal.value = 0
      renderingTotal.value = 0
      pendingKeys.value = []
      notifyKeys.clear()
      readyNotice.value = null
      resultKey.value = null
      reusedArtwork.value = false
      versions.value = []
      versionsFor.value = null
      canEditResult.value = false
      canRerollResult.value = false
      availableArt.value = {}
      clearUploads()
      hydrate()
      void loadSharedStudies()
      void loadArtwork()
      void loadUploads()
    },
  )

  return {
    needsSignIn,
    leftKey,
    rightKey,
    left,
    right,
    inputs,
    discoveries,
    discoveryTotal,
    readyTotal,
    renderingTotal,
    loadingShared,
    canLoadMore,
    atlasEntries,
    atlasFilteredTotal,
    atlasLoading,
    atlasCanLoadMore,
    loadAtlas,
    favoriteEntries,
    favoriteKeys,
    isFavorite,
    toggleFavorite,
    loadFavoriteRecords,
    randomStartersOnly,
    setRandomStartersOnly,
    randomizing,
    randomize,
    reusedArtwork,
    result,
    resultKey,
    working,
    status,
    starterCount,
    pendingKeys,
    readyNotice,
    versions,
    versionsFor,
    canEditResult,
    canRerollResult,
    uploads,
    uploadBusy,
    uploadMessage,
    loadUploads,
    addUpload,
    removeUpload,
    versionBusy,
    loadVersions,
    openSharedFusion,
    selectAtlasDiscovery,
    resubmit,
    makePrimary,
    imageFor,
    artPending,
    hydrate,
    loadArtwork,
    loadSharedStudies,
    startArtworkWatch,
    stopArtworkWatch,
    refreshArtwork,
    enqueueArtwork,
    dismissNotice,
    choose,
    showKnownPair,
    fuse,
    remix,
  }
})
