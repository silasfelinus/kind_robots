import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { useArtFixedReferenceStore } from '@/stores/artFixedReferenceStore'
import { performFetch } from '@/stores/utils'
import {
  FORGE_GALLERY_IMAGE_MAX_BYTES,
  FORGE_GALLERY_IMAGE_TYPES,
  type ForgeGalleryKind,
  type ForgeGalleryPage,
} from '@/utils/figureForgeGallery'

export const useFigureForgeGalleryStore = defineStore(
  'figureForgeGallery',
  () => {
    const user = useUserStore()
    const discovery = useArtFixedReferenceStore()

    function endpoint(type: ForgeGalleryKind, subjectId: number) {
      return (
        '/api/art/entities/' + type + '/' + subjectId + '/figure-references'
      )
    }

    function search(type: ForgeGalleryKind, term: string, after = 0) {
      return discovery.search(type, term.trim(), after, 'figure')
    }

    async function list(
      type: ForgeGalleryKind,
      subjectId: number,
      before?: number,
    ) {
      const query = before ? '?before=' + before : ''
      const result = await performFetch<ForgeGalleryPage>(
        endpoint(type, subjectId) + query,
        { cache: 'no-store' },
      )
      if (!result.success || !result.data)
        throw new Error(result.message || 'The gallery is unavailable.')
      return result.data
    }

    async function picture(
      type: ForgeGalleryKind,
      subjectId: number,
      imageId: number,
      signal: AbortSignal,
      preview = false,
    ) {
      const actor = user.userId
      const token = user.token || user.user?.token
      if (!actor || !token || !user.isAdmin)
        throw new Error('Sign in as an administrator.')
      const query = new URLSearchParams({ imageId: String(imageId) })
      if (preview) query.set('preview', '1')
      const response = await fetch(endpoint(type, subjectId) + '?' + query, {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store',
        mode: 'same-origin',
        redirect: 'error',
        signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
      })
      const mime = response.headers.get('content-type')?.split(';')[0]
      if (
        !response.ok ||
        !FORGE_GALLERY_IMAGE_TYPES.some((allowed) => allowed === mime) ||
        Number(response.headers.get('content-length') || 0) >
          FORGE_GALLERY_IMAGE_MAX_BYTES
      )
        throw new Error('A gallery image is no longer available.')
      const image = await response.blob()
      if (
        signal.aborted ||
        actor !== user.userId ||
        !user.isAdmin ||
        !image.size ||
        image.size > FORGE_GALLERY_IMAGE_MAX_BYTES
      )
        throw new Error('A gallery image is no longer available.')
      return new File(
        [image],
        'reference-' + imageId + '.' + (mime?.split('/')[1] || 'jpg'),
        {
          type: mime,
        },
      )
    }

    return { search, list, picture }
  },
)
