import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { useUserStore } from './userStore'
import {
  SF_FRONT_ART_IDS,
  type SfFrontArtKey,
} from '~/utils/superfamous/art'

type SfFrontImages = Partial<Record<SfFrontArtKey, string>>

const KEYS = Object.keys(SF_FRONT_ART_IDS) as SfFrontArtKey[]

export const useSuperfamousArtStore = defineStore('superfamousArt', () => {
  const images = shallowRef<SfFrontImages>({})
  let generation = 0
  let tokenUsed = ''

  function clear() {
    generation += 1
    if (import.meta.client)
      for (const src of Object.values(images.value))
        if (src) URL.revokeObjectURL(src)
    images.value = {}
    tokenUsed = ''
  }

  function src(key: SfFrontArtKey): string | null {
    return images.value[key] ?? null
  }

  async function load() {
    if (!import.meta.client) return
    const user = useUserStore()
    const token = user.token || user.user?.token || ''
    if (token === tokenUsed) return
    clear()
    if (!token) return
    tokenUsed = token
    const requestGeneration = generation
    const remaining = [...KEYS]
    async function worker() {
      while (requestGeneration === generation && remaining.length) {
        const key = remaining.shift()!
        const id = SF_FRONT_ART_IDS[key]
        let url = ''
        try {
          const response = await fetch(`/api/art/images/${id}/file`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (
            !response.ok ||
            !(response.headers.get('content-type') ?? '').startsWith('image/')
          )
            continue
          const bytes = await response.blob()
          if (requestGeneration !== generation) return
          url = URL.createObjectURL(bytes)
          const image = new Image()
          image.src = url
          await image.decode()
          if (requestGeneration !== generation) {
            URL.revokeObjectURL(url)
            return
          }
          images.value = { ...images.value, [key]: url }
        } catch {
          if (url) URL.revokeObjectURL(url)
        }
      }
    }
    await Promise.all([worker(), worker(), worker()])
  }

  return { images, src, load, clear }
})
