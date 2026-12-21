// stores/helpers/portableRecognizer.ts
//
// The recognizer for browsers without on-device speech (iPad Safari, the
// Quest browser): the microphone track is cut into phrases in the page and
// each phrase is turned into words by Whisper in a worker on this device.
// It has the same shape as the on-device recognizer, so a call or the
// Serendipity page can use either one. One worker serves every recognizer,
// so the model loads once per page.
import type {
  LocalRecognizer,
  LocalRecognizerHandlers,
} from '@/utils/serendipityLocalSpeech'
import {
  SpeechSegmenter,
  cleanTranscript,
  downsample,
  portableModelFor,
  type SegmenterOptions,
} from '@/utils/portableSpeech'
import type {
  PortableSpeechReply,
  PortableSpeechRequest,
} from './portableSpeechTypes'

export type PortableRecognizer = LocalRecognizer & {
  segmentsTurns: true
  finish: () => void
}

type Pending = {
  resolve: (text: { text: string; ms: number }) => void
  reject: (error: Error) => void
}

type AudioScope = typeof globalThis & {
  webkitAudioContext?: typeof AudioContext
}

const LOAD_TIMEOUT_MS = 240_000
let worker: Worker | null = null
let ready: Promise<boolean> | null = null
let nextId = 1
const pending = new Map<number, Pending>()
const progressListeners = new Set<(percent: number) => void>()

function audioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null
  const scope = window as AudioScope
  return scope.AudioContext ?? scope.webkitAudioContext ?? null
}

export function portableSpeechSupported(): boolean {
  if (typeof window === 'undefined') return false
  return (
    typeof Worker === 'function' &&
    typeof WebAssembly === 'object' &&
    !!audioContextClass() &&
    !!navigator.mediaDevices?.getUserMedia
  )
}

function model() {
  return portableModelFor(
    navigator.userAgent,
    navigator.hardwareConcurrency || 0,
  )
}

function post(request: PortableSpeechRequest, transfer: Transferable[] = []) {
  worker?.postMessage(request, transfer)
}

function onReply(reply: PortableSpeechReply) {
  if (reply.kind === 'progress') {
    for (const listener of progressListeners) listener(reply.percent)
    return
  }
  if (reply.kind === 'text') {
    pending.get(reply.id)?.resolve({ text: reply.text, ms: reply.ms })
    pending.delete(reply.id)
  } else if (reply.kind === 'error' && reply.id) {
    pending.get(reply.id)?.reject(new Error(reply.message))
    pending.delete(reply.id)
  }
}

export function onPortableProgress(listener: (percent: number) => void) {
  progressListeners.add(listener)
  return () => progressListeners.delete(listener)
}

// Loads Whisper once; later calls share the answer. A failed load can be
// tried again.
export function preparePortableSpeech(): Promise<boolean> {
  if (ready) return ready
  ready = new Promise<boolean>((resolve) => {
    try {
      worker = new Worker(
        new URL('./portableSpeech.worker.ts', import.meta.url),
        { type: 'module' },
      )
    } catch {
      resolve(false)
      return
    }
    const timer = setTimeout(() => settle(false), LOAD_TIMEOUT_MS)
    function settle(ok: boolean) {
      clearTimeout(timer)
      if (!ok) {
        worker?.terminate()
        worker = null
        for (const entry of pending.values())
          entry.reject(new Error('Speech recognition stopped.'))
        pending.clear()
      }
      resolve(ok)
    }
    worker.onmessage = ({ data }: MessageEvent<PortableSpeechReply>) => {
      if (data.kind === 'ready') settle(true)
      else if (data.kind === 'error' && data.id === 0) settle(false)
      else onReply(data)
    }
    worker.onerror = () => settle(false)
    post({ kind: 'load', model: model() })
  })
  ready.then((ok) => {
    if (!ok) ready = null
  })
  return ready
}

export async function transcribePortable(
  samples: Float32Array,
): Promise<{ text: string; ms: number }> {
  if (!(await preparePortableSpeech()) || !worker)
    throw new Error('Speech recognition is not ready.')
  const id = nextId++
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    post({ kind: 'transcribe', id, model: model(), samples }, [samples.buffer])
  })
}

export function createPortableRecognizer(
  handlers: LocalRecognizerHandlers,
  options: SegmenterOptions = {},
): PortableRecognizer | null {
  const Context = audioContextClass()
  if (!Context || !portableSpeechSupported()) return null
  let context: AudioContext | null = null
  let source: MediaStreamAudioSourceNode | null = null
  let processor: ScriptProcessorNode | null = null
  let segmenter = new SpeechSegmenter(options)
  let running = false
  let finishing = false
  let queue = Promise.resolve()
  let inFlight = 0

  function release() {
    processor?.disconnect()
    source?.disconnect()
    if (processor) processor.onaudioprocess = null
    processor = null
    source = null
    const closing = context
    context = null
    if (closing && closing.state !== 'closed')
      void closing.close().catch(() => {})
  }

  function end() {
    if (!running) return
    running = false
    release()
    handlers.onEnd()
  }

  function settleIfDone() {
    if (finishing && inFlight === 0) end()
  }

  function transcribe(samples: Float32Array, speechMs: number) {
    inFlight++
    queue = queue.then(async () => {
      try {
        const { text } = await transcribePortable(samples)
        const words = cleanTranscript(text, speechMs)
        if (running && words) handlers.onFinal(words, 1)
        else if (running) handlers.onError('no-match')
      } catch {
        if (running) handlers.onError('network')
      } finally {
        inFlight--
        settleIfDone()
      }
    })
  }

  function handle(events: ReturnType<SpeechSegmenter['feed']>) {
    for (const event of events) {
      if (event.kind === 'speech') handlers.onActivity?.('speech')
      else {
        handlers.onActivity?.('audio')
        transcribe(event.samples, event.speechMs)
      }
    }
  }

  return {
    segmentsTurns: true,
    start(track: MediaStreamTrack) {
      if (running) return
      running = true
      finishing = false
      segmenter = new SpeechSegmenter(options)
      try {
        context = new Context()
        void context.resume().catch(() => {})
        source = context.createMediaStreamSource(new MediaStream([track]))
        processor = context.createScriptProcessor(4096, 1, 1)
        const rate = context.sampleRate || 48_000
        processor.onaudioprocess = (event) => {
          if (!running || finishing) return
          const input = event.inputBuffer.getChannelData(0)
          handle(segmenter.feed(downsample(input, rate)))
          event.outputBuffer.getChannelData(0).fill(0)
        }
        source.connect(processor)
        processor.connect(context.destination)
        handlers.onActivity?.('started')
        handlers.onActivity?.('audio')
        void preparePortableSpeech().then((ok) => {
          if (!ok && running) {
            handlers.onError('service-not-allowed')
            end()
          }
        })
      } catch {
        handlers.onError('audio-capture')
        end()
      }
    },
    finish() {
      if (!running || finishing) return
      finishing = true
      const last = segmenter.flush()
      if (last?.kind === 'phrase') transcribe(last.samples, last.speechMs)
      settleIfDone()
    },
    abort() {
      if (!running) return
      finishing = true
      segmenter.reset()
      end()
    },
  }
}
