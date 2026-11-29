// MONSTRIQUE Chapter Three, Brine Bottoms (utils/monstressConvention/
// chapterThree.ts): the Chapter Two handoff, two or more routes for every
// required clue and every door, the refused early question, graph search to
// "The Real Laguna" in both editions from a fresh start and from seeded random
// walks, scores per edition, edition filtering, Norb's hands-off rule, Room
// 205's reactions, case files, achievements and save back-compat.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CASE_ENDINGS,
  EVIDENCE,
  HOTEL_ROOMS,
  ITEMS,
  TOPICS,
  availableTopics,
  beginChapterThree,
  beginNextChapter,
  chapterMaxScore,
  chapterOf,
  chapterScore,
  maxScore,
  newCase,
  newChapterThree,
  newChapterTwo,
  restoreCase,
  switchInvestigator,
  type CaseAction,
  type CaseEnding,
  type CaseResult,
  type CaseState,
  type RoomId,
} from '../monstressConvention/prologue'
import { chapterTwoMaxScore } from '../monstressConvention/chapterTwo'
import { romanceChoices } from '../monstressConvention/romance'
import {
  CHAPTER_THREE_ENDING,
  CHAPTER_THREE_EVIDENCE,
  CHAPTER_THREE_MATURE_FLAGS,
  CHAPTER_THREE_REQUIRED,
  CHAPTER_THREE_ROOMS,
  CHAPTER_THREE_ROOM_IDS,
  CHAPTER_THREE_SCORE_TABLE,
  CHAPTER_THREE_TOPICS,
  chapterThreeMaxScore,
} from '../monstressConvention/chapterThree'
import {
  MONSTRIQUE_GENERAL_SPEC,
  actionForAudience,
  roomForAudience,
  travelForAudience,
  type MonstriqueAudience,
} from '../monstressConvention/edition'
import { WALK_AREAS, travelRoute } from '../monstressConvention/navigation'
import {
  MONSTRIQUE_ENDINGS,
  achievementsFor,
} from '../monstressConvention/achievements'
import {
  ENDING_ROUTE_NOTES,
  RUN_NOTES,
  missedLeads,
  parseRuns,
  recordRun,
  runEntryFor,
} from '../monstressConvention/runHistory'
import {
  generalSafeCase,
  parseAccountSave,
} from '../monstressConvention/accountSave'
import { DEDUCTIONS, findComparison } from '../monstressConvention/depth'
import { achievementsForGame } from '../achievements/gameAchievements'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'
import {
  CHARACTER_MODELS,
  modelForHotspot,
  speakerOf,
} from '../monstrique/characterModels'
import { monstriqueMoodFor } from '../monstrique/sound'
import {
  CAST_FIGURES,
  CAST_PORTRAITS,
  STAGE_MARKS,
  backdropFor,
} from '../monstrique/stageArt'
import { castRigFor } from '../monstrique/castRigs'

const editions: MonstriqueAudience[] = ['general', 'mature']
const source = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

// --- 1. Rooms, cast, canon and scores ----------------------------------------

assert.equal(CHAPTER_THREE_ROOM_IDS.length, 7)
for (const room of CHAPTER_THREE_ROOM_IDS) {
  assert.equal(HOTEL_ROOMS[room].id, room)
  assert.ok(WALK_AREAS[room], room + ' has a walk area')
  assert.ok(HOTEL_ROOMS[room].district, room + ' names its district')
  assert.ok(HOTEL_ROOMS[room].hotspots.length >= 4, room + ' has things to do')
  for (const hotspot of HOTEL_ROOMS[room].hotspots) {
    assert.ok(hotspot.x >= 0 && hotspot.x <= 100 && hotspot.y <= 100)
    if (hotspot.verbs.includes('talk'))
      assert.ok(modelForHotspot(hotspot.id), 'model for ' + hotspot.id)
  }
}
assert.ok(HOTEL_ROOMS['city-map'].exits.includes('brine-bottoms'))
assert.ok(HOTEL_ROOMS['city-map'].exits.includes('velvet-crypt'))
for (const key of Object.keys(CHAPTER_THREE_EVIDENCE)) assert.ok(EVIDENCE[key])
for (const key of Object.keys(CHAPTER_THREE_TOPICS)) assert.ok(TOPICS[key])
assert.ok(ITEMS['fish-stick-box'] && ITEMS['pawn-ticket'])
for (const id of ['laguna', 'delta', 'cherie', 'coral'] as const) {
  assert.equal(CHARACTER_MODELS[id].general, true, id + ' on the general stage')
  assert.match(CHARACTER_MODELS[id].apparentAge, /adult/)
  assert.equal(modelForHotspot(id)?.id, id)
}
assert.equal(speakerOf('Laguna: Sugar.')?.id, 'laguna')
assert.equal(speakerOf('Delta: Boat.')?.id, 'delta')
assert.equal(speakerOf('Cherie: Hon.')?.id, 'cherie')
assert.equal(speakerOf('Coral: Section nine.')?.id, 'coral')
assert.ok(
  !CHAPTER_THREE_ROOM_IDS.some((room) =>
    HOTEL_ROOMS[room].hotspots.some(
      (hotspot) =>
        /tadpole|froglet|kid|youngling/.test(hotspot.id) &&
        hotspot.verbs.length > 1,
    ),
  ),
  'the brood’s children are scenery: look only, never talk, ask or flirt',
)

// The art pass (round CH3-BRINE-BOTTOMS-R1): every room walks on its own
// delivered painting, the four speaking adults stand on marks inside the
// painted floor, three of them rigged and Coral a cut-out, and the brood have
// no figure, portrait, mark or rig of their own.
for (const room of CHAPTER_THREE_ROOM_IDS) {
  const art = backdropFor(room)
  assert.ok(art && art.artImageId >= 281531 && art.artImageId <= 281537, room)
  assert.ok(WALK_AREAS[room].depth, room + ' perspective fitted')
}
for (const id of ['laguna', 'delta', 'cherie', 'coral'] as const) {
  const room = CHAPTER_THREE_ROOM_IDS.find((entry) =>
    HOTEL_ROOMS[entry].hotspots.some((hotspot) => hotspot.id === id),
  )!
  const mark = STAGE_MARKS[id]
  assert.ok(mark, id + ' has a mark')
  assert.ok(
    WALK_AREAS[room].floor.some(
      (rect) =>
        mark.x >= rect.x &&
        mark.x <= rect.x + rect.w &&
        mark.y >= rect.y &&
        mark.y <= rect.y + rect.h,
    ),
    id + ' stands on the painted floor of ' + room,
  )
  assert.ok(CAST_FIGURES[id], id + ' cut-out')
  assert.ok(CAST_PORTRAITS[id]?.neutral, id + ' portrait')
  assert.equal(Boolean(castRigFor(id)), id !== 'coral', id + ' rig')
}
for (const key of [
  ...Object.keys(CAST_FIGURES),
  ...Object.keys(CAST_PORTRAITS),
  ...Object.keys(STAGE_MARKS),
])
  assert.doesNotMatch(key, /tadpole|froglet|tween|teen|kid|brood/, key)
for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC])
  assert.equal(
    spec.endings.find((ending) => ending.id === 'real-laguna')?.art.src,
    '/monstress-convention/endings/real-laguna.webp',
    spec.id + ' shows the Real Laguna plate',
  )

// Spoiler rule: nothing in Chapter Three names the Countess, and nothing
// clears or convicts anyone.
const chapterSource = source('utils/monstressConvention/chapterThree.ts')
assert.doesNotMatch(chapterSource, /draculina|countess/i)
assert.doesNotMatch(chapterSource, /\bMarta\b/)
assert.doesNotMatch(
  JSON.stringify(CHAPTER_THREE_ROOMS) +
    JSON.stringify(CHAPTER_THREE_EVIDENCE) +
    JSON.stringify(CHAPTER_THREE_TOPICS),
  /draculina|countess|vampire/i,
)
assert.match(chapterSource, /Accounted for, not acquitted/)

assert.equal(chapterThreeMaxScore('mature'), 74, 'seventy-four, for 1974')
assert.equal(chapterThreeMaxScore('general'), 70)
assert.equal(maxScore('mature'), 205, 'Chapter One keeps its 205')
assert.equal(chapterTwoMaxScore('mature'), 64, 'Chapter Two keeps its 64')
assert.equal(chapterTwoMaxScore('general'), 60)
for (const row of CHAPTER_THREE_SCORE_TABLE.filter((row) => row.mature))
  assert.ok(CHAPTER_THREE_MATURE_FLAGS.includes(row.key), row.key)

for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC]) {
  assert.ok(spec.endings.some((ending) => ending.id === 'real-laguna'))
  assert.ok(spec.acts.some((act) => act.id === 3))
  for (const id of ['hosed-gold', 'number-three', 'not-laguna'])
    assert.ok(
      spec.moments.some((moment) => moment.id === id),
      spec.id + ' ' + id,
    )
}
assert.ok(
  MONSTRIQUE_ENDINGS.includes('real-laguna'),
  'Every Front Page counts the bayou',
)
const catalog = new Set(
  achievementsForGame('monstress-convention').map((entry) => entry.code),
)
for (const code of [
  'monstress-convention-hosed-gold',
  'monstress-convention-talent-share',
  'monstress-convention-number-three',
  'monstress-convention-ending-real-laguna',
])
  assert.ok(catalog.has(code), code)
for (const id of ['number-three', 'face-sold-twice', 'paint-has-edges'])
  assert.equal(DEDUCTIONS[id]?.chapter, 3, id)
assert.ok(findComparison('pommel-five', 'pawned-hexblade'))

// --- 2. The handoff from Chapter Two -----------------------------------------

const twoFiled: CaseState = {
  ...newChapterThree(3),
  chapter: 2,
  filed: ['lead-earned'],
  flags: newChapterThree(3).flags.filter((flag) => flag !== 'bayou-lead'),
  room: 'francesca-lab',
  ending: null,
}
for (const ending of CASE_ENDINGS) {
  const result = beginChapterThree({ ...twoFiled, ending })
  const opens = ending === 'five-knives'
  assert.equal(result.changed, opens, 'Chapter Three from ' + ending)
  if (!opens) continue
  assert.equal(chapterOf(result.state), 3)
  assert.deepEqual(result.state.filed, ['lead-earned', 'five-knives'])
  assert.equal(result.state.ending, null)
  assert.equal(result.state.room, 'city-map')
  assert.ok(result.state.flags.includes('bayou-lead'))
  for (const clue of twoFiled.evidence)
    assert.ok(result.state.evidence.includes(clue), 'keeps ' + clue)
  assert.match(result.line, /Brine Bottoms/)
  assert.deepEqual(
    beginNextChapter({ ...twoFiled, ending }).state,
    result.state,
    'the ending card continues with the same handoff',
  )
  assert.equal(beginChapterThree(result.state).changed, false)
}
assert.equal(beginChapterThree(newChapterTwo(2)).changed, false)
for (const edition of editions) {
  for (const start of [
    { ...newCase(2), flags: ['city-lead'], room: 'city-map' as RoomId },
    newChapterTwo(2),
  ])
    for (const room of ['brine-bottoms', 'velvet-crypt'] as RoomId[])
      assert.equal(
        travelForAudience(start, room, edition).changed,
        false,
        `${room} stays shut before Chapter Three`,
      )
  const three = newChapterThree(2)
  for (const room of ['drive-in', 'science-cinema'] as RoomId[]) {
    const result = travelForAudience(three, room, edition)
    assert.equal(result.changed, false, room + ' is filed')
    assert.match(result.line, /Chapter Two is filed/)
  }
}

// --- 3. Two routes per required clue and per door, in both editions ---------

function player(edition: MonstriqueAudience, start = newChapterThree(5)) {
  let state = start
  const apply = (result: CaseResult, label: string) => {
    assert.equal(result.changed, true, `${edition}: ${label}: ${result.line}`)
    state = result.state
  }
  return {
    get state() {
      return state
    },
    act(
      verb: CaseAction['verb'],
      target: string,
      extra: Partial<CaseAction> = {},
    ) {
      apply(
        actionForAudience(state, { verb, target, ...extra }, edition),
        verb + ' ' + target + (extra.topic ? ':' + extra.topic : ''),
      )
    },
    refused(verb: CaseAction['verb'], target: string, extra = {}) {
      const before = state
      const result = actionForAudience(
        state,
        { verb, target, ...extra },
        edition,
      )
      assert.equal(result.changed, false, verb + ' ' + target + ' refused')
      assert.equal(result.state, before, 'a refusal changes nothing')
      return result.line
    },
    go(room: RoomId) {
      if (state.room === room) return
      apply(
        travelRoute(state, room, (here, there) =>
          travelForAudience(here, there, edition),
        ),
        'travel ' + room,
      )
    },
    swap() {
      apply(switchInvestigator(state), 'switch')
    },
  }
}
type Player = ReturnType<typeof player>
const holds = (p: Player, key: string) =>
  p.state.evidence.includes(key) ||
  p.state.flags.includes(key) ||
  p.state.inventory.includes(key)

function meet(p: Player, who: 'laguna' | 'delta' | 'cherie'): void {
  p.go(
    who === 'laguna'
      ? 'brine-bottoms'
      : who === 'delta'
        ? 'bait-shop'
        : 'gator-bait-bar',
  )
  if (!holds(p, who + '-met')) p.act('talk', who)
}
function withCrypt(p: Player): void {
  if (holds(p, 'crypt-lead')) return
  p.go('gator-bait-bar')
  p.act('look', 'bar-tv')
}
function withBox(p: Player): void {
  if (holds(p, 'fish-stick-box')) return
  p.go('bait-shop')
  p.act('take', 'bait-freezer')
}

const ROUTES: Record<string, Array<[string, (p: Player) => void]>> = {
  'reversed-credit': [
    [
      'the hosed gold records',
      (p) => {
        p.go('brine-bottoms')
        p.refused('photograph', 'gold-records')
        p.act('use', 'garden-hose')
        p.act('photograph', 'gold-records')
      },
    ],
    [
      'the Velvet Crypt sleeve in the mirror wall',
      (p) => {
        withCrypt(p)
        p.go('velvet-crypt')
        p.refused('use', 'mirror-wall')
        p.act('look', 'crypt-sleeve')
        p.act('photograph', 'mirror-wall')
      },
    ],
    [
      'Norb reads the sleeve, Iris holds it to the mirror',
      (p) => {
        withCrypt(p)
        p.go('velvet-crypt')
        p.swap()
        p.act('look', 'crypt-sleeve')
        p.swap()
        p.act('use', 'mirror-wall')
      },
    ],
  ],
  'lagoon-lass': [
    [
      'the statement coasters on Laguna’s table',
      (p) => {
        meet(p, 'laguna')
        p.act('use', 'garden-hose')
        p.go('laguna-trailer')
        p.act('photograph', 'statement-coasters')
      },
    ],
    [
      'the fine print on a bait-shop box',
      (p) => {
        withBox(p)
        p.act('combine', 'camera', { item: 'fish-stick-box' })
      },
    ],
    [
      'Harker File #3 in Room 205',
      (p) => {
        p.go('odette-room')
        p.act('ask', 'odette-ghost', { topic: 'harker-file-three' })
        assert.ok(holds(p, 'harker-file-3'))
      },
    ],
  ],
  'lookalike-contract': [
    [
      'Cherie’s gossip and the stage door',
      (p) => {
        meet(p, 'cherie')
        p.act('ask', 'cherie', { topic: 'fake-laguna' })
        p.go('crypt-dressing-room')
        p.act('photograph', 'dressing-drawer')
      },
    ],
    [
      'Delta’s boat up the canal',
      (p) => {
        meet(p, 'delta')
        p.go('airboat-dock')
        p.refused('use', 'airboat')
        p.go('bait-shop')
        p.act('ask', 'delta', { topic: 'boat-route' })
        p.go('airboat-dock')
        p.act('use', 'airboat')
        p.go('crypt-dressing-room')
        assert.ok(!holds(p, 'cherie-met'), 'no gossip needed')
        p.act('photograph', 'dressing-drawer')
      },
    ],
    [
      'Coral sees the real Laguna on a fish-stick box',
      (p) => {
        withBox(p)
        withCrypt(p)
        p.go('velvet-crypt')
        p.act('use', 'coral', { item: 'fish-stick-box' })
        assert.ok(holds(p, 'coral-told'))
        assert.ok(holds(p, 'fish-stick-box'), 'the box is shown, not spent')
      },
    ],
  ],
  'pawned-hexblade': [
    [
      'Delta opens the case',
      (p) => {
        meet(p, 'delta')
        p.refused('photograph', 'pawn-case')
        p.act('ask', 'delta', { topic: 'pawned-knife' })
        p.act('photograph', 'pawn-case')
      },
    ],
    [
      'Mama’s ticket from the porch',
      (p) => {
        meet(p, 'laguna')
        p.act('ask', 'laguna', { topic: 'pawned-knife' })
        p.go('bait-shop')
        p.act('use', 'pawn-case', { item: 'pawn-ticket' })
      },
    ],
    [
      'the ticket in the guitar case',
      (p) => {
        meet(p, 'delta')
        p.act('ask', 'delta', { topic: 'laguna' })
        p.go('laguna-trailer')
        p.act('take', 'guitar-case')
        p.go('bait-shop')
        p.act('use', 'delta', { item: 'pawn-ticket' })
      },
    ],
  ],
  'trailer-welcome': [
    [
      'the hose',
      (p) => {
        meet(p, 'laguna')
        p.act('use', 'garden-hose')
      },
    ],
    [
      'Delta vouches',
      (p) => {
        meet(p, 'delta')
        p.act('ask', 'delta', { topic: 'laguna' })
      },
    ],
    [
      'Cherie vouches',
      (p) => {
        meet(p, 'cherie')
        p.act('ask', 'cherie', { topic: 'laguna' })
      },
    ],
  ],
  'crypt-lead': [
    [
      'Laguna’s song',
      (p) => {
        meet(p, 'laguna')
        p.act('ask', 'laguna', { topic: 'lagoon-lullaby' })
      },
    ],
    [
      'the TV over the bar',
      (p) => {
        p.go('gator-bait-bar')
        p.act('look', 'bar-tv')
      },
    ],
    [
      'Delta’s canal route',
      (p) => {
        meet(p, 'delta')
        p.act('ask', 'delta', { topic: 'boat-route' })
      },
    ],
  ],
  'backstage-access': [
    [
      'Cherie',
      (p) => {
        meet(p, 'cherie')
        p.act('ask', 'cherie', { topic: 'fake-laguna' })
      },
    ],
    [
      'the airboat',
      (p) => {
        meet(p, 'delta')
        p.act('ask', 'delta', { topic: 'boat-route' })
        p.go('airboat-dock')
        p.act('use', 'airboat')
      },
    ],
  ],
}

for (const edition of editions)
  for (const [key, routes] of Object.entries(ROUTES)) {
    assert.ok(routes.length >= 2, key + ' has two routes')
    for (const [name, route] of routes) {
      const p = player(edition)
      assert.ok(!holds(p, key), key + ' starts missing')
      route(p)
      assert.ok(holds(p, key), `${edition}: ${key} via ${name}`)
    }
  }

// Locked doors say how to open them and change nothing.
for (const edition of editions) {
  const p = player(edition)
  p.go('brine-bottoms')
  for (const room of ['laguna-trailer', 'velvet-crypt'] as RoomId[]) {
    const result = travelRoute(p.state, room, (here, there) =>
      travelForAudience(here, there, edition),
    )
    assert.equal(result.changed, false, room + ' starts shut')
    assert.equal(result.state, p.state)
  }
  meet(p, 'delta')
  p.go('airboat-dock')
  const canal = travelForAudience(p.state, 'crypt-dressing-room', edition)
  assert.equal(canal.changed, false, 'the canal needs Delta')
  assert.match(canal.line, /Delta: /)
}

// The finale: Laguna will not say it until all four clues are in.
function fileChapterThree(edition: MonstriqueAudience, seed = 5): Player {
  const p = player(edition, newChapterThree(seed))
  ROUTES['reversed-credit']![0]![1](p)
  ROUTES['lagoon-lass']![1]![1](p)
  ROUTES['pawned-hexblade']![0]![1](p)
  meet(p, 'laguna')
  p.go('brine-bottoms')
  const line = p.refused('ask', 'laguna', { topic: 'real-laguna' })
  assert.match(line, /^Laguna: /)
  assert.match(line, /Norb: We still need the look-alike’s contract\.$/)
  assert.ok(availableTopics(p.state, 'laguna').includes('real-laguna'))
  ROUTES['lookalike-contract']![0]![1](p)
  p.go('brine-bottoms')
  p.act('ask', 'laguna', { topic: 'real-laguna' })
  return p
}

for (const edition of editions) {
  const p = fileChapterThree(edition)
  for (const clue of CHAPTER_THREE_REQUIRED) assert.ok(holds(p, clue), clue)
  assert.equal(p.state.ending, CHAPTER_THREE_ENDING)
  const last = p.state.transcript.at(-1)!
  assert.match(last, /That girl ain’t me/)
  assert.match(last, /Fang Heights/)
  assert.match(last, /Accounted for, not acquitted/)
  assert.doesNotMatch(last, /draculina|countess|Marta/i)
  assert.equal(
    actionForAudience(
      p.state,
      { verb: 'look', target: 'gold-records' },
      edition,
    ).line,
    'Chapter Three has gone to press.',
  )
  assert.equal(monstriqueMoodFor(p.state, true), 'ending-lead')
  assert.ok(chapterScore(p.state, edition) > 40)
  assert.equal(chapterMaxScore(p.state, edition), chapterThreeMaxScore(edition))
  assert.ok(generalSafeCase(p.state), 'the scripted run is general-safe')

  // Case file and achievements for the chapter.
  const at = '2026-11-28T18:00:00.000Z'
  const run = runEntryFor(p.state, edition, at)!
  assert.equal(run.ending, 'real-laguna')
  assert.equal(run.maxScore, chapterThreeMaxScore(edition))
  assert.equal(run.score, chapterScore(p.state, edition))
  for (const note of [...run.notes, ...missedLeads(run).map(String)])
    assert.ok(
      !(note in RUN_NOTES) ||
        (RUN_NOTES as Record<string, { chapter?: number }>)[note]!.chapter ===
          3,
      note + ' belongs to Chapter Three',
    )
  assert.ok(missedLeads(run).length > 0)
  assert.ok(ENDING_ROUTE_NOTES['real-laguna'].length > 30)
  const two = runEntryFor(
    { ...newChapterTwo(3), ending: 'five-knives' },
    edition,
    '2026-11-28T17:00:00.000Z',
  )!
  assert.equal(two.maxScore, chapterTwoMaxScore(edition))
  const files = recordRun([two], p.state, edition, at)
  assert.deepEqual(
    parseRuns(JSON.parse(JSON.stringify(files)), edition),
    files,
    'Chapter Two and Chapter Three case files both survive a reload',
  )
  const before = {
    ...p.state,
    ending: null,
    flags: p.state.flags.filter((flag) => flag !== 'chapter-three-filed'),
  }
  const codes = achievementsFor(before, p.state, ['real-laguna'])
  assert.ok(codes.includes('monstress-convention-ending-real-laguna'))
  assert.ok(!codes.includes('monstress-convention-all-endings'))
  assert.ok(!codes.includes('monstress-convention-full-file'))
  const all = achievementsFor(before, p.state, [...MONSTRIQUE_ENDINGS])
  assert.ok(all.includes('monstress-convention-all-endings'))
  assert.ok(!all.includes('monstress-convention-both-endings'))
  assert.ok(restoreCase(JSON.parse(JSON.stringify(p.state))))
}

// Room 205 reacts to the bayou and hands over Harker File #3.
for (const edition of editions) {
  const p = player(edition)
  p.go('odette-room')
  assert.ok(
    !availableTopics(p.state, 'violet-ghost').includes('brine-findings'),
    'nothing to react to yet',
  )
  assert.ok(
    availableTopics(p.state, 'odette-ghost').includes('harker-file-three'),
  )
  p.act('ask', 'odette-ghost', { topic: 'harker-file-three' })
  assert.ok(holds(p, 'harker-file-3') && holds(p, 'lagoon-lass'))
  assert.match(p.state.transcript.at(-1)!, /File Three/)
  ROUTES['pawned-hexblade']![0]![1](p)
  p.go('odette-room')
  p.act('ask', 'violet-ghost', { topic: 'brine-findings' })
  assert.ok(holds(p, 'ghosts-heard-brine'))
  assert.match(p.state.transcript.at(-1)!, /Ours had a 5/)
  p.act('ask', 'odette-ghost', { topic: 'brine-findings' })
  p.go('investigators-room')
  p.act('ask', 'nico', { topic: 'brine-findings' })
  assert.match(p.state.transcript.at(-1)!, /not acquitted/)
  const desk = p.refused('use', 'desk')
  assert.match(desk, /Laguna Brine/)
}

// Favours: gratitude only, never a gate. Flirt payoffs are mature-only.
{
  const p = player('mature')
  withBox(p)
  p.go('airboat-dock')
  p.act('use', 'boudreaux', { item: 'fish-stick-box' })
  assert.equal(p.state.gratitude.delta, 1)
  p.refused('use', 'boudreaux', { item: 'fish-stick-box' })
  meet(p, 'cherie')
  p.act('use', 'cherie', { item: 'camera' })
  assert.equal(p.state.gratitude.cherie, 1)
  p.act('flirt', 'cherie')
  p.act('flirt', 'cherie', { topic: 'yes' })
  assert.ok(holds(p, 'cherie-kiss'))
  meet(p, 'delta')
  p.act('flirt', 'delta')
  assert.ok(!holds(p, 'delta-spin'), 'Delta asks first')
  p.act('flirt', 'delta', { topic: 'yes' })
  assert.ok(holds(p, 'delta-spin'))
  meet(p, 'laguna')
  p.act('flirt', 'laguna')
  assert.match(p.state.transcript.at(-1)!, /Sit down and have a fish stick/)
  assert.equal(generalSafeCase(p.state), false)
  assert.equal(
    chapterScore(p.state, 'mature') - chapterScore(p.state, 'general'),
    4,
  )
}

// --- 4. Norb never handles items --------------------------------------------

for (const edition of editions) {
  const p = player(edition)
  withBox(p)
  meet(p, 'laguna')
  p.act('ask', 'laguna', { topic: 'pawned-knife' })
  p.swap()
  for (const room of CHAPTER_THREE_ROOM_IDS) {
    const state: CaseState = {
      ...p.state,
      room,
      flags: [
        ...p.state.flags,
        'trailer-welcome',
        'crypt-lead',
        'backstage-access',
        'airboat-ride',
        'records-hosed',
        'sleeve-backwards',
        'pawn-case-open',
      ],
    }
    for (const hotspot of roomForAudience(room, edition).hotspots) {
      for (const verb of ['take', 'use', 'photograph'] as const) {
        const result = actionForAudience(
          state,
          { verb, target: hotspot.id },
          edition,
        )
        assert.equal(result.changed, false, `Norb ${verb} ${hotspot.id}`)
      }
      for (const item of state.inventory)
        assert.equal(
          actionForAudience(
            state,
            { verb: 'use', target: hotspot.id, item },
            edition,
          ).changed,
          false,
          `Norb uses ${item} on ${hotspot.id}`,
        )
    }
    assert.equal(
      actionForAudience(
        state,
        { verb: 'combine', item: 'camera', target: 'fish-stick-box' },
        edition,
      ).changed,
      false,
    )
  }
}

// --- 5. Edition filtering ----------------------------------------------------

for (const room of CHAPTER_THREE_ROOM_IDS) {
  const view = roomForAudience(room, 'general')
  assert.equal(view.hotspots.length, HOTEL_ROOMS[room].hotspots.length)
  for (const hotspot of view.hotspots)
    assert.ok(!hotspot.verbs.includes('flirt'))
}
assert.ok(
  roomForAudience('city-map', 'general').exits.includes('brine-bottoms'),
)
assert.ok(roomForAudience('city-map', 'general').exits.includes('velvet-crypt'))
{
  const p = player('general')
  meet(p, 'cherie')
  for (const topic of ['iris-neck', 'iris-tattoo'])
    assert.equal(
      actionForAudience(
        p.state,
        { verb: 'ask', target: 'cherie', topic },
        'general',
      ).changed,
      false,
      topic + ' is mature-only',
    )
  assert.equal(
    actionForAudience(p.state, { verb: 'flirt', target: 'cherie' }, 'general')
      .changed,
    false,
  )
  for (const flag of CHAPTER_THREE_MATURE_FLAGS)
    assert.equal(
      parseAccountSave(
        {
          version: 1,
          savedAt: '2026-11-28T18:00:00.000Z',
          case: { ...newChapterThree(1), flags: [flag] },
          kit: null,
        },
        'general',
      ),
      null,
      flag + ' never enters a general account save',
    )
}

// --- 6. Graph search: no lockouts, from a fresh start and random walks -------

function offered(state: CaseState, edition: MonstriqueAudience) {
  const steps: Array<() => CaseResult> = []
  const room = roomForAudience(state.room, edition)
  for (const exit of room.exits)
    steps.push(() => travelForAudience(state, exit, edition))
  steps.push(() => switchInvestigator(state))
  for (const hotspot of room.hotspots) {
    for (const verb of hotspot.verbs) {
      if (verb === 'walk') continue
      if (verb === 'ask') {
        for (const topic of availableTopics(state, hotspot.id))
          steps.push(() =>
            actionForAudience(
              state,
              { verb, target: hotspot.id, topic },
              edition,
            ),
          )
        continue
      }
      steps.push(() =>
        actionForAudience(state, { verb, target: hotspot.id }, edition),
      )
    }
    for (const item of state.inventory)
      steps.push(() =>
        actionForAudience(
          state,
          { verb: 'use', target: hotspot.id, item },
          edition,
        ),
      )
  }
  for (const item of state.inventory)
    for (const other of state.inventory)
      if (item !== other)
        steps.push(() =>
          actionForAudience(
            state,
            { verb: 'combine', item, target: other },
            edition,
          ),
        )
  // Side content the stage also offers: banter, hanging out and, in the
  // mature edition, saying yes when someone asks.
  steps.push(() =>
    actionForAudience(
      state,
      { verb: 'talk', target: 'banter', topic: 'banter' },
      edition,
    ),
  )
  for (const hotspot of room.hotspots) {
    steps.push(() =>
      actionForAudience(
        state,
        { verb: 'talk', target: hotspot.id, topic: 'friend' },
        edition,
      ),
    )
    for (const choice of romanceChoices(state, hotspot.id, true))
      if (choice.answer === 'yes')
        steps.push(() =>
          actionForAudience(
            state,
            { verb: 'flirt', target: hotspot.id, topic: 'yes' },
            edition,
          ),
        )
  }
  return steps
}

const known = (state: CaseState) =>
  state.flags.length +
  state.evidence.length +
  state.topics.length +
  state.inventory.length +
  state.asked.length +
  Object.values(state.gratitude).reduce((sum, level) => sum + level, 0)

const ROOMS = Object.keys(HOTEL_ROOMS) as RoomId[]

/** Greedy closure: take every new non-ending action until nothing changes. */
function closure(start: CaseState, edition: MonstriqueAudience) {
  let state = start
  const endings = new Set<CaseEnding>()
  const tried = new Set<string>()
  const lines: string[] = []
  for (let guard = 0; guard < 4000; guard++) {
    let moved = false
    for (const step of offered(state, edition)) {
      const result = step()
      if (!result.changed) continue
      if (result.state.ending) {
        endings.add(result.state.ending)
        lines.push(result.line)
        continue
      }
      if (known(result.state) > known(state)) {
        if (CHAPTER_THREE_ROOM_IDS.includes(result.state.room as never))
          lines.push(result.line)
        state = result.state
        moved = true
        break
      }
    }
    if (moved) continue
    const fact = [state.room, state.actor, known(state)].join('|')
    if (!tried.has(fact + '>swap')) {
      tried.add(fact + '>swap')
      state = switchInvestigator(state).state
      continue
    }
    let walked = false
    for (const target of ROOMS) {
      if (target === state.room || tried.has(fact + '>' + target)) continue
      tried.add(fact + '>' + target)
      const result = travelRoute(state, target, (here, there) =>
        travelForAudience(here, there, edition),
      )
      if (result.changed && !result.state.ending) {
        state = result.state
        walked = true
        break
      }
    }
    if (!walked) break
  }
  return { state, endings, lines }
}

function random(seed: number) {
  let value = seed
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648
    return value / 2147483648
  }
}

for (const edition of editions) {
  const fresh = closure(newChapterThree(1), edition)
  assert.deepEqual([...fresh.endings], ['real-laguna'], edition + ' fresh')
  // Every scored row is reachable; only the filing itself waits for the ending.
  assert.equal(
    chapterScore(fresh.state, edition) + 6,
    chapterThreeMaxScore(edition),
    edition + ': every Chapter Three point can be earned',
  )
  const said = fresh.lines.join(' ')
  assert.ok(said.length > 4000, 'Chapter Three lines were collected')
  assert.doesNotMatch(said, /draculina|countess/i, edition + ' spoiler-free')
  if (edition === 'general') {
    assert.ok(generalSafeCase(fresh.state))
    assert.doesNotMatch(said, /kiss|necker|hickey|eight months/i)
    for (const flag of CHAPTER_THREE_MATURE_FLAGS)
      assert.ok(!fresh.state.flags.includes(flag))
    assert.ok(!fresh.state.flags.some((flag) => flag.startsWith('flirted-')))
  }
  for (let walk = 1; walk <= 16; walk++) {
    const roll = random(walk * 104729 + 3)
    let state = newChapterThree(walk)
    for (let step = 0; step < 80; step++) {
      const options = offered(state, edition)
        .map((next) => next())
        .filter((result) => result.changed && !result.state.ending)
      if (!options.length) break
      state = options[Math.floor(roll() * options.length)]!.state
    }
    const rest = closure(state, edition)
    assert.ok(
      rest.endings.has('real-laguna'),
      `${edition} walk ${walk}: Chapter Three stays winnable (${state.room})`,
    )
    if (edition === 'general') assert.ok(generalSafeCase(rest.state))
  }
}

// Moods: the bayou and the crypt have their own themes.
assert.equal(
  monstriqueMoodFor({ room: 'brine-bottoms', ending: null }, true),
  'bayou',
)
assert.equal(
  monstriqueMoodFor({ room: 'velvet-crypt', ending: null }, true),
  'crypt',
)

// --- 7. Saves ----------------------------------------------------------------

// Old Chapter One and Chapter Two saves load exactly as they were.
const oldOne = { ...newCase(4), room: 'front-office' as RoomId }
assert.deepEqual(restoreCase(JSON.parse(JSON.stringify(oldOne))), oldOne)
const oldTwo = { ...newChapterTwo(4), room: 'snack-bar' as RoomId }
const keptTwo = restoreCase(JSON.parse(JSON.stringify(oldTwo)))!
assert.deepEqual(keptTwo, oldTwo)
assert.equal(chapterOf(keptTwo), 2)

const midway = fileChapterThree('general').state
assert.equal(midway.version, 3, 'saves stay version 3')
const roundTrip = restoreCase(JSON.parse(JSON.stringify(midway)))!
assert.deepEqual(roundTrip, midway)
assert.equal(roundTrip.chapter, 3)
assert.deepEqual(roundTrip.filed, ['lead-earned', 'five-knives'])
assert.equal(roundTrip.ending, 'real-laguna')
// Chapter Four needs Chapter Three filed first, so this save stays in Three.
assert.equal(chapterOf(restoreCase({ ...midway, chapter: 4 })!), 3)
assert.equal(chapterOf(restoreCase({ ...midway, chapter: 5 })!), 3)
assert.equal(chapterOf(restoreCase({ ...midway, chapter: 6 })!), 3)
assert.equal(restoreCase({ ...midway, chapter: 7 }), null)
assert.equal(restoreCase({ ...midway, filed: ['nope'] }), null)

// A hand-edited Chapter Three save without a filed Chapter Two falls back a
// chapter and never strands Iris in a Chapter Three room.
const forged = restoreCase({
  ...midway,
  filed: ['lead-earned'],
  room: 'crypt-dressing-room',
  ending: null,
})!
assert.equal(chapterOf(forged), 2)
assert.ok(!CHAPTER_THREE_ROOM_IDS.includes(forged.room as never))
const fresh3 = newChapterThree(2)
assert.equal(
  restoreCase({ ...fresh3, room: 'laguna-trailer' })!.room,
  'brine-bottoms',
  'the trailer needs a welcome',
)
assert.equal(
  restoreCase({ ...fresh3, room: 'crypt-dressing-room' })!.room,
  'city-map',
  'and the dressing room a knock and a lead',
)
assert.equal(
  restoreCase({
    ...fresh3,
    flags: [...fresh3.flags, 'crypt-lead'],
    room: 'crypt-dressing-room',
  })!.room,
  'velvet-crypt',
)
assert.equal(
  restoreCase({ ...fresh3, ending: 'five-knives' })!.ending,
  null,
  'an ending belongs to its chapter',
)
assert.equal(
  restoreCase({ ...newChapterTwo(2), ending: 'real-laguna' })!.ending,
  null,
)
// Gratitude from Chapter Three is validated like every other grace.
assert.equal(
  restoreCase({ ...fresh3, gratitude: { delta: 9 } })!.gratitude.delta,
  1,
)
assert.equal(restoreCase({ ...fresh3, gratitude: { earl: 1 } }), null)

assert.ok(
  parseAccountSave(
    {
      version: 1,
      savedAt: '2026-11-28T18:00:00.000Z',
      case: midway,
      kit: null,
    },
    'general',
  ),
  'a general Chapter Three case syncs to the account',
)

const workflow = source('.github/workflows/contract-tests.yml')
assert.match(
  workflow,
  /run: npx tsx utils\/scripts\/verifyMonstriqueChapter3\.test\.ts/,
  'runs in CI',
)

console.log(
  `Monstrique Chapter Three: Brine Bottoms handoff, ${Object.keys(ROUTES).length} keys with two or more routes, both editions to "The Real Laguna" (${chapterThreeMaxScore('mature')} mature, ${chapterThreeMaxScore('general')} general), random walks, Norb hands-off, Room 205, case files and saves passed`,
)
