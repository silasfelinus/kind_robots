// stores/helpers/portableSpeechTypes.ts
//
// Messages between the portable recognizer and its Whisper worker.

export type PortableSpeechRequest =
  | { kind: 'load'; model: string }
  | { kind: 'transcribe'; id: number; model: string; samples: Float32Array }

export type PortableSpeechReply =
  | { kind: 'ready' }
  | { kind: 'progress'; percent: number }
  | { kind: 'text'; id: number; text: string; ms: number }
  | { kind: 'error'; id: number; message: string }
