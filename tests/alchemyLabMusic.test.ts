import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ELEMENTS } from '../utils/alchemyLab'
import {
  echo,
  hz,
  nearest,
  RATE,
  recordTape,
  RECORDINGS,
} from '../utils/alchemyLabStage/instruments'
import {
  BARS,
  barOf,
  BEATS,
  moodOf,
  PLAYERS,
  SEATING,
} from '../utils/alchemyLabStage/score'
import { LabSounds } from '../utils/alchemyLabStage/sound'

const EARLY = moodOf(new Set(['earth', 'air', 'fire', 'water']))
const FULL = moodOf(new Set(ELEMENTS.map(({ id }) => id)))

function finish<T>(work: Generator<void, T>): T {
  for (;;) {
    const step = work.next()
    if (step.done) return step.value
  }
}

test('every recording is in tune, clean and quiet at both ends', () => {
  for (const recording of RECORDINGS) {
    const tape = finish(recordTape(recording))
    const name = `${recording.instrument} ${recording.root}`
    assert.ok(tape.every(Number.isFinite), name)
    const most = tape.reduce((top, value) => Math.max(top, Math.abs(value)), 0)
    assert.ok(most > 0.6 && most <= 0.91, `${name} peaks at ${most}`)
    assert.ok(Math.abs(tape.at(-1)!) < 0.01, `${name} ends with a click`)
    if (['drum', 'tick', 'zill', 'whisper'].includes(recording.instrument))
      continue
    // How much of one pitch there is, by turning along with it.
    const size = Math.min(tape.length, RATE * 2)
    const strength = (pitch: number) => {
      let re = 0
      let im = 0
      for (let n = 0; n < size; n++) {
        const angle = (2 * Math.PI * pitch * n) / RATE
        const soft = Math.sin((Math.PI * n) / size) ** 2
        re += tape[n]! * soft * Math.cos(angle)
        im += tape[n]! * soft * Math.sin(angle)
      }
      return Math.hypot(re, im)
    }
    const own = strength(hz(recording.root))
    assert.ok(own > strength(hz(recording.root + 0.5)) * 1.5, `${name} sharp`)
    assert.ok(own > strength(hz(recording.root - 0.5)) * 1.5, `${name} flat`)
  }
  for (const ear of finish(echo())) assert.ok(ear.every(Number.isFinite))
})

test('a bar is the same every time, and everything in it fits', () => {
  for (const mood of [EARLY, FULL])
    for (let bar = 0; bar < BARS * 3; bar++) {
      const notes = barOf(bar, mood)
      assert.deepEqual(notes, barOf(bar, mood))
      assert.ok(notes.length > 4 && notes.length < 70, `${notes.length}`)
      for (const { at, loud, note, instrument } of notes) {
        assert.ok(at >= 0 && at < BEATS && loud > 0 && loud < 2)
        const far = Math.abs(note - nearest(instrument, note).root)
        assert.ok(far <= 13, `${instrument} ${note} is stretched`)
      }
    }
})

test('the band grows with the shelves, and musical finds bring players', () => {
  const size = (mood: typeof EARLY) =>
    Array.from({ length: BARS }, (_, bar) => barOf(bar, mood)).flat()
  const few = size(EARLY)
  const many = size(FULL)
  assert.ok(many.length > few.length * 2)
  const who = (notes: typeof few) =>
    new Set(notes.map(({ instrument }) => instrument))
  assert.deepEqual([...who(few)].sort(), [
    'celesta',
    'drum',
    'dulcimer',
    'strings',
    'tick',
    'whisper',
  ])
  assert.equal(who(many).size, Object.keys(SEATING).length)
  for (const id of PLAYERS) {
    const more = size(moodOf(new Set(['fire', id])))
    assert.ok(more.length > few.length, `${id} brings nobody`)
  }
})

/** Just enough of a browser to count what would be heard. */
function pretendBrowser() {
  const log = { starts: 0, live: 0, made: 0, echoes: 0 }
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    setTargetAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
  })
  const node = () => {
    log.made++
    return {
      gain: param(),
      pan: param(),
      frequency: param(),
      Q: param(),
      threshold: param(),
      ratio: param(),
      attack: param(),
      release: param(),
      playbackRate: param(),
      connect: (to: unknown) => to,
      start: () => log.starts++,
      stop() {},
    }
  }
  class Pretend {
    static last: Pretend
    state = 'suspended'
    currentTime = 0
    sampleRate = 8000
    destination = node()
    constructor() {
      Pretend.last = this
      log.live++
    }
    createGain = node
    createOscillator = node
    createBiquadFilter = node
    createBufferSource = node
    createConvolver = () => {
      const own = this.sampleRate
      return Object.defineProperty(node(), 'buffer', {
        // As browsers have it: an echo at any other rate is refused.
        set({ sampleRate }: { sampleRate: number }) {
          if (sampleRate !== own) throw new Error('NotSupportedError')
          log.echoes++
        },
      })
    }
    createStereoPanner = node
    createDynamicsCompressor = node
    createBuffer = (channels: number, length: number, sampleRate: number) => {
      const data = Array.from(
        { length: channels },
        () => new Float32Array(length),
      )
      return { sampleRate, getChannelData: (n: number) => data[n] }
    }
    resume = async () => void (this.state = 'running')
    suspend = async () => void (this.state = 'suspended')
    close = async () => void log.live--
  }
  return { log, Pretend }
}

test('silent until a tap, then music, then silent when hidden or muted', async (t) => {
  const { log, Pretend } = pretendBrowser()
  const before = Reflect.get(globalThis, 'window')
  Object.assign(globalThis, {
    window: { AudioContext: Pretend },
    AudioContext: Pretend,
  })
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  const pass = async (ms: number) => {
    for (let n = 0; n < ms; n += 50) {
      t.mock.timers.tick(50)
      await null
      if (Pretend.last?.state === 'running') Pretend.last.currentTime += 0.05
    }
  }
  const sounds = new LabSounds()
  sounds.level(0.5, 0.5)
  sounds.play('lift')
  assert.equal(log.live, 0, 'nothing opens before somebody taps')
  sounds.hear(new Set(['fire', 'music']))
  sounds.wake()
  assert.equal(log.live, 1)
  const opened = log.starts
  await pass(20_000)
  const heard = log.starts - opened
  assert.ok(heard > 40, `${heard} notes in twenty seconds`)
  assert.equal(log.echoes, 1)
  sounds.play('discovery')
  assert.ok(log.starts > opened + heard)

  sounds.hush()
  await pass(1000)
  const hushed = log.starts
  await pass(10_000)
  assert.equal(log.starts, hushed, 'nobody plays to a hidden page')
  sounds.wake()
  await pass(8000)
  assert.ok(log.starts > hushed, 'and it goes on afterwards')

  sounds.level(0, 0)
  const muted = log.starts
  sounds.play('smash')
  await pass(8000)
  assert.equal(log.starts, muted)
  sounds.close()
  assert.equal(log.live, 0)
  if (before === undefined) Reflect.deleteProperty(globalThis, 'window')
})
