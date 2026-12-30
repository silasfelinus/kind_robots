import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { DreamWithRelations } from '@/stores/dreamStore'
import { renderableArtPath } from '@/utils/artImageSrc'
import {
  readHolodeckCatalog,
  type HolodeckCatalogMeta,
} from '@/utils/holodeck/locationCatalog'
import {
  getProjectPlacement,
  placementLiveUrl,
} from '@/utils/projectPlacements'

export type HolodeckMeshShowcase = {
  jobId: number
  attempt: number
  requestKey: string | null
  key: string | null
  referenceArtImageId: number
  profile: string
  bytes: number
  sha256: string
  completedAt: string
  isMature: boolean
  catalog: {
    title: string
    isPublic: boolean
    approvedAt: string
  } | null
  runtime: { sha256: string; bytes: number; triangles: number } | null
}

type HolodeckHeadsetCopy = {
  sha256: string
  bytes: number
  triangles: number
}

const MESH_SHOWCASE_MAX_BYTES = 64 * 1024 * 1024

const IDENTITY_ART = { threshold: 289466, picker: 289467 } as const
type IdentitySlot = keyof typeof IDENTITY_ART

export function meshReviewTitle(item: HolodeckMeshShowcase) {
  if (item.catalog) return item.catalog.title
  if (item.requestKey?.includes('mushroom-throne')) return 'Mushroom Throne'
  const compared = /^holodeck:comparison:[^:]+:([^:]+):([^:]+)$/.exec(
    item.requestKey ?? '',
  )
  const slug = item.key ?? compared?.[1]
  if (!slug) return `Generated piece ${item.jobId}`
  const words = slug.replaceAll('-', ' ')
  const name = words.charAt(0).toUpperCase() + words.slice(1)
  return compared ? `${name} (${compared[2]})` : name
}

export function meshReviewOrder(items: HolodeckMeshShowcase[]) {
  const waiting = items.filter((item) => !item.catalog)
  return [
    ...waiting
      .filter((item) => item.key)
      .sort((a, b) => a.key!.localeCompare(b.key!)),
    ...waiting.filter((item) => !item.key),
    ...items.filter((item) => item.catalog),
  ]
}

export const useHolodeckStore = defineStore('holodeck', () => {
  const userStore = useUserStore()
  const locations = ref<DreamWithRelations[]>([])
  const selectedId = ref<number | null>(null)
  const roomName = ref('')
  const search = ref('')
  const loading = ref(false)
  const error = ref('')
  const identityArt = ref<Record<IdentitySlot, string>>({
    threshold: '',
    picker: '',
  })
  const showThreshold = ref(true)
  const meshShowcase = ref<HolodeckMeshShowcase | null>(null)
  const meshReview = ref<HolodeckMeshShowcase[]>([])
  const meshHeadsetCopy = ref<HolodeckHeadsetCopy | null>(null)
  const meshUrl = ref('')
  const meshState = ref<'idle' | 'loading' | 'ready' | 'none' | 'error'>('idle')
  const meshCataloging = ref(false)
  const meshCatalogError = ref('')
  const projectReceipt = ref<
    'checking' | 'verified' | 'mismatch' | 'unavailable'
  >('unavailable')
  let loadedActor: number | null = null
  const ownedUrls = new Set<string>()
  let requestVersion = 0
  let meshRequest = 0
  const meshCurrentId = ref<number | null>(null)

  function currentRequest(version: number, actor: number) {
    return (
      version === requestVersion &&
      userStore.isAdmin &&
      userStore.userId === actor
    )
  }

  async function verifyProjectPresentation(version: number, actor: number) {
    projectReceipt.value = 'checking'
    try {
      const result = await performFetch<{
        conductorSlug: string | null
        channelKey: string | null
        tabKey: string | null
        liveUrl: string | null
        isActive: boolean
      }>('/api/projects/holodeck', { cache: 'no-store' })
      if (!currentRequest(version, actor)) return
      if (!result.success || !result.data) {
        projectReceipt.value = 'unavailable'
        return
      }
      const project = result.data
      const expected = getProjectPlacement('holodeck')
      projectReceipt.value =
        expected &&
        project.conductorSlug === 'holodeck' &&
        project.isActive === true &&
        project.channelKey === expected.channelKey &&
        project.tabKey === expected.tabKey &&
        project.liveUrl === placementLiveUrl(expected)
          ? 'verified'
          : 'mismatch'
    } catch {
      if (currentRequest(version, actor)) projectReceipt.value = 'unavailable'
    }
  }

  async function loadIdentityArt(version: number, actor: number) {
    await Promise.all(
      (Object.keys(IDENTITY_ART) as IdentitySlot[]).map(async (slot) => {
        try {
          const id = IDENTITY_ART[slot]
          const result = await performFetch<{
            id: number
            isMature: boolean
            imagePath?: string | null
          }>(`/api/art/image/${id}?includeMature=false`)
          if (
            !currentRequest(version, actor) ||
            !result.success ||
            result.data?.id !== id ||
            result.data.isMature !== false
          ) {
            return
          }
          const path = renderableArtPath(result.data.imagePath)
          if (path.startsWith('/api/art/image/archive/')) {
            identityArt.value[slot] = path
            return
          }
          const token = userStore.token || userStore.user?.token
          if (!token) return
          const response = await fetch(`/api/art/images/${id}/file`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
            signal: AbortSignal.timeout(15000),
          })
          if (
            !response.ok ||
            !/^image\/(png|jpeg|webp)(;|$)/i.test(
              response.headers.get('content-type') || '',
            )
          ) {
            return
          }
          const blob = await response.blob()
          if (!currentRequest(version, actor) || !blob.size) return
          const url = URL.createObjectURL(blob)
          ownedUrls.add(url)
          identityArt.value[slot] = url
        } catch {
          // Art is optional to catalog access; the stage keeps its fallback.
        }
      }),
    )
  }

  async function loadMeshShowcase(
    version: number,
    actor: number,
    token: string,
    reviewJob: string | null,
  ) {
    meshState.value = 'loading'
    const exact = reviewJob !== null
    const suffix = exact ? `?jobId=${encodeURIComponent(reviewJob)}` : ''
    try {
      const result = await performFetch<HolodeckMeshShowcase[]>(
        `/api/art/queue/mesh-showcase${suffix}`,
        { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } },
      )
      if (!currentRequest(version, actor)) return
      const items = (result.success ? (result.data ?? []) : []).filter(
        (item) =>
          item.bytes <= MESH_SHOWCASE_MAX_BYTES &&
          (!exact || String(item.jobId) === reviewJob),
      )
      meshReview.value = meshReviewOrder(items)
      const first = meshReview.value[0]
      if (first) await loadMesh(first, version, actor, token, exact)
      else meshState.value = 'none'
    } catch {
      if (currentRequest(version, actor)) meshState.value = 'error'
    }
  }

  async function readHeadsetCopy(
    item: HolodeckMeshShowcase,
    token: string,
    ownedReview: boolean,
  ) {
    try {
      const result = await performFetch<HolodeckHeadsetCopy>(
        `/api/art/queue/${item.jobId}/mesh-runtime?receipt=1${ownedReview ? '&review=owned' : ''}`,
        { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } },
      )
      return result.success && result.data?.sha256 ? result.data : null
    } catch {
      return null
    }
  }

  // Review shows the headset copy when there is one: it is what rooms draw.
  async function loadMesh(
    item: HolodeckMeshShowcase,
    version: number,
    actor: number,
    token: string,
    ownedReview = false,
  ) {
    const request = ++meshRequest
    meshCurrentId.value = item.jobId
    const current = () =>
      request === meshRequest && currentRequest(version, actor)
    meshState.value = 'loading'
    meshCatalogError.value = ''
    try {
      const copy = await readHeadsetCopy(item, token, ownedReview)
      if (!current()) return
      const response = await fetch(
        `/api/art/queue/${item.jobId}/${copy ? 'mesh-runtime' : 'mesh'}${ownedReview ? '?review=owned' : ''}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
          signal: AbortSignal.timeout(60000),
        },
      )
      if (
        !current() ||
        !response.ok ||
        !/^model\/gltf-binary(;|$)/i.test(
          response.headers.get('content-type') || '',
        )
      ) {
        if (current()) meshState.value = 'error'
        return
      }
      const blob = await response.blob()
      if (!current()) return
      if (blob.size !== (copy ?? item).bytes) {
        meshState.value = 'error'
        return
      }
      const url = URL.createObjectURL(blob)
      ownedUrls.add(url)
      if (meshUrl.value) {
        URL.revokeObjectURL(meshUrl.value)
        ownedUrls.delete(meshUrl.value)
      }
      meshShowcase.value = item
      meshHeadsetCopy.value = copy
      meshUrl.value = url
      meshState.value = 'ready'
    } catch {
      if (current()) meshState.value = 'error'
    }
  }

  const meshPosition = computed(() =>
    meshReview.value.findIndex((item) => item.jobId === meshCurrentId.value),
  )
  const meshWaiting = computed(
    () => meshReview.value.filter((item) => !item.catalog).length,
  )

  async function openMesh(jobId: number) {
    const token = userStore.token || userStore.user?.token
    const actor = userStore.userId
    const item = meshReview.value.find((entry) => entry.jobId === jobId)
    if (!item || !token || actor === null || meshCataloging.value) return
    await loadMesh(item, requestVersion, actor, token)
  }

  async function stepMesh(step: 1 | -1) {
    const count = meshReview.value.length
    if (count < 2) return
    const next = meshReview.value[(meshPosition.value + step + count) % count]
    if (next) await openMesh(next.jobId)
  }

  // Admin review: add the delivered generated model to the 3D catalog.
  async function catalogMesh(title: string, isPublic: boolean) {
    const item = meshShowcase.value
    const token = userStore.token || userStore.user?.token
    const name = title.trim()
    if (!item || item.catalog || !token || !name || meshCataloging.value) return
    meshCataloging.value = true
    meshCatalogError.value = ''
    try {
      const result = await performFetch<{
        jobId: number
        catalog: NonNullable<HolodeckMeshShowcase['catalog']>
        runtime: HolodeckMeshShowcase['runtime']
      }>(`/api/art/queue/${item.jobId}/mesh-catalog`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: name,
          isPublic,
          ...(meshHeadsetCopy.value
            ? { runtimeSha256: meshHeadsetCopy.value.sha256 }
            : {}),
        }),
      })
      if (!result.success || !result.data?.catalog)
        throw new Error(result.message || 'Catalog update failed.')
      const approved = {
        ...item,
        catalog: result.data.catalog,
        runtime: result.data.runtime,
      }
      meshReview.value = meshReview.value.map((entry) =>
        entry.jobId === item.jobId ? approved : entry,
      )
      if (meshShowcase.value?.jobId === item.jobId)
        meshShowcase.value = approved
    } catch (error: unknown) {
      meshCatalogError.value =
        error instanceof Error ? error.message : 'Catalog update failed.'
    } finally {
      meshCataloging.value = false
    }
  }

  async function deleteMesh() {
    const item = meshShowcase.value
    const token = userStore.token || userStore.user?.token
    const actor = userStore.userId
    if (!item || !token || actor === null || meshCataloging.value) return
    meshCataloging.value = true
    meshCatalogError.value = ''
    let next: HolodeckMeshShowcase | undefined
    try {
      const result = await performFetch<{ jobId: number }>(
        `/api/art/queue/${item.jobId}/mesh`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        },
      )
      if (!result.success) throw new Error(result.message || 'Delete failed.')
      const at = meshReview.value.findIndex(
        (entry) => entry.jobId === item.jobId,
      )
      meshReview.value = meshReview.value.filter(
        (entry) => entry.jobId !== item.jobId,
      )
      next = meshReview.value[Math.min(at, meshReview.value.length - 1)]
      if (!next) {
        meshRequest++
        meshShowcase.value = null
        meshHeadsetCopy.value = null
        meshCurrentId.value = null
        meshUrl.value = ''
        meshState.value = 'none'
      }
    } catch (error: unknown) {
      meshCatalogError.value =
        error instanceof Error ? error.message : 'Delete failed.'
    } finally {
      meshCataloging.value = false
    }
    if (next) await loadMesh(next, requestVersion, actor, token)
  }

  const selected = computed(
    () => locations.value.find((item) => item.id === selectedId.value) ?? null,
  )
  const filtered = computed(() => {
    const query = search.value.trim().toLowerCase()
    return locations.value.filter((item) =>
      [item.title, item.description ?? ''].some((value) =>
        value.toLowerCase().includes(query),
      ),
    )
  })

  function selectLocation(id: number) {
    const location = locations.value.find((item) => item.id === id)
    if (!userStore.isAdmin || !location) return
    selectedId.value = id
    roomName.value = location.title
    showThreshold.value = false
  }

  function returnToThreshold() {
    if (!userStore.isAdmin) return
    showThreshold.value = true
  }

  function clear() {
    requestVersion++
    loadedActor = null
    projectReceipt.value = 'unavailable'
    for (const url of ownedUrls) URL.revokeObjectURL(url)
    ownedUrls.clear()
    identityArt.value = { threshold: '', picker: '' }
    meshShowcase.value = null
    meshReview.value = []
    meshHeadsetCopy.value = null
    meshUrl.value = ''
    meshState.value = 'idle'
    meshCatalogError.value = ''
    showThreshold.value = true
    locations.value = []
    selectedId.value = null
    roomName.value = ''
    search.value = ''
    error.value = ''
    loading.value = false
  }

  async function refresh(reviewJob: string | null = null) {
    const actor = userStore.userId
    // Refresh is not a new draft. Only preserve a same-identity selection,
    // and only restore it if the fresh authorized catalog still contains it.
    const previous =
      reviewJob === null &&
      actor !== null &&
      loadedActor === actor &&
      userStore.isAdmin
        ? {
            id: selectedId.value,
            name: roomName.value,
            query: search.value,
            threshold: showThreshold.value,
          }
        : null
    clear()
    if (!userStore.isAdmin || actor === null) return
    const token = userStore.token || userStore.user?.token
    if (!token) {
      error.value = 'Signed-in administrator required.'
      return
    }
    loadedActor = actor
    const version = requestVersion
    loading.value = true
    void loadIdentityArt(version, actor)
    void verifyProjectPresentation(version, actor)
    void loadMeshShowcase(version, actor, token, reviewJob)
    try {
      const result = await performFetch<
        DreamWithRelations[],
        HolodeckCatalogMeta
      >('/api/dreams?holodeckCatalog=true', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (
        version !== requestVersion ||
        !userStore.isAdmin ||
        userStore.userId !== actor
      ) {
        return
      }
      locations.value = readHolodeckCatalog(result, actor)
      const retained = previous
        ? locations.value.find((item) => item.id === previous.id)
        : undefined
      if (retained && previous) {
        selectedId.value = retained.id
        roomName.value = previous.name
        search.value = previous.query
        showThreshold.value = previous.threshold
      } else {
        const first = locations.value[0]
        if (first) {
          selectLocation(first.id)
          showThreshold.value = true
        }
      }
    } catch {
      if (version === requestVersion) {
        error.value = 'Location catalog unavailable.'
      }
    } finally {
      if (version === requestVersion) loading.value = false
    }
  }

  return {
    locations,
    identityArt,
    meshShowcase,
    meshReview,
    meshHeadsetCopy,
    meshCurrentId,
    meshPosition,
    meshWaiting,
    openMesh,
    stepMesh,
    meshUrl,
    meshState,
    meshCataloging,
    meshCatalogError,
    catalogMesh,
    deleteMesh,
    projectReceipt,
    showThreshold,
    selected,
    selectedId,
    roomName,
    search,
    filtered,
    loading,
    error,
    selectLocation,
    returnToThreshold,
    refresh,
    clear,
  }
})
