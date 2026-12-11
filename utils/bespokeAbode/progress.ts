import {
  ABODE_ITEM_MAP,
  ABODE_ITEMS,
  ABODE_THEMES,
  type AbodeCategory,
  type AbodeDyeMode,
  type AbodeMount,
  type AbodeThemeKey,
} from './catalog'

export type AbodeEvent =
  | {
      type: 'place'
      item: string
      theme: AbodeThemeKey
      mount: AbodeMount
      category: AbodeCategory
    }
  | { type: 'move' }
  | { type: 'rotate' }
  | { type: 'dye'; mode: AbodeDyeMode }
  | { type: 'walls' }
  | { type: 'lighting'; value: 'day' | 'dusk' | 'night' }
  | { type: 'save' }
  | { type: 'photo' }
  | { type: 'room-add' }
  | { type: 'start-home'; theme: AbodeThemeKey }
  | { type: 'visit' }
  | { type: 'like' }
  | { type: 'vote' }
  | { type: 'share' }
  | { type: 'enter-contest' }

export interface QuestDef {
  id: string
  title: string
  target: number
  reward: number
  matches: (event: AbodeEvent) => boolean
}

export interface QuestProgress {
  id: string
  progress: number
  claimed: boolean
}

export interface AbodeStats {
  placed: number
  dyed: number
  rotated: number
  photos: number
  visits: number
  likes: number
  votes: number
  shares: number
  entries: number
  wins: number
  dailyDone: number
  weeklyDone: number
  rooms: number
  evergreenDone: number
}

export interface AbodeStreak {
  count: number
  best: number
  last: string
}

export interface AbodeProgress {
  coins: number
  earned: number
  stats: AbodeStats
  styles: AbodeThemeKey[]
  used: string[]
  favourites: string[]
  unlocks: string[]
  awarded: string[]
  day: string
  daily: QuestProgress[]
  week: string
  weekly: QuestProgress[]
  streak: AbodeStreak
  evergreen: string[]
}

export const STARTING_COINS = 120
/** Coins added to the first daily quest claimed each day, per streak day. */
export const STREAK_STEP = 10
export const STREAK_CAP = 7
export const STARTER_BONUS = 150
export const MAX_ROOMS = 4

const themeTitle = (key: AbodeThemeKey) =>
  ABODE_THEMES.find((theme) => theme.key === key)?.title ?? key

const placeOf =
  (predicate: (event: Extract<AbodeEvent, { type: 'place' }>) => boolean) =>
  (event: AbodeEvent) =>
    event.type === 'place' && predicate(event)

function dailyPool(theme: AbodeThemeKey): QuestDef[] {
  return [
    {
      id: 'place-6',
      title: 'Place 6 pieces',
      target: 6,
      reward: 30,
      matches: placeOf(() => true),
    },
    {
      id: `place-theme-${theme}`,
      title: `Place 3 ${themeTitle(theme)} pieces`,
      target: 3,
      reward: 35,
      matches: placeOf((event) => event.theme === theme),
    },
    {
      id: 'dye-3',
      title: 'Dye 3 pieces',
      target: 3,
      reward: 30,
      matches: (event) => event.type === 'dye',
    },
    {
      id: 'night',
      title: 'Set a room to night',
      target: 1,
      reward: 15,
      matches: (event) => event.type === 'lighting' && event.value === 'night',
    },
    {
      id: 'rotate-3',
      title: 'Turn 3 pieces',
      target: 3,
      reward: 20,
      matches: (event) => event.type === 'rotate',
    },
    {
      id: 'walls',
      title: 'Change a wall or floor',
      target: 1,
      reward: 20,
      matches: (event) => event.type === 'walls',
    },
    {
      id: 'photo',
      title: 'Take a photo of a room',
      target: 1,
      reward: 25,
      matches: (event) => event.type === 'photo',
    },
    {
      id: 'lighting-2',
      title: 'Place 2 lights',
      target: 2,
      reward: 25,
      matches: placeOf((event) => event.category === 'lighting'),
    },
    {
      id: 'seating-3',
      title: 'Place 3 seats',
      target: 3,
      reward: 25,
      matches: placeOf((event) => event.category === 'seating'),
    },
    {
      id: 'save',
      title: 'Save a home',
      target: 1,
      reward: 15,
      matches: (event) => event.type === 'save',
    },
    {
      id: 'visit-2',
      title: 'Visit 2 homes in the gallery',
      target: 2,
      reward: 30,
      matches: (event) => event.type === 'visit',
    },
    {
      id: 'vote-3',
      title: 'Vote in 3 contest rounds',
      target: 3,
      reward: 35,
      matches: (event) => event.type === 'vote',
    },
  ]
}

function weeklyPool(theme: AbodeThemeKey): QuestDef[] {
  return [
    {
      id: 'place-40',
      title: 'Place 40 pieces',
      target: 40,
      reward: 150,
      matches: placeOf(() => true),
    },
    {
      id: `place-theme-${theme}-15`,
      title: `Place 15 ${themeTitle(theme)} pieces`,
      target: 15,
      reward: 160,
      matches: placeOf((event) => event.theme === theme),
    },
    {
      id: 'dye-20',
      title: 'Dye 20 pieces',
      target: 20,
      reward: 140,
      matches: (event) => event.type === 'dye',
    },
    {
      id: 'photos-5',
      title: 'Take 5 photos',
      target: 5,
      reward: 120,
      matches: (event) => event.type === 'photo',
    },
    {
      id: 'room-add',
      title: 'Add a room to a home',
      target: 1,
      reward: 100,
      matches: (event) => event.type === 'room-add',
    },
    {
      id: 'visit-8',
      title: 'Visit 8 homes',
      target: 8,
      reward: 140,
      matches: (event) => event.type === 'visit',
    },
    {
      id: 'vote-12',
      title: 'Vote in 12 contest rounds',
      target: 12,
      reward: 160,
      matches: (event) => event.type === 'vote',
    },
    {
      id: 'enter',
      title: 'Enter the weekly contest',
      target: 1,
      reward: 180,
      matches: (event) => event.type === 'enter-contest',
    },
    {
      id: 'share',
      title: 'Share a room to the gallery',
      target: 1,
      reward: 100,
      matches: (event) => event.type === 'share',
    },
  ]
}

export interface EvergreenDef {
  id: string
  title: string
  target: number
  reward: number
  measure: (progress: AbodeProgress) => number
}

export const EVERGREEN_GOALS: EvergreenDef[] = [
  {
    id: 'pieces-100',
    title: 'Furnish with 100 pieces',
    target: 100,
    reward: 200,
    measure: (progress) => progress.stats.placed,
  },
  {
    id: 'collector-60',
    title: 'Place 60 different catalogue pieces',
    target: 60,
    reward: 250,
    measure: (progress) => progress.used.length,
  },
  {
    id: 'every-style',
    title: `Start a home in all ${ABODE_THEMES.length} styles`,
    target: ABODE_THEMES.length,
    reward: 300,
    measure: (progress) => progress.styles.length,
  },
  {
    id: 'dyes-50',
    title: 'Dye 50 pieces',
    target: 50,
    reward: 200,
    measure: (progress) => progress.stats.dyed,
  },
  {
    id: 'photos-25',
    title: 'Fill an album with 25 room photos',
    target: 25,
    reward: 200,
    measure: (progress) => progress.stats.photos,
  },
  {
    id: 'visits-30',
    title: 'Drop in on 30 gallery homes',
    target: 30,
    reward: 220,
    measure: (progress) => progress.stats.visits,
  },
  {
    id: 'contests-5',
    title: 'Enter 5 weekly contests',
    target: 5,
    reward: 300,
    measure: (progress) => progress.stats.entries,
  },
  {
    id: 'dailies-30',
    title: 'Finish 30 daily quests',
    target: 30,
    reward: 350,
    measure: (progress) => progress.stats.dailyDone,
  },
  {
    id: 'streak-7',
    title: `Reach a ${STREAK_CAP}-day streak`,
    target: STREAK_CAP,
    reward: 250,
    measure: (progress) => progress.streak.best,
  },
]

export const EVERGREEN_IDS = EVERGREEN_GOALS.map((goal) => goal.id)

export function evergreenProgress(
  progress: AbodeProgress,
  def: EvergreenDef,
): number {
  return Math.min(def.target, Math.max(0, def.measure(progress)))
}

export function evergreenReady(progress: AbodeProgress): EvergreenDef[] {
  return EVERGREEN_GOALS.filter(
    (def) =>
      !progress.evergreen.includes(def.id) &&
      evergreenProgress(progress, def) >= def.target,
  )
}

export function claimEvergreen(progress: AbodeProgress, id: string): number {
  const def = EVERGREEN_GOALS.find((goal) => goal.id === id)
  if (!def || progress.evergreen.includes(id)) return 0
  if (evergreenProgress(progress, def) < def.target) return 0
  progress.evergreen.push(id)
  progress.coins += def.reward
  progress.earned += def.reward
  progress.stats.evergreenDone++
  return def.reward
}

function hash(text: string): number {
  let value = 2166136261
  for (const char of text) {
    value ^= char.charCodeAt(0)
    value = Math.imul(value, 16777619)
  }
  return value >>> 0
}

function pick<T>(pool: T[], count: number, seed: string): T[] {
  const ranked = pool
    .map((entry, index) => ({ entry, rank: hash(seed + ':' + index) }))
    .sort((a, b) => a.rank - b.rank)
  return ranked.slice(0, count).map((row) => row.entry)
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function dayKey(date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function weekKey(date = new Date()): string {
  const target = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  )
  const dayNumber = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber)
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  const week = Math.ceil(
    ((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  )
  return `${target.getUTCFullYear()}-W${pad(week)}`
}

export function themeOfPeriod(key: string): AbodeThemeKey {
  return ABODE_THEMES[hash(key) % ABODE_THEMES.length]!.key
}

export function dailyQuests(day: string): QuestDef[] {
  return pick(dailyPool(themeOfPeriod(day)), 3, day)
}

export function weeklyQuests(week: string): QuestDef[] {
  return pick(weeklyPool(themeOfPeriod(week)), 3, week)
}

export function emptyStats(): AbodeStats {
  return {
    placed: 0,
    dyed: 0,
    rotated: 0,
    photos: 0,
    visits: 0,
    likes: 0,
    votes: 0,
    shares: 0,
    entries: 0,
    wins: 0,
    dailyDone: 0,
    weeklyDone: 0,
    rooms: 0,
    evergreenDone: 0,
  }
}

export function emptyProgress(now = new Date()): AbodeProgress {
  const day = dayKey(now)
  const week = weekKey(now)
  return {
    coins: STARTING_COINS,
    earned: STARTING_COINS,
    stats: emptyStats(),
    styles: [],
    used: [],
    favourites: [],
    unlocks: [],
    awarded: [],
    day,
    daily: dailyQuests(day).map((quest) => ({
      id: quest.id,
      progress: 0,
      claimed: false,
    })),
    week,
    weekly: weeklyQuests(week).map((quest) => ({
      id: quest.id,
      progress: 0,
      claimed: false,
    })),
    streak: { count: 0, best: 0, last: '' },
    evergreen: [],
  }
}

function previousDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  if (!year || !month || !date) return ''
  return dayKey(new Date(year, month - 1, date - 1))
}

/** The streak as it stands today: a missed day shows as broken before the next claim. */
export function liveStreak(progress: AbodeProgress, now = new Date()): number {
  const today = dayKey(now)
  const { count, last } = progress.streak
  return last === today || last === previousDay(today) ? count : 0
}

/**
 * Record a daily-quest claim on the streak. The first claim of a day extends
 * the streak (or restarts it after a missed day) and returns the bonus coins.
 */
export function extendStreak(
  progress: AbodeProgress,
  now = new Date(),
): number {
  const today = dayKey(now)
  const streak = progress.streak
  if (streak.last === today) return 0
  streak.count = streak.last === previousDay(today) ? streak.count + 1 : 1
  streak.last = today
  streak.best = Math.max(streak.best, streak.count)
  return STREAK_STEP * Math.min(streak.count, STREAK_CAP)
}

export function refreshQuests(progress: AbodeProgress, now = new Date()) {
  const day = dayKey(now)
  const week = weekKey(now)
  if (progress.day !== day) {
    progress.day = day
    progress.daily = dailyQuests(day).map((quest) => ({
      id: quest.id,
      progress: 0,
      claimed: false,
    }))
  }
  if (progress.week !== week) {
    progress.week = week
    progress.weekly = weeklyQuests(week).map((quest) => ({
      id: quest.id,
      progress: 0,
      claimed: false,
    }))
  }
}

export function questDefs(progress: AbodeProgress) {
  const daily = dailyQuests(progress.day)
  const weekly = weeklyQuests(progress.week)
  return { daily, weekly }
}

export function applyEvent(progress: AbodeProgress, event: AbodeEvent) {
  const stats = progress.stats
  const readyBefore = new Set(evergreenReady(progress).map((def) => def.id))
  if (event.type === 'place') {
    stats.placed++
    if (!progress.used.includes(event.item)) progress.used.push(event.item)
  }
  if (event.type === 'dye') stats.dyed++
  if (event.type === 'rotate') stats.rotated++
  if (event.type === 'photo') stats.photos++
  if (event.type === 'visit') stats.visits++
  if (event.type === 'like') stats.likes++
  if (event.type === 'vote') stats.votes++
  if (event.type === 'share') stats.shares++
  if (event.type === 'enter-contest') stats.entries++
  if (event.type === 'room-add') stats.rooms++
  if (event.type === 'start-home' && !progress.styles.includes(event.theme))
    progress.styles.push(event.theme)
  const { daily, weekly } = questDefs(progress)
  const ready: string[] = []
  const bump = (defs: QuestDef[], states: QuestProgress[]) => {
    defs.forEach((def) => {
      const state = states.find((entry) => entry.id === def.id)
      if (!state || state.progress >= def.target || !def.matches(event)) return
      state.progress++
      if (state.progress >= def.target) ready.push(def.title)
    })
  }
  bump(daily, progress.daily)
  bump(weekly, progress.weekly)
  evergreenReady(progress).forEach((def) => {
    if (!readyBefore.has(def.id)) ready.push(def.title)
  })
  return ready
}

export function claimQuest(
  progress: AbodeProgress,
  period: 'daily' | 'weekly',
  id: string,
): number {
  const defs = questDefs(progress)[period]
  const def = defs.find((entry) => entry.id === id)
  const state = progress[period].find((entry) => entry.id === id)
  if (!def || !state || state.claimed || state.progress < def.target) return 0
  state.claimed = true
  const bonus = period === 'daily' ? extendStreak(progress) : 0
  progress.coins += def.reward + bonus
  progress.earned += def.reward + bonus
  if (period === 'daily') progress.stats.dailyDone++
  else progress.stats.weeklyDone++
  return def.reward + bonus
}

export interface ShopEntry {
  key: string
  title: string
  description: string
  price: number
  art: string
  requires?: string
}

export const ABODE_SHOP: ShopEntry[] = [
  {
    key: 'dyes-metal',
    title: 'Metallic Dyes',
    description: 'Gold, silver, copper and rose gold with a polished sheen.',
    price: 150,
    art: 'opulent-crystal-chandelier-lamp',
  },
  {
    key: 'dyes-neon',
    title: 'Neon Dyes',
    description: 'Electric pink, lime and cyan for after-dark rooms.',
    price: 120,
    art: 'villain-swivel-throne',
  },
  {
    key: 'dyes-gradient',
    title: 'Ombre & Rainbow Dyes',
    description: 'Two-tone fades and a full rainbow sweep, top to bottom.',
    price: 250,
    art: 'kawaii-cloud-lamp',
  },
  {
    key: 'size-9',
    title: 'Roomy Rooms',
    description: 'Build rooms nine tiles across.',
    price: 140,
    art: 'conventional-three-seat-sofa',
  },
  {
    key: 'size-10',
    title: 'Grand Halls',
    description: 'Build rooms ten tiles across.',
    price: 220,
    art: 'opulent-velvet-chaise',
    requires: 'size-9',
  },
  {
    key: 'rooms-3',
    title: 'Third Room',
    description: 'Homes can hold three rooms.',
    price: 160,
    art: 'treehouse-rope-hammock',
  },
  {
    key: 'rooms-4',
    title: 'Fourth Room',
    description: 'Homes can hold four rooms.',
    price: 260,
    art: 'goth-coffin-bookcase',
    requires: 'rooms-3',
  },
]

export function canBuy(progress: AbodeProgress, key: string): boolean {
  const entry = ABODE_SHOP.find((row) => row.key === key)
  if (!entry || progress.unlocks.includes(key)) return false
  if (entry.requires && !progress.unlocks.includes(entry.requires)) return false
  return progress.coins >= entry.price
}

export function buy(progress: AbodeProgress, key: string): boolean {
  if (!canBuy(progress, key)) return false
  const entry = ABODE_SHOP.find((row) => row.key === key)!
  progress.coins -= entry.price
  progress.unlocks.push(key)
  return true
}

export function hasDyePack(progress: AbodeProgress, pack: string): boolean {
  return pack === 'basic' || progress.unlocks.includes('dyes-' + pack)
}

export function maxRoomSize(progress: AbodeProgress): number {
  if (progress.unlocks.includes('size-10')) return 10
  if (progress.unlocks.includes('size-9')) return 9
  return 8
}

export function maxRooms(progress: AbodeProgress): number {
  if (progress.unlocks.includes('rooms-4')) return 4
  if (progress.unlocks.includes('rooms-3')) return 3
  return 2
}

export function collectionByTheme(progress: AbodeProgress) {
  return ABODE_THEMES.map((theme) => {
    const items = ABODE_ITEMS.filter((item) => item.theme === theme.key)
    const found = items.filter((item) => progress.used.includes(item.key))
    return { theme, items, found: found.length, total: items.length }
  })
}

export function itemTheme(key: string): AbodeThemeKey | null {
  return ABODE_ITEM_MAP[key]?.theme ?? null
}
