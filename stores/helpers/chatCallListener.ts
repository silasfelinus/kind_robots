// stores/helpers/chatCallListener.ts
//
// The caller's ears on a Chat Friend call: the browser's on-device speech
// recognition fed from one microphone stream for the whole call. Nothing is
// sent anywhere until a turn is finished, and only the words leave the
// browser. Push to talk ends a turn when the caller taps Send; hands-free
// ends it after a short pause in speech. If the browser cannot recognize
// speech on the device, the call falls back to typed turns.
import {
  createLocalRecognizer,
  installLocalSpeech,
  localSpeechStatus,
  type LocalRecognizer,
  type LocalRecognizerHandlers,
  type LocalSpeechStatus,
} from '@/utils/serendipityLocalSpeech'
import {
  createPortableRecognizer,
  portableSpeechSupported,
  type PortableRecognizer,
} from '@/stores/helpers/portableRecognizer'

export const CALL_TURN_PAUSE_MS = 1300
const PORTABLE_TURN_PAUSE_MS = 400
const FINAL_GRACE_MS = 700

export function callLanguage(): string {
  if (typeof navigator === 'undefined') return 'en-US'
  return navigator.language || 'en-US'
}

export function createCallListener(handlers: {
  onHeard: (text: string) => void
  onTurn: (text: string) => void
  onListening: (listening: boolean) => void
  onSpeech: () => void
  onProblem: (message: string) => void
}) {
  const lang = callLanguage()
  let stream: MediaStream | null = null
  let recognizer: LocalRecognizer | PortableRecognizer | null = null
  let sendOnEnd = false
  let finals: string[] = []
  let interim = ''
  let handsFree = false
  let pauseTimer: ReturnType<typeof setTimeout> | null = null
  let listening = false

  async function status(): Promise<LocalSpeechStatus> {
    const local = await localSpeechStatus(lang)
    if (
      local === 'available' ||
      local === 'downloadable' ||
      local === 'downloading'
    )
      return local
    return portableSpeechSupported() ? 'available' : local
  }

  function portable(active: typeof recognizer): active is PortableRecognizer {
    return !!active && 'segmentsTurns' in active
  }

  async function install(): Promise<boolean> {
    return installLocalSpeech(lang)
  }

  async function microphone(): Promise<MediaStreamTrack | null> {
    if (stream?.getAudioTracks()[0]?.readyState === 'live')
      return stream.getAudioTracks()[0]!
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      return stream.getAudioTracks()[0] ?? null
    } catch {
      handlers.onProblem('The microphone is blocked. Typing works too.')
      return null
    }
  }

  function heard() {
    return [...finals, interim].join(' ').replace(/\s+/g, ' ').trim()
  }

  function clearPause() {
    if (pauseTimer) clearTimeout(pauseTimer)
    pauseTimer = null
  }

  function finishTurn() {
    clearPause()
    const text = heard()
    stopRecognizer()
    finals = []
    interim = ''
    handlers.onHeard('')
    if (text) handlers.onTurn(text)
  }

  function armPause() {
    if (!handsFree) return
    clearPause()
    pauseTimer = setTimeout(
      finishTurn,
      portable(recognizer) ? PORTABLE_TURN_PAUSE_MS : CALL_TURN_PAUSE_MS,
    )
  }

  function stopRecognizer() {
    const active = recognizer
    recognizer = null
    if (active) active.abort()
    if (listening) {
      listening = false
      handlers.onListening(false)
    }
  }

  async function start(mode: 'push' | 'hands-free'): Promise<boolean> {
    handsFree = mode === 'hands-free'
    if (recognizer) return true
    const track = await microphone()
    if (!track) return false
    finals = []
    interim = ''
    sendOnEnd = false
    let next: LocalRecognizer | PortableRecognizer | null = null
    const events: LocalRecognizerHandlers = {
      onFinal: (transcript) => {
        finals.push(transcript.trim())
        interim = ''
        handlers.onHeard(heard())
        armPause()
      },
      onInterim: (transcript) => {
        interim = transcript.trim()
        if (interim) {
          handlers.onSpeech()
          clearPause()
        }
        handlers.onHeard(heard())
      },
      onActivity: (activity) => {
        if (activity === 'speech') handlers.onSpeech()
      },
      onError: (error) => {
        if (
          error === 'no-speech' ||
          error === 'no-match' ||
          error === 'aborted'
        )
          return
        handlers.onProblem(
          error === 'not-allowed'
            ? 'The microphone is blocked. Typing works too.'
            : 'Listening stopped. Tap talk to try again.',
        )
      },
      onEnd: () => {
        if (recognizer !== next) return
        recognizer = null
        if (listening) {
          listening = false
          handlers.onListening(false)
        }
        if (sendOnEnd || (handsFree && heard())) {
          sendOnEnd = false
          finishTurn()
        }
      },
    }
    next =
      createLocalRecognizer(lang, events) ??
      createPortableRecognizer(events, { silenceMs: handsFree ? 800 : 1600 })
    if (!next) {
      handlers.onProblem(
        'This browser cannot recognize speech on the device. Typing works.',
      )
      return false
    }
    recognizer = next
    try {
      next.start(track)
    } catch {
      recognizer = null
      handlers.onProblem('Listening could not start. Typing works too.')
      return false
    }
    listening = true
    handlers.onListening(true)
    return true
  }

  function send() {
    clearPause()
    const active = recognizer
    if (portable(active)) {
      sendOnEnd = true
      active.finish()
      return
    }
    setTimeout(finishTurn, FINAL_GRACE_MS)
  }

  function cancel() {
    clearPause()
    sendOnEnd = false
    finals = []
    interim = ''
    handlers.onHeard('')
    stopRecognizer()
  }

  function dispose() {
    cancel()
    for (const track of stream?.getTracks() ?? []) track.stop()
    stream = null
  }

  return {
    status,
    install,
    start,
    send,
    cancel,
    dispose,
    get listening() {
      return listening
    },
  }
}

export type CallListener = ReturnType<typeof createCallListener>
