// Gives the night its voices: the recordings first, this device's own voice
// for a line whose recording is missing, and the captions either way.
import { spokenSeconds } from '../hero/nam/friend'
import type { FriendLine } from '../hero/nam/friend'
import type { SoundFetcher } from '../hero/nam/recordings'
import type { NamSynth } from '../hero/nam/sound'
import {
  NightVoices,
  VOICE_LEVEL,
  VOICE_RATE,
  speakerOf,
  speakerPan,
} from '../hero/nam/voices'
import type { Speaker } from '../hero/nam/voices'
import type { VoiceChoice } from './ui'

/** What a device's voice can do to tell three people apart. */
const PITCH: Record<Speaker, number> = {
  sully: 0.85,
  herman: 0.7,
  announcer: 0.5,
}

export class NamVoice {
  choice: VoiceChoice = 'captions'
  /** For the device's own voice, which does not pass through the mixer. */
  loudness = 1
  private readonly synth: NamSynth
  private readonly pack: NightVoices

  constructor(synth: NamSynth, load: SoundFetcher) {
    this.synth = synth
    this.pack = new NightVoices(load)
  }

  /** Starts fetching the recordings for this visit, if they are wanted. */
  prepare(choice: VoiceChoice, visit?: number) {
    this.choice = choice
    if (choice === 'full') void this.pack.prepare(visit)
  }

  /** Says it, and returns how long that will take. */
  say(line: FriendLine): number {
    const seconds = spokenSeconds(line.text, line.speed)
    if (this.choice === 'captions') return seconds
    const take = this.choice === 'full' ? this.pack.find(line.id) : null
    if (take)
      return this.synth.speak(
        take,
        VOICE_RATE,
        line.level * VOICE_LEVEL,
        speakerPan(speakerOf(line.id)),
      )
    this.device(line)
    return seconds
  }
  private device(line: FriendLine) {
    if (typeof speechSynthesis === 'undefined') return
    const voices = speechSynthesis
      .getVoices()
      .filter((voice) => voice.localService && voice.lang.startsWith('en'))
    if (!voices.length) return
    speechSynthesis.cancel()
    const words = new SpeechSynthesisUtterance(line.text)
    words.voice = voices.find((voice) => voice.lang === 'en-US') ?? voices[0]!
    words.volume = Math.min(
      1,
      line.level * (1 - 0.45 * line.hush) * this.loudness,
    )
    words.rate = line.speed * 1.05
    words.pitch = PITCH[speakerOf(line.id)]
    this.synth.duckMusic(true)
    words.onend = words.onerror = () => this.synth.duckMusic(false)
    speechSynthesis.speak(words)
  }
  hush() {
    this.synth.hush()
    if (typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking) {
      speechSynthesis.cancel()
      this.synth.duckMusic(false)
    }
  }
  dispose() {
    this.hush()
    this.pack.dispose()
  }
}
