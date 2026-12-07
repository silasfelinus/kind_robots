import assert from 'node:assert/strict'
import {
  MEMORY_FINISHED_RUNS_KEY,
  appendFinishedRun,
  makeClassicRun,
  restoreFinishedRuns,
} from '../memoryDungeon/finishedRuns'
import { readFileSync } from 'node:fs'
import {
  MEMORY_DISPLAY_DEFAULTS,
  MEMORY_DISPLAY_KEY,
  loadMemoryDisplay,
  memoryDisplayClasses,
  memoryReadingDelay,
  sanitizeMemoryDisplay,
  saveMemoryDisplay,
} from '../memoryDungeon/displaySettings'
import { MEMORY_THEMES, MemoryDungeonSound } from '../memoryDungeon/sound'
import {
  MEMORY_PROGRESS_KEYS,
  resetMemoryProgress,
} from '../memoryDungeon/resetProgress'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

// Unknown, malformed or hostile values fall back to defaults.
assert.deepEqual(sanitizeMemoryDisplay(null), MEMORY_DISPLAY_DEFAULTS)
assert.deepEqual(
  sanitizeMemoryDisplay({
    textSize: 'huge',
    reducedMotion: 'yes',
    highContrast: 1,
  }),
  MEMORY_DISPLAY_DEFAULTS,
)
assert.deepEqual(
  loadMemoryDisplay(memoryStorage({ [MEMORY_DISPLAY_KEY]: '{not json' })),
  MEMORY_DISPLAY_DEFAULTS,
)
assert.deepEqual(loadMemoryDisplay(null), MEMORY_DISPLAY_DEFAULTS)
const throwing = {
  getItem: () => {
    throw new Error('denied')
  },
  setItem: () => {
    throw new Error('denied')
  },
  removeItem: () => {
    throw new Error('denied')
  },
}
assert.deepEqual(loadMemoryDisplay(throwing), MEMORY_DISPLAY_DEFAULTS)
saveMemoryDisplay(throwing, {
  ...MEMORY_DISPLAY_DEFAULTS,
  textSize: 'large',
  reducedMotion: true,
  highContrast: true,
})

// Round trip, and defaults leave no stored key behind.
const storage = memoryStorage()
const chosen = {
  ...MEMORY_DISPLAY_DEFAULTS,
  musicVolume: 0.15,
  effectsVolume: 0.8,
  muted: true,
  textSize: 'larger',
  reducedMotion: true,
  highContrast: true,
} as const
saveMemoryDisplay(storage, chosen)
assert.deepEqual(loadMemoryDisplay(storage), chosen)
saveMemoryDisplay(storage, { ...MEMORY_DISPLAY_DEFAULTS })
assert.equal(storage.data.has(MEMORY_DISPLAY_KEY), false)

// Display settings never share the expedition, checkpoint or card-back keys.
assert.match(MEMORY_DISPLAY_KEY, /display/)
const store = readFileSync('stores/memoryWorldStore.ts', 'utf8')
assert.equal(store.includes(MEMORY_DISPLAY_KEY), false)

assert.deepEqual(memoryDisplayClasses(MEMORY_DISPLAY_DEFAULTS), [])
assert.deepEqual(memoryDisplayClasses(chosen), [
  'md-text-larger',
  'md-reduce-motion',
  'md-high-contrast',
])

// Every class the helper can emit is styled, and the settings dialog exposes the controls.
const css = readFileSync('assets/css/memory-dungeon.css', 'utf8')
for (const cls of [
  'md-text-large',
  'md-text-larger',
  'md-reduce-motion',
  'md-high-contrast',
])
  assert.ok(css.includes(`.${cls} `), `missing CSS for ${cls}`)
const overworld = readFileSync(
  'components/pages/memory-dungeon-overworld.vue',
  'utf8',
)
assert.ok(overworld.includes(':class="displayClasses"'))
const launcher = readFileSync(
  'components/pages/memory-dungeon-launcher.vue',
  'utf8',
)
const displayPanel = readFileSync(
  'components/memory-dungeon/display-settings.vue',
  'utf8',
)
const game = readFileSync('components/pages/memory-dungeon.vue', 'utf8')
const displayStore = readFileSync('stores/memoryDisplayStore.ts', 'utf8')
for (const screen of [launcher, overworld])
  assert.ok(screen.includes('<memory-dungeon-display-settings />'))
assert.ok(launcher.includes('data-testid="memory-launcher-settings"'))
assert.ok(launcher.includes('data-testid="memory-launcher-settings-dialog"'))
assert.ok(launcher.includes('trapMemoryDialogTab($event, settingsDialog)'))
assert.ok(!launcher.includes('/memory-dungeon/briar-camp.svg'))
assert.ok(game.includes(':class="displaySettings.classes"'))
assert.ok(displayStore.includes('saveMemoryDisplay(browserStorage()'))
assert.ok(displayPanel.includes('data-testid="memory-display-settings"'))
assert.ok(displayPanel.includes('data-testid="memory-display-reduced-motion"'))
assert.ok(displayPanel.includes('data-testid="memory-display-high-contrast"'))
assert.ok(displayPanel.includes('v-for="size in MEMORY_TEXT_SIZES"'))

assert.deepEqual(
  sanitizeMemoryDisplay({ musicVolume: -1, effectsVolume: 3, muted: 'yes' }),
  { ...MEMORY_DISPLAY_DEFAULTS, musicVolume: 0, effectsVolume: 1 },
)
assert.equal(sanitizeMemoryDisplay({ musicVolume: NaN }).musicVolume, 0.3)
for (const theme of Object.values(MEMORY_THEMES)) {
  assert.equal(theme.melody.length, 16)
  assert.equal(theme.bass.length, 4)
}
assert.equal(
  new Set(Object.values(MEMORY_THEMES).map((t) => t.melody.join(','))).size,
  6,
)
assert.equal(await new MemoryDungeonSound().unlock(), false)

class FakeGain {
  gain = {
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
  }
  connect() {}
  disconnect() {}
}
class FakeOscillator {
  type = ''
  frequency = { value: 0 }
  onended: (() => void) | null = null
  connect() {}
  disconnect() {}
  start() {}
  stop() {}
}
class FakeContext {
  static latest: FakeContext
  state = 'suspended'
  currentTime = 1
  destination = new FakeGain()
  oscillators = 0
  constructor() {
    FakeContext.latest = this
  }
  createGain() {
    return new FakeGain()
  }
  createOscillator() {
    this.oscillators++
    return new FakeOscillator()
  }
  async resume() {
    this.state = 'running'
  }
  async suspend() {
    this.state = 'suspended'
  }
  async close() {
    this.state = 'closed'
  }
}
const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window')
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: { AudioContext: FakeContext },
})
const sound = new MemoryDungeonSound()
try {
  assert.equal(await sound.unlock(), true)
  const context = FakeContext.latest
  const tick = () => (sound as unknown as { tick(): void }).tick()
  tick()
  assert.ok(context.oscillators > 0)
  const before = context.oscillators
  sound.play('match')
  assert.ok(context.oscillators > before)
  sound.setPrefs({ ...MEMORY_DISPLAY_DEFAULTS, muted: true })
  const muted = context.oscillators
  sound.play('victory')
  context.currentTime += 2
  tick()
  assert.equal(context.oscillators, muted)
  sound.setPrefs({ ...MEMORY_DISPLAY_DEFAULTS })
  sound.setScene('combat')
  tick()
  assert.ok(context.oscillators > muted)
  sound.setHidden(true)
  const hidden = context.oscillators
  sound.play('match')
  tick()
  assert.equal(context.oscillators, hidden)
  sound.setHidden(false)
  assert.equal(await sound.unlock(), true)
  sound.dispose()
  assert.equal(context.state, 'closed')
} finally {
  sound.dispose()
  if (descriptor) Object.defineProperty(globalThis, 'window', descriptor)
  else delete (globalThis as { window?: unknown }).window
}
assert.ok(game.includes('@pointerdown.capture="sound.unlock()"'))
assert.ok(game.includes('sound.dispose()'))
assert.ok(displayPanel.includes('data-testid="memory-music-volume"'))
assert.ok(displayPanel.includes('data-testid="memory-effects-volume"'))
assert.ok(displayPanel.includes('data-testid="memory-audio-mute"'))

const stageSettings = readFileSync(
  'components/memory-dungeon/memory-dungeon-stage-settings.vue',
  'utf8',
)
assert.ok(stageSettings.includes('<memory-dungeon-display-settings />'))
assert.ok(stageSettings.includes('dialog?.showModal()'))
assert.ok(stageSettings.includes('method="dialog"'))
for (const stage of [
  'sublevel',
  'finale-collision',
  'earth',
  'sea',
  'briar-collision',
  'hoshimori',
  'earth-collision',
  'hoshimori-night',
]) {
  const component = readFileSync(
    `components/pages/memory-dungeon-${stage}.vue`,
    'utf8',
  )
  assert.ok(component.includes('<memory-dungeon-stage-settings />'), stage)
}

console.log('memory display settings and audio: ok')

// Unified collection never unlocks an item simply by browsing it.
const scrapbook = readFileSync(
  'components/memory-dungeon/scrapbook.vue',
  'utf8',
)
assert.match(
  launcher,
  /<memory-dungeon-scrapbook\s+show-achievements(\s+trigger-class="[^"]+")?\s*\/>/,
)
assert.match(overworld, /<memory-dungeon-scrapbook\s*\/>/)
assert.match(scrapbook, /world\.unlockedRealms\.includes\(realm\.value\)/)
assert.match(
  scrapbook,
  /world\.briarAchievements\.filter\(\(?(medal)\)?\s*=>\s*medal\.earned/,
)
assert.match(scrapbook, /v-for="photo in world\.earthPhotos"/)
assert.match(scrapbook, /v-for="ending in world\.endingGallery"/)
assert.match(scrapbook, /v-for="ally in world\.partyOffers\.companions"/)
assert.match(scrapbook, /memoryCheckpointPreview\(slot\)/)
assert.match(scrapbook, /trapMemoryDialogTab\(\$event, dialog\)/)
assert.doesNotMatch(
  scrapbook,
  /localStorage|recordEarnedEnding|syncRealmGalleryUnlocks|grantMemoryReward/,
)

const allProgress = Object.fromEntries(
  MEMORY_PROGRESS_KEYS.map((key) => [key, JSON.stringify({ key })]),
)
const unrelated = {
  [MEMORY_DISPLAY_KEY]: JSON.stringify(chosen),
  memoryDungeonRewardMode: 'tokens',
  'other-game-progress': 'untouched',
  'memory-dungeon-unregistered': 'untouched',
}
const resetStorage = memoryStorage({ ...allProgress, ...unrelated })
assert.equal(new Set(MEMORY_PROGRESS_KEYS).size, MEMORY_PROGRESS_KEYS.length)
assert.equal(resetMemoryProgress(resetStorage, 'reset'), 'not-confirmed')
assert.deepEqual(Object.fromEntries(resetStorage.data), {
  ...allProgress,
  ...unrelated,
})
assert.equal(resetMemoryProgress(resetStorage, 'RESET'), 'reset')
assert.deepEqual(Object.fromEntries(resetStorage.data), unrelated)
assert.equal(resetMemoryProgress(resetStorage, 'RESET'), 'reset')
assert.equal(resetMemoryProgress(null, 'RESET'), 'unavailable')
assert.equal(resetMemoryProgress(throwing, 'RESET'), 'unavailable')
const interrupted = memoryStorage({ ...allProgress, ...unrelated })
const failRemove = interrupted.removeItem
interrupted.removeItem = (key) => {
  if (key === 'memoryDungeonRealityV1') throw new Error('storage denied')
  failRemove(key)
}
assert.equal(resetMemoryProgress(interrupted, 'RESET'), 'unavailable')
assert.deepEqual(Object.fromEntries(interrupted.data), {
  ...allProgress,
  ...unrelated,
})
const broken = memoryStorage({ ...allProgress })
const removeBroken = broken.removeItem
broken.removeItem = (key) => {
  if (key === 'memoryDungeonRealityV1') throw new Error('storage denied')
  removeBroken(key)
}
broken.setItem = () => {
  throw new Error('storage denied')
}
assert.equal(resetMemoryProgress(broken, 'RESET'), 'rollback-failed')
for (const key of MEMORY_PROGRESS_KEYS.slice(0, 12))
  assert.ok(store.includes("'" + key + "'"), key)
for (const name of [
  'BreathingWorks',
  'BriarCollision',
  'BriarVault',
  'BrineTunnel',
  'ChokingWorks',
  'DrownedArchive',
  'EarthCollision',
  'Earth',
  'FurnaceOfNames',
  'HoshimoriNight',
  'Hoshimori',
  'Sea',
  'SpecimenStacks',
  'Sublevel',
  'WellOfRecords',
]) {
  const source = readFileSync('stores/memory' + name + 'Store.ts', 'utf8')
  const key = source.match(
    /(?:storageKey:|const (?:STORAGE|SAVE)_KEY =)\s*'([^']+)'/,
  )?.[1]
  assert.ok(key && MEMORY_PROGRESS_KEYS.some((value) => value === key), name)
}
assert.ok(
  MEMORY_PROGRESS_KEYS.includes('memory-dungeon-finale-collision-e11-v1'),
)
assert.ok(
  MEMORY_PROGRESS_KEYS.includes('memory-dungeon-finale-collision-e12-v1'),
)
const resetPanel = readFileSync(
  'components/memory-dungeon/reset-progress.vue',
  'utf8',
)
assert.match(launcher, /<memory-dungeon-reset-progress\s*\/>/)
assert.match(resetPanel, /confirmation !== MEMORY_RESET_PHRASE/)
assert.match(resetPanel, /window\.location\.reload\(\)/)
assert.doesNotMatch(resetPanel, /localStorage\.clear\(|\$fetch/)

assert.equal(
  sanitizeMemoryDisplay({ readingPace: 'invalid' }).readingPace,
  'manual',
)
assert.equal(sanitizeMemoryDisplay({ readingPace: 'fast' }).readingPace, 'fast')
assert.equal(memoryReadingDelay('a short story', 'manual'), null)
const readingText = Array.from({ length: 160 }, () => 'word').join(' ')
assert.ok(
  memoryReadingDelay(readingText, 'slow')! >
    memoryReadingDelay(readingText, 'normal')!,
)
assert.ok(
  memoryReadingDelay(readingText, 'normal')! >
    memoryReadingDelay(readingText, 'fast')!,
)
assert.equal(memoryReadingDelay('one', 'fast'), 3000)
saveMemoryDisplay(storage, { ...MEMORY_DISPLAY_DEFAULTS, readingPace: 'fast' })
assert.equal(loadMemoryDisplay(storage).readingPace, 'fast')
assert.ok(displayPanel.includes('data-testid="memory-reading-pace"'))
assert.ok(launcher.includes('data-testid="memory-intro-pause"'))
assert.ok(launcher.includes('onCleanup(() => clearTimeout(timer))'))
assert.ok(scrapbook.includes('data-testid="memory-open-achievements"'))
assert.ok(scrapbook.includes("openCollection('medals', $event)"))

const classicPage = makeClassicRun('run-test-1', '2026-12-07T10:00:00Z', {
  outcome: 'defeat',
  deck: 'Designed deck',
  floor: 3,
  score: 250,
  losses: 5,
})
const firstRun = appendFinishedRun([], classicPage)
assert.equal(firstRun.length, 1)
assert.equal(appendFinishedRun(firstRun, classicPage), firstRun)
const secondRun = appendFinishedRun(firstRun, {
  ...classicPage,
  id: 'run-test-2',
})
assert.equal(secondRun.length, 2)
assert.deepEqual(
  restoreFinishedRuns(
    JSON.parse(JSON.stringify({ version: 1, pages: secondRun })),
  ),
  secondRun,
)
assert.deepEqual(restoreFinishedRuns({ version: 9, pages: secondRun }), [])
assert.deepEqual(
  restoreFinishedRuns({
    version: 1,
    pages: [
      { ...classicPage, losses: -1 },
      { ...classicPage, id: '__proto__' },
    ],
  }),
  [],
)
assert.ok(MEMORY_PROGRESS_KEYS.includes(MEMORY_FINISHED_RUNS_KEY))
assert.match(scrapbook, /data-testid="memory-finished-run"/)
assert.match(game, /finishClassicPage\('defeat'\)/)
assert.match(game, /finishClassicPage\('retired'\)/)
assert.match(game, /finishClassicPage\('deck-exhausted'\)/)
