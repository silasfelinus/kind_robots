import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import { useAchievementStore } from '~/stores/achievementStore'
import { BESPOKE_ABODE_ACHIEVEMENTS } from '~/utils/achievements/catalog/main/bespoke-abode'
import {
  ABODE_ITEMS,
  ABODE_ITEM_MAP,
  ABODE_THEME_MAP,
  type AbodeDyeDef,
  type AbodeSurfaceKey,
  type AbodeThemeKey,
} from '~/utils/bespokeAbode/catalog'
import {
  clampToRoom,
  footprintFor,
  type Facing,
} from '~/utils/bespokeAbode/iso'
import {
  MAX_STRETCH,
  fitsInRoom,
  isStretchable,
  supportFor,
  topItemsOn,
  wallLength,
  wallSpan,
  type PlacementCandidate,
} from '~/utils/bespokeAbode/placement'
import {
  ABODE_MAX_BYTES,
  ABODE_MAX_ITEMS,
  STARTER_STEPS,
  emptyRoom,
  emptySave,
  newHome,
  newUid,
  newerSave,
  parseAbodeSave,
  parseHome,
  serializedSize,
  type AbodeDye,
  type AbodeDyeChannel,
  type AbodeHome,
  type AbodeLighting,
  type AbodePlaced,
  type AbodeRoom,
  type AbodeSave,
  type StarterStep,
} from '~/utils/bespokeAbode/save'
import {
  ABODE_SHOP,
  STARTER_BONUS,
  applyEvent,
  buy,
  claimEvergreen,
  claimQuest,
  EVERGREEN_GOALS,
  evergreenProgress,
  evergreenReady,
  hasDyePack,
  maxRoomSize,
  maxRooms,
  questDefs,
  refreshQuests,
  type AbodeEvent,
} from '~/utils/bespokeAbode/progress'
import { earnedAchievements } from '~/utils/bespokeAbode/achievements'
import { flipRoom } from '~/utils/bespokeAbode/transform'
import {
  applyAbodeMix,
  playAbodeMusic,
  playAbodeSfx,
  stopAbodeMusic,
  unlockAbodeAudio,
  type AbodeSfx,
} from '~/utils/bespokeAbode/sound'

export type AbodeScreen = 'title' | 'designer'
export type AbodeSheet =
  | null
  | 'new'
  | 'load'
  | 'settings'
  | 'quests'
  | 'achievements'
  | 'collection'
  | 'boutique'
  | 'album'
  | 'desk'
  | 'chat'
  | 'home'
  | 'gallery'
  | 'contest'
  | 'share'
export type AbodeAccountStatus = 'guest' | 'checking' | 'synced' | 'offline'
export type AbodeCatalogFilter = AbodeThemeKey | 'all' | 'favourites'

export interface AbodeSettings {
  master: number
  music: number
  effects: number
  muted: boolean
  reducedMotion: boolean
  showGrid: boolean
  colorSafe: boolean
  textSize: AbodeTextSize
  highContrast: boolean
}

export type AbodeTextSize = 'standard' | 'large' | 'larger'
export const ABODE_TEXT_SCALE: Record<AbodeTextSize, number> = {
  standard: 1,
  large: 1.15,
  larger: 1.3,
}

export interface AbodePhoto {
  id: string
  at: string
  room: string
  src: string
}

export interface AbodeRequest {
  id: number
  title: string
  kind: string
  status: string
  createdAt: string
  requester: string
}

const SETTINGS_KEY = 'kr-bespoke-abode-settings-v1'
const SAVE_KEY = 'kr-bespoke-abode-save-v1-'
const ALBUM_KEY = 'kr-bespoke-abode-album-v1-'
const ALBUM_LIMIT = 24
const UNDO_LIMIT = 60

const defaultSettings = (): AbodeSettings => ({
  master: 0.8,
  music: 0.55,
  effects: 0.8,
  muted: false,
  reducedMotion: false,
  showGrid: false,
  colorSafe: false,
  textSize: 'standard',
  highContrast: false,
})

const ACHIEVEMENT_LABELS: Record<string, string> = Object.fromEntries(
  BESPOKE_ABODE_ACHIEVEMENTS.map((entry) => [
    `${entry.game}-${entry.key}`,
    entry.label,
  ]),
)

export const useBespokeAbodeStore = defineStore('bespokeAbode', () => {
  const user = useUserStore()

  const screen = ref<AbodeScreen>('title')
  const sheet = ref<AbodeSheet>(null)
  const save = ref<AbodeSave>(emptySave())
  const home = ref<AbodeHome | null>(null)
  const slotIndex = ref<number | null>(null)
  const dirty = ref(false)
  const selectedUid = ref<string | null>(null)
  const placing = ref<string | null>(null)
  const placingFacing = ref<Facing>(0)
  const catalogTheme = ref<AbodeCatalogFilter>('all')
  const search = ref('')
  const undoStack = ref<string[]>([])
  const redoStack = ref<string[]>([])
  const settings = ref<AbodeSettings>(defaultSettings())
  const accountStatus = ref<AbodeAccountStatus>('guest')
  const toast = ref<{ text: string; at: number } | null>(null)
  const showcaseTheme = ref<AbodeThemeKey>('haunted')
  const initialized = ref(false)
  const album = ref<AbodePhoto[]>([])
  const photoMode = ref(false)
  const requests = ref<AbodeRequest[]>([])
  const deskStatus = ref<'idle' | 'loading' | 'sending' | 'error'>('idle')
  const deskMessage = ref('')
  const badgeArt = ref<Record<string, string>>({})
  const pulse = ref<{ uid: string; at: number } | null>(null)
  const dyeChannel = ref<AbodeDyeChannel>('dye')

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
  const albumKey = () => ALBUM_KEY + (owner() ?? 'guest')

  const progress = computed(() => save.value.progress)
  const room = computed<AbodeRoom | null>(
    () => home.value?.rooms[home.value.activeRoom] ?? null,
  )
  const roomIndex = computed(() => home.value?.activeRoom ?? 0)
  const slotName = computed(() => home.value?.name ?? '')
  const starter = computed(() => home.value?.starter ?? [])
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
  const roomLimit = computed(() => maxRooms(progress.value))
  const sizeLimit = computed(() => maxRoomSize(progress.value))
  const quests = computed(() => {
    const defs = questDefs(progress.value)
    const rows = (period: 'daily' | 'weekly') =>
      defs[period].map((def) => {
        const state = progress.value[period].find(
          (entry) => entry.id === def.id,
        )
        return {
          ...def,
          period,
          progress: Math.min(def.target, state?.progress ?? 0),
          claimed: state?.claimed ?? false,
        }
      })
    return { daily: rows('daily'), weekly: rows('weekly') }
  })
  const evergreenQuests = computed(() =>
    EVERGREEN_GOALS.map((def) => ({
      id: def.id,
      title: def.title,
      target: def.target,
      reward: def.reward,
      progress: evergreenProgress(progress.value, def),
      claimed: progress.value.evergreen.includes(def.id),
    })),
  )
  const questsReady = computed(
    () =>
      [...quests.value.daily, ...quests.value.weekly].filter(
        (quest) => quest.progress >= quest.target && !quest.claimed,
      ).length + evergreenReady(progress.value).length,
  )
  const isDeskUser = computed(() => {
    const current = user.user as
      { id?: number; username?: string; email?: string } | null | undefined
    if (user.isAdmin) return true
    if (!current) return false
    return (
      current.id === 1279 ||
      current.username?.toLowerCase() === 'superkate' ||
      current.email?.toLowerCase() === 'superkate@kindrobots.org' ||
      current.email?.toLowerCase() === 'superkate@gmail.com'
    )
  })

  function readLocal(key: string): unknown {
    if (!import.meta.client) return null
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : null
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

  function loadAlbum() {
    const raw = readLocal(albumKey())
    album.value = Array.isArray(raw)
      ? raw
          .filter(
            (entry): entry is AbodePhoto =>
              !!entry &&
              typeof entry === 'object' &&
              typeof (entry as AbodePhoto).src === 'string' &&
              (entry as AbodePhoto).src.startsWith('data:image/'),
          )
          .slice(0, ALBUM_LIMIT)
      : []
  }

  async function initialize() {
    if (initialized.value) return
    initialized.value = true
    const storedSettings = readLocal(SETTINGS_KEY)
    if (storedSettings && typeof storedSettings === 'object')
      settings.value = {
        ...defaultSettings(),
        ...(storedSettings as Partial<AbodeSettings>),
      }
    if (!(settings.value.textSize in ABODE_TEXT_SCALE))
      settings.value.textSize = 'standard'
    if (
      import.meta.client &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches &&
      !storedSettings
    )
      settings.value.reducedMotion = true
    if (
      import.meta.client &&
      window.matchMedia?.('(prefers-contrast: more)').matches &&
      !storedSettings
    )
      settings.value.highContrast = true
    save.value = parseAbodeSave(readLocal(storageKey())) ?? emptySave()
    loadAlbum()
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
    if (save.value.slots.some(Boolean) || save.value.progress.earned)
      await pushAccount()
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
      notify('Your homes are too large to sync; they are kept on this device.')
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
    if (next === 'quests') refreshQuests(progress.value)
    if (next === 'desk') void fetchRequests()
    if (next === 'achievements') void loadBadgeArt()
    sheet.value = next
  }

  function track(event: AbodeEvent) {
    const finished = applyEvent(progress.value, event)
    finished.forEach((title) => notify('Quest ready to claim: ' + title))
    if (finished.length) sfx('chime')
    awardAchievements()
    persist()
  }

  function awardAchievements() {
    const codes = earnedAchievements(progress.value, home.value)
    if (!codes.length) return
    const achievements = useAchievementStore()
    for (const code of codes) {
      progress.value.awarded.push(code)
      if (code === 'bespoke-abode-housewarming') {
        progress.value.coins += STARTER_BONUS
        progress.value.earned += STARTER_BONUS
      }
      notify('Achievement: ' + (ACHIEVEMENT_LABELS[code] ?? code))
      void achievements.rewardAchievementByCode(code)
    }
    sfx('chime')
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
    home.value = newHome(themeKey)
    const free = save.value.slots.findIndex((slot) => !slot)
    slotIndex.value = free === -1 ? null : free
    resetHistory()
    enterDesigner()
    track({ type: 'start-home', theme: themeKey })
    sfx('chime')
  }

  function loadSlot(index: number) {
    const slot = save.value.slots[index]
    if (!slot) return
    home.value = parseHome(JSON.parse(JSON.stringify(slot)))
    slotIndex.value = index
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
    if (!home.value) return
    const clean = name.trim().slice(0, 40) || home.value.rooms[0]!.name
    if (!home.value.starter.includes('save')) home.value.starter.push('save')
    home.value.name = clean
    home.value.savedAt = new Date().toISOString()
    save.value.slots[index] = JSON.parse(JSON.stringify(home.value))
    save.value.activeSlot = index
    slotIndex.value = index
    dirty.value = false
    notify('Saved to slot ' + (index + 1))
    sfx('chime')
    track({ type: 'save' })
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
    album.value = []
    writeLocal(albumKey(), [])
    persist()
    notify('Progress reset. Every home, coin and unlock is cleared.')
    sfx('remove')
  }

  function backToTitle() {
    if (dirty.value && slotIndex.value !== null) saveToSlot(slotIndex.value)
    screen.value = 'title'
    sheet.value = null
    selectedUid.value = null
    placing.value = null
    photoMode.value = false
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
    if (!home.value) return
    undoStack.value.push(JSON.stringify(home.value))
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

  function restore(json: string) {
    home.value = parseHome(JSON.parse(json))
    dirty.value = true
    if (selectedUid.value && !selected.value) selectedUid.value = null
  }

  function undo() {
    if (!home.value || !undoStack.value.length) return
    redoStack.value.push(JSON.stringify(home.value))
    restore(undoStack.value.pop()!)
    sfx('ui')
  }

  function redo() {
    if (!home.value || !redoStack.value.length) return
    undoStack.value.push(JSON.stringify(home.value))
    restore(redoStack.value.pop()!)
    sfx('ui')
  }

  function completeStep(step: StarterStep) {
    if (!home.value || home.value.starter.includes(step)) return
    home.value.starter.push(step)
    const title = STARTER_STEPS.find((entry) => entry.key === step)?.title
    if (step !== 'save' && title) notify('Starter step done: ' + title)
    sfx('chime')
  }

  function fits(
    item: string,
    x: number,
    y: number,
    facing: Facing,
    ignore: string | null,
  ) {
    if (!room.value) return false
    return fitsInRoom(room.value, { item, x, y, facing }, ignore)
  }

  function ghostOrigin(
    item: string,
    tileX: number,
    tileY: number,
    facing: Facing,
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

  function wallOrigin(
    item: string,
    along: number,
    level: number,
    facing: Facing,
  ) {
    if (!room.value) return { x: 0, y: level }
    const span = wallSpan({ item, x: 0, y: 0, facing })
    const length = wallLength(room.value, facing)
    return {
      x: Math.max(0, Math.min(length - span, Math.round(along - span / 2))),
      y: level,
    }
  }

  function beginPlacing(item: string) {
    if (!ABODE_ITEM_MAP[item] || !isUnlocked(item)) return
    placing.value = item
    placingFacing.value = 0
    selectedUid.value = null
    sfx('pick')
  }

  function cancelPlacing() {
    placing.value = null
  }

  function placeAt(x: number, y: number, facing: Facing = placingFacing.value) {
    const item = placing.value
    if (!item || !room.value) return false
    if (room.value.items.length >= ABODE_MAX_ITEMS) {
      notify('This room is full. Remove something first.')
      sfx('deny')
      return false
    }
    if (!fits(item, x, y, facing, null)) {
      sfx('deny')
      return false
    }
    const uid = newUid()
    commit((target) => {
      target.items.push({ uid, item, x, y, facing, scale: 1, dye: null })
    }, 'place')
    selectedUid.value = uid
    placing.value = null
    sfx('place')
    bump(uid)
    const catalog = ABODE_ITEM_MAP[item]!
    track({
      type: 'place',
      item,
      theme: catalog.theme,
      mount: catalog.mount,
      category: catalog.category,
    })
    return true
  }

  function bump(uid: string) {
    pulse.value = {
      uid,
      at: typeof performance === 'undefined' ? 0 : performance.now(),
    }
  }

  function stretchSelected(delta: number) {
    const placed = selected.value
    const catalog = placed ? ABODE_ITEM_MAP[placed.item] : undefined
    if (!placed || !isStretchable(catalog)) return
    const next = Math.max(
      0,
      Math.min(MAX_STRETCH, (placed.length ?? 0) + delta),
    )
    if (next === (placed.length ?? 0)) return
    if (
      !room.value ||
      !fitsInRoom(room.value, { ...placed, length: next }, placed.uid)
    ) {
      notify('No room to stretch it that way.')
      sfx('deny')
      return
    }
    commit((target) => {
      const entry = target.items.find((item) => item.uid === placed.uid)
      if (entry) {
        if (next) entry.length = next
        else delete entry.length
      }
      resettle(target)
    })
    bump(placed.uid)
    sfx('place')
  }

  function flipView() {
    if (!room.value) return
    commit((target) => flipRoom(target))
    selectedUid.value = null
    sfx('rotate')
  }

  function select(uid: string | null) {
    if (uid !== selectedUid.value) dyeChannel.value = 'dye'
    selectedUid.value = uid
    if (uid) sfx('pick')
  }

  function moveItem(uid: string, x: number, y: number, facing?: Facing) {
    const target = room.value
    const placed = target?.items.find((item) => item.uid === uid)
    if (!target || !placed) return false
    const nextFacing = facing ?? placed.facing
    if (placed.x === x && placed.y === y && placed.facing === nextFacing)
      return true
    if (!fits(placed.item, x, y, nextFacing, uid)) {
      sfx('deny')
      return false
    }
    const catalog = ABODE_ITEM_MAP[placed.item]
    const carried =
      catalog?.mount === 'floor' && catalog.surface > 0
        ? topItemsOn(target, uid).map((entry) => entry.uid)
        : []
    const dx = x - placed.x
    const dy = y - placed.y
    commit((room) => {
      const entry = room.items.find((item) => item.uid === uid)
      if (!entry) return
      entry.x = x
      entry.y = y
      entry.facing = nextFacing
      room.items
        .filter((item) => carried.includes(item.uid))
        .forEach((item) => {
          item.x += dx
          item.y += dy
        })
      resettle(room)
    }, 'move')
    sfx('place')
    bump(uid)
    track({ type: 'move' })
    return true
  }

  function resettle(target: AbodeRoom) {
    const keep: AbodePlaced[] = []
    let dropped = 0
    for (const item of target.items) {
      const catalog = ABODE_ITEM_MAP[item.item]
      if (catalog?.mount === 'surface' && !supportFor(target, item)) {
        const probe = { width: target.width, depth: target.depth, items: keep }
        if (!fitsInRoom(probe, item)) {
          dropped++
          continue
        }
      }
      keep.push(item)
    }
    target.items = keep
    if (dropped) notify(`${dropped} tabletop piece(s) had nowhere to land.`)
  }

  function nudgeSelected(dx: number, dy: number) {
    const placed = selected.value
    if (!placed) return
    const catalog = ABODE_ITEM_MAP[placed.item]
    if (catalog?.mount === 'wall')
      moveItem(placed.uid, placed.x + dx + dy, placed.y)
    else moveItem(placed.uid, placed.x + dx, placed.y + dy)
  }

  function nextFacing(item: string, facing: Facing): Facing {
    const catalog = ABODE_ITEM_MAP[item]
    if (catalog?.back && catalog.mount !== 'wall')
      return ((facing + 1) % 4) as Facing
    return (facing ^ 1) as Facing
  }

  function rotateSelected() {
    if (placing.value) {
      placingFacing.value = nextFacing(placing.value, placingFacing.value)
      sfx('rotate')
      return
    }
    const placed = selected.value
    if (!placed || !room.value) return
    const catalog = ABODE_ITEM_MAP[placed.item]
    if (!catalog) return
    const next = nextFacing(placed.item, placed.facing)
    let origin = { x: placed.x, y: placed.y }
    if (catalog.mount === 'wall') {
      origin = {
        x: Math.min(
          placed.x,
          wallLength(room.value, next) - catalog.footprint[0],
        ),
        y: placed.y,
      }
    } else {
      const [w, d] = footprintFor(catalog.footprint, next)
      origin = clampToRoom(
        placed.x,
        placed.y,
        w,
        d,
        room.value.width,
        room.value.depth,
      )
    }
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
      resettle(target)
    }, 'rotate')
    sfx('rotate')
    track({ type: 'rotate' })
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

  function dyeAllowed(def: AbodeDyeDef) {
    return hasDyePack(progress.value, def.pack)
  }

  function dyeSelected(dye: AbodeDye | null, channel = dyeChannel.value) {
    const placed = selected.value
    if (!placed) return
    commit(
      (target) => {
        const entry = target.items.find((item) => item.uid === placed.uid)
        if (!entry) return
        if (channel === 'dye') entry.dye = dye
        else if (dye) entry[channel] = dye
        else if (channel === 'trim') delete entry.trim
        else delete entry.accent
      },
      dye ? 'dye' : undefined,
    )
    sfx('dye')
    bump(placed.uid)
    if (dye) track({ type: 'dye', mode: dye.mode ?? 'solid' })
  }

  function removeSelected() {
    const placed = selected.value
    if (!placed) return
    commit((target) => {
      target.items = target.items.filter((item) => item.uid !== placed.uid)
      resettle(target)
    })
    selectedUid.value = null
    sfx('remove')
  }

  function duplicateSelected() {
    const placed = selected.value
    if (!placed || !room.value) return
    const catalog = ABODE_ITEM_MAP[placed.item]
    const candidates: PlacementCandidate[] = []
    if (catalog?.mount === 'wall') {
      for (let level = 0; level < 3; level++)
        for (let along = 0; along < 10; along++)
          for (const facing of [
            placed.facing,
            placed.facing === 0 ? 1 : 0,
          ] as Facing[])
            candidates.push({ item: placed.item, x: along, y: level, facing })
    } else {
      for (let radius = 1; radius < 10; radius++)
        for (let dy = -radius; dy <= radius; dy++)
          for (let dx = -radius; dx <= radius; dx++)
            candidates.push({
              item: placed.item,
              x: placed.x + dx,
              y: placed.y + dy,
              facing: placed.facing,
            })
    }
    const spot = candidates.find((entry) =>
      fits(entry.item, entry.x, entry.y, entry.facing, null),
    )
    if (!spot) {
      notify('No free spot for a copy.')
      sfx('deny')
      return
    }
    const uid = newUid()
    commit((target) => {
      target.items.push({
        ...placed,
        uid,
        x: spot.x,
        y: spot.y,
        facing: spot.facing,
        dye: placed.dye ? { ...placed.dye } : null,
        ...(placed.trim ? { trim: { ...placed.trim } } : {}),
        ...(placed.accent ? { accent: { ...placed.accent } } : {}),
      })
    })
    selectedUid.value = uid
    sfx('place')
    if (catalog)
      track({
        type: 'place',
        item: placed.item,
        theme: catalog.theme,
        mount: catalog.mount,
        category: catalog.category,
      })
  }

  function setSurface(part: 'wall' | 'floor', surface: AbodeSurfaceKey) {
    commit((target) => {
      target[part].surface = surface
    }, 'walls')
    sfx('dye')
    track({ type: 'walls' })
  }

  function setPaint(part: 'wall' | 'floor', paint: string) {
    commit((target) => {
      target[part] = { surface: 'paint', paint }
    }, 'walls')
    track({ type: 'walls' })
  }

  function setLighting(lighting: AbodeLighting) {
    commit((target) => {
      target.lighting = lighting
    })
    sfx('ui')
    track({ type: 'lighting', value: lighting })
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
    track({ type: 'start-home', theme: themeKey })
  }

  function setRoomSize(size: number) {
    if (!room.value) return
    if (size > sizeLimit.value) {
      notify('Unlock bigger rooms in the Boutique.')
      sfx('deny')
      return
    }
    const target = room.value
    const outside = target.items.some((item) => {
      const probe = { ...target, width: size, depth: size }
      return !fitsInRoom(probe, item, item.uid)
    })
    if (outside) {
      notify('Move pieces off the edge before shrinking the room.')
      sfx('deny')
      return
    }
    commit((room) => {
      room.width = size
      room.depth = size
    })
  }

  function renameHome(name: string) {
    if (!home.value) return
    home.value.name = name.slice(0, 40)
    dirty.value = true
  }

  function renameRoom(name: string) {
    if (!room.value) return
    room.value.name = name.slice(0, 40) || room.value.name
    dirty.value = true
  }

  function switchRoom(index: number) {
    if (!home.value || index < 0 || index >= home.value.rooms.length) return
    home.value.activeRoom = index
    selectedUid.value = null
    placing.value = null
    startMusic()
    sfx('ui')
  }

  function addRoom(themeKey: AbodeThemeKey) {
    if (!home.value) return
    if (home.value.rooms.length >= roomLimit.value) {
      notify('Unlock more rooms in the Boutique.')
      sfx('deny')
      return
    }
    snapshot()
    home.value.rooms.push(emptyRoom(themeKey, 8))
    home.value.activeRoom = home.value.rooms.length - 1
    dirty.value = true
    scheduleAutosave()
    selectedUid.value = null
    startMusic()
    sfx('chime')
    track({ type: 'room-add' })
  }

  function removeRoom(index: number) {
    if (!home.value || home.value.rooms.length <= 1) return
    snapshot()
    home.value.rooms.splice(index, 1)
    home.value.activeRoom = Math.min(
      home.value.activeRoom,
      home.value.rooms.length - 1,
    )
    dirty.value = true
    scheduleAutosave()
    selectedUid.value = null
    sfx('remove')
  }

  function noteContestPlacements(count: number, medals: string[] = []) {
    const trophies = medals
      .map((medal) => `contest-${medal}`)
      .filter(
        (reward) =>
          ABODE_ITEMS.some((item) => item.reward === reward) &&
          !progress.value.unlocks.includes(reward),
      )
    if (count <= progress.value.stats.wins && !trophies.length) return
    progress.value.stats.wins = Math.max(count, progress.value.stats.wins)
    for (const reward of trophies) {
      progress.value.unlocks.push(reward)
      const trophy = ABODE_ITEMS.find((item) => item.reward === reward)
      if (trophy) notify(`Trophy unlocked: ${trophy.title}`)
    }
    awardAchievements()
    persist()
  }

  function isUnlocked(key: string): boolean {
    const reward = ABODE_ITEM_MAP[key]?.reward
    return !reward || progress.value.unlocks.includes(reward)
  }

  function claim(period: 'daily' | 'weekly' | 'evergreen', id: string) {
    const readyBefore = evergreenReady(progress.value).map((def) => def.id)
    const coins =
      period === 'evergreen'
        ? claimEvergreen(progress.value, id)
        : claimQuest(progress.value, period, id)
    if (!coins) return
    evergreenReady(progress.value)
      .filter((def) => !readyBefore.includes(def.id))
      .forEach((def) => notify('Quest ready to claim: ' + def.title))
    notify(`+${coins} coins`)
    sfx('chime')
    awardAchievements()
    persist()
  }

  function purchase(key: string) {
    const entry = ABODE_SHOP.find((row) => row.key === key)
    if (!entry || !buy(progress.value, key)) {
      notify('Not enough coins yet.')
      sfx('deny')
      return
    }
    notify('Unlocked: ' + entry.title)
    sfx('chime')
    awardAchievements()
    persist()
  }

  function toggleFavourite(item: string) {
    const list = progress.value.favourites
    const index = list.indexOf(item)
    if (index === -1) list.push(item)
    else list.splice(index, 1)
    sfx('ui')
    persist()
  }

  function addPhoto(src: string) {
    if (!src.startsWith('data:image/')) return
    const photo: AbodePhoto = {
      id: newUid(),
      at: new Date().toISOString(),
      room: room.value?.name ?? slotName.value,
      src,
    }
    album.value = [photo, ...album.value].slice(0, ALBUM_LIMIT)
    writeLocal(albumKey(), album.value)
    notify('Photo saved to your album')
    sfx('chime')
    track({ type: 'photo' })
  }

  function removePhoto(id: string) {
    album.value = album.value.filter((photo) => photo.id !== id)
    writeLocal(albumKey(), album.value)
  }

  function setPhotoMode(on: boolean) {
    photoMode.value = on
    if (on) {
      selectedUid.value = null
      placing.value = null
    }
  }

  async function loadBadgeArt() {
    const achievements = useAchievementStore()
    const rows = await achievements.fetchAchievements()
    const art: Record<string, string> = {}
    for (const row of rows ?? []) {
      const code = String(row.triggerCode ?? '')
      const path = (row as { imagePath?: string | null }).imagePath
      if (code.startsWith('bespoke-abode-') && path) art[code] = path
    }
    badgeArt.value = art
  }

  async function fetchRequests() {
    if (!isDeskUser.value) return
    deskStatus.value = 'loading'
    const result = await performFetch<AbodeRequest[]>(
      '/api/bespoke-abode/requests',
      {},
      1,
    )
    if (result.success && result.data) {
      requests.value = result.data
      deskStatus.value = 'idle'
    } else {
      deskStatus.value = 'error'
      deskMessage.value = result.message || 'Could not load requests.'
    }
  }

  async function submitRequest(input: {
    kind: string
    title: string
    description: string
    theme: string
    priority: string
  }) {
    if (!isDeskUser.value) return false
    deskStatus.value = 'sending'
    const result = await performFetch<AbodeRequest>(
      '/api/bespoke-abode/requests',
      { method: 'POST', body: JSON.stringify(input) },
      1,
    )
    if (result.success && result.data) {
      requests.value = [result.data, ...requests.value]
      deskStatus.value = 'idle'
      deskMessage.value = 'Sent to the roadmap queue.'
      sfx('chime')
      return true
    }
    deskStatus.value = 'error'
    deskMessage.value = result.message || 'Could not send that request.'
    sfx('deny')
    return false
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
      loadAlbum()
      revision = null
      void syncAccount()
    },
  )

  return {
    screen,
    sheet,
    save,
    home,
    room,
    roomIndex,
    slotIndex,
    slotName,
    starter,
    dirty,
    selectedUid,
    placing,
    placingFacing,
    catalogTheme,
    search,
    settings,
    accountStatus,
    toast,
    showcaseTheme,
    album,
    photoMode,
    requests,
    deskStatus,
    deskMessage,
    badgeArt,
    pulse,
    dyeChannel,
    progress,
    selected,
    selectedItem,
    theme,
    hasSaves,
    canUndo,
    canRedo,
    starterSteps,
    starterDone,
    itemCount,
    roomLimit,
    sizeLimit,
    quests,
    evergreenQuests,
    questsReady,
    isDeskUser,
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
    wallOrigin,
    beginPlacing,
    cancelPlacing,
    placeAt,
    select,
    moveItem,
    nudgeSelected,
    rotateSelected,
    scaleSelected,
    stretchSelected,
    flipView,
    dyeAllowed,
    dyeSelected,
    removeSelected,
    duplicateSelected,
    setSurface,
    setPaint,
    setLighting,
    setRoomTheme,
    setRoomSize,
    renameHome,
    renameRoom,
    switchRoom,
    addRoom,
    removeRoom,
    claim,
    noteContestPlacements,
    isUnlocked,
    purchase,
    toggleFavourite,
    addPhoto,
    removePhoto,
    setPhotoMode,
    fetchRequests,
    submitRequest,
    updateSettings,
    startMusic,
    stopMusic,
    notify,
    track,
  }
})
