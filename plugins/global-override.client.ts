import { watch } from 'vue'
import { useGlobalOverrideStore } from '@/stores/globalOverrideStore'
import {
  applyOverrideEffects,
  installOverrideAudioGate,
} from '@/utils/globalOverrideEffects'

export default defineNuxtPlugin((nuxtApp) => {
  installOverrideAudioGate()
  const overrides = useGlobalOverrideStore()

  watch(
    () => [overrides.revision, overrides.imposed] as const,
    ([revision, imposed]) => {
      applyOverrideEffects(imposed)
      if (revision !== null) void overrides.acknowledge()
    },
    { immediate: true },
  )

  nuxtApp.hook('app:mounted', () => overrides.startSync())
})
