// /stores/zuzuShowdownStore.ts
//
// Player options for Zuzu Showdown (conductor zuzu-showdown): sound, the
// render style (Pixel or HD, t-027), the CRT overlay, Easy Specials, the
// hitbox overlay, the match mode, the CPU's level and Training's settings. Remembered per browser; the match itself
// lives in the pure sim (utils/zuzuShowdown).

import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useArcadeStore } from './arcadeStore'
import { useUserStore } from './userStore'
import { SHOWDOWN_PREFS_KEY } from '../utils/arcade/campaignCloudKeys'
import {
  readShowdownAccountPrefs,
  type ShowdownMode,
} from '../utils/zuzuShowdown/accountPrefs'
import { isRenderStyle, type RenderStyle } from '~/utils/arcade/display'
import { DEFAULT_FIGHTERS, FIGHTERS } from '~/utils/zuzuShowdown/fighters'
import { CPU_LEVELS, type CpuLevel } from '~/utils/zuzuShowdown/cpu'
import {
  DUMMY_MODES,
  type DummyMode,
  type TrainingPlace,
} from '~/utils/zuzuShowdown/training'
export type { ShowdownMode } from '../utils/zuzuShowdown/accountPrefs'

/**
 * P2 is a CPU opponent, a second player, or the training dummy; or Arcade (t-021), where P1 climbs a
 * ladder of CPU fights that starts at the CPU's level.
 */
type ShowdownPrefs = {
  /** PREFS_VERSION when written; older saves predate today's defaults. */
  version?: number
  muted?: boolean
  renderStyle?: RenderStyle
  crt?: boolean
  easySpecials?: boolean
  showBoxes?: boolean
  mode?: ShowdownMode
  cpuLevel?: CpuLevel
  fighters?: [string, string]
  dummy?: DummyMode
  infiniteMeter?: boolean
  infiniteHealth?: boolean
}

const PREFS_KEY = 'kr-zuzu-showdown-prefs'
/**
 * Version 2 (Silas, 2026-10-09 PT: "non-pixel and sound on should be defaults"): HD and sound start on.
 * A save from before it kept Pixel and silence only because they were the defaults then, so those two
 * choices are read afresh once; everything else carries over.
 */
const PREFS_VERSION = 2

function readPrefs(): ShowdownPrefs {
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as ShowdownPrefs) : {}
  } catch {
    return {}
  }
}

function writePrefs(prefs: ShowdownPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Private mode: the choice just won't persist.
  }
}

export const useZuzuShowdownStore = defineStore('zuzuShowdownStore', () => {
  const arcade = useArcadeStore()
  const user = useUserStore()
  let deviceOptions: { reducedMotion: boolean; coarsePointer: boolean } | null =
    null
  const muted = ref(false)
  const renderStyle = ref<RenderStyle>('hd')
  const crt = ref(false)
  const easySpecials = ref(false)
  const showBoxes = ref(false)
  const mode = ref<ShowdownMode>('cpu')
  const cpuLevel = ref<CpuLevel>('normal')
  const reducedMotion = ref(false)
  const fighters = ref<[string, string]>([...DEFAULT_FIGHTERS])
  // Training (t-022): what the dummy does, the refills, and a reset the stage carries out.
  const dummy = ref<DummyMode>('stand')
  const infiniteMeter = ref(true)
  const infiniteHealth = ref(true)
  const reset = ref<{ place: TrainingPlace; count: number }>({
    place: 'center',
    count: 0,
  })

  /** Read saved options; touch screens default to Easy Specials. */
  function loadPreferences(options: {
    reducedMotion: boolean
    coarsePointer: boolean
  }) {
    deviceOptions = options
    const prefs = readPrefs()
    reducedMotion.value = options.reducedMotion
    muted.value =
      prefs.version === PREFS_VERSION ? (prefs.muted ?? false) : false
    crt.value = prefs.crt ?? !options.reducedMotion
    showBoxes.value = prefs.showBoxes === true
    refreshAccountPreferences()
  }

  function applyGameplayPrefs(prefs: ShowdownPrefs, coarsePointer: boolean) {
    renderStyle.value =
      prefs.version === PREFS_VERSION && isRenderStyle(prefs.renderStyle)
        ? prefs.renderStyle
        : 'hd'
    easySpecials.value = prefs.easySpecials ?? coarsePointer
    mode.value =
      prefs.mode === 'versus' ||
      prefs.mode === 'dummy' ||
      prefs.mode === 'arcade'
        ? prefs.mode
        : 'cpu'
    cpuLevel.value =
      prefs.cpuLevel && CPU_LEVELS.includes(prefs.cpuLevel)
        ? prefs.cpuLevel
        : 'normal'
    dummy.value =
      prefs.dummy && DUMMY_MODES.includes(prefs.dummy) ? prefs.dummy : 'stand'
    infiniteMeter.value = prefs.infiniteMeter ?? true
    infiniteHealth.value = prefs.infiniteHealth ?? true
    const known = (slug: unknown, fallback: string) =>
      typeof slug === 'string' && FIGHTERS.some((f) => f.slug === slug)
        ? slug
        : fallback
    const next: [string, string] = [
      known(prefs.fighters?.[0], DEFAULT_FIGHTERS[0]),
      known(prefs.fighters?.[1], DEFAULT_FIGHTERS[1]),
    ]
    if (next[0] !== fighters.value[0] || next[1] !== fighters.value[1])
      fighters.value = next
  }

  function applyAccountCopy(raw: unknown) {
    if (!deviceOptions || !user.authenticatedUserId) return
    const prefs = readShowdownAccountPrefs(raw)
    applyGameplayPrefs(
      prefs ? { ...prefs, version: PREFS_VERSION } : {},
      deviceOptions.coarsePointer,
    )
  }

  function refreshAccountPreferences() {
    if (!deviceOptions) return
    if (!user.authenticatedUserId) {
      applyGameplayPrefs(readPrefs(), deviceOptions.coarsePointer)
      return
    }
    // The existing cloud store synchronously loads the owner-scoped cache before its first await.
    const sync = arcade.syncCampaignSlots('zuzu-showdown')
    applyAccountCopy(arcade.saveFor(SHOWDOWN_PREFS_KEY))
    void sync
  }

  watch(() => user.authenticatedUserId, refreshAccountPreferences, {
    flush: 'sync',
  })
  watch(
    () => user.token,
    () => {
      if (deviceOptions && user.authenticatedUserId)
        void arcade.syncCampaignSlots('zuzu-showdown')
    },
  )
  watch(() => arcade.saveFor(SHOWDOWN_PREFS_KEY), applyAccountCopy)

  function syncPreferences() {
    if (deviceOptions && user.authenticatedUserId)
      void arcade.syncCampaignSlots('zuzu-showdown')
  }

  function stopPreferences() {
    deviceOptions = null
  }

  function save() {
    const device = {
      version: PREFS_VERSION,
      muted: muted.value,
      crt: crt.value,
      showBoxes: showBoxes.value,
    }
    const gameplay = {
      renderStyle: renderStyle.value,
      easySpecials: easySpecials.value,
      mode: mode.value,
      cpuLevel: cpuLevel.value,
      fighters: [...fighters.value],
      dummy: dummy.value,
      infiniteMeter: infiniteMeter.value,
      infiniteHealth: infiniteHealth.value,
    }
    if (!user.authenticatedUserId) {
      writePrefs({ ...device, ...gameplay, fighters: fighters.value })
      return
    }
    // Never copy signed-in gameplay into the shared browser's guest preferences.
    writePrefs({ ...readPrefs(), ...device })
    const prefs = readShowdownAccountPrefs({ v: 1, ...gameplay })
    if (deviceOptions && prefs) arcade.recordSave(SHOWDOWN_PREFS_KEY, prefs)
  }

  function setMuted(value: boolean) {
    muted.value = value
    save()
  }

  function setRenderStyle(value: RenderStyle) {
    if (!isRenderStyle(value)) return
    renderStyle.value = value
    save()
  }

  function setCrt(value: boolean) {
    crt.value = value
    save()
  }

  function setEasySpecials(value: boolean) {
    easySpecials.value = value
    save()
  }

  function setShowBoxes(value: boolean) {
    showBoxes.value = value
    save()
  }

  function setFighter(side: 0 | 1, slug: string) {
    if (!FIGHTERS.some((f) => f.slug === slug)) return
    const next: [string, string] = [...fighters.value]
    next[side] = slug
    fighters.value = next
    save()
  }

  function setMode(value: ShowdownMode) {
    mode.value = value
    save()
  }

  function setCpuLevel(value: CpuLevel) {
    if (!CPU_LEVELS.includes(value)) return
    cpuLevel.value = value
    save()
  }

  function setDummy(value: DummyMode) {
    if (!DUMMY_MODES.includes(value)) return
    dummy.value = value
    save()
  }

  function setInfiniteMeter(value: boolean) {
    infiniteMeter.value = value
    save()
  }

  function setInfiniteHealth(value: boolean) {
    infiniteHealth.value = value
    save()
  }

  /** Ask the stage to put the fighters back: in the centre, or with P1 or P2 in the corner. */
  function resetPositions(place: TrainingPlace) {
    reset.value = { place, count: reset.value.count + 1 }
  }

  return {
    muted,
    renderStyle,
    crt,
    easySpecials,
    showBoxes,
    mode,
    cpuLevel,
    reducedMotion,
    fighters,
    dummy,
    infiniteMeter,
    infiniteHealth,
    reset,
    loadPreferences,
    syncPreferences,
    stopPreferences,
    setFighter,
    setMuted,
    setRenderStyle,
    setCrt,
    setEasySpecials,
    setShowBoxes,
    setMode,
    setCpuLevel,
    setDummy,
    setInfiniteMeter,
    setInfiniteHealth,
    resetPositions,
  }
})
