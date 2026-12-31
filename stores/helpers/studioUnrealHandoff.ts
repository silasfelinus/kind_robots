import { ref, watch } from 'vue'

import { studioUnrealSource } from '../../utils/studioUnrealHandoff'

type Review = {
  title: string
  runtimeSha256: string
  bytes: number
  triangles: number
  catalogId: number | null
}

type StudioIdentity = {
  isAdmin: boolean
  token?: string
  user?: { id: number; token?: string | null } | null
}

export function makeStudioUnrealHandoff(user: StudioIdentity) {
  const pending = ref(false)
  const adding = ref(false)
  const active = ref(false)
  const previewUrl = ref('')
  const previewReady = ref(false)
  const review = ref<Review | null>(null)
  const error = ref('')
  let source = ''
  let request: AbortController | null = null

  function clear() {
    request?.abort()
    request = null
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    source = ''
    previewUrl.value = ''
    previewReady.value = false
    review.value = null
    error.value = ''
    active.value = false
    pending.value = false
    adding.value = false
  }

  watch([() => user.user?.id, () => user.isAdmin], clear, { flush: 'sync' })

  function authHeaders() {
    const token = user.token || user.user?.token
    if (!token || !user.user?.id || !user.isAdmin)
      throw new Error('Sign-in required')
    return { Authorization: `Bearer ${token}` }
  }

  async function open(hash: string) {
    const id = studioUnrealSource(hash)
    if (!id) return
    clear()
    active.value = true
    pending.value = true
    const controller = new AbortController()
    request = controller
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(30_000),
    ])
    try {
      const headers = authHeaders()
      const endpoint = `/api/art/meshes/studio-imports/${id}/review`
      const metadata = await fetch(endpoint, {
        headers,
        signal,
        cache: 'no-store',
      })
      if (!metadata.ok) throw new Error('Unavailable')
      const result = await metadata.json()
      const item = result.data as Review
      if (
        !result.success ||
        !item ||
        typeof item.title !== 'string' ||
        !/^[a-f0-9]{64}$/.test(item.runtimeSha256) ||
        !Number.isSafeInteger(item.bytes) ||
        item.bytes <= 0 ||
        item.bytes > 16 * 1024 * 1024
      )
        throw new Error('Bad review metadata')
      if (signal.aborted || request !== controller) return
      const preview = await fetch(endpoint + '?view=preview', {
        headers,
        signal,
        cache: 'no-store',
      })
      if (
        !preview.ok ||
        preview.headers.get('etag') !== `"${item.runtimeSha256}"` ||
        !preview.headers.get('content-type')?.startsWith('model/gltf-binary')
      )
        throw new Error('Unavailable')
      const blob = await preview.blob()
      if (request !== controller) return
      if (blob.size !== item.bytes || signal.aborted)
        throw new Error('Preview changed')
      previewUrl.value = URL.createObjectURL(blob)
      review.value = item
      source = id
    } catch {
      if (request === controller)
        error.value =
          'A prepared private preview is unavailable for this model. Some Vault models still need a Studio-ready copy.'
    } finally {
      if (request === controller) pending.value = false
    }
  }

  async function add() {
    const item = review.value
    const controller = request
    if (
      !item ||
      item.catalogId !== null ||
      !previewReady.value ||
      !previewUrl.value ||
      !controller ||
      adding.value
    )
      return false
    adding.value = true
    error.value = ''
    try {
      const response = await fetch('/api/art/meshes/import-candidates', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(30_000),
        ]),
        cache: 'no-store',
        body: JSON.stringify({
          studio: true,
          sourceSha256: source,
          runtimeSha256: item.runtimeSha256,
          title: item.title,
        }),
      })
      const result = await response.json()
      if (request !== controller) return false
      if (
        !response.ok ||
        !result.success ||
        !Number.isSafeInteger(result.data?.id)
      )
        throw new Error('Registration rejected')
      review.value = { ...item, catalogId: result.data.id }
      return true
    } catch {
      if (request === controller)
        error.value =
          'The model could not be added. Its approval, entitlement or prepared copy may have changed.'
      return false
    } finally {
      if (request === controller) adding.value = false
    }
  }

  function loaded() {
    if (previewUrl.value) previewReady.value = true
  }

  function failed() {
    if (!previewUrl.value) return
    previewReady.value = false
    error.value = 'The prepared preview could not be shown. Nothing was added.'
  }

  return {
    active,
    pending,
    adding,
    review,
    previewUrl,
    previewReady,
    error,
    open,
    add,
    clear,
    loaded,
    failed,
  }
}
