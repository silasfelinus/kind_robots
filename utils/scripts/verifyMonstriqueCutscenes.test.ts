// MONSTRIQUE painted cutscenes (conductor monstress-convention/t-021) and the
// round-2 talk heads for the lead rigs.
//
// Every general shot shows its delivered painted panel from public/; mature
// panels are reachable only through the server-gated cutscene-panels route and
// are never static files; no general shot can resolve to mature art; nothing
// replays on load; the player keeps captions, a skip and a still panel under
// reduced motion; and Iris's and Norb's talk mouths are the r2 cuts.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  coldOpen,
  CUTSCENES,
  cutscenesFor,
  cutsceneTriggeredBy,
  type Cutscene,
} from '../monstrique/cutscenes'
import {
  GENERAL_CUTSCENE_PANELS,
  MATURE_PANEL_SHOTS,
  cutscenePanel,
  cutscenePanels,
} from '../monstrique/cutscenePanels'
import { LEAD_RIGS } from '../monstrique/leadRigs'
import { sourcesOf } from '../monstrique/rig'
import { MONSTRIQUE_MATURE_CUTSCENE_PANELS } from '../../server/utils/monstriqueCutscenePanels'
import { newCase } from '../monstressConvention/prologue'

const root = new URL('../../', import.meta.url)
const repo = (path: string) => new URL(path, root)
const read = (path: string) => readFileSync(repo(path), 'utf8')

/** Width and height of a lossy or lossless webp from its header. */
function webpSize(path: string): { w: number; h: number } {
  const b = readFileSync(repo(path))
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

function files(dir: string): string[] {
  if (!existsSync(repo(dir))) return []
  return readdirSync(repo(dir)).flatMap((name) => {
    const path = join(dir, name)
    return statSync(repo(path)).isDirectory() ? files(path + '/') : [path]
  })
}

// The delivered general round: one painting per general shot, 1344x768 webp,
// a static file under public/monstress-convention/cutscenes/.
const DELIVERED_GENERAL = [
  'cold-open-1',
  'cold-open-2',
  'cold-open-3',
  'cold-open-4',
  'client-1',
  'client-2',
  'elbow-1',
  'elbow-2',
  'car-1',
  'beach-1',
  'confrontation-1',
]
assert.deepEqual(
  Object.keys(GENERAL_CUTSCENE_PANELS).sort(),
  [...DELIVERED_GENERAL].sort(),
)
for (const [shot, src] of Object.entries(GENERAL_CUTSCENE_PANELS)) {
  assert.match(
    src,
    /^\/monstress-convention\/cutscenes\/[a-z-]+\/[a-z0-9-]+\.webp$/,
    shot + ' general panel path',
  )
  assert.ok(!src.includes('mature'), shot + ' general path is not mature')
  assert.deepEqual(webpSize('public' + src), { w: 1344, h: 768 }, src)
  const bytes = statSync(repo('public' + src)).size
  assert.ok(bytes < 260_000, src + ' stays a light webp (' + bytes + ')')
}
const onDisk = files('public/monstress-convention/cutscenes/')
  .map((path) => path.replace(/^public/, ''))
  .sort()
assert.deepEqual(
  onDisk,
  Object.values(GENERAL_CUTSCENE_PANELS).sort(),
  'public/ holds exactly the general panels',
)

const generalScenes: Cutscene[] = [
  coldOpen('general'),
  ...cutscenesFor('general'),
]
const matureScenes: Cutscene[] = [coldOpen('mature'), ...cutscenesFor('mature')]
for (const scene of generalScenes) {
  assert.equal(scene.matureOnly, false, scene.id + ' is general')
  for (const shot of scene.shots) {
    const panel = cutscenePanel(shot.id, 'general', null)
    assert.ok(panel, shot.id + ' has a painted general panel')
    assert.equal(panel, GENERAL_CUTSCENE_PANELS[shot.id], shot.id + ' panel')
    assert.ok(shot.caption.trim().length > 0, shot.id + ' has a caption')
  }
}
for (const id of DELIVERED_GENERAL)
  assert.ok(
    generalScenes.some((scene) => scene.shots.some((shot) => shot.id === id)),
    id + ' is a shipped general shot',
  )

// General and mature art never mix: even handed a mature map, the general
// edition resolves only the static general paintings.
const hostile = Object.fromEntries(
  [...MATURE_PANEL_SHOTS, ...DELIVERED_GENERAL].map((id) => [
    id,
    '/images/generated/mature-' + id + '.webp',
  ]),
)
for (const scene of generalScenes)
  for (const [shot, src] of Object.entries(
    cutscenePanels(
      scene.shots.map((s) => s.id),
      'general',
      hostile,
    ),
  ))
    assert.equal(src, GENERAL_CUTSCENE_PANELS[shot], shot + ' stays general')
for (const id of MATURE_PANEL_SHOTS)
  if (!GENERAL_CUTSCENE_PANELS[id])
    assert.equal(cutscenePanel(id, 'general', hostile), null, id)

// The mature edition: its own gated painting where one exists, the general
// painting for shots that differ only in caption, the stage when nothing came.
assert.deepEqual(
  Object.keys(MONSTRIQUE_MATURE_CUTSCENE_PANELS).sort(),
  [...MATURE_PANEL_SHOTS].sort(),
  'client knows exactly which shots have a gated mature painting',
)
const gated = { 'cold-open-2': '/g/2.webp', 'kiss-1': '/g/k1.webp' }
assert.equal(cutscenePanel('cold-open-2', 'mature', gated), '/g/2.webp')
assert.equal(
  cutscenePanel('cold-open-2', 'mature', {}),
  GENERAL_CUTSCENE_PANELS['cold-open-2'],
)
for (const id of ['cold-open-1', 'cold-open-3', 'cold-open-4'])
  assert.equal(
    cutscenePanel(id, 'mature', hostile),
    GENERAL_CUTSCENE_PANELS[id],
    'mature ' + id + ' reuses the general painting',
  )
assert.equal(cutscenePanel('kiss-1', 'mature', gated), '/g/k1.webp')
assert.equal(cutscenePanel('kiss-2', 'mature', gated), null)
assert.equal(
  cutscenePanel('client-1', 'mature', { 'client-1': '/x.webp' }),
  GENERAL_CUTSCENE_PANELS['client-1'],
  'only the listed mature shots can take a gated path',
)
const kiss = CUTSCENES.find((scene) => scene.id === 'cold-kiss')!
assert.ok(kiss.matureOnly)
assert.ok(!generalScenes.some((scene) => scene.id === 'cold-kiss'))
assert.ok(matureScenes.some((scene) => scene.id === 'cold-kiss'))
for (const shot of kiss.shots)
  assert.ok(MATURE_PANEL_SHOTS.includes(shot.id), shot.id + ' is gated')

// Chapter Four's hot-tub dip (round CH4-HOT-TUB-MATURE-R1, ArtImage 281774,
// isMature): only the mature-only tub-dip beat plays it, only through the
// gated route; the general edition has no such cutscene, no general panel for
// tub-1, and resolves nothing for it even when handed a mature map.
const lounge = CUTSCENES.find((scene) => scene.id === 'losers-lounge')!
assert.ok(lounge.matureOnly, 'the losers’ lounge dip is mature-only')
assert.equal(lounge.trigger, 'tub-dip')
assert.deepEqual(
  lounge.shots.map((shot) => shot.id),
  ['tub-1'],
)
assert.ok(!generalScenes.some((scene) => scene.id === 'losers-lounge'))
assert.ok(matureScenes.some((scene) => scene.id === 'losers-lounge'))
assert.ok(MATURE_PANEL_SHOTS.includes('tub-1'))
assert.equal(MONSTRIQUE_MATURE_CUTSCENE_PANELS['tub-1'], 281774)
assert.equal(GENERAL_CUTSCENE_PANELS['tub-1'], undefined)
assert.equal(cutscenePanel('tub-1', 'general', hostile), null)
assert.equal(
  cutscenePanel('tub-1', 'general', { 'tub-1': '/g/tub.webp' }),
  null,
  'the general edition never resolves the hot-tub panel',
)
assert.equal(
  cutscenePanel('tub-1', 'mature', { 'tub-1': '/g/tub.webp' }),
  '/g/tub.webp',
)
assert.equal(cutscenePanel('tub-1', 'mature', {}), null)
const generalTub = { ...newCase(3), flags: ['tub-dip'] }
assert.equal(
  cutsceneTriggeredBy(newCase(3), generalTub, 'general'),
  null,
  'nothing in the general edition plays the dip',
)
assert.equal(
  cutsceneTriggeredBy(newCase(3), generalTub, 'mature')?.id,
  'losers-lounge',
)

// Mature panels are never static files: nothing under public/ for the mature
// round, and the ArtImage ids live only in the server map.
assert.ok(!existsSync(repo('public/monstress-convention/cutscenes-mature')))
for (const path of files('public/'))
  assert.ok(
    !/cutscenes-mature|cold-kiss|kiss-[12]|tub-1|losers-lounge|artimage-2811(4[6-8])|artimage-281774/.test(
      path,
    ),
    path + ' is not a mature panel',
  )
const MATURE_IDS = /2811(46|47|48)|281774/
const leaks: string[] = []
for (const dir of [
  'components/',
  'pages/',
  'stores/',
  'layouts/',
  'middleware/',
  'plugins/',
  'content/',
  'utils/monstrique/',
  'utils/monstressConvention/',
  'server/api/',
])
  for (const path of files(dir))
    if (MATURE_IDS.test(read(path))) leaks.push(path)
assert.deepEqual(leaks, [], 'mature panel ids stay in server/utils')
assert.match(
  read('server/utils/monstriqueCutscenePanels.ts'),
  /'cold-open-2': 281146,\s*'kiss-1': 281147,\s*'kiss-2': 281148,\s*'tub-1': 281774/,
)

// The gated route: the same verified-session decision as the mature splash,
// never steered by the request, never cached across viewers, mature rows only.
const route = read('server/api/monstrique/cutscene-panels.get.ts')
assert.match(route, /getOptionalApiUser\(event\)/)
assert.match(
  route,
  /const mature = auth\?\.kind === 'jwt' && viewerShowsMature\(auth\?\.user\)/,
)
assert.match(
  route,
  /if \(!mature\) return \{ success: true, data: \{ panels \} \}/,
)
assert.match(route, /isMature: true/)
assert.match(route, /'Cache-Control', 'private, no-store'/)
assert.match(route, /'Vary', 'Authorization'/)
assert.doesNotMatch(
  route,
  /getQuery|readBody|getRouterParam|showMature\b(?!\()/,
)
const store = read('stores/monstriquePublicStore.ts')
assert.match(
  store,
  /async function loadCutscenePanels[\s\S]*?!user\.showMature \|\|\s*user\.isMaturityRestricted[\s\S]*?matureCutscenePanels\.value = \{\}[\s\S]*?'\/api\/monstrique\/cutscene-panels'/,
  'the client asks only for an opted-in adult and clears otherwise',
)
const scene = read(
  'components/monstress-convention/monstress-convention-scene.vue',
)
assert.match(
  scene,
  /audience\.value === 'mature' \? publicStory\.matureCutscenePanels : null/,
  'the general edition never reads the mature map',
)
assert.equal(
  (scene.match(/:panels="panelsFor\(/g) ?? []).length,
  2,
  'the cold open and triggered cutscenes both get panels',
)

// Never replays on load: a cutscene comes only from a flag appearing in a
// transition, the active cutscene is never written to a save, and loading a
// save clears it.
for (const audience of ['general', 'mature'] as const)
  for (const scene of cutscenesFor(audience)) {
    if (!scene.trigger) continue
    const loaded = { ...newCase(3), flags: [scene.trigger] }
    assert.equal(
      cutsceneTriggeredBy(loaded, loaded, audience),
      null,
      scene.id + ' does not replay on load',
    )
    assert.equal(
      cutsceneTriggeredBy(newCase(3), loaded, audience)?.id,
      scene.id,
      scene.id + ' plays once when earned',
    )
  }
for (const path of [
  'stores/monstriquePublicStore.ts',
  'stores/monstressConventionStore.ts',
]) {
  const source = read(path)
  const persist = source.match(/function persist\(\)[\s\S]*?\n {2,4}\}\n/)
  assert.ok(persist, path + ' persist')
  assert.doesNotMatch(
    persist?.[0] ?? '',
    /activeCutscene/,
    path + ' never saves it',
  )
  for (const [, value = ''] of source.matchAll(
    /activeCutscene\.value =\s*([^\n]+)/g,
  ))
    assert.ok(
      value === 'null' || value.startsWith('cutsceneTriggeredBy('),
      path + ' sets activeCutscene only on a transition: ' + value,
    )
}

// The player: a painted panel replaces the vector stage, with the caption,
// line and skip kept; a broken image falls back to the stage; reduced motion
// holds the panel still.
const player = read('components/monstrique/monstrique-cutscene-player.vue')
assert.match(player, /data-testid="monstrique-cutscene-panel"/)
assert.match(player, /data-testid="monstrique-cutscene-skip"/)
assert.match(player, /<div v-if="!panel" class="mq-stage/)
assert.match(player, /@error="failed\[panel\] = true"/)
assert.match(player, /\{\{ shot\.caption \}\}/)
assert.match(player, /aria-live="polite"/)
assert.match(
  player,
  /@media \(prefers-reduced-motion: reduce\) \{[^}]*\.mq-panel-art[^}]*animation: none/,
)

// Round-2 talk heads: the leads' open and oh mouths are cut from the r2 head
// sheets (Iris 281191, Norb 281192) at these sizes, except Norb's startled
// oh, cut from his blink sheet 281513; the painted head itself stays the
// A-pose's, so the neck seam and scale are unchanged.
const EXPECTED_MOUTHS: Record<string, Record<string, [number, number]>> = {
  iris: { rest: [44, 23], open: [34, 29], oh: [30, 30] },
  norb: { rest: [80, 33], open: [75, 47], oh: [80, 31] },
}
for (const [lead, shapes] of Object.entries(EXPECTED_MOUTHS)) {
  const rig = LEAD_RIGS[lead as keyof typeof LEAD_RIGS]
  const mouth = rig.parts.find((part) => part.id === 'mouth')!
  assert.equal(mouth.art.kind, 'swap')
  const bySrc = new Map(
    sourcesOf(mouth.art).map((source) => [
      source.kind === 'image' ? source.src : '',
      source,
    ]),
  )
  for (const [shape, [w, h]] of Object.entries(shapes)) {
    const src =
      '/monstress-convention/rig/' + lead + '/mouth-' + shape + '.webp'
    assert.deepEqual(webpSize('public' + src), { w, h }, src)
    const source = bySrc.get(src)
    assert.ok(source && source.kind === 'image', src + ' is drawn')
    if (source?.kind === 'image')
      assert.deepEqual(source.sheet, { w, h }, src + ' rig sheet')
  }
  for (const state of ['open', 'blink'])
    assert.ok(
      existsSync(
        repo(
          'public/monstress-convention/rig/' +
            lead +
            '/eyes-' +
            state +
            '.webp',
        ),
      ),
      lead + ' eyes-' + state,
    )
  assert.ok(
    existsSync(repo('public/monstress-convention/rig/' + lead + '/head.webp')),
  )
}
const cutter = read('scripts/cut_monstrique_rig_parts.py')
assert.match(cutter, /'--heads-round', choices=\['r1', 'r2'\], default='r2'/)
assert.match(cutter, /281191 \(r2\)/)
assert.match(cutter, /281192 \(r2\)/)
assert.match(cutter, /parser\.add_argument\('--oh-sheet'/)
assert.match(cutter, /ArtImage 281513/)

console.log('MONSTRIQUE cutscene panels and r2 talk heads verified.')
