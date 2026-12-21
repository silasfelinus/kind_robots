import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useUserStore } from '@/stores/userStore'

type ImportChoice = {
  id: string
  status: 'ready-for-review' | 'registered' | 'held'
  catalogId: number | null
  review: {
    runtimeSha256: string
    bytes: number
    triangles: number
    objectPath: string
  } | null
}

export const useHolodeckImportStore = defineStore('holodeckImport', () => {
  const user = useUserStore()
  const choices = ref<ImportChoice[]>([])
  const selected = ref<ImportChoice | null>(null)
  const previewUrl = ref('')
  const nextCursor = ref<string | null>(null)
  const loading = ref(false)
  const previewLoading = ref(false)
  const approving = ref(false)
  const error = ref('')
  let generation = 0

  function headers() {
    const token = user.token || user.user?.token
    if (!user.isAdmin || !token)
      throw new Error('Administrator sign-in required.')
    return { Authorization: `Bearer ${token}` }
  }
  function releasePreview() {
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = ''
    selected.value = null
    previewLoading.value = false
  }
  function clear() {
    generation++
    releasePreview()
    choices.value = []
    nextCursor.value = null
    error.value = ''
    loading.value = false
    approving.value = false
  }

  async function load(cursor?: string) {
    const version = ++generation
    releasePreview()
    loading.value = true
    error.value = ''
    try {
      const response = await fetch(
        '/api/art/meshes/import-candidates' +
          (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''),
        {
          headers: headers(),
          cache: 'no-store',
          signal: AbortSignal.timeout(30_000),
        },
      )
      const result = await response.json()
      if (version !== generation || !user.isAdmin) return
      if (!response.ok || !result.success || !Array.isArray(result.data))
        throw new Error('Import catalog unavailable.')
      choices.value = result.data
      nextCursor.value =
        typeof result.nextCursor === 'string' ? result.nextCursor : null
    } catch {
      if (version === generation)
        error.value =
          'Import catalog unavailable. Check the configured private delivery storage.'
    } finally {
      if (version === generation) loading.value = false
    }
  }

  async function preview(choice: ImportChoice) {
    if (!choice.review || choice.status === 'held') return
    const version = ++generation
    releasePreview()
    selected.value = choice
    previewLoading.value = true
    error.value = ''
    try {
      const response = await fetch(
        '/api/art/meshes/import-candidates/' + choice.id + '/model',
        {
          headers: headers(),
          cache: 'no-store',
          signal: AbortSignal.timeout(30_000),
        },
      )
      if (
        !response.ok ||
        response.headers.get('etag') !==
          '"' + choice.review.runtimeSha256 + '"' ||
        !response.headers.get('content-type')?.startsWith('model/gltf-binary')
      )
        throw new Error('Candidate unavailable.')
      const blob = await response.blob()
      if (blob.size !== choice.review.bytes || blob.size > 16 * 1024 * 1024)
        throw new Error('Candidate size changed.')
      if (version !== generation || !user.isAdmin) return
      previewUrl.value = URL.createObjectURL(blob)
    } catch {
      if (version === generation)
        error.value = 'Could not load the private model.'
    } finally {
      if (version === generation) previewLoading.value = false
    }
  }

  async function approve(title: string) {
    const choice = selected.value
    if (
      !previewUrl.value ||
      !choice?.review ||
      choice.status !== 'ready-for-review' ||
      !title.trim() ||
      approving.value
    )
      return
    const version = generation
    approving.value = true
    error.value = ''
    try {
      const response = await fetch('/api/art/meshes/import-candidates', {
        method: 'POST',
        headers: { ...headers(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceSha256: choice.id,
          runtimeSha256: choice.review.runtimeSha256,
          title: title.trim(),
        }),
      })
      const result = await response.json()
      if (version !== generation || !user.isAdmin) return
      if (
        !response.ok ||
        !result.success ||
        !Number.isSafeInteger(result.data?.id)
      )
        throw new Error('Registration rejected.')
      const registered = {
        ...choice,
        status: 'registered' as const,
        catalogId: result.data.id,
      }
      choices.value = choices.value.map((item) =>
        item.id === choice.id ? registered : item,
      )
      selected.value = registered
    } catch {
      if (version === generation)
        error.value =
          'Registration refused; reload and review the current candidate.'
    } finally {
      if (version === generation) approving.value = false
    }
  }

  return {
    choices,
    selected,
    previewUrl,
    nextCursor,
    loading,
    previewLoading,
    approving,
    error,
    load,
    preview,
    approve,
    clear,
  }
})
