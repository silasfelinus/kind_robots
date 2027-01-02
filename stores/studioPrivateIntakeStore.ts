import { defineStore } from 'pinia'
import { ref, shallowRef, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'

type Rights = 'owner-original' | 'owner-authorized-private'
type Review = {
  sourceSha256: string
  runtimeSha256: string
  bytes: number
  triangles: number
  joints: number
  clips: number
}

const STAGE_URL = '/api/art/meshes/studio-imports/stage'
const APPROVAL_URL = '/api/art/meshes/import-candidates'
const MAX_BYTES = 16 * 1024 * 1024

export const useStudioPrivateIntakeStore = defineStore(
  'studio-private-intake',
  () => {
    const user = useUserStore()
    const file = shallowRef<File | null>(null)
    const title = ref('')
    const rights = ref<Rights | ''>('')
    const generalAudience = ref(false)
    const review = ref<Review | null>(null)
    const working = ref(false)
    const error = ref('')
    let request: AbortController | null = null

    function reset() {
      request?.abort()
      request = null
      file.value = null
      title.value = ''
      rights.value = ''
      generalAudience.value = false
      review.value = null
      working.value = false
      error.value = ''
    }

    watch(
      [() => user.user?.id, () => user.isAdmin, () => user.showMature],
      reset,
      { flush: 'sync' },
    )

    function choose(value: File | null) {
      reset()
      if (!value) return
      if (
        !value.name.toLowerCase().endsWith('.glb') ||
        value.size === 0 ||
        value.size > MAX_BYTES
      ) {
        error.value = 'Choose one GLB up to 16 MiB.'
        return
      }
      file.value = value
      title.value = value.name.slice(0, -4).trim().slice(0, 80)
    }

    async function send<T>(url: string, headers: HeadersInit, body: BodyInit) {
      const token = user.token || user.user?.token
      if (
        !user.user?.id ||
        !user.isAdmin ||
        user.showMature ||
        !token ||
        working.value
      )
        return null
      const current = new AbortController()
      request = current
      working.value = true
      error.value = ''
      try {
        const auth = new Headers(headers)
        auth.set('Authorization', 'Bearer ' + token)
        const response = await fetch(url, {
          method: 'POST',
          headers: auth,
          body,
          signal: current.signal,
          cache: 'no-store',
        })
        const result = (await response.json()) as {
          success?: boolean
          data?: T
          message?: string
        }
        if (request !== current) return null
        if (!response.ok || !result.success || !result.data) {
          error.value =
            result.message || 'Private import could not be completed.'
          return null
        }
        return { data: result.data, current }
      } catch {
        if (request === current)
          error.value = 'Private import could not be completed.'
        return null
      } finally {
        if (request === current) {
          working.value = false
        }
      }
    }

    async function stage() {
      if (!file.value || !rights.value || !generalAudience.value) return
      const result = await send<Review>(
        STAGE_URL,
        {
          'Content-Type': 'model/gltf-binary',
          'X-Studio-Private-Rights': rights.value,
          'X-Studio-General-Audience': 'confirmed',
        },
        file.value,
      )
      if (result && request === result.current) review.value = result.data
    }

    async function add() {
      if (!review.value || !title.value.trim()) return false
      const result = await send<{ id: number }>(
        APPROVAL_URL,
        { 'Content-Type': 'application/json' },
        JSON.stringify({
          studio: true,
          producer: 'owner-staged-glb',
          sourceSha256: review.value.sourceSha256,
          runtimeSha256: review.value.runtimeSha256,
          title: title.value.trim(),
        }),
      )
      if (!result || request !== result.current) return false
      reset()
      return true
    }

    return {
      file,
      title,
      rights,
      generalAudience,
      review,
      working,
      error,
      reset,
      choose,
      stage,
      add,
    }
  },
)
