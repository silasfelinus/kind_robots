// MONSTRIQUE cast rigs (conductor monstress-convention/t-020, t-022, t-023,
// t-009): the Chapter One NPCs, Francesca, Chapter Three's Laguna, Delta and
// Cherie, Chapter Four's Countess, Vespa and Blobzo and Chapter Five's Nyx,
// Albina and Siobhan cut from their delivered rig source art,
// wired for idle, talk, blink and a signature move, staged on their marks in
// place of the cut-outs and vector sprites, still under reduced motion, with
// the leads' rules and the editions untouched.
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import {
  CAST_RIGS,
  CAST_RIG_IDS,
  CAST_TOP,
  GHOST_RIGS,
  GHOST_STATURE,
  TALK_MS,
  castRigFor,
  castStaging,
  isCastRig,
  stageRigFor,
  talkWindowMs,
  type CastRigId,
} from '../monstrique/castRigs'
import { LEAD_RIGS, NORB_RIG, leadRigFor } from '../monstrique/leadRigs'
import {
  CHARACTER_MODELS,
  modelForHotspot,
} from '../monstrique/characterModels'
import { STAGE_MARKS, figureFor } from '../monstrique/stageArt'
import {
  RIG_CLIP_IDS,
  ancestry,
  blinkAt,
  gestureClip,
  leadGestures,
  paintedFiles,
  poseRig,
  sourceFor,
  type CutoutRig,
  type RigPlay,
} from '../monstrique/rig'
import { newCase } from '../monstressConvention/prologue'

const repo = (path: string) => new URL('../../' + path, import.meta.url)
const read = (path: string) => readFileSync(repo(path), 'utf8')

function webpSize(path: string): { w: number; h: number } {
  const b = readFileSync(repo('public' + path))
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', path + ' is RIFF')
  assert.equal(b.toString('ascii', 8, 12), 'WEBP', path + ' is webp')
  const chunk = b.toString('ascii', 12, 16)
  if (chunk === 'VP8X')
    return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) }
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21)
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 }
  }
  assert.equal(chunk, 'VP8 ', path + ' chunk')
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff }
}

const play = (patch: Partial<RigPlay> = {}): RigPlay => ({
  timeMs: 0,
  walking: false,
  distance: 0,
  stride: 0,
  talking: false,
  gesture: null,
  reducedMotion: false,
  ...patch,
})
const matrices = (rig: CutoutRig, patch: Partial<RigPlay>) =>
  JSON.stringify(poseRig(rig, play(patch)).parts.map((p) => p.matrix))
const matrixOf = (rig: CutoutRig, patch: Partial<RigPlay>, id: string) =>
  JSON.stringify(
    poseRig(rig, play(patch)).parts.find((p) => p.id === id)!.matrix,
  )

// The Chapter One cast and Francesca, each on the hotspot they play.
const HOTSPOTS: Record<CastRigId, string> = {
  odette: 'odette-ghost',
  violet: 'violet-ghost',
  marta: 'marta',
  dolores: 'neighbor',
  gavin: 'gavin',
  cleo: 'mummy-actress',
  francesca: 'francesca',
  laguna: 'laguna',
  delta: 'delta',
  cherie: 'cherie',
  draculina: 'draculina',
  vespa: 'vespa',
  blobzo: 'blobzo',
  nyx: 'nyx',
  albina: 'albina',
  siobhan: 'siobhan',
}
const SIGNATURES: Record<CastRigId, string> = {
  odette: 'deal-flourish',
  violet: 'count-exits',
  marta: 'glove-tug',
  dolores: 'eavesdrop',
  gavin: 'raise-lens',
  cleo: 'mummy-reach',
  francesca: 'eureka',
  laguna: 'hose-down',
  delta: 'wipe-hands',
  cherie: 'hair-flip',
  draculina: 'queen-wave',
  vespa: 'host-flourish',
  blobzo: 'jiggle',
  nyx: 'count-in',
  albina: 'diva-fling',
  siobhan: 'headbang',
}
const SIGNATURE_PARTS: Record<CastRigId, string[]> = {
  odette: ['armFrontUpper', 'armFrontLower'],
  violet: ['head', 'armFrontLower'],
  marta: ['armBackLower', 'armFrontLower'],
  dolores: ['head', 'armFrontLower'],
  gavin: ['armBackUpper', 'armBackLower', 'camera'],
  cleo: ['armFrontUpper', 'armBackUpper'],
  francesca: ['armFrontUpper', 'armFrontLower'],
  laguna: ['armFrontUpper', 'armFrontLower', 'head'],
  delta: ['armFrontLower', 'armBackLower'],
  cherie: ['armFrontUpper', 'head', 'hips'],
  draculina: ['armFrontUpper', 'armFrontLower', 'head'],
  vespa: ['armFrontUpper', 'armFrontLower', 'torso'],
  blobzo: ['torso', 'head', 'armFrontUpper'],
  nyx: ['armFrontUpper', 'armFrontLower', 'head'],
  albina: ['armFrontUpper', 'armFrontLower', 'head'],
  siobhan: ['armFrontUpper', 'armFrontLower', 'head'],
}
const BODY = [
  'hips',
  'torso',
  'head',
  'armBackUpper',
  'armBackLower',
  'armFrontUpper',
  'armFrontLower',
  'eyes',
  'mouth',
]

assert.deepEqual([...CAST_RIG_IDS].sort(), Object.keys(HOTSPOTS).sort())
assert.deepEqual([...GHOST_RIGS].sort(), ['odette', 'violet'])

for (const id of CAST_RIG_IDS) {
  const rig = CAST_RIGS[id]
  assert.equal(rig.id, id)
  assert.equal(castRigFor(id), rig)
  assert.equal(stageRigFor(id), rig)
  assert.ok(isCastRig(id))
  assert.equal(modelForHotspot(HOTSPOTS[id])?.id, id, id + ' plays its hotspot')
  assert.equal(rig.name, CHARACTER_MODELS[id].name)

  // Parts on disk: every part painted, one webp per part and state, each the
  // size its source declares, all in the character's own rig folder.
  const ids = rig.parts.map((part) => part.id).sort()
  const expected = [...BODY, ...(id === 'gavin' ? ['camera'] : [])].sort()
  assert.deepEqual(ids, expected, id + ' part set')
  const files = paintedFiles(rig)
  assert.equal(files.length, expected.length - 2 + 2 + 3, id + ' file count')
  let total = 0
  for (const file of files) {
    assert.match(
      file,
      new RegExp('^/monstress-convention/rig/' + id + '/[a-zA-Z-]+\\.webp$'),
    )
    const bytes = statSync(repo('public' + file)).size
    assert.ok(bytes > 300 && bytes < 60_000, file + ' size ' + bytes)
    total += bytes
  }
  assert.ok(total < 120_000, id + ' parts total ' + total)
  for (const part of rig.parts)
    for (const source of part.art.kind === 'swap'
      ? Object.values(part.art.states)
      : [part.art]) {
      assert.equal(source.kind, 'image', id + ' ' + part.id + ' is painted')
      if (source.kind !== 'image') continue
      assert.deepEqual(
        webpSize(source.src),
        source.sheet,
        source.src + ' matches its declared size',
      )
      assert.ok(source.rect.w > 0 && source.rect.h > 0)
    }

  // Rig wiring: hips is the root, everything hangs off it, the figure spans
  // rig y CAST_TOP to the ground, and pivots sit in or beside their parts.
  assert.equal(rig.frame.h, 220)
  assert.equal(rig.frame.ground, 214)
  for (const part of rig.parts) {
    const chain = ancestry(rig, part.id)
    if (part.id === 'hips') assert.deepEqual(chain, [])
    else assert.equal(chain[chain.length - 1], 'hips', part.id + ' root')
    const [px, py] = part.pivot
    assert.ok(
      px >= part.box.x - 12 &&
        px <= part.box.x + part.box.w + 12 &&
        py >= part.box.y - 12 &&
        py <= part.box.y + part.box.h + 12,
      id + ' ' + part.id + ' pivot near its part',
    )
  }
  const top = Math.min(...rig.parts.map((part) => part.box.y))
  assert.ok(Math.abs(top - CAST_TOP) < 1, id + ' head top ' + top)
  const feet = Math.max(...rig.parts.map((part) => part.box.y + part.box.h))
  assert.ok(Math.abs(feet - rig.frame.ground) < 1.5, id + ' feet ' + feet)
  const heads = rig.parts.find((part) => part.id === 'head')!
  for (const face of ['eyes', 'mouth'])
    assert.equal(rig.parts.find((part) => part.id === face)!.parent, 'head')
  assert.ok(heads.z < rig.parts.find((part) => part.id === 'eyes')!.z)

  // Clips: idle and talk loop, the signature is a one-shot every scene
  // gesture maps to, and it really moves the parts it is about.
  assert.ok(rig.clips.idle?.loop && rig.clips.talk?.loop)
  assert.equal(rig.signature, SIGNATURES[id])
  assert.ok((RIG_CLIP_IDS as readonly string[]).includes(rig.signature!))
  assert.equal(gestureClip(rig, 'signature'), rig.signature)
  for (const gesture of ['point', 'reach', 'recoil'] as const)
    assert.equal(gestureClip(rig, gesture), rig.signature)
  const move = rig.clips[rig.signature!]!
  assert.equal(move.loop, false)
  assert.equal(move.skipWhenStill, true)
  const signing = {
    timeMs: move.durationMs / 2,
    gesture: { clip: rig.signature!, startedMs: 0 },
  }
  for (const part of SIGNATURE_PARTS[id])
    assert.notEqual(
      matrixOf(rig, signing, part),
      matrixOf(rig, { timeMs: move.durationMs / 2 }, part),
      id + ' ' + rig.signature + ' moves ' + part,
    )
  assert.equal(
    poseRig(rig, play(signing)).gesture,
    rig.signature,
    id + ' signature plays',
  )

  // Ghosts float on the idle; the living stand their ground.
  const lift = (timeMs: number) =>
    poseRig(rig, play({ timeMs })).parts.find((p) => p.id === 'hips')!.matrix[5]
  const ghost = GHOST_RIGS.includes(id)
  assert.equal(
    lift(0) !== lift(rig.clips.idle!.durationMs / 2),
    ghost,
    id + (ghost ? ' floats' : ' stays planted'),
  )

  // Talk flaps the head-sheet mouths; a closed-lid (or brow-dip) blink.
  const shapes = new Set<string>()
  for (let t = 0; t < 2000; t += 37)
    shapes.add(poseRig(rig, play({ timeMs: t, talking: true })).mouth)
  assert.deepEqual([...shapes].sort(), ['oh', 'open', 'rest'])
  const mouth = rig.parts.find((part) => part.id === 'mouth')!
  const srcs = new Set(
    (['rest', 'open', 'oh'] as const).map((shape) => {
      const source = sourceFor(mouth.art, shape, 'open')
      return source.kind === 'image' ? source.src : ''
    }),
  )
  assert.equal(srcs.size, 3, id + ' has three mouth cells')
  let blinkTime = -1
  for (let t = 0; t < 12_000 && blinkTime < 0; t += 10)
    if (blinkAt(t, rig.seed) === 'blink') blinkTime = t
  assert.ok(blinkTime >= 0)
  const eyes = poseRig(rig, play({ timeMs: blinkTime }))
  assert.equal(eyes.eyes, 'blink')
  const eyePart = eyes.parts.find((part) => part.id === 'eyes')!
  assert.ok(
    eyePart.source.kind === 'image' &&
      eyePart.source.src.endsWith('/eyes-blink.webp'),
  )

  // Reduced motion: one static pose, whatever the clock, talk or signature.
  const still = matrices(rig, { reducedMotion: true })
  for (const timeMs of [0, 700, 1900, 4100, 9999])
    for (const talking of [false, true]) {
      assert.equal(
        matrices(rig, { timeMs, talking, reducedMotion: true }),
        still,
        id + ' holds still at ' + timeMs,
      )
      assert.equal(
        matrices(rig, {
          timeMs,
          talking,
          reducedMotion: true,
          gesture: { clip: rig.signature!, startedMs: 0 },
        }),
        still,
        id + ' skips its signature under reduced motion',
      )
    }
  const reduced = poseRig(
    rig,
    play({
      timeMs: 300,
      reducedMotion: true,
      gesture: { clip: rig.signature!, startedMs: 0 },
    }),
  )
  assert.equal(reduced.gesture, null)
  assert.equal(reduced.eyes, 'open')

  // Staging keeps the cut-out's height with the feet on the mark.
  const staged = castStaging(rig, 40)
  assert.ok(
    Math.abs(
      (staged.height * (rig.frame.ground - CAST_TOP)) / rig.frame.h - 40,
    ) < 1e-9,
  )
  assert.equal(staged.lift, (rig.frame.ground / rig.frame.h) * 100)
  const behind = castStaging(rig, 40, 0.3)
  const hidden = ((behind.clip / 100) * behind.height) / 40
  assert.ok(
    Math.abs(
      hidden -
        (0.3 * (rig.frame.ground - CAST_TOP) + rig.frame.h - rig.frame.ground) /
          (rig.frame.ground - CAST_TOP),
    ) < 1e-9,
  )
}

// Every Chapter One NPC on stage is rigged, and so is Francesca; Norb and
// Iris stay the leads' rigs.
const chapterOne = ['odette', 'violet', 'marta', 'dolores', 'gavin', 'cleo']
const BRINES = ['laguna', 'delta', 'cherie'] as const
for (const id of chapterOne) assert.ok(castRigFor(id), id + ' is rigged')
assert.ok(castRigFor('francesca'))
assert.equal(castRigFor('iris'), null)
assert.equal(castRigFor('norb'), null)
assert.equal(stageRigFor('iris'), LEAD_RIGS.iris)
assert.equal(stageRigFor('norb'), LEAD_RIGS.norb)
assert.equal(stageRigFor('clem'), null, 'Clem keeps his cut-out for now')
for (const id of ['laguna', 'delta', 'cherie'])
  assert.ok(castRigFor(id), id + ' is rigged')
assert.equal(stageRigFor('coral'), null, 'Coral stays a static cut-out')
assert.ok(figureFor('coral'), 'Coral stands on stage as her cut-out')
assert.equal(leadRigFor('odette'), null)

// Marks and scale are the cut-outs': nobody moved.
for (const id of CAST_RIG_IDS) {
  const mark = STAGE_MARKS[HOTSPOTS[id]]
  assert.ok(mark, id + ' keeps a mark')
  if (id !== 'cleo' && id !== 'siobhan')
    assert.ok(figureFor(id), id + ' cut-out kept as fallback')
}
// The painted convention center (CH1-CITY-AND-CONVENTION-R2) gave Cleo's
// signing-table hotspot a mark, behind the table that hides her lower half.
assert.deepEqual(STAGE_MARKS['mummy-actress'], { x: 80, y: 85, cut: 0.41 })
assert.deepEqual(STAGE_MARKS.marta, { x: 40, y: 64, cut: 0.3 })
assert.deepEqual(STAGE_MARKS['odette-ghost'], { x: 21, y: 90 })
assert.deepEqual(STAGE_MARKS['violet-ghost'], { x: 84, y: 91 })
assert.deepEqual(STAGE_MARKS.neighbor, { x: 70, y: 98 })
assert.deepEqual(STAGE_MARKS.gavin, { x: 60, y: 82 })
assert.deepEqual(STAGE_MARKS.francesca, { x: 62, y: 91 })
assert.deepEqual(STAGE_MARKS.laguna, { x: 13, y: 66 })
assert.deepEqual(STAGE_MARKS.delta, { x: 72, y: 90 })
assert.deepEqual(STAGE_MARKS.cherie, { x: 70, y: 86 })

// Chapter Four (round CH4-SILVER-BITE-R1): the Countess, Vespa and Blobzo are
// rigged from their A-pose and head sheets; Cleo reuses her Chapter One rig
// and gains a painted cut-out as its fallback. The sheets' eyes came back
// open, so the Countess and Blobzo blink on painted lids; Vespa's compound
// eyes never close, so her blink cell is her open eyes. Vespa and Blobzo sit
// in the hot tub: their marks hide everything below the water line.
const CHAPTER_FOUR = ['draculina', 'vespa', 'blobzo'] as const
for (const id of CHAPTER_FOUR) {
  assert.ok(castRigFor(id), id + ' is rigged')
  assert.ok(figureFor(id), id + ' keeps a cut-out fallback')
  const dir = 'public/monstress-convention/rig/' + id + '/'
  const open = readFileSync(repo(dir + 'eyes-open.webp'))
  const blink = readFileSync(repo(dir + 'eyes-blink.webp'))
  assert.equal(
    open.equals(blink),
    id === 'vespa',
    id + (id === 'vespa' ? ' never blinks' : ' blinks on painted lids'),
  )
}
assert.equal(castRigFor('cleo'), CAST_RIGS.cleo)
assert.ok(figureFor('cleo'), 'Cleo’s Chapter Four cut-out backs up her rig')
assert.deepEqual(STAGE_MARKS.cleo, { x: 45, y: 88 })
assert.deepEqual(STAGE_MARKS.draculina, { x: 42, y: 86 })
assert.deepEqual(STAGE_MARKS.vespa, { x: 40, y: 72, cut: 0.4 })
assert.deepEqual(STAGE_MARKS.blobzo, { x: 57, y: 72, cut: 0.45 })

// Talk is synced to the printed line, not the whole time it stays on screen.
assert.equal(talkWindowMs('Marta: Ice.'), TALK_MS.min)
assert.equal(talkWindowMs('Cleo: ' + 'x'.repeat(1000)), TALK_MS.max)
assert.equal(
  talkWindowMs('Dolores: ' + 'y'.repeat(60)),
  60 * 45,
  'the speaker tag is not spoken',
)

// Norb still never reaches; editions are untouched.
assert.equal(NORB_RIG.gestures.reach, 'gloves-up')
assert.equal(NORB_RIG.handlesItems, false)
const state = newCase()
for (const verb of ['take', 'use', 'photograph', 'look'] as const) {
  const next = { ...state, flags: [...state.flags, 'moved'] }
  assert.notEqual(
    leadGestures({ verb, target: 'ice-bucket' }, state, next).norb,
    'reach',
  )
}
for (const id of [
  ...chapterOne,
  'francesca',
  ...BRINES,
  ...CHAPTER_FOUR,
] as const)
  assert.equal(
    CHARACTER_MODELS[id as CastRigId].general,
    true,
    id + ' general edition',
  )
for (const id of CAST_RIG_IDS) assert.equal(CAST_RIGS[id].handlesItems, false)

// The stage draws the rig first, the cut-out only if a part fails to load,
// and the vector sprite only for characters with neither.
const scene = read(
  'components/monstress-convention/monstress-convention-scene.vue',
)
assert.match(
  scene,
  /<MonstriqueRig\s+v-if="actor\.rig"[\s\S]*?data-testid="monstrique-stage-rig"[\s\S]*?@paint-failed="failedRigs = \[\.\.\.failedRigs, actor\.character\]"[\s\S]*?v-else-if="actor\.figure"[\s\S]*?<MonstriqueRig\s+v-else-if="\s*actor\.character === 'iris' \|\| actor\.character === 'norb'\s*"[\s\S]*?<MonstriqueCharacterSprite\s+v-else/,
)
assert.match(
  scene,
  /failedRigs\.value\.includes\(model\.id\)\s*\?\s*null\s*:\s*castRigFor\(model\.id\)/,
)
assert.match(scene, /:talking="talkingNpc === actor\.character"/)
assert.match(scene, /talkWindowMs\(line\)/)
assert.match(scene, /\{ id: 'signature', key: gestureKey \}/)
assert.match(
  scene,
  /castStaging\(actor\.rig, actor\.height \* stature, actor\.cut\)/,
)
assert.match(scene, /actor\.ghost \? GHOST_STATURE : 1/)
assert.ok(GHOST_STATURE > 0.85 && GHOST_STATURE < 1, 'ghosts keep their hover')
assert.match(scene, /\.mc-cast-rig\.is-ghost \{\s*opacity: 0\.86;/)
assert.doesNotMatch(scene, /<MonstriqueRig[^>]*(audience|edition|mature)/)
const player = read('components/monstrique/monstrique-rig.vue')
assert.match(player, /castRigFor\(props\.character\)/)
assert.match(player, /emit\('paint-failed'\)/)
assert.match(player, /gestureClip\(rig\.value, gesture\.id\)/)
const castSource = read('utils/monstrique/castRigs.ts')
assert.doesNotMatch(castSource, /audience|mature|edition/)
assert.doesNotMatch(castSource, /svg|shapes:/, 'no vector cast rigs')

// The cutter knows every cast member and still cuts the leads.
const cutter = read('scripts/cut_monstrique_rig_parts.py')
for (const id of [...CAST_RIG_IDS, 'iris', 'norb'])
  assert.match(cutter, new RegExp("^    '" + id + "': ", 'm'), id + ' spec')

console.log('verifyMonstriqueCastRigs: ok')
