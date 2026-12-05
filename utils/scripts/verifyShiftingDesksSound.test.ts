// Downward Mobility sound and music (conductor shifting-desks t-049).
// Main-game standard item 11: original soundtrack, gameplay and UI cues,
// working volume/mute controls, looping/transitions, gesture unlock and
// persistent settings. Runs in Node with a fake AudioContext.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { parseLoop } from '../arcade/sound'
import {
  DEFAULT_DESK_SETTINGS,
  SETTINGS_KEY,
  parseDeskSettings,
} from '../shiftingDesks/preferences'
import {
  advance,
  choose,
  currentCard,
  descend,
  lockReason,
  newRun,
  nextRandom,
  useInstant,
  instantAvailable,
  type RunState,
} from '../shiftingDesks/rules'
import {
  DESK_CUES,
  DESK_MUSIC,
  DUCKING_CUES,
  DeskSound,
  MUSIC_FADE_OUT,
  REDUCED_MOTION_MUSIC_SCALE,
  deskCueSequence,
  deskCuesFor,
  deskMixFor,
  deskMoodFor,
  type DeskCue,
  type DeskMood,
} from '../shiftingDesks/sound'

const read = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

// --- settings: mute and volumes ride the existing settings record ----------

assert.equal(DEFAULT_DESK_SETTINGS.muted, false)
assert.equal(parseDeskSettings({}).muted, false, 'old saves read as unmuted')
assert.equal(parseDeskSettings({ muted: true }).muted, true)
assert.equal(parseDeskSettings({ muted: 'yes' }).muted, false)
assert.equal(parseDeskSettings({ musicVolume: 140 }).musicVolume, 100)
assert.equal(parseDeskSettings({ soundVolume: -3 }).soundVolume, 0)
assert.equal(parseDeskSettings({ soundVolume: 'loud' }).soundVolume, 65)

assert.deepEqual(deskMixFor(DEFAULT_DESK_SETTINGS), {
  music: 0.5,
  effects: 0.65,
  muted: false,
})
assert.deepEqual(
  deskMixFor({ ...DEFAULT_DESK_SETTINGS, motion: 'reduced', muted: true }),
  { music: 0.5 * REDUCED_MOTION_MUSIC_SCALE, effects: 0.65, muted: true },
)
assert.equal(
  deskMixFor(DEFAULT_DESK_SETTINGS, true).music,
  0.5 * REDUCED_MOTION_MUSIC_SCALE,
  'the device reduced-motion preference also calms the score',
)
assert.equal(
  deskMixFor({ ...DEFAULT_DESK_SETTINGS, musicVolume: Number.NaN }).music,
  0,
)

// --- the score: every loop parses, loops whole bars, and is distinct ---------

const moods = Object.keys(DESK_MUSIC) as DeskMood[]
assert.deepEqual(moods.sort(), [
  'basement',
  'elevator',
  'ending',
  'lobby',
  'review',
  'shift',
])
const signatures = new Map<string, DeskMood>()
for (const mood of moods) {
  const loop = DESK_MUSIC[mood]
  const parsed = parseLoop(loop)
  assert.ok(parsed.notes.length > 8, `${mood} has a tune`)
  for (const track of loop.tracks)
    assert.equal(
      track.steps.trim().split(/\s+/).length,
      parsed.length,
      `${mood}: every track loops on the same bar line`,
    )
  assert.equal(parsed.length % 8, 0, `${mood} loops on whole bars`)
  const signature = JSON.stringify(parsed.notes.map((n) => n.freq))
  assert.ok(!signatures.has(signature), `${mood} is its own tune`)
  signatures.set(signature, mood)
}

// --- cues: every cue is real sound, sequences keep stings whole -------------

for (const [cue, notes] of Object.entries(DESK_CUES)) {
  assert.ok(notes.length > 0, `${cue} has notes`)
  for (const note of notes) {
    assert.ok(Number.isFinite(note.freq) && note.freq > 0, `${cue} pitch`)
    assert.ok(note.dur > 0 && note.dur <= 2, `${cue} length`)
    assert.ok((note.vol ?? 0.08) <= 0.2, `${cue} is not deafening`)
  }
}
const sting = deskCueSequence(['ending-board', 'milestone'])
const fanfareStart = Math.min(
  ...sting.slice(DESK_CUES['ending-board'].length).map((n) => n.at ?? 0),
)
assert.ok(fanfareStart >= 2, 'a milestone waits for the ending sting to finish')
assert.ok(DUCKING_CUES.includes('ending-terminated'))

// --- moods follow the screen -------------------------------------------------

const fresh = newRun('sound-moods', 'intern')
const mood = (patch: Partial<Parameters<typeof deskMoodFor>[0]>) =>
  deskMoodFor({
    screen: 'play',
    run: fresh,
    finished: false,
    transition: false,
    boss: false,
    ...patch,
  })
assert.equal(mood({ screen: 'front' }), 'lobby')
assert.equal(mood({ screen: 'hire' }), 'lobby')
assert.equal(mood({ run: null }), 'lobby')
assert.equal(mood({}), 'shift')
assert.equal(mood({ boss: true }), 'review')
assert.equal(mood({ transition: true }), 'elevator')
assert.equal(mood({ finished: true, boss: true }), 'ending')
assert.equal(mood({ run: { department: 'sub-level-zero' } }), 'basement')

// --- the cue diff over real runs --------------------------------------------

assert.deepEqual(deskCuesFor(null, fresh), [], 'a load is silent')
assert.deepEqual(deskCuesFor(fresh, null), [], 'quitting is silent')
assert.deepEqual(
  deskCuesFor(fresh, newRun('another-seed', 'intern')),
  [],
  'a new hire or restored backup is silent (the hire plays clock-in)',
)
assert.deepEqual(deskCuesFor(fresh, fresh), [])

const seen = new Map<DeskCue, number>()
const endings = new Map<string, DeskCue>()
let rng = 7
for (let i = 0; i < 160; i++) {
  let run: RunState = newRun(`sound-${i}`, i % 2 ? 'intern' : 'night-janitor')
  let guard = 0
  const step = (next: RunState) => {
    const cues = deskCuesFor(run, next)
    assert.ok(cues.length <= 3, 'at most three cues per action')
    for (const cue of cues) seen.set(cue, (seen.get(cue) ?? 0) + 1)
    if (cues[0]?.startsWith('ending-')) endings.set(next.seed, cues[0])
    run = next
  }
  while (
    (run.status === 'playing' || run.status === 'department-complete') &&
    guard++ < 150
  ) {
    if (run.status === 'department-complete') {
      const next = descend(run)
      if (next !== run) assert.deepEqual(deskCuesFor(run, next), ['elevator'])
      step(next)
      continue
    }
    const view = currentCard(run)
    if (!view) break
    const open = view.card.choices.filter((c) => !lockReason(run, c))
    const [r, next] = nextRandom(rng)
    rng = next
    if (instantAvailable(run, 'favor') && r > 0.6)
      step(useInstant(run, 'favor'))
    step(choose(run, open[Math.floor(r * open.length)]!.id))
    step(advance(run))
  }
  if (run.status === 'complete' || run.status === 'eliminated')
    assert.ok(endings.has(run.seed), `${run.seed} ended with a sting`)
}
for (const cue of [
  'dice',
  'approved',
  'denied',
  'next-file',
  'department-clear',
  'elevator',
  'suspicion',
  'composure-down',
  'successor',
  'favor',
] as DeskCue[])
  assert.ok(seen.has(cue), `real play reaches the ${cue} cue`)
assert.ok(
  [...endings.values()].some((cue) => cue === 'ending-terminated') &&
    [...endings.values()].some((cue) => cue !== 'ending-terminated'),
  'both an elimination and a Board ending sting are heard',
)

// Targeted diffs for the rarer cues.
const rolled = choose(
  fresh,
  currentCard(fresh)!.card.choices.find((c) => !lockReason(fresh, c))!.id,
)
const entry = rolled.log.at(-1)!
const withEntry = (patch: Partial<typeof entry>, meters = fresh.meters) => ({
  ...fresh,
  meters,
  log: [...fresh.log, { ...entry, ...patch }],
  pending: { ...entry, ...patch },
})
assert.deepEqual(
  deskCuesFor(fresh, withEntry({ dice: [6, 6], special: 'commendation' })),
  ['dice', 'commendation'],
)
assert.deepEqual(
  deskCuesFor(fresh, withEntry({ dice: [1, 1], special: 'incident' })),
  ['dice', 'incident'],
)
assert.deepEqual(
  deskCuesFor(
    fresh,
    withEntry(
      { dice: null, special: null },
      { ...fresh.meters, forms: fresh.meters.forms + 1 },
    ),
  ),
  ['stamp', 'form'],
)
assert.deepEqual(
  deskCuesFor(
    fresh,
    withEntry(
      { dice: null, special: null },
      { ...fresh.meters, composure: fresh.meters.composure + 1 },
    ),
  ),
  ['stamp', 'composure-up'],
)

// --- the player: gesture unlock, live volume, mute, crossfade, no-throw -----

type Param = {
  value: number
  ramps: number[]
  setValueAtTime: (v: number) => void
  linearRampToValueAtTime: (v: number) => void
  exponentialRampToValueAtTime: (v: number) => void
  cancelScheduledValues: () => void
}
const param = (value = 1): Param => {
  const p: Param = {
    value,
    ramps: [],
    setValueAtTime: (v) => (p.value = v),
    linearRampToValueAtTime: (v) => {
      p.value = v
      p.ramps.push(v)
    },
    exponentialRampToValueAtTime: () => {},
    cancelScheduledValues: () => {},
  }
  return p
}
const node = () => ({ connect: (n: unknown) => n, disconnect: () => {} })
let contextsMade = 0
let oscillatorsStarted = 0
const gains: Param[] = []
class FakeContext {
  state = 'running'
  currentTime = 0
  sampleRate = 8000
  destination = node()
  closed = false
  constructor() {
    contextsMade++
  }
  createGain() {
    const gain = param(1)
    gains.push(gain)
    return { ...node(), gain }
  }
  createOscillator() {
    return {
      ...node(),
      type: 'sine',
      frequency: param(440),
      start: () => oscillatorsStarted++,
      stop: () => {},
    }
  }
  createBuffer(_c: number, length: number) {
    return { getChannelData: () => new Float32Array(length) }
  }
  createBufferSource() {
    return { ...node(), buffer: null, start: () => oscillatorsStarted++ }
  }
  resume() {
    this.state = 'running'
    return Promise.resolve()
  }
  close() {
    this.closed = true
    this.state = 'closed'
    return Promise.resolve()
  }
}

// On the server (no window) everything is a quiet no-op.
{
  const sound = new DeskSound()
  assert.equal(sound.unlock(), false)
  assert.doesNotThrow(() => {
    sound.setMix({ music: 1, effects: 1, muted: false })
    sound.setMood('review')
    sound.setHidden(true)
    sound.play(['stamp', 'elevator'])
    sound.dispose()
  })
}
const globals = globalThis as unknown as { window?: unknown }
// A browser without WebAudio, or one that refuses to build a context.
globals.window = {}
assert.equal(new DeskSound().unlock(), false)
globals.window = {
  AudioContext: function BlockedContext() {
    throw new Error('blocked')
  },
}
{
  const sound = new DeskSound()
  assert.doesNotThrow(() => assert.equal(sound.unlock(), false))
  assert.doesNotThrow(() => sound.play(['key']))
}

globals.window = { AudioContext: FakeContext }
{
  const sound = new DeskSound()
  sound.setMix({ music: 0.5, effects: 0.65, muted: true })
  assert.equal(sound.unlock(), false, 'muted: the gesture starts nothing')
  assert.equal(contextsMade, 0, 'no AudioContext is built while muted')

  sound.setMix(deskMixFor(DEFAULT_DESK_SETTINGS))
  sound.setMood('lobby')
  assert.equal(sound.nowPlaying, null, 'nothing plays before a gesture')
  assert.equal(sound.unlock(), true)
  assert.equal(contextsMade, 1)
  assert.equal(sound.nowPlaying, 'lobby')
  const bus = gains[0]!
  assert.ok(Math.abs(bus.value - 0.7 * 0.5) < 1e-9, 'music bus at its level')
  assert.equal(bus.ramps[0], 0.7 * 0.5, 'the score fades in')

  const firstEffectGain = gains.length
  sound.play(['stamp'])
  assert.ok(oscillatorsStarted > 0, 'a cue sounds')
  // The arcade kit builds its master output for the first effect.
  const master = gains[firstEffectGain]!
  assert.ok(Math.abs(master.value - 0.9 * 0.65) < 1e-9, 'effects level')
  sound.setMix({ music: 0.2, effects: 0.3, muted: false })
  assert.ok(Math.abs(master.value - 0.9 * 0.3) < 1e-9, 'effects follow live')
  assert.ok(Math.abs(bus.value - 0.7 * 0.2) < 1e-9, 'music follows live')

  // Crossfade: the old loop fades out, then the new one starts and fades in.
  sound.setMood('shift')
  assert.equal(bus.value, 0, 'old loop fading out')
  await new Promise((resolve) =>
    setTimeout(resolve, MUSIC_FADE_OUT * 1000 + 80),
  )
  assert.equal(sound.nowPlaying, 'shift')
  assert.ok(Math.abs(bus.value - 0.7 * 0.2) < 1e-9, 'new loop faded in')

  // Mute silences cues and the score at once, unmute brings the score back.
  sound.setMix({ music: 0.2, effects: 0.3, muted: true })
  assert.equal(sound.nowPlaying, null)
  assert.equal(master.value, 0)
  const before = oscillatorsStarted
  sound.play(['approved', 'ending-board'])
  assert.equal(oscillatorsStarted, before, 'muted cues are silent')
  sound.setMix({ music: 0.2, effects: 0.3, muted: false })
  assert.equal(sound.nowPlaying, 'shift')

  // Music at zero stops the loop; effects still play.
  sound.setMix({ music: 0, effects: 0.3, muted: false })
  assert.equal(sound.nowPlaying, null)
  sound.play(['key'])
  assert.ok(oscillatorsStarted > before)

  // A hidden tab stops the score and comes back where the game is.
  sound.setMix({ music: 0.4, effects: 0.3, muted: false })
  sound.setHidden(true)
  assert.equal(sound.nowPlaying, null)
  sound.setMood('ending')
  sound.setHidden(false)
  assert.equal(sound.nowPlaying, 'ending')

  // Effects at zero skip the cue.
  sound.setMix({ music: 0.4, effects: 0, muted: false })
  const quiet = oscillatorsStarted
  sound.play(['elevator'])
  assert.equal(oscillatorsStarted, quiet)

  sound.dispose()
  assert.equal(sound.unlocked, false)
  assert.equal(sound.nowPlaying, null)
}
delete globals.window

// --- persistence through the live store -------------------------------------

const stub = (source: string) =>
  `data:text/javascript,${encodeURIComponent(source)}`
const storeStubs: Record<string, string> = {
  '~/stores/playbookRunReviewStore': stub(
    'export const usePlaybookRunReviewStore = () => ({ begin: () => {} })',
  ),
  './achievementStore': stub(
    'export const useAchievementStore = () => ({ rewardAchievementByCode: async () => true })',
  ),
  './utils/playbookLiveText': stub(
    'export const loadPlaybookLiveText = async () => false',
  ),
}
registerHooks({
  resolve(specifier, context, nextResolve) {
    const parent = context.parentURL?.split('?')[0] ?? ''
    const url = parent.endsWith('/stores/shiftingDesksStore.ts')
      ? storeStubs[specifier]
      : undefined
    return url ? { url, shortCircuit: true } : nextResolve(specifier, context)
  },
})
const values = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  },
})
const { createPinia, setActivePinia } = await import('pinia')
const { useShiftingDesksStore } =
  await import('../../stores/shiftingDesksStore')
setActivePinia(createPinia())
const desk = useShiftingDesksStore()
desk.load()
assert.equal(desk.settings.muted, false)
desk.setSetting('muted', true)
desk.setSetting('musicVolume', 30)
desk.setSetting('soundVolume', 80)
assert.equal(JSON.parse(values.get(SETTINGS_KEY)!).muted, true)
const backup = desk.exportBackup()
setActivePinia(createPinia())
const reloaded = useShiftingDesksStore()
reloaded.load()
assert.deepEqual(
  deskMixFor(reloaded.settings),
  { music: 0.3, effects: 0.8, muted: true },
  'mute and volumes survive a reload',
)
reloaded.resetSettings()
assert.equal(reloaded.settings.muted, false)
assert.equal(reloaded.importBackup(backup), true)
assert.equal(reloaded.settings.muted, true, 'a backup carries the mute')

// --- wiring: the page plays through the shared player and settings ---------

const page = read('pages/play/shifting-desks.vue')
for (const needle of [
  "from '~/utils/shiftingDesks/sound'",
  'deskCuesFor(prev, next)',
  'deskMixFor(settings, reduced)',
  "addEventListener('pointerdown', unlockSound, true)",
  "addEventListener('keydown', unlockSound, true)",
  "addEventListener('visibilitychange', onVisibility)",
  'sound.dispose()',
  "cue('clock-in')",
  "cue('paper')",
  "cue('drawer')",
  "cue('seal')",
  "cues.push('milestone')",
])
  assert.ok(page.includes(needle), `page wires ${needle}`)
const settingsPanel = read(
  'components/shifting-desks/shifting-desks-settings.vue',
)
assert.ok(settingsPanel.includes('data-testid="shifting-desks-mute"'))
assert.ok(settingsPanel.includes("'musicVolume'"))
assert.ok(!settingsPanel.includes('no soundtrack'), 'the placeholder is gone')

console.log(
  `Downward Mobility sound passed: ${moods.length} loops, ${
    Object.keys(DESK_CUES).length
  } cues, ${[...seen.values()].reduce((a, b) => a + b, 0)} cues over 160 runs`,
)
