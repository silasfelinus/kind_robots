// MONSTRIQUE Chapter Five, Six Decades of Screams (utils/monstressConvention/
// chapterFive.ts): the Chapter Four handoff, two or more routes for every
// required clue and every door, the refused early question, the refused
// accusation ("Little Miss Scapegoat" changes nothing), graph search to
// "Little Miss Nobody" in both editions from a fresh start and from seeded
// random walks, scores per edition, edition filtering (no mature content in
// the general edition), Norb's hands-off rule, Room 205's reactions, the
// spoiler rule (everything points at Marta, nobody is convicted or cleared,
// the Countess is never named), the caps (no new badge or scrapbook page),
// case files and save back-compat.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CASE_ENDINGS,
  EVIDENCE,
  HOTEL_ROOMS,
  ITEMS,
  KIT_ENDINGS,
  OFF_KIT_ENDINGS,
  TOPICS,
  availableTopics,
  beginChapterFive,
  beginNextChapter,
  chapterMaxScore,
  chapterOf,
  chapterScore,
  maxScore,
  newCase,
  newChapterFive,
  newChapterFour,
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
import { chapterThreeMaxScore } from '../monstressConvention/chapterThree'
import { chapterFourMaxScore } from '../monstressConvention/chapterFour'
import {
  CHAPTER_FIVE_ENDING,
  CHAPTER_FIVE_ENDING_TITLE,
  CHAPTER_FIVE_EVIDENCE,
  CHAPTER_FIVE_ITEMS,
  CHAPTER_FIVE_MATURE_FLAGS,
  CHAPTER_FIVE_REQUIRED,
  CHAPTER_FIVE_ROOMS,
  CHAPTER_FIVE_ROOM_IDS,
  CHAPTER_FIVE_SCORE_TABLE,
  CHAPTER_FIVE_TOPICS,
  chapterFiveMaxScore,
} from '../monstressConvention/chapterFive'
import { romanceChoices } from '../monstressConvention/romance'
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
import { DEDUCTIONS } from '../monstressConvention/depth'
import { achievementsForGame } from '../achievements/gameAchievements'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'
import { auditPlaybookKit } from '../playbookKit/budget'
import {
  CHARACTER_MODELS,
  modelForHotspot,
  speakerOf,
} from '../monstrique/characterModels'
import { monstriqueMoodFor } from '../monstrique/sound'

const editions: MonstriqueAudience[] = ['general', 'mature']
const source = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

/**
 * A line that names a culprit, settles the case or clears anybody. Chapter
 * Five never does: everything points at Marta and nothing is proven.
 */
const SPOILER =
  /killer is|culprit|\bguilty\b|\binnocent\b|(?:draculina|countess|she|marta|siobhan|albina) (?:killed|murdered|did it|is cleared|was cleared)|stabbed (?:odette|violet|them)|murderer is/i

// --- 1. Rooms, cast, canon, caps and scores ----------------------------------

assert.equal(CHAPTER_FIVE_ROOM_IDS.length, 5)
for (const room of CHAPTER_FIVE_ROOM_IDS) {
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
// Every hotspot coordinate lives in one table for the art pass to re-place.
assert.deepEqual(
  Object.keys(CHAPTER_FIVE_ROOMS).sort(),
  [...CHAPTER_FIVE_ROOM_IDS].sort(),
)
for (const room of ['exhibit-hall', 'pack-dive-bar', 'sewer-tunnel'] as const)
  assert.ok(HOTEL_ROOMS['city-map'].exits.includes(room), room + ' on the map')
for (const key of Object.keys(CHAPTER_FIVE_EVIDENCE)) assert.ok(EVIDENCE[key])
for (const key of Object.keys(CHAPTER_FIVE_TOPICS)) assert.ok(TOPICS[key])
for (const key of Object.keys(CHAPTER_FIVE_ITEMS)) assert.ok(ITEMS[key])
for (const id of ['siobhan', 'nyx', 'albina', 'vixie'] as const) {
  assert.equal(CHARACTER_MODELS[id].general, true, id + ' on the general stage')
  assert.match(CHARACTER_MODELS[id].apparentAge, /adult|mature/)
  assert.equal(modelForHotspot(id)?.id, id)
}
assert.equal(modelForHotspot('dolores-dealer')?.id, 'dolores', 'one Dolores')
assert.ok(CHARACTER_MODELS.albina.never.includes('human face'))
assert.match(
  CHARACTER_MODELS.vixie.role,
  /canonical, approved by Silas 2026-11-29/,
  'Vixie is canonical',
)
assert.equal(speakerOf('Siobhan: Hen.')?.id, 'siobhan')
assert.equal(speakerOf('Nyx: Darling.')?.id, 'nyx')
assert.equal(speakerOf('Albina: Darling.')?.id, 'albina')
assert.equal(speakerOf('Vixie: Hi!')?.id, 'vixie')
// Norb is alive and never a ghost; the ghosts are Odette and Violet.
assert.equal(CHARACTER_MODELS.norb.sprite.ghost ?? false, false)

// Scores: 104 mature, 100 general; earlier chapters unchanged.
assert.equal(chapterFiveMaxScore('mature'), 104)
assert.equal(chapterFiveMaxScore('general'), 100)
for (const row of CHAPTER_FIVE_SCORE_TABLE.filter((row) => row.mature))
  assert.ok(CHAPTER_FIVE_MATURE_FLAGS.includes(row.key), row.key)
assert.equal(maxScore('mature'), 205)
assert.equal(chapterTwoMaxScore('mature'), 64)
assert.equal(chapterTwoMaxScore('general'), 60)
assert.equal(chapterThreeMaxScore('mature'), 74)
assert.equal(chapterThreeMaxScore('general'), 70)
assert.equal(chapterFourMaxScore('mature'), 94)
assert.equal(chapterFourMaxScore('general'), 90)

// Caps (Silas, 2026-11-29: "Go ahead and add limits as needed"): the items
// held back while MONSTRIQUE sat at its caps now ship on its per-game
// allowances: four badges, the "Gone for Ice" moment and Little Miss Nobody
// as a scrapbook ending.
const catalog = achievementsForGame('monstress-convention')
const FIVE_BADGES: Record<string, string> = {
  'monstress-convention-ending-little-miss-nobody': 'Little Miss Nobody',
  'monstress-convention-five-knives-counted': 'Five Knives Counted',
  'monstress-convention-second-on-the-bill': 'Second on the Bill',
  'monstress-convention-do-not-credit': 'Do Not Credit',
}
for (const [code, label] of Object.entries(FIVE_BADGES))
  assert.equal(
    catalog.find((entry) => entry.code === code)?.label,
    label,
    code + ' is in the catalog',
  )
for (const entry of catalog)
  assert.doesNotMatch(
    entry.tooltip + entry.message + entry.artPrompt,
    /Marta (?:killed|did it)|culprit/i,
    entry.code + ' convicts nobody',
  )
assert.equal(MONSTRESS_CONVENTION.tier, 'vignette')
assert.ok(
  auditPlaybookKit(MONSTRESS_CONVENTION).ok,
  'kit inside its allowances',
)
assert.deepEqual([...OFF_KIT_ENDINGS], [], 'nothing waits off the kit')
assert.ok(CASE_ENDINGS.includes(CHAPTER_FIVE_ENDING))
assert.deepEqual([...MONSTRIQUE_ENDINGS], [...KIT_ENDINGS])
assert.ok(MONSTRIQUE_ENDINGS.includes(CHAPTER_FIVE_ENDING))
assert.equal(CHAPTER_FIVE_ENDING_TITLE, 'Little Miss Nobody')
for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC]) {
  assert.ok(spec.acts.some((act) => act.id === 5))
  const page = spec.endings.find((ending) => ending.id === CHAPTER_FIVE_ENDING)
  assert.ok(page, spec.id + ' lists Little Miss Nobody')
  assert.equal(page!.title, CHAPTER_FIVE_ENDING_TITLE)
  assert.equal(
    page!.art.src,
    '/monstress-convention/endings/little-miss-nobody.webp',
    'shows its delivered plate',
  )
  assert.doesNotMatch(page!.hint + page!.summary, /Draculina|Countess/)
  const moment = spec.moments.find((entry) => entry.id === 'gone-for-ice')
  assert.ok(moment, spec.id + ' lists Gone for Ice')
  assert.equal(moment!.act, 5)
  assert.doesNotMatch(moment!.caption, /Draculina|Countess|killed/)
}
for (const id of ['two-erasures-1963', 'the-fifth-dent', 'bucket-and-smear'])
  assert.equal(DEDUCTIONS[id]?.chapter, 5, id)

// --- 2. The handoff from Chapter Four ----------------------------------------

const fourFiled: CaseState = {
  ...newChapterFive(3),
  chapter: 4,
  filed: ['lead-earned', 'five-knives', 'real-laguna'],
  flags: newChapterFive(3).flags.filter((flag) => flag !== 'decades-lead'),
  room: 'mansion-parlour',
  ending: null,
}
for (const ending of CASE_ENDINGS) {
  const result = beginChapterFive({ ...fourFiled, ending })
  const opens = ending === 'on-camera'
  assert.equal(result.changed, opens, 'Chapter Five from ' + ending)
  if (!opens) continue
  assert.equal(chapterOf(result.state), 5)
  assert.deepEqual(result.state.filed, [
    'lead-earned',
    'five-knives',
    'real-laguna',
    'on-camera',
  ])
  assert.equal(result.state.ending, null)
  assert.equal(result.state.room, 'city-map')
  assert.ok(result.state.flags.includes('decades-lead'))
  for (const clue of fourFiled.evidence)
    assert.ok(result.state.evidence.includes(clue), 'keeps ' + clue)
  assert.match(result.line, /Siobhan MacRae/)
  assert.doesNotMatch(result.line, SPOILER)
  assert.deepEqual(
    beginNextChapter({ ...fourFiled, ending }).state,
    result.state,
    'the ending card continues with the same handoff',
  )
  assert.equal(beginChapterFive(result.state).changed, false)
}
assert.equal(beginChapterFive(newChapterFour(2)).changed, false)
for (const edition of editions) {
  for (const start of [newChapterThree(2), newChapterFour(2)])
    for (const room of [
      'exhibit-hall',
      'pack-dive-bar',
      'sewer-tunnel',
    ] as RoomId[])
      assert.equal(
        travelForAudience(start, room, edition).changed,
        false,
        `${room} stays shut before Chapter Five`,
      )
  const five = newChapterFive(2)
  for (const room of ['couture-house', 'mansion-parlour'] as RoomId[])
    assert.match(
      travelForAudience(five, room, edition).line,
      /Chapter Four is filed/,
    )
  assert.match(
    travelForAudience(five, 'brine-bottoms', edition).line,
    /Chapter Three is filed/,
  )
  assert.match(
    travelForAudience(five, 'drive-in', edition).line,
    /Chapter Two is filed/,
  )
  // Backstage, the sewers and Albina's door all wait for their own lead.
  for (const room of [
    'next-stage',
    'sewer-tunnel',
    'sewer-dressing-room',
  ] as RoomId[]) {
    const result = travelRoute(five, room, (here, there) =>
      travelForAudience(here, there, edition),
    )
    assert.equal(result.changed, false, room + ' is not open yet')
    assert.equal(result.state, five)
  }
}

// --- 3. Two routes per required clue and per door, in both editions ---------

function player(edition: MonstriqueAudience, start = newChapterFive(5)) {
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

const HOME: Record<string, RoomId> = {
  siobhan: 'pack-dive-bar',
  nyx: 'pack-dive-bar',
  'dolores-dealer': 'exhibit-hall',
  vixie: 'next-stage',
  albina: 'sewer-dressing-room',
}
const MET: Record<string, string> = {
  siobhan: 'siobhan-met',
  nyx: 'nyx-met',
  'dolores-dealer': 'dealer-met',
  vixie: 'vixie-met',
  albina: 'albina-met',
}
function meet(p: Player, who: keyof typeof HOME) {
  if (who === 'vixie') backstage(p)
  if (who === 'albina') knock(p)
  p.go(HOME[who]!)
  if (!holds(p, MET[who]!)) p.act('talk', who)
}
function backstage(p: Player): void {
  if (holds(p, 'backstage-pass')) return
  p.go('exhibit-hall')
  p.act('use', 'staff-door')
}
function sewers(p: Player): void {
  if (holds(p, 'sewer-lead')) return
  p.go('ice-alcove')
  p.act('use', 'sewer-hatch')
}
function knock(p: Player): void {
  sewers(p)
  if (holds(p, 'albina-invite')) return
  p.go('sewer-tunnel')
  p.act('use', 'star-door')
}

const ROUTES: Record<string, Array<[string, (p: Player) => void]>> = {
  'pack-alibi': [
    [
      'Nyx’s phone video, once asked about herself',
      (p) => {
        meet(p, 'nyx')
        const early = p.refused('ask', 'nyx', { topic: 'siobhan-alibi' })
        assert.match(early, /^Nyx: /)
        p.act('ask', 'nyx', { topic: 'the-feud' })
        p.act('ask', 'nyx', { topic: 'siobhan-alibi' })
      },
    ],
    [
      'the chalkboard set list and the police tally',
      (p) => {
        p.go('pack-dive-bar')
        p.act('photograph', 'set-list')
      },
    ],
    [
      'Vixie, who was there in a hoodie',
      (p) => {
        meet(p, 'vixie')
        p.act('ask', 'vixie', { topic: 'siobhan-alibi' })
      },
    ],
    [
      'Harker File #5 in Room 205',
      (p) => {
        p.go('odette-room')
        p.act('ask', 'odette-ghost', { topic: 'harker-file-five' })
        assert.ok(holds(p, 'harker-file-5'))
      },
    ],
  ],
  'roadshow-program': [
    [
      'Albina hands it over',
      (p) => {
        meet(p, 'albina')
        p.act('ask', 'albina', { topic: 'allie-gator' })
        p.act('ask', 'albina', { topic: 'roadshow-1963' })
      },
    ],
    [
      'the program on top of the contract trunk',
      (p) => {
        knock(p)
        p.go('sewer-dressing-room')
        p.act('photograph', 'contract-trunk')
      },
    ],
    [
      'the projector, once the power is back',
      (p) => {
        sewers(p)
        p.go('sewer-tunnel')
        p.act('use', 'junction-box')
        p.go('sewer-dressing-room')
        p.act('use', 'projector-chair')
        assert.ok(holds(p, 'roadshow-film'))
      },
    ],
  ],
  'hexblade-tally': [
    [
      'the sign-out sheet in the vitrine',
      (p) => {
        p.go('exhibit-hall')
        p.act('look', 'hexblade-vitrine')
        p.act('photograph', 'sign-out-sheet')
      },
    ],
    [
      'Dolores and her misprint card number five',
      (p) => {
        meet(p, 'dolores-dealer')
        p.act('ask', 'dolores-dealer', { topic: 'five-hexblades' })
        assert.ok(holds(p, 'shrine-replicas'))
      },
    ],
    [
      'Albina, who watched them signed out',
      (p) => {
        meet(p, 'albina')
        p.act('ask', 'albina', { topic: 'five-hexblades' })
      },
    ],
  ],
  'hatch-bucket': [
    [
      'the bucket at the foot of the ladder',
      (p) => {
        sewers(p)
        p.go('sewer-tunnel')
        p.refused('take', 'sewer-bucket')
        p.act('photograph', 'sewer-bucket')
      },
    ],
    [
      'Albina heard the hatch at the double clank',
      (p) => {
        meet(p, 'albina')
        p.act('ask', 'albina', { topic: 'the-hatch' })
      },
    ],
  ],
  // Doors.
  'backstage-pass': [
    [
      'Dolores’s spare lanyard',
      (p) => {
        meet(p, 'dolores-dealer')
        p.go('next-stage')
      },
    ],
    [
      'trespass by garment rack',
      (p) => {
        p.go('exhibit-hall')
        p.act('use', 'staff-door')
        p.go('next-stage')
      },
    ],
  ],
  'sewer-lead': [
    [
      'knock on the hatch by the ice machine',
      (p) => {
        p.go('city-map')
        p.refused('look', 'sewers')
        sewers(p)
        p.go('sewer-tunnel')
      },
    ],
    [
      'Dolores’s mother saw her in Toledo',
      (p) => {
        meet(p, 'dolores-dealer')
        p.act('ask', 'dolores-dealer', { topic: 'roadshow-1963' })
        p.go('sewer-tunnel')
      },
    ],
  ],
  'albina-invite': [
    [
      'knock on the star',
      (p) => {
        knock(p)
        p.go('sewer-dressing-room')
      },
    ],
    [
      'bring the lights back on',
      (p) => {
        sewers(p)
        p.go('sewer-tunnel')
        p.act('use', 'junction-box')
        p.go('sewer-dressing-room')
      },
    ],
  ],
}

for (const [key, routes] of Object.entries(ROUTES)) {
  assert.ok(routes.length >= 2, key + ' has two routes')
  for (const edition of editions)
    for (const [name, run] of routes) {
      const p = player(edition)
      assert.ok(!holds(p, key), `${key} is not held at the start`)
      run(p)
      assert.ok(holds(p, key), `${edition}: ${key} via ${name}`)
      if (edition === 'general') assert.ok(generalSafeCase(p.state), name)
    }
}

// The finale: Marta will not talk about Little Miss Nobody until all four are
// in, and accusing her is refused every time and changes nothing.
function accuse(p: Player) {
  for (const target of ['nico', 'marta', 'odette-ghost', 'violet-ghost']) {
    const room: RoomId =
      target === 'marta'
        ? 'front-office'
        : target === 'nico'
          ? 'investigators-room'
          : 'odette-room'
    p.go(room)
    if (target === 'nico' && p.state.room !== 'investigators-room') continue
    assert.ok(
      availableTopics(p.state, target).includes('little-miss-scapegoat'),
      target + ' can be asked to accuse',
    )
    const before = p.state
    const line = p.refused('ask', target, { topic: 'little-miss-scapegoat' })
    assert.equal(p.state, before)
    assert.equal(p.state.ending, null, 'an accusation never ends the run')
    assert.doesNotMatch(line, SPOILER, line)
    assert.match(line, /Norb[,:]/, target + ': Norb turns it aside')
    assert.ok(
      availableTopics(p.state, target).includes('little-miss-scapegoat'),
      'the accusation stays on offer, and stays refused',
    )
  }
}

function fileChapterFive(edition: MonstriqueAudience, seed = 5): Player {
  const p = player(edition, newChapterFive(seed))
  ROUTES['hexblade-tally']![0]![1](p)
  ROUTES['pack-alibi']![1]![1](p)
  ROUTES['roadshow-program']![0]![1](p)
  accuse(p)
  p.go('front-office')
  const line = p.refused('ask', 'marta', { topic: 'little-miss-nobody' })
  assert.match(line, /^Marta: /)
  assert.match(line, /Norb: .*We still need what went down the hatch\.$/)
  assert.ok(availableTopics(p.state, 'marta').includes('little-miss-nobody'))
  ROUTES['hatch-bucket']![1]![1](p)
  accuse(p)
  p.go('front-office')
  p.act('ask', 'marta', { topic: 'little-miss-nobody' })
  return p
}

for (const edition of editions) {
  const p = fileChapterFive(edition)
  for (const clue of CHAPTER_FIVE_REQUIRED) assert.ok(holds(p, clue), clue)
  assert.equal(p.state.ending, CHAPTER_FIVE_ENDING)
  const last = p.state.transcript.at(-1)!
  assert.match(last, /Little Miss Nobody/)
  assert.match(last, /points at the night manager/)
  assert.match(last, /stops pointing and starts proving/)
  assert.doesNotMatch(last, SPOILER)
  assert.doesNotMatch(last, /Draculina|Countess/)
  assert.equal(
    actionForAudience(p.state, { verb: 'look', target: 'marta' }, edition).line,
    'Chapter Five has gone to press.',
  )
  assert.equal(
    actionForAudience(
      p.state,
      { verb: 'ask', target: 'marta', topic: 'little-miss-scapegoat' },
      edition,
    ).changed,
    false,
    'no accusation after filing either',
  )
  assert.equal(monstriqueMoodFor(p.state, true), 'ending-lead')
  assert.ok(chapterScore(p.state, edition) > 40)
  assert.equal(chapterMaxScore(p.state, edition), chapterFiveMaxScore(edition))
  assert.ok(generalSafeCase(p.state), 'the scripted run is general-safe')

  // Case file and achievements for the chapter.
  const at = '2026-11-29T03:00:00.000Z'
  const run = runEntryFor(p.state, edition, at)!
  assert.equal(run.ending, CHAPTER_FIVE_ENDING)
  assert.equal(run.maxScore, chapterFiveMaxScore(edition))
  assert.equal(run.score, chapterScore(p.state, edition))
  for (const note of run.notes)
    assert.equal(
      (RUN_NOTES as Record<string, { chapter?: number }>)[note]!.chapter,
      5,
      note + ' belongs to Chapter Five',
    )
  assert.ok(missedLeads(run).length > 0)
  assert.ok(ENDING_ROUTE_NOTES[CHAPTER_FIVE_ENDING].length > 30)
  assert.doesNotMatch(ENDING_ROUTE_NOTES[CHAPTER_FIVE_ENDING], SPOILER)
  const four = runEntryFor(
    { ...newChapterFour(3), ending: 'on-camera' },
    edition,
    '2026-11-29T02:00:00.000Z',
  )!
  assert.equal(four.maxScore, chapterFourMaxScore(edition))
  const files = recordRun([four], p.state, edition, at)
  assert.deepEqual(
    parseRuns(JSON.parse(JSON.stringify(files)), edition),
    files,
    'Chapter Four and Chapter Five case files both survive a reload',
  )
  // The filing earns its own badge, and "Every Front Page" now asks for it.
  const before = {
    ...p.state,
    ending: null,
    flags: p.state.flags.filter((flag) => flag !== 'chapter-five-filed'),
  }
  assert.deepEqual(
    achievementsFor(before, p.state, [CHAPTER_FIVE_ENDING]),
    ['monstress-convention-ending-little-miss-nobody'],
    'filing Chapter Five earns Little Miss Nobody',
  )
  assert.ok(
    !achievementsFor(
      before,
      p.state,
      KIT_ENDINGS.filter((ending) => ending !== CHAPTER_FIVE_ENDING),
    ).includes('monstress-convention-all-endings'),
    'Every Front Page needs Chapter Five too',
  )
  const all = achievementsFor(before, p.state, [...KIT_ENDINGS])
  assert.ok(all.includes('monstress-convention-all-endings'))
  // The clue badges land on the actions that earn them.
  const badges = achievementsFor(newChapterFive(5), p.state)
  assert.ok(badges.includes('monstress-convention-five-knives-counted'))
  assert.ok(restoreCase(JSON.parse(JSON.stringify(p.state))))
}

// Room 205 reacts to the convention and hands over Harker File #5.
for (const edition of editions) {
  const p = player(edition)
  p.go('odette-room')
  assert.ok(
    !availableTopics(p.state, 'violet-ghost').includes('decades-findings'),
    'nothing to react to yet',
  )
  p.act('ask', 'odette-ghost', { topic: 'harker-file-five' })
  assert.ok(holds(p, 'harker-file-5') && holds(p, 'pack-alibi'))
  assert.match(p.state.transcript.at(-1)!, /File Five/)
  ROUTES['hatch-bucket']![0]![1](p)
  p.go('odette-room')
  p.act('ask', 'violet-ghost', { topic: 'decades-findings' })
  assert.ok(holds(p, 'ghosts-heard-decades'))
  assert.match(p.state.transcript.at(-1)!, /cold cream/)
  p.act('ask', 'odette-ghost', { topic: 'decades-findings' })
  ROUTES['hexblade-tally']![0]![1](p)
  p.go('odette-room')
  p.act('ask', 'violet-ghost', { topic: 'little-miss-nobody' })
  assert.match(p.state.transcript.at(-1)!, /what I heard/)
  p.act('ask', 'odette-ghost', { topic: 'little-miss-nobody' })
  p.go('investigators-room')
  p.act('ask', 'nico', { topic: 'decades-findings' })
  p.act('ask', 'nico', { topic: 'little-miss-nobody' })
  const desk = p.refused('use', 'desk')
  assert.match(desk, /Little Miss Nobody/)
  for (const line of p.state.transcript) {
    assert.doesNotMatch(line, SPOILER)
    assert.doesNotMatch(line, /Countess (?:was|is) (?:there|in the room)/)
  }
}

// Favours: gratitude only, never a gate. Romance payoffs are mature-only.
{
  const p = player('mature')
  backstage(p)
  p.go('next-stage')
  p.act('take', 'sound-desk')
  p.refused('take', 'sound-desk')
  p.refused('use', 'vixie', { item: 'pack-master' })
  assert.ok(holds(p, 'pack-master'), 'a wrong use spends nothing')
  meet(p, 'siobhan')
  p.act('flirt', 'siobhan')
  assert.ok(!holds(p, 'kennel-encore'), 'not before her voice is back')
  p.act('use', 'siobhan', { item: 'pack-master' })
  assert.equal(p.state.gratitude.siobhan, 1)
  assert.ok(!holds(p, 'pack-master'))
  p.act('flirt', 'siobhan')
  assert.ok(!holds(p, 'kennel-encore'), 'Siobhan asks first')
  p.act('flirt', 'siobhan', { topic: 'yes' })
  assert.ok(holds(p, 'kennel-encore'))
  meet(p, 'nyx')
  p.refused('use', 'torn-sleeve')
  p.act('ask', 'nyx', { topic: 'the-feud' })
  p.act('ask', 'siobhan', { topic: 'the-feud' })
  p.act('use', 'torn-sleeve')
  assert.equal(p.state.gratitude.nyx, 1)
  p.act('flirt', 'nyx')
  p.act('flirt', 'nyx', { topic: 'yes' })
  assert.ok(holds(p, 'panther-waltz'))
  meet(p, 'albina')
  p.act('use', 'albina', { item: 'camera' })
  assert.equal(p.state.gratitude.albina, 1)
  p.refused('use', 'albina', { item: 'camera' })
  p.act('flirt', 'albina')
  assert.equal(p.state.gratitude.albina, 1, 'flirting earns nothing')
  ROUTES['roadshow-program']![0]![1](p)
  p.go('exhibit-hall')
  p.act('use', 'timeline-banner')
  assert.ok(holds(p, 'billing-1963'))
  for (const code of [
    'monstress-convention-second-on-the-bill',
    'monstress-convention-do-not-credit',
  ])
    assert.ok(achievementsFor(newChapterFive(5), p.state).includes(code), code)
  assert.equal(generalSafeCase(p.state), false)
  assert.equal(
    chapterScore(p.state, 'mature') - chapterScore(p.state, 'general'),
    4,
  )
}

// The general edition: every clue, no flirt, no romance flag.
{
  const p = player('general')
  meet(p, 'siobhan')
  for (const target of ['siobhan', 'nyx', 'albina', 'vixie'])
    assert.equal(
      actionForAudience(p.state, { verb: 'flirt', target }, 'general').changed,
      false,
    )
  for (const topic of ['iris-neck', 'iris-tattoo'])
    assert.equal(
      actionForAudience(
        p.state,
        { verb: 'ask', target: 'siobhan', topic },
        'general',
      ).changed,
      false,
      topic + ' is mature-only',
    )
  for (const flag of CHAPTER_FIVE_MATURE_FLAGS)
    assert.equal(
      parseAccountSave(
        {
          version: 1,
          savedAt: '2026-11-29T03:00:00.000Z',
          case: { ...newChapterFive(1), flags: [flag] },
          kit: null,
        },
        'general',
      ),
      null,
      flag + ' never enters a general account save',
    )
}

// --- 4. Norb never handles items --------------------------------------------

for (const edition of editions) {
  const p = player(edition)
  backstage(p)
  p.go('next-stage')
  p.act('take', 'sound-desk')
  p.swap()
  for (const room of CHAPTER_FIVE_ROOM_IDS) {
    const state: CaseState = {
      ...p.state,
      room,
      flags: [
        ...p.state.flags,
        'backstage-pass',
        'sewer-lead',
        'albina-invite',
        'power-on',
        'siobhan-heard',
        'nyx-heard',
      ],
      evidence: [...p.state.evidence, 'roadshow-program'],
    }
    for (const hotspot of roomForAudience(room, edition).hotspots) {
      for (const verb of ['take', 'use', 'photograph'] as const)
        assert.equal(
          actionForAudience(state, { verb, target: hotspot.id }, edition)
            .changed,
          false,
          `Norb ${verb} ${hotspot.id}`,
        )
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
  }
  // Nor the motel's hatch.
  const alcove = { ...p.state, room: 'ice-alcove' as RoomId }
  assert.equal(
    actionForAudience(alcove, { verb: 'use', target: 'sewer-hatch' }, edition)
      .changed,
    false,
  )
}

// --- 5. Edition filtering ----------------------------------------------------

for (const room of CHAPTER_FIVE_ROOM_IDS) {
  const view = roomForAudience(room, 'general')
  assert.equal(view.hotspots.length, HOTEL_ROOMS[room].hotspots.length)
  assert.equal(view.caption, HOTEL_ROOMS[room].caption)
  for (const hotspot of view.hotspots)
    assert.ok(!hotspot.verbs.includes('flirt'))
}
for (const room of ['exhibit-hall', 'pack-dive-bar', 'sewer-tunnel'])
  assert.ok(
    roomForAudience('city-map', 'general').exits.includes(room as RoomId),
  )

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

// A pending offer counts once and the yes that settles it twice, so saying
// yes to an opt-in beat is progress the closure will take.
const known = (state: CaseState) =>
  state.flags.length +
  state.flags.filter((flag) => !flag.startsWith('offer-')).length +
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
      const here = CHAPTER_FIVE_ROOM_IDS.includes(state.room as never)
      if (!result.changed) {
        if (here) lines.push(result.line)
        continue
      }
      if (result.state.ending) {
        endings.add(result.state.ending)
        lines.push(result.line)
        continue
      }
      if (known(result.state) > known(state)) {
        if (here) lines.push(result.line)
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
  const fresh = closure(newChapterFive(1), edition)
  assert.deepEqual(
    [...fresh.endings],
    [CHAPTER_FIVE_ENDING],
    edition + ' fresh',
  )
  // Every scored row is reachable; only the filing itself waits for the ending.
  assert.equal(
    chapterScore(fresh.state, edition) + 6,
    chapterFiveMaxScore(edition),
    edition + ': every Chapter Five point can be earned',
  )
  const said = fresh.lines.join(' ')
  assert.ok(said.length > 4000, 'Chapter Five lines were collected')
  for (const line of fresh.lines) assert.doesNotMatch(line, SPOILER, line)
  assert.doesNotMatch(said, /Draculina (?:came|was there|did)/)
  if (edition === 'general') {
    assert.ok(generalSafeCase(fresh.state))
    assert.doesNotMatch(said, /kiss|necker|hickey|love bite|\bsex|\bgin\b/i)
    for (const flag of CHAPTER_FIVE_MATURE_FLAGS)
      assert.ok(!fresh.state.flags.includes(flag))
    assert.ok(!fresh.state.flags.some((flag) => flag.startsWith('flirted-')))
  } else {
    for (const flag of CHAPTER_FIVE_MATURE_FLAGS)
      assert.ok(fresh.state.flags.includes(flag), flag + ' reachable, opt-in')
  }
  for (let walk = 1; walk <= 12; walk++) {
    const roll = random(walk * 104729 + 11)
    let state = newChapterFive(walk)
    for (let step = 0; step < 80; step++) {
      const options = offered(state, edition)
        .map((next) => next())
        .filter((result) => result.changed && !result.state.ending)
      if (!options.length) break
      state = options[Math.floor(roll() * options.length)]!.state
    }
    const rest = closure(state, edition)
    assert.ok(
      rest.endings.has(CHAPTER_FIVE_ENDING),
      `${edition} walk ${walk}: Chapter Five stays winnable (${state.room})`,
    )
    if (edition === 'general') assert.ok(generalSafeCase(rest.state))
  }
}

// Moods: the dive bar and the sewers have their own themes.
assert.equal(
  monstriqueMoodFor({ room: 'pack-dive-bar', ending: null }, true),
  'dive',
)
assert.equal(
  monstriqueMoodFor({ room: 'sewer-dressing-room', ending: null }, true),
  'sewer',
)
assert.equal(
  monstriqueMoodFor({ room: 'exhibit-hall', ending: null }, true),
  'convention',
)

// --- 7. Saves ----------------------------------------------------------------

// Old Chapter One to Four saves load exactly as they were.
const oldOne = { ...newCase(4), room: 'front-office' as RoomId }
assert.deepEqual(restoreCase(JSON.parse(JSON.stringify(oldOne))), oldOne)
const oldTwo = { ...newChapterTwo(4), room: 'snack-bar' as RoomId }
assert.deepEqual(restoreCase(JSON.parse(JSON.stringify(oldTwo))), oldTwo)
const oldThree = { ...newChapterThree(4), room: 'bait-shop' as RoomId }
assert.deepEqual(restoreCase(JSON.parse(JSON.stringify(oldThree))), oldThree)
const oldFour = { ...newChapterFour(4), room: 'hot-tub' as RoomId }
const keptFour = restoreCase(JSON.parse(JSON.stringify(oldFour)))!
assert.deepEqual(keptFour, oldFour)
assert.equal(chapterOf(keptFour), 4)

// A Chapter Five save round-trips at version 3 with no new required field.
const midway = fileChapterFive('general').state
assert.equal(midway.version, 3, 'saves stay version 3')
const roundTrip = restoreCase(JSON.parse(JSON.stringify(midway)))!
assert.deepEqual(roundTrip, midway)
assert.equal(roundTrip.chapter, 5)
assert.deepEqual(roundTrip.filed, [
  'lead-earned',
  'five-knives',
  'real-laguna',
  'on-camera',
])
assert.equal(roundTrip.ending, CHAPTER_FIVE_ENDING)
// Chapter Six needs Chapter Five filed first, so this save stays in Five.
assert.equal(chapterOf(restoreCase({ ...midway, chapter: 6 })!), 5)
assert.equal(restoreCase({ ...midway, chapter: 7 }), null)
assert.equal(restoreCase({ ...midway, filed: ['nope'] }), null)
// A hand-edited Chapter Five save without a filed Chapter Four falls back.
const forged = restoreCase({
  ...newChapterFive(2),
  filed: ['lead-earned', 'five-knives', 'real-laguna'],
  room: 'sewer-dressing-room',
})!
assert.equal(chapterOf(forged), 4)
assert.ok(!CHAPTER_FIVE_ROOM_IDS.includes(forged.room as never))
// A Chapter Five save parked behind a door it has not opened steps back out.
const fresh5 = newChapterFive(2)
assert.equal(
  restoreCase({ ...fresh5, room: 'sewer-dressing-room' })!.room,
  'city-map',
  'two shut doors: back out to the map',
)
assert.equal(
  restoreCase({
    ...fresh5,
    flags: [...fresh5.flags, 'sewer-lead'],
    room: 'sewer-dressing-room',
  })!.room,
  'sewer-tunnel',
)
assert.equal(
  restoreCase({ ...fresh5, room: 'next-stage' })!.room,
  'exhibit-hall',
)
// Account saves: the general slot takes a Chapter Five case, mature flags out.
assert.ok(
  parseAccountSave(
    {
      version: 1,
      savedAt: '2026-11-29T03:00:00.000Z',
      case: midway,
      kit: null,
    },
    'general',
  ),
)

const workflow = source('.github/workflows/contract-tests.yml')
assert.match(
  workflow,
  /run: npx tsx utils\/scripts\/verifyMonstriqueChapter5\.test\.ts/,
  'runs in CI',
)

console.log(
  `Monstrique Chapter Five: Six Decades of Screams handoff, ${Object.keys(ROUTES).length} keys with two or more routes, refused accusations, both editions to "Little Miss Nobody" (${chapterFiveMaxScore('mature')} mature, ${chapterFiveMaxScore('general')} general), random walks, Norb hands-off, Room 205, caps, case files, spoiler rule and saves passed`,
)
