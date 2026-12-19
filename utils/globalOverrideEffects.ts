import type { PersonalSettings } from '@/utils/globalOverride'

export const REDUCE_MOTION_CLASS = 'kr-override-reduce-motion'
export const PAUSE_FX_CLASS = 'kr-override-pause-fx'

const gates = new Set<GainNode>()
const gateByDestination = new WeakMap<AudioDestinationNode, GainNode>()
const playedMedia = new Set<WeakRef<HTMLMediaElement>>()
const mutedByOverride = new Set<HTMLMediaElement>()
let installed = false
let silenced = false

function gateFor(
  destination: AudioDestinationNode,
  connect: AudioNode['connect'],
): GainNode | null {
  const context = destination.context
  if (typeof AudioContext === 'undefined' || !(context instanceof AudioContext))
    return null
  const existing = gateByDestination.get(destination)
  if (existing) return existing
  try {
    const gate = context.createGain()
    gate.gain.value = silenced ? 0 : 1
    Reflect.apply(connect, gate, [destination])
    gateByDestination.set(destination, gate)
    gates.add(gate)
    return gate
  } catch {
    return null
  }
}

function silenceMedia(element: HTMLMediaElement) {
  if (element.muted) return
  element.muted = true
  mutedByOverride.add(element)
}

export function installOverrideAudioGate() {
  if (installed || typeof window === 'undefined') return
  installed = true
  if (typeof HTMLMediaElement !== 'undefined') {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      playedMedia.add(new WeakRef(this))
      if (silenced) silenceMedia(this)
      return play.call(this)
    }
  }
  if (
    typeof AudioNode === 'undefined' ||
    typeof AudioDestinationNode === 'undefined'
  )
    return
  const connect = AudioNode.prototype.connect
  const disconnect = AudioNode.prototype.disconnect
  AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
    const [target] = args
    if (target instanceof AudioDestinationNode) {
      const gate = gateFor(target, connect)
      if (gate && gate !== this) {
        Reflect.apply(connect, this, [gate, ...args.slice(1)])
        return target
      }
    }
    return Reflect.apply(connect, this, args)
  } as AudioNode['connect']
  AudioNode.prototype.disconnect = function (
    this: AudioNode,
    ...args: unknown[]
  ) {
    const [target] = args
    if (target instanceof AudioDestinationNode) {
      const gate = gateByDestination.get(target)
      if (gate && gate !== this) {
        try {
          return Reflect.apply(disconnect, this, [gate, ...args.slice(1)])
        } catch {
          return Reflect.apply(disconnect, this, args)
        }
      }
    }
    return Reflect.apply(disconnect, this, args)
  } as AudioNode['disconnect']
}

function setSilenced(on: boolean) {
  if (silenced === on) return
  silenced = on
  for (const gate of gates) gate.gain.value = on ? 0 : 1
  if (on) {
    document
      .querySelectorAll<HTMLMediaElement>('audio, video')
      .forEach(silenceMedia)
    for (const ref of playedMedia) {
      const element = ref.deref()
      if (element) silenceMedia(element)
      else playedMedia.delete(ref)
    }
    return
  }
  for (const element of mutedByOverride) element.muted = false
  mutedByOverride.clear()
}

export function applyOverrideEffects(imposed: PersonalSettings) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle(REDUCE_MOTION_CLASS, imposed.reduceMotion)
  root.classList.toggle(PAUSE_FX_CLASS, imposed.pauseScreenEffects)
  setSilenced(imposed.muteAudio)
}
