import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import type { Viseme } from '@/utils/serendipityViseme'
import {
  MOUTH_ART_POSES,
  mouthDrawingLine,
  mouthSlot,
  type MouthDrawingState,
  type MouthNarrator,
} from '@/utils/serendipityMouthArt'
import { performFetch } from '@/stores/utils'

type MouthScope = {
  account: number
  token: string
  narrator: MouthNarrator
  candidate: boolean
}

// Loads the seven speaking mouth shapes for one narrator once, as private
// object URLs, so the stage can swap them on every animation frame.
export const useSerendipityMouthArtStore = defineStore(
  'serendipityMouthArt',
  () => {
    const user = useUserStore()
    const frames = ref<Partial<Record<Viseme, string>>>({})
    const loading = ref(false)
    // Admin-only, this session only: show shapes that are not reviewed yet.
    const preview = ref(false)
    const narrator = ref<MouthNarrator>('serendipity')
    // Admin review only: where the seven drawings are in the art queue.
    const drawings = ref('')
    let scope: MouthScope | null = null
    let generation = 0
    let controller: AbortController | null = null

    const count = computed(() => Object.keys(frames.value).length)
    // Every speaking pose needs a frame, or speech would flash between art and
    // portrait. Rest has none: the stage shows the original portrait.
    const complete = computed(() =>
      MOUTH_ART_POSES.every((pose) => !!frames.value[pose]),
    )

    function authorized(subject: MouthNarrator) {
      return (
        user.isLoggedIn &&
        (user.isAdmin || user.isFamily) &&
        (subject === 'serendipity' ||
          (user.showMature && !user.isMaturityRestricted))
      )
    }

    function release() {
      generation++
      controller?.abort()
      controller = null
      for (const url of Object.values(frames.value))
        if (url) URL.revokeObjectURL(url)
      frames.value = {}
      drawings.value = ''
      loading.value = false
    }

    function clear() {
      release()
      scope = null
      preview.value = false
    }

    function current(expected: MouthScope, version: number) {
      return (
        generation === version &&
        scope === expected &&
        user.user?.id === expected.account &&
        (user.token || user.user?.token) === expected.token &&
        authorized(expected.narrator)
      )
    }

    async function loadDrawings(expected: MouthScope, version: number) {
      const response = await performFetch<{
        shapes: { state: MouthDrawingState }[]
      }>(
        '/api/serendipity/mouth-art?narrator=' + expected.narrator,
        { cache: 'no-store', redirect: 'error' },
        1,
      )
      if (current(expected, version) && response.success && response.data)
        drawings.value = mouthDrawingLine(
          response.data.shapes.map((shape) => shape.state),
        )
    }

    async function load(expected: MouthScope) {
      const version = generation
      if (expected.candidate) void loadDrawings(expected, version)
      const abort = new AbortController()
      controller = abort
      loading.value = true
      const query = expected.candidate ? '?candidate=1' : ''
      try {
        for (const pose of MOUTH_ART_POSES) {
          if (!current(expected, version)) return
          let url = ''
          try {
            const response = await fetch(
              '/api/serendipity/mouth-art/' +
                mouthSlot(expected.narrator, pose) +
                query,
              {
                headers: { Authorization: 'Bearer ' + expected.token },
                cache: 'no-store',
                redirect: 'error',
                signal: abort.signal,
              },
            )
            if (
              !response.ok ||
              !response.headers.get('content-type')?.startsWith('image/webp')
            )
              continue
            const blob = await response.blob()
            if (!current(expected, version) || !blob.size) continue
            url = URL.createObjectURL(blob)
            const image = new Image()
            image.src = url
            await image.decode()
            if (!current(expected, version)) continue
            frames.value = { ...frames.value, [pose]: url }
            url = ''
          } catch {
            // A missing or corrupt shape leaves the portrait unchanged.
          } finally {
            if (url) URL.revokeObjectURL(url)
          }
        }
      } finally {
        if (current(expected, version)) {
          controller = null
          loading.value = false
        }
      }
    }

    function syncContext(subject: MouthNarrator, onStage: boolean) {
      if (!import.meta.client) return
      const account = user.user?.id
      const token = user.token || user.user?.token
      if (!account || !token || !authorized(subject) || !onStage) {
        if (scope) release()
        scope = null
        return
      }
      const candidate = preview.value && user.isAdmin
      if (
        scope &&
        scope.account === account &&
        scope.token === token &&
        scope.narrator === subject &&
        scope.candidate === candidate
      )
        return
      release()
      scope = { account, token, narrator: subject, candidate }
      narrator.value = subject
      void load(scope)
    }

    function setPreview(value: boolean) {
      preview.value = value && user.isAdmin
      // The next syncContext call reloads with the new setting.
      if (scope) {
        const subject = scope.narrator
        release()
        scope = null
        syncContext(subject, true)
      }
    }

    function frame(pose: Viseme) {
      if (pose === 'rest' || !complete.value) return ''
      return frames.value[pose] || ''
    }

    return {
      frames,
      loading,
      drawings,
      preview,
      narrator,
      count,
      complete,
      frame,
      syncContext,
      setPreview,
      clear,
    }
  },
)
