// stores/helpers/chatCallSpeaker.ts
//
// The partner's voice on a Chat Friend call. Kokoro speaks in a worker on the
// caller's device; a reply is cut into sentences so the first one plays while
// the next is still being made. When Kokoro cannot run, the browser's own
// on-device voice reads the line instead. stop() is the barge-in: it silences
// the partner at once when the caller starts talking.
import { splitSentences } from '@/utils/chatFriendCall'
import type { CallVoiceReply, CallVoiceRequest } from './chatCallVoiceTypes'

export type CallSpeakerEngine = 'kokoro' | 'device'
export type CallSpeakerState = 'idle' | 'loading' | 'ready' | 'failed'

type Pending = {
  resolve: (audio: { samples: Float32Array; sampleRate: number }) => void
  reject: (error: Error) => void
}

export type CallSpeakerMouth = {
  beginTurn: (
    mode: 'cold' | 'warm',
    clock: 'webaudio' | 'device-estimate',
    requestedAt?: number,
  ) => void
  markAudible: (delayMs?: number) => void
  playSamples: (
    samples: Float32Array,
    sampleRate: number,
    position: () => number | null,
  ) => void
  startDevice: (text: string, rate: number) => void
  deviceBoundary: (charIndex: number) => void
  pause: () => void
  endTurn: () => void
}

export function createCallSpeaker(handlers: {
  onState: (state: CallSpeakerState, engine: CallSpeakerEngine) => void
  onProgress: (percent: number) => void
  onSpeaking: (speaking: boolean) => void
  mouth?: CallSpeakerMouth
}) {
  let worker: Worker | null = null
  let engine: CallSpeakerEngine = 'kokoro'
  let state: CallSpeakerState = 'idle'
  let ready: Promise<boolean> | null = null
  let context: AudioContext | null = null
  let source: AudioBufferSourceNode | null = null
  let nextId = 1
  let generation = 0
  let warm = false
  const pending = new Map<number, Pending>()

  function setState(next: CallSpeakerState) {
    state = next
    handlers.onState(state, engine)
  }

  function useDevice() {
    engine = 'device'
    setState(typeof speechSynthesis === 'undefined' ? 'failed' : 'ready')
  }

  function onReply(event: MessageEvent<CallVoiceReply>) {
    const reply = event.data
    if (reply.kind === 'progress') return handlers.onProgress(reply.percent)
    if (reply.kind === 'ready') return
    const waiting = pending.get(reply.id)
    if (!waiting) return
    pending.delete(reply.id)
    if (reply.kind === 'audio')
      waiting.resolve({ samples: reply.samples, sampleRate: reply.sampleRate })
    else waiting.reject(new Error(reply.message))
  }

  function prepare(preferDevice = false): Promise<boolean> {
    if (ready) return ready
    if (preferDevice || typeof Worker === 'undefined') {
      useDevice()
      ready = Promise.resolve(state === 'ready')
      return ready
    }
    setState('loading')
    ready = new Promise<boolean>((resolve) => {
      try {
        worker = new Worker(
          new URL('./chatCallVoice.worker.ts', import.meta.url),
          { type: 'module' },
        )
      } catch {
        useDevice()
        resolve(state === 'ready')
        return
      }
      const settle = (ok: boolean) => {
        clearTimeout(timer)
        if (!ok) {
          worker?.terminate()
          worker = null
          useDevice()
        } else setState('ready')
        resolve(state === 'ready')
      }
      const timer = setTimeout(() => settle(false), 120_000)
      worker.onmessage = (event: MessageEvent<CallVoiceReply>) => {
        if (event.data.kind === 'ready') settle(true)
        else if (event.data.kind === 'error' && event.data.id === 0)
          settle(false)
        else onReply(event)
      }
      worker.onerror = () => settle(false)
      worker.postMessage({ kind: 'load' } satisfies CallVoiceRequest)
    })
    return ready
  }

  function synthesize(text: string, voice: string, speed: number) {
    const id = nextId++
    return new Promise<{ samples: Float32Array; sampleRate: number }>(
      (resolve, reject) => {
        if (!worker) return reject(new Error('No voice worker.'))
        pending.set(id, { resolve, reject })
        worker.postMessage({
          kind: 'speak',
          id,
          text,
          voice,
          speed,
        } satisfies CallVoiceRequest)
      },
    )
  }

  function audioContext() {
    if (!context) context = new AudioContext()
    if (context.state === 'suspended') void context.resume()
    return context
  }

  function playSamples(
    samples: Float32Array,
    sampleRate: number,
    turn: number,
    audible: () => void,
  ): Promise<void> {
    return new Promise((resolve) => {
      if (turn !== generation) return resolve()
      const ctx = audioContext()
      const buffer = ctx.createBuffer(1, samples.length, sampleRate)
      buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0)
      const node = ctx.createBufferSource()
      node.buffer = buffer
      node.connect(ctx.destination)
      node.onended = () => {
        if (source === node) source = null
        if (turn === generation) handlers.mouth?.pause()
        resolve()
      }
      source = node
      const latency = ((ctx.outputLatency || 0) + (ctx.baseLatency || 0)) * 1000
      const startedAt = ctx.currentTime
      const durationMs = buffer.duration * 1000
      node.start()
      audible()
      handlers.mouth?.markAudible(latency)
      handlers.mouth?.playSamples(samples, sampleRate, () => {
        if (source !== node || turn !== generation) return null
        const position = (ctx.currentTime - startedAt) * 1000 - latency
        return position > durationMs ? null : position
      })
    })
  }

  function deviceVoice(): SpeechSynthesisVoice | null {
    const voices = speechSynthesis.getVoices()
    const lang = (navigator.language || 'en').slice(0, 2)
    return (
      voices.find((v) => v.localService && v.lang.startsWith(lang)) ??
      voices.find((v) => v.localService) ??
      null
    )
  }

  function speakDevice(
    line: string,
    turn: number,
    audible: () => void,
  ): Promise<void> {
    return new Promise((resolve) => {
      if (turn !== generation) return resolve()
      const utterance = new SpeechSynthesisUtterance(line)
      const voice = deviceVoice()
      if (voice) utterance.voice = voice
      const done = () => {
        if (turn === generation) handlers.mouth?.pause()
        resolve()
      }
      utterance.onstart = () => {
        if (turn !== generation) return
        audible()
        handlers.mouth?.startDevice(line, utterance.rate)
      }
      utterance.onboundary = (event) => {
        if (turn === generation && event.name === 'word')
          handlers.mouth?.deviceBoundary(event.charIndex)
      }
      utterance.onend = done
      utterance.onerror = done
      speechSynthesis.speak(utterance)
    })
  }

  async function speak(
    text: string,
    voice: string,
    speed = 1,
    onAudible?: () => void,
  ) {
    const turn = ++generation
    let announced = false
    const audible = () => {
      if (announced) return
      announced = true
      onAudible?.()
    }
    const sentences = splitSentences(text)
    if (!sentences.length) return
    const requestedAt = performance.now()
    await prepare()
    if (turn !== generation) return
    handlers.onSpeaking(true)
    handlers.mouth?.beginTurn(
      warm ? 'warm' : 'cold',
      engine === 'device' ? 'device-estimate' : 'webaudio',
      requestedAt,
    )
    warm = true
    try {
      if (engine === 'device') {
        for (const line of sentences) {
          if (turn !== generation) return
          await speakDevice(line, turn, audible)
        }
        return
      }
      let next = synthesize(sentences[0]!, voice, speed)
      for (let index = 0; index < sentences.length; index++) {
        const audio = await next.catch(() => null)
        if (index + 1 < sentences.length)
          next = synthesize(sentences[index + 1]!, voice, speed)
        if (turn !== generation) return
        if (audio)
          await playSamples(audio.samples, audio.sampleRate, turn, audible)
        else await speakDeviceIfAvailable(sentences[index]!, turn, audible)
      }
    } finally {
      if (turn === generation) {
        handlers.mouth?.endTurn()
        handlers.onSpeaking(false)
      }
    }
  }

  function speakDeviceIfAvailable(
    line: string,
    turn: number,
    audible: () => void,
  ) {
    if (typeof speechSynthesis === 'undefined') return Promise.resolve()
    return speakDevice(line, turn, audible)
  }

  function stop() {
    generation++
    try {
      source?.stop()
    } catch {
      source = null
    }
    source = null
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
    handlers.mouth?.endTurn()
    handlers.onSpeaking(false)
  }

  function unlock() {
    if (engine === 'kokoro') audioContext()
  }

  function dispose() {
    stop()
    for (const waiting of pending.values())
      waiting.reject(new Error('Call ended.'))
    pending.clear()
    worker?.terminate()
    worker = null
    ready = null
    warm = false
    void context?.close().catch(() => undefined)
    context = null
    setState('idle')
  }

  return {
    prepare,
    speak,
    stop,
    unlock,
    dispose,
    get engine() {
      return engine
    },
    get state() {
      return state
    },
  }
}

export type CallSpeaker = ReturnType<typeof createCallSpeaker>
