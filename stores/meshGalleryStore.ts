import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'

export type PublicMesh = {
  id: number
  title: string
  bytes: number
  sha256: string
  approvedAt: string
  runtime: { bytes: number; sha256: string; triangles: number } | null
}

const MAX_MESH_BYTES = 64 * 1024 * 1024

export const useMeshGalleryStore = defineStore('meshGallery', () => {
  const meshes = ref<PublicMesh[]>([])
  const selectedId = ref<number | null>(null)
  const modelUrl = ref('')
  const listState = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const modelState = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
  let modelVersion = 0

  const selected = computed(
    () => meshes.value.find((mesh) => mesh.id === selectedId.value) ?? null,
  )

  function releaseModel() {
    if (modelUrl.value) URL.revokeObjectURL(modelUrl.value)
    modelUrl.value = ''
  }

  async function select(id: number) {
    const mesh = meshes.value.find((item) => item.id === id)
    if (!mesh) return
    const version = ++modelVersion
    selectedId.value = id
    releaseModel()
    const bytes = mesh.runtime?.bytes ?? mesh.bytes
    if (bytes > MAX_MESH_BYTES) {
      modelState.value = 'error'
      return
    }
    modelState.value = 'loading'
    try {
      const path = mesh.runtime ? 'runtime' : 'model'
      const response = await fetch(`/api/art/meshes/${id}/${path}`, {
        signal: AbortSignal.timeout(60000),
      })
      if (
        version !== modelVersion ||
        !response.ok ||
        !/^model\/gltf-binary(;|$)/i.test(
          response.headers.get('content-type') || '',
        )
      ) {
        if (version === modelVersion) modelState.value = 'error'
        return
      }
      const blob = await response.blob()
      if (version !== modelVersion) return
      if (blob.size !== bytes) {
        modelState.value = 'error'
        return
      }
      modelUrl.value = URL.createObjectURL(blob)
      modelState.value = 'ready'
    } catch {
      if (version === modelVersion) modelState.value = 'error'
    }
  }

  async function load() {
    listState.value = 'loading'
    try {
      const result = await performFetch<PublicMesh[]>('/api/art/meshes')
      if (!result.success || !Array.isArray(result.data)) {
        listState.value = 'error'
        return
      }
      meshes.value = result.data
      listState.value = 'ready'
      const first = meshes.value[0]
      if (first && selectedId.value === null) await select(first.id)
    } catch {
      listState.value = 'error'
    }
  }

  function clear() {
    modelVersion++
    releaseModel()
    meshes.value = []
    selectedId.value = null
    listState.value = 'idle'
    modelState.value = 'idle'
  }

  return {
    meshes,
    selected,
    selectedId,
    modelUrl,
    listState,
    modelState,
    load,
    select,
    clear,
  }
})
