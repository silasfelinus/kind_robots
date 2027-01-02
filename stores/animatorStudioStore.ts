import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import { DEBBIE_NATIVE_RIG } from '@/utils/animatorNativeRig'
import { MESH3D_REVISION } from '@/utils/mesh3dArtJob'
import { MESH_RIG_CREDITS, type MeshRigView } from '@/utils/meshRig'
import {
  DEFAULT_ADULT_LOOK,
  isSerendipityLook,
  parseAdultLook,
  studioBaseCharacter,
  type AdultBaseId,
  type AdultGearSlot,
  type AdultHairId,
  type AdultInsertableId,
  type AdultLook,
  type SerendipityLookId,
} from '@/utils/adultStudio'

import {
  parseStudioImportClass,
  type StudioImportClass,
} from '@/utils/studioImportClassification'

type LibraryImage = { id: number; thumbnailUrl: string; isMature: boolean }
type StudioMesh = {
  jobId: number
  referenceArtImageId: number
  requestKey: string | null
  isMature: boolean
  catalog: { title: string } | null
}
type OwnedModel = {
  jobId: number
  title: string
  profile: string
  isMature: boolean
  isPublic: boolean
}
type OwnImport = {
  id: number
  title: string
  bytes: number
  triangles: number
  producer?: 'owner-staged-glb'
  classification?: StudioImportClass
}
type ShelfKind = 'generated' | 'unreal'

type JobView = { status: string; error: string | null }

const SET = '/holodeck/sets/sister-studio'
const STORAGE_KEY = 'kind-robots:animator-studio:v1'
const POLL_MS = 5000
const SERENDIPITY = {
  src: `${SET}/serendipity.glb`,
  hair: `${SET}/hair-curls.glb`,
  makeup: `${SET}/serendipity-makeup-signature.webp`,
  label: 'Serendipity',
}

export const FACE_PRESETS: Record<string, Record<string, number>> = {
  Neutral: {},
  Smile: { smile: 0.9 },
  Grin: { grin: 1, browUp: 0.4 },
  Surprise: { oh: 0.8, browUp: 1 },
  Stern: { browDown: 1 },
  Wink: { smile: 0.6, blinkLeft: 1 },
}

export const useAnimatorStudioStore = defineStore('animatorStudio', () => {
  const userStore = useUserStore()
  const look = ref<AdultLook>({ ...DEFAULT_ADULT_LOOK, gear: {} })
  const matureLookOptIn = ref(false)
  const canUseMatureLook = computed(
    () =>
      userStore.isLoggedIn &&
      userStore.isAdmin &&
      !userStore.isMaturityRestricted &&
      userStore.showMature,
  )
  const matureLook = computed(
    () => canUseMatureLook.value && matureLookOptIn.value,
  )
  const character = ref({ ...SERENDIPITY })
  const clip = ref('idle')
  const speed = ref(1)
  const faceName = ref('Neutral')
  const clips = ref<string[]>([])
  const shapes = ref<string[]>([])
  const images = ref<LibraryImage[]>([])
  const nextCursor = ref<number | null>(null)
  const search = ref('')
  const meshes = ref<StudioMesh[]>([])
  const imageId = ref<number | null>(null)
  const buildJobId = ref<number | null>(null)
  const meshId = ref<number | null>(null)
  const rig = ref<MeshRigView | null>(null)
  const working = ref(false)
  const notice = ref('')
  const error = ref('')
  const shelfKind = ref<ShelfKind>('generated')
  const ownedModels = ref<OwnedModel[]>([])
  const unrealModels = ref<OwnImport[]>([])
  const canStagePrivate = ref(false)
  const shelfCursor = ref<number | null>(null)
  const shelfLoading = ref(false)
  const previewOnly = ref(false)
  const matureUpload = ref(false)
  const previewLoading = ref(false)
  const classifying = ref<number[]>([])
  const classificationRequests = new Map<number, symbol>()
  const classificationErrors = ref<Record<number, string>>({})
  let shelfVersion = 0
  let previewRequest: AbortController | null = null
  let ownedUrl = ''
  let timer: ReturnType<typeof setTimeout> | null = null
  let version = 0

  const face = computed(() => FACE_PRESETS[faceName.value] ?? {})
  const rigActive = computed(() =>
    ['STARTING', 'PENDING', 'IN_PROGRESS'].includes(rig.value?.status ?? ''),
  )

  watch(
    () => userStore.user?.id,
    () => {
      imageId.value = null
    },
    { flush: 'sync' },
  )

  watch(
    [
      () => userStore.user?.id,
      () => userStore.showMature,
      () => userStore.isAdmin,
      () => userStore.isMaturityRestricted,
    ],
    () => {
      stop()
      clearShelf()
      clearOwnedPreview()
      release()
      meshes.value = []
      meshId.value = null
      rig.value = null
      clips.value = []
      shapes.value = []
      character.value = { ...SERENDIPITY }
      setMatureLook(false)
    },
    { flush: 'sync' },
  )

  function clearShelf() {
    shelfVersion++
    classificationRequests.clear()
    classifying.value = []
    classificationErrors.value = {}
    ownedModels.value = []
    unrealModels.value = []
    canStagePrivate.value = false
    shelfCursor.value = null
    shelfLoading.value = false
  }

  function clearOwnedPreview() {
    previewRequest?.abort()
    previewRequest = null
    previewLoading.value = false
    if (!previewOnly.value && character.value.src !== DEBBIE_NATIVE_RIG.src)
      return
    previewOnly.value = false
    release()
    clips.value = []
    shapes.value = []
    look.value = { ...DEFAULT_ADULT_LOOK, gear: {} }
    character.value = { ...SERENDIPITY }
  }

  function chooseShelf(kind: ShelfKind) {
    if (shelfKind.value !== kind) {
      clearOwnedPreview()
      shelfKind.value = kind
      clearShelf()
    }
    void loadOwnedShelf()
  }

  async function loadOwnedShelf(append = false) {
    if (
      !userStore.isAdmin ||
      !userStore.user?.id ||
      shelfLoading.value ||
      (append && !shelfCursor.value)
    )
      return
    const current = ++shelfVersion
    const params = new URLSearchParams()
    if (append && shelfCursor.value)
      params.set('before', String(shelfCursor.value))
    const query = params.size ? `?${params}` : ''
    shelfLoading.value = true
    error.value = ''
    try {
      if (shelfKind.value === 'generated') {
        const result = await performFetch<{
          items: OwnedModel[]
          nextCursor: number | null
        }>(`/api/art/queue/studio-models${query}`, { cache: 'no-store' })
        if (current !== shelfVersion) return
        if (!result.success || !result.data) {
          error.value = result.message || 'Your models could not be loaded.'
          return
        }
        ownedModels.value = append
          ? [...ownedModels.value, ...result.data.items]
          : result.data.items
        shelfCursor.value = result.data.nextCursor
      } else {
        const result = await performFetch<{
          items: OwnImport[]
          canStagePrivate?: boolean
          nextCursor: number | null
        }>(`/api/art/meshes/studio-imports${query}`, { cache: 'no-store' })
        if (current !== shelfVersion) return
        if (!result.success || !result.data) {
          error.value = result.message || 'Unreal imports could not be loaded.'
          return
        }
        canStagePrivate.value = result.data.canStagePrivate === true
        unrealModels.value = append
          ? [...unrealModels.value, ...result.data.items]
          : result.data.items
        shelfCursor.value = result.data.nextCursor
      }
    } finally {
      if (current === shelfVersion) shelfLoading.value = false
    }
  }

  async function setImportClassification(id: number, value: string) {
    const classification = parseStudioImportClass(value)
    if (
      !classification ||
      classifying.value.includes(id) ||
      !unrealModels.value.some((item) => item.id === id) ||
      !userStore.isAdmin
    )
      return false
    const owner = userStore.user?.id
    const current = shelfVersion
    const request = Symbol()
    classificationRequests.set(id, request)
    classifying.value.push(id)
    delete classificationErrors.value[id]
    try {
      const result = await performFetch<{ classification: StudioImportClass }>(
        `/api/art/meshes/studio-imports/${id}/classification`,
        {
          method: 'PATCH',
          body: JSON.stringify({ classification }),
          headers: { 'Content-Type': 'application/json' },
        },
        1,
      )
      if (current !== shelfVersion || owner !== userStore.user?.id) return false
      const item = unrealModels.value.find((item) => item.id === id)
      if (
        !item ||
        !result.success ||
        result.data?.classification !== classification
      )
        throw new Error('Classification unavailable.')
      item.classification = classification
      return true
    } catch {
      if (current === shelfVersion)
        classificationErrors.value[id] =
          'Could not save classification. Refresh the import and try again.'
      return false
    } finally {
      if (classificationRequests.get(id) === request) {
        classificationRequests.delete(id)
        classifying.value = classifying.value.filter((item) => item !== id)
      }
    }
  }

  async function previewOwnedModel(id: number, optimized = false) {
    const owner = userStore.user?.id
    const token = userStore.token || userStore.user?.token
    if (!owner || !userStore.isAdmin || !token) return
    const generated =
      shelfKind.value === 'generated'
        ? ownedModels.value.find((model) => model.jobId === id)
        : null
    const imported =
      shelfKind.value === 'unreal'
        ? unrealModels.value.find((model) => model.id === id)
        : null
    const entry = generated ?? imported
    if (!entry || (generated?.isMature && !userStore.showMature)) return
    previewRequest?.abort()
    const controller = new AbortController()
    previewRequest = controller
    previewLoading.value = true
    error.value = ''
    const url = generated
      ? `/api/art/queue/${id}/mesh?review=owned${optimized ? '&variant=optimized' : ''}`
      : `/api/art/meshes/studio-imports/${id}/model`
    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(90_000),
        ]),
      })
      if (
        !response.ok ||
        !response.headers.get('content-type')?.startsWith('model/gltf-binary')
      )
        throw new Error(
          optimized && response.status === 404
            ? 'No verified optimized copy. Try Preview original.'
            : 'This private model could not be opened.',
        )
      const objectUrl = URL.createObjectURL(await response.blob())
      if (
        previewRequest !== controller ||
        owner !== userStore.user?.id ||
        !userStore.isAdmin ||
        (generated?.isMature && !userStore.showMature)
      ) {
        URL.revokeObjectURL(objectUrl)
        return
      }
      release()
      ownedUrl = objectUrl
      clips.value = []
      shapes.value = []
      previewOnly.value = true
      character.value = {
        src: objectUrl,
        hair: '',
        makeup: '',
        label: entry.title,
      }
    } catch (reason) {
      if (previewRequest === controller)
        error.value =
          reason instanceof Error ? reason.message : 'Loading failed.'
    } finally {
      if (previewRequest === controller) {
        previewRequest = null
        previewLoading.value = false
      }
    }
  }

  function meshTitle(mesh: StudioMesh) {
    return mesh.catalog?.title || `Model ${mesh.jobId}`
  }

  function persistBuild() {
    try {
      if (buildJobId.value)
        window.localStorage.setItem(STORAGE_KEY, String(buildJobId.value))
      else window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      return
    }
  }

  function stop() {
    version++
    if (timer) clearTimeout(timer)
    timer = null
  }

  function later(run: (current: number) => Promise<void>, current: number) {
    if (current === version)
      timer = setTimeout(() => void run(current), POLL_MS)
  }

  function release() {
    if (ownedUrl) URL.revokeObjectURL(ownedUrl)
    ownedUrl = ''
  }

  function loaded(details: { clips: string[]; shapes: string[] }) {
    clips.value = details.clips
    shapes.value = details.shapes
    if (!details.clips.includes(clip.value))
      clip.value =
        character.value.src === DEBBIE_NATIVE_RIG.src
          ? (details.clips[0] ?? 'Idle')
          : 'idle'
  }

  function applyLook() {
    const next = studioBaseCharacter(look.value)
    character.value = {
      src: next.src,
      hair: next.hair,
      makeup: next.makeup,
      label: next.label,
    }
  }

  function showSerendipity(base: SerendipityLookId = 'serendipity') {
    clearOwnedPreview()
    release()
    error.value = ''
    look.value = { ...DEFAULT_ADULT_LOOK, base, gear: { ...look.value.gear } }
    applyLook()
  }

  function showDebbieRig() {
    if (!userStore.user?.id || !userStore.isAdmin || userStore.showMature)
      return
    clearOwnedPreview()
    release()
    error.value = ''
    clips.value = []
    shapes.value = []
    look.value = { ...DEFAULT_ADULT_LOOK, gear: {} }
    character.value = { ...DEBBIE_NATIVE_RIG, hair: '', makeup: '' }
    clip.value = 'Idle'
  }

  function showAdultBase(base: AdultBaseId) {
    clearOwnedPreview()
    release()
    error.value = ''
    look.value = { ...look.value, base, insertable: look.value.insertable }
    applyLook()
  }

  function setHair(hair: AdultHairId) {
    look.value = { ...look.value, hair }
    if (!isSerendipityLook(look.value.base) || hair !== 'none') applyLook()
    else character.value = { ...character.value, hair: '' }
  }

  function setGear(slot: AdultGearSlot, id: string) {
    const gear = { ...look.value.gear }
    if (!id) delete gear[slot]
    else gear[slot] = id
    look.value = { ...look.value, gear }
  }

  function setMatureLook(enabled: boolean) {
    matureLookOptIn.value = enabled && canUseMatureLook.value
    if (!matureLookOptIn.value) look.value = parseAdultLook(look.value, false)
  }

  function setInsertable(insertable: AdultInsertableId | '') {
    look.value = {
      ...look.value,
      insertable: matureLook.value ? insertable : '',
    }
  }

  async function loadImages(more = false) {
    const query = new URLSearchParams({
      maturity: userStore.showMature ? 'all' : 'safe',
      limit: '24',
    })
    if (search.value.trim()) query.set('q', search.value.trim())
    if (more && nextCursor.value) query.set('cursor', String(nextCursor.value))
    const result = await performFetch<{
      items: LibraryImage[]
      nextCursor: number | null
    }>(`/api/art/image/feed?${query}`)
    if (!result.success || !result.data) {
      error.value = result.message || 'The art library could not be loaded.'
      return
    }
    const visible = result.data.items.filter(
      (item) => item.isMature === false || userStore.showMature,
    )
    images.value = more ? [...images.value, ...visible] : visible
    nextCursor.value = result.data.nextCursor
  }

  async function loadMeshes() {
    const current = version
    const result = await performFetch<StudioMesh[]>(
      '/api/art/queue/mesh-showcase',
      { cache: 'no-store' },
    )
    if (current === version && result.success)
      meshes.value = (result.data ?? []).filter(
        (mesh) => !mesh.isMature || userStore.showMature,
      )
  }

  async function pollBuild(current: number) {
    if (current !== version || !buildJobId.value) return
    const jobId = buildJobId.value
    const result = await performFetch<{ job: JobView }>(
      `/api/art/queue/${jobId}`,
      { cache: 'no-store' },
    )
    if (current !== version) return
    const job = result.success ? result.data?.job : null
    if (!job) {
      error.value = result.message || 'Could not check the 3D model.'
      if (result.status === 404 || result.status === 403) {
        buildJobId.value = null
        persistBuild()
        return
      }
      return later(pollBuild, current)
    }
    error.value = ''
    if (job.status === 'DONE') {
      buildJobId.value = null
      persistBuild()
      notice.value = '3D model ready to rig.'
      await loadMeshes()
      if (current === version) await chooseMesh(jobId)
      return
    }
    if (job.status === 'FAILED' || job.status === 'CANCELLED') {
      buildJobId.value = null
      persistBuild()
      notice.value = ''
      error.value = job.error || 'The 3D model failed.'
      return
    }
    notice.value =
      job.status === 'RUNNING'
        ? 'Building the 3D model.'
        : '3D model is in the queue.'
    later(pollBuild, current)
  }

  async function uploadOriginalArt(file: File) {
    const owner = userStore.user?.id
    if (!owner || !userStore.isAdmin || working.value) return false
    error.value = ''
    if (
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
      !file.size ||
      file.size > 15 * 1024 * 1024
    ) {
      error.value = 'Choose a JPEG, PNG, or WebP image up to 15 MB.'
      return false
    }

    const current = version
    const form = new FormData()
    form.append('file', file)
    form.append('galleryName', 'animator-studio')
    form.append('isPublic', 'false')
    form.append(
      'isMature',
      userStore.showMature && matureUpload.value ? 'true' : 'false',
    )
    working.value = true
    try {
      const result = await performFetch<{
        id: number
        userId: number
        isPublic: boolean
        isMature: boolean
      }>('/api/art/upload', { method: 'POST', body: form })
      if (current !== version || owner !== userStore.user?.id) return false
      const image = result.data
      if (
        !result.success ||
        !image ||
        !Number.isSafeInteger(image.id) ||
        image.id <= 0 ||
        image.userId !== owner ||
        image.isPublic !== false ||
        image.isMature !== (userStore.showMature && matureUpload.value)
      ) {
        error.value = result.message || 'Could not save a private reference.'
        return false
      }
      imageId.value = image.id
      return true
    } finally {
      working.value = false
    }
  }

  async function buildModel() {
    if (!imageId.value || working.value || buildJobId.value || rigActive.value)
      return
    working.value = true
    error.value = ''
    const seed = Math.floor(Math.random() * (2 ** 31 - 1))
    try {
      const result = await performFetch<{ jobId: number }>(
        '/api/art/queue/mesh-enqueue',
        {
          method: 'POST',
          body: JSON.stringify({
            requestKey: `animator-studio:${imageId.value}:${seed}`,
            payload: {
              media: 'mesh-3d',
              mesh3d: {
                schemaVersion: MESH3D_REVISION,
                profile: 'trellis2',
                referenceArtImageId: imageId.value,
                seed,
              },
            },
          }),
        },
      )
      if (!result.success || !result.data?.jobId) {
        error.value = result.message || 'The 3D request was not accepted.'
        return
      }
      buildJobId.value = result.data.jobId
      persistBuild()
      notice.value = '3D model is in the queue.'
    } finally {
      working.value = false
    }
    stop()
    later(pollBuild, version)
  }

  async function pollRig(current: number) {
    const id = meshId.value
    if (current !== version || !id) return
    const result = await performFetch<MeshRigView | null>(
      `/api/art/queue/${id}/rig`,
      { cache: 'no-store' },
    )
    if (current !== version) return
    if (!result.success) {
      error.value = result.message || 'Could not check the rig.'
      if (rigActive.value) later(pollRig, current)
      return
    }
    rig.value = result.data?.status ? result.data : null
    if (rig.value?.status === 'SUCCEEDED') return openRig(current)
    if (rigActive.value) later(pollRig, current)
  }

  async function chooseMesh(id: number) {
    stop()
    meshId.value = id
    rig.value = null
    error.value = ''
    await pollRig(version)
  }

  async function startRig() {
    const id = meshId.value
    if (!id || working.value || rigActive.value) return
    stop()
    working.value = true
    error.value = ''
    try {
      const result = await performFetch<MeshRigView>(
        `/api/art/queue/${id}/rig`,
        {
          method: 'POST',
          body: JSON.stringify({ credits: MESH_RIG_CREDITS }),
        },
        0,
        150_000,
      )
      if (!result.success || !result.data) {
        error.value = result.message || 'Rigging could not start.'
        return
      }
      rig.value = result.data
    } finally {
      working.value = false
    }
    later(pollRig, version)
  }

  async function openRig(current: number) {
    const id = meshId.value
    const mesh = meshes.value.find((item) => item.jobId === id)
    const token = userStore.token || userStore.user?.token || ''
    try {
      const response = await fetch(`/api/art/queue/${id}/rig?file=1`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(90_000),
      })
      if (
        !response.ok ||
        !(response.headers.get('content-type') || '').startsWith(
          'model/gltf-binary',
        )
      )
        throw new Error('The rigged model could not be loaded.')
      const url = URL.createObjectURL(await response.blob())
      if (current !== version) return URL.revokeObjectURL(url)
      clearOwnedPreview()
      release()
      ownedUrl = url
      character.value = {
        src: url,
        hair: '',
        makeup: '',
        label: mesh ? meshTitle(mesh) : `Model ${id}`,
      }
    } catch (reason) {
      if (current === version)
        error.value =
          reason instanceof Error ? reason.message : 'Loading failed.'
    }
  }

  async function openLibrary() {
    await Promise.all([loadImages(), loadMeshes()])
  }

  function resume() {
    stop()
    let saved: number
    try {
      saved = Number(window.localStorage.getItem(STORAGE_KEY))
    } catch {
      return
    }
    if (Number.isSafeInteger(saved) && saved > 0) {
      buildJobId.value = saved
      void pollBuild(version)
    }
  }

  function close() {
    setMatureLook(false)
    clearShelf()
    clearOwnedPreview()
    stop()
    release()
    look.value = { ...DEFAULT_ADULT_LOOK, gear: {} }
    character.value = { ...SERENDIPITY }
  }

  return {
    character,
    look,
    matureLook,
    canUseMatureLook,
    setMatureLook,
    matureUpload,
    clip,
    speed,
    faceName,
    face,
    clips,
    shapes,
    images,
    nextCursor,
    search,
    meshes,
    imageId,
    buildJobId,
    meshId,
    rig,
    rigActive,
    working,
    notice,
    error,
    shelfKind,
    ownedModels,
    unrealModels,
    classifying,
    classificationErrors,
    setImportClassification,
    canStagePrivate,
    shelfCursor,
    shelfLoading,
    previewLoading,
    previewOnly,
    chooseShelf,
    loadOwnedShelf,
    previewOwnedModel,
    clearOwnedPreview,
    meshTitle,
    loaded,
    showSerendipity,
    showDebbieRig,
    showAdultBase,
    setHair,
    setGear,
    setInsertable,
    loadImages,
    openLibrary,
    uploadOriginalArt,
    buildModel,
    chooseMesh,
    startRig,
    resume,
    close,
  }
})
