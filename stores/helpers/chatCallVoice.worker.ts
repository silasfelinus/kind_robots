// stores/helpers/chatCallVoice.worker.ts
//
// Kokoro text to speech for Chat Friend calls, in a Web Worker so the call
// screen stays smooth while a reply is spoken. The model runs on the
// caller's own device (WebGPU when the browser has it, WebAssembly
// otherwise) and is cached by the browser after the first call.
import type { CallVoiceReply, CallVoiceRequest } from './chatCallVoiceTypes'
import { KOKORO_MODEL_ID, KOKORO_MODULE_URL } from './chatCallVoiceTypes'

type KokoroAudio = { audio: Float32Array; sampling_rate: number }
type KokoroModel = {
  generate: (
    text: string,
    options: { voice: string; speed?: number },
  ) => Promise<KokoroAudio>
}
type KokoroModule = {
  KokoroTTS: {
    from_pretrained: (
      id: string,
      options: {
        dtype: string
        device: string
        progress_callback?: (event: {
          status?: string
          progress?: number
        }) => void
      },
    ) => Promise<KokoroModel>
  }
}

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<CallVoiceRequest>) => void) | null
  postMessage: (reply: CallVoiceReply, transfer?: Transferable[]) => void
  navigator?: { gpu?: unknown }
}

let model: Promise<KokoroModel> | null = null

function load(small = false): Promise<KokoroModel> {
  if (model) return model
  const webgpu = !small && !!scope.navigator?.gpu
  model = (async () => {
    const kokoro = (await import(
      /* @vite-ignore */ KOKORO_MODULE_URL
    )) as KokoroModule
    try {
      return await kokoro.KokoroTTS.from_pretrained(KOKORO_MODEL_ID, {
        dtype: webgpu ? 'fp32' : 'q8',
        device: webgpu ? 'webgpu' : 'wasm',
        progress_callback: (event) => {
          if (event.status === 'progress' && typeof event.progress === 'number')
            scope.postMessage({
              kind: 'progress',
              percent: Math.round(event.progress),
            })
        },
      })
    } catch (error) {
      if (!webgpu) throw error
      return kokoro.KokoroTTS.from_pretrained(KOKORO_MODEL_ID, {
        dtype: 'q8',
        device: 'wasm',
      })
    }
  })()
  model.catch(() => {
    model = null
  })
  return model
}

scope.onmessage = async ({ data }) => {
  if (data.kind === 'load') {
    try {
      await load(data.small)
      scope.postMessage({ kind: 'ready' })
    } catch {
      scope.postMessage({
        kind: 'error',
        id: 0,
        message: 'The call voice could not load on this device.',
      })
    }
    return
  }
  try {
    const tts = await load()
    const spoken = await tts.generate(data.text, {
      voice: data.voice,
      speed: data.speed,
    })
    const samples = spoken.audio
    scope.postMessage(
      {
        kind: 'audio',
        id: data.id,
        samples,
        sampleRate: spoken.sampling_rate,
      },
      [samples.buffer as ArrayBuffer],
    )
  } catch {
    scope.postMessage({
      kind: 'error',
      id: data.id,
      message: 'That line could not be spoken.',
    })
  }
}
