// On-device-only browser speech recognition for Serendipity. Browser input is
// local and private by default: a recognizer is created only when the browser
// supports and reports on-device processing for the language
// (Web Speech API `processLocally`). There is no cloud speech fallback; when
// on-device recognition is unavailable the browser microphone stays off and
// typed input or the Windows app remain available.

export type LocalSpeechStatus =
  'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported'

type RecognitionOptions = { langs: string[]; processLocally: boolean }

type RecognitionResultEvent = {
  resultIndex: number
  results: ArrayLike<{
    isFinal: boolean
    0?: { transcript: string; confidence: number }
  }>
}

type RecognitionInstance = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  processLocally?: boolean
  onresult: ((event: RecognitionResultEvent) => void) | null
  onstart: (() => void) | null
  onaudiostart: (() => void) | null
  onspeechstart: (() => void) | null
  onspeechend: (() => void) | null
  onaudioend: (() => void) | null
  onnomatch: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: (track?: MediaStreamTrack) => void
  abort: () => void
}

type RecognitionConstructor = {
  new (): RecognitionInstance
  available?: (options: RecognitionOptions) => Promise<string>
  install?: (options: RecognitionOptions) => Promise<boolean>
}

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const scope = window as unknown as Record<string, unknown>
  const ctor = scope.SpeechRecognition ?? scope.webkitSpeechRecognition
  return typeof ctor === 'function' ? (ctor as RecognitionConstructor) : null
}

const KNOWN: LocalSpeechStatus[] = [
  'available',
  'downloadable',
  'downloading',
  'unavailable',
]

export async function localSpeechStatus(
  lang: string,
): Promise<LocalSpeechStatus> {
  const ctor = recognitionConstructor()
  if (!ctor || typeof ctor.available !== 'function') return 'unsupported'
  try {
    const status = await ctor.available({ langs: [lang], processLocally: true })
    return KNOWN.includes(status as LocalSpeechStatus)
      ? (status as LocalSpeechStatus)
      : 'unavailable'
  } catch {
    return 'unavailable'
  }
}

// Explicit user action only: asks the browser to install its on-device
// language pack. Nothing is sent to Kind Robots or the relay.
export async function installLocalSpeech(lang: string): Promise<boolean> {
  const ctor = recognitionConstructor()
  if (!ctor || typeof ctor.install !== 'function') return false
  try {
    return (
      (await ctor.install({ langs: [lang], processLocally: true })) === true
    )
  } catch {
    return false
  }
}

export type LocalRecognizerHandlers = {
  onFinal: (transcript: string, confidence: number) => void
  onInterim?: (transcript: string) => void
  onActivity?: (activity: 'started' | 'audio' | 'speech') => void
  onError: (error: string) => void
  onEnd: () => void
}

export type LocalRecognizer = {
  start: (track: MediaStreamTrack) => void
  abort: () => void
}

// Returns null unless the instance accepts on-device-only processing.
export function createLocalRecognizer(
  lang: string,
  handlers: LocalRecognizerHandlers,
): LocalRecognizer | null {
  const ctor = recognitionConstructor()
  if (!ctor) return null
  const recognition = new ctor()
  if (!('processLocally' in recognition)) return null
  recognition.processLocally = true
  if (recognition.processLocally !== true) return null
  recognition.lang = lang
  recognition.continuous = true
  recognition.interimResults = true
  recognition.onstart = () => handlers.onActivity?.('started')
  recognition.onaudiostart = () => handlers.onActivity?.('audio')
  recognition.onspeechstart = () => handlers.onActivity?.('speech')
  recognition.onspeechend = () => handlers.onActivity?.('audio')
  recognition.onaudioend = () => handlers.onActivity?.('started')
  recognition.onnomatch = () => handlers.onError('no-match')
  recognition.maxAlternatives = 1
  recognition.onresult = (event) => {
    const interim: string[] = []
    for (let index = 0; index < event.results.length; index++) {
      const result = event.results[index]
      const best = result?.[0]
      if (result?.isFinal) {
        if (index >= event.resultIndex && best?.transcript)
          handlers.onFinal(best.transcript, best.confidence)
      } else if (best?.transcript) interim.push(best.transcript)
    }
    handlers.onInterim?.(interim.join(' ').slice(0, 2000))
  }
  recognition.onerror = (event) => handlers.onError(event.error)
  recognition.onend = () => handlers.onEnd()
  return {
    start: (track) => recognition.start(track),
    abort: () => recognition.abort(),
  }
}
