// Gathers what render.mjs made into the files the game plays, their list, and
// the record of where each came from. tsx pack.mjs <work folder>
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { CAST, READINGS } from './direction.mjs'

const work = resolve(process.argv[2])
const root = resolve(import.meta.dirname, '../..')
const shelf = join(root, 'public/kind-band/nam/voices')
const takes = new Map()
for (const name of readdirSync(work).filter((file) =>
  /^report-.*\.json$/.test(file),
))
  for (const take of JSON.parse(readFileSync(join(work, name), 'utf8')))
    takes.set(`${take.id}-${take.take}`, take)

rmSync(shelf, { recursive: true, force: true })
mkdirSync(shelf, { recursive: true })
const lines = []
const record = []
for (const [id, readings] of Object.entries(READINGS)) {
  const own = readings.map((_, i) => {
    const take = takes.get(`${id}-${'ab'[i]}`)
    if (!take) throw new Error(`${id} has no take ${i}`)
    return take
  })
  const kept = own.map((take) => {
    const file = `voices/${id}-${take.take}-${take.sha256.slice(0, 8)}.mp3`
    copyFileSync(join(work, 'mp3', take.file), join(shelf, '..', file))
    record.push({
      id,
      speaker: take.who,
      take: take.take,
      file,
      seconds: take.seconds,
      lufs: take.lufs,
      peakDb: take.peak,
      sha256: take.sha256,
      words: take.text,
      heard: take.heard,
    })
    return { file, bytes: take.bytes, seconds: +take.seconds.toFixed(2) }
  })
  lines.push({ id, who: own[0].who, takes: kept })
}
writeFileSync(
  join(root, 'utils/kindBand/hero/nam/voice-pack.ts'),
  `// Written by scripts/kind-band-voices/pack.mjs in Kind Robots.\nimport type { VoicedLine } from './voices'\n\nexport const NAM_VOICES: readonly VoicedLine[] = ${JSON.stringify(lines, null, 2)}\n`,
)
writeFileSync(
  join(import.meta.dirname, 'record.json'),
  `${JSON.stringify({ model: 'Kokoro-82M v1.0 (hexgrad), ONNX fp32, Apache 2.0', voices: CAST, rights: 'Synthesized for Kind Robots; no person was recorded or imitated.', takes: record }, null, 2)}\n`,
)
console.log(
  lines.length,
  'lines,',
  record.length,
  'takes,',
  Math.round(record.reduce((n, t) => n + t.seconds, 0)),
  'seconds',
)
