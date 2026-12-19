// /stores/startupAnimationStore.ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useCookie } from '#app'
import { SKIP_STARTUP_COOKIE } from '@/utils/startupLaunch'
import {
  SKIP_GAME_STARTUP_COOKIE,
  gameExperienceForPath,
  parseSkippedGameKeys,
} from '@/utils/gameExperience/registry'

export const useStartupAnimationStore = defineStore(
  'startupAnimationStore',
  () => {
    const skipStartupCookie = useCookie<boolean>(SKIP_STARTUP_COOKIE, {
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
      sameSite: 'lax',
    })
    const skipGamesCookie = useCookie<string[] | null>(
      SKIP_GAME_STARTUP_COOKIE,
      {
        maxAge: 60 * 60 * 24 * 365,
        path: '/',
        sameSite: 'lax',
      },
    )
    const activeGameKey = ref('')
    const skipAllStartupPresentation = computed(
      () => skipStartupCookie.value === true,
    )
    const skippedGameKeys = computed(() =>
      parseSkippedGameKeys(skipGamesCookie.value),
    )
    const skipStartupPresentation = computed(
      () =>
        skipAllStartupPresentation.value ||
        (Boolean(activeGameKey.value) &&
          skippedGameKeys.value.includes(activeGameKey.value)),
    )
    const immersive = ref(false)
    const controlsActive = ref(false)
    const exitRequest = ref(0)

    function setSkipStartupPresentation(value: boolean): void {
      skipStartupCookie.value = value
    }

    function setActiveGamePath(path: string): void {
      activeGameKey.value = gameExperienceForPath(path)?.key ?? ''
    }

    function skipsGame(key: string): boolean {
      return skippedGameKeys.value.includes(key)
    }

    function setSkipForGame(key: string, value: boolean): void {
      const others = skippedGameKeys.value.filter((entry) => entry !== key)
      const next = parseSkippedGameKeys(value ? [...others, key] : others)
      skipGamesCookie.value = next.length ? next : null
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
      skipAllStartupPresentation,
      setSkipStartupPresentation,
      activeGameKey,
      skippedGameKeys,
      setActiveGamePath,
      skipsGame,
      setSkipForGame,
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
