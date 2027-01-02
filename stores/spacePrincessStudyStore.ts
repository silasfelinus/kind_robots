import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useUserStore } from '@/stores/userStore'

interface StudySubject {
  key: string
  label: string
}

interface StudyCell {
  imageId: number
  style: string
  checkpoint: string
}

interface StudySet {
  available: StudySubject[]
  selected: StudySubject
  cells: StudyCell[]
}

type StudyMedia = { status: 'ready'; url: string } | { status: 'unavailable' }

export const useSpacePrincessStudyStore = defineStore(
  'space-princess-studies',
  () => {
    const user = useUserStore()
    const comparison = ref<StudySet | null>(null)
    const media = ref<Record<number, StudyMedia>>({})
    const loading = ref(false)
    const failed = ref(false)
    let active: AbortController | undefined
    const objectUrls = new Set<string>()

    function clear() {
      active?.abort()
      active = undefined
      for (const url of objectUrls) URL.revokeObjectURL(url)
      objectUrls.clear()
      comparison.value = null
      media.value = {}
      loading.value = false
      failed.value = false
    }

    async function load(round: 1 | 2, subject: string) {
      clear()
      const token = user.token || user.user?.token
      const account = user.user?.id
      if (!user.isLoggedIn || !user.isAdmin || !account || !token) return

      const controller = new AbortController()
      active = controller
      const isCurrent = () =>
        active === controller &&
        !controller.signal.aborted &&
        user.isLoggedIn &&
        user.isAdmin &&
        user.user?.id === account &&
        (user.token || user.user?.token) === token

      const init: RequestInit = {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
        signal: controller.signal,
      }

      const loadThumbnail = async (id: number) => {
        if (!isCurrent()) return
        let url: string | undefined
        try {
          const response = await fetch(
            `/api/art/image/${id}/thumbnail?showMature=false`,
            init,
          )
          if (
            !response.ok ||
            !/^image\/(webp|png|jpe?g)(?:;|$)/i.test(
              response.headers.get('content-type') || '',
            )
          )
            throw new Error('Image unavailable')
          const blob = await response.blob()
          if (!isCurrent()) return
          url = URL.createObjectURL(blob)
          objectUrls.add(url)
          const image = new Image()
          image.src = url
          await image.decode()
          if (!isCurrent()) return
          media.value[id] = { status: 'ready', url }
        } catch {
          if (url && objectUrls.delete(url)) URL.revokeObjectURL(url)
          if (isCurrent()) media.value[id] = { status: 'unavailable' }
        }
      }

      loading.value = true
      try {
        const query = new URLSearchParams({ round: String(round), subject })
        const response = await fetch(
          `/api/admin/space-princess/studies?${query}`,
          init,
        )
        if (!response.ok) throw new Error('Comparison unavailable')
        const result = (await response.json()) as {
          success: boolean
          viewerId: number
          data: StudySet
        }
        if (!result.success || result.viewerId !== account || !result.data)
          throw new Error('Comparison unavailable')
        if (!isCurrent()) return
        comparison.value = result.data
        const cells = result.data.cells
        for (let index = 0; index < cells.length && isCurrent(); index += 4)
          await Promise.all(
            cells
              .slice(index, index + 4)
              .map(({ imageId }) => loadThumbnail(imageId)),
          )
      } catch {
        if (isCurrent()) failed.value = true
      } finally {
        if (isCurrent()) loading.value = false
      }
    }

    return { comparison, media, loading, failed, load, clear }
  },
)
