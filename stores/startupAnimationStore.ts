// /stores/startupAnimationStore.ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useCookie } from '#app'
import { SKIP_STARTUP_COOKIE } from '@/utils/startupLaunch'

export const useStartupAnimationStore = defineStore(
  'startupAnimationStore',
  () => {
    const skipStartupCookie = useCookie<boolean>(SKIP_STARTUP_COOKIE, {
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
      sameSite: 'lax',
    })
    const skipStartupPresentation = computed(
      () => skipStartupCookie.value === true,
    )
    const immersive = ref(false)
    const controlsActive = ref(false)
    const exitRequest = ref(0)

    function setSkipStartupPresentation(value: boolean): void {
      skipStartupCookie.value = value
    }

    function setImmersive(value: boolean): void {
      immersive.value = value
    }

    function enterControlMode(): void {
      controlsActive.value = true
      immersive.value = true
    }

    function requestExit(): void {
      controlsActive.value = false
      immersive.value = false
      exitRequest.value += 1
    }

    function leaveControlMode(): void {
      requestExit()
    }

    function reset(): void {
      controlsActive.value = false
      immersive.value = false
    }

    return {
      skipStartupPresentation,
      setSkipStartupPresentation,
      immersive,
      controlsActive,
      exitRequest,
      setImmersive,
      enterControlMode,
      leaveControlMode,
      requestExit,
      reset,
    }
  },
)
