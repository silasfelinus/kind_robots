// MONSTRIQUE Chapter Four, Silver Bite (utils/monstressConvention/
// chapterFour.ts): the Chapter Three handoff, two or more routes for every
// required clue and every door, the refused early question, graph search to
// "On Camera All Night" in both editions from a fresh start and from seeded
// random walks, scores per edition, edition filtering (no mature content in
// the general edition), Norb's hands-off rule, Room 205's reactions, the
// spoiler rule (the Countess only ever seems cleared), case files,
// achievements and save back-compat.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CASE_ENDINGS,
  EVIDENCE,
  KIT_ENDINGS,
  HOTEL_ROOMS,
  ITEMS,
  TOPICS,
  availableTopics,
  beginChapterFour,
  beginNextChapter,
  chapterMaxScore,
  chapterOf,
  chapterScore,
  maxScore,
  newCase,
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
import {
  CHAPTER_FOUR_ENDING,
  CHAPTER_FOUR_EVIDENCE,
  CHAPTER_FOUR_ITEMS,
  CHAPTER_FOUR_MATURE_FLAGS,
  CHAPTER_FOUR_REQUIRED,
  CHAPTER_FOUR_ROOMS,
  CHAPTER_FOUR_ROOM_IDS,
  CHAPTER_FOUR_SCORE_TABLE,
  CHAPTER_FOUR_TOPICS,
  chapterFourMaxScore,
} from '../monstressConvention/chapterFour'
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
import {
  CHARACTER_MODELS,
  modelForHotspot,
  speakerOf,
} from '../monstrique/characterModels'
import { monstriqueMoodFor } from '../monstrique/sound'

const editions: MonstriqueAudience[] = ['general', 'mature']
const source = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

/** A line that names a culprit or settles the case. Chapter Four never does. */
const SPOILER =
  /killer is|culprit|\bguilty\b|(?:draculina|countess|she|marta) (?:killed|murdered|did it)|stabbed (?:odette|violet|them)/i

// --- 1. Rooms, cast, canon and scores ----------------------------------------

assert.equal(CHAPTER_FOUR_ROOM_IDS.length, 6)
for (const room of CHAPTER_FOUR_ROOM_IDS) {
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
  Object.keys(CHAPTER_FOUR_ROOMS).sort(),
  [...CHAPTER_FOUR_ROOM_IDS].sort(),
)
for (const room of ['couture-house', 'mansion-parlour', 'hot-tub'] as const)
  assert.ok(HOTEL_ROOMS['city-map'].exits.includes(room), room + ' on the map')
for (const key of Object.keys(CHAPTER_FOUR_EVIDENCE)) assert.ok(EVIDENCE[key])
for (const key of Object.keys(CHAPTER_FOUR_TOPICS)) assert.ok(TOPICS[key])
for (const key of Object.keys(CHAPTER_FOUR_ITEMS)) assert.ok(ITEMS[key])
for (const id of ['cleo', 'draculina', 'vespa', 'blobzo'] as const) {
  assert.equal(CHARACTER_MODELS[id].general, true, id + ' on the general stage')
  assert.match(CHARACTER_MODELS[id].apparentAge, /adult|mature/)
  assert.equal(modelForHotspot(id)?.id, id)
}
assert.equal(modelForHotspot('mummy-actress')?.id, 'cleo', 'one Cleo')
assert.equal(speakerOf('Cleo: Darling.')?.id, 'cleo')
assert.equal(speakerOf('Draculina: Darling.')?.id, 'draculina')
assert.equal(speakerOf('The Countess: Darling.')?.id, 'draculina')
assert.equal(speakerOf('Vespa: Sweetie.')?.id, 'vespa')
assert.equal(speakerOf('Blobzo: Hi!')?.id, 'blobzo')
assert.doesNotMatch(
  JSON.stringify(CHARACTER_MODELS.draculina),
  /kill|murder|villain|culprit|guilty/i,
)

// Silver Bite is 1994: ninety-four points mature, ninety general.
assert.equal(chapterFourMaxScore('mature'), 94, 'ninety-four, for 1994')
assert.equal(chapterFourMaxScore('general'), 90)
for (const row of CHAPTER_FOUR_SCORE_TABLE.filter((row) => row.mature))
  assert.ok(CHAPTER_FOUR_MATURE_FLAGS.includes(row.key), row.key)
// Earlier chapters keep their scores.
assert.equal(maxScore('mature'), 205)
assert.equal(chapterTwoMaxScore('mature'), 64)
assert.equal(chapterTwoMaxScore('general'), 60)
assert.equal(chapterThreeMaxScore('mature'), 74)
assert.equal(chapterThreeMaxScore('general'), 70)

for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC]) {
  assert.ok(spec.endings.some((ending) => ending.id === 'on-camera'))
  assert.ok(spec.acts.some((act) => act.id === 4))
  for (const id of ['seems-cleared'])
    assert.ok(
      spec.moments.some((moment) => moment.id === id),
      spec.id + ' ' + id,
    )
}
assert.deepEqual(MONSTRIQUE_ENDINGS.slice(-1), ['on-camera'])
assert.deepEqual([...KIT_ENDINGS].slice(-1), [CHAPTER_FOUR_ENDING])
const catalog = new Set(
  achievementsForGame('monstress-convention').map((entry) => entry.code),
)
for (const code of [
  'monstress-convention-no-shade',
  'monstress-convention-ending-on-camera',
])
  assert.ok(catalog.has(code), code)
for (const id of ['sticker-and-stamp', 'same-set', 'nobody-came-up'])
  assert.equal(DEDUCTIONS[id]?.chapter, 4, id)

// --- 2. The handoff from Chapter Three ---------------------------------------

const threeFiled: CaseState = {
  ...newChapterFour(3),
  chapter: 3,
  filed: ['lead-earned', 'five-knives'],
  flags: newChapterFour(3).flags.filter((flag) => flag !== 'silver-lead'),
  room: 'brine-bottoms',
  ending: null,
}
for (const ending of CASE_ENDINGS) {
  const result = beginChapterFour({ ...threeFiled, ending })
  const opens = ending === 'real-laguna'
  assert.equal(result.changed, opens, 'Chapter Four from ' + ending)
  if (!opens) continue
  assert.equal(chapterOf(result.state), 4)
  assert.deepEqual(result.state.filed, [
    'lead-earned',
    'five-knives',
    'real-laguna',
  ])
  assert.equal(result.state.ending, null)
  assert.equal(result.state.room, 'city-map')
  assert.ok(result.state.flags.includes('silver-lead'))
  for (const clue of threeFiled.evidence)
    assert.ok(result.state.evidence.includes(clue), 'keeps ' + clue)
  assert.match(result.line, /Cleo Pappatra/)
  assert.deepEqual(
    beginNextChapter({ ...threeFiled, ending }).state,
    result.state,
    'the ending card continues with the same handoff',
  )
  assert.equal(beginChapterFour(result.state).changed, false)
}
assert.equal(beginChapterFour(newChapterThree(2)).changed, false)
for (const edition of editions) {
  for (const start of [newChapterTwo(2), newChapterThree(2)])
    for (const room of [
      'couture-house',
      'mansion-parlour',
      'hot-tub',
    ] as RoomId[])
      assert.equal(
        travelForAudience(start, room, edition).changed,
        false,
        `${room} stays shut before Chapter Four`,
      )
  const four = newChapterFour(2)
  for (const room of ['brine-bottoms', 'velvet-crypt'] as RoomId[]) {
    const result = travelForAudience(four, room, edition)
    assert.equal(result.changed, false, room + ' is filed')
    assert.match(result.line, /Chapter Three is filed/)
  }
  for (const room of ['drive-in', 'science-cinema'] as RoomId[])
    assert.match(
      travelForAudience(four, room, edition).line,
      /Chapter Two is filed/,
    )
  // The hill waits for an invitation; the back room and dressing room too.
  for (const room of [
    'mansion-parlour',
    'mansion-screening',
    'mansion-vanity',
    'couture-atelier',
  ] as RoomId[]) {
    const result = travelRoute(four, room, (here, there) =>
      travelForAudience(here, there, edition),
    )
    assert.equal(result.changed, false, room + ' is not open yet')
    assert.equal(result.state, four)
  }
}

// --- 3. Two routes per required clue and per door, in both editions ---------

function player(edition: MonstriqueAudience, start = newChapterFour(5)) {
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
  cleo: 'couture-house',
  draculina: 'mansion-parlour',
  vespa: 'hot-tub',
  blobzo: 'hot-tub',
}
function meet(p: Player, who: 'cleo' | 'draculina' | 'vespa' | 'blobzo') {
  if (who === 'draculina') invite(p)
  p.go(HOME[who]!)
  const met = who === 'draculina' ? 'countess-met' : who + '-met'
  if (!holds(p, met)) p.act('talk', who)
}
function invite(p: Player): void {
  if (holds(p, 'mansion-invite')) return
  meet(p, 'cleo')
  p.act('ask', 'cleo', { topic: 'draculina' })
}

const ROUTES: Record<string, Array<[string, (p: Player) => void]>> = {
  'billing-1986': [
    [
      'steam the decal off the sleeve',
      (p) => {
        p.go('couture-house')
        p.refused('photograph', 'night-creatures-sleeve')
        p.refused('use', 'night-creatures-sleeve')
        p.act('take', 'garment-steamer')
        p.refused('take', 'garment-steamer')
        p.act('use', 'night-creatures-sleeve', { item: 'hand-steamer' })
        p.act('photograph', 'night-creatures-sleeve')
      },
    ],
    [
      'Vespa’s 1986 printer’s proof',
      (p) => {
        meet(p, 'vespa')
        p.act('ask', 'vespa', { topic: 'night-creatures' })
        assert.ok(holds(p, 'printers-proof'))
      },
    ],
    [
      'Harker File #4 in Room 205',
      (p) => {
        p.go('odette-room')
        p.act('ask', 'odette-ghost', { topic: 'harker-file-four' })
        assert.ok(holds(p, 'harker-file-4'))
      },
    ],
  ],
  'no-shade': [
    [
      'Cleo’s loupe on the knife photo',
      (p) => {
        p.go('couture-house')
        p.act('ask', 'cleo', { topic: 'the-makeup' })
      },
    ],
    [
      'the shade order book in the atelier',
      (p) => {
        meet(p, 'cleo')
        p.go('couture-atelier')
        p.act('photograph', 'order-book')
        assert.ok(holds(p, 'shade-accounts'))
      },
    ],
    [
      'the jars on the Countess’s vanity',
      (p) => {
        meet(p, 'draculina')
        p.act('ask', 'draculina', { topic: 'her-face' })
        p.go('mansion-vanity')
        p.act('photograph', 'foundation-jars')
      },
    ],
  ],
  'alibi-tape': [
    [
      'the tape in the screening room',
      (p) => {
        invite(p)
        p.go('mansion-screening')
        p.refused('photograph', 'alibi-monitor')
        p.act('use', 'alibi-monitor')
        p.act('photograph', 'alibi-monitor')
        assert.ok(holds(p, 'alibi-still'))
      },
    ],
    [
      'Vespa’s station log',
      (p) => {
        meet(p, 'vespa')
        p.act('ask', 'vespa', { topic: 'countess-alibi' })
      },
    ],
  ],
  'tub-statement': [
    [
      'Vespa, once asked about herself',
      (p) => {
        meet(p, 'vespa')
        meet(p, 'blobzo')
        p.act('ask', 'blobzo', { topic: 'unmarketable' })
        const early = p.refused('ask', 'vespa', { topic: 'tub-night' })
        assert.match(early, /^Vespa: /)
        p.act('ask', 'vespa', { topic: 'leaked-interview' })
        p.act('ask', 'vespa', { topic: 'tub-night' })
      },
    ],
    [
      'Blobzo, once asked about herself',
      (p) => {
        meet(p, 'blobzo')
        p.act('ask', 'blobzo', { topic: 'unmarketable' })
        p.act('ask', 'blobzo', { topic: 'tub-night' })
      },
    ],
  ],
  // Doors.
  'atelier-access': [
    [
      'Cleo invites them back',
      (p) => {
        p.go('couture-house')
        p.act('talk', 'cleo')
      },
    ],
    [
      'wheel the steamer through the curtain',
      (p) => {
        p.go('couture-house')
        p.act('use', 'garment-steamer')
        p.go('couture-atelier')
      },
    ],
  ],
  'mansion-invite': [
    [
      'Cleo telephones the hill',
      (p) => {
        invite(p)
        p.go('mansion-parlour')
      },
    ],
    [
      'Blobzo’s 2006 comeback invitation',
      (p) => {
        meet(p, 'blobzo')
        p.act('ask', 'blobzo', { topic: 'draculina' })
        assert.ok(holds(p, 'comeback-invite') && holds(p, 'invite-kept'))
        p.go('mansion-parlour')
      },
    ],
  ],
  'vanity-access': [
    [
      'ask the Countess about her face',
      (p) => {
        meet(p, 'draculina')
        p.act('ask', 'draculina', { topic: 'her-face' })
        p.go('mansion-vanity')
      },
    ],
    [
      'ring the bell',
      (p) => {
        invite(p)
        p.go('mansion-parlour')
        p.act('use', 'bell-pull')
        p.go('mansion-vanity')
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

// The finale: the Countess will not say where she was until all four are in.
function fileChapterFour(edition: MonstriqueAudience, seed = 5): Player {
  const p = player(edition, newChapterFour(seed))
  ROUTES['billing-1986']![0]![1](p)
  ROUTES['no-shade']![0]![1](p)
  ROUTES['tub-statement']![1]![1](p)
  meet(p, 'draculina')
  const line = p.refused('ask', 'draculina', { topic: 'on-camera' })
  assert.match(line, /^Draculina: /)
  assert.match(line, /Norb: We still need the tape\.$/)
  assert.ok(availableTopics(p.state, 'draculina').includes('on-camera'))
  ROUTES['alibi-tape']![0]![1](p)
  p.go('mansion-parlour')
  p.act('ask', 'draculina', { topic: 'on-camera' })
  return p
}

for (const edition of editions) {
  const p = fileChapterFour(edition)
  for (const clue of CHAPTER_FOUR_REQUIRED) assert.ok(holds(p, clue), clue)
  assert.equal(p.state.ending, CHAPTER_FOUR_ENDING)
  const last = p.state.transcript.at(-1)!
  assert.match(last, /shade for people with no shade/)
  assert.match(last, /seems cleared/)
  assert.match(last, /on camera/i)
  assert.doesNotMatch(last, SPOILER)
  assert.doesNotMatch(last, /\bMarta\b/)
  assert.equal(
    actionForAudience(p.state, { verb: 'look', target: 'draculina' }, edition)
      .line,
    'Chapter Four has gone to press.',
  )
  assert.equal(monstriqueMoodFor(p.state, true), 'ending-lead')
  assert.ok(chapterScore(p.state, edition) > 40)
  assert.equal(chapterMaxScore(p.state, edition), chapterFourMaxScore(edition))
  assert.ok(generalSafeCase(p.state), 'the scripted run is general-safe')

  // Case file and achievements for the chapter.
  const at = '2026-11-28T23:00:00.000Z'
  const run = runEntryFor(p.state, edition, at)!
  assert.equal(run.ending, 'on-camera')
  assert.equal(run.maxScore, chapterFourMaxScore(edition))
  assert.equal(run.score, chapterScore(p.state, edition))
  for (const note of run.notes)
    assert.equal(
      (RUN_NOTES as Record<string, { chapter?: number }>)[note]!.chapter,
      4,
      note + ' belongs to Chapter Four',
    )
  assert.ok(missedLeads(run).length > 0)
  assert.ok(ENDING_ROUTE_NOTES['on-camera'].length > 30)
  const three = runEntryFor(
    { ...newChapterThree(3), ending: 'real-laguna' },
    edition,
    '2026-11-28T22:00:00.000Z',
  )!
  assert.equal(three.maxScore, chapterThreeMaxScore(edition))
  const files = recordRun([three], p.state, edition, at)
  assert.deepEqual(
    parseRuns(JSON.parse(JSON.stringify(files)), edition),
    files,
    'Chapter Three and Chapter Four case files both survive a reload',
  )
  const before = {
    ...p.state,
    ending: null,
    flags: p.state.flags.filter((flag) => flag !== 'chapter-four-filed'),
  }
  const codes = achievementsFor(before, p.state, ['on-camera'])
  assert.ok(codes.includes('monstress-convention-ending-on-camera'))
  assert.ok(!codes.includes('monstress-convention-all-endings'))
  const all = achievementsFor(before, p.state, [...MONSTRIQUE_ENDINGS])
  assert.ok(all.includes('monstress-convention-all-endings'))
  assert.ok(restoreCase(JSON.parse(JSON.stringify(p.state))))
}

// Room 205 reacts to the hill and hands over Harker File #4.
for (const edition of editions) {
  const p = player(edition)
  p.go('odette-room')
  assert.ok(
    !availableTopics(p.state, 'violet-ghost').includes('silver-findings'),
    'nothing to react to yet',
  )
  p.act('ask', 'violet-ghost', { topic: 'countess-alibi' })
  p.act('ask', 'odette-ghost', { topic: 'countess-alibi' })
  p.act('ask', 'odette-ghost', { topic: 'harker-file-four' })
  assert.ok(holds(p, 'harker-file-4') && holds(p, 'billing-1986'))
  assert.match(p.state.transcript.at(-1)!, /File Four/)
  ROUTES['tub-statement']![1]![1](p)
  p.go('odette-room')
  p.act('ask', 'violet-ghost', { topic: 'silver-findings' })
  assert.ok(holds(p, 'ghosts-heard-silver'))
  assert.match(p.state.transcript.at(-1)!, /cold cream/)
  p.act('ask', 'odette-ghost', { topic: 'silver-findings' })
  p.go('investigators-room')
  p.act('ask', 'nico', { topic: 'silver-findings' })
  const desk = p.refused('use', 'desk')
  assert.match(desk, /Countess/)
  for (const line of p.state.transcript) assert.doesNotMatch(line, SPOILER)
}

// Favours: gratitude only, never a gate. Romance payoffs are mature-only.
{
  const p = player('mature')
  meet(p, 'vespa')
  p.act('use', 'vespa', { item: 'camera' })
  assert.equal(p.state.gratitude.vespa, 1)
  p.refused('use', 'vespa', { item: 'camera' })
  p.act('take', 'ice-cooler')
  p.refused('take', 'ice-cooler')
  p.refused('use', 'vespa', { item: 'motel-ice' })
  assert.ok(holds(p, 'motel-ice'), 'a wrong use spends nothing')
  meet(p, 'blobzo')
  p.act('use', 'blobzo', { item: 'motel-ice' })
  assert.equal(p.state.gratitude.blobzo, 1)
  p.act('take', 'ice-cooler')
  assert.ok(holds(p, 'motel-ice'), 'the cooler never runs out')
  p.act('flirt', 'vespa')
  assert.ok(!holds(p, 'tub-dip'), 'Vespa asks first')
  p.act('flirt', 'vespa', { topic: 'yes' })
  assert.ok(holds(p, 'tub-dip'))
  meet(p, 'draculina')
  p.act('use', 'draculina', { item: 'camera' })
  assert.equal(p.state.gratitude.draculina, 1)
  p.act('flirt', 'draculina')
  p.act('flirt', 'draculina', { topic: 'yes' })
  assert.ok(holds(p, 'countess-matinee'))
  ROUTES['billing-1986']![1]![1](p)
  meet(p, 'cleo')
  p.act('use', 'cleo', { item: 'printers-proof' })
  assert.equal(p.state.gratitude.cleo, 1)
  p.act('flirt', 'cleo')
  assert.equal(generalSafeCase(p.state), false)
  assert.equal(
    chapterScore(p.state, 'mature') - chapterScore(p.state, 'general'),
    4,
  )
}

// The hot tub in the general edition: every clue, no dip, no flirt.
{
  const p = player('general')
  meet(p, 'vespa')
  p.act('use', 'tub')
  assert.match(p.state.transcript.at(-1)!, /Absolutely not/)
  for (const target of ['vespa', 'blobzo', 'draculina', 'cleo'])
    assert.equal(
      actionForAudience(p.state, { verb: 'flirt', target }, 'general').changed,
      false,
    )
  for (const topic of ['iris-neck'])
    assert.equal(
      actionForAudience(
        p.state,
        { verb: 'ask', target: 'vespa', topic },
        'general',
      ).changed,
      false,
      topic + ' is mature-only',
    )
  for (const flag of CHAPTER_FOUR_MATURE_FLAGS)
    assert.equal(
      parseAccountSave(
        {
          version: 1,
          savedAt: '2026-11-28T23:00:00.000Z',
          case: { ...newChapterFour(1), flags: [flag] },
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
  p.go('couture-house')
  p.act('take', 'garment-steamer')
  p.go('hot-tub')
  p.act('take', 'ice-cooler')
  p.swap()
  for (const room of CHAPTER_FOUR_ROOM_IDS) {
    const state: CaseState = {
      ...p.state,
      room,
      flags: [
        ...p.state.flags,
        'atelier-access',
        'mansion-invite',
        'vanity-access',
        'decal-lifted',
        'tape-played',
      ],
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
    assert.equal(
      actionForAudience(
        state,
        { verb: 'combine', item: 'camera', target: 'hand-steamer' },
        edition,
      ).changed,
      false,
    )
  }
}

// --- 5. Edition filtering ----------------------------------------------------

for (const room of CHAPTER_FOUR_ROOM_IDS) {
  const view = roomForAudience(room, 'general')
  assert.equal(view.hotspots.length, HOTEL_ROOMS[room].hotspots.length)
  assert.equal(view.caption, HOTEL_ROOMS[room].caption)
  for (const hotspot of view.hotspots)
    assert.ok(!hotspot.verbs.includes('flirt'))
}
for (const room of ['couture-house', 'mansion-parlour', 'hot-tub'])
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
      if (!result.changed) continue
      if (result.state.ending) {
        endings.add(result.state.ending)
        lines.push(result.line)
        continue
      }
      if (known(result.state) > known(state)) {
        if (CHAPTER_FOUR_ROOM_IDS.includes(result.state.room as never))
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
  const fresh = closure(newChapterFour(1), edition)
  assert.deepEqual([...fresh.endings], ['on-camera'], edition + ' fresh')
  // Every scored row is reachable; only the filing itself waits for the ending.
  assert.equal(
    chapterScore(fresh.state, edition) + 6,
    chapterFourMaxScore(edition),
    edition + ': every Chapter Four point can be earned',
  )
  const said = fresh.lines.join(' ')
  assert.ok(said.length > 4000, 'Chapter Four lines were collected')
  for (const line of fresh.lines) assert.doesNotMatch(line, SPOILER, line)
  if (edition === 'general') {
    assert.ok(generalSafeCase(fresh.state))
    assert.doesNotMatch(said, /kiss|necker|hickey|\bsex|\bgin\b|swimsuit/i)
    for (const flag of CHAPTER_FOUR_MATURE_FLAGS)
      assert.ok(!fresh.state.flags.includes(flag))
    assert.ok(!fresh.state.flags.some((flag) => flag.startsWith('flirted-')))
  } else {
    for (const flag of CHAPTER_FOUR_MATURE_FLAGS)
      assert.ok(fresh.state.flags.includes(flag), flag + ' reachable, opt-in')
  }
  for (let walk = 1; walk <= 12; walk++) {
    const roll = random(walk * 104729 + 7)
    let state = newChapterFour(walk)
    for (let step = 0; step < 80; step++) {
      const options = offered(state, edition)
        .map((next) => next())
        .filter((result) => result.changed && !result.state.ending)
      if (!options.length) break
      state = options[Math.floor(roll() * options.length)]!.state
    }
    const rest = closure(state, edition)
    assert.ok(
      rest.endings.has('on-camera'),
      `${edition} walk ${walk}: Chapter Four stays winnable (${state.room})`,
    )
    if (edition === 'general') assert.ok(generalSafeCase(rest.state))
  }
}

// Moods: the couture house and the mansion have their own themes.
assert.equal(
  monstriqueMoodFor({ room: 'couture-house', ending: null }, true),
  'couture',
)
assert.equal(
  monstriqueMoodFor({ room: 'mansion-screening', ending: null }, true),
  'mansion',
)

// --- 7. Saves ----------------------------------------------------------------

// Old Chapter One, Two and Three saves load exactly as they were.
const oldOne = { ...newCase(4), room: 'front-office' as RoomId }
assert.deepEqual(restoreCase(JSON.parse(JSON.stringify(oldOne))), oldOne)
const oldTwo = { ...newChapterTwo(4), room: 'snack-bar' as RoomId }
assert.deepEqual(restoreCase(JSON.parse(JSON.stringify(oldTwo))), oldTwo)
const oldThree = { ...newChapterThree(4), room: 'bait-shop' as RoomId }
const keptThree = restoreCase(JSON.parse(JSON.stringify(oldThree)))!
assert.deepEqual(keptThree, oldThree)
assert.equal(chapterOf(keptThree), 3)

// A Chapter Four save round-trips at version 3 with no new required field.
const midway = fileChapterFour('general').state
assert.equal(midway.version, 3, 'saves stay version 3')
const roundTrip = restoreCase(JSON.parse(JSON.stringify(midway)))!
assert.deepEqual(roundTrip, midway)
assert.equal(roundTrip.chapter, 4)
assert.deepEqual(roundTrip.filed, ['lead-earned', 'five-knives', 'real-laguna'])
assert.equal(roundTrip.ending, 'on-camera')
// Chapter Five needs Chapter Four filed first, so this save stays in Four.
assert.equal(chapterOf(restoreCase({ ...midway, chapter: 5 })!), 4)
assert.equal(chapterOf(restoreCase({ ...midway, chapter: 6 })!), 4)
assert.equal(restoreCase({ ...midway, chapter: 7 }), null)
assert.equal(restoreCase({ ...midway, filed: ['nope'] }), null)
// A hand-edited Chapter Four save without a filed Chapter Three falls back.
const forged = restoreCase({
  ...newChapterFour(2),
  filed: ['lead-earned', 'five-knives'],
  room: 'mansion-vanity',
})!
assert.equal(chapterOf(forged), 3)
assert.ok(!CHAPTER_FOUR_ROOM_IDS.includes(forged.room as never))
// A Chapter Four save parked behind a door it has not opened steps back out.
const fresh4 = newChapterFour(2)
const parked = restoreCase({ ...fresh4, room: 'mansion-vanity' })!
assert.equal(parked.room, 'city-map')
assert.equal(
  restoreCase({ ...fresh4, room: 'couture-atelier' })!.room,
  'couture-house',
)
// Account saves: the general slot takes a Chapter Four case, mature flags out.
assert.ok(
  parseAccountSave(
    {
      version: 1,
      savedAt: '2026-11-28T23:00:00.000Z',
      case: midway,
      kit: null,
    },
    'general',
  ),
)

const workflow = source('.github/workflows/contract-tests.yml')
assert.match(
  workflow,
  /run: npx tsx utils\/scripts\/verifyMonstriqueChapter4\.test\.ts/,
  'runs in CI',
)

console.log(
  `Monstrique Chapter Four: Silver Bite handoff, ${Object.keys(ROUTES).length} keys with two or more routes, both editions to "On Camera All Night" (${chapterFourMaxScore('mature')} mature, ${chapterFourMaxScore('general')} general), random walks, Norb hands-off, Room 205, case files, spoiler rule and saves passed`,
)
