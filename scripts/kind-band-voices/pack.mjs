// Gathers what render.mjs made into the files the game plays, their list, and
// the record of where each came from. tsx pack.mjs <work folder>
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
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

// A take that was not made again stays as it is.
const recordFile = join(import.meta.dirname, 'record.json')
const before = new Map(
  JSON.parse(readFileSync(recordFile, 'utf8')).takes.map((take) => [
    `${take.id}-${take.take}`,
    take,
  ]),
)
mkdirSync(shelf, { recursive: true })
const lines = []
const record = []
for (const [id, readings] of Object.entries(READINGS)) {
  const own = readings.map((_, i) => {
    const name = `${id}-${'ab'[i]}`
    const take = takes.get(name) ?? before.get(name)
    if (!take) throw new Error(`${id} has no take ${i}`)
    return take
  })
  const kept = own.map((take) => {
    if (!takes.has(`${id}-${take.take}`)) {
      record.push(take)
      const { size } = statSync(join(shelf, '..', take.file))
      return { file: take.file, bytes: size, seconds: +take.seconds.toFixed(2) }
    }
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
  lines.push({ id, who: own[0].who ?? own[0].speaker, takes: kept })
}
const listed = new Set(record.map(({ file }) => file.split('/').at(-1)))
for (const file of readdirSync(shelf))
  if (!listed.has(file)) rmSync(join(shelf, file))
writeFileSync(
  join(root, 'utils/kindBand/hero/nam/voice-pack.ts'),
  `// Written by scripts/kind-band-voices/pack.mjs in Kind Robots.\nimport type { VoicedLine } from './voices'\n\nexport const NAM_VOICES: readonly VoicedLine[] = ${JSON.stringify(lines, null, 2)}\n`,
)
writeFileSync(
  recordFile,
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
