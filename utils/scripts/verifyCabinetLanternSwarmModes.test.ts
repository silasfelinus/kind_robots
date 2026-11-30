import assert from 'node:assert/strict'
import { create } from '../arcade/games/lanternSwarm'
import { mulberry32 } from '../arcade/curve'
import { emptyInput, type InputFrame } from '../arcade/types'
import {
  endlessPlace,
  galleryPlaces,
  unlockedGlows,
  LINK_HALF,
  type DuetSeat,
  type FestivalMode,
} from '../arcade/lanternSwarm/modes'
import { readLanternSave } from '../arcade/lanternSwarm/festival'
import {
  ZONES,
  H,
  type GlowName,
  type StagePlace,
} from '../arcade/lanternSwarm/zones'
type Moth = {
  kind: string
  hp: number
  x: number
  y: number
  gone: boolean
  holding: boolean
  captiveSeat?: 1 | 2
  mode: string
  timer: number
}
type Probe = {
  mode: FestivalMode
  scoreBoard: string | null
  save: unknown
  x: number
  alive: boolean
  peer: DuetSeat
  linked: boolean
  lives: number
  safe: number
  linkCooldown: number
  primaryCaptured: boolean
  beams: Array<{ x: number; y: number; seat?: number; linked?: boolean }>
  moths: Moth[]
  place: StagePlace
  stageIndex: number
  glowHits: number
  glowTotal: number
  galleryPage: number | null
  galleryUnlocked: boolean
  galleryBest: Partial<Record<GlowName, number>>
  seen: Set<GlowName>
  galleryResult: { hits: number; total: number } | null
  menu: { cursor: number } | null
  startMode(mode: FestivalMode): void
  captureSeat(seat: 1 | 2): void
  hitMoth(m: Moth): void
  loseShip(x: number): void
  losePeer(x: number): void
  tractor(m: Moth): void
  afterResults(): void
  finishGallery(): void
  finishFestival(): void
  update(input: InputFrame, players?: InputFrame[]): void
}
function game(players = 1, resume?: unknown, selectScreen = false) {
  return create({
    rng: mulberry32(9),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    players,
    resume,
    selectScreen,
  }) as unknown as Probe
}
const idle = emptyInput()
const right = emptyInput()
right.held.right = true
const left = emptyInput()
left.held.left = true
const shot = emptyInput()
shot.pressed.a = true
const duet = game(2)
assert.equal(duet.mode, 'duet')
assert.equal(duet.scoreBoard, null)
const firstX = duet.x,
  secondX = duet.peer.x
duet.update(idle, [idle, left])
assert.equal(duet.x, firstX)
assert.ok(duet.peer.x < secondX)
duet.update(shot, [shot, shot])
assert.ok(duet.beams.some((b) => b.seat === 1))
assert.ok(duet.beams.some((b) => b.seat === 2))
duet.beams = []
duet.peer.x = duet.x + 8
duet.update(idle, [idle, idle])
assert.equal(duet.linked, true)
const linkedX = duet.x
duet.update(idle, [idle, right])
assert.ok(duet.x > linkedX, 'seat two steers the linked lantern')
duet.update(shot, [shot, idle])
assert.ok(duet.beams.some((b) => b.linked))
assert.ok(LINK_HALF > 10)
const lives = duet.lives
duet.losePeer(duet.peer.x)
assert.equal(duet.linked, false)
assert.equal(duet.lives, lives, 'link absorbs the first hit')
assert.ok(duet.linkCooldown > 0)
for (const seat of [1, 2] as const) {
  const rescue = game(2)
  rescue.captureSeat(seat)
  assert.equal(seat === 1 ? rescue.alive : rescue.peer.alive, false)
  const queen = rescue.moths.find((m) => m.kind === 'queen')!
  queen.holding = true
  queen.captiveSeat = seat
  queen.hp = 1
  queen.mode = 'form'
  rescue.hitMoth(queen)
  assert.equal(rescue.alive, true)
  assert.equal(rescue.peer.alive, true)
  assert.equal(rescue.primaryCaptured, false)
  assert.equal(rescue.peer.captured, false)
}
assert.deepEqual(
  Array.from({ length: 8 }, (_, i) => endlessPlace(i * 6).zone.id),
  ZONES.map((z) => z.id),
)
assert.equal(endlessPlace(48).lap, 2)
assert.equal(endlessPlace(48).zone, ZONES[0])
assert.equal(galleryPlaces().length, 8)
assert.equal(unlockedGlows(new Set(['paper-cranes']), false).length, 0)
assert.equal(unlockedGlows(new Set(['paper-cranes']), true).length, 1)
const raw = {
  v: 1,
  watch: 1,
  branch: 1,
  score: 12345,
  lives: 3,
  tokens: 7,
  twin: false,
  gaugeBoost: false,
  routeHint: false,
  gauge: 100,
  flock: [],
  perfectWatches: 0,
  dawnFlock: false,
  shots: 0,
  hits: 0,
  medals: {},
  seen: ['paper-cranes', 'sunrise'],
  ending: 'dawn',
}
const solo = game(1, raw, true)
const snapshot = readLanternSave(solo.save)!
solo.startMode('endless')
assert.equal(solo.scoreBoard, 'lantern-swarm')
solo.stageIndex = 47
solo.afterResults()
assert.equal(solo.place.lap, 2)
assert.equal(readLanternSave(solo.save)?.score, snapshot.score)
solo.startMode('gallery')
solo.place = galleryPlaces()[0]!
solo.glowHits = 33
solo.glowTotal = 40
solo.finishGallery()
assert.equal(solo.galleryResult?.hits, 33)
assert.equal(solo.scoreBoard, null)
const saved = readLanternSave(solo.save)!
assert.equal(saved.score, snapshot.score)
assert.equal(saved.watch, snapshot.watch)
assert.equal(saved.galleryBest?.['paper-cranes'], 33)
assert.equal(game(1).scoreBoard, null)
const freshDuet = game(2)
freshDuet.seen.add('sunrise')
freshDuet.finishFestival()
assert.equal(readLanternSave(freshDuet.save)?.galleryUnlocked, true)
assert.equal(readLanternSave(freshDuet.save)?.finished, true)
assert.equal(H, 288)
console.log(
  'Lantern Swarm modes: independent seats, link and rescue, all-zone endless, isolated gallery progress',
)
