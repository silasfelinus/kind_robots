import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import {
  ABODE_ITEM_MAP,
  ABODE_THEME_MAP,
  type AbodeSurfaceKey,
  type AbodeThemeKey,
} from '~/utils/bespokeAbode/catalog'
import { canPlace, clampToRoom, footprintFor } from '~/utils/bespokeAbode/iso'
import {
  ABODE_MAX_BYTES,
  ABODE_MAX_ITEMS,
  STARTER_STEPS,
  emptyRoom,
  emptySave,
  newUid,
  newerSave,
  parseAbodeSave,
  parseRoom,
  serializedSize,
  type AbodeDye,
  type AbodeLighting,
  type AbodePlaced,
  type AbodeRoom,
  type AbodeSave,
  type StarterStep,
} from '~/utils/bespokeAbode/save'
import {
  applyAbodeMix,
  playAbodeMusic,
  playAbodeSfx,
  stopAbodeMusic,
  unlockAbodeAudio,
  type AbodeSfx,
} from '~/utils/bespokeAbode/sound'
import { placedFootprint } from '~/utils/bespokeAbode/render'

export type AbodeScreen = 'title' | 'designer'
export type AbodeSheet = null | 'new' | 'load' | 'settings'
export type AbodeAccountStatus = 'guest' | 'checking' | 'synced' | 'offline'

export interface AbodeSettings {
  master: number
  music: number
  effects: number
  muted: boolean
  reducedMotion: boolean
  showGrid: boolean
  colorSafe: boolean
}

const SETTINGS_KEY = 'kr-bespoke-abode-settings-v1'
const SAVE_KEY = 'kr-bespoke-abode-save-v1-'
const UNDO_LIMIT = 60

const defaultSettings = (): AbodeSettings => ({
  master: 0.8,
  music: 0.55,
  effects: 0.8,
  muted: false,
  reducedMotion: false,
  showGrid: false,
  colorSafe: false,
})

export const useBespokeAbodeStore = defineStore('bespokeAbode', () => {
  const user = useUserStore()

  const screen = ref<AbodeScreen>('title')
  const sheet = ref<AbodeSheet>(null)
  const save = ref<AbodeSave>(emptySave())
  const room = ref<AbodeRoom | null>(null)
  const slotIndex = ref<number | null>(null)
  const slotName = ref('')
  const starter = ref<string[]>([])
  const dirty = ref(false)
  const selectedUid = ref<string | null>(null)
  const placing = ref<string | null>(null)
  const placingFacing = ref<0 | 1>(0)
  const catalogTheme = ref<AbodeThemeKey | 'all'>('all')
  const undoStack = ref<string[]>([])
  const redoStack = ref<string[]>([])
  const settings = ref<AbodeSettings>(defaultSettings())
  const accountStatus = ref<AbodeAccountStatus>('guest')
  const toast = ref<{ text: string; at: number } | null>(null)
  const showcaseTheme = ref<AbodeThemeKey>('haunted')
  const initialized = ref(false)

  let revision: number | null = null
  let pushTimer: ReturnType<typeof setTimeout> | null = null
  let autosaveTimer: ReturnType<typeof setTimeout> | null = null

  const owner = () =>
    import.meta.client &&
    user.token &&
    !user.isGuest &&
    user.authenticatedUserId
      ? user.authenticatedUserId
      : null

  const storageKey = () => SAVE_KEY + (owner() ?? 'guest')

  const selected = computed<AbodePlaced | null>(
    () =>
      room.value?.items.find((item) => item.uid === selectedUid.value) ?? null,
  )
  const selectedItem = computed(() =>
    selected.value ? (ABODE_ITEM_MAP[selected.value.item] ?? null) : null,
  )
  const theme = computed(() =>
    room.value
      ? ABODE_THEME_MAP[room.value.theme]
      : ABODE_THEME_MAP[showcaseTheme.value],
  )
  const hasSaves = computed(() => save.value.slots.some(Boolean))
  const canUndo = computed(() => undoStack.value.length > 0)
  const canRedo = computed(() => redoStack.value.length > 0)
  const starterSteps = computed(() =>
    STARTER_STEPS.map((step) => ({
      ...step,
      done: starter.value.includes(step.key),
    })),
  )
  const starterDone = computed(() =>
    starterSteps.value.every((step) => step.done),
  )
  const itemCount = computed(() => room.value?.items.length ?? 0)

  function readLocal<T>(key: string): unknown {
    if (!import.meta.client) return null
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : null
    } catch {
      return null
    }
  }

  function writeLocal(key: string, value: unknown) {
    if (!import.meta.client) return
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      notify('This browser is not keeping saves right now.')
    }
  }

  function sfx(kind: AbodeSfx) {
    playAbodeSfx(kind)
  }

  function notify(text: string) {
    toast.value = { text, at: Date.now() }
  }

  async function initialize() {
    if (initialized.value) return
    initialized.value = true
    const storedSettings = readLocal<AbodeSettings>(SETTINGS_KEY)
    if (storedSettings && typeof storedSettings === 'object')
      settings.value = {
        ...defaultSettings(),
        ...(storedSettings as Partial<AbodeSettings>),
      }
    if (
      import.meta.client &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches &&
      !storedSettings
    )
      settings.value.reducedMotion = true
    save.value = parseAbodeSave(readLocal(storageKey())) ?? emptySave()
    const themes = Object.keys(ABODE_THEME_MAP) as AbodeThemeKey[]
    showcaseTheme.value = themes[new Date().getDate() % themes.length]!
    await syncAccount()
  }

  function persist() {
    save.value.updatedAt = new Date().toISOString()
    writeLocal(storageKey(), save.value)
    schedulePush()
  }

  async function syncAccount() {
    if (!owner()) {
      accountStatus.value = 'guest'
      return
    }
    accountStatus.value = 'checking'
    const result = await performFetch<{
      save: unknown
      revision: number | null
    }>('/api/bespoke-abode/save', {}, 1)
    if (!result.success || !result.data) {
      accountStatus.value = 'offline'
      return
    }
    revision = result.data.revision ?? null
    const remote = parseAbodeSave(result.data.save)
    if (newerSave(save.value, remote) === 'remote' && remote) {
      save.value = remote
      writeLocal(storageKey(), remote)
      accountStatus.value = 'synced'
      return
    }
    accountStatus.value = 'synced'
    if (save.value.slots.some(Boolean)) await pushAccount()
  }

  function schedulePush() {
    if (!owner()) return
    if (pushTimer) clearTimeout(pushTimer)
    pushTimer = setTimeout(() => void pushAccount(), 1500)
  }

  async function pushAccount() {
    if (!owner()) return
    if (serializedSize(save.value) > ABODE_MAX_BYTES) {
      accountStatus.value = 'offline'
      notify('This home is too large to sync; it is kept on this device.')
      return
    }
    const result = await performFetch<{ revision: number }>(
      '/api/bespoke-abode/save',
      {
        method: 'PUT',
        body: JSON.stringify({ save: save.value, expectedRevision: revision }),
      },
      1,
    )
    if (result.success && result.data) {
      revision = result.data.revision
      accountStatus.value = 'synced'
    } else if (result.status === 409) {
      revision = null
      await syncAccount()
    } else {
      accountStatus.value = 'offline'
    }
  }

  function openSheet(next: AbodeSheet) {
    sfx('ui')
    sheet.value = next
  }

  function resetHistory() {
    undoStack.value = []
    redoStack.value = []
    selectedUid.value = null
    placing.value = null
    dirty.value = false
  }

  function enterDesigner() {
    screen.value = 'designer'
    sheet.value = null
    unlockAbodeAudio()
    startMusic()
  }

  function startNew(themeKey: AbodeThemeKey) {
    room.value = emptyRoom(themeKey, 8)
    const free = save.value.slots.findIndex((slot) => !slot)
    slotIndex.value = free === -1 ? null : free
    slotName.value = room.value.name
    starter.value = []
    resetHistory()
    enterDesigner()
    sfx('chime')
  }

  function loadSlot(index: number) {
    const slot = save.value.slots[index]
    if (!slot) return
    room.value = parseRoom(JSON.parse(JSON.stringify(slot.room)))
    slotIndex.value = index
    slotName.value = slot.name
    starter.value = [...slot.starter]
    save.value.activeSlot = index
    writeLocal(storageKey(), save.value)
    resetHistory()
    enterDesigner()
  }

  function continueLast() {
    const index =
      save.value.activeSlot ?? save.value.slots.findIndex((slot) => !!slot)
    if (index !== null && index >= 0) loadSlot(index)
  }

  function saveToSlot(index = slotIndex.value ?? 0, name = slotName.value) {
    if (!room.value) return
    const clean = name.trim().slice(0, 40) || room.value.name
    const existingId = save.value.slots[index]?.id
    if (!starter.value.includes('save')) starter.value.push('save')
    save.value.slots[index] = {
      id: existingId ?? newUid(),
      name: clean,
      savedAt: new Date().toISOString(),
      room: JSON.parse(JSON.stringify(room.value)),
      starter: [...starter.value],
    }
    save.value.activeSlot = index
    slotIndex.value = index
    slotName.value = clean
    dirty.value = false
    persist()
    notify('Saved to slot ' + (index + 1))
    completeStep('save')
  }

  function deleteSlot(index: number) {
    save.value.slots[index] = null
    if (save.value.activeSlot === index) save.value.activeSlot = null
    if (slotIndex.value === index) slotIndex.value = null
    persist()
    sfx('remove')
  }

  function eraseAllSaves() {
    save.value = emptySave()
    slotIndex.value = null
    persist()
    notify('All saved homes erased.')
    sfx('remove')
  }

  function backToTitle() {
    if (dirty.value && slotIndex.value !== null) saveToSlot(slotIndex.value)
    screen.value = 'title'
    sheet.value = null
    selectedUid.value = null
    placing.value = null
    sfx('ui')
  }

  function scheduleAutosave() {
    if (slotIndex.value === null) return
    if (autosaveTimer) clearTimeout(autosaveTimer)
    autosaveTimer = setTimeout(() => {
      if (dirty.value && slotIndex.value !== null) saveToSlot(slotIndex.value)
    }, 4000)
  }

  function snapshot() {
    if (!room.value) return
    undoStack.value.push(JSON.stringify(room.value))
    if (undoStack.value.length > UNDO_LIMIT) undoStack.value.shift()
    redoStack.value = []
  }

  function commit(mutate: (target: AbodeRoom) => void, step?: StarterStep) {
    if (!room.value) return
    snapshot()
    mutate(room.value)
    dirty.value = true
    if (step) completeStep(step)
    scheduleAutosave()
  }

  function undo() {
    if (!room.value || !undoStack.value.length) return
    redoStack.value.push(JSON.stringify(room.value))
    room.value = parseRoom(JSON.parse(undoStack.value.pop()!))
    dirty.value = true
    if (selectedUid.value && !selected.value) selectedUid.value = null
    sfx('ui')
  }

  function redo() {
    if (!room.value || !redoStack.value.length) return
    undoStack.value.push(JSON.stringify(room.value))
    room.value = parseRoom(JSON.parse(redoStack.value.pop()!))
    dirty.value = true
    sfx('ui')
  }

  function completeStep(step: StarterStep) {
    if (starter.value.includes(step) && step !== 'save') return
    if (!starter.value.includes(step)) starter.value.push(step)
    const title = STARTER_STEPS.find((entry) => entry.key === step)?.title
    if (step !== 'save' && title) notify('Starter step done: ' + title)
    sfx('chime')
  }

  function footprintsExcept(uid: string | null) {
    return (room.value?.items ?? [])
      .filter((item) => item.uid !== uid)
      .map((item) => placedFootprint(item))
  }

  function fits(
    item: string,
    x: number,
    y: number,
    facing: 0 | 1,
    ignore: string | null,
  ) {
    const catalog = ABODE_ITEM_MAP[item]
    if (!catalog || !room.value) return false
    const [w, d] = footprintFor(catalog.footprint, facing)
    return canPlace(
      { x, y, w, d },
      footprintsExcept(ignore),
      room.value.width,
      room.value.depth,
    )
  }

  function ghostOrigin(
    item: string,
    tileX: number,
    tileY: number,
    facing: 0 | 1,
  ) {
    const catalog = ABODE_ITEM_MAP[item]
    if (!catalog || !room.value) return { x: tileX, y: tileY }
    const [w, d] = footprintFor(catalog.footprint, facing)
    return clampToRoom(
      tileX - Math.floor((w - 1) / 2),
      tileY - Math.floor((d - 1) / 2),
      w,
      d,
      room.value.width,
      room.value.depth,
    )
  }

  function beginPlacing(item: string) {
    if (!ABODE_ITEM_MAP[item]) return
    placing.value = item
    placingFacing.value = 0
    selectedUid.value = null
    sfx('pick')
  }

  function cancelPlacing() {
    placing.value = null
  }

  function placeAt(x: number, y: number) {
    const item = placing.value
    if (!item || !room.value) return false
    if (room.value.items.length >= ABODE_MAX_ITEMS) {
      notify('This room is full. Remove something first.')
      sfx('deny')
      return false
    }
    if (!fits(item, x, y, placingFacing.value, null)) {
      sfx('deny')
      return false
    }
    const uid = newUid()
    commit((target) => {
      target.items.push({
        uid,
        item,
        x,
        y,
        facing: placingFacing.value,
        scale: 1,
        dye: null,
      })
    }, 'place')
    selectedUid.value = uid
    placing.value = null
    sfx('place')
    return true
  }

  function select(uid: string | null) {
    selectedUid.value = uid
    if (uid) sfx('pick')
  }

  function moveItem(uid: string, x: number, y: number) {
    const placed = room.value?.items.find((item) => item.uid === uid)
    if (!placed) return false
    if (placed.x === x && placed.y === y) return true
    if (!fits(placed.item, x, y, placed.facing, uid)) {
      sfx('deny')
      return false
    }
    commit((target) => {
      const entry = target.items.find((item) => item.uid === uid)
      if (entry) {
        entry.x = x
        entry.y = y
      }
    }, 'move')
    sfx('place')
    return true
  }

  function nudgeSelected(dx: number, dy: number) {
    const placed = selected.value
    if (placed) moveItem(placed.uid, placed.x + dx, placed.y + dy)
  }

  function rotateSelected() {
    if (placing.value) {
      placingFacing.value = placingFacing.value === 0 ? 1 : 0
      sfx('rotate')
      return
    }
    const placed = selected.value
    if (!placed) return
    const next: 0 | 1 = placed.facing === 0 ? 1 : 0
    const catalog = ABODE_ITEM_MAP[placed.item]
    if (!catalog || !room.value) return
    const [w, d] = footprintFor(catalog.footprint, next)
    const origin = clampToRoom(
      placed.x,
      placed.y,
      w,
      d,
      room.value.width,
      room.value.depth,
    )
    if (!fits(placed.item, origin.x, origin.y, next, placed.uid)) {
      notify('No room to turn it here.')
      sfx('deny')
      return
    }
    commit((target) => {
      const entry = target.items.find((item) => item.uid === placed.uid)
      if (entry) {
        entry.facing = next
        entry.x = origin.x
        entry.y = origin.y
      }
    }, 'rotate')
    sfx('rotate')
  }

  function scaleSelected(scale: number) {
    const placed = selected.value
    if (!placed) return
    commit((target) => {
      const entry = target.items.find((item) => item.uid === placed.uid)
      if (entry) entry.scale = Math.min(1.5, Math.max(0.6, scale))
    })
    sfx('ui')
  }

  function dyeSelected(dye: AbodeDye | null) {
    const placed = selected.value
    if (!placed) return
    commit(
      (target) => {
        const entry = target.items.find((item) => item.uid === placed.uid)
        if (entry) entry.dye = dye
      },
      dye ? 'dye' : undefined,
    )
    sfx('dye')
  }

  function removeSelected() {
    const placed = selected.value
    if (!placed) return
    commit((target) => {
      target.items = target.items.filter((item) => item.uid !== placed.uid)
    })
    selectedUid.value = null
    sfx('remove')
  }

  function duplicateSelected() {
    const placed = selected.value
    if (!placed || !room.value) return
    for (let radius = 1; radius < 10; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = placed.x + dx
          const y = placed.y + dy
          if (!fits(placed.item, x, y, placed.facing, null)) continue
          const uid = newUid()
          commit((target) => {
            target.items.push({
              ...placed,
              uid,
              x,
              y,
              dye: placed.dye ? { ...placed.dye } : null,
            })
          })
          selectedUid.value = uid
          sfx('place')
          return
        }
      }
    }
    notify('No free spot for a copy.')
    sfx('deny')
  }

  function setSurface(part: 'wall' | 'floor', surface: AbodeSurfaceKey) {
    commit((target) => {
      target[part].surface = surface
    }, 'walls')
    sfx('dye')
  }

  function setPaint(part: 'wall' | 'floor', paint: string) {
    commit((target) => {
      target[part] = { surface: 'paint', paint }
    }, 'walls')
  }

  function setLighting(lighting: AbodeLighting) {
    commit((target) => {
      target.lighting = lighting
    })
    sfx('ui')
  }

  function setRoomTheme(themeKey: AbodeThemeKey) {
    const look = ABODE_THEME_MAP[themeKey]
    commit((target) => {
      target.theme = themeKey
      target.wall = { surface: look.wall.surface, paint: look.wall.paint }
      target.floor = { surface: look.floor.surface, paint: look.floor.paint }
    }, 'walls')
    startMusic()
    sfx('dye')
  }

  function setRoomSize(size: number) {
    if (!room.value) return
    const shrinking = room.value.items.filter((item) => {
      const fp = placedFootprint(item)
      return fp.x + fp.w > size || fp.y + fp.d > size
    })
    if (shrinking.length) {
      notify('Move pieces off the edge before shrinking the room.')
      sfx('deny')
      return
    }
    commit((target) => {
      target.width = size
      target.depth = size
    })
  }

  function renameRoom(name: string) {
    slotName.value = name.slice(0, 40)
    dirty.value = true
  }

  function updateSettings(patch: Partial<AbodeSettings>) {
    settings.value = { ...settings.value, ...patch }
    writeLocal(SETTINGS_KEY, settings.value)
    applyAbodeMix(settings.value)
  }

  function startMusic() {
    unlockAbodeAudio()
    applyAbodeMix(settings.value)
    playAbodeMusic(theme.value.music)
  }

  function stopMusic() {
    stopAbodeMusic()
  }

  watch(
    () => user.authenticatedUserId,
    () => {
      if (!initialized.value) return
      save.value = parseAbodeSave(readLocal(storageKey())) ?? emptySave()
      revision = null
      void syncAccount()
    },
  )

  return {
    screen,
    sheet,
    save,
    room,
    slotIndex,
    slotName,
    starter,
    dirty,
    selectedUid,
    placing,
    placingFacing,
    catalogTheme,
    settings,
    accountStatus,
    toast,
    showcaseTheme,
    selected,
    selectedItem,
    theme,
    hasSaves,
    canUndo,
    canRedo,
    starterSteps,
    starterDone,
    itemCount,
    initialize,
    openSheet,
    startNew,
    loadSlot,
    continueLast,
    saveToSlot,
    deleteSlot,
    eraseAllSaves,
    backToTitle,
    undo,
    redo,
    fits,
    ghostOrigin,
    beginPlacing,
    cancelPlacing,
    placeAt,
    select,
    moveItem,
    nudgeSelected,
    rotateSelected,
    scaleSelected,
    dyeSelected,
    removeSelected,
    duplicateSelected,
    setSurface,
    setPaint,
    setLighting,
    setRoomTheme,
    setRoomSize,
    renameRoom,
    updateSettings,
    startMusic,
    stopMusic,
    notify,
  }
})
