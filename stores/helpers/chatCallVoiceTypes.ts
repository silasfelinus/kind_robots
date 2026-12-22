// stores/helpers/chatCallVoiceTypes.ts
//
// Messages between the call speaker and its Kokoro worker. The Kokoro build
// is pinned and loaded from jsDelivr only when someone places a call, so it
// adds nothing to the site bundle; the model weights come from Hugging Face.

export const KOKORO_MODULE_URL =
  'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js'
export const KOKORO_MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX'

export type CallVoiceRequest =
  /** `small` asks for the compact model, wherever it runs. */
  | { kind: 'load'; small?: boolean }
  | { kind: 'speak'; id: number; text: string; voice: string; speed: number }

export type CallVoiceReply =
  | { kind: 'ready' }
  | { kind: 'progress'; percent: number }
  | { kind: 'audio'; id: number; samples: Float32Array; sampleRate: number }
  | { kind: 'error'; id: number; message: string }
