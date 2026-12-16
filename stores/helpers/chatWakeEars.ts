// stores/helpers/chatWakeEars.ts
//
// The ears behind the Chat Friend wake word: one microphone stream and the
// browser's on-device speech recognition, restarted after each long silence.
// Only finished stretches of speech leave this helper, and only to the wake
// store in the same tab; nothing is recorded or sent anywhere. If the
// browser cannot promise on-device recognition, the ears stay closed.
import {
  createLocalRecognizer,
  type LocalRecognizer,
} from '@/utils/serendipityLocalSpeech'
import { CHAT_WAKE_LANG, canRestart } from '@/utils/chatFriendWake'

export type WakeEarsHandlers = {
  onPhrase: (text: string, confidence: number) => void
  onHearing: (text: string) => void
  onStopped: (problem: string) => void
}

export function createWakeEars(handlers: WakeEarsHandlers) {
  let stream: MediaStream | null = null
  let recognizer: LocalRecognizer | null = null
  let open = false
  let restarts: number[] = []

  function release() {
    for (const track of stream?.getTracks() ?? []) track.stop()
    stream = null
  }

  function stop() {
    open = false
    const active = recognizer
    recognizer = null
    try {
      active?.abort()
    } catch {
      recognizer = null
    }
    release()
    handlers.onHearing('')
  }

  function fail(problem: string) {
    if (!open) return
    stop()
    handlers.onStopped(problem)
  }

  function listen(track: MediaStreamTrack) {
    const next = createLocalRecognizer(CHAT_WAKE_LANG, {
      onFinal: (transcript, confidence) => {
        if (recognizer !== next) return
        restarts = []
        handlers.onHearing('')
        handlers.onPhrase(transcript, confidence)
      },
      onInterim: (transcript) => {
        if (recognizer === next) handlers.onHearing(transcript)
      },
      onError: (error) => {
        if (
          error === 'no-speech' ||
          error === 'no-match' ||
          error === 'aborted'
        )
          return
        fail(
          error === 'not-allowed' || error === 'service-not-allowed'
            ? 'The microphone is blocked for this site.'
            : error === 'language-not-supported'
              ? 'On-device English speech is not installed in this browser.'
              : error === 'audio-capture'
                ? 'No microphone sound is coming through.'
                : 'Listening stopped (' + error + ').',
        )
      },
      onEnd: () => {
        if (recognizer !== next || !open) return
        const now = Date.now()
        if (!canRestart(restarts, now) || track.readyState !== 'live') {
          fail('Listening kept stopping, so it is off for now.')
          return
        }
        restarts = [...restarts, now]
        recognizer = null
        listen(track)
      },
    })
    if (!next) {
      fail(
        'This browser cannot promise on-device speech, so the mic stays off.',
      )
      return
    }
    recognizer = next
    try {
      next.start(track)
    } catch {
      fail('Listening could not start.')
    }
  }

  async function start(): Promise<string | null> {
    if (open) return null
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
    } catch {
      release()
      return 'The microphone is blocked for this site.'
    }
    const track = stream.getAudioTracks()[0]
    if (!track) {
      release()
      return 'No microphone was found.'
    }
    track.addEventListener('ended', () =>
      fail('The microphone was disconnected.'),
    )
    open = true
    restarts = []
    listen(track)
    return open ? null : 'Listening could not start.'
  }

  return {
    start,
    stop,
    get open() {
      return open
    },
  }
}

export type WakeEars = ReturnType<typeof createWakeEars>
