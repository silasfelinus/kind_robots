/** Classic Chessweeper's profile, campaign and three independent resumable battles. */
import { MAX_SAVE_BYTES, serializedSaveBytes } from '../arcade/saves'

export const CHESSWEEPER_WORLDS = ['sugar', 'ashen', 'jackpot'] as const
export const CHESSWEEPER_PROFILE = 'chessweeper-profile'
export const CHESSWEEPER_CAMPAIGN = 'chessweeper-campaign'
export const CHESSWEEPER_KEYS = [
  CHESSWEEPER_PROFILE,
  CHESSWEEPER_CAMPAIGN,
  ...CHESSWEEPER_WORLDS.map((world) => 'chessweeper-run-' + world),
]
const achievements = new Set([
  'first', 'veteran', 'sapper', 'flags', 'points', 'dash', 'sugar', 'ashen',
  'jackpot', 'winner', 'explorer', 'collector', 'checkmate', 'cartographer',
  'clean', 'arena', 'survivor', 'castle', 'promote', 'mastery', 'campaign-sugar',
  'campaign-ashen', 'campaign-jackpot', 'scrapbook',
])
const endings = new Set(CHESSWEEPER_WORLDS.flatMap((world) =>
  ['mate', 'sweep', 'arena', 'fallen'].map((ending) => world + ':' + ending),
))
type Obj = Record<string, unknown>
const obj = (v: unknown): Obj | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? v as Obj : null
const integer = (v: unknown, min = 0, max = 99999999): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max
const n = (v: unknown, max = 99999999) => integer(v, 0, max) ? v : 0
const strings = (v: unknown, allowed: ReadonlySet<string>) =>
  Array.isArray(v) ? [...new Set(v.filter((id): id is string => typeof id === 'string' && allowed.has(id)))] : []
const worldSet = new Set<string>(CHESSWEEPER_WORLDS)

function profile(p: Obj) {
  const records = Object.fromEntries(CHESSWEEPER_WORLDS.flatMap((world) => {
    const row = obj(obj(p.records)?.[world])
    return row ? [[world, { best: n(row.best), wins: n(row.wins), runs: n(row.runs) }]] : []
  }))
  const history = (Array.isArray(p.history) ? p.history : []).slice(0, 12).flatMap((raw) => {
    const row = obj(raw)
    if (!row || !endings.has(String(row.world) + ':' + String(row.ending)) ||
      !['win','loss'].includes(String(row.type)) || !integer(row.at, 0, Number.MAX_SAFE_INTEGER)) return []
    return [{ world: row.world, ending: row.ending, type: row.type, score: n(row.score), turns: n(row.turns), at: row.at }]
  })
  return { v: 1, records, endings: strings(p.endings, endings), achievements: strings(p.achievements, achievements), visited: strings(p.visited, worldSet), runs: n(p.runs), history }
}

function campaign(p: Obj) {
  const worlds = Object.fromEntries(CHESSWEEPER_WORLDS.flatMap((world) => {
    const row = obj(obj(p.worlds)?.[world])
    return row ? [[world, { chapter: n(row.chapter, 3), cleared: row.cleared === true, mastery: n(row.mastery, 15), pact: row.pact === 1 ? 1 : 0, best: n(row.best) }]] : []
  }))
  return { v: 1, worlds }
}

const square = (v: unknown): v is number => integer(v, 0, 127) && !(v & 0x88)
function checkpoint(p: Obj) {
  const s = obj(p.state), c = obj(s?.chess)
  if (p.version !== 1 || !integer(p.savedAt, 0, Number.MAX_SAFE_INTEGER) || !s || !c ||
    c.t !== 1 || !integer(c.c, 0, 15) || !(c.ep === -1 || square(c.ep)) ||
    !integer(c.half) || !integer(c.full, 1) || !Array.isArray(c.b) ||
    c.b.length !== 128 || !c.b.every((piece) => typeof piece === 'string' && /^[.KQRBNPkqrbnp]$/.test(piece)) ||
    c.b.filter((piece) => piece === 'K').length !== 1 || c.b.filter((piece) => piece === 'k').length !== 1 ||
    s.over !== false || s.busy !== false || s.promotion !== null || !integer(s.turns, 2)) return null
  const sets: Obj = {}
  for (const field of ['mines','shown','flags','exploded']) {
    const list = obj(s[field])?.$set
    if (!Array.isArray(list) || list.length > 64 || !list.every(square)) return null
    sets[field] = { $set: [...new Set(list)] }
  }
  const counts = obj(s.counts)
  const hp = obj(s.hp)
  if (!counts || !hp || !integer(hp['1'], 1, 100) || !integer(hp['-1'], 1, 100)) return null
  const countEntries: [string, number][] = []
  for (let i = 0; i < 128; i++) {
    if (!square(i)) continue
    const count = counts[String(i)]
    if (!integer(count, 0, 8)) return null
    countEntries.push([String(i), count])
  }
  if (!Array.isArray(s.discs) || s.discs.length !== 4) return null
  const discs = []
  for (const [i, raw] of s.discs.entries()) {
    const d = obj(raw)
    if (!d || d.id !== i + 1 || !integer(d.x, 0, 7) || !integer(d.y, 0, 7) ||
      ![-1, 1].includes(d.dx as number) || ![-1, 1].includes(d.dy as number) || typeof d.active !== 'boolean') return null
    discs.push({ id: d.id, x: d.x, y: d.y, dx: d.dx, dy: d.dy, active: d.active })
  }
  const numbers: Obj = {}
  for (const field of ['seed','rngState','dashCooldown','turns','score','humanActions','sugar','freeze','multiplier','wager','wagerTicks']) {
    if (!integer(s[field], 0, field === 'seed' || field === 'rngState' ? 0xffffffff : 99999999)) return null
    numbers[field] = s[field]
  }
  const booleans: Obj = {}
  for (const field of ['dashArmed','dashReady','lastStandUsed','firstProbeUsed']) {
    if (typeof s[field] !== 'boolean') return null
    booleans[field] = s[field]
  }
  if (!['move','probe','flag'].includes(String(s.mode))) return null
  return {
    version: 1, savedAt: p.savedAt,
    state: {
      ...numbers, ...booleans, ...sets,
      chess: { b: c.b, t: 1, c: c.c, ep: c.ep, half: c.half, full: c.full },
      counts: Object.fromEntries(countEntries), hp: { '1': hp['1'], '-1': hp['-1'] }, discs,
      mode: s.mode, selected: -1, protectedAt: -1, promotion: null, last: null,
      busy: false, over: false, ended: '',
      feed: (Array.isArray(s.feed) ? s.feed : []).filter((line): line is string => typeof line === 'string').slice(0, 7).map((line) => line.slice(0, 300)),
    },
  }
}

export function readChessweeperCloudSave(key: string, raw: unknown): unknown | null {
  const p = obj(raw), bytes = serializedSaveBytes(raw)
  if (!p || bytes === null || bytes > MAX_SAVE_BYTES || !CHESSWEEPER_KEYS.includes(key)) return null
  if (key === CHESSWEEPER_PROFILE) return p.v === 1 ? profile(p) : null
  if (key === CHESSWEEPER_CAMPAIGN) return p.v === 1 && obj(p.worlds) ? campaign(p) : null
  const saved = checkpoint(p)
  const size = serializedSaveBytes(saved)
  return size !== null && size <= MAX_SAVE_BYTES ? saved : null
}
