import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useArcadeStore } from '~/stores/arcadeStore'
import { DEFAULT_HEROINE_SEED } from '~/utils/arcade/games/savePlumberHeroine'
import {
  rosterHeroine,
  rosterIndex,
} from '~/utils/arcade/games/savePlumberRoster'
import {
  PLUMBER_SLUG,
  readPlumberFile,
  type PlumberFile,
  readPlumberSave,
} from '~/utils/arcade/games/savePlumberSave'
import { completionPercent } from '~/utils/arcade/games/savePlumberOverworld'
import { CAMPAIGN } from '~/utils/arcade/games/savePlumberLevels'
import { downstreamFlows } from '~/utils/arcade/games/savePlumberDownstream'
import {
  PLUMBER_MODIFIERS,
  PLUMBER_MODS_OFF,
  plumberModNames,
  plumberModOn,
  plumberModsActive,
  plumberModUnlocked,
  readPlumberMods,
  togglePlumberMod,
  type PlumberModKey,
  type PlumberMods,
} from '~/utils/arcade/games/savePlumberModifiers'

/**
 * The front page's view of the player's Save the Plumber run. The heroine is
 * chosen inside the cabinet (its heroine select), and the cabinet keeps the
 * run's save on this device; the page reads that save to star the same
 * heroine on the title scene and map.
 */
export type PlumberScreen = 'title' | 'play' | 'map' | 'heroines' | 'cast'

export const useSavePlumberStore = defineStore('savePlumber', () => {
  const arcade = useArcadeStore()
  /** Which front-page tab is showing; the cabinet suspends while another is. */
  const screen = ref<PlumberScreen>('title')
  function setScreen(next: PlumberScreen) {
    screen.value = next
  }

  const file = computed(() => readPlumberFile(arcade.saveFor(PLUMBER_SLUG)))
  const album = computed(() => file.value.album)
  const progress = computed(() => readPlumberSave(arcade.saveFor(PLUMBER_SLUG)))
  const seed = computed(() => progress.value?.heroine ?? DEFAULT_HEROINE_SEED)
  /** Her roster look, under the name typed at heroine select when there is one. */
  const heroine = computed(() => {
    const roster = rosterHeroine(seed.value)
    const name = progress.value?.name
    return name ? { ...roster, name } : roster
  })
  const rosterSlot = computed(() => rosterIndex(seed.value))
  const chosen = computed(() => progress.value !== null)
  const nextStage = computed(() =>
    progress.value ? CAMPAIGN[progress.value.stage]!.code : null,
  )
  const gears = computed(() => new Set(progress.value?.gears ?? []))
  const gearCount = computed(() => gears.value.size)
  const gearTotal = CAMPAIGN.length
  /** The longest Endless run on this device, in metres (0 before the first); kept beside the files. */
  const endlessBest = computed(
    () => readPlumberFile(arcade.saveFor(PLUMBER_SLUG)).endlessBest,
  )
  /** How much of the campaign the active file has done, 0-100. */
  const percent = computed(() =>
    progress.value
      ? completionPercent({
          done: progress.value.done ?? [],
          secrets: progress.value.secrets,
          gears: progress.value.gears,
        })
      : 0,
  )

  /** Whether The Headwater has turned the rivers, on any file: the title remembers. */
  const downstream = computed(() => downstreamFlows(album.value.done))

  /** Unique Golden Gears in the persistent album: what unlocks modifiers (t-107). */
  const uniqueGears = computed(() => album.value.gears.length)
  const mods = computed<PlumberMods>(() => file.value.mods ?? PLUMBER_MODS_OFF)
  const modsActive = computed(() => plumberModsActive(mods.value))
  const modNames = computed(() => plumberModNames(mods.value))
  /** The pane's rows: each modifier, whether the album unlocks it and whether it is on. */
  const modifiers = computed(() =>
    PLUMBER_MODIFIERS.map((mod) => ({
      ...mod,
      unlocked: plumberModUnlocked(mod.key, uniqueGears.value),
      on: plumberModOn(mods.value, mod.key),
    })),
  )

  /** Keep a modifier choice in the file for the next game; a locked one never sticks. */
  function setMods(next: PlumberMods) {
    const checked = readPlumberMods(next, uniqueGears.value)
    const saved: PlumberFile = { ...file.value }
    delete saved.mods
    if (plumberModsActive(checked)) saved.mods = checked
    arcade.recordSave(PLUMBER_SLUG, saved)
  }
  function toggleMod(key: PlumberModKey) {
    setMods(togglePlumberMod(mods.value, key, uniqueGears.value))
  }
  function resetMods() {
    setMods(PLUMBER_MODS_OFF)
  }

  return {
    screen,
    setScreen,
    seed,
    heroine,
    rosterSlot,
    chosen,
    nextStage,
    progress,
    file,
    album,
    gears,
    gearCount,
    gearTotal,
    endlessBest,
    percent,
    downstream,
    uniqueGears,
    mods,
    modsActive,
    modNames,
    modifiers,
    toggleMod,
    resetMods,
  }
})
