import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import {
  nextPortraitVariant,
  portraitPreference,
  portraitPreferenceKey,
  PORTRAIT_VARIANT_SLOTS,
  type PortraitNarrator,
  type PortraitVariantSlot,
} from '@/utils/serendipityPortraitPlayback'

type PortraitScope = {
  account: number
  token: string
  narrator: PortraitNarrator
}

export const useSerendipityPortraitPlaybackStore = defineStore(
  'serendipityPortraitPlayback',
  () => {
    const user = useUserStore()
    const preference = ref(portraitPreference(null))
    const narrator = ref<PortraitNarrator>('serendipity')
    const active = ref<PortraitVariantSlot | null>(null)
    const cache = ref<Partial<Record<PortraitVariantSlot, string>>>({})
    const loading = ref(false)
    const attempted = ref(false)
    let scope: PortraitScope | null = null
    let generation = 0
    let controller: AbortController | null = null
    let timer: ReturnType<typeof setTimeout> | null = null
    let visible = false
    let blocked = false

    const available = computed(() =>
      PORTRAIT_VARIANT_SLOTS[narrator.value].filter(
        (slot) => !!cache.value[slot],
      ),
    )
    const portrait = computed(() =>
      active.value ? cache.value[active.value] || '' : '',
    )

    function authorized(subject: PortraitNarrator) {
      return (
        user.isLoggedIn &&
        (user.isAdmin || user.isFamily) &&
        (subject === 'serendipity' ||
          (user.showMature && !user.isMaturityRestricted))
      )
    }

    function current(expected: PortraitScope, version: number) {
      return (
        generation === version &&
        scope === expected &&
        user.user?.id === expected.account &&
        (user.token || user.user?.token) === expected.token &&
        authorized(expected.narrator)
      )
    }

    function stopTimer() {
      if (timer !== null) clearTimeout(timer)
      timer = null
    }

    function stopLoad() {
      generation++
      controller?.abort()
      controller = null
      if (loading.value) attempted.value = false
      loading.value = false
    }

    function clear() {
      stopTimer()
      stopLoad()
      for (const url of Object.values(cache.value)) {
        if (url) URL.revokeObjectURL(url)
      }
      cache.value = {}
      active.value = null
      attempted.value = false
      scope = null
      visible = false
      blocked = false
      preference.value = portraitPreference(null)
    }

    function readPreference(account: number) {
      try {
        return portraitPreference(
          JSON.parse(
            window.localStorage.getItem(portraitPreferenceKey(account)) ||
              'null',
          ),
        )
      } catch {
        return portraitPreference(null)
      }
    }

    function savePreference() {
      if (!scope || !authorized(scope.narrator)) return
      try {
        window.localStorage.setItem(
          portraitPreferenceKey(scope.account),
          JSON.stringify(preference.value),
        )
      } catch {
        // Keep the session preference if storage is unavailable.
      }
    }

    async function loadApproved() {
      if (!scope || !visible || blocked || loading.value || attempted.value)
        return
      const expected = scope
      const version = ++generation
      const abort = new AbortController()
      controller = abort
      loading.value = true
      attempted.value = true
      try {
        for (const slot of PORTRAIT_VARIANT_SLOTS[expected.narrator]) {
          if (!current(expected, version) || !visible) return
          if (cache.value[slot]) continue
          let url = ''
          try {
            const response = await fetch(
              '/api/serendipity/companion-art/' + slot,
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
            if (!current(expected, version) || !visible || !blob.size) continue
            url = URL.createObjectURL(blob)
            const image = new Image()
            image.src = url
            await image.decode()
            if (!current(expected, version) || !visible) continue
            cache.value = { ...cache.value, [slot]: url }
            url = ''
          } catch {
            // Leave the current image unchanged on missing or corrupt art.
          } finally {
            if (url) URL.revokeObjectURL(url)
          }
        }
      } finally {
        if (current(expected, version)) {
          controller = null
          loading.value = false
          schedule()
        }
      }
    }

    function advance() {
      if (
        !scope ||
        !current(scope, generation) ||
        !visible ||
        document.hidden ||
        blocked ||
        preference.value.mode === 'static' ||
        !available.value.length
      )
        return
      active.value = nextPortraitVariant(
        narrator.value,
        available.value,
        active.value,
      )
    }

    function schedule() {
      stopTimer()
      if (
        !scope ||
        !visible ||
        blocked ||
        preference.value.mode !== 'timed' ||
        !available.value.length
      )
        return
      timer = setTimeout(() => {
        advance()
        schedule()
      }, preference.value.seconds * 1000)
    }

    function reconcile() {
      stopTimer()
      if (!scope || preference.value.mode === 'static') {
        active.value = null
        stopLoad()
        return
      }
      if (!visible || blocked) {
        stopLoad()
        return
      }
      if (!attempted.value) void loadApproved()
      else schedule()
    }

    function syncContext(
      subject: PortraitNarrator,
      onStage: boolean,
      busy: boolean,
    ) {
      if (!import.meta.client) return
      const account = user.user?.id
      const token = user.token || user.user?.token
      if (!account || !token || !authorized(subject)) {
        clear()
        return
      }
      if (
        !scope ||
        scope.account !== account ||
        scope.token !== token ||
        scope.narrator !== subject
      ) {
        clear()
        scope = { account, token, narrator: subject }
        narrator.value = subject
        preference.value = readPreference(account)
      }
      visible = onStage && !document.hidden
      blocked = busy
      reconcile()
    }

    function setMode(mode: string) {
      if (!scope || !authorized(scope.narrator)) return
      preference.value = portraitPreference({ ...preference.value, mode })
      savePreference()
      reconcile()
    }

    function setSeconds(seconds: number) {
      if (!scope || !authorized(scope.narrator)) return
      preference.value = portraitPreference({ ...preference.value, seconds })
      savePreference()
      reconcile()
    }

    function react() {
      if (preference.value.mode === 'reactive') advance()
    }

    return {
      preference,
      narrator,
      portrait,
      available,
      loading,
      attempted,
      syncContext,
      setMode,
      setSeconds,
      react,
      clear,
    }
  },
)
