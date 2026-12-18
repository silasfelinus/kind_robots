// /stores/gameExperienceStore.ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  gameExperienceByKey,
  gameExperienceForPath,
} from '@/utils/gameExperience/registry'
import type { GameIntroStatus } from '@/utils/gameExperience/types'

const INTRO_STORAGE_KEY = 'kindrobots:game-intro:v1'

type IntroRecord = { version: number; status: GameIntroStatus; at: string }

const INTRO_STATUSES: readonly GameIntroStatus[] = [
  'seen',
  'completed',
  'dismissed',
]

function readIntroRecords(raw: string | null): Record<string, IntroRecord> {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}
    const records: Record<string, IntroRecord> = {}
    for (const [key, value] of Object.entries(parsed)) {
      const record = value as Partial<IntroRecord> | null
      if (
        record &&
        typeof record.version === 'number' &&
        INTRO_STATUSES.includes(record.status as GameIntroStatus)
      ) {
        records[key] = {
          version: record.version,
          status: record.status as GameIntroStatus,
          at: typeof record.at === 'string' ? record.at : '',
        }
      }
    }
    return records
  } catch {
    return {}
  }
}

export const useGameExperienceStore = defineStore('gameExperienceStore', () => {
  const activeKey = ref('')
  const introRecords = ref<Record<string, IntroRecord>>({})
  const hydrated = ref(false)
  const guideKey = ref('')
  const gameReady = ref(false)

  const activeGame = computed(() => gameExperienceByKey(activeKey.value))
  const guideGame = computed(() => gameExperienceByKey(guideKey.value))
  const guideOpen = computed(() =>
    Boolean(guideGame.value?.guide?.steps.length),
  )

  function setActivePath(path: string): void {
    const key = gameExperienceForPath(path)?.key ?? ''
    if (key === activeKey.value) return
    activeKey.value = key
    gameReady.value = false
    if (guideKey.value && guideKey.value !== key) guideKey.value = ''
  }

  function hydrate(): void {
    if (hydrated.value || typeof window === 'undefined') return
    try {
      introRecords.value = readIntroRecords(
        window.localStorage.getItem(INTRO_STORAGE_KEY),
      )
    } catch {
      introRecords.value = {}
    }
    hydrated.value = true
  }

  function persist(): void {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(
        INTRO_STORAGE_KEY,
        JSON.stringify(introRecords.value),
      )
    } catch {
      return
    }
  }

  function introRecord(key: string): IntroRecord | null {
    const game = gameExperienceByKey(key)
    const record = introRecords.value[key]
    return game && record?.version === game.introVersion ? record : null
  }

  function shouldShowIntro(key: string): boolean {
    hydrate()
    return (
      hydrated.value &&
      Boolean(gameExperienceByKey(key)) &&
      introRecord(key) === null
    )
  }

  function recordIntro(key: string, status: GameIntroStatus): void {
    const game = gameExperienceByKey(key)
    if (!game) return
    hydrate()
    const current = introRecord(key)
    if (current?.status === 'completed' && status === 'seen') return
    introRecords.value = {
      ...introRecords.value,
      [key]: {
        version: game.introVersion,
        status,
        at: new Date().toISOString(),
      },
    }
    persist()
  }

  function resetIntro(key: string): void {
    if (!introRecords.value[key]) return
    introRecords.value = Object.fromEntries(
      Object.entries(introRecords.value).filter(([entry]) => entry !== key),
    )
    persist()
  }

  function openGuide(key: string = activeKey.value): boolean {
    const game = gameExperienceByKey(key)
    if (!game?.guide?.steps.length) return false
    guideKey.value = key
    return true
  }

  function closeGuide(status: GameIntroStatus = 'seen'): void {
    if (!guideKey.value) return
    recordIntro(guideKey.value, status)
    guideKey.value = ''
  }

  function maybeAutoOpenIntro(blocked: boolean): boolean {
    const game = activeGame.value
    if (blocked || guideKey.value || !game || game.introMode !== 'guide') {
      return false
    }
    if (!shouldShowIntro(game.key)) return false
    if (!openGuide(game.key)) return false
    recordIntro(game.key, 'seen')
    return true
  }

  function markGameReady(): void {
    gameReady.value = true
  }

  return {
    activeKey,
    activeGame,
    introRecords,
    hydrated,
    guideKey,
    guideGame,
    guideOpen,
    gameReady,
    setActivePath,
    hydrate,
    introRecord,
    shouldShowIntro,
    recordIntro,
    resetIntro,
    openGuide,
    closeGuide,
    maybeAutoOpenIntro,
    markGameReady,
  }
})
