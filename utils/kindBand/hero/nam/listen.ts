// Whether the player's own room is quiet, while Herman has to be. Off unless it
// is asked for. All that is ever taken from the microphone is how loud a few
// bands of it are at this moment: nothing is recorded, kept or sent.
//
// The orchestra, Sully and the taps of the player's own hands all reach the
// microphone too. So the game listens to itself as well, learns how much of
// that comes back through this room, and only counts what is left over.

/** Where each band ends, in hertz: a voice lives in these. */
const EDGES = [140, 220, 330, 480, 700, 1000, 1450, 2100, 3000, 4300, 6200]
export const BANDS = EDGES.length - 1

const toDb = (power: number) => 10 * Math.log10(power + 1e-12)
const toPower = (db: number) => 10 ** (db / 10)
const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))

/** Adds a spectrum in decibels up into the bands, as power. */
export function bandsOf(
  spectrum: Float32Array,
  rate: number,
  into: Float64Array,
): Float64Array {
  const width = rate / 2 / spectrum.length
  for (let band = 0; band < BANDS; band++) {
    const from = Math.max(1, Math.round(EDGES[band]! / width))
    const to = Math.max(from + 1, Math.round(EDGES[band + 1]! / width))
    let power = 0
    for (let i = from; i < to; i++) {
      const db = spectrum[i]!
      if (db > -200) power += toPower(db)
    }
    into[band] = power
  }
  return into
}

/** A room is never taken to be quieter than this: a silent line is no measure. */
const QUIETEST = -78
/** Seconds of the game's own sound to learn from before anything counts. */
const LEARNS = 3
/** An echo of the game may still be about this long after it. */
const RINGS = 0.14
/** How far above its own floor, and above the game, a noise has to be. */
const OVER_FLOOR = 9
const OVER_GAME = 8
/** What the loudest counts as: a raised voice across a table. */
const FULL = 22
/** A noise has to last. A knock does not. */
const LASTS = 0.1
/** What a hand on the glass, a key or a controller may sound like, either side of the ting. */
const TAP_BEFORE = 0.1
const TAP_AFTER = 0.24

export class RoomEar {
  private readonly floor = new Float64Array(BANDS).fill(-40)
  /** How much of the game comes back into the microphone, in decibels. */
  private readonly back = new Float64Array(BANDS).fill(6)
  private readonly ringing = new Float64Array(BANDS)
  private learnt = 0
  private now = 0
  private lasted = 0
  private touchedAt = Number.NEGATIVE_INFINITY
  /** Held back a moment, in case a hand turns out to have made it. */
  private waiting: { at: number; seconds: number; loud: number }[] = []

  /** Whether it knows this room well enough to say anything about it. */
  get ready() {
    return this.learnt >= LEARNS
  }
  /** The player has just struck, tapped or pressed something. */
  touched() {
    this.touchedAt = this.now
    this.lasted = 0
    this.waiting = this.waiting.filter(({ at }) => at < this.now - TAP_BEFORE)
  }

  /** One look at both, as power in each band. Returns 0 to 1, and 0 means quiet. */
  hear(
    room: ArrayLike<number>,
    game: ArrayLike<number>,
    seconds: number,
  ): number {
    this.now += seconds
    const decay = Math.exp(-seconds / RINGS)
    const quick = this.ready ? 5 : 40
    let left = 0
    let still = 0
    let bands = 0
    let playing = false
    for (let band = 0; band < BANDS; band++) {
      const heard = toDb(room[band]!)
      const ringing = Math.max(game[band]!, this.ringing[band]! * decay)
      this.ringing[band] = ringing
      const played = toDb(ringing)
      // The floor falls at once to any quiet moment, and rises only slowly.
      const floor = this.floor[band]!
      this.floor[band] = Math.max(
        QUIETEST,
        heard < floor
          ? floor + (heard - floor) * Math.min(1, seconds * 12)
          : floor + Math.min(heard - floor, seconds * 0.8),
      )
      const own = toPower(this.floor[band]!)
      if (played > -75) {
        playing = true
        const back = this.back[band]!
        const above = room[band]! - own * 2
        if (above < own) {
          // Nothing to be heard over the room itself: it is at most this.
          const most = toDb(own * 2) - played
          if (most < back)
            this.back[band] = back + (most - back) * Math.min(1, seconds * 6)
        } else {
          // Settles where nine looks in ten come out below it.
          const gap = toDb(above) - played
          const step = gap > back ? 0.9 : -0.1
          // A voice in the room is not the game: once it is known, nothing
          // far above it teaches it anything.
          if (!this.ready || gap < back + 12)
            this.back[band] = clamp(back + step * quick * seconds, -90, 30)
        }
      }
      const expected =
        own * toPower(OVER_FLOOR) +
        ringing * toPower(this.back[band]! + OVER_GAME)
      still += own
      if (room[band]! > expected) {
        left += room[band]! - expected
        bands++
      }
    }
    if (playing) this.learnt += seconds
    const over = bands > 1 ? toDb(left) - toDb(still) - OVER_FLOOR : 0
    const loud = this.ready ? clamp(over / FULL, 0, 1) : 0
    const tapped = this.now - this.touchedAt < TAP_AFTER
    // Between two words there is a little silence, and it is still one noise.
    this.lasted = tapped
      ? 0
      : loud > 0
        ? Math.min(LASTS * 3, this.lasted + seconds)
        : Math.max(0, this.lasted - seconds * 0.7)
    this.waiting.push({
      at: this.now,
      seconds,
      loud: this.lasted >= LASTS ? loud : 0,
    })
    // What was heard a moment ago, now that no hand has claimed it.
    let sum = 0
    let span = 0
    while (this.waiting[0] && this.waiting[0].at <= this.now - TAP_BEFORE) {
      const one = this.waiting.shift()!
      sum += one.loud * one.seconds
      span += one.seconds
    }
    return span ? sum / span : 0
  }
}

/** The microphone itself, from the moment it is allowed to the moment it is let go. */
export class RoomMic {
  private stream: MediaStream | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private room: AnalyserNode | null = null
  private game: AnalyserNode | null = null
  private ear = new RoomEar()
  private spectrum = new Float32Array(0)
  private readonly roomBands = new Float64Array(BANDS)
  private readonly gameBands = new Float64Array(BANDS)
  private asking: Promise<boolean> | null = null
  private closed = false

  static get available() {
    return (
      typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
    )
  }
  get live() {
    return this.stream !== null
  }

  /**
   * Asks for the microphone, which the browser puts to the player itself. False
   * if there is none or the answer is no. `output` is everything the game plays.
   */
  open(context: AudioContext, output: AudioNode): Promise<boolean> {
    if (this.stream) return Promise.resolve(true)
    this.closed = false
    this.asking ??= this.ask(context, output).finally(() => {
      this.asking = null
    })
    return this.asking
  }
  private async ask(context: AudioContext, output: AudioNode) {
    if (!RoomMic.available) return false
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          // Both would hide the very thing being listened for.
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
      if (this.closed) {
        for (const track of stream.getTracks()) track.stop()
        return false
      }
      this.stream = stream
      const analyser = () => {
        const node = context.createAnalyser()
        node.fftSize = 2048
        node.smoothingTimeConstant = 0
        return node
      }
      this.source = context.createMediaStreamSource(stream)
      this.room = analyser()
      this.source.connect(this.room)
      this.game = analyser()
      output.connect(this.game)
      this.spectrum = new Float32Array(this.room.frequencyBinCount)
      this.ear = new RoomEar()
      return true
    } catch {
      this.close()
      return false
    }
  }
  /** How loud the room is now, 0 to 1; null while there is nothing to hear it with. */
  hear(seconds: number): number | null {
    const { room, game, spectrum } = this
    if (!room || !game) return null
    if (!this.stream?.getTracks().some((track) => track.readyState === 'live'))
      return null
    const rate = room.context.sampleRate
    room.getFloatFrequencyData(spectrum as Float32Array<ArrayBuffer>)
    bandsOf(spectrum, rate, this.roomBands)
    game.getFloatFrequencyData(spectrum as Float32Array<ArrayBuffer>)
    bandsOf(spectrum, rate, this.gameBands)
    return this.ear.hear(this.roomBands, this.gameBands, seconds)
  }
  touched() {
    this.ear.touched()
  }
  /** Lets go of it, so that the browser shows it as off. */
  close() {
    this.closed = true
    for (const track of this.stream?.getTracks() ?? []) track.stop()
    this.source?.disconnect()
    this.game?.disconnect()
    this.stream = null
    this.source = null
    this.room = null
    this.game = null
  }
}
