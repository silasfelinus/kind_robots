import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import {
  DEFAULT_FIGURE,
  FIGURE_VIEW_ORDER,
  type FigureView,
  figureRefusal,
  type FigureSpec,
} from '@/utils/figureForge'
type StudioMeshProfile = 'mv-turbo' | 'trellis2'

type JobView = {
  status: string
  artImageId: number | null
  error: string | null
}
type Stage = 'idle' | 'image' | 'review' | 'mesh' | 'done'
type SavedForge = {
  imageJobId: number | null
  imageId: number | null
  meshJobId: number | null
}

const STORAGE_KEY = 'kind-robots:figure-forge:v2'
const POLL_MS = 5000
const MAX_SEED = 2 ** 31 - 1

export const useFigureForgeStore = defineStore('figureForge', () => {
  const userStore = useUserStore()
  const spec = reactive<FigureSpec>({ ...DEFAULT_FIGURE })
  const profile = ref<StudioMeshProfile>('mv-turbo')
  const activeView = ref<FigureView>('front')
  const viewOrder = FIGURE_VIEW_ORDER
  const referenceSources = ref<string[]>([])
  const sourceImageBase64 = ref('')
  const preparingReferences = ref(false)
  let referenceVersion = 0
  const showMature = computed(() => userStore.showMature)
  const accountId = computed(() => userStore.user?.id)
  const sheetClass = computed(() =>
    spec.variant === 'anatomy'
      ? 'anatomy'
      : spec.markMature
        ? 'clothed-mature'
        : 'clothed',
  )
  const storageKey = () =>
    accountId.value
      ? `${STORAGE_KEY}:${accountId.value}:${sheetClass.value}:${activeView.value}`
      : null
  const imageJobId = ref<number | null>(null)
  const imageId = ref<number | null>(null)
  const meshJobId = ref<number | null>(null)
  const imageUrl = ref('')
  const meshUrl = ref('')
  const jobStatus = ref('')
  const submitting = ref(false)
  const error = ref('')
  let timer: ReturnType<typeof setTimeout> | null = null
  let version = 0

  const refusal = computed(() => figureRefusal(spec, !!sourceImageBase64.value))
  const canUseMature = computed(
    () => sheetClass.value === 'clothed' || showMature.value,
  )
  const stage = computed<Stage>(() => {
    if (meshUrl.value) return 'done'
    if (meshJobId.value) return 'mesh'
    if (imageId.value) return 'review'
    if (imageJobId.value) return 'image'
    return 'idle'
  })
  const busy = computed(
    () => submitting.value || stage.value === 'image' || stage.value === 'mesh',
  )

  const canCreateReference = computed(
    () =>
      !!accountId.value &&
      !busy.value &&
      !preparingReferences.value &&
      canUseMature.value &&
      !refusal.value,
  )

  function persist() {
    const key = storageKey()
    if (!key) return
    const saved: SavedForge = {
      imageJobId: imageJobId.value,
      imageId: imageId.value,
      meshJobId: meshJobId.value,
    }
    try {
      window.localStorage.setItem(key, JSON.stringify(saved))
    } catch {
      return
    }
  }

  function clearReferenceFiles() {
    referenceVersion++
    preparingReferences.value = false
    referenceSources.value.forEach((url) => URL.revokeObjectURL(url))
    referenceSources.value = []
    sourceImageBase64.value = ''
  }

  async function referenceJpeg(files: Blob[]) {
    const canvas = document.createElement('canvas')
    const multi = files.length > 1
    canvas.width = 1024
    canvas.height = files.length === 2 ? 512 : 1024
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image preparation is unavailable.')
    context.fillStyle = '#ddd'
    context.fillRect(0, 0, canvas.width, canvas.height)
    for (const [index, file] of files.entries()) {
      const bitmap = await createImageBitmap(file)
      try {
        if (
          !bitmap.width ||
          !bitmap.height ||
          bitmap.width * bitmap.height > 40000000
        )
          throw new Error('Choose reference images smaller than 40 megapixels.')
        const size = multi ? 512 : 1024
        const ratio = Math.min(size / bitmap.width, size / bitmap.height)
        const width = bitmap.width * ratio
        const height = bitmap.height * ratio
        context.drawImage(
          bitmap,
          (index % 2) * size + (size - width) / 2,
          Math.floor(index / 2) * size + (size - height) / 2,
          width,
          height,
        )
      } finally {
        bitmap.close()
      }
    }
    return canvas.toDataURL('image/jpeg', 0.86)
  }

  async function setReferenceFiles(files: File[]) {
    if (submitting.value || !files.length) return
    if (spec.variant !== 'clothed') {
      error.value = 'Photo references are only available for clothed sheets.'
      return
    }
    if (
      files.length > 4 ||
      files.some(
        (file) =>
          !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
          file.size > 12 * 1024 * 1024,
      )
    ) {
      error.value =
        'Choose up to four JPEG, PNG, or WebP images, each at most 12 MB.'
      return
    }
    const current = ++referenceVersion
    preparingReferences.value = true
    error.value = ''
    try {
      const jpeg = await referenceJpeg(files)
      if (current !== referenceVersion) return
      clearReferenceFiles()
      referenceSources.value = files.map((file) => URL.createObjectURL(file))
      sourceImageBase64.value = jpeg
    } catch {
      if (current === referenceVersion)
        error.value = 'Could not prepare those reference images.'
    } finally {
      if (current === referenceVersion) preparingReferences.value = false
    }
  }

  function releaseMesh() {
    if (meshUrl.value) URL.revokeObjectURL(meshUrl.value)
    meshUrl.value = ''
  }

  function releaseImage() {
    if (imageUrl.value) URL.revokeObjectURL(imageUrl.value)
    imageUrl.value = ''
  }

  function stop() {
    version++
    if (timer) clearTimeout(timer)
    timer = null
  }

  async function fetchFile(path: string, type: string) {
    const token = userStore.token || userStore.user?.token || ''
    const response = await fetch(path, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(60000),
    })
    if (
      !response.ok ||
      !(response.headers.get('content-type') || '').startsWith(type)
    )
      throw new Error('The finished file could not be loaded.')
    return URL.createObjectURL(await response.blob())
  }

  async function showImage(current: number) {
    if (!imageId.value) return
    const url = await fetchFile(
      `/api/art/images/${imageId.value}/file`,
      'image/',
    )
    if (current !== version) return URL.revokeObjectURL(url)
    releaseImage()
    imageUrl.value = url
  }

  async function showMesh(current: number) {
    const url = await fetchFile(
      `/api/art/queue/${meshJobId.value}/mesh`,
      'model/gltf-binary',
    )
    if (current !== version) return URL.revokeObjectURL(url)
    releaseMesh()
    meshUrl.value = url
  }

  function clearJob(meshing: boolean) {
    if (meshing) meshJobId.value = null
    else imageJobId.value = null
    persist()
  }

  function schedule(current: number) {
    if (current !== version) return
    timer = setTimeout(() => void poll(current), POLL_MS)
  }

  async function poll(current: number) {
    const meshing = meshJobId.value !== null
    const jobId = meshJobId.value ?? imageJobId.value
    if (current !== version || !jobId) return
    const result = await performFetch<{ job: JobView }>(
      `/api/art/queue/${jobId}`,
      { cache: 'no-store' },
    )
    if (current !== version) return
    const job = result.success ? result.data?.job : null
    if (!job) {
      error.value = result.message || 'Could not check the job.'
      if (result.status === 404 || result.status === 403) {
        clearJob(meshing)
        return
      }
      return schedule(current)
    }
    error.value = ''
    jobStatus.value = job.status
    if (job.status === 'FAILED' || job.status === 'CANCELLED') {
      error.value = job.error || `The job was ${job.status.toLowerCase()}.`
      clearJob(meshing)
      return
    }
    if (job.status !== 'DONE') return schedule(current)
    try {
      if (meshing) await showMesh(current)
      else {
        if (!job.artImageId)
          throw new Error('The job finished without an image.')
        imageId.value = job.artImageId
        persist()
        await showImage(current)
      }
    } catch (reason) {
      if (current !== version) return
      error.value = reason instanceof Error ? reason.message : 'Loading failed.'
      clearJob(meshing)
    }
  }

  async function submit(url: string, body: unknown): Promise<number | null> {
    submitting.value = true
    error.value = ''
    try {
      const result = await performFetch<{ jobId: number }>(url, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      if (!result.success || !result.data?.jobId) {
        error.value = result.message || 'The request was not accepted.'
        return null
      }
      return result.data.jobId
    } finally {
      submitting.value = false
    }
  }

  function newSeed() {
    return Math.floor(Math.random() * MAX_SEED)
  }

  async function createReference() {
    if (!canCreateReference.value) return
    stop()
    const current = version
    const seed = newSeed()
    let source = sourceImageBase64.value
    // A reviewed front view gives text-only characters an identity anchor.
    if (!source && spec.variant === 'clothed' && activeView.value !== 'front') {
      submitting.value = true
      try {
        const key = `${STORAGE_KEY}:${accountId.value}:${sheetClass.value}:front`
        const front = JSON.parse(
          window.localStorage.getItem(key) ?? 'null',
        ) as SavedForge | null
        if (!front?.imageId)
          throw new Error('Generate and review the front view first.')
        const url = await fetchFile(
          `/api/art/images/${front.imageId}/file`,
          'image/',
        )
        try {
          source = await referenceJpeg([await (await fetch(url)).blob()])
        } finally {
          URL.revokeObjectURL(url)
        }
      } catch (reason) {
        if (current === version)
          error.value =
            reason instanceof Error
              ? reason.message
              : 'Could not load the front view.'
        return
      } finally {
        submitting.value = false
      }
    }
    if (current !== version) return
    const jobId = await submit('/api/art/enqueue', {
      figureForge: {
        spec: { ...spec },
        view: activeView.value,
        requestKey: `figure-forge:${crypto.randomUUID()}`,
        seed,
        ...(source ? { sourceImageBase64: source } : {}),
      },
    })
    if (!jobId || current !== version) return
    releaseImage()
    releaseMesh()
    imageId.value = null
    meshJobId.value = null
    imageJobId.value = jobId
    jobStatus.value = 'PENDING'
    persist()
    schedule(current)
  }

  async function createMesh() {
    if (busy.value || !canUseMature.value || !imageId.value || !imageUrl.value)
      return
    stop()
    const current = version
    const jobId = await submit('/api/chat-threads/mesh', {
      requestKey: `chat-mesh:${crypto.randomUUID()}`,
      referenceArtImageId: imageId.value,
      profile: profile.value,
    })
    if (!jobId || current !== version) return
    releaseMesh()
    meshJobId.value = jobId
    jobStatus.value = 'PENDING'
    persist()
    schedule(current)
  }

  async function resume() {
    stop()
    const current = version
    releaseImage()
    releaseMesh()
    imageJobId.value = null
    imageId.value = null
    meshJobId.value = null
    jobStatus.value = ''
    error.value = ''
    if (!storageKey() || !canUseMature.value) return
    try {
      const raw = window.localStorage.getItem(storageKey()!)
      if (raw) {
        const saved = JSON.parse(raw) as Partial<SavedForge>
        imageJobId.value = saved.imageJobId ?? null
        imageId.value = saved.imageId ?? null
        meshJobId.value = saved.meshJobId ?? null
      }
      if (imageId.value) await showImage(current)
    } catch {
      if (current === version)
        error.value = 'The last figure could not be reloaded.'
    }
    if (meshJobId.value || (imageJobId.value && !imageId.value))
      await poll(current)
  }

  function setActiveView(view: FigureView) {
    if (viewOrder.includes(view) && !submitting.value) activeView.value = view
  }

  watch(
    [activeView, sheetClass, showMature],
    () => {
      if (!import.meta.client) return
      if (spec.variant === 'anatomy') clearReferenceFiles()
      void resume()
    },
    { flush: 'sync' },
  )
  watch(
    accountId,
    () => {
      clearReferenceFiles()
      if (import.meta.client) void resume()
    },
    { flush: 'sync' },
  )

  function close() {
    clearReferenceFiles()
    stop()
    releaseImage()
    releaseMesh()
  }

  return {
    spec,
    profile,
    imageId,
    meshJobId,
    imageUrl,
    meshUrl,
    jobStatus,
    submitting,
    error,
    refusal,
    canUseMature,
    showMature,
    canCreateReference,
    activeView,
    viewOrder,
    setActiveView,
    referenceSources,
    preparingReferences,
    setReferenceFiles,
    clearReferenceFiles,
    stage,
    busy,
    createReference,
    createMesh,
    resume,
    close,
  }
})
