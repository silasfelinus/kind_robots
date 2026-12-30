import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import {
  DEFAULT_FIGURE,
  FIGURE_AGES,
  FIGURE_BODIES,
  FIGURE_BUILDS,
  FIGURE_ENGINES,
  FIGURE_POSES,
  FIGURE_STYLES,
  buildFigureArtRequest,
  figureRefusal,
  type FigureSpec,
} from '@/utils/figureForge'
import { MESH3D_REVISION, type Mesh3dProfile } from '@/utils/mesh3dArtJob'

type JobView = {
  status: string
  artImageId: number | null
  error: string | null
}
type Stage = 'idle' | 'image' | 'review' | 'mesh' | 'done'
type SavedForge = {
  spec: FigureSpec
  imageJobId: number | null
  imageId: number | null
  meshJobId: number | null
}

const STORAGE_KEY = 'kind-robots:figure-forge:v1'
const POLL_MS = 5000
const MAX_SEED = 2 ** 31 - 1

export const useFigureForgeStore = defineStore('figureForge', () => {
  const userStore = useUserStore()
  const spec = reactive<FigureSpec>({ ...DEFAULT_FIGURE })
  const profile = ref<Mesh3dProfile>('v2.1')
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

  const refusal = computed(() => figureRefusal(spec.details))
  const canUseMature = computed(() => userStore.showMature)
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

  function persist() {
    const saved: SavedForge = {
      spec: { ...spec },
      imageJobId: imageJobId.value,
      imageId: imageId.value,
      meshJobId: meshJobId.value,
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    } catch {
      return
    }
  }

  function restoreSpec(saved: Partial<FigureSpec> | undefined) {
    if (!saved) return
    if (saved.body && saved.body in FIGURE_BODIES) spec.body = saved.body
    if (saved.age && saved.age in FIGURE_AGES) spec.age = saved.age
    if (saved.build && saved.build in FIGURE_BUILDS) spec.build = saved.build
    if (saved.style && saved.style in FIGURE_STYLES) spec.style = saved.style
    if (saved.pose && saved.pose in FIGURE_POSES) spec.pose = saved.pose
    if (saved.engine && saved.engine in FIGURE_ENGINES)
      spec.engine = saved.engine
    if (typeof saved.details === 'string') spec.details = saved.details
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
    if (busy.value || refusal.value || !canUseMature.value) return
    stop()
    const current = version
    const seed = newSeed()
    const jobId = await submit(
      '/api/art/enqueue',
      buildFigureArtRequest(spec, `figure-forge:${Date.now()}:${seed}`, seed),
    )
    if (!jobId) return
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
    if (busy.value || !imageId.value) return
    stop()
    const current = version
    const seed = newSeed()
    const jobId = await submit('/api/art/queue/mesh-enqueue', {
      requestKey: `figure-forge:${imageId.value}:${seed}`,
      payload: {
        media: 'mesh-3d',
        mesh3d: {
          schemaVersion: MESH3D_REVISION,
          profile: profile.value,
          referenceArtImageId: imageId.value,
          seed,
        },
      },
    })
    if (!jobId) return
    releaseMesh()
    meshJobId.value = jobId
    jobStatus.value = 'PENDING'
    persist()
    schedule(current)
  }

  async function resume() {
    stop()
    const current = version
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as Partial<SavedForge>
        restoreSpec(saved.spec)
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

  function close() {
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
    stage,
    busy,
    createReference,
    createMesh,
    resume,
    close,
  }
})
