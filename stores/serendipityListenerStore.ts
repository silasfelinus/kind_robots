import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useSerendipityVoiceStore } from '@/stores/serendipityVoiceStore'
import {
  openMicInput,
  listMicDevices,
  type MicDevice,
  type MicInput,
  type MicLevel,
} from '@/utils/serendipityMicMeter'
import {
  BrowserListenerLease,
  LeaseRequestError,
  WakeFollowup,
} from '@/utils/serendipityBrowserListener'
import {
  createLocalRecognizer,
  installLocalSpeech,
  localSpeechStatus,
  type LocalRecognizer,
  type LocalSpeechStatus,
} from '@/utils/serendipityLocalSpeech'

// Optional browser microphone for signed-in Family/Admin accounts on the
// Windows desktop that runs the Serendipity relay. Off unless the account
// turns on the desktop microphone button in Serendipity settings; listening
// starts and pauses only on explicit clicks. Ownership is the relay's single
// microphone lease shared with the native Windows app: acquire before the
// microphone opens, fail closed on loss, never take over, release after
// recognition stops.

export type ListenerState =
  'off' | 'checking' | 'acquiring' | 'listening' | 'stopping'

export type RecognizedHandler = (task: string) => void | Promise<void>

const LANG = 'en-US'
const MIN_CONFIDENCE = 0.5
const MAX_RESTARTS = 20
const SETTING_PREFIX = 'serendipity:desktop-mic:'

export const useSerendipityListenerStore = defineStore(
  'serendipityListener',
  () => {
    const voice = useSerendipityVoiceStore()
    const enabled = ref(false)
    const state = ref<ListenerState>('off')
    const speech = ref<LocalSpeechStatus | null>(null)
    const message = ref('')
    const lastHeard = ref('')
    const interimHeard = ref('')
    const activity = ref<'idle' | 'opening' | 'started' | 'audio' | 'speech'>(
      'idle',
    )
    const micLevel = ref<MicLevel | null>(null)
    const micName = ref('')
    const micDevices = ref<MicDevice[]>([])
    const selectedMicId = ref('')
    const scanningMics = ref(false)
    const micScanMessage = ref('')
    let scanVersion = 0
    const recognitionResult = ref<
      'waiting' | 'interim' | 'final' | 'no-speech' | 'no-match'
    >('waiting')
    const pauseWhenHidden = ref(true)
    const installing = ref(false)
    const wakeArmed = ref(false)
    const wake = new WakeFollowup()
    let wakeTimer: ReturnType<typeof setTimeout> | null = null

    let accountKey: string | null = null
    let lease: BrowserListenerLease | null = null
    let recognizer: LocalRecognizer | null = null
    let input: MicInput | null = null
    let recognizing = false
    let restarts = 0
    let generation = 0
    let handler: RecognizedHandler | null = null
    let ended: (() => void) | null = null

    function storage(): Storage | null {
      try {
        return typeof window === 'undefined' ? null : window.localStorage
      } catch {
        return null
      }
    }

    // Per-account preference on this desktop. Never stores audio or text.
    function loadSetting(accountId: number | null | undefined): void {
      void pause()
      accountKey = accountId ? SETTING_PREFIX + accountId : null
      enabled.value = !!accountKey && storage()?.getItem(accountKey) === 'on'
      pauseWhenHidden.value =
        !accountKey || storage()?.getItem(accountKey + ':background') !== 'on'
      scanVersion++
      micDevices.value = []
      selectedMicId.value = accountKey
        ? storage()?.getItem(accountKey + ':device') || ''
        : ''
      scanningMics.value = false
      micScanMessage.value = ''
      if (enabled.value) void refreshMicDevices()
      speech.value = null
      message.value = ''
      lastHeard.value = ''
      interimHeard.value = ''
    }

    function setPauseWhenHidden(value: boolean) {
      if (!accountKey) return
      pauseWhenHidden.value = value
      if (value) storage()?.removeItem(accountKey + ':background')
      else storage()?.setItem(accountKey + ':background', 'on')
      if (
        value &&
        typeof document !== 'undefined' &&
        document.hidden &&
        state.value !== 'off'
      )
        fail('Tab hidden; listening paused.')
    }

    function setEnabled(value: boolean): void {
      if (!accountKey) return
      enabled.value = value
      if (value) {
        storage()?.setItem(accountKey, 'on')
        void refreshMicDevices()
      } else {
        storage()?.removeItem(accountKey)
        scanVersion++
        micDevices.value = []
        scanningMics.value = false
        micScanMessage.value = ''
        void pause()
      }
    }

    async function refreshMicDevices() {
      if (!accountKey || !enabled.value || typeof navigator === 'undefined')
        return
      const actor = accountKey
      const version = ++scanVersion
      const current = () =>
        actor === accountKey && version === scanVersion && enabled.value
      scanningMics.value = true
      micScanMessage.value = ''
      try {
        const devices = await listMicDevices()
        if (!current()) return
        micDevices.value = devices
        if (
          selectedMicId.value &&
          !devices.some((device) => device.id === selectedMicId.value)
        )
          micScanMessage.value =
            'Saved microphone is not listed. Reconnect it or choose another. No automatic fallback.'
        else if (!devices.length)
          micScanMessage.value =
            'Allow microphone access on Start, then refresh to see device names.'
      } catch {
        if (current()) {
          micDevices.value = []
          micScanMessage.value = 'Microphone list unavailable in this browser.'
        }
      } finally {
        if (current()) scanningMics.value = false
      }
    }

    function selectMicDevice(id: string) {
      if (!accountKey || !enabled.value || state.value !== 'off') return
      if (id && !micDevices.value.some((device) => device.id === id)) return
      selectedMicId.value = id
      micScanMessage.value = ''
      try {
        if (id) storage()?.setItem(accountKey + ':device', id)
        else storage()?.removeItem(accountKey + ':device')
      } catch {
        micScanMessage.value =
          'Microphone selected for this session; browser could not save it.'
      }
    }

    function onRecognized(next: RecognizedHandler | null): void {
      handler = next
    }

    async function checkSpeech(): Promise<LocalSpeechStatus> {
      speech.value = await localSpeechStatus(LANG)
      return speech.value
    }

    async function installSpeech(): Promise<void> {
      if (installing.value) return
      installing.value = true
      message.value = 'Installing on-device English speech…'
      try {
        const ok = await installLocalSpeech(LANG)
        await checkSpeech()
        message.value = ok
          ? 'On-device speech is ready.'
          : 'On-device speech could not be installed in this browser.'
      } finally {
        installing.value = false
      }
    }

    function clearWake() {
      wake.clear()
      wakeArmed.value = false
      if (wakeTimer !== null) clearTimeout(wakeTimer)
      wakeTimer = null
    }

    function fail(text: string): void {
      message.value = text
      void pause()
    }

    async function start(): Promise<void> {
      if (!enabled.value || state.value !== 'off') return
      const session = ++generation
      const deviceId = selectedMicId.value
      clearWake()
      message.value = ''
      lastHeard.value = ''
      interimHeard.value = ''
      activity.value = 'opening'
      recognitionResult.value = 'waiting'
      micLevel.value = null
      micName.value = ''
      state.value = 'checking'
      const status = await checkSpeech()
      if (session !== generation) return
      if (status !== 'available') {
        state.value = 'off'
        activity.value = 'idle'
        message.value =
          status === 'downloadable' || status === 'downloading'
            ? 'Install on-device speech first. Nothing is sent to cloud recognition.'
            : 'This browser has no on-device speech recognition. Use typed commands or the Windows app.'
        return
      }
      const bootId = voice.currentBootId()
      const transport = voice.leaseTransport()
      if (!bootId || !transport) {
        state.value = 'off'
        message.value = 'Connect the local Windows runtime first.'
        return
      }
      state.value = 'acquiring'
      message.value = 'Requesting exclusive microphone ownership…'
      let granted: BrowserListenerLease
      try {
        granted = await BrowserListenerLease.acquire(transport, bootId)
      } catch (error) {
        if (session !== generation) return
        state.value = 'off'
        message.value =
          error instanceof LeaseRequestError && error.status === 409
            ? 'Another microphone is listening. Pause the Windows listener first.'
            : 'Microphone ownership unavailable. Check the relay connection.'
        return
      }
      if (
        session !== generation ||
        !enabled.value ||
        voice.currentBootId() !== bootId
      ) {
        await granted.end()
        return
      }
      lease = granted
      granted.onLost((reason) => {
        if (lease === granted && session === generation) fail(reason)
      })
      const current = () =>
        session === generation && lease === granted && granted.valid
      message.value = deviceId
        ? 'Opening the selected microphone…'
        : 'Opening the system default microphone…'
      try {
        const captured = await openMicInput(
          current,
          (level) => {
            if (current()) micLevel.value = level
          },
          () => fail('Microphone input disconnected. Listening paused.'),
          deviceId,
        )
        if (!current()) {
          captured?.stop()
          return
        }
        if (!captured) {
          fail('No live microphone input available.')
          return
        }
        input = captured
        micName.value = captured.track.label
        void refreshMicDevices()
      } catch {
        if (current())
          fail(
            deviceId
              ? 'Selected microphone unavailable or permission denied. Reconnect it or choose another; no fallback was used.'
              : 'Could not open system default microphone. Check device and permission.',
          )
        return
      }
      const created = createLocalRecognizer(LANG, {
        onActivity: (value) => {
          if (!current()) return
          activity.value = value
        },
        onInterim: (text) => {
          if (!current()) return
          interimHeard.value = text
          if (text) {
            recognitionResult.value = 'interim'
            message.value = 'Recognizing locally…'
          }
        },
        onFinal: (transcript, confidence) =>
          void heard(session, granted, transcript, confidence),
        onError: (error) => {
          if (session !== generation) return
          if (error === 'no-speech' || error === 'no-match') {
            interimHeard.value = ''
            recognitionResult.value = error
            message.value =
              'Local recognizer returned no words. Check input level and try speaking.'
            return
          }
          if (error === 'aborted') return
          fail(
            error === 'not-allowed' || error === 'service-not-allowed'
              ? 'Microphone permission was denied. Allow it in the browser to use voice.'
              : error === 'language-not-supported'
                ? 'On-device speech is not installed for English.'
                : error === 'audio-capture'
                  ? 'No microphone audio available. Check the Windows input device and browser permission.'
                  : 'Speech recognition stopped: ' + error,
          )
        },
        onEnd: () => {
          if (session !== generation && !ended) return
          recognizing = false
          if (ended) {
            ended()
            return
          }
          // Continuous recognition ends on long silence; resume only while
          // this exact lease is still valid.
          if (
            session === generation &&
            state.value === 'listening' &&
            granted.valid &&
            restarts++ < MAX_RESTARTS
          )
            startRecognizer()
          else if (session === generation && state.value === 'listening')
            fail('Listening stopped. Start again when ready.')
        },
      })
      if (!created) {
        fail(
          'This browser cannot guarantee on-device recognition. Browser microphone stays off.',
        )
        return
      }
      recognizer = created
      restarts = 0
      state.value = 'listening'
      message.value = 'Waiting for browser microphone capture…'
      startRecognizer()
    }

    function startRecognizer(): void {
      if (!recognizer || !input || recognizing) return
      try {
        activity.value = 'opening'
        recognizing = true
        recognizer.start(input.track)
      } catch {
        recognizing = false
        fail('Could not open the microphone.')
      }
    }

    async function heard(
      session: number,
      owner: BrowserListenerLease,
      transcript: string,
      confidence: number,
    ): Promise<void> {
      // Late or stale recognition after pause, loss or restart is discarded.
      if (session !== generation || lease !== owner || !owner.valid) return
      lastHeard.value = transcript.slice(0, 2000)
      interimHeard.value = ''
      recognitionResult.value = 'final'
      restarts = 0
      message.value = 'Words recognized locally.'
      if (voice.playbackBusy) {
        clearWake()
        return
      }
      if (confidence > 0 && confidence < MIN_CONFIDENCE) {
        if (wakeArmed.value || /^serendipity\b/i.test(transcript.trim())) {
          clearWake()
          message.value = 'Heard the wake word but not clearly. Please repeat.'
        }
        return
      }
      const result = wake.accept(transcript, performance.now())
      if (result.kind === 'armed') {
        if (wakeTimer !== null) clearTimeout(wakeTimer)
        wakeArmed.value = true
        message.value =
          'Wake word heard. Say your command within seven seconds.'
        wakeTimer = setTimeout(
          () => {
            if (session !== generation) return
            clearWake()
            message.value = 'Wake window expired. Say Serendipity again.'
          },
          Math.max(0, result.until - performance.now()),
        )
        return
      }
      clearWake()
      if (result.kind !== 'task') return
      try {
        await handler?.(result.task)
      } catch {
        message.value = 'Command was not delivered.'
      }
    }

    // Sends recognized relay commands through the leased speech route only.
    async function sendLeased(task: string): Promise<boolean> {
      const owner = lease
      const session = generation
      if (!owner?.valid) {
        message.value = 'Microphone ownership lost; command not sent.'
        return false
      }
      try {
        const receipt = await owner.send('Serendipity: ' + task)
        if (session !== generation) return false
        message.value = receipt.spokenText.slice(0, 240)
        await voice.pollOnce()
        return true
      } catch {
        if (session === generation)
          message.value = 'Command not confirmed by the relay.'
        return false
      }
    }

    async function pauseForReply(): Promise<(() => Promise<void>) | null> {
      if (state.value !== 'listening' || !enabled.value || !accountKey)
        return null
      const account = accountKey
      const device = selectedMicId.value
      const boot = voice.currentBootId()
      if (!boot) return null
      const paused = pause()
      const epoch = generation
      await paused
      let used = false
      return async () => {
        if (used) return
        used = true
        if (
          epoch !== generation ||
          account !== accountKey ||
          device !== selectedMicId.value ||
          boot !== voice.currentBootId() ||
          !enabled.value ||
          !voice.connected ||
          !voice.polling ||
          voice.playbackBusy ||
          state.value !== 'off' ||
          document.hidden
        )
          return
        await start()
      }
    }

    async function pause(): Promise<void> {
      clearWake()
      generation++
      if (state.value === 'stopping') return
      interimHeard.value = ''
      activity.value = 'idle'
      const owner = lease
      const active = recognizer
      const capture = input
      lease = null
      recognizer = null
      input = null
      micLevel.value = null
      micName.value = ''
      recognitionResult.value = 'waiting'
      capture?.stop()
      if (!owner && !active) {
        state.value = 'off'
        return
      }
      state.value = 'stopping'
      if (active && recognizing) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 2000)
          ended = () => {
            clearTimeout(timer)
            resolve()
          }
          try {
            active.abort()
          } catch {
            resolve()
          }
        })
      }
      ended = null
      recognizing = false
      await owner?.end()
      state.value = 'off'
    }

    watch(
      () => voice.playbackBusy,
      (busy) => {
        if (busy) clearWake()
      },
      { flush: 'sync' },
    )

    // Fail closed when the relay disconnects or restarts.
    watch(
      () => [voice.connected, voice.polling] as const,
      ([connected, polling]) => {
        if ((!connected || !polling) && state.value !== 'off')
          fail('Relay disconnected; listening paused.')
      },
    )

    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', () => {
        if (state.value === 'off') return
        if (document.hidden && pauseWhenHidden.value)
          fail('Tab hidden; listening paused.')
        else if (lease && !lease.valid)
          fail('Microphone lease expired while the tab was hidden.')
      })

    if (typeof navigator !== 'undefined')
      navigator.mediaDevices?.addEventListener('devicechange', () => {
        if (enabled.value && accountKey) void refreshMicDevices()
      })

    if (typeof window !== 'undefined')
      window.addEventListener('pagehide', () => {
        if (state.value !== 'off') void pause()
      })

    return {
      enabled,
      pauseWhenHidden,
      wakeArmed,
      setPauseWhenHidden,
      interimHeard,
      activity,
      micLevel,
      micName,
      micDevices,
      selectedMicId,
      scanningMics,
      micScanMessage,
      refreshMicDevices,
      selectMicDevice,
      recognitionResult,
      state,
      speech,
      message,
      lastHeard,
      installing,
      loadSetting,
      setEnabled,
      onRecognized,
      checkSpeech,
      installSpeech,
      start,
      sendLeased,
      pauseForReply,
      pause,
    }
  },
)
