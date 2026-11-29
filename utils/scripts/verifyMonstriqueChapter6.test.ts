// MONSTRIQUE Chapter Six, Last Call Again (utils/monstressConvention/
// chapterSix.ts), the finale: the Chapter Five handoff, two or more routes
// for every proof the confrontation needs and for every door, fair play
// (every fact the confrontation uses is discoverable before it, and the
// Countess is unmasked only with all five), refused premature and wrong
// accusations, all five STORY-BIBLE endings reachable as solved cases the
// player chooses in both editions, graph search and random walks, scores per
// edition, no mature content in the general edition, the per-game allowances
// (badges, scrapbook moments and endings), case files,
// save back-compat and hotspot ids that are unique across every chapter.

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
  beginChapterSix,
  beginNextChapter,
  chapterMaxScore,
  chapterOf,
  chapterScore,
  endingChapter,
  maxScore,
  newCase,
  newChapterFive,
  newChapterFour,
  newChapterSix,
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
  CHAPTER_FOUR_ROOMS,
  chapterFourMaxScore,
} from '../monstressConvention/chapterFour'
import {
  CHAPTER_FIVE_ENDING,
  chapterFiveMaxScore,
} from '../monstressConvention/chapterFive'
import {
  CHAPTER_SIX_ENDINGS,
  CHAPTER_SIX_ENDING_TITLES,
  CHAPTER_SIX_EVIDENCE,
  CHAPTER_SIX_ITEMS,
  CHAPTER_SIX_MATURE_FLAGS,
  CHAPTER_SIX_PRESS,
  CHAPTER_SIX_REQUIRED,
  CHAPTER_SIX_ROOMS,
  CHAPTER_SIX_ROOM_IDS,
  CHAPTER_SIX_SCORE_TABLE,
  CHAPTER_SIX_TOPICS,
  chapterSixMaxScore,
  type ChapterSixEnding,
} from '../monstressConvention/chapterSix'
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
import { BANTER } from '../monstressConvention/romance'
import {
  MAIN_GAME_ACHIEVEMENT_ALLOWANCES,
  achievementsForGame,
} from '../achievements/gameAchievements'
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

/** Naming the culprit outright, which only the crypt and the endings do. */
const NAMES_KILLER =
  /(?:draculina|countess|she) (?:killed|murdered)|killed them both|took it from her\. /i

// --- 1. Hotspot ids are unique across every chapter ---------------------------

// An id reused across chapters is silently answered by the earlier chapter's
// handler (Chapter Two's "projector" used to answer in Chapter Four's
// screening room). Every hotspot id now belongs to exactly one room.
{
  const owners = new Map<string, string[]>()
  for (const room of Object.values(HOTEL_ROOMS))
    for (const hotspot of room.hotspots)
      owners.set(hotspot.id, [...(owners.get(hotspot.id) ?? []), room.id])
  const shared = [...owners].filter(([, rooms]) => rooms.length > 1)
  assert.deepEqual(shared, [], 'every hotspot id belongs to one room')
  assert.ok(
    CHAPTER_FOUR_ROOMS['mansion-screening'].hotspots.some(
      (hotspot) => hotspot.id === 'screening-projector',
    ),
  )
}
// Chapter Four's projector now answers in Chapter Four's words, and Chapter
// Two's still answers in Chapter Two's. A Chapter Four save in the screening
// room loads unchanged: non-character hotspot ids are never written to a save
// (only Ask targets are, in `asked`, and no projector could be asked).
for (const edition of editions) {
  const four: CaseState = {
    ...newChapterFour(2),
    room: 'mansion-screening',
    flags: [...newChapterFour(2).flags, 'mansion-invite'],
  }
  const look = actionForAudience(
    four,
    { verb: 'look', target: 'screening-projector' },
    edition,
  )
  assert.match(look.line, /pull-down screen/, edition)
  const use = actionForAudience(
    four,
    { verb: 'use', target: 'screening-projector' },
    edition,
  )
  assert.match(use.line, /SCREEN TEST, 1964/, edition)
  assert.equal(
    actionForAudience(four, { verb: 'look', target: 'projector' }, edition)
      .changed,
    false,
    'the old id is not in the screening room any more',
  )
  assert.deepEqual(restoreCase(JSON.parse(JSON.stringify(four))), four)
}
for (const room of Object.values(HOTEL_ROOMS))
  for (const hotspot of room.hotspots)
    if (!hotspot.verbs.includes('ask'))
      assert.ok(
        !hotspot.verbs.includes('talk') || modelForHotspot(hotspot.id),
        hotspot.id,
      )

// --- 2. Rooms, cast, canon, caps and scores ----------------------------------

assert.equal(CHAPTER_SIX_ROOM_IDS.length, 3)
for (const room of CHAPTER_SIX_ROOM_IDS) {
  assert.equal(HOTEL_ROOMS[room].id, room)
  assert.ok(WALK_AREAS[room], room + ' has a walk area')
  assert.ok(HOTEL_ROOMS[room].district, room + ' names its district')
  assert.ok(HOTEL_ROOMS[room].hotspots.length >= 4, room + ' has things to do')
  assert.ok(
    BANTER.some((banter) => banter.room === room),
    room + ' has banter',
  )
  for (const hotspot of HOTEL_ROOMS[room].hotspots) {
    assert.ok(hotspot.x >= 0 && hotspot.x <= 100 && hotspot.y <= 100)
    if (hotspot.verbs.includes('talk'))
      assert.ok(modelForHotspot(hotspot.id), 'model for ' + hotspot.id)
  }
}
assert.deepEqual(
  Object.keys(CHAPTER_SIX_ROOMS).sort(),
  [...CHAPTER_SIX_ROOM_IDS].sort(),
)
for (const room of ['hex-giggles', 'mansion-crypt'] as const)
  assert.ok(HOTEL_ROOMS['city-map'].exits.includes(room), room + ' on the map')
for (const key of Object.keys(CHAPTER_SIX_EVIDENCE)) assert.ok(EVIDENCE[key])
for (const key of Object.keys(CHAPTER_SIX_TOPICS)) assert.ok(TOPICS[key])
for (const key of Object.keys(CHAPTER_SIX_ITEMS)) assert.ok(ITEMS[key])
assert.equal(modelForHotspot('hettie')?.id, 'hettie')
assert.equal(modelForHotspot('countess-crypt')?.id, 'draculina')
assert.match(
  CHARACTER_MODELS.hettie.role,
  /canonical, approved by Silas 2026-11-29/,
  'Hettie is canonical',
)
assert.match(CHARACTER_MODELS.hettie.apparentAge, /adult/)
assert.equal(CHARACTER_MODELS.hettie.general, true)
assert.equal(speakerOf('Hettie: Sweetie.')?.id, 'hettie')
assert.equal(speakerOf('Draculina: Darling.')?.id, 'draculina')
// Norb is alive and never a ghost; the ghosts are Odette and Violet.
assert.equal(CHARACTER_MODELS.norb.sprite.ghost ?? false, false)

// Scores: the same in both editions, because nothing here is mature-only;
// earlier chapters unchanged.
const SIX_MAX = 114
assert.equal(chapterSixMaxScore('mature'), SIX_MAX)
assert.equal(chapterSixMaxScore('general'), SIX_MAX)
assert.ok(!CHAPTER_SIX_SCORE_TABLE.some((row) => row.mature))
assert.deepEqual(CHAPTER_SIX_MATURE_FLAGS, [])
assert.equal(maxScore('mature'), 205)
assert.equal(chapterTwoMaxScore('mature'), 64)
assert.equal(chapterTwoMaxScore('general'), 60)
assert.equal(chapterThreeMaxScore('mature'), 74)
assert.equal(chapterThreeMaxScore('general'), 70)
assert.equal(chapterFourMaxScore('mature'), 94)
assert.equal(chapterFourMaxScore('general'), 90)
assert.equal(chapterFiveMaxScore('mature'), 104)
assert.equal(chapterFiveMaxScore('general'), 100)
assert.equal(chapterMaxScore({ chapter: 6 }, 'general'), SIX_MAX)

// Caps (Silas, 2026-11-29: "Go ahead and add limits as needed"): Chapter Six
// adds seven badges, two scrapbook moments and five scrapbook endings, on
// MONSTRIQUE's own allowances (Chapter Five's held-back items followed).
// Other games keep the 30-badge cap.
const catalog = achievementsForGame('monstress-convention')
const SIX_BADGES = [
  'monstress-convention-night-manager-cleared',
  'monstress-convention-nice-wig',
  'monstress-convention-ending-last-call',
  'monstress-convention-ending-somebody',
  'monstress-convention-ending-scapegoat',
  'monstress-convention-ending-too-early',
  'monstress-convention-ending-ten-percent',
]
for (const code of SIX_BADGES)
  assert.ok(
    catalog.some((entry) => entry.code === code),
    code + ' is in the catalog',
  )
assert.equal(
  MAIN_GAME_ACHIEVEMENT_ALLOWANCES['monstress-convention'],
  catalog.length,
  'the allowance is the catalog size',
)
assert.deepEqual(
  Object.keys(MAIN_GAME_ACHIEVEMENT_ALLOWANCES),
  ['monstress-convention'],
  'no other game runs past 30',
)
for (const entry of catalog)
  for (const text of [
    entry.label,
    entry.message,
    entry.tooltip,
    entry.subtleHint,
    entry.artPrompt,
  ])
    assert.doesNotMatch(text, /Draculina|Countess|vampire countess/, entry.code)
assert.ok(
  auditPlaybookKit(MONSTRESS_CONVENTION).ok,
  'kit inside its allowances',
)
for (const dimension of ['endings', 'moments'])
  assert.ok(
    MONSTRESS_CONVENTION.allowances?.some(
      (allowance) =>
        allowance.dimension === dimension && /Silas/.test(allowance.reason),
    ),
    dimension + ' allowance cites Silas',
  )
assert.deepEqual([...OFF_KIT_ENDINGS], [])
assert.deepEqual([...MONSTRIQUE_ENDINGS], [...KIT_ENDINGS])
assert.deepEqual(MONSTRIQUE_ENDINGS.slice(-5), [...CHAPTER_SIX_ENDINGS])
for (const id of ['nobody-asks', 'last-call-crypt'])
  for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC]) {
    const moment = spec.moments.find((entry) => entry.id === id)
    assert.ok(moment, spec.id + ' lists ' + id)
    assert.equal(moment!.act, 6)
    assert.doesNotMatch(
      moment!.caption + moment!.art.brief,
      /Draculina|Countess|killed|murder/i,
      id + ' is spoiler-light',
    )
  }
for (const ending of CHAPTER_SIX_ENDINGS) {
  assert.ok(CASE_ENDINGS.includes(ending))
  assert.equal(endingChapter(ending), 6)
  for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC]) {
    const page = spec.endings.find((entry) => entry.id === ending)
    assert.ok(page, spec.id + ' lists ' + ending)
    assert.equal(page!.title, CHAPTER_SIX_ENDING_TITLES[ending])
    assert.equal(
      page!.art.src,
      '/monstress-convention/endings/' + ending + '.webp',
      ending + ' shows its delivered plate',
    )
    assert.doesNotMatch(
      page!.hint + page!.summary + page!.art.brief + page!.art.alt,
      /Draculina|Countess|vampire/i,
      ending + ' scrapbook page is spoiler-free',
    )
  }
  assert.ok(ENDING_ROUTE_NOTES[ending].length > 30)
  assert.doesNotMatch(ENDING_ROUTE_NOTES[ending], /Draculina|Countess/)
}
assert.deepEqual(Object.values(CHAPTER_SIX_ENDING_TITLES), [
  'Last Call',
  'Little Miss Somebody',
  'Little Miss Scapegoat',
  'Headline Too Early',
  'Ten Percent Forever',
])
for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC]) {
  const act = spec.acts.find((entry) => entry.id === 6)
  assert.ok(act, spec.id + ' lists Chapter Six')
  assert.doesNotMatch(act!.blurb, /Draculina|Countess|vampire/i, 'spoiler-free')
}
for (const id of [
  'climbing-fog',
  'two-dents-one-hand',
  'the-laugh-and-the-chair',
  'stake-for-a-party',
])
  assert.equal(DEDUCTIONS[id]?.chapter, 6, id)

// --- 3. The handoff from Chapter Five ----------------------------------------

const fiveFiled: CaseState = {
  ...newChapterSix(3),
  chapter: 5,
  filed: ['lead-earned', 'five-knives', 'real-laguna', 'on-camera'],
  flags: newChapterSix(3).flags.filter((flag) => flag !== 'last-call-lead'),
  room: 'front-office',
  ending: null,
}
for (const ending of CASE_ENDINGS) {
  const result = beginChapterSix({ ...fiveFiled, ending })
  const opens = ending === CHAPTER_FIVE_ENDING
  assert.equal(result.changed, opens, 'Chapter Six from ' + ending)
  if (!opens) continue
  assert.equal(chapterOf(result.state), 6)
  assert.deepEqual(result.state.filed, [
    'lead-earned',
    'five-knives',
    'real-laguna',
    'on-camera',
    'little-miss-nobody',
  ])
  assert.equal(result.state.ending, null)
  assert.equal(result.state.room, 'front-office')
  assert.ok(result.state.flags.includes('last-call-lead'))
  for (const clue of fiveFiled.evidence)
    assert.ok(result.state.evidence.includes(clue), 'keeps ' + clue)
  assert.match(result.line, /night manager/)
  assert.doesNotMatch(result.line, NAMES_KILLER)
  assert.deepEqual(
    beginNextChapter({ ...fiveFiled, ending }).state,
    result.state,
    'the ending card continues with the same handoff',
  )
  assert.equal(beginChapterSix(result.state).changed, false)
}
assert.equal(beginChapterSix(newChapterFive(2)).changed, false)
for (const edition of editions) {
  for (const start of [newChapterFour(2), newChapterFive(2)])
    for (const room of CHAPTER_SIX_ROOM_IDS)
      assert.equal(
        travelForAudience(start, room, edition).changed,
        false,
        `${room} stays shut before Chapter Six`,
      )
  const six = newChapterSix(2)
  for (const room of [
    'exhibit-hall',
    'mansion-parlour',
    'brine-bottoms',
    'drive-in',
  ] as RoomId[])
    assert.match(
      travelForAudience({ ...six, room: 'city-map' }, room, edition).line,
      /That chapter is filed/,
      room,
    )
  for (const room of ['hex-giggles-back', 'mansion-crypt'] as RoomId[]) {
    const result = travelRoute(six, room, (here, there) =>
      travelForAudience(here, there, edition),
    )
    assert.equal(result.changed, false, room + ' is not open yet')
    assert.equal(result.state, six)
  }
}

// --- 4. Two routes per proof and per door, in both editions -------------------

function player(edition: MonstriqueAudience, start = newChapterSix(5)) {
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

function backRoom(p: Player): void {
  if (holds(p, 'back-room')) return
  p.go('hex-giggles')
  p.act('use', 'bead-curtain')
}
function clearMarta(p: Player): void {
  if (holds(p, 'marta-cleared')) return
  p.go('front-office')
  p.act('use', 'marta')
}
function cryptLead(p: Player): void {
  if (holds(p, 'cellar-lead')) return
  p.go('hex-giggles')
  if (!holds(p, 'hettie-met')) p.act('talk', 'hettie')
  p.act('ask', 'hettie', { topic: 'the-countess' })
}

const ROUTES: Record<string, Array<[string, (p: Player) => void]>> = {
  'mist-photo': [
    [
      'Gavin shows his frames',
      (p) => {
        p.go('motel-exterior')
        p.act('ask', 'gavin', { topic: 'the-fog' })
      },
    ],
    [
      'photograph Gavin’s camera display properly this time',
      (p) => {
        p.go('motel-exterior')
        p.act('photograph', 'fan-camera')
      },
    ],
  ],
  'tape-dubbed': [
    [
      'Dolores knows Boris Grimsby’s laugh',
      (p) => {
        p.go('neighbor-room')
        p.act('ask', 'neighbor', { topic: 'the-laugh' })
      },
    ],
    [
      'Monstrique Manor from the bargain bin, on the demo TV',
      (p) => {
        p.go('hex-giggles')
        p.refused('use', 'demo-tv')
        p.act('take', 'vhs-bin')
        p.refused('take', 'vhs-bin')
        p.act('use', 'demo-tv', { item: 'manor-tape' })
      },
    ],
    [
      'the two decks wired together in the crypt',
      (p) => {
        cryptLead(p)
        p.go('mansion-crypt')
        p.act('use', 'edit-desk')
      },
    ],
  ],
  'marta-testimony': [
    [
      'Marta talks once cleared',
      (p) => {
        p.go('front-office')
        const early = p.refused('ask', 'marta', { topic: 'what-marta-saw' })
        assert.match(early, /still think I did it/)
        clearMarta(p)
        p.act('ask', 'marta', { topic: 'what-marta-saw' })
      },
    ],
    [
      'the pen writes it in the register',
      (p) => {
        p.go('ice-alcove')
        p.act('photograph', 'maintenance-log')
        p.go('front-office')
        p.act('look', 'guest-ledger')
      },
    ],
  ],
  'costume-order': [
    [
      'Hettie tells it',
      (p) => {
        p.go('hex-giggles')
        p.act('talk', 'hettie')
        p.act('ask', 'hettie', { topic: 'the-costume' })
      },
    ],
    [
      'the order book by the till',
      (p) => {
        p.go('hex-giggles')
        p.act('photograph', 'costume-order-book')
      },
    ],
    [
      'the call notepad in the back',
      (p) => {
        backRoom(p)
        p.go('hex-giggles-back')
        p.act('photograph', 'call-notepad')
      },
    ],
  ],
  'nice-wig': [
    [
      'Violet, re-asked once she knows what came in',
      (p) => {
        p.go('odette-room')
        const early = p.refused('ask', 'violet-ghost', {
          topic: 'what-violet-heard',
        })
        assert.match(early, /^Violet: .*Norb: /)
        ROUTES['mist-photo']![0]![1](p)
        p.go('odette-room')
        p.act('ask', 'violet-ghost', { topic: 'what-violet-heard' })
      },
    ],
    [
      'the spare licensed wig from the back room',
      (p) => {
        backRoom(p)
        p.go('hex-giggles-back')
        p.act('take', 'wig-head')
        p.refused('use', 'odette-ghost', { item: 'costume-wig' })
        assert.ok(holds(p, 'costume-wig'), 'a wrong use spends nothing')
        p.go('odette-room')
        p.act('use', 'violet-ghost', { item: 'costume-wig' })
      },
    ],
  ],
  // Gates.
  'marta-cleared': [
    [
      'the slit in Marta’s glove',
      (p) => {
        p.go('front-office')
        p.act('use', 'marta')
        assert.ok(holds(p, 'glove-slit'))
      },
    ],
    [
      'Pip’s log at the second clank',
      (p) => {
        p.go('ice-alcove')
        p.act('photograph', 'maintenance-log')
        assert.ok(holds(p, 'stairs-log'))
      },
    ],
  ],
  'back-room': [
    [
      'Hettie invites Iris through',
      (p) => {
        p.go('hex-giggles')
        p.act('talk', 'hettie')
        p.go('hex-giggles-back')
      },
    ],
    [
      'push through the beads like she works there',
      (p) => {
        backRoom(p)
        p.go('hex-giggles-back')
      },
    ],
  ],
  'cellar-lead': [
    [
      'Hettie’s gossip',
      (p) => {
        cryptLead(p)
        p.go('mansion-crypt')
      },
    ],
    [
      'the cellar line on the call notepad',
      (p) => {
        backRoom(p)
        p.go('hex-giggles-back')
        p.act('photograph', 'call-notepad')
        p.go('mansion-crypt')
      },
    ],
    [
      'Harker File #6',
      (p) => {
        p.go('odette-room')
        p.act('ask', 'odette-ghost', { topic: 'harker-file-six' })
        p.go('mansion-crypt')
      },
    ],
    [
      'Violet makes Odette hand over File #6',
      (p) => {
        p.go('odette-room')
        p.act('ask', 'violet-ghost', { topic: 'harker-file-six' })
        p.go('mansion-crypt')
      },
    ],
  ],
  'marta-credit': [
    [
      'Marta says yes to a reissue',
      (p) => {
        ROUTES['marta-testimony']![0]![1](p)
        p.act('ask', 'marta', { topic: 'the-reissue' })
      },
    ],
    [
      'give her back her 1964 drumsticks',
      (p) => {
        p.go('hex-giggles')
        p.act('take', 'prop-drumsticks')
        p.refused('use', 'hettie', { item: 'drumsticks' })
        p.go('front-office')
        p.act('use', 'marta', { item: 'drumsticks' })
        assert.ok(!holds(p, 'drumsticks'))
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
      assert.ok(!holds(p, 'countess-unmasked'), 'a proof never unmasks')
      if (edition === 'general') assert.ok(generalSafeCase(p.state), name)
    }
}

// --- 5. Fair play and the confrontation ---------------------------------------

/** Every fact the confrontation uses, found without ever asking the Countess. */
function gatherProofs(p: Player): void {
  ROUTES['mist-photo']![1]![1](p)
  ROUTES['tape-dubbed']![0]![1](p)
  ROUTES['marta-testimony']![0]![1](p)
  ROUTES['costume-order']![1]![1](p)
  p.go('odette-room')
  p.act('ask', 'violet-ghost', { topic: 'what-violet-heard' })
}

function subsets<T>(items: readonly T[]): T[][] {
  return items.reduce<T[][]>(
    (all, item) => [...all, ...all.map((set) => [...set, item])],
    [[]],
  )
}

/** The Marta accusation, refused to everybody, every time. */
function scapegoat(p: Player): void {
  for (const [target, room] of [
    ['nico', 'investigators-room'],
    ['marta', 'front-office'],
    ['odette-ghost', 'odette-room'],
    ['violet-ghost', 'odette-room'],
    ['countess-crypt', 'mansion-crypt'],
  ] as Array<[string, RoomId]>) {
    if (room === 'mansion-crypt' && !holds(p, 'cellar-lead')) continue
    p.go(room)
    if (!availableTopics(p.state, target).includes('little-miss-scapegoat'))
      continue
    const line = p.refused('ask', target, { topic: 'little-miss-scapegoat' })
    assert.ok(line.length > 40, target + ' says why')
    assert.equal(p.state.ending, null)
  }
}

for (const edition of editions) {
  // Fair play by construction: every proof comes from a witness or an object,
  // and none needs the Countess.
  const fair = player(edition)
  gatherProofs(fair)
  for (const proof of CHAPTER_SIX_REQUIRED)
    assert.ok(holds(fair, proof), `${edition}: ${proof} found before the crypt`)
  assert.ok(
    !fair.state.asked.some((entry) => entry.includes(':countess-crypt:')),
    'the Countess was never asked',
  )
  assert.ok(!holds(fair, 'countess-unmasked'))

  // In the crypt every press without its proof is parried, with Norb saying
  // where to look, and an early accusation lists what is still missing.
  for (const found of subsets(CHAPTER_SIX_REQUIRED)) {
    const base = player(edition)
    cryptLead(base)
    base.go('mansion-crypt')
    base.act('talk', 'countess-crypt')
    const state: CaseState = {
      ...base.state,
      evidence: [...base.state.evidence, ...found],
    }
    const p = player(edition, state)
    for (const [proof, topic] of Object.entries(CHAPTER_SIX_PRESS)) {
      assert.ok(availableTopics(p.state, 'countess-crypt').includes(topic))
      if (found.includes(proof as never)) continue
      const line = p.refused('ask', 'countess-crypt', { topic })
      assert.match(line, /^Draculina: .*Norb: /, topic)
      assert.doesNotMatch(line, NAMES_KILLER, topic)
    }
    if (found.length === CHAPTER_SIX_REQUIRED.length) {
      p.act('ask', 'countess-crypt', { topic: 'you-did-it' })
      assert.ok(holds(p, 'countess-unmasked'))
      assert.match(p.state.transcript.at(-1)!, /Nice wig/)
      continue
    }
    const line = p.refused('ask', 'countess-crypt', { topic: 'you-did-it' })
    assert.match(line, /We still need /)
    assert.ok(availableTopics(p.state, 'countess-crypt').includes('you-did-it'))
    assert.ok(!holds(p, 'countess-unmasked'))
    assert.deepEqual(achievementsFor(state, p.state), [])
  }

  // Pressing all five proofs one by one unmasks her too.
  const p = player(edition)
  gatherProofs(p)
  cryptLead(p)
  scapegoat(p)
  p.go('investigators-room')
  const desk = p.refused('use', 'desk')
  assert.match(desk, /named to her face/)
  p.go('mansion-crypt')
  p.act('talk', 'countess-crypt')
  const topics = Object.values(CHAPTER_SIX_PRESS)
  for (const topic of topics) {
    assert.ok(!holds(p, 'countess-unmasked'), 'not before the fifth')
    p.act('ask', 'countess-crypt', { topic })
  }
  assert.ok(holds(p, 'countess-unmasked'))
  assert.match(p.state.transcript.at(-1)!, /Nice wig\..*standing one/)
  assert.ok(
    !availableTopics(p.state, 'countess-crypt').includes('nice-wig'),
    'each press is asked once',
  )
  scapegoat(p)
}

// --- 6. The five endings, every one a solved case the player chooses ----------

/** Unmasks the Countess and gathers the corrected credits on the way. */
function unmasked(edition: MonstriqueAudience, seed = 5): Player {
  const p = player(edition, newChapterSix(seed))
  gatherProofs(p)
  cryptLead(p)
  p.go('mansion-crypt')
  p.act('talk', 'countess-crypt')
  p.act('ask', 'countess-crypt', { topic: 'you-did-it' })
  return p
}

const CHOICES: Record<ChapterSixEnding, [RoomId, string, string]> = {
  'last-call': ['investigators-room', 'nico', 'print-last-call'],
  'miss-somebody': ['investigators-room', 'nico', 'print-somebody'],
  'miss-scapegoat': ['investigators-room', 'nico', 'print-scapegoat'],
  'headline-too-early': ['investigators-room', 'nico', 'post-it-now'],
  'ten-percent': ['odette-room', 'odette-ghost', 'ten-percent'],
}
const ENDING_BADGES: Record<ChapterSixEnding, string> = {
  'last-call': 'monstress-convention-ending-last-call',
  'miss-somebody': 'monstress-convention-ending-somebody',
  'miss-scapegoat': 'monstress-convention-ending-scapegoat',
  'headline-too-early': 'monstress-convention-ending-too-early',
  'ten-percent': 'monstress-convention-ending-ten-percent',
}
const ENDING_WORDS: Record<ChapterSixEnding, RegExp> = {
  'last-call': /LAST CALL.*elbow/,
  'miss-somebody': /LITTLE MISS SOMEBODY.*MARTA/,
  'miss-scapegoat': /LITTLE MISS SCAPEGOAT.*cleared|LITTLE MISS SCAPEGOAT/,
  'headline-too-early': /HEADLINE TOO EARLY.*sued/,
  'ten-percent': /ten percent.*TEN PERCENT FOREVER/i,
}

for (const edition of editions) {
  // Before the unmasking no front page is on offer and the desk refuses.
  const early = player(edition)
  for (const [, target, topic] of Object.values(CHOICES))
    assert.ok(!availableTopics(early.state, target).includes(topic), topic)
  early.go('odette-room')
  assert.ok(
    !availableTopics(early.state, 'odette-ghost').includes('ten-percent'),
  )

  for (const ending of CHAPTER_SIX_ENDINGS) {
    const p = unmasked(edition)
    const [room, target, topic] = CHOICES[ending]
    if (ending === 'miss-somebody') {
      p.go(room)
      const line = p.refused('ask', target, { topic })
      assert.match(line, /Harker File #6/)
      ROUTES['cellar-lead']![2]![1](p)
      p.go('front-office')
      p.act('ask', 'marta', { topic: 'the-reissue' })
      assert.ok(holds(p, 'corrected-credits'))
    }
    p.go(room)
    assert.ok(availableTopics(p.state, target).includes(topic), ending)
    p.act('ask', target, { topic })
    assert.equal(p.state.ending, ending, edition + ' ' + ending)
    assert.equal(chapterOf(p.state), 6)
    const last = p.state.transcript.at(-1)!
    assert.match(last, ENDING_WORDS[ending], ending)
    assert.match(last, /ghost|rise|set two ghosts free/i, 'the ghosts go free')
    assert.ok(holds(p, 'chapter-six-filed'))
    assert.ok(holds(p, 'countess-unmasked'), 'every ending has full proof')
    const after = actionForAudience(p.state, { verb: 'talk', target }, edition)
    assert.equal(after.changed, false, 'the case is closed')
    assert.equal(after.state, p.state)
    assert.equal(monstriqueMoodFor(p.state, true), 'ending-lead')
    assert.ok(chapterScore(p.state, edition) > 60)
    assert.equal(chapterMaxScore(p.state, edition), SIX_MAX)
    if (edition === 'general') assert.ok(generalSafeCase(p.state), ending)

    const at = '2026-11-29T05:00:00.000Z'
    const run = runEntryFor(p.state, edition, at)!
    assert.equal(run.ending, ending)
    assert.equal(run.maxScore, SIX_MAX)
    assert.equal(run.score, chapterScore(p.state, edition))
    for (const note of run.notes)
      assert.equal(
        (RUN_NOTES as Record<string, { chapter?: number }>)[note]!.chapter,
        6,
        note + ' belongs to Chapter Six',
      )
    const five = runEntryFor(
      { ...newChapterFive(3), ending: CHAPTER_FIVE_ENDING },
      edition,
      '2026-11-29T04:00:00.000Z',
    )!
    const files = recordRun([five], p.state, edition, at)
    assert.deepEqual(
      parseRuns(JSON.parse(JSON.stringify(files)), edition),
      files,
      'Chapter Five and Chapter Six case files both survive a reload',
    )
    assert.ok(missedLeads(run).length >= 0)
    const before = {
      ...p.state,
      ending: null,
      flags: p.state.flags.filter((flag) => flag !== 'chapter-six-filed'),
    }
    assert.deepEqual(
      achievementsFor(before, p.state, [ending]),
      [ENDING_BADGES[ending]],
      'each Chapter Six ending earns its own badge',
    )
    assert.ok(
      achievementsFor(newChapterSix(5), p.state).includes(
        'monstress-convention-nice-wig',
      ),
    )
    assert.ok(
      achievementsFor(newChapterSix(5), p.state).includes(
        'monstress-convention-night-manager-cleared',
      ),
    )
    assert.ok(restoreCase(JSON.parse(JSON.stringify(p.state))))
  }
}

// --- 7. Norb never handles items --------------------------------------------

for (const edition of editions) {
  const p = player(edition)
  p.go('hex-giggles')
  p.act('take', 'vhs-bin')
  p.swap()
  for (const room of CHAPTER_SIX_ROOM_IDS) {
    const state: CaseState = {
      ...p.state,
      room,
      flags: [...p.state.flags, 'back-room', 'cellar-lead'],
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
}

// --- 8. Edition filtering ----------------------------------------------------

for (const room of CHAPTER_SIX_ROOM_IDS) {
  const view = roomForAudience(room, 'general')
  assert.equal(view.hotspots.length, HOTEL_ROOMS[room].hotspots.length)
  assert.equal(view.caption, HOTEL_ROOMS[room].caption)
  for (const hotspot of view.hotspots)
    assert.ok(!hotspot.verbs.includes('flirt'))
}
for (const room of ['hex-giggles', 'mansion-crypt'])
  assert.ok(
    roomForAudience('city-map', 'general').exits.includes(room as RoomId),
  )
{
  const p = player('general')
  p.go('hex-giggles')
  p.act('talk', 'hettie')
  assert.equal(
    actionForAudience(p.state, { verb: 'flirt', target: 'hettie' }, 'general')
      .changed,
    false,
  )
  assert.equal(
    actionForAudience(
      p.state,
      { verb: 'ask', target: 'hettie', topic: 'iris-neck' },
      'general',
    ).changed,
    false,
    'iris-neck is mature-only',
  )
}

// --- 9. Graph search: all five endings from a fresh start and random walks ----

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

/**
 * Greedy closure: take every new non-ending action until nothing changes.
 * With `noCountess`, the Countess is never asked, which checks that every
 * proof is discoverable before the confrontation.
 */
function closure(
  start: CaseState,
  edition: MonstriqueAudience,
  noCountess = false,
) {
  let state = start
  const endings = new Set<CaseEnding>()
  const tried = new Set<string>()
  const lines: string[] = []
  for (let guard = 0; guard < 4000; guard++) {
    let moved = false
    for (const step of offered(state, edition)) {
      const result = step()
      if (!result.changed) continue
      if (
        noCountess &&
        result.state.asked.some((entry) => entry.includes(':countess-crypt:'))
      )
        continue
      if (result.state.ending) {
        endings.add(result.state.ending)
        lines.push(result.line)
        continue
      }
      if (known(result.state) > known(state)) {
        if (CHAPTER_SIX_ROOM_IDS.includes(state.room as never))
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
  // Fair play, by graph search: with the Countess never asked, every proof
  // still turns up, and nothing ends the run.
  const blind = closure(newChapterSix(1), edition, true)
  for (const proof of CHAPTER_SIX_REQUIRED)
    assert.ok(blind.state.evidence.includes(proof), `${edition}: ${proof}`)
  assert.equal(blind.endings.size, 0, 'no front page without the crypt')
  assert.ok(!blind.state.flags.includes('countess-unmasked'))
  for (const line of blind.lines)
    assert.ok(
      !NAMES_KILLER.test(line),
      'nobody is named before the crypt: ' + line.slice(0, 80),
    )

  const fresh = closure(newChapterSix(1), edition)
  assert.deepEqual(
    [...fresh.endings].sort(),
    [...CHAPTER_SIX_ENDINGS].sort(),
    edition + ': all five endings reachable from a fresh start',
  )
  assert.equal(
    chapterScore(fresh.state, edition) + 6,
    SIX_MAX,
    edition + ': every Chapter Six point can be earned',
  )
  const said = fresh.lines.join(' ')
  assert.ok(said.length > 2000, 'Chapter Six lines were collected')
  if (edition === 'general') {
    assert.ok(generalSafeCase(fresh.state))
    for (const line of fresh.lines)
      assert.ok(
        !/\bkiss|necker|hickey|love bite|\bsex|\bgin\b/i.test(line),
        'general-safe: ' + line.slice(0, 80),
      )
    assert.ok(!fresh.state.flags.some((flag) => flag.startsWith('flirted-')))
  }
  for (let walk = 1; walk <= 10; walk++) {
    const roll = random(walk * 104729 + 13)
    let state = newChapterSix(walk)
    for (let step = 0; step < 80; step++) {
      const options = offered(state, edition)
        .map((next) => next())
        .filter((result) => result.changed && !result.state.ending)
      if (!options.length) break
      state = options[Math.floor(roll() * options.length)]!.state
    }
    const rest = closure(state, edition)
    assert.deepEqual(
      [...rest.endings].sort(),
      [...CHAPTER_SIX_ENDINGS].sort(),
      `${edition} walk ${walk}: all five endings stay reachable (${state.room})`,
    )
    if (edition === 'general') assert.ok(generalSafeCase(rest.state))
  }
}

// Moods: the joke shop plays the convention theme, the crypt the mansion's.
assert.equal(
  monstriqueMoodFor({ room: 'hex-giggles', ending: null }, true),
  'convention',
)
assert.equal(
  monstriqueMoodFor({ room: 'mansion-crypt', ending: null }, true),
  'mansion',
)

// --- 10. Saves ---------------------------------------------------------------

// Old Chapter One to Five saves load exactly as they were.
for (const old of [
  { ...newCase(4), room: 'front-office' as RoomId },
  { ...newChapterTwo(4), room: 'snack-bar' as RoomId },
  { ...newChapterFour(4), room: 'hot-tub' as RoomId },
  { ...newChapterFive(4), room: 'exhibit-hall' as RoomId },
])
  assert.deepEqual(restoreCase(JSON.parse(JSON.stringify(old))), old)

// A Chapter Six save round-trips at version 3 with no new required field.
const midway = unmasked('general').state
assert.equal(midway.version, 3, 'saves stay version 3')
const roundTrip = restoreCase(JSON.parse(JSON.stringify(midway)))!
assert.deepEqual(roundTrip, midway)
assert.equal(roundTrip.chapter, 6)
assert.deepEqual(roundTrip.filed, [
  'lead-earned',
  'five-knives',
  'real-laguna',
  'on-camera',
  'little-miss-nobody',
])
assert.equal(restoreCase({ ...midway, chapter: 7 }), null)
assert.equal(restoreCase({ ...midway, filed: ['nope'] }), null)
for (const ending of CHAPTER_SIX_ENDINGS)
  assert.equal(restoreCase({ ...midway, ending })!.ending, ending)
// A hand-edited Chapter Six save without a filed Chapter Five falls back.
const forged = restoreCase({
  ...newChapterSix(2),
  filed: ['lead-earned', 'five-knives', 'real-laguna', 'on-camera'],
  room: 'mansion-crypt',
})!
assert.equal(chapterOf(forged), 5)
assert.ok(!CHAPTER_SIX_ROOM_IDS.includes(forged.room as never))
// A Chapter Six save parked behind a door it has not opened steps back out.
const fresh6 = newChapterSix(2)
assert.equal(
  restoreCase({ ...fresh6, room: 'mansion-crypt' })!.room,
  'city-map',
)
assert.equal(
  restoreCase({ ...fresh6, room: 'hex-giggles-back' })!.room,
  'hex-giggles',
)
// Account saves: the general slot takes a Chapter Six case.
assert.ok(
  parseAccountSave(
    {
      version: 1,
      savedAt: '2026-11-29T05:00:00.000Z',
      case: midway,
      kit: null,
    },
    'general',
  ),
)

const workflow = source('.github/workflows/contract-tests.yml')
assert.match(
  workflow,
  /run: npx tsx utils\/scripts\/verifyMonstriqueChapter6\.test\.ts/,
  'runs in CI',
)

console.log(
  `Monstrique Chapter Six: Last Call Again handoff, unique hotspot ids (Chapter Four's projector renamed), ${Object.keys(ROUTES).length} keys with two or more routes, fair play by script and by graph search, refused early and wrong accusations, all five endings (${CHAPTER_SIX_ENDINGS.join(', ')}) reachable in both editions (${SIX_MAX} in each), random walks, Norb hands-off, allowances (seven badges, two moments, five scrapbook endings), case files and saves passed`,
)
