import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useAnimatorSceneStore } from '@/stores/animatorSceneStore'
import { useUserStore } from '@/stores/userStore'
import type { AnimatorScene } from '@/utils/animatorScene'

export type SavedSceneCard = {
  id: string
  name: string
  objects: number
  updatedAt: string
}
type SavedSceneHead = {
  id: string
  name: string
  revision: number
  hasPrevious: boolean
  blockers: { ref: string; reason: 'private' | 'mature' | 'unavailable' }[]
  share: {
    id: number
    visibility: 'SHARED' | 'PUBLIC'
    outdated: boolean
    live: boolean
  } | null
}
type OpenedScene = SavedSceneHead & {
  scene: AnimatorScene
  withheld: { ref: string; reason: 'mature' | 'unavailable' }[]
}

const API = '/api/animator-scenes'

function contents(scene: AnimatorScene) {
  return JSON.stringify({ ...scene, selectedId: null })
}

export const useAnimatorSavedSceneStore = defineStore(
  'animatorSavedScene',
  () => {
    const userStore = useUserStore()
    const sceneStore = useAnimatorSceneStore()
    const owner = computed(() =>
      userStore.isAdmin ? (userStore.user?.id ?? null) : null,
    )
    const scenes = ref<SavedSceneCard[]>([])
    const sharedWithMe = ref<{ id: number; name: string }[]>([])
    const current = ref<SavedSceneHead | null>(null)
    const withheld = ref(0)
    const savedContents = ref('')
    const busy = ref(false)
    const notice = ref('')
    const error = ref('')
    let session = 0

    const dirty = computed(() =>
      current.value
        ? contents(sceneStore.scene) !== savedContents.value
        : sceneStore.scene.instances.length > 0,
    )
    const canSave = computed(
      () => !busy.value && owner.value !== null && !withheld.value,
    )

    function detach() {
      current.value = null
      withheld.value = 0
      savedContents.value = ''
    }

    function clear() {
      session++
      scenes.value = []
      sharedWithMe.value = []
      busy.value = false
      notice.value = ''
      error.value = ''
      detach()
    }

    watch(owner, clear, { flush: 'sync' })

    async function request<T>(url: string, options: RequestInit = {}) {
      if (owner.value === null || busy.value) return null
      const started = session
      busy.value = true
      notice.value = ''
      error.value = ''
      const result = await performFetch<T>(url, {
        cache: 'no-store',
        ...options,
      })
      if (started !== session) return null
      busy.value = false
      if (result.success && result.data) return result.data
      error.value = result.message || 'Saved scenes are unavailable right now.'
      return null
    }

    function send<T>(url: string, method: string, body: unknown) {
      return request<T>(url, { method, body: JSON.stringify(body) })
    }

    function show(opened: OpenedScene) {
      const { scene, withheld: missing, ...head } = opened
      if (!sceneStore.restore(JSON.stringify(scene))) {
        error.value = 'This scene could not be opened in the studio.'
        return false
      }
      current.value = head
      withheld.value = missing.length
      savedContents.value = contents(sceneStore.scene)
      return true
    }

    async function load() {
      const found = await request<SavedSceneCard[]>(API)
      if (!found) return
      scenes.value = found
      const shared = await request<{ id: number; name: string }[]>(
        `${API}/shared`,
      )
      if (shared) sharedWithMe.value = shared
    }

    async function save(name: string, asCopy = false) {
      const target = asCopy ? null : current.value
      if (target && withheld.value) return false
      const scene = sceneStore.scene
      const sent = contents(scene)
      const saved = target
        ? await send<SavedSceneHead>(`${API}/${target.id}`, 'PUT', {
            name,
            scene,
            expectedRevision: target.revision,
          })
        : await send<SavedSceneHead>(API, 'POST', { name, scene })
      if (!saved) return false
      current.value = saved
      withheld.value = 0
      savedContents.value = sent
      await load()
      if (!error.value) notice.value = `Saved “${saved.name}”.`
      return true
    }

    async function open(id: string) {
      const opened = await request<OpenedScene>(`${API}/${id}`)
      return opened ? show(opened) : false
    }

    async function restorePrevious() {
      const target = current.value
      if (!target) return false
      const opened = await send<OpenedScene>(
        `${API}/${target.id}/restore`,
        'POST',
        { expectedRevision: target.revision },
      )
      if (!opened || !show(opened)) return false
      notice.value = 'The earlier version is back.'
      return true
    }

    async function openShared(id: number) {
      const shared = await request<{ name: string; scene: AnimatorScene }>(
        `${API}/shared/${id}`,
      )
      if (!shared) return false
      if (!sceneStore.restore(JSON.stringify(shared.scene))) {
        error.value = 'This scene could not be opened in the studio.'
        return false
      }
      detach()
      notice.value = `Opened “${shared.name}”. Save it to keep your own copy.`
      return true
    }

    async function setVisibility(visibility: 'PRIVATE' | 'SHARED') {
      const target = current.value
      if (!target) return false
      const url = `${API}/${target.id}/share`
      const head =
        visibility === 'PRIVATE'
          ? await request<SavedSceneHead>(url, { method: 'DELETE' })
          : await send<SavedSceneHead>(url, 'PUT', {
              visibility,
              expectedRevision: target.revision,
            })
      if (!head) return false
      current.value = head
      return true
    }

    async function remove(id: string) {
      const removed = await request<{ id: string }>(`${API}/${id}`, {
        method: 'DELETE',
      })
      if (!removed) return false
      scenes.value = scenes.value.filter((scene) => scene.id !== id)
      if (current.value?.id === id) detach()
      return true
    }

    function startNew() {
      sceneStore.clear()
      detach()
      notice.value = ''
      error.value = ''
    }

    return {
      owner,
      scenes,
      sharedWithMe,
      current,
      withheld,
      busy,
      notice,
      error,
      dirty,
      canSave,
      load,
      save,
      open,
      restorePrevious,
      setVisibility,
      openShared,
      remove,
      startNew,
    }
  },
)
