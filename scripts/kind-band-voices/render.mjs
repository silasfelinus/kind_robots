// Records the Nam Edition voice pack: speaks each reading, takes the voice out
// of a whisper, puts it in its room, levels it, writes an MP3 and listens back.
// See README.md. tsx render.mjs <script.md> <work folder> <model folder> [line ids]
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { KokoroTTS } from 'kokoro-js'
import { Tensor, env, pipeline } from '@huggingface/transformers'
import { whisper } from '../../utils/kindBand/hero/nam/sounds'
import { CAST, READINGS } from './direction.mjs'

const [scriptPath, outPath, modelPath, only = ''] = process.argv.slice(2)
/** The words, who says them and how quietly, from the script's own tables. */
const script = readFileSync(scriptPath, 'utf8')
  .split('\n')
  .flatMap((row) => {
    const cells = /^\| `([\w-]+)` \| (\w+) \| .*? \| (.*?) \| ([\d.]+) \|/.exec(
      row,
    )
    return cells
      ? [
          {
            id: cells[1],
            who: cells[2].toLowerCase(),
            text: cells[3],
            hush: Number(cells[4]),
          },
        ]
      : []
  })
const out = resolve(outPath)
/** Dry takes made from a person's recordings by human.py, used where there are any. */
const human = process.env.HUMAN ? resolve(process.env.HUMAN) : null
for (const dir of ['mp3', 'dry', 'work'])
  mkdirSync(join(out, dir), { recursive: true })
env.localModelPath = resolve(modelPath)
env.allowRemoteModels = false
const RATE = 24000
const TARGET = -18
const PEAK = -1.5
const VOICES = resolve(
  createRequire(import.meta.url).resolve('kokoro-js'),
  '../../voices',
)

const tts = await KokoroTTS.from_pretrained(
  'onnx-community/Kokoro-82M-v1.0-ONNX',
  {
    dtype: 'fp32',
    device: 'cpu',
    session_options: { intraOpNumThreads: 1, interOpNumThreads: 1 },
  },
)
const ear = await pipeline(
  'automatic-speech-recognition',
  'onnx-community/whisper-small.en',
  {
    dtype: 'q8',
    device: 'cpu',
    session_options: { intraOpNumThreads: 1, interOpNumThreads: 1 },
  },
)

const styles = new Map()
function style(blend) {
  const key = JSON.stringify(blend)
  let made = styles.get(key)
  if (made) return made
  for (const [name, share] of Object.entries(blend)) {
    const raw = readFileSync(join(VOICES, `${name}.bin`))
    const data = new Float32Array(
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    )
    made ??= new Float32Array(data.length)
    for (let i = 0; i < data.length; i++) made[i] += data[i] * share
  }
  styles.set(key, made)
  return made
}
/** The library's own phonemes, taken before it speaks them. */
async function sounds(text) {
  const keep = tts.tokenizer
  let heard = ''
  tts.tokenizer = (value) => {
    heard = value
    throw new Error('enough')
  }
  try {
    await tts.generate(text, { voice: 'am_fenrir' })
  } catch {
    /* it has what it came for */
  }
  tts.tokenizer = keep
  return heard
}
async function phonemes(part) {
  const pieces = part.split('*')
  const said = []
  for (const piece of pieces)
    said.push(piece.trim() ? (await sounds(piece.trim())).trim() : '')
  return said
    .map((piece, i) => {
      if (i % 2)
        return piece.includes('ˈ')
          ? piece
          : piece.includes('ˌ')
            ? piece.replace('ˌ', 'ˈ')
            : 'ˈ' + piece
      const words = piece.split(' ')
      if (i + 1 < said.length && words.length > 1)
        words[words.length - 1] = words.at(-1).replaceAll('ˈ', 'ˌ')
      if (i && words.length > 1) words[0] = words[0].replaceAll('ˈ', 'ˌ')
      return words.join(' ')
    })
    .filter(Boolean)
    .join(' ')
    .replace(/ ([.,!?;:])/g, '$1')
}
async function speak(ph, blend, speed) {
  const { input_ids } = tts.tokenizer(ph, { truncation: true })
  const n = Math.min(Math.max(input_ids.dims.at(-1) - 2, 0), 509)
  const { waveform } = await tts.model({
    input_ids,
    style: new Tensor(
      'float32',
      style(blend).slice(n * 256, n * 256 + 256),
      [1, 256],
    ),
    speed: new Tensor('float32', [speed], [1]),
  })
  return waveform.data
}

const top = (x) => {
  let p = 0
  for (const v of x) p = Math.max(p, Math.abs(v))
  return p
}
function envelope(x, hop = 120) {
  const list = new Float32Array(Math.floor(x.length / hop))
  for (let i = 0; i < list.length; i++) {
    let sum = 0
    for (let k = 0; k < hop * 2; k++) sum += (x[i * hop + k] ?? 0) ** 2
    list[i] = Math.sqrt(sum / (hop * 2))
  }
  return list
}
function trim(x, pad = 0.02) {
  const loud = envelope(x),
    floor = Math.max(...loud) * 0.02
  let a = 0,
    b = loud.length - 1
  while (a < b && loud[a] < floor) a++
  while (b > a && loud[b] < floor) b--
  // An h or an s begins well before it is loud.
  const from = Math.max(0, a * 120 - RATE * (pad + 0.05)),
    to = Math.min(x.length, (b + 2) * 120 + RATE * pad * 2)
  const kept = x.slice(from, to),
    edge = Math.round(RATE * 0.006)
  for (let i = 0; i < edge && i < kept.length; i++) {
    kept[i] *= i / edge
    kept[kept.length - 1 - i] *= i / edge
  }
  return kept
}
const rest = (seconds) => new Float32Array(Math.round(RATE * seconds))
function join_(list) {
  const all = new Float32Array(list.reduce((n, x) => n + x.length, 0))
  let at = 0
  for (const x of list) {
    all.set(x, at)
    at += x.length
  }
  return all
}
/** One breath: the whole line spoken at once, its own gaps set to the rests asked for. */
async function whole(parts, rests, blend, speed) {
  const ph = []
  for (const part of parts) {
    const p = await phonemes(part)
    ph.push(/[.,!?;:…]$/.test(p) || part === parts.at(-1) ? p : p + ',')
  }
  const x = trim(await speak(ph.join(' '), blend, speed))
  if (!rests.length) return x
  const loud = envelope(x),
    floor = Math.max(...loud) * 0.035
  const gaps = []
  for (let i = 0, from = -1; i <= loud.length; i++) {
    const quiet = i < loud.length && loud[i] < floor
    if (quiet && from < 0) from = i
    if (!quiet && from >= 0) {
      if (i - from >= 9) gaps.push({ a: from, b: i })
      from = -1
    }
  }
  const total = ph.join(' ').length
  let seen = 0
  const cuts = []
  for (let i = 0; i < rests.length; i++) {
    seen += ph[i].length + 1
    const want = (seen / total) * loud.length
    const near = gaps.filter(
      (g) =>
        Math.abs((g.a + g.b) / 2 - want) < loud.length * 0.17 &&
        g.a > (cuts.at(-1)?.b ?? 0),
    )
    const best = near.sort((p, q) => q.b - q.a - (p.b - p.a))[0]
    if (!best) return null
    cuts.push(best)
  }
  const pieces = []
  let at = 0
  cuts.forEach((g, i) => {
    pieces.push(
      trim(x.slice(at, Math.round((g.a + (g.b - g.a) * 0.6) * 120)), 0.01),
      rest(rests[i]),
    )
    at = Math.round((g.a + (g.b - g.a) * 0.6) * 120)
  })
  pieces.push(trim(x.slice(at), 0.01))
  return join_(pieces)
}
async function apart(parts, rests, blend, speed) {
  const pieces = []
  for (let i = 0; i < parts.length; i++) {
    const x = trim(await speak(await phonemes(parts[i]), blend, speed), 0.01),
      gain = 0.8 / top(x)
    pieces.push(x.map((v) => v * gain))
    if (rests[i] !== undefined) pieces.push(rest(rests[i]))
  }
  return join_(pieces)
}

const run = (args, input) =>
  execFileSync(
    'ffmpeg',
    ['-hide_banner', '-loglevel', 'error', '-y', ...args],
    { input, maxBuffer: 1 << 28 },
  )
const bytes = (x) => new Uint8Array(x.buffer, x.byteOffset, x.byteLength)
const floats = (b) =>
  new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
const PIPE = ['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0']
function treat(x, filters) {
  return filters
    ? floats(
        run(
          [
            ...PIPE,
            '-af',
            filters,
            '-f',
            'f32le',
            '-ar',
            String(RATE),
            '-ac',
            '1',
            'pipe:1',
          ],
          bytes(x),
        ),
      )
    : x
}
function loudness(x) {
  // Short lines are measured round and round: the meter needs some time to look at.
  const times = Math.max(1, Math.ceil((RATE * 1.5) / x.length))
  const text = execFileSync(
    'bash',
    [
      '-c',
      `ffmpeg -hide_banner -f f32le -ar ${RATE} -ac 1 -i pipe:0 -af ebur128=peak=true -f null - 2>&1 | tail -14`,
    ],
    {
      input: bytes(join_(Array.from({ length: times }, () => x))),
      maxBuffer: 1 << 28,
    },
  ).toString()
  return {
    lufs: Number(/I:\s+(-?[\d.]+) LUFS/.exec(text)?.[1]),
    peak: Number(/Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(text)?.[1]),
  }
}
function fft(re, im, back) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const step = ((back ? 2 : -2) * Math.PI) / size,
      half = size >> 1
    for (let k = 0; k < half; k++) {
      const c = Math.cos(step * k),
        d = Math.sin(step * k)
      for (let a = k; a < n; a += size) {
        const b = a + half,
          p = re[b] * c - im[b] * d,
          q = re[b] * d + im[b] * c
        re[b] = re[a] - p
        im[b] = im[a] - q
        re[a] += p
        im[a] += q
      }
    }
  }
}
function convolve(a, b, size) {
  const [ar, ai, br, bi] = Array.from(
    { length: 4 },
    () => new Float64Array(size),
  )
  ar.set(a)
  br.set(b)
  fft(ar, ai, false)
  fft(br, bi, false)
  for (let i = 0; i < size; i++) {
    const r = ar[i] * br[i] - ai[i] * bi[i]
    ai[i] = ar[i] * bi[i] + ai[i] * br[i]
    ar[i] = r
  }
  fft(ar, ai, true)
  return ar.map((v) => v / size)
}
/** A room, made from noise that dies away. */
function room(x, seconds, wet, dark, wait = 0.018) {
  const ir = new Float32Array(Math.round(RATE * seconds))
  let seed = 7,
    low = 0
  const k = 1 - Math.exp((-2 * Math.PI * dark) / RATE)
  for (let i = Math.round(RATE * wait); i < ir.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    low += k * (seed / 2147483648 - 1 - low)
    ir[i] = low * Math.exp((-6.9 * i) / ir.length)
  }
  let power = 0
  for (const v of ir) power += v * v
  const scale = wet / Math.sqrt(power),
    tail = Math.round(ir.length * 0.75)
  const y = new Float32Array(x.length + tail)
  y.set(x)
  const size = 2 ** Math.ceil(Math.log2(x.length + ir.length))
  const wetted = convolve(x, ir, size)
  for (let i = 0; i < y.length; i++) y[i] += wetted[i] * scale
  const edge = Math.round(RATE * 0.12)
  for (let i = 0; i < edge; i++) y[y.length - 1 - i] *= i / edge
  return y
}
function pitchOf(x) {
  const found = [],
    size = 960
  for (let at = 0; at + size * 2 < x.length; at += 480) {
    let e = 0
    for (let i = 0; i < size; i++) e += x[at + i] ** 2
    if (e / size < 0.001) continue
    let best = 0,
      lag = 0
    for (let l = 60; l < 400; l++) {
      let c = 0,
        f = 0
      for (let i = 0; i < size; i++) {
        c += x[at + i] * x[at + i + l]
        f += x[at + i + l] ** 2
      }
      const r = c / Math.sqrt(e * f + 1e-9)
      if (r > best) {
        best = r
        lag = l
      }
    }
    if (best > 0.6) found.push(RATE / lag)
  }
  found.sort((a, b) => a - b)
  const q = (p) => Math.round(found[Math.floor((found.length - 1) * p)] ?? 0)
  return { f0: q(0.5), low: q(0.1), high: q(0.9) }
}
const plain = (text) =>
  text
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^a-z0-9' ]/g, ' ')
    .replace(/practiced/g, 'practised')
    .replace(/anymore/g, 'any more')
    .replace(/\b13\b/g, 'thirteen')
    .replace(/\b16\b/g, 'sixteen')
    .replace(/\b4\b/g, 'four')
    .replace(/\b5\b/g, 'five')
    .replace(/\s+/g, ' ')
    .trim()
function likeness(a, b) {
  const x = plain(a).replaceAll(' ', ''),
    y = plain(b).replaceAll(' ', '')
  let row = Array.from({ length: y.length + 1 }, (_, i) => i)
  for (let i = 1; i <= x.length; i++) {
    const next = [i]
    for (let j = 1; j <= y.length; j++)
      next.push(
        Math.min(
          row[j] + 1,
          next[j - 1] + 1,
          row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1),
        ),
      )
    row = next
  }
  return 1 - row[y.length] / Math.max(1, x.length, y.length)
}
async function hear(x) {
  const pad = join_([rest(0.4), x, rest(0.6)])
  const at16 = floats(
    run(
      [...PIPE, '-f', 'f32le', '-ar', '16000', '-ac', '1', 'pipe:1'],
      bytes(pad),
    ),
  )
  return (await ear(at16)).text.trim()
}

function finish(id, who, hush, push, dry) {
  const { pitch } = CAST[who]
  const st = pitch + push * 1.3
  let x = dry
  if (st)
    x = treat(
      x,
      `rubberband=pitch=${2 ** (st / 12)}:formant=${push > 0.3 ? 'preserved' : 'shifted'}:pitchq=quality`,
    )
  // Projecting tilts a voice up; murmuring lets it settle.
  if (push > 0)
    x = treat(
      x,
      `highpass=f=${90 + 90 * push},equalizer=f=2700:t=q:w=0.9:g=${5 * push},equalizer=f=250:t=q:w=1:g=${-3 * push},acompressor=threshold=-22dB:ratio=${1.5 + 2 * push}:attack=4:release=90:makeup=${1 + push}`,
    )
  if (hush > 0) {
    const gain = 0.85 / top(x)
    x = whisper(
      x.map((v) => v * gain),
      RATE,
      hush,
    )
    x = treat(
      x,
      `highpass=f=110,deesser=i=0.35,acompressor=threshold=-26dB:ratio=2.2:attack=6:release=120:makeup=1.6`,
    )
  } else
    x = treat(
      x,
      'highpass=f=75,acompressor=threshold=-24dB:ratio=2:attack=8:release=140:makeup=1.4',
    )
  if (who === 'announcer') {
    if (id === 'pre-1')
      x = room(
        treat(
          x,
          'highpass=f=320,lowpass=f=3300,volume=2.2,asoftclip=type=tanh',
        ),
        0.7,
        0.3,
        2400,
        0.012,
      )
    else
      x = room(treat(x, 'equalizer=f=140:t=q:w=0.8:g=3'), 1.9, 0.3, 2600, 0.03)
  } else if (id.startsWith('home-')) x = room(x, 1.3, 0.13, 2400, 0.022)
  else if (who === 'herman' && hush >= 0.5)
    x = treat(x, 'equalizer=f=180:t=q:w=1:g=2,lowpass=f=7800')
  x = trim(x, 0.03)
  for (let pass = 0; pass < 4; pass++) {
    const { lufs } = loudness(x)
    if (Math.abs(lufs - TARGET) < 0.15 && pass) break
    x = treat(
      x,
      `volume=${TARGET - lufs}dB,aresample=96000,alimiter=limit=${10 ** ((PEAK - 0.8) / 20)}:attack=2:release=60:level=disabled,aresample=${RATE}`,
    )
  }
  return x
}

const report = []
const wanted = only ? new Set(only.split(',')) : null
for (const line of script) {
  if (wanted && !wanted.has(line.id)) continue
  const cast = CAST[line.who]
  for (const [index, reading] of READINGS[line.id].entries()) {
    const take = 'ab'[index]
    const parts = reading.say.filter((p) => typeof p === 'string')
    const rests = reading.say.filter((p) => typeof p === 'number')
    const push = reading.push ?? 0
    const blend = index && cast.second ? cast.second : cast.blend
    let best = null
    let tries = 0
    const spoken = human && join(human, `${line.id}-${take}.wav`)
    if (spoken && existsSync(spoken)) {
      const dry = floats(
        run([
          '-i',
          spoken,
          '-f',
          'f32le',
          '-ar',
          String(RATE),
          '-ac',
          '1',
          'pipe:1',
        ]),
      )
      const x = finish(line.id, line.who, line.hush, push * 0.5, dry)
      const heard = await hear(x)
      best = {
        score: likeness(heard, line.text),
        dry,
        x,
        heard,
        bend: 1,
        way: 'human',
      }
    }
    search: for (const [bend, lean] of best
      ? []
      : [
          [1, true],
          [0.94, true],
          [1, false],
          [1.07, true],
          [0.88, false],
        ])
      for (const way of [whole, apart]) {
        if (way === apart && parts.length === 1) continue
        const dry = await way(
          lean ? parts : parts.map((part) => part.replaceAll('*', '')),
          rests,
          blend,
          cast.speed * (reading.speed ?? 1) * bend,
        )
        if (!dry) continue
        tries++
        const x = finish(line.id, line.who, line.hush, push, dry)
        const heard = await hear(x)
        const score = likeness(heard, line.text)
        if (!best || score > best.score + 0.03)
          best = { score, dry, x, heard, bend, way: way.name }
        if (best.score > 0.97) break search
      }
    const file = `${line.id}-${take}.mp3`
    const path = join(out, 'mp3', file)
    run(
      [
        ...PIPE,
        '-c:a',
        'libmp3lame',
        '-b:a',
        '64k',
        '-map_metadata',
        '-1',
        '-write_xing',
        '0',
        '-id3v2_version',
        '0',
        path,
      ],
      bytes(best.x),
    )
    run(
      [...PIPE, join(out, 'dry', file.replace('mp3', 'wav'))],
      bytes(best.dry),
    )
    const back = floats(
      run([
        '-i',
        path,
        '-f',
        'f32le',
        '-ar',
        String(RATE),
        '-ac',
        '1',
        'pipe:1',
      ]),
    )
    const data = readFileSync(path)
    const entry = {
      id: line.id,
      who: line.who,
      take,
      file,
      seconds: +(back.length / RATE).toFixed(3),
      ...loudness(back),
      top: +top(back).toFixed(3),
      bytes: data.length,
      sha256: createHash('sha256').update(data).digest('hex'),
      pitch: pitchOf(best.dry),
      text: line.text,
      heard: best.heard,
      score: +best.score.toFixed(3),
      way: best.way,
      bend: best.bend,
      tries,
    }
    report.push(entry)
    console.log(
      entry.id,
      take,
      entry.seconds + 's',
      entry.lufs,
      entry.peak,
      'f0',
      entry.pitch.f0,
      best.way,
      best.bend,
      entry.score,
      '|',
      best.heard,
    )
  }
}
writeFileSync(
  join(out, `report-${wanted ? [...wanted][0] : 'all'}.json`),
  JSON.stringify(report, null, 1),
)
