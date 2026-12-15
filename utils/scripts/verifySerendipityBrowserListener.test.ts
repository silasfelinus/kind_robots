// Contract test for the browser side of the Serendipity relay-owned
// microphone lease (serendipity t-020). Uses a fake clock and a fake relay
// that mirrors serendipity-voice src/listener-lease.ts semantics.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  BrowserListenerLease,
  LeaseRequestError,
  LEASE_RENEW_MS,
  parseGrant,
  safeDeadline,
  wakeTask,
  WakeFollowup,
  WAKE_FOLLOWUP_MS,
  type LeaseClock,
  type LeaseTransport,
} from '../serendipityBrowserListener.js'
import { createLocalRecognizer } from '../serendipityLocalSpeech.js'
import {
  listMicDevices,
  measureMicLevel,
  openMicInput,
} from '../serendipityMicMeter.js'

const BOOT = 'boot-1'
const TTL = 15000

class FakeClock implements LeaseClock {
  time = 1000
  private timers = new Map<number, { at: number; run: () => void }>()
  private next = 1
  now = () => this.time
  setTimer = (run: () => void, ms: number) => {
    const id = this.next++
    this.timers.set(id, { at: this.time + ms, run })
    return id
  }
  clearTimer = (handle: unknown) => {
    this.timers.delete(handle as number)
  }
  async advance(ms: number) {
    const end = this.time + ms
    for (;;) {
      const due = [...this.timers.entries()]
        .filter(([, timer]) => timer.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0]
      if (!due) break
      this.timers.delete(due[0])
      this.time = due[1].at
      due[1].run()
      await new Promise((resolve) => setImmediate(resolve))
    }
    this.time = end
  }
}

type Holder = {
  clientId: string
  source: string
  leaseId: string
  expiresAt: number
}

class FakeRelay {
  holder: Holder | null = null
  routes: string[] = []
  commands: string[] = []
  renewFails = false
  constructor(private clock: FakeClock) {}
  private current() {
    if (this.holder && this.holder.expiresAt <= this.clock.now())
      this.holder = null
    return this.holder
  }
  private owner(data: Record<string, unknown>) {
    const holder = this.current()
    if (
      !holder ||
      holder.clientId !== data.clientId ||
      holder.source !== data.source ||
      holder.leaseId !== data.leaseId
    )
      throw new LeaseRequestError(409, 'Microphone lease lost; pause listening')
    return holder
  }
  transport: LeaseTransport = async (path, data) => {
    this.routes.push(path)
    const grant = (holder: Holder) => ({
      leaseId: holder.leaseId,
      source: holder.source,
      remainingMs: Math.floor(holder.expiresAt - this.clock.now()),
      bootId: BOOT,
    })
    if (path === '/api/listening/acquire') {
      const holder = this.current()
      if (holder) {
        if (holder.clientId !== data.clientId || holder.source !== data.source)
          throw new LeaseRequestError(409, 'Another microphone is listening')
        return grant(holder)
      }
      this.holder = {
        clientId: String(data.clientId),
        source: String(data.source),
        leaseId: crypto.randomUUID(),
        expiresAt: this.clock.now() + TTL,
      }
      return grant(this.holder)
    }
    if (path === '/api/listening/renew') {
      if (this.renewFails) throw new LeaseRequestError(0, 'offline')
      const holder = this.owner(data)
      holder.expiresAt = this.clock.now() + TTL
      return grant(holder)
    }
    if (path === '/api/listening/release') {
      if (!this.current()) return { released: true }
      this.owner(data)
      this.holder = null
      return { released: true }
    }
    if (path === '/api/listening/command') {
      this.owner(data)
      assert.equal(typeof data.requestId, 'string')
      assert.equal(typeof data.createdAt, 'number')
      this.commands.push(String(data.text))
      return { spokenText: 'ok', transcriptText: String(data.text) }
    }
    throw new LeaseRequestError(404, 'not found')
  }
}

// Wake phrase parsing: exact prefix, natural punctuation, no task → null.
assert.equal(
  wakeTask('Serendipity, turn butterflies on.'),
  'turn butterflies on',
)
assert.equal(wakeTask('serendipity: show agent queue'), 'show agent queue')
assert.equal(
  wakeTask('Serendipity turn off all animations!'),
  'turn off all animations',
)
assert.equal(wakeTask('Serendipity'), null)
assert.equal(wakeTask('Serendipity.'), null)
assert.equal(wakeTask('hey serendipity turn on butterflies'), null)
assert.equal(wakeTask('serendipitous news'), null)
assert.equal(wakeTask('Serendipity ' + 'x'.repeat(1987)), null)

{
  const wake = new WakeFollowup()
  assert.deepEqual(wake.accept('unrelated speech', 1000), { kind: 'ignored' })
  assert.deepEqual(wake.accept('Serendipity.', 1100), {
    kind: 'armed',
    until: 1100 + WAKE_FOLLOWUP_MS,
  })
  assert.deepEqual(wake.accept('switch the theme to cyberpunk.', 4000), {
    kind: 'task',
    task: 'switch the theme to cyberpunk',
  })
  assert.deepEqual(wake.accept('another sentence', 4001), { kind: 'ignored' })
  wake.accept('Serendipity', 5000)
  assert.deepEqual(wake.accept('too late', 5000 + WAKE_FOLLOWUP_MS), {
    kind: 'ignored',
  })
  wake.accept('Serendipity', 13000)
  wake.clear()
  assert.deepEqual(wake.accept('after pause', 13001), { kind: 'ignored' })
  wake.accept('Serendipity', 14000)
  assert.deepEqual(wake.accept('Serendipity, show agent queue', 14001), {
    kind: 'task',
    task: 'show agent queue',
  })
  assert.deepEqual(wake.accept('do it again', 14002), { kind: 'ignored' })
  wake.accept('Serendipity', 15000)
  assert.deepEqual(wake.accept('x'.repeat(1987), 15001), { kind: 'ignored' })
  assert.deepEqual(wake.accept('not a command', 15002), { kind: 'ignored' })
}

// Deadline is conservative and bounded.
assert.equal(safeDeadline(100, 15000), 14100)
assert.throws(() => safeDeadline(0, 1000))
assert.throws(() => safeDeadline(0, 15001))
assert.throws(() =>
  parseGrant(
    {
      leaseId: crypto.randomUUID(),
      source: 'windows',
      remainingMs: 15000,
      bootId: BOOT,
    },
    BOOT,
  ),
)
assert.throws(() =>
  parseGrant(
    {
      leaseId: crypto.randomUUID(),
      source: 'browser',
      remainingMs: 15000,
      bootId: 'other',
    },
    BOOT,
  ),
)

{
  // Acquire → renew keeps ownership → leased send → release.
  const clock = new FakeClock()
  const relay = new FakeRelay(clock)
  const lease = await BrowserListenerLease.acquire(relay.transport, BOOT, clock)
  assert.ok(lease.valid)
  await clock.advance(LEASE_RENEW_MS * 10)
  assert.ok(lease.valid, 'renewal keeps the lease alive')
  const receipt = await lease.send('Serendipity: turn butterflies on')
  assert.equal(receipt.transcriptText, 'Serendipity: turn butterflies on')
  assert.deepEqual(relay.commands, ['Serendipity: turn butterflies on'])
  await lease.end()
  assert.equal(relay.holder, null, 'released after stop')
  assert.equal(lease.valid, false)
  await assert.rejects(lease.send('Serendipity: late'), /ownership lost/)
  assert.equal(relay.commands.length, 1, 'late recognition never dispatched')
}

{
  // Contention: a second client (e.g. the Windows app) cannot take over.
  const clock = new FakeClock()
  const relay = new FakeRelay(clock)
  relay.holder = {
    clientId: crypto.randomUUID(),
    source: 'windows',
    leaseId: crypto.randomUUID(),
    expiresAt: clock.now() + TTL,
  }
  await assert.rejects(
    BrowserListenerLease.acquire(relay.transport, BOOT, clock),
    (error: unknown) =>
      error instanceof LeaseRequestError && error.status === 409,
  )
  assert.equal(relay.holder.source, 'windows', 'no automatic takeover')
}

{
  // Renewal failure fails closed and never reacquires.
  const clock = new FakeClock()
  const relay = new FakeRelay(clock)
  const lease = await BrowserListenerLease.acquire(relay.transport, BOOT, clock)
  let lost = ''
  lease.onLost((reason) => (lost = reason))
  relay.renewFails = true
  await clock.advance(LEASE_RENEW_MS + 1)
  assert.equal(lease.valid, false)
  assert.match(lost, /ownership lost/)
  const acquires = relay.routes.filter((route) => route.endsWith('/acquire'))
  assert.equal(acquires.length, 1, 'no automatic reacquire')
}

{
  // Local deadline expires before the relay lease even without replies.
  const clock = new FakeClock()
  const relay = new FakeRelay(clock)
  const stalled: LeaseTransport = (path, data, signal) =>
    path === '/api/listening/renew'
      ? new Promise((_, reject) =>
          signal.addEventListener('abort', () => reject(new Error('aborted'))),
        )
      : relay.transport(path, data, signal)
  const lease = await BrowserListenerLease.acquire(stalled, BOOT, clock)
  let lost = ''
  lease.onLost((reason) => (lost = reason))
  await clock.advance(TTL - 1000)
  assert.equal(lease.valid, false)
  assert.match(lost, /expired/)
  assert.ok(
    relay.holder && relay.holder.expiresAt > clock.now(),
    'stops locally first',
  )
}

{
  // Stale lease after relay restart/expiry is rejected for speech.
  const clock = new FakeClock()
  const relay = new FakeRelay(clock)
  const lease = await BrowserListenerLease.acquire(relay.transport, BOOT, clock)
  relay.holder = null
  await assert.rejects(lease.send('Serendipity: turn butterflies on'))
  assert.equal(relay.commands.length, 0)
}

{
  // Boot mismatch: a grant from another runtime session is refused.
  const clock = new FakeClock()
  const relay = new FakeRelay(clock)
  await assert.rejects(
    BrowserListenerLease.acquire(relay.transport, 'boot-0', clock),
  )
}

// Actual sampled input is independent of recognition lifecycle events.
assert.deepEqual(measureMicLevel(new Float32Array(8)), {
  db: -60,
  percent: 0,
  signal: false,
})
assert.equal(measureMicLevel(new Float32Array([0.001, -0.001])).signal, false)
assert.equal(measureMicLevel(new Float32Array([0.1, -0.1])).db, -20)
assert.equal(measureMicLevel(new Float32Array([0.1, -0.1])).signal, true)
assert.equal(measureMicLevel(new Float32Array([1, -1])).percent, 100)

{
  // A permission response arriving after lease loss must not leave capture open.
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  let stops = 0
  const track = { readyState: 'live', stop: () => stops++ }
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      mediaDevices: {
        getUserMedia: async () => ({
          getTracks: () => [track],
          getAudioTracks: () => [track],
        }),
      },
    },
  })
  try {
    assert.equal(
      await openMicInput(
        () => false,
        () => {},
        () => {},
      ),
      null,
    )
    assert.equal(stops, 1)
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original)
    else Reflect.deleteProperty(globalThis, 'navigator')
  }
}


{
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  let stops = 0
  let captured: MediaStreamConstraints | undefined
  let actual = 'stereo-mix'
  const track = {
    readyState: 'live',
    getSettings: () => ({ deviceId: actual }),
    stop: () => stops++,
    addEventListener: () => {},
    removeEventListener: () => {},
  }
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      mediaDevices: {
        enumerateDevices: async () => [
          { kind: 'audioinput', deviceId: 'default', label: 'Default' },
          { kind: 'audioinput', deviceId: 'c270', label: 'Logitech C270' },
          { kind: 'audioinput', deviceId: 'c270', label: 'Duplicate' },
          { kind: 'audioinput', deviceId: 'stereo-mix', label: 'Stereo Mix' },
          { kind: 'videoinput', deviceId: 'camera', label: 'Camera' },
        ],
        getUserMedia: async (constraints: MediaStreamConstraints) => {
          captured = constraints
          return {
            getTracks: () => [track],
            getAudioTracks: () => [track],
          }
        },
      },
    },
  })
  try {
    assert.deepEqual(await listMicDevices(), [
      { id: 'c270', label: 'Logitech C270' },
      { id: 'stereo-mix', label: 'Stereo Mix' },
    ])
    const openSelected = () =>
      openMicInput(
        () => true,
        () => {},
        () => {},
        'c270',
      )
    await assert.rejects(openSelected(), /different microphone/)
    assert.deepEqual(captured, {
      audio: { deviceId: { exact: 'c270' } },
      video: false,
    })
    assert.equal(stops, 1, 'wrong input is stopped before recognition')
    actual = 'c270'
    const input = await openSelected()
    assert.ok(input)
    input.stop()
    assert.equal(stops, 2)
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original)
    else Reflect.deleteProperty(globalThis, 'navigator')
  }
}

{
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  type Result = {
    isFinal: boolean
    0: { transcript: string; confidence: number }
  }
  const instances: FakeRecognition[] = []
  class FakeRecognition {
    processLocally = false
    track: MediaStreamTrack | undefined
    onresult?: (event: { resultIndex: number; results: Result[] }) => void
    onaudiostart?: () => void
    onaudioend?: () => void
    onspeechstart?: () => void
    onspeechend?: () => void
    onnomatch?: () => void
    constructor() {
      instances.push(this)
    }
    start(track: MediaStreamTrack) {
      this.track = track
    }
    abort() {}
  }
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { SpeechRecognition: FakeRecognition },
  })
  try {
    const activity: string[] = []
    const interim: string[] = []
    const final: string[] = []
    const errors: string[] = []
    const recognizer = createLocalRecognizer('en-US', {
      onActivity: (event) => activity.push(event),
      onInterim: (text) => interim.push(text),
      onFinal: (text) => final.push(text),
      onError: (error) => errors.push(error),
      onEnd: () => {},
    })
    assert.ok(recognizer)
    const track = {} as MediaStreamTrack
    recognizer.start(track)
    const instance = instances[0]
    assert.ok(instance)
    assert.equal(instance.track, track)
    assert.equal(instance.processLocally, true)
    instance.onaudiostart?.()
    instance.onspeechstart?.()
    instance.onspeechend?.()
    instance.onaudioend?.()
    assert.deepEqual(activity, ['audio', 'speech', 'audio', 'started'])
    instance.onnomatch?.()
    assert.deepEqual(errors, ['no-match'])
    const first = { isFinal: false, 0: { transcript: 'hello', confidence: 0 } }
    const second = { isFinal: false, 0: { transcript: 'world', confidence: 0 } }
    instance.onresult?.({ resultIndex: 1, results: [first, second] })
    assert.deepEqual(interim, ['hello world'])
    instance.onresult?.({
      resultIndex: 1,
      results: [
        { ...first, isFinal: true },
        { ...second, isFinal: true },
      ],
    })
    assert.deepEqual(
      final,
      ['world'],
      'do not repeat an unchanged final result',
    )
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original)
    else Reflect.deleteProperty(globalThis, 'window')
  }
}

// Source contract: browser recognition is on-device only, opt-in and leased.
const speech = readFileSync(
  new URL('../serendipityLocalSpeech.ts', import.meta.url),
  'utf8',
)
assert.match(speech, /processLocally = true/)
assert.match(speech, /if \(recognition\.processLocally !== true\) return null/)
assert.doesNotMatch(
  speech,
  /fetch\(|getUserMedia/,
  'recognizer itself never opens a second explicit stream or uploads audio',
)
const store = readFileSync(
  new URL('../../stores/serendipityListenerStore.ts', import.meta.url),
  'utf8',
)
assert.match(
  store,
  /BrowserListenerLease\.acquire[\s\S]*createLocalRecognizer/,
  'acquire before opening the microphone',
)
assert.match(
  store,
  /document\.hidden && pauseWhenHidden\.value/,
  'hidden tabs pause by default, with explicit opt-out',
)
assert.match(store, /else if \(lease && !lease\.valid\)/)
assert.match(
  store,
  /lastHeard\.value = transcript\.slice\(0, 2000\)[\s\S]*const result = wake.accept\(transcript, performance.now\(\)\)/,
)
assert.match(speech, /interimResults = true/)
assert.match(speech, /handlers\.onInterim/)
assert.match(store, /onActivity:/)
assert.match(store, /BrowserListenerLease\.acquire[\s\S]*openMicInput\(/)
assert.match(store, /recognizer\.start\(input\.track\)/)
assert.match(store, /capture\?\.stop\(\)/)
const meter = readFileSync(
  new URL('../serendipityMicMeter.ts', import.meta.url),
  'utf8',
)
assert.match(meter, /getFloatTimeDomainData/)
assert.doesNotMatch(meter, /fetch\(|MediaRecorder|WebSocket|\.send\(/)

assert.match(store, /pauseWhenHidden = ref\(true\)/)
assert.doesNotMatch(store, /sendVoiceText/, 'speech never uses the typed route')
const page = readFileSync(
  new URL('../../components/pages/serendipity-page.vue', import.meta.url),
  'utf8',
)
assert.match(
  page,
  /if \(viaSpeech\) \{[^}]*void listener\.sendLeased\(task\)[^}]*\} else void voice\.sendVoiceText\(text\)/,
  'speech uses only the leased route; typed input keeps the typed route',
)
assert.match(page, /listener\.loadSetting\(/)
assert.match(page, /data-testid="serendipity-live-transcript"/)
assert.match(page, /data-testid="serendipity-input-meter"/)
assert.match(page, /Audio signal detected/)
assert.match(page, /Quiet \/ no clear signal/)
assert.match(page, /listener\.setPauseWhenHidden/)

assert.match(page, /<header-page-tools v-if="listener.enabled">/)
assert.match(page, /data-testid="serendipity-header-mic"/)
assert.match(page, /'kind-icon:pause'/)
assert.match(page, /onBeforeUnmount\(\(\) => \{[\s\S]*listener\.pause\(\)/)
const header = readFileSync(
  new URL('../../components/navigation/workspace-header.vue', import.meta.url),
  'utf8',
)
assert.match(
  header,
  /userStore\.isLoggedIn[\s\S]*\(userStore\.isAdmin \|\| userStore\.isFamily\)[\s\S]*route\.path !== '\/serendipity'[\s\S]*to="\/serendipity"[\s\S]*data-testid="header-serendipity-link"/,
)
const voiceStore = readFileSync(
  new URL('../../stores/serendipityVoiceStore.ts', import.meta.url),
  'utf8',
)
assert.match(
  voiceStore,
  /path !== '\/api\/listening\/release' &&/,
  'release still reaches the relay after a disconnect',
)
console.log('Serendipity browser microphone lease contract passed.')

assert.match(
  store,
  /async function pause\(\): Promise<void> \{\s+clearWake\(\)/,
)
assert.match(store, /voice\.playbackBusy/)
assert.match(store, /Wake window expired/)
assert.match(page, /listener\.wakeArmed/)

assert.match(meter, /deviceId: \{ exact: deviceId \}/)
assert.match(meter, /track\.getSettings\(\)\.deviceId !== deviceId/)
assert.match(store, /const deviceId = selectedMicId\.value/)
assert.match(store, /accountKey \+ ':device'/)
assert.match(store, /actor === accountKey && version === scanVersion/)
assert.match(store, /no fallback was used/)
assert.match(page, /data-testid="serendipity-microphone-select"/)
assert.match(page, /listener\.selectMicDevice/)
