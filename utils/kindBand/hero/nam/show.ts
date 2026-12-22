// The night itself, scene after scene: the orchestra, what lands and when,
// what Sully says and what Herman thinks. The screen and the headset both hand
// it a body and a pair of hands, and draw what it tells them to.
import type { HeroLevel } from '../instruments'
import { beatTime, timeBeat } from '../tempo'
import type { StageClock } from '../stage-clock'
import { CUES, Protest, WARNING, spokenSeconds } from './friend'
import type { FriendLine } from './friend'
import { QUIET_BARS } from './music'
import { NightRun, placeAt, sumNight } from './night'
import type { Movement, NamPlace, Pose } from './night'
import type { Performance } from './recordings'
import type { Air, NamSynth } from './sound'
import {
  THOUGHTS,
  clearWord,
  extraWord,
  flinchWord,
  helpedWord,
  hitWord,
  quietWord,
} from './words'

export type PopTone = 'perfect' | 'good' | 'miss' | 'gold'
export type StrikeLook = 'perfect' | 'good' | 'roll' | 'stray'

export type NightHost = {
  synth: NamSynth
  clock: StageClock
  /** Gives a line its voice. Returns how long it will take, in seconds. */
  say(line: FriendLine): number
  hush(): void
  place(place: NamPlace): void
  glimpse(place: NamPlace): void
  blast(side: number, near: number): void
  flinch(): void
  struck(lane: number, look: StrikeLook): void
  pop(text: string, tone: PopTone, lane: number): void
  /** A new scene is beginning. */
  scene(movement: Movement): void
  /** The orchestra on record for this scene, if it is ready to play now. */
  recorded?(movement: Movement): Performance | null
}

const AIR: Record<NamPlace, Air> = {
  hall: {},
  quiet: { jungle: 0.2, under: 0.08 },
  treeline: { rain: 0.34, jungle: 0.08, under: 0.3 },
  marsh: { rain: 0.26, jungle: 0.15, rotor: 0.08 },
  village: { fire: 0.75, rotor: 0.22, under: 0.26 },
  dark: { rain: 0.2, under: 0.28 },
  finale: { fire: 0.3, rain: 0.16, rotor: 0.16 },
}
const SOUND_AHEAD = 0.25
const TAIL = 0.7
const LAST_TAIL = 5.5
const THOUGHT_SECONDS = 4.2

type Sound = { time: number; play: (at: number) => void }

export class NightShow {
  readonly runs: NightRun[] = []
  readonly level: HeroLevel
  readonly order: readonly Movement[]
  private readonly host: NightHost
  private index = -1
  /** Song time as the player hears it, smoothed for the eye. */
  time = 0
  /** Seconds since this scene began. */
  age = 0
  done = false
  caption: { text: string; age: number; loud: boolean } | null = null
  thought: { text: string; age: number } | null = null
  private captionEnds = 0
  private protest = new Protest()
  private sounds: Sound[] = []
  private place: NamPlace | null = null
  private glimpses = 0
  private blasts = 0
  private lines = 0
  private thoughts = 0
  private found = false
  private applauded = false
  private ringing = 0
  private cotton = 0
  private beatAt = 0
  private heartAt = 0
  private breathAt = 0
  private wasLow = false
  private strikes = 0
  private pops = 0
  /** Whether the orchestra on record is playing this scene. */
  recorded = false

  constructor(host: NightHost, level: HeroLevel, order: readonly Movement[]) {
    this.host = host
    this.level = level
    this.order = order
    this.next()
  }

  get night(): NightRun {
    return this.runs[this.index]!
  }
  get movement(): Movement {
    return this.night.movement
  }
  get beat(): number {
    return this.beatAt
  }
  get score(): number {
    let score = 0
    for (const { run } of this.runs) score += run.tally.score
    return score
  }
  get breathing(): boolean {
    return this.night.run.unleashed
  }
  get length(): number {
    const { song } = this.movement
    return beatTime(song.tempo, song.beats)
  }
  get result() {
    return sumNight(this.runs)
  }
  get energy(): number {
    let energy = 0.3
    for (const scene of this.movement.song.scenes)
      if (scene.beat <= this.beatAt) energy = scene.energy
    return energy
  }

  /** On to the next scene. False when there are none left. */
  private next(): boolean {
    const movement = this.order[this.index + 1]
    if (!movement) return false
    const before = this.runs[this.index]
    this.index++
    this.begin(movement, before ? Math.max(0.55, before.nerve) : 0.8)
    return true
  }
  /** Plays the scene he is in again from its first bar. */
  again() {
    const before = this.runs[this.index - 1]
    this.begin(this.movement, before ? Math.max(0.55, before.nerve) : 0.8)
  }

  private begin(movement: Movement, nerve: number) {
    const { host } = this
    host.hush()
    const night = new NightRun(movement, this.level)
    night.nerve = nerve
    this.runs[this.index] = night
    this.caption = null
    this.thought = null
    this.captionEnds = 0
    this.protest = new Protest()
    this.glimpses = 0
    this.blasts = 0
    this.lines = 0
    this.thoughts = 0
    this.found = false
    this.applauded = false
    this.ringing = 0
    this.age = 0
    let lead = this.index ? 2.6 : 4
    if (movement.id === 'quiet') {
      lead = 1.6
      for (const line of WARNING) lead += this.lineSeconds(line) + 0.25
    }
    const recorded = host.recorded?.(movement) ?? null
    this.recorded = !!recorded
    // The orchestra tunes before the first piece, so the house can wait for it.
    if (recorded && movement.id !== 'quiet')
      lead = Math.max(lead, recorded.leadIn + 0.3)
    this.sounds = this.soundsFor(night)
    host.synth.setHall(movement.id === 'debut' ? 'opera' : 'arena')
    host.clock.start(
      recorded
        ? {
            kind: 'performance',
            buffer: recorded.buffer,
            zero: recorded.zero,
            leadIn: recorded.leadIn,
            ends: this.length,
          }
        : { kind: 'song', song: movement.song, speed: 1, hushed: true },
      lead,
    )
    this.time = host.clock.heard
    this.beatAt = timeBeat(movement.song.tempo, this.time)
    this.goTo(placeAt(movement, 0))
    host.scene(movement)
    if (movement.id === 'debut' && !recorded)
      host.synth.crowd('applause', 0.8, 2.4)
  }

  /** Everything that has to be heard on the dot, in order. */
  private soundsFor(night: NightRun): Sound[] {
    const { synth } = this.host
    const { movement } = night
    const seconds = (beat: number) => beatTime(movement.song.tempo, beat)
    const sounds: Sound[] = []
    const written = movement.id === 'finale' ? 0.45 : 1
    for (const { beat, side, near } of movement.blasts)
      sounds.push({
        time: seconds(beat),
        play: (at) =>
          synth.once(
            near >= 0.45 ? 'near' : 'far',
            (0.35 + near * 0.5) * written,
            {
              pan: side * 0.8,
              rate: 0.92 + 0.16 * Math.abs(Math.sin(beat * 7.3)),
              at,
            },
          ),
      })
    for (const { move, time } of night.cues) {
      const from = move === 'left' ? 0.8 : move === 'right' ? -0.8 : 0.1
      if (move === 'under') {
        sounds.push({
          time: time - 1.5,
          play: (at) => synth.once('flare', 0.5, { pan: 0.4, at }),
        })
        continue
      }
      sounds.push(
        {
          time: time - 0.34,
          play: (at) => synth.once('shot', 0.42, { pan: from, at }),
        },
        {
          time: time + 0.1,
          play: (at) => synth.once('whiz', 0.7, { pan: from * 0.7, at }),
        },
      )
    }
    // Tuning first, then the applause, then a held breath.
    if (movement.id === 'debut' && this.recorded)
      sounds.push({
        time: -3.4,
        play: () => synth.crowd('applause', 0.8, 2.2),
      })
    if (movement.id === 'quiet')
      sounds.push({
        time: seconds(QUIET_BARS * 4) - 0.9,
        play: (at) => synth.once('flare', 0.6, { at }),
      })
    return sounds.sort((a, b) => a.time - b.time)
  }

  private lineSeconds(line: FriendLine) {
    return spokenSeconds(line.text, line.speed)
  }
  private say(line: FriendLine): number {
    const seconds = this.host.say(line)
    this.caption = { text: line.text, age: 0, loud: line.hush < 0.5 }
    this.captionEnds = seconds + 0.5
    return seconds
  }
  private goTo(place: NamPlace) {
    if (place === this.place) return
    this.place = place
    this.host.place(place)
    this.host.synth.setAir(AIR[place], place === 'hall' ? 0.5 : 1.4)
  }

  /** One frame. Call only while the audio clock is running. */
  tick(delta: number, pose: Pose) {
    const { host } = this
    const { synth, clock } = host
    clock.pump()
    this.age += delta
    // The audio clock steps; the picture glides after it.
    this.time += delta
    const off = clock.heard - this.time
    this.time += Math.abs(off) > 0.08 ? off : off * 0.12
    const { night, movement, time } = this
    this.beatAt = timeBeat(movement.song.tempo, time)
    const beat = this.beatAt
    const sounding = clock.time
    while (
      this.sounds.length &&
      this.sounds[0]!.time < sounding + SOUND_AHEAD
    ) {
      const sound = this.sounds.shift()!
      if (sound.time < sounding - 0.1) continue
      sound.play(synth.context.currentTime + Math.max(0, sound.time - sounding))
    }

    this.goTo(placeAt(movement, beat))
    const glimpse = movement.glimpses[this.glimpses]
    if (glimpse && beat >= glimpse.beat) {
      this.glimpses++
      host.glimpse(glimpse.place)
    }
    const blast = movement.blasts[this.blasts]
    if (blast && beat >= blast.beat) {
      this.blasts++
      host.blast(blast.side, blast.near)
      if (blast.near >= 0.8 && movement.id !== 'finale') this.ringing = 0.5
    }

    this.talk(delta, beat)
    const { missed, events } = night.tick(time, pose)
    if (missed.length && movement.id === 'quiet') this.protest.missed()
    for (const event of events) {
      if (event.kind === 'helped') {
        this.ting(event.lane, 0.8, 'good')
        host.pop(helpedWord(this.pops++), 'gold', event.lane)
      } else if (event.kind === 'clear')
        host.pop(clearWord(night.clears), 'gold', 1)
      else {
        host.flinch()
        host.pop(flinchWord(night.flinches), 'miss', 1)
        synth.once('ricochet', 0.5)
        synth.once('ringing', 0.35)
        this.ringing = 1
      }
    }
    this.body(delta, pose, night.nerve)

    const last = this.index === this.order.length - 1
    const over = time - this.length
    if (last && over > 0.4 && !this.applauded) {
      this.applauded = true
      synth.crowd('applause', 1.1, 7)
      if (movement.id === 'finale') synth.crowd('cheer', 0.9, 6)
    }
    if (over > (last ? LAST_TAIL : TAIL) && !this.next()) this.done = true
  }

  private talk(delta: number, beat: number) {
    const { movement } = this
    if (this.caption) {
      this.caption.age += delta
      if (this.caption.age > this.captionEnds) this.caption = null
    }
    if (this.thought && (this.thought.age += delta) > THOUGHT_SECONDS)
      this.thought = null
    const thought = THOUGHTS[movement.id]?.[this.thoughts]
    if (thought && beat >= thought.beat) {
      this.thoughts++
      this.thought = { text: thought.text, age: 0 }
    }
    if (movement.id === 'quiet') {
      if (beat >= QUIET_BARS * 4) {
        if (this.found) return
        this.found = true
        this.say(this.protest.found())
      } else if (this.age > 0.8 && beat < QUIET_BARS * 4 - 3) {
        const line = this.protest.next(this.age, (l) => this.say(l))
        // next() has already said it, to learn how long it takes.
        if (line) this.thought = null
      }
      return
    }
    const cue = CUES[movement.id]?.[this.lines]
    if (cue && beat >= cue.beat) {
      this.lines++
      this.say(cue.line)
    }
  }

  private body(delta: number, pose: Pose, nerve: number) {
    const { synth } = this.host
    const wet = this.place === 'marsh'
    if (pose.low !== this.wasLow) {
      this.wasLow = pose.low
      if (wet) synth.once(pose.low ? 'splash' : 'drip', 0.7)
    }
    this.ringing = Math.max(0, this.ringing - delta * 0.55)
    const cotton = wet && pose.low ? 0.9 : this.ringing * 0.85
    if (Math.abs(cotton - this.cotton) > 0.015) {
      this.cotton = cotton
      synth.setCotton(cotton)
    }
    if (nerve < 0.42 && this.age > this.heartAt) {
      synth.once('heart', 0.75 * (1 - nerve / 0.6))
      this.heartAt = this.age + 0.62 + nerve * 0.6
    } else if (this.heartAt - this.age > 2) this.heartAt = 0
    if (this.breathing && this.age > this.breathAt) {
      synth.once('breath', 0.6)
      this.breathAt = this.age + 5
    } else if (this.breathAt - this.age > 6) this.breathAt = 0
  }

  private ting(lane: number, velocity: number, look: StrikeLook) {
    const { synth } = this.host
    synth.strike('triangle', lane, velocity)
    if (this.place === 'dark' && look !== 'stray')
      synth.once('shot', 0.24, { pan: (lane - 1) * 0.3, rate: 1.12 })
    this.host.struck(lane, look)
  }

  /** `at` is when the hand landed, in song time. */
  strike(lane: number, at = this.time) {
    const { night, host } = this
    if (this.done || this.age < 0.3) return
    const { lanes } = night.chart
    const played = lanes.length === 1 ? lanes[0]! : lane
    if (!lanes.includes(played)) return
    const outcome = night.strike(played, at)
    const quiet = this.place === 'quiet'
    this.strikes++
    if (quiet) this.protest.struck()
    switch (outcome.kind) {
      case 'extra':
        this.ting(played, 0.75, 'roll')
        if (this.strikes % 3 === 0)
          host.pop(extraWord(this.pops++), 'good', played)
        return
      case 'roll':
        return this.ting(played, 0.78, 'roll')
      case 'stray':
        this.ting(played, 0.75, 'stray')
        return host.pop(quiet ? quietWord(6) : 'Unwritten', 'miss', played)
      case 'hit': {
        const perfect = outcome.judgement === 'perfect'
        this.ting(played, quiet ? 1.15 : 1, perfect ? 'perfect' : 'good')
        host.pop(
          outcome.goldenDone
            ? 'Golden!'
            : quiet
              ? quietWord(this.pops++)
              : perfect
                ? hitWord(this.place ?? 'hall', this.pops++)
                : 'Good',
          outcome.goldenDone ? 'gold' : perfect ? 'perfect' : 'good',
          played,
        )
      }
    }
  }
  breathe(): boolean {
    if (this.done || !this.night.breathe()) return false
    this.breathAt = 0
    return true
  }
  stop() {
    const { synth, clock } = this.host
    this.host.hush()
    clock.stop()
    synth.stopAir()
    synth.setCotton(0)
  }
}
