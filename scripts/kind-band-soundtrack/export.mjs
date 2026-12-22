// Writes the score of every act, in seconds, for render.py to perform.
import { mkdirSync, writeFileSync } from 'node:fs'
import { NAM_SONGS } from '../../utils/kindBand/hero/nam/music.ts'
import { scoreOf } from '../../utils/kindBand/hero/nam/recordings.ts'
import { DRUM_SAMPLES } from '../../utils/kindBand/hero/samples.ts'
import { beatTime } from '../../utils/kindBand/hero/tempo.ts'

const [out] = process.argv.slice(2)
if (!out) throw new Error('Usage: npx tsx export.mjs <folder>')
mkdirSync(out, { recursive: true })
const songs = NAM_SONGS.map((song) => {
  const time = (beat) => beatTime(song.tempo, beat)
  return {
    id: song.id,
    score: scoreOf(song),
    seconds: time(song.beats),
    events: song.events.map((event) => ({
      ...event,
      t: time(event.beat),
      d: time(event.beat + event.length) - time(event.beat),
    })),
    strikes: song.strikes.map((strike) => ({
      ...strike,
      t: time(strike.beat),
    })),
  }
})
writeFileSync(`${out}/songs.json`, JSON.stringify(songs))
writeFileSync(
  `${out}/cannon.f32`,
  Buffer.from(DRUM_SAMPLES.cannon(44100).buffer),
)
