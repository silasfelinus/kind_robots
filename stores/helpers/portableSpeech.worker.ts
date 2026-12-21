// stores/helpers/portableSpeech.worker.ts
//
// Whisper speech recognition in a Web Worker, for browsers without on-device
// recognition. The model runs on this device with WebAssembly and is cached
// by the browser after the first use; the sound is never sent anywhere.
import type {
  PortableSpeechReply,
  PortableSpeechRequest,
} from './portableSpeechTypes'
import { PORTABLE_TRANSFORMERS_URL } from '@/utils/portableSpeech'

type Recognize = (
  samples: Float32Array,
  options?: Record<string, unknown>,
) => Promise<{ text?: string } | { text?: string }[]>

type TransformersModule = {
  env: { allowLocalModels: boolean }
  pipeline: (
    task: string,
    model: string,
    options: {
      dtype: string
      device: string
      progress_callback?: (event: {
        status?: string
        progress?: number
      }) => void
    },
  ) => Promise<Recognize>
}

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<PortableSpeechRequest>) => void) | null
  postMessage: (reply: PortableSpeechReply) => void
}

let recognizer: Promise<Recognize> | null = null
let loadedModel = ''

function load(model: string): Promise<Recognize> {
  if (recognizer && loadedModel === model) return recognizer
  loadedModel = model
  recognizer = (async () => {
    const transformers = (await import(
      /* @vite-ignore */ PORTABLE_TRANSFORMERS_URL
    )) as TransformersModule
    transformers.env.allowLocalModels = false
    return transformers.pipeline('automatic-speech-recognition', model, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (event) => {
        if (event.status === 'progress' && typeof event.progress === 'number')
          scope.postMessage({
            kind: 'progress',
            percent: Math.round(event.progress),
          })
      },
    })
  })()
  recognizer.catch(() => {
    recognizer = null
    loadedModel = ''
  })
  return recognizer
}

scope.onmessage = async ({ data }) => {
  if (data.kind === 'load') {
    try {
      await load(data.model)
      scope.postMessage({ kind: 'ready' })
    } catch {
      scope.postMessage({
        kind: 'error',
        id: 0,
        message: 'Speech recognition could not load on this device.',
      })
    }
    return
  }
  if (data.kind !== 'transcribe') return
  const started = performance.now()
  try {
    const recognize = await load(data.model)
    const output = await recognize(data.samples)
    const first = Array.isArray(output) ? output[0] : output
    scope.postMessage({
      kind: 'text',
      id: data.id,
      text: typeof first?.text === 'string' ? first.text : '',
      ms: Math.round(performance.now() - started),
    })
  } catch {
    scope.postMessage({
      kind: 'error',
      id: data.id,
      message: 'That did not come through. Try again.',
    })
  }
}
