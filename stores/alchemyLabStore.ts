// One player's laboratory on this device: what is on the shelves, what is in
// the cauldron, and keeping the account up to date. The rules are in
// utils/alchemyLab.
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import {
  safeGetLocalStorage,
  safeSetLocalStorage,
} from '~/stores/helpers/safeStorage'
import { performFetch } from '~/stores/utils'
import {
  covers,
  earnedAchievements,
  ELEMENTS,
  type Element,
  elementOf,
  foundSet,
  freshProgress,
  type Hint,
  hintedRecipe,
  hintsFor,
  type HintLevel,
  LAB_ACHIEVEMENTS,
  type LabProgress,
  type LabSettings,
  mergeProgress,
  mix,
  type MixResult,
  pairKey,
  readProgress,
  recipeSet,
  recordMix,
  recordSmash,
  secretsFound,
  splitPair,
} from '~/utils/alchemyLab'
import {
  accountStorageKey,
  gameProgressOwner,
} from '~/utils/gameSaves/accountStorage'

const PROGRESS_KEY = 'kr-alchemy-lab-progress-v1'
const DEVICE_KEY = 'kr-alchemy-lab-device-v1'
const API = '/api/alchemy-lab/progress'
const SAVE_DELAY_MS = 1500
const RETRY_DELAY_MS = 20_000

export type SaveState = 'guest' | 'saving' | 'saved' | 'offline'

type Account = { progress: unknown; revision: number | null }

export const useAlchemyLabStore = defineStore('alchemyLab', () => {
  const progress = shallowRef<LabProgress>(freshProgress())
  const owner = ref('guest')
  const saveState = ref<SaveState>('guest')
  const savedAt = ref<number | null>(null)
  /** Ids of achievements earned since the last time somebody looked. */
  const freshAchievements = ref<string[]>([])
  let device = ''
  let visit = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  let sending: Promise<void> | null = null
  let again = false

  const found = computed(() => foundSet(progress.value))
  const recipes = computed(() => recipeSet(progress.value))
  const settings = computed(() => progress.value.settings.value)
  const earned = computed(() => earnedAchievements(progress.value))
  const pages = computed(() => secretsFound(progress.value))
  const complete = computed(() => found.value.size === ELEMENTS.length)
  const signedIn = computed(() => owner.value !== 'guest')

  const known = (ids: string[]): Element[] =>
    ids.map(elementOf).filter((entry): entry is Element => entry !== null)

  const newest = computed(() =>
    known(
      Object.entries(progress.value.found)
        .filter(([, { by }]) => by !== null)
        .sort(([, a], [, b]) => b.at - a.at)
        .map(([id]) => id),
    ),
  )
  const recent = computed(() =>
    known(
      Object.entries(progress.value.used)
        .sort(([, a], [, b]) => b - a)
        .map(([id]) => id),
    ),
  )
  const favorites = computed(() =>
    known(
      Object.entries(progress.value.favorites)
        .filter(([, { on }]) => on)
        .sort(([, a], [, b]) => a.at - b.at)
        .map(([id]) => id),
    ),
  )
  const isFavorite = (id: string) => progress.value.favorites[id]?.on === true

  const storageKey = () => accountStorageKey(owner.value, PROGRESS_KEY)

  function readStored(key: string): LabProgress | null {
    try {
      const raw = safeGetLocalStorage(key)
      return raw ? readProgress(JSON.parse(raw)) : null
    } catch {
      return null
    }
  }

  function readDevice(): string {
    const kept = safeGetLocalStorage(DEVICE_KEY)
    if (kept && /^[a-z0-9-]{1,40}$/.test(kept)) return kept
    const made = `web-${Math.random().toString(36).slice(2, 12)}`
    safeSetLocalStorage(DEVICE_KEY, made)
    return made
  }

  function keep(next: LabProgress) {
    const before = new Set(earned.value)
    // Another tab may have written since: put its globes in as well.
    const stored = readStored(storageKey())
    progress.value = stored ? mergeProgress(next, stored) : next
    safeSetLocalStorage(storageKey(), JSON.stringify(progress.value))
    freshAchievements.value = [
      ...freshAchievements.value,
      ...earned.value.filter((id) => !before.has(id)),
    ]
  }

  function change(next: LabProgress) {
    if (next === progress.value) return
    keep(next)
    schedule(SAVE_DELAY_MS)
  }

  function schedule(delay: number) {
    if (!signedIn.value) return
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => void save(), delay)
  }

  /** Sends this device's globes to the account and takes in everybody else's. */
  function save(): Promise<void> {
    if (!signedIn.value) return Promise.resolve()
    if (timer) clearTimeout(timer)
    timer = null
    if (sending) {
      again = true
      return sending
    }
    const mine = visit
    const run = (async () => {
      do {
        again = false
        await send(mine)
      } while (again && mine === visit && saveState.value !== 'offline')
    })().finally(() => {
      if (sending === run) sending = null
    })
    sending = run
    return run
  }

  async function send(mine: number) {
    saveState.value = 'saving'
    const response = await performFetch<Account>(
      API,
      { method: 'POST', body: JSON.stringify({ progress: progress.value }) },
      0,
    )
    if (mine !== visit) return
    if (!response.success || !response.data) {
      saveState.value = 'offline'
      schedule(RETRY_DELAY_MS)
      return
    }
    const account = readProgress(response.data.progress)
    if (!covers(progress.value, account))
      keep(mergeProgress(progress.value, account))
    saveState.value = 'saved'
    savedAt.value = Date.now()
    if (!covers(account, progress.value)) schedule(SAVE_DELAY_MS)
  }

  /** Opens the laboratory of whoever is signed in. */
  async function open(userId: number | null | undefined): Promise<void> {
    close()
    device ||= readDevice()
    owner.value = gameProgressOwner(userId)
    progress.value = readStored(storageKey()) ?? freshProgress()
    freshAchievements.value = []
    saveState.value = signedIn.value ? 'saving' : 'guest'
    savedAt.value = null
    if (signedIn.value) {
      await save()
      freshAchievements.value = []
    }
  }

  function close() {
    visit++
    if (timer) clearTimeout(timer)
    timer = null
    sending = null
    again = false
  }

  function brew(first: string, second: string): MixResult {
    const result = mix(first, second, found.value, recipes.value)
    change(recordMix(progress.value, result, device, Date.now()))
    return result
  }

  function smash() {
    change(recordSmash(progress.value, device))
  }

  function toggleFavorite(id: string) {
    if (!found.value.has(id)) return
    change({
      ...progress.value,
      favorites: {
        ...progress.value.favorites,
        [id]: { on: !isFavorite(id), at: Date.now() },
      },
    })
  }

  function hintLevel(id: string): HintLevel {
    return progress.value.hints[id]?.level ?? 0
  }

  function hints(id: string): Hint[] {
    const entry = progress.value.hints[id]
    const recipe = entry && splitPair(entry.pair)
    return recipe ? hintsFor(recipe, entry.level) : []
  }

  function takeHint(id: string) {
    if (found.value.has(id)) return
    const entry = progress.value.hints[id]
    const recipe = hintedRecipe(id, found.value)
    if (!recipe || entry?.level === 3) return
    change({
      ...progress.value,
      hints: {
        ...progress.value.hints,
        [id]: entry
          ? { ...entry, level: entry.level === 1 ? 2 : 3 }
          : { level: 1, pair: pairKey(...recipe) },
      },
    })
  }

  /** True the first time. */
  function findSecret(id: string): boolean {
    if (id in progress.value.secrets) return false
    change({
      ...progress.value,
      secrets: { ...progress.value.secrets, [id]: Date.now() },
    })
    return true
  }

  function setSettings(patch: Partial<LabSettings>) {
    change({
      ...progress.value,
      settings: { value: { ...settings.value, ...patch }, at: Date.now() },
    })
  }

  /** Empties every shelf but the first four places, on every device. */
  function startOver() {
    const fresh = freshProgress(progress.value.era + 1)
    fresh.settings = { value: settings.value, at: Date.now() }
    change(fresh)
    freshAchievements.value = []
  }

  /** What was found on this device before signing in, if anything. */
  function guestFinds(): number {
    if (!signedIn.value) return 0
    const guest = readStored(accountStorageKey('guest', PROGRESS_KEY))
    if (!guest) return 0
    return [...foundSet(guest)].filter((id) => !found.value.has(id)).length
  }

  function bringGuestFinds() {
    const guest = readStored(accountStorageKey('guest', PROGRESS_KEY))
    if (signedIn.value && guest)
      change(
        mergeProgress(progress.value, { ...guest, era: progress.value.era }),
      )
  }

  function takeAchievements() {
    const names = freshAchievements.value
    freshAchievements.value = []
    return LAB_ACHIEVEMENTS.filter(({ id }) => names.includes(id))
  }

  return {
    progress,
    saveState,
    savedAt,
    signedIn,
    found,
    recipes,
    settings,
    earned,
    pages,
    complete,
    newest,
    recent,
    favorites,
    freshAchievements,
    isFavorite,
    open,
    close,
    save,
    brew,
    smash,
    toggleFavorite,
    hintLevel,
    hints,
    takeHint,
    findSecret,
    setSettings,
    startOver,
    guestFinds,
    bringGuestFinds,
    takeAchievements,
  }
})
