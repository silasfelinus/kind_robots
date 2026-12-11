// Ghost Trail's campaign contract (conductor kr-arcade t-015): the book of acts is well formed, every
// relic is reachable, encounters are finite (a defeated squad member never returns, through deaths
// and checkpoint retries), and the last act ends in the credits, not a death. The River Croc ferries
// only once his squad is down, and the abbey's caged novice can be freed, saved and remembered.
import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import { emptyInput, type InputFrame } from '../arcade/types'
import { create, readSave } from '../arcade/games/zuzuGhostTrail'
import { sanitizeSaves, withSave } from '../arcade/saves'
import { parseLoop } from '../arcade/sound'
import {
  ALL_MUSIC,
  BOSS_MUSIC,
  ENDING_MUSIC,
  FINALE_MUSIC,
  STAGE_MUSIC,
} from '../arcade/ghostTrail/music'
import {
  AMBIENCE_MAX_SECONDS,
  AMBIENCE_MAX_VOL,
  ambienceAt,
  ambienceFor,
} from '../arcade/ghostTrail/ambience'
import {
  ACTS,
  RELIC_COUNT,
  RESCUE_ENDING,
  STAGES,
} from '../arcade/ghostTrail/campaign'
import {
  BELL_ROAD,
  bellRoadCompletion,
  bellRoadGraph,
  readGhostRoadProgress,
} from '../arcade/ghostTrail/bellRoad'
import {
  BELL_ROOMS,
  BELL_SHRINES,
  BELL_SPECIAL_ID,
} from '../arcade/ghostTrail/bellShrines'
import { FOES, type Foe } from '../arcade/ghostTrail/foes'
import { BOSSES, type Boss } from '../arcade/ghostTrail/bosses'
import { groundAt, memberId } from '../arcade/ghostTrail/world'

const FONT = /^[A-Z0-9 .,!?\-+=:/()<>#%_*]*$/

// --- the book is well formed ---------------------------------------------------------------
const ids = new Set<string>()
for (const [i, act] of ACTS.entries()) {
  assert.ok(!ids.has(act.id), `${act.id}: act ids are unique`)
  ids.add(act.id)
  if (i > 0) {
    const prev = ACTS[i - 1]!
    assert.ok(
      act.stage === prev.stage
        ? act.act === prev.act + 1
        : act.stage === prev.stage + 1 && act.act === 1,
      `${act.id}: acts run in order`,
    )
  }
  assert.ok(
    STAGES.some((s) => s.stage === act.stage),
    `${act.id}: its stage has a page`,
  )
  assert.ok(groundAt(act, 40), `${act.id}: Zuzu starts on ground`)
  // A tower act's exit and checkpoints stand on floating stone over the void.
  const floorAt = (x: number) =>
    groundAt(act, x) ||
    act.blocks.some((b) => b.y !== undefined && x >= b.x && x <= b.x + b.w)
  assert.ok(floorAt(act.length), `${act.id}: the exit stands on a floor`)
  for (const c of act.checkpoints)
    assert.ok(floorAt(c + 4), `${act.id}: checkpoint ${c} stands on ground`)
  if (act.boss) {
    assert.ok(BOSSES[act.boss], `${act.id}: boss ${act.boss} has a definition`)
    const arenaL = act.length - 320 + 60
    for (let x = arenaL; x <= act.length; x += 4)
      assert.ok(
        groundAt(act, x),
        `${act.id}: the boss arena has no pits (${x})`,
      )
  }
  const encIds = new Set<string>()
  for (const e of act.encounters) {
    assert.ok(!encIds.has(e.id), `${act.id}/${e.id}: encounter ids are unique`)
    encIds.add(e.id)
    assert.ok(e.squad.length > 0, `${act.id}/${e.id}: squads are not empty`)
    for (const m of e.squad) assert.ok(FOES[m.kind], `${m.kind} is a foe`)
    if (e.title)
      assert.match(e.title, FONT, `${act.id}/${e.id}: title fits the font`)
  }
  for (const line of [act.stageName, act.actName, ...act.intro])
    assert.match(line, FONT, `${act.id}: card text fits the font: ${line}`)
  for (const line of act.intro)
    assert.ok(line.length <= 34, `${act.id}: "${line}" fits the card`)
}
for (const s of STAGES)
  for (const line of [s.name, ...s.outro]) {
    assert.match(line, FONT, `stage ${s.stage}: page text fits the font`)
    assert.ok(line.length <= 34, `stage ${s.stage}: "${line}" fits the page`)
  }

type Run = Omit<ReturnType<typeof create>, 'lives'> & {
  camX: number
  lives: number
  x: number
  y: number
  vy: number
  won: boolean
  invuln: number
  clear: number
  dead: number
  act: (typeof ACTS)[number]
  actIndex: number
  foundSecrets: Set<string>
  defeated: Set<string>
  foes: Array<{
    id: string | null
    hp: number
    x: number
    y: number
    kind: string
  }>
  card: { kind: string } | null
  startAct: (index: number) => void
  respawn: () => void
  checkpoint: number
  banner: { text: string; sub?: string } | null
}

const newRun = (seed = 20261010) =>
  create({
    rng: mulberry32(seed),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
  }) as Run

const skipCard = (run: Run) => {
  const press = emptyInput()
  press.pressed.a = true
  for (let i = 0; i < 40 && run.card; i++) run.update(press)
  assert.equal(run.card, null, 'cards can be skipped')
}

// --- every relic is reachable, and only ever pays once -------------------------------------------
const run = newRun()
assert.equal(run.card?.kind, 'title', 'the game opens on the act title card')
for (const [index, act] of ACTS.entries()) {
  run.startAct(index)
  skipCard(run)
  for (const secret of act.secrets) {
    run.invuln = 99999
    run.x = secret.x
    run.y = secret.y + 14
    run.vy = 0
    run.update(emptyInput())
    assert.ok(
      run.foundSecrets.has(secret.id),
      `${act.id}: relic ${secret.id} can be reached`,
    )
    const score = run.score
    run.respawn()
    run.x = secret.x
    run.y = secret.y + 14
    run.update(emptyInput())
    assert.equal(
      run.score,
      score,
      'checkpoint replay never awards a relic twice',
    )
  }
}
assert.equal(run.foundSecrets.size, RELIC_COUNT)

// --- the last gate is the ending, not a death -------------------------------------------------------
run.clear = 1
run.update(emptyInput())
assert.equal(run.won, true, 'the last gate is a victory')
assert.equal(run.over, false, 'the player sees the ending')
assert.equal(run.card?.kind, 'credits', 'the credits roll')
assert.equal(
  (run.card as { heading?: string } | null)?.heading,
  'THE TRUE ENDING',
  'every relic found earns the true ending',
)
const finalScore = run.score
for (let i = 0; i < 60 * 60 && !run.over; i++) run.update(emptyInput())
assert.equal(run.over, true, 'the score screen follows the credits')
assert.equal(run.score, finalScore, 'the ending never re-awards bonuses')

// --- encounters are finite -------------------------------------------------------------------------
const withSquad = ACTS.findIndex((a) => a.encounters.length > 0)
if (withSquad >= 0) {
  const act = ACTS[withSquad]!
  const enc = act.encounters[0]!
  const r = newRun(7)
  r.startAct(withSquad)
  skipCard(r)
  r.invuln = 99999
  r.x = enc.at + 1
  for (let i = 0; i < 200; i++) {
    r.invuln = 99999
    r.update(emptyInput())
  }
  const id = memberId(act, enc, 0)
  assert.ok(
    r.foes.some((f) => f.id === id),
    'the squad appears when Zuzu reaches it',
  )
  // Put the first member down by hand, then die and come back.
  r.defeated.add(id)
  r.foes = r.foes.filter((f) => f.id !== id)
  r.dead = 1
  r.lives = 3
  r.update(emptyInput())
  r.x = enc.at + 1
  for (let i = 0; i < 200; i++) {
    r.invuln = 99999
    r.update(emptyInput())
  }
  assert.ok(
    !r.foes.some((f) => f.id === id),
    'a defeated squad member never returns',
  )
}

// --- defeat is never a victory ----------------------------------------------------------------------
const lost = newRun(1)
skipCard(lost)
lost.lives = 0
lost.dead = 1
lost.update(emptyInput())
assert.equal(lost.over, false, 'a game over offers a continue first')
assert.equal((lost.card as { then?: string } | null)?.then, 'revive')
const rest = emptyInput()
rest.pressed.b = true
for (let i = 0; i < 40 && !lost.over; i++) lost.update(rest)
assert.equal(lost.over, true, 'declining the continue ends the game')
assert.equal(lost.won, false, 'defeat never grants a victory')

// --- a continue gets up again at the last checkpoint, with the trail as it was -----------------------
{
  const r = newRun(12)
  skipCard(r)
  const act = r.act
  const cp = act.checkpoints.filter((c) => c > 40)[1]!
  r.x = cp + 2
  r.update(emptyInput())
  assert.equal(r.checkpoint, cp, 'walking past a checkpoint lights it')
  const score = r.score
  r.lives = 0
  r.dead = 1
  r.update(emptyInput())
  const up = emptyInput()
  up.pressed.a = true
  for (let i = 0; i < 40 && r.card; i++) r.update(up)
  assert.equal(r.card, null)
  assert.equal(r.over, false, 'continuing keeps the run going')
  assert.equal(r.lives, 3, 'with fresh lives')
  assert.equal(r.x, cp, 'from the last checkpoint, not the start of the act')
  assert.equal(
    r.score,
    score,
    'the score stands (the dead it earned stay down)',
  )
  // Ignoring the prompt ends the game after its countdown.
  r.lives = 0
  r.dead = 1
  r.update(emptyInput())
  for (let i = 0; i < 60 * 11 && !r.over; i++) r.update(emptyInput())
  assert.equal(r.over, true, 'an ignored continue runs out')
}

// --- a reload resumes at the last checkpoint, with what was done there still done ----------------------
{
  const r = newRun(14) as Run & { save: unknown }
  skipCard(r)
  const act = r.act
  const enc = act.encounters[0]!
  const gone = memberId(act, enc, 0)
  r.defeated.add(gone)
  const cp = act.checkpoints.filter((c) => c > 40)[1]!
  r.x = cp + 2
  r.update(emptyInput())
  const saved = readSave(r.save)
  assert.equal(saved?.checkpoint, cp, 'reaching a checkpoint saves it')
  assert.ok(saved?.down?.includes(gone), 'and the squad members already down')
  const back = create({
    rng: mulberry32(15),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    resume: JSON.parse(JSON.stringify(r.save)),
  }) as Run
  const yes = emptyInput()
  yes.pressed.a = true
  for (let i = 0; i < 30 && back.card?.kind === 'title' && back.x !== cp; i++)
    back.update(yes)
  assert.equal(back.x, cp, 'continue picks up at the checkpoint')
  assert.ok(back.defeated.has(gone), 'the dead stay down after a reload')
}

// --- the iai cut: a lunge, a great crescent that hits everything in it, and cuts shots ------------------
{
  const r = newRun(16) as Run & {
    weapon: string
    poncho: boolean
    bolts: Array<Record<string, unknown>>
    foes: Array<Record<string, unknown>>
  }
  skipCard(r)
  r.weapon = 'katana'
  r.invuln = 0
  const x0 = 300
  r.x = x0
  r.camX = 180
  r.foes = []
  const ghost = (x: number, y: number) => ({
    kind: 'spirit',
    id: null,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: 3,
    t: 0,
    phase: 'walk',
    baseY: y,
    carrying: null,
    timer: 0,
    face: -1,
  })
  r.foes.push(ghost(x0 + 34, 208), ghost(x0 + 50, 208))
  r.bolts = [
    {
      kind: 'bullet',
      x: x0 + 30,
      y: 194,
      vx: -2.6,
      vy: 0,
      grav: 0,
      life: 80,
      arm: 0,
      hw: 4,
      hh: 2,
      t: 0,
    },
  ]
  const cut = emptyInput()
  cut.pressed.a = true
  r.update(cut)
  for (let i = 0; i < 8; i++) r.update(emptyInput())
  assert.equal(
    r.foes.length,
    0,
    'one cut fells two foes (3 damage each) across its whole crescent',
  )
  assert.equal(
    r.bolts.length,
    0,
    'the edge cuts an incoming bullet out of the air',
  )
  assert.ok(r.x > x0 + 8, 'the quick-draw lunges him forward')
  assert.equal(r.poncho, true, 'and he takes no hit through the stroke')
}

// --- every weapon keeps its cooldown, tapped or held ------------------------------------------------
// Fresh taps used to skip the cooldown: a katana tapped ten times a second re-guarded every stroke
// and was never hittable, at twice its damage rate.
for (const [weapon, cooldown] of [
  ['katana', 26],
  ['kunai', 14],
] as const) {
  const r = newRun(16) as Run & {
    weapon: string
    guard: number
    throwPose: number
  }
  skipCard(r)
  r.weapon = weapon
  r.foes = []
  let fires = 0
  let guarded = 0
  for (let t = 0; t < 600; t++) {
    const tap = emptyInput()
    tap.pressed.a = t % 6 === 0
    r.update(tap)
    if (r.throwPose === (weapon === 'katana' ? 12 : 8)) fires++
    if (r.guard > 0) guarded++
  }
  assert.ok(
    fires <= Math.ceil(600 / cooldown),
    `${weapon}: ${fires} fires in 600 ticks of tapping respects its ${cooldown}-tick cooldown`,
  )
  assert.ok(
    fires >= Math.floor(600 / (cooldown + 6)),
    `${weapon}: taps still fire`,
  )
  if (weapon === 'katana')
    assert.ok(
      guarded < 400,
      'tapping the iai cut does not hold an unbroken guard',
    )
}

// --- the River Croc: a conditional ally who ferries Zuzu over the croc pool ---------------------------
{
  type Ferry = Run & {
    riding: number | null
    onGround: boolean
    poncho: boolean
    camX: number
    actTick: number
    pending: unknown[]
    bolts: unknown[]
    risen: Map<number, number>
    ferries: Array<{ side: 0 | 1; left: number | null }>
    pickups: Array<{ kind: string }>
    moverPos: (i: number, tick: number) => { x: number; y: number } | null
  }
  const index = ACTS.findIndex((a) => a.movers?.some((m) => m.look === 'croc'))
  assert.ok(index >= 0, 'the River Croc swims somewhere in the book')
  const act = ACTS[index]!
  assert.equal(act.stage, 3, 'in the Drowned Watering Hole')
  const ci = act.movers!.findIndex((m) => m.look === 'croc')
  const croc = act.movers![ci]!
  assert.ok(croc.ferry && croc.needs, 'he is a ferry with a condition')
  const squad = act.encounters.find((e) => e.id === croc.needs)!
  assert.ok(squad, 'the squad he waits on is in his act')
  assert.ok(
    !groundAt(act, croc.x + croc.w / 2) &&
      !groundAt(act, croc.x + croc.dx + croc.w / 2),
    'he swims a channel',
  )
  const r = newRun(31) as Ferry
  r.startAct(index)
  skipCard(r)
  // Up on the bank by the pool: the squad that bothers him springs, and he stays under.
  const calm = () => {
    r.invuln = 99999
    r.bolts = []
  }
  // From the last checkpoint before the pool (the squads behind it are forgiven).
  r.checkpoint = Math.max(...act.checkpoints.filter((c) => c < squad.at))
  r.respawn()
  r.x = croc.x - 4
  r.y = 208
  r.camX = r.x - 120
  for (let i = 0; i < 90; i++) {
    calm()
    r.update(emptyInput())
  }
  r.x = croc.x - 4
  r.y = 208
  assert.ok(
    r.foes.some((f) => f.id?.startsWith(`${act.id}/${squad.id}/`)),
    'the squad on the bank is up',
  )
  assert.equal(r.moverPos(ci, r.actTick), null, 'and the croc stays under')
  // Put the squad down (not all of it yet): still under.
  const down = (n: number) => {
    for (let k = 0; k < n; k++) {
      const id = memberId(act, squad, k)
      r.defeated.add(id)
      r.foes = r.foes.filter((f) => f.id !== id)
    }
  }
  down(squad.squad.length - 1)
  calm()
  r.update(emptyInput())
  assert.equal(r.risen.has(ci), false, 'one left standing keeps him under')
  down(squad.squad.length)
  r.pending = []
  calm()
  r.update(emptyInput())
  assert.ok(r.risen.has(ci), 'with the squad down, he surfaces')
  assert.equal(r.banner?.text, croc.hello, 'with a banner')
  // Walk onto his back: he waits a beat, then carries Zuzu across.
  r.x = croc.x - 4
  r.y = 208
  r.vy = 0
  const right = emptyInput()
  right.held.right = true
  for (let i = 0; i < 20 && r.riding !== ci; i++) {
    calm()
    r.update(right)
  }
  assert.equal(r.riding, ci, 'Zuzu boards the croc')
  assert.notEqual(r.ferries[ci]!.left, null, 'and he pushes off')
  const lives = r.lives
  for (let i = 0; i < croc.period + 60; i++) {
    calm()
    r.foes = []
    r.update(emptyInput())
    assert.equal(r.riding, ci, 'he carries Zuzu the whole way')
    assert.ok(r.y <= 208.5, 'above the water')
  }
  assert.equal(r.ferries[ci]!.side, 1, 'and docks at the far bank')
  assert.ok(r.x > croc.x + croc.dx, 'with Zuzu across the pool')
  assert.ok(
    r.pickups.some((p) => p.kind === croc.gift),
    'leaving him a gift from the riverbed',
  )
  for (let i = 0; i < 60; i++) {
    calm()
    r.foes = []
    r.update(right)
  }
  assert.ok(
    groundAt(act, r.x) && r.y === 208 && r.onGround,
    'Zuzu steps off onto the far bank',
  )
  assert.equal(r.lives, lives, 'the croc never hurts him')
  assert.equal(r.dead, 0)
}

// --- the abbey cage: break the lock, survive the ambush, and the novice walks out with Zuzu ----------
{
  type Cage = Run & {
    weapon: string
    facing: number
    onGround: boolean
    save: unknown
    pending: Array<{ id: string }>
    rescued: Set<string>
    unlocked: Set<string>
    triggered: Set<string>
  }
  const index = ACTS.findIndex((a) => a.captive)
  assert.ok(index >= 0, 'a captive waits somewhere in the book')
  const act = ACTS[index]!
  assert.equal(act.stage, 6, 'in the abbey')
  const cage = act.captive!
  const ambush = act.encounters.find((e) => e.id === cage.ambush)!
  assert.ok(ambush, 'the ambush is in the same act')
  for (const line of [cage.name, ...RESCUE_ENDING]) {
    assert.match(line, FONT, `rescue text fits the font: ${line}`)
    assert.ok(line.length <= 34, `"${line}" fits the page`)
  }
  assert.ok(!groundAt(act, cage.x) || cage.y < 150, 'the cage hangs high')
  const prefix = `${act.id}/${ambush.id}/`
  const hitLock = (weapon: string, seed: number) => {
    const r = newRun(seed) as Cage
    r.startAct(index)
    skipCard(r)
    // The held rooms on the way are cleared already.
    for (const e of act.encounters)
      if (e.lock && e.at < ambush.at)
        e.squad.forEach((_, k) => r.defeated.add(memberId(act, e, k)))
    // On the road below, the ambush never springs while the cage is locked.
    r.x = ambush.at + 30
    r.camX = r.x - 120
    for (let i = 0; i < 30; i++) {
      r.invuln = 99999
      r.update(emptyInput())
    }
    assert.ok(
      !r.triggered.has(ambush.id) &&
        !r.foes.some((f) => f.id?.startsWith(prefix)),
      'a locked cage springs nothing',
    )
    // Up on the loft beside it: any weapon breaks the lock.
    const loft = act.blocks.find(
      (b) => b.y !== undefined && b.x + b.w < cage.x && b.x + b.w > cage.x - 40,
    )!
    assert.ok(loft, 'a loft stands beside the cage')
    r.x = loft.x + loft.w - 6
    r.y = loft.y!
    r.vy = 0
    r.facing = 1
    r.weapon = weapon
    const a = emptyInput()
    a.pressed.a = true
    r.update(a)
    for (let i = 0; i < 20 && !r.unlocked.has(cage.id); i++) {
      r.invuln = 99999
      r.update(emptyInput())
    }
    assert.ok(r.unlocked.has(cage.id), `the ${weapon} breaks the lock`)
    return r
  }
  hitLock('katana', 41)
  const r = hitLock('kunai', 42)
  r.invuln = 99999
  r.update(emptyInput())
  assert.ok(r.triggered.has(ambush.id), 'the broken lock springs the ambush')
  assert.equal(r.banner?.text, ambush.title)
  assert.equal(r.rescued.has(cage.id), false, 'not free while it stands')
  for (let i = 0; i < 200; i++) {
    r.invuln = 99999
    r.update(emptyInput())
  }
  ambush.squad.forEach((_, k) => r.defeated.add(memberId(act, ambush, k)))
  r.foes = r.foes.filter((f) => !f.id?.startsWith(prefix))
  r.pending = r.pending.filter((p) => !p.id.startsWith(prefix))
  r.update(emptyInput())
  assert.ok(r.rescued.has(cage.id), 'with the ambush down, the novice is free')
  assert.equal(r.banner?.text, cage.name)
  assert.ok(!r.foundSecrets.has(cage.id), 'a rescue is not a relic')
  const saved = readSave(r.save)
  assert.ok(saved?.relics.includes(cage.id), 'the rescue is saved')
  // It survives a reload.
  const back = create({
    rng: mulberry32(43),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    resume: JSON.parse(JSON.stringify(r.save)),
  }) as Cage
  const yes = emptyInput()
  yes.pressed.a = true
  for (let i = 0; i < 30 && back.act.id !== act.id; i++) back.update(yes)
  assert.equal(back.act.id, act.id)
  assert.ok(back.rescued.has(cage.id), 'the novice stays free after a reload')
  assert.equal(back.foundSecrets.size, 0, 'and is not counted as a relic')
  // The ending page remembers the novice; without the rescue it does not.
  const ending = (x: Cage) => {
    x.startAct(ACTS.length - 1)
    skipCard(x)
    x.clear = 1
    x.update(emptyInput())
    return (x.card as { lines?: string[] } | null)?.lines ?? []
  }
  const lines = ending(back)
  assert.ok(lines.includes(RESCUE_ENDING[0]!), 'the novice walks out with him')
  const outro = STAGES.find((s) => s.stage === 6)!.outro
  assert.ok(
    lines.indexOf(RESCUE_ENDING[0]!) > lines.indexOf(outro.at(-1)!),
    'after the stage page',
  )
  assert.ok(
    !ending(newRun(44) as Cage).includes(RESCUE_ENDING[0]!),
    'no novice without the rescue',
  )
}

// --- the score: every loop parses with its voices in step; the music follows the game ---------------
for (const loop of ALL_MUSIC) {
  const parsed = parseLoop(loop)
  assert.equal(parsed.length, 64, 'every loop is eight bars of eight steps')
  for (const track of loop.tracks)
    assert.equal(
      track.steps.trim().split(/\s+/).length,
      64,
      'every voice runs the whole loop',
    )
}
{
  const notes: unknown[] = []
  const r = create({
    rng: mulberry32(21),
    sound: { play: () => {}, playNotes: (n) => void notes.push(n) },
    demo: false,
    hiScore: 0,
  }) as Run & { music: unknown; weapon: string }
  skipCard(r)
  assert.equal(r.music, STAGE_MUSIC[r.act.theme], "the world's theme plays")
  const bossAct = ACTS.findIndex((a) => a.boss)
  r.startAct(bossAct)
  skipCard(r)
  r.invuln = 99999
  r.x = r.act.length - 190
  r.camX = r.act.length - 260
  r.update(emptyInput())
  assert.equal(r.music, BOSS_MUSIC, 'a boss brings its theme')
  assert.ok(notes.length > 0, 'the bell tolls through playNotes')
  r.weapon = 'katana'
  const before = notes.length
  const a = emptyInput()
  a.pressed.a = true
  r.update(a)
  assert.ok(notes.length > before, 'the iai cut has its own sound')
  r.clear = 0
  const last = newRun(22) as Run & { music: unknown }
  last.startAct(ACTS.length - 1)
  skipCard(last)
  last.clear = 1
  last.update(emptyInput())
  assert.equal(last.music, ENDING_MUSIC, 'the credits roll to the ending theme')
  const demo = create({
    rng: mulberry32(23),
    sound: { play: () => {} },
    demo: true,
    hiScore: 0,
  }) as Run & { music: unknown }
  assert.equal(demo.music, null, 'the attract demo plays silent')
}

// The finale and the credits are written for moments no soundtrack scene covers, so the cabinet
// plays them as written instead of the recorded boss and level-2 tracks.
assert.equal(
  FINALE_MUSIC.ownScore,
  true,
  'the Abbess finale keeps its own score',
)
assert.equal(ENDING_MUSIC.ownScore, true, 'the credits keep the ending theme')
for (const loop of [BOSS_MUSIC, ...Object.values(STAGE_MUSIC)])
  assert.ok(!loop.ownScore, 'scene music yields to its verified recording')

// --- the ambience: every act has a quiet, deterministic bed under the score ---------------------
for (const act of ACTS) {
  const bed = ambienceFor(act)
  assert.equal(bed.theme, act.theme)
  assert.ok(bed.layers.length >= 2, `${act.id}: an ambience bed resolves`)
  if (act.tide)
    assert.ok(
      bed.layers.some((l) => l.name === 'tide'),
      `${act.id}: tide`,
    )
  if (act.hazards?.some((h) => h.kind === 'lightning'))
    assert.ok(
      bed.layers.some((l) => l.name === 'thunder'),
      `${act.id}: thunder`,
    )
  for (const layer of bed.layers) {
    assert.ok(layer.every > 0 && layer.notes.length > 0, layer.name)
    for (const note of layer.notes.flat()) {
      assert.ok(
        (note.vol ?? 0.08) <= AMBIENCE_MAX_VOL,
        `${layer.name} is quiet`,
      )
      assert.ok(
        (note.at ?? 0) + note.dur <= AMBIENCE_MAX_SECONDS,
        `${layer.name} rings out quickly`,
      )
      assert.ok(Number.isFinite(note.freq) && note.freq > 0)
    }
  }
  // Something of the bed sounds every few seconds.
  let silent = 0
  let longest = 0
  for (let t = 0; t < 60 * 60; t++) {
    silent = ambienceAt(bed, t).length ? 0 : silent + 1
    longest = Math.max(longest, silent)
  }
  assert.ok(longest <= 60 * 4, `${act.id}: the bed never drops out for long`)
}
{
  // Played through playNotes in a real game; never in the demo, and never touching the rng.
  const runWith = (playNotes?: (notes: unknown) => void) => {
    const r = create({
      rng: mulberry32(31),
      sound: playNotes ? { play: () => {}, playNotes } : { play: () => {} },
      demo: false,
      hiScore: 0,
    }) as Run & { ambience: unknown; score: number }
    skipCard(r)
    const go = emptyInput()
    go.held.right = true
    for (let t = 0; t < 900; t++) r.update(go)
    return r
  }
  let heard = 0
  const loud = runWith(() => heard++)
  assert.ok(heard > 10, 'the ambience bed plays through playNotes')
  assert.ok(loud.ambience, 'a real game has an ambience bed')
  const quiet = runWith()
  assert.deepEqual(
    [quiet.x, quiet.y, quiet.score, quiet.lives],
    [loud.x, loud.y, loud.score, loud.lives],
    'the ambience never changes the run',
  )
  const demo = create({
    rng: mulberry32(23),
    sound: { play: () => {} },
    demo: true,
    hiScore: 0,
  }) as Run & { ambience: unknown }
  assert.equal(demo.ambience, null, 'the attract demo has no ambience')
}

// --- checkpoints are close together and every boss fight restarts at its gate ----------------------
for (const act of ACTS) {
  const end = act.boss ? act.length - 260 : act.length
  const cps = [40, ...act.checkpoints.filter((c) => c > 40)].sort(
    (a, b) => a - b,
  )
  cps.forEach((c, i) => {
    const gap = (cps[i + 1] ?? end) - c
    assert.ok(
      gap <= 1400,
      `${act.id}: checkpoint ${c} is ${gap} px from the next (max 1400)`,
    )
  })
}
{
  const bossAct = ACTS.findIndex((a) => a.boss)
  const r = newRun(13)
  r.startAct(bossAct)
  skipCard(r)
  r.x = r.act.length - 190
  r.camX = r.act.length - 260
  r.update(emptyInput())
  assert.ok(
    r.checkpoint >= r.act.length - 260,
    'reaching the arena lights its gate',
  )
}

// --- save and resume ------------------------------------------------------------------------------
{
  const fresh = newRun(3) as Run & { save: unknown }
  const first = readSave(fresh.save)
  assert.ok(
    first && first.act === ACTS[0]!.id,
    'a new run saves at its first act',
  )
  // A suspended run resumes at the start of its act with the score it began with.
  const later = ACTS[Math.min(2, ACTS.length - 1)]!
  const stored = {
    v: 1,
    act: later.id,
    score: 12_345,
    lives: 2,
    weapon: 'kasa',
    relics: [ACTS[0]!.secrets[0]?.id, 'not-a-relic'],
    continued: false,
  }
  const resumed = create({
    rng: mulberry32(5),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    resume: JSON.parse(JSON.stringify(stored)),
  }) as Run & { save: unknown; weapon: string }
  assert.equal(resumed.card?.kind, 'title', 'a saved run is offered first')
  assert.deepEqual(
    resumed.save,
    readSave(stored),
    'the offer leaves the save alone',
  )
  const press = emptyInput()
  press.pressed.a = true
  for (let i = 0; i < 30 && resumed.actIndex === 0; i++) resumed.update(press)
  assert.equal(resumed.act.id, later.id, 'continue picks up at the saved act')
  assert.equal(resumed.score, 12_345)
  assert.equal(resumed.lives, 2)
  assert.equal(resumed.weapon, 'kasa')
  assert.equal(
    resumed.foundSecrets.size,
    ACTS[0]!.secrets.length ? 1 : 0,
    'unknown relics are dropped',
  )
  // A game over the player declines keeps the trail but marks the save so the score starts again.
  resumed.card = null
  resumed.lives = 0
  resumed.dead = 1
  resumed.update(emptyInput())
  for (let i = 0; i < 40 && !resumed.over; i++) resumed.update(rest)
  const after = readSave(resumed.save)
  assert.ok(after?.continued, 'a game over leaves a continue')
  const cont = create({
    rng: mulberry32(6),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    resume: after,
  }) as Run
  for (let i = 0; i < 30 && cont.actIndex === 0; i++) cont.update(press)
  assert.equal(cont.act.id, later.id)
  assert.equal(cont.score, 0, 'a continue never carries the score')
  assert.equal(cont.lives, 3)
  // A new run instead.
  const declined = create({
    rng: mulberry32(7),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    resume: stored,
  }) as Run & { save: unknown }
  const no = emptyInput()
  no.pressed.b = true
  for (let i = 0; i < 30 && declined.card?.kind === 'title'; i++) {
    declined.update(no)
    if (readSave(declined.save)?.act === ACTS[0]!.id) break
  }
  assert.equal(declined.actIndex, 0, 'B starts a new run')
  assert.equal(
    readSave(declined.save)?.act,
    ACTS[0]!.id,
    'and replaces the save',
  )
  // Junk is ignored; demos never save; the ending unlocks New Game+.
  for (const junk of [
    null,
    7,
    'x',
    { v: 2 },
    { ...stored, act: 'nope' },
    { ...stored, score: -1 },
  ])
    assert.equal(readSave(junk), null)
  const demo = create({
    rng: mulberry32(1),
    sound: { play: () => {} },
    demo: true,
    hiScore: 0,
    resume: stored,
  }) as Run & { save: unknown }
  assert.equal(demo.save, null, 'the attract demo never saves')
  // The clear unlocks New Game+: a fresh, harder run offered next time.
  const plus = readSave((run as Run & { save: unknown }).save)
  assert.equal(plus?.tier, 2, 'the ending unlocks New Game+')
  assert.equal(plus?.act, ACTS[0]!.id)
  assert.equal(plus?.score, 0)
  const ng = create({
    rng: mulberry32(9),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    resume: plus,
  }) as Run & { tier: number }
  assert.equal(ng.card?.kind, 'title', 'New Game+ is offered')
  for (let i = 0; i < 30 && ng.tier === 1; i++) ng.update(press)
  assert.equal(ng.tier, 2, 'accepting starts the harder tier')
  assert.equal(ng.actIndex, 0)
  // The store helpers keep small JSON per slug.
  const rec = withSave({}, 'zuzu-ghost-trail', stored)
  assert.deepEqual(sanitizeSaves(JSON.parse(JSON.stringify(rec))), rec)
  assert.deepEqual(withSave(rec, 'zuzu-ghost-trail', null), {})
  assert.deepEqual(
    withSave({}, 'zuzu-ghost-trail', { big: 'x'.repeat(9000) }),
    {},
  )
}

console.log(
  `Ghost Trail campaign passed: ${ACTS.length} acts, ${RELIC_COUNT} relics`,
)

// Bell Road reuses Plumber's graph rules: no skipping an uncleared act,
// revisits remain possible, and old checkpoints retain the preceding clears.
{
  const nodes = BELL_ROAD.flatMap((map) => map.nodes)
  assert.equal(
    nodes.filter(
      (node) => node.stage && node.kind !== 'bonus' && node.kind !== 'special',
    ).length,
    ACTS.length,
  )
  // Six bell shrines plus the extra regional rooms (Silver Gulch hotel attic, crypt).
  assert.equal(BELL_SHRINES.length, 6)
  assert.equal(
    nodes.filter((node) => node.kind === 'bonus').length,
    BELL_ROOMS.length,
  )
  const progress = { done: [] as string[] }
  for (const [i, act] of ACTS.entries()) {
    assert.ok(bellRoadGraph.nodeReachable(act.id, progress), act.id)
    const next = ACTS[i + 1]
    if (next)
      assert.equal(bellRoadGraph.nodeReachable(next.id, progress), false)
    progress.done.push(act.id)
    assert.ok(bellRoadGraph.nodeReachable(act.id, progress))
  }
  const first = BELL_ROAD[0]!.nodes[0]!
  assert.equal(
    bellRoadGraph.stepFrom(first.id, 'right', { done: [] })?.to.id,
    ACTS[0]!.id,
  )
  const legacy = readGhostRoadProgress(ACTS[2]!.id, null)
  assert.deepEqual(
    legacy.done,
    ACTS.slice(0, 2).map((act) => act.id),
  )
  assert.deepEqual(legacy.secretExits, [])
  assert.equal(legacy.deaths, 0)
  const restored = readGhostRoadProgress(ACTS[2]!.id, {
    done: ['unknown'],
    deaths: 3,
    ticks: 120,
  })
  assert.deepEqual(restored.done, legacy.done)
  assert.equal(restored.deaths, 3)
  assert.equal(restored.ticks, 120)
}
console.log(
  'Ghost Trail Bell Road: shared path locks, revisits and legacy progress',
)

{
  type MapRun = Omit<Run, 'score'> & {
    score: number
    save: ReturnType<typeof readSave>
    roadNode: string | null
    road: ReturnType<typeof readGhostRoadProgress>
    revisitAnchor: unknown
    scoreBoard: string | null
    menuOpen: boolean
    advance(): void
    gameOver(): void
    keep(): void
  }
  const mapRun = (resume?: unknown) =>
    create({
      rng: mulberry32(73),
      sound: { play: () => {} },
      demo: false,
      hiScore: 0,
      selectScreen: true,
      resume,
    }) as MapRun
  const press = (
    run: MapRun,
    button: keyof ReturnType<typeof emptyInput>['pressed'],
  ) => {
    const input = emptyInput()
    input.pressed[button] = true
    run.update(input)
  }
  const game = mapRun()
  assert.equal(game.roadNode, ACTS[0]!.id)
  assert.equal(game.menuOpen, true)
  press(game, 'right')
  assert.equal(game.roadNode, ACTS[0]!.id, 'uncleared next act is locked')
  press(game, 'a')
  assert.equal(game.roadNode, null)
  assert.equal(game.act.id, ACTS[0]!.id)
  game.road.done.push(ACTS[0]!.id)
  game.score = 1234
  game.advance()
  assert.equal(game.roadNode, ACTS[1]!.id)
  assert.equal(game.save?.act, ACTS[1]!.id)
  press(game, 'left')
  assert.equal(game.roadNode, ACTS[0]!.id)
  press(game, 'a')
  assert.ok(game.revisitAnchor)
  assert.equal(game.scoreBoard, null)
  assert.equal(
    game.save?.act,
    ACTS[1]!.id,
    'revisit does not overwrite frontier',
  )
  assert.equal(game.score, 0)
  game.keep()
  game.advance()
  assert.equal(game.roadNode, ACTS[1]!.id, 'revisit returns to frontier')
  assert.equal(game.score, 1234)
  assert.equal(game.revisitAnchor, null)
  assert.equal(game.save?.act, ACTS[1]!.id)
  const reload = mapRun(game.save)
  for (let i = 0; i < 25; i++) reload.update(emptyInput())
  press(reload, 'up')
  assert.equal(reload.roadNode, ACTS[1]!.id)
  press(reload, 'left')
  press(reload, 'a')
  reload.gameOver()
  assert.equal(
    reload.roadNode,
    ACTS[1]!.id,
    'failed revisit also returns to frontier',
  )
  assert.equal(reload.over, false)
  assert.equal(reload.score, 1234)
  assert.equal(reload.save?.act, ACTS[1]!.id)
  press(reload, 'left')
  const cursorSave = readSave(reload.save)!
  assert.equal(cursorSave.road?.cursor, ACTS[0]!.id)
  assert.equal(cursorSave.act, ACTS[1]!.id)
  const cursorReload = mapRun(cursorSave)
  for (let i = 0; i < 25; i++) cursorReload.update(emptyInput())
  press(cursorReload, 'a')
  assert.equal(cursorReload.roadNode, ACTS[0]!.id)
  assert.equal(cursorReload.save?.score, 1234)
  assert.equal(
    readSave({
      ...cursorSave,
      road: { ...cursorSave.road, cursor: BELL_SPECIAL_ID },
    })?.road?.cursor,
    undefined,
  )

  const final = ACTS.at(-1)!
  const finish = mapRun({
    ...cursorSave,
    act: final.id,
    road: {
      done: ACTS.slice(0, -1).map((act) => act.id),
      secretExits: [],
      deaths: 3,
      ticks: 120,
    },
  })
  for (let i = 0; i < 25; i++) finish.update(emptyInput())
  press(finish, 'a')
  finish.road.done.push(final.id)
  finish.advance()
  const completed = readSave(finish.save)!
  assert.equal(completed.act, final.id)
  assert.ok(completed.road?.done.includes(final.id))
  assert.equal(completed.tier, 1)
  const explore = mapRun(completed)
  for (let i = 0; i < 25; i++) explore.update(emptyInput())
  press(explore, 'a')
  assert.equal(explore.roadNode, final.id)
  press(explore, 'start')
  assert.equal(explore.roadNode, BELL_ROAD[0]!.nodes[0]!.id)
  press(explore, 'right')
  press(explore, 'a')
  assert.equal(explore.scoreBoard, null)
  explore.gameOver()
  assert.equal(explore.save?.act, final.id)
  assert.ok(explore.save?.road?.done.includes(final.id))
  const nextTier = mapRun(explore.save)
  for (let i = 0; i < 25; i++) nextTier.update(emptyInput())
  press(nextTier, 'b')
  assert.equal(nextTier.save?.tier, 2)
  assert.equal(nextTier.save?.act, ACTS[0]!.id)
  assert.deepEqual(nextTier.save?.road?.done, [])
}
console.log(
  'Ghost Trail: interactive Bell Road locks, revisits, frontier save and reload',
)

{
  type ShrineRun = Omit<Run, 'score'> & {
    score: number
    save: ReturnType<typeof readSave>
    roadNode: string | null
    road: ReturnType<typeof readGhostRoadProgress>
    revisitAnchor: unknown
    scoreBoard: string | null
    advance(): void
    actClear(): void
    enterSecretExit(): boolean
    card: Run['card']
    foundSecrets: Set<string>
    x: number
    y: number
  }
  const make = (resume?: unknown) =>
    create({
      rng: mulberry32(81),
      sound: { play() {} },
      demo: false,
      hiScore: 0,
      selectScreen: true,
      resume,
    }) as ShrineRun
  const press = (
    game: ShrineRun,
    key: keyof ReturnType<typeof emptyInput>['pressed'],
  ) => {
    const input = emptyInput()
    input.pressed[key] = true
    game.update(input)
  }
  const game = make()
  const source = ACTS[0]!
  const relic = source.secrets[0]!
  const branch = 'shrine-1'
  assert.equal(bellRoadGraph.nodeReachable(branch, { done: [] }), false)
  press(game, 'a')
  game.card = null
  game.x = relic.x
  game.y = relic.y + 14
  assert.equal(game.enterSecretExit(), false, 'relic key required')
  game.foundSecrets.add(relic.id)
  game.score = 888
  assert.equal(game.enterSecretExit(), true)
  assert.equal(game.roadNode, branch)
  assert.equal(
    game.save?.act,
    source.id,
    'secret exit leaves normal frontier untouched',
  )
  assert.deepEqual(game.save?.road?.secretExits, [source.id])
  assert.equal(
    bellRoadGraph.nodeReachable(branch, { done: [], secrets: [source.id] }),
    true,
  )
  assert.equal(
    bellRoadGraph.nodeReachable(ACTS[1]!.id, {
      done: [],
      secrets: [source.id],
    }),
    false,
  )
  press(game, 'a')
  assert.equal(game.act.id, branch)
  assert.ok(game.revisitAnchor)
  assert.equal(game.scoreBoard, null)
  game.actClear()
  game.advance()
  assert.equal(game.act.id, source.id)
  assert.equal(game.save?.score, 888)
  assert.ok(game.save?.road?.done.includes(branch))
  assert.ok(!game.save?.road?.done.includes(source.id))
  const reload = readSave(game.save)
  assert.ok(reload?.road?.done.includes(branch))
  assert.ok(reload?.road?.secretExits.includes(source.id))
  assert.equal(
    readGhostRoadProgress(source.id, { secretExits: ['shrine-1', 'fake'] })
      .secretExits.length,
    0,
  )
  for (const map of BELL_ROAD.filter((entry) => !entry.special)) {
    const secret = map.nodes.find((node) => node.secretExit)!
    const bonus = map.nodes.find((node) => node.kind === 'bonus')!
    assert.ok(secret && bonus, 'every region has a secret route')
    assert.equal(
      bellRoadGraph.nodeReachable(bonus.id, {
        done: ACTS.map((act) => act.id),
      }),
      false,
    )
    assert.equal(
      bellRoadGraph.nodeReachable(bonus.id, { done: [], secrets: [secret.id] }),
      true,
    )
  }

  const shrineIds = BELL_SHRINES.map((entry) => entry.act.id)
  const sources = BELL_SHRINES.map((entry) => entry.source)
  const main = ACTS.map((act) => act.id)
  const full = { done: [...main, ...shrineIds], secrets: sources }
  assert.equal(
    bellRoadGraph.nodeReachable(BELL_SPECIAL_ID, { done: main }),
    false,
  )
  for (const id of shrineIds) {
    assert.equal(
      bellRoadGraph.nodeReachable(BELL_SPECIAL_ID, {
        ...full,
        done: full.done.filter((entry) => entry !== id),
      }),
      false,
    )
  }
  assert.equal(
    bellRoadGraph.nodeReachable(BELL_SPECIAL_ID, {
      ...full,
      secrets: sources.slice(0, -1),
    }),
    false,
  )
  assert.equal(bellRoadGraph.nodeReachable(BELL_SPECIAL_ID, full), true)
  assert.equal(
    bellRoadGraph.stepFrom(shrineIds.at(-1)!, 'up', full)?.to.id,
    BELL_SPECIAL_ID,
  )
  assert.equal(
    bellRoadGraph.stepFrom(BELL_SPECIAL_ID, 'down', full)?.to.id,
    shrineIds.at(-1),
  )
  const frontier = ACTS.at(-1)!
  const special = make({
    ...game.save,
    act: frontier.id,
    road: {
      done: full.done.filter((id) => id !== frontier.id),
      secretExits: sources,
      deaths: 0,
      ticks: 0,
    },
  })
  for (let i = 0; i < 20; i++) press(special, 'up')
  assert.equal(special.roadNode, frontier.id)
  special.roadNode = shrineIds.at(-1)!
  press(special, 'up')
  assert.equal(special.roadNode, BELL_SPECIAL_ID)
  press(special, 'a')
  assert.equal(special.act.id, BELL_SPECIAL_ID)
  assert.ok(special.revisitAnchor)
  assert.equal(special.scoreBoard, null)
  special.actClear()
  special.advance()
  assert.equal(special.save?.act, frontier.id)
  assert.ok(readSave(special.save)?.road?.done.includes(BELL_SPECIAL_ID))
}
console.log(
  'Ghost Trail: six hidden shrine routes, secret world, distinct clear flags and protected frontier',
)

{
  const allRelics = ACTS.flatMap((act) => act.secrets.map((s) => s.id))
  const allClears = [
    ...ACTS.map((act) => act.id),
    ...BELL_ROOMS.map((entry) => entry.act.id),
    BELL_SPECIAL_ID,
  ]
  const allExits = BELL_ROOMS.map((entry) => entry.source)
  assert.equal(bellRoadCompletion({ done: [], secretExits: [] }, []).percent, 0)
  const full = { done: allClears, secretExits: allExits }
  assert.equal(bellRoadCompletion(full, allRelics).percent, 100)
  assert.ok(
    bellRoadCompletion(
      { ...full, done: allClears.filter((id) => id !== BELL_SPECIAL_ID) },
      allRelics,
    ).percent < 100,
  )
  assert.equal(
    bellRoadCompletion(
      { done: ['fake', allClears[0]!, allClears[0]!], secretExits: ['fake'] },
      ['fake', allRelics[0]!, allRelics[0]!],
    ).acts,
    1,
  )
  assert.equal(bellRoadCompletion(full, allRelics).relics, RELIC_COUNT)
}

// Gen-2 Silver Gulch: four main levels, three side rooms, a keyed haunted-house
// exit, and the Marshal relocated to the last level without changing old save IDs.
{
  const region = ACTS.filter((act) => act.stage === 1)
  assert.deepEqual(
    region.map((act) => act.id),
    ['s1a1', 's1a2', 's1a3', 's1a4'],
  )
  assert.equal(region.filter((act) => act.boss === 'marshal').length, 1)
  assert.equal(region.at(-1)?.boss, 'marshal')
  assert.equal(BELL_ROAD[0]?.nodes.length, 8)
  for (const act of region) {
    assert.ok(act.seconds >= 180 && act.seconds <= 360)
    assert.ok(
      act.checkpoints.some(
        (x) => x > act.length * 0.35 && x < act.length * 0.65,
      ),
    )
    assert.ok(act.secrets.length > 0)
  }
  const hotel = region[2]!
  const key = hotel.secrets.find((secret) => secret.id === hotel.exitRelic)!
  const guest = newRun() as Run & { exitOpen: boolean; timer: number }
  guest.startAct(ACTS.indexOf(hotel))
  skipCard(guest)
  guest.invuln = 99999
  // Isolate the actual gate collision from the unrelated checkout ambush.
  for (const encounter of hotel.encounters)
    encounter.squad.forEach((_, index) =>
      guest.defeated.add(memberId(hotel, encounter, index)),
    )
  guest.camX = hotel.length - 120
  guest.x = hotel.length - 5
  guest.update(emptyInput())
  assert.equal(guest.exitOpen, false)
  assert.equal(guest.clear, 0, 'the normal hotel exit cannot be bypassed')
  guest.camX = key.x - 120
  guest.x = key.x
  guest.y = key.y + 14
  guest.vy = 0
  guest.update(emptyInput())
  assert.ok(guest.foundSecrets.has(key.id))
  assert.equal(guest.exitOpen, true)
  guest.camX = hotel.length - 120
  guest.x = hotel.length
  guest.y = 208
  guest.vy = 0
  guest.update(emptyInput())
  assert.ok(guest.clear > 0, 'the keyed normal exit now clears')
  for (const room of BELL_ROOMS.filter((entry) => entry.act.stage === 1)) {
    const source = region.find((act) => act.id === room.source)!
    assert.ok(source.secrets.some((secret) => secret.id === room.relic))
    assert.equal(
      bellRoadGraph.nodeReachable(room.act.id, {
        done: region.map((act) => act.id),
      }),
      false,
    )
    assert.equal(
      bellRoadGraph.nodeReachable(room.act.id, {
        done: [],
        secrets: [source.id],
      }),
      true,
    )
    assert.ok(room.act.checkpoints.every((x) => groundAt(room.act, x + 4)))
  }
  const oldCourthouse = readSave({
    v: 1,
    act: 's1a2',
    score: 12345,
    lives: 3,
    weapon: 'kunai',
    relics: ['s1a1-tin-star', 's1a2-piano-key'],
    checkpoint: 6620,
    continued: false,
    tier: 1,
    opened: [0],
    down: ['s1a2/welcome/0'],
  })
  assert.equal(oldCourthouse?.checkpoint, 6620)
  assert.equal(oldCourthouse?.score, 12345)
  assert.deepEqual(oldCourthouse?.down, ['s1a2/welcome/0'])
  assert.deepEqual(oldCourthouse?.road?.done, ['s1a1'])
}

// Gen-2 Boneyard: retained checkpoint identities, moving-lift seal puzzle,
// final Bull arena and three independently clearable hidden rooms.
{
  const region = ACTS.filter((act) => act.stage === 2)
  assert.deepEqual(
    region.map((act) => act.id),
    ['s2a1', 's2a2', 's2a3', 's2a4'],
  )
  assert.equal(region.filter((act) => act.boss === 'bull').length, 1)
  assert.equal(region.at(-1)?.boss, 'bull')
  assert.equal(BELL_ROAD[1]?.nodes.length, 8)
  for (const act of region) {
    assert.ok(act.seconds >= 180 && act.seconds <= 360)
    assert.ok(
      act.checkpoints.some(
        (x) => x > act.length * 0.35 && x < act.length * 0.65,
      ),
    )
    assert.ok(act.secrets.length > 0)
  }
  const foundry = region[2]!
  const seal = foundry.secrets.find(
    (secret) => secret.id === foundry.exitRelic,
  )!
  assert.ok(foundry.movers?.some((mover) => mover.dy < -100))
  const guest = newRun() as Run & { exitOpen: boolean }
  guest.startAct(ACTS.indexOf(foundry))
  skipCard(guest)
  guest.invuln = 99999
  for (const encounter of foundry.encounters)
    encounter.squad.forEach((_, index) =>
      guest.defeated.add(memberId(foundry, encounter, index)),
    )
  guest.camX = foundry.length - 120
  guest.x = foundry.length - 5
  guest.update(emptyInput())
  assert.equal(guest.exitOpen, false)
  assert.equal(guest.clear, 0)
  guest.camX = seal.x - 120
  guest.x = seal.x
  guest.y = seal.y + 14
  guest.vy = 0
  guest.update(emptyInput())
  assert.ok(guest.foundSecrets.has(seal.id))
  assert.equal(guest.exitOpen, true)
  guest.camX = foundry.length - 120
  guest.x = foundry.length
  guest.y = 208
  guest.vy = 0
  guest.update(emptyInput())
  assert.ok(guest.clear > 0)
  for (const room of BELL_ROOMS.filter((entry) => entry.act.stage === 2)) {
    const source = region.find((act) => act.id === room.source)!
    assert.ok(source.secrets.some((secret) => secret.id === room.relic))
    assert.equal(
      bellRoadGraph.nodeReachable(room.act.id, {
        done: region.map((act) => act.id),
      }),
      false,
    )
    assert.equal(
      bellRoadGraph.nodeReachable(room.act.id, {
        done: [],
        secrets: [source.id],
      }),
      true,
    )
    assert.ok(room.act.checkpoints.every((x) => groundAt(room.act, x + 4)))
  }
  const legacy = readSave({
    v: 1,
    act: 's2a2',
    score: 15400,
    lives: 3,
    weapon: 'kunai',
    relics: ['s2a1-widows-locket', 's2a2-bell-sigil'],
    checkpoint: 6560,
    continued: false,
    tier: 1,
    opened: [0],
    down: ['s2a2/rim/0'],
  })
  assert.equal(legacy?.checkpoint, 6560)
  assert.equal(legacy?.score, 15400)
  assert.deepEqual(legacy?.down, ['s2a2/rim/0'])
  assert.ok(legacy?.road?.done.includes('s2a1'))
}

// Gen-2 Watering Hole: retain the Croc crossing and all three legacy levels,
// add a fourth canal finale and two tide-driven secret rooms.
{
  const region = ACTS.filter((act) => act.stage === 3)
  assert.deepEqual(
    region.map((act) => act.id),
    ['s3a1', 's3a2', 's3a3', 's3a4'],
  )
  assert.equal(region.filter((act) => act.boss === 'ferryman').length, 1)
  assert.equal(region.at(-1)?.boss, 'ferryman')
  assert.equal(BELL_ROAD[2]?.nodes.length, 8)
  for (const act of region) {
    assert.ok(act.seconds >= 180 && act.seconds <= 360)
    assert.ok(
      act.checkpoints.some(
        (x) => x > act.length * 0.35 && x < act.length * 0.65,
      ),
    )
    assert.ok(act.secrets.length > 0)
    assert.ok(act.tide)
  }
  assert.ok(
    region[1]?.movers?.some((mover) => mover.look === 'croc' && mover.ferry),
  )
  const finale = region.at(-1)!
  assert.equal(
    finale.movers?.filter((mover) => mover.look === 'raft').length,
    3,
  )
  const run = newRun() as Run
  run.startAct(ACTS.indexOf(finale))
  skipCard(run)
  const lantern = finale.secrets[0]!
  run.invuln = 99999
  run.camX = lantern.x - 120
  run.x = lantern.x
  run.y = lantern.y + 14
  run.vy = 0
  run.update(emptyInput())
  assert.ok(run.foundSecrets.has(lantern.id))
  for (const room of BELL_ROOMS.filter((entry) => entry.act.stage === 3)) {
    const source = region.find((act) => act.id === room.source)!
    assert.ok(source.secrets.some((secret) => secret.id === room.relic))
    assert.equal(
      bellRoadGraph.nodeReachable(room.act.id, {
        done: region.map((act) => act.id),
      }),
      false,
    )
    assert.equal(
      bellRoadGraph.nodeReachable(room.act.id, {
        done: [],
        secrets: [source.id],
      }),
      true,
    )
    assert.ok(room.act.checkpoints.every((x) => groundAt(room.act, x + 4)))
    if (room.act.id !== 'shrine-3') {
      assert.ok(room.act.tide)
      assert.ok(room.act.movers?.length)
    }
  }
  const legacy = readSave({
    v: 1,
    act: 's3a3',
    score: 21000,
    lives: 3,
    weapon: 'kunai',
    relics: ['s3a1-ferry-token', 's3a2-chapel-chalice', 's3a3-boatmans-coin'],
    checkpoint: 3820,
    continued: false,
    tier: 1,
    opened: [0],
    down: ['s3a3/ebb/0'],
  })
  assert.equal(legacy?.checkpoint, 3820)
  assert.equal(legacy?.score, 21000)
  assert.deepEqual(legacy?.down, ['s3a3/ebb/0'])
  assert.ok(legacy?.road?.done.includes('s3a2'))
}

// Gen-2 Storm Crow Pass and Mission Bell Tower: four main acts and four branches each.
// Each branch uses the area's actual mechanics and has its own clear ledger.
{
  const region = ACTS.filter((act) => act.stage === 4)
  assert.deepEqual(
    region.map((act) => act.id),
    ['s4a1', 's4a2', 's4cliff', 's4a3'],
  )
  assert.equal(region[1]?.boss, 'devil')
  assert.equal(region[2]?.vertical, true)
  assert.equal(region[3]?.boss, 'matriarch')
  assert.equal(BELL_ROAD[3]?.nodes.length, 9)
  for (const act of region) {
    assert.ok(act.seconds >= 180 && act.seconds <= 360)
    assert.ok(
      act.checkpoints.some(
        (x) => x > act.length * 0.35 && x < act.length * 0.65,
      ),
    )
    assert.ok(act.secrets.length > 0)
  }
  const mission = ACTS.filter((act) => act.stage === 5)
  assert.deepEqual(
    mission.map((act) => act.id),
    ['s5a1', 's5a2', 's5stair', 's5a3'],
  )
  assert.equal(mission[2]?.vertical, true)
  assert.equal(mission[3]?.boss, 'heretic')
  assert.equal(BELL_ROAD[4]?.nodes.length, 9)
  for (const act of mission) {
    assert.ok(act.seconds >= 180 && act.seconds <= 360)
    assert.ok(
      act.checkpoints.some(
        (x) => x > act.length * 0.35 && x < act.length * 0.65,
      ),
    )
    assert.ok(act.secrets.length > 0)
  }
  const abbey = ACTS.filter((act) => act.stage === 6)
  assert.deepEqual(
    abbey.map((act) => act.id),
    ['s6a1', 's6a2', 's6vespers', 's6a3'],
  )
  assert.equal(abbey.at(-1)?.boss, 'abbess')
  assert.equal(abbey[0]?.captive?.id, 's6a1-novice')
  assert.equal(abbey[2]?.exitRelic, 's6vespers-seal')
  assert.equal(BELL_ROAD[5]?.nodes.length, 9)
  for (const act of abbey) {
    assert.ok(act.seconds >= 180 && act.seconds <= 360)
    assert.ok(
      act.checkpoints.some(
        (x) => x > act.length * 0.35 && x < act.length * 0.65,
      ),
    )
    assert.ok(act.secrets.length > 0)
  }
  const branches = BELL_ROOMS.filter((entry) => entry.act.stage >= 4)
  assert.equal(branches.length, 12)
  type BranchRun = Run & {
    save: ReturnType<typeof readSave>
    roadNode: string | null
    revisitAnchor: unknown
    actClear(): void
    advance(): void
    enterSecretExit(): boolean
    camY: number
  }
  const pressA = (run: BranchRun) => {
    const input = emptyInput()
    input.pressed.a = true
    run.update(input)
  }
  for (const room of branches) {
    const local =
      room.act.stage === 4 ? region : room.act.stage === 5 ? mission : abbey
    const source = local.find((act) => act.id === room.source)!
    const relic = source.secrets.find((entry) => entry.id === room.relic)!
    const cleared = local.map((act) => act.id)
    assert.ok(relic)
    assert.equal(
      bellRoadGraph.nodeReachable(room.act.id, { done: cleared }),
      false,
    )
    assert.equal(
      bellRoadGraph.stepFrom(source.id, 'up', {
        done: cleared,
        secrets: [source.id],
      })?.to.id,
      room.act.id,
    )
    assert.equal(
      bellRoadGraph.stepFrom(room.act.id, 'down', {
        done: cleared,
        secrets: [source.id],
      })?.to.id,
      source.id,
    )
    const resume = {
      v: 1,
      act: source.id,
      score: 1300,
      lives: 3,
      weapon: 'kunai',
      relics: [],
      checkpoint: 40,
      continued: false,
      tier: 1,
      road: {
        done: ACTS.slice(0, ACTS.indexOf(source)).map((act) => act.id),
        secretExits: [],
        deaths: 0,
        ticks: 0,
      },
    }
    const game = create({
      rng: mulberry32(927),
      sound: { play() {} },
      demo: false,
      hiScore: 0,
      selectScreen: true,
      resume,
    }) as BranchRun
    // The continue card ignores input for its first 20 ticks.
    if (game.card) (game.card as { age?: number }).age = 20
    pressA(game)
    assert.equal(game.act.id, source.id)
    game.card = null
    game.x = relic.x
    game.y = relic.y + 14
    assert.equal(game.enterSecretExit(), false)
    game.foundSecrets.add(relic.id)
    assert.equal(game.enterSecretExit(), true)
    assert.equal(game.roadNode, room.act.id)
    pressA(game)
    assert.equal(game.act.id, room.act.id)
    assert.ok(game.revisitAnchor)
    assert.ok(
      room.act.checkpoints.every(
        (x) =>
          groundAt(room.act, x + 4) ||
          room.act.blocks.some(
            (b) => b.y !== undefined && x >= b.x && x + 4 <= b.x + b.w,
          ),
      ),
    )
    if (room.act.id === 'thunder-nest') {
      assert.ok(room.act.vertical)
      game.checkpoint = 1150
      game.respawn()
      assert.equal(game.y, -150)
      assert.ok(game.camY < -200)
      assert.equal(room.act.movers?.length, 2)
    }
    if (room.act.id === 'bell-service-shaft') {
      assert.ok(room.act.vertical)
      game.checkpoint = 1190
      game.respawn()
      assert.equal(game.y, -148)
      assert.ok(game.camY < -200)
      assert.equal(room.act.movers?.length, 2)
    }
    if (room.act.id === 'clapper-workshop') {
      assert.equal(
        room.act.hazards?.filter((h) => h.kind === 'coals').length,
        5,
      )
      assert.equal(room.act.blocks.filter((b) => b.y !== undefined).length, 2)
    }
    if (room.act.id === 'silent-choir') {
      assert.equal(room.act.movers?.filter((m) => m.look === 'bell').length, 3)
    }
    if (room.act.id === 'quill-grotto') {
      assert.equal(room.act.updrafts?.length, 3)
      assert.equal(
        room.act.hazards?.filter((h) => h.kind === 'lightning').length,
        3,
      )
    }
    game.actClear()
    game.advance()
    assert.equal(game.save?.act, source.id)
    assert.equal(game.save?.score, 1300)
    assert.ok(readSave(game.save)?.road?.done.includes(room.act.id))
    assert.ok(readSave(game.save)?.road?.secretExits.includes(source.id))
  }
  const legacy = readSave({
    v: 1,
    act: 's4cliff',
    score: 23000,
    lives: 3,
    weapon: 'kunai',
    relics: ['s4a1-storm-feather', 's4a2-miners-lamp'],
    checkpoint: 2096,
    continued: false,
    tier: 1,
    opened: [0],
    down: ['s4cliff/second-wall/0'],
  })
  assert.equal(legacy?.checkpoint, 2096)
  assert.equal(legacy?.score, 23000)
  assert.deepEqual(legacy?.down, ['s4cliff/second-wall/0'])
  assert.ok(legacy?.road?.done.includes('s4a2'))
  const missionSave = readSave({
    v: 1,
    act: 's5stair',
    score: 31000,
    lives: 3,
    weapon: 'kunai',
    relics: ['s5a1-ledger', 's5a2-clapper'],
    checkpoint: 2350,
    continued: false,
    tier: 1,
    opened: [0],
    down: ['s5stair/belfry-door/0'],
  })
  assert.equal(missionSave?.checkpoint, 2350)
  assert.equal(missionSave?.score, 31000)
  assert.deepEqual(missionSave?.down, ['s5stair/belfry-door/0'])
  assert.ok(missionSave?.road?.done.includes('s5a2'))
}

{
  const legacy = readSave({
    v: 1,
    act: 's6a3',
    score: 42000,
    lives: 3,
    weapon: 'kunai',
    relics: ['s6a1-letter', 's6a1-novice', 's6a2-confession'],
    checkpoint: 6860,
    continued: false,
    tier: 1,
    opened: [0],
    down: ['s6a3/the-dead/0'],
  })
  assert.equal(legacy?.checkpoint, 6860)
  assert.equal(legacy?.score, 42000)
  assert.ok(legacy?.relics.includes('s6a1-novice'))
  assert.deepEqual(legacy?.down, ['s6a3/the-dead/0'])
  assert.ok(legacy?.road?.done.includes('s6vespers'))
}

// A deterministic input-policy regression, not a campaign-clear witness.
{
  const r = newRun(162) as Run & {
    weapon: string
    onGround: boolean
    lunge: number
    facing: number
    throwCooldown: number
    bolts: unknown[]
    pilotMarshal(frame: InputFrame, boss: Boss): InputFrame
  }
  skipCard(r)
  r.weapon = 'katana'
  r.x = 100
  r.y = 208
  r.onGround = true
  r.lunge = 0
  r.facing = 1
  r.throwCooldown = 0
  r.bolts = []
  r.foes = []
  const marshal = {
    x: 148,
    y: 208,
    mode: 'reload',
    timer: 40,
    n: [0, 0],
  } as Boss
  const strike = r.pilotMarshal(emptyInput(), marshal)
  assert.equal(strike.pressed.a, true, 'strike from crescent reach')
  assert.equal(strike.held.right, true, 'face the exposed Marshal')
  marshal.mode = 'cover'
  assert.equal(r.pilotMarshal(emptyInput(), marshal).pressed.a, false)
  r.x = 125
  r.throwCooldown = 12
  assert.equal(
    r.pilotMarshal(emptyInput(), marshal).held.left,
    true,
    'retreat before the guarded stroke expires',
  )
  r.x = 100
  marshal.mode = 'aim'
  marshal.timer = 5
  const dodge = r.pilotMarshal(emptyInput(), marshal)
  assert.equal(dodge.pressed.up, true, 'read low tell before the volley')
  assert.equal(dodge.held.left, true)
}

{
  const r = newRun(163) as Run & {
    weapon: string
    onGround: boolean
    throwCooldown: number
    pilotCryptCharge(frame: InputFrame): boolean
  }
  r.startAct(ACTS.findIndex((act) => act.id === 's2a1'))
  skipCard(r)
  r.weapon = 'kasa'
  r.onGround = true
  r.throwCooldown = 0
  r.x = 6150
  r.y = 208
  const charge: Foe = {
    id: 's2a1/last-rites/2',
    kind: 'hyena',
    x: 6190,
    y: 208,
    vx: -1.7,
    vy: 0,
    hp: 4,
    t: 0,
    phase: 'walk',
    baseY: 208,
    carrying: null,
    timer: 0,
    face: -1,
  }
  r.foes = [charge]
  const vault = emptyInput()
  assert.equal(r.pilotCryptCharge(vault), true)
  assert.equal(vault.held.right, true)
  assert.equal(vault.pressed.up, true)
  assert.equal(vault.pressed.a, true)
  charge.vx = 1.7
  assert.equal(r.pilotCryptCharge(emptyInput()), false)
  charge.vx = -1.7
  r.x = 6330
  charge.x = 6370
  assert.equal(
    r.pilotCryptCharge(emptyInput()),
    false,
    'do not vault into the pit at the end of the Crypts',
  )
}
