import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'

type PrivateModel = {
  jobId: number
  title: string
  profile: string
  rigRecorded: boolean
}
type PrivatePage = { items: PrivateModel[]; nextCursor: number | null }

export const useAnimatorRestrictedShelfStore = defineStore(
  'animatorRestrictedShelf',
  () => {
    const account = useUserStore()
    const eligible = computed(
      () =>
        account.isAdmin &&
        account.isLoggedIn &&
        account.showMature &&
        !account.isMaturityRestricted &&
        !!account.user?.id,
    )
    const items = ref<PrivateModel[]>([])
    const next = ref<number | null>(null)
    const preview = ref<{ title: string; url: string } | null>(null)
    const loading = ref(false)
    const opening = ref(false)
    const error = ref('')
    const accessConfirmed = ref(false)
    let isOpen = false
    let epoch = 0
    let request: AbortController | undefined

    function clearPreview() {
      request?.abort()
      request = undefined
      if (preview.value) URL.revokeObjectURL(preview.value.url)
      preview.value = null
      opening.value = false
    }
    function close() {
      isOpen = false
      accessConfirmed.value = false
      epoch++
      clearPreview()
      items.value = []
      next.value = null
      loading.value = false
      error.value = ''
    }
    watch(
      [
        eligible,
        () => account.user?.id,
        () => account.token || account.user?.token,
      ],
      close,
      { flush: 'sync' },
    )

    async function list(more = false) {
      if (!isOpen || !eligible.value || loading.value || (more && !next.value))
        return
      const version = epoch
      loading.value = true
      error.value = ''
      const query = more ? '?before=' + String(next.value) : ''
      try {
        const result = await performFetch<PrivatePage>(
          '/api/art/queue/studio-restricted-models' + query,
          { cache: 'no-store' },
          0,
        )
        if (epoch !== version || !eligible.value) return
        if (!result.success || !Array.isArray(result.data?.items)) {
          accessConfirmed.value = false
          if (
            result.status === 401 ||
            result.status === 403 ||
            result.status === 404
          )
            close()
          error.value = 'Private models are unavailable.'
          return
        }
        accessConfirmed.value = true
        items.value = more
          ? [...items.value, ...result.data.items]
          : result.data.items
        next.value = result.data.nextCursor
      } finally {
        if (epoch === version) loading.value = false
      }
    }

    function open() {
      close()
      if (!eligible.value) return
      isOpen = true
      void list()
    }

    async function show(id: number) {
      const entry = items.value.find((item) => item.jobId === id)
      const token = account.token || account.user?.token
      if (!isOpen || !eligible.value || !entry || !token) return
      clearPreview()
      const pending = new AbortController()
      request = pending
      opening.value = true
      error.value = ''
      try {
        const response = await fetch(
          '/api/art/queue/' + id + '/mesh?review=owned',
          {
            headers: { Authorization: 'Bearer ' + token },
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.any([
              pending.signal,
              AbortSignal.timeout(90_000),
            ]),
          },
        )
        if (
          !response.ok ||
          !response.headers.get('content-type')?.startsWith('model/gltf-binary')
        ) {
          if (request !== pending) return
          if ([401, 403, 404].includes(response.status)) close()
          error.value = 'Private model unavailable.'
          return
        }
        const blob = await response.blob()
        if (request !== pending || !isOpen || !eligible.value) return
        preview.value = { title: entry.title, url: URL.createObjectURL(blob) }
      } catch {
        if (!pending.signal.aborted || request === pending)
          error.value = 'Private model unavailable.'
      } finally {
        if (request === pending) {
          opening.value = false
          request = undefined
        }
      }
    }

    function failPreview() {
      clearPreview()
      error.value = 'This private model could not be rendered.'
    }

    return {
      eligible,
      accessConfirmed,
      items,
      next,
      preview,
      loading,
      opening,
      error,
      list,
      open,
      show,
      close,
      clearPreview,
      failPreview,
    }
  },
)
