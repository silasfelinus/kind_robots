// MONSTRIQUE banter, friendships, consensual romances and idol arcs
// (conductor monstress-convention t-008, utils/monstressConvention/romance.ts).
//
// 1. Consent: every romance beat waits for the other woman to ask, Iris
//    answers yes or no, and no, "just friends" and walking away cost nothing.
//    Norb is never a route.
// 2. Romance & flirting off hides every flirt and romance beat, swaps in
//    friendly lines, and leaves clue, ending and score reachability exactly
//    as it is with romance shown, in all three chapters.
// 3. The general edition carries no romance: no flirt verb, no answers, no
//    romance flag ever, and its side content is general-safe.
// 4. The general account slot refuses romance flags and drops romance
//    keepsakes; the mature slot keeps them.
// 5. Romance never changes evidence, topics, items, gratitude, room, chapter
//    or ending, and a case full of pending offers still reaches every ending.
// 6. Saves stay version 3; old saves load with unchanged scores and maxima.
// 7. New achievements and every idol card are earnable in the general
//    edition, with romance hidden.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  HOTEL_ROOMS,
  SCORE_TABLE,
  availableTopics,
  chapterMaxScore,
  chapterScore,
  maxScore,
  newCase,
  newChapterFive,
  newChapterFour,
  newChapterThree,
  newChapterTwo,
  performAction,
  restoreCase,
  switchInvestigator,
  type CaseAction,
  type CaseEnding,
  type CaseResult,
  type CaseState,
  type RoomId,
} from '../monstressConvention/prologue'
import {
  CHAPTER_TWO_SCORE_TABLE,
  chapterTwoMaxScore,
} from '../monstressConvention/chapterTwo'
import {
  CHAPTER_THREE_SCORE_TABLE,
  chapterThreeMaxScore,
} from '../monstressConvention/chapterThree'
import {
  CHAPTER_FOUR_ROOM_IDS,
  CHAPTER_FOUR_SCORE_TABLE,
  chapterFourMaxScore,
} from '../monstressConvention/chapterFour'
import {
  CHAPTER_FIVE_ROOM_IDS,
  CHAPTER_FIVE_SCORE_TABLE,
  chapterFiveMaxScore,
} from '../monstressConvention/chapterFive'
import {
  actionForAudience,
  assertGeneralEditionHasNoRomance,
  roomForAudience,
  travelForAudience,
  type MonstriqueAudience,
} from '../monstressConvention/edition'
import {
  BANTER,
  CHAPTER_ONE_BANTER,
  FRIENDSHIPS,
  IDOL_ARCS,
  IDOL_CARDS,
  ROMANCE_ARCS,
  ROMANCE_BEATS,
  ROMANCE_HIDDEN_LINE,
  idolCardsEarned,
  isRomanceFlag,
  romanceArcFor,
  romanceChoices,
  sideKeepsakes,
} from '../monstressConvention/romance'
import {
  generalSafeCase,
  parseAccountSave,
} from '../monstressConvention/accountSave'
import { achievementsFor } from '../monstressConvention/achievements'
import { achievementsForGame } from '../achievements/gameAchievements'
import { travelRoute } from '../monstressConvention/navigation'
import { emptyKitProgress } from '../playbookKit/settings'

const read = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

const ROOMS = Object.keys(HOTEL_ROOMS) as RoomId[]
const roomOf = (target: string): RoomId =>
  ROOMS.find((room) =>
    HOTEL_ROOMS[room].hotspots.some((hotspot) => hotspot.id === target),
  )!
const CHAPTER_TWO_ROOMS = new Set([
  'drive-in',
  'projection-booth',
  'snack-bar',
  'starlite-office',
  'science-cinema',
  'francesca-lab',
])
const CHAPTER_THREE_ROOMS = new Set([
  'brine-bottoms',
  'laguna-trailer',
  'bait-shop',
  'airboat-dock',
  'gator-bait-bar',
  'velvet-crypt',
  'crypt-dressing-room',
])
const CHAPTER_FOUR_ROOMS = new Set<string>(CHAPTER_FOUR_ROOM_IDS)
const CHAPTER_FIVE_ROOMS = new Set<string>(CHAPTER_FIVE_ROOM_IDS)
const chapterOfRoom = (room: RoomId): 1 | 2 | 3 | 4 | 5 =>
  CHAPTER_FIVE_ROOMS.has(room)
    ? 5
    : CHAPTER_FOUR_ROOMS.has(room)
      ? 4
      : CHAPTER_THREE_ROOMS.has(room)
        ? 3
        : CHAPTER_TWO_ROOMS.has(room)
          ? 2
          : 1

const unchangedCase = (before: CaseState, after: CaseState, why: string) => {
  for (const key of ['evidence', 'topics', 'inventory', 'asked'] as const)
    assert.deepEqual(after[key], before[key], why + ': ' + key)
  assert.deepEqual(after.gratitude, before.gratitude, why + ': gratitude')
  assert.equal(after.room, before.room, why + ': room')
  assert.equal(after.chapter, before.chapter, why + ': chapter')
  assert.equal(after.ending, before.ending, why + ': ending')
  assert.equal(after.rebuffs, before.rebuffs, why + ': rebuffs')
}

// --- 1. Consent ---------------------------------------------------------------

const mature = (
  state: CaseState,
  action: CaseAction,
  romance = true,
): CaseResult => actionForAudience(state, action, 'mature', { romance })

/** A case where every earlier beat of the arc is done and this one is ready. */
function readyFor(arcTarget: string, beatIndex: number): CaseState {
  const arc = romanceArcFor(arcTarget)!
  const room = roomOf(arcTarget)
  const roomChapter = chapterOfRoom(room)
  const base = newCase(11)
  return {
    ...base,
    room,
    chapter: Math.max(roomChapter, beatIndex > 0 ? 2 : 1) as 1 | 2 | 3 | 4 | 5,
    flags: arc.beats.slice(0, beatIndex).map((beat) => beat.id),
    evidence: ['harker-file'],
    gratitude: {
      violet: 2,
      francesca: 1,
      delta: 1,
      cherie: 1,
      vespa: 1,
      draculina: 1,
      siobhan: 1,
      nyx: 1,
    },
  }
}

let beatsChecked = 0
for (const arc of ROMANCE_ARCS) {
  assert.ok(roomOf(arc.target), arc.target + ' stands somewhere')
  arc.beats.forEach((beat, index) => {
    const why = `${arc.name}, ${beat.title}`
    const ready = readyFor(arc.target, index)
    assert.ok(beat.ready(ready), why + ' is ready in the test case')
    // Nothing to answer before she asks.
    for (const answer of ['yes', 'no'])
      assert.equal(
        mature(ready, { verb: 'flirt', target: arc.target, topic: answer })
          .changed,
        false,
        why + ': ' + answer + ' before any offer',
      )
    // Iris flirts; she asks. Nothing romantic has happened yet.
    const asked = mature(ready, { verb: 'flirt', target: arc.target })
    assert.equal(asked.changed, true, why)
    assert.equal(asked.line, beat.offer, why + ' asks first')
    assert.ok(!asked.state.flags.includes(beat.id), why + ' waits for Iris')
    unchangedCase(ready, asked.state, why + ' offer')
    assert.deepEqual(
      romanceChoices(asked.state, arc.target, true).map((c) => c.answer),
      ['yes', 'no', 'back-off'],
      why + ': yes, no or just friends',
    )
    // Iris says no: no penalty, and the offer can come round again.
    const declined = mature(asked.state, {
      verb: 'flirt',
      target: arc.target,
      topic: 'no',
    })
    assert.equal(declined.changed, true)
    assert.equal(declined.line, beat.no)
    assert.ok(!declined.state.flags.includes(beat.id))
    assert.ok(!declined.state.flags.some((flag) => flag.startsWith('offer-')))
    unchangedCase(ready, declined.state, why + ' declined')
    assert.equal(
      chapterScore(declined.state),
      chapterScore(ready),
      why + ': no costs no points',
    )
    const again = mature(declined.state, { verb: 'flirt', target: arc.target })
    assert.equal(again.line, beat.offer, why + ' asks again later')
    // Iris backs off to friends: no penalty, and flirting again resumes.
    const friends = mature(again.state, {
      verb: 'flirt',
      target: arc.target,
      topic: 'back-off',
    })
    assert.equal(friends.changed, true)
    assert.equal(friends.line, arc.backOff)
    assert.ok(!friends.state.flags.some((flag) => flag.startsWith('offer-')))
    assert.ok(!friends.state.flags.includes(beat.id))
    unchangedCase(ready, friends.state, why + ' just friends')
    assert.equal(chapterScore(friends.state), chapterScore(ready))
    assert.deepEqual(romanceChoices(friends.state, arc.target, true), [])
    const resumed = mature(friends.state, { verb: 'flirt', target: arc.target })
    assert.ok(resumed.line.startsWith(arc.resume), why + ' resumes')
    // Iris says yes.
    const yes = mature(asked.state, {
      verb: 'flirt',
      target: arc.target,
      topic: 'yes',
    })
    assert.equal(yes.changed, true)
    assert.equal(yes.line, beat.yes)
    assert.ok(yes.state.flags.includes(beat.id), why + ' happens on yes')
    unchangedCase(ready, yes.state, why + ' accepted')
    // Not ready: she says no herself, and nothing is offered.
    if (index === 0) {
      const early: CaseState = {
        ...ready,
        gratitude: {},
        evidence: [],
      }
      if (!beat.ready(early)) {
        const no = mature(early, { verb: 'flirt', target: arc.target })
        assert.equal(no.line, beat.notYet(early), why + ': her own no')
        assert.ok(!no.state.flags.some((flag) => flag.startsWith('offer-')))
        assert.deepEqual(
          romanceChoices(no.state, arc.target, true).map((c) => c.answer),
          ['back-off'],
        )
      }
    }
    // Norb cannot flirt on Iris's behalf.
    const norb = switchInvestigator(asked.state).state
    assert.equal(
      mature(norb, { verb: 'flirt', target: arc.target, topic: 'yes' }).changed,
      false,
    )
    assert.deepEqual(romanceChoices(norb, arc.target, true), [])
    beatsChecked++
  })
}
assert.equal(beatsChecked, ROMANCE_BEATS.length)
assert.deepEqual(
  ROMANCE_ARCS.map((arc) => arc.target),
  [
    'violet-ghost',
    'odette-ghost',
    'francesca',
    'delta',
    'cherie',
    'vespa',
    'draculina',
    'siobhan',
    'nyx',
  ],
  'both ghosts and seven adult women; nobody else',
)
assert.equal(romanceArcFor('nico'), null, 'Norb is never a route')
for (const nobody of ['marta', 'neighbor', 'gavin', 'laguna', 'coral'])
  assert.equal(romanceArcFor(nobody), null, nobody + ' is not a route')
{
  // Norb only ever says no, and it escalates as before.
  const office = { ...newCase(3), room: 'investigators-room' as RoomId }
  const rebuffed = mature(office, { verb: 'flirt', target: 'nico' })
  assert.equal(rebuffed.state.rebuffs, 1)
  assert.deepEqual(romanceChoices(rebuffed.state, 'nico', true), [])
  assert.equal(
    mature(rebuffed.state, { verb: 'flirt', target: 'nico', topic: 'yes' })
      .changed,
    false,
  )
}

// --- 2 and 3. Greedy closures with romance on, off and in general ---------

type Mode = { edition: MonstriqueAudience; romance: boolean }

function moves(state: CaseState, mode: Mode): Array<() => CaseResult> {
  const list: Array<() => CaseResult> = []
  const act = (action: CaseAction) =>
    list.push(() =>
      actionForAudience(state, action, mode.edition, {
        romance: mode.romance,
      }),
    )
  const room = roomForAudience(state.room, mode.edition, {
    romance: mode.romance,
  })
  for (const hotspot of room.hotspots) {
    for (const verb of hotspot.verbs) {
      if (verb === 'walk') continue
      if (verb === 'ask')
        for (const topic of availableTopics(state, hotspot.id))
          act({ verb, target: hotspot.id, topic })
      else act({ verb, target: hotspot.id })
    }
    for (const item of state.inventory)
      act({ verb: 'use', target: hotspot.id, item })
    act({ verb: 'talk', target: hotspot.id, topic: 'friend' })
    for (const choice of romanceChoices(state, hotspot.id, mode.romance))
      if (choice.answer === 'yes')
        act({ verb: 'flirt', target: hotspot.id, topic: 'yes' })
  }
  act({ verb: 'talk', target: 'banter', topic: 'banter' })
  for (const item of state.inventory)
    for (const other of state.inventory)
      if (item !== other) act({ verb: 'combine', item, target: other })
  for (const first of state.evidence)
    for (const second of state.evidence)
      if (first < second) act({ verb: 'compare', target: first, item: second })
  list.push(() => switchInvestigator(state))
  return list
}

const known = (state: CaseState) =>
  state.flags.length +
  state.evidence.length +
  state.topics.length +
  state.asked.length +
  state.inventory.length +
  (state.deductions?.length ?? 0) +
  Object.values(state.gratitude).reduce((sum, level) => sum + level, 0)

function closure(start: CaseState, mode: Mode) {
  let state = start
  const endings = new Set<CaseEnding>()
  const seen: CaseState[] = [start]
  search: for (let guard = 0; guard < 4000; guard++) {
    for (const actor of ['iris', 'nico'] as const)
      for (const room of [state.room, ...ROOMS]) {
        let here = state
        if (here.room !== room) {
          const went = travelRoute(here, room, (a, b) =>
            travelForAudience(a, b, mode.edition),
          )
          if (!went.changed) continue
          here = went.state
        }
        if (here.actor !== actor) here = switchInvestigator(here).state
        for (const move of moves(here, mode)) {
          const result = move()
          if (!result.changed) continue
          if (result.state.ending) {
            endings.add(result.state.ending)
            continue
          }
          if (known(result.state) > known(here)) {
            state = result.state
            seen.push(state)
            continue search
          }
        }
      }
    break
  }
  return { state, endings, seen }
}

const STARTS = [
  { chapter: 1, start: () => newCase(5) },
  { chapter: 2, start: () => newChapterTwo(5) },
  { chapter: 3, start: () => newChapterThree(5) },
  { chapter: 4, start: () => newChapterFour(5) },
  { chapter: 5, start: () => newChapterFive(5) },
] as const

const ROMANCE_ROWS: Record<number, string[]> = {
  1: ['ghost-kiss', 'rebuff-collector'],
  2: ['francesca-spark'],
  3: ['cherie-kiss', 'delta-spin'],
  4: ['tub-dip', 'countess-matinee'],
  5: ['kennel-encore', 'panther-waltz'],
}
const TABLES: Record<
  number,
  ReadonlyArray<{ key: string; alt?: readonly string[] }>
> = {
  1: SCORE_TABLE,
  2: CHAPTER_TWO_SCORE_TABLE,
  3: CHAPTER_THREE_SCORE_TABLE,
  4: CHAPTER_FOUR_SCORE_TABLE,
  5: CHAPTER_FIVE_SCORE_TABLE,
}

const generalStates: CaseState[] = []
const offStates: CaseState[] = []
for (const { chapter, start } of STARTS) {
  const on = closure(start(), { edition: 'mature', romance: true })
  const off = closure(start(), { edition: 'mature', romance: false })
  const general = closure(start(), { edition: 'general', romance: true })
  generalStates.push(...general.seen)
  offStates.push(...off.seen)
  const label = 'Chapter ' + chapter
  assert.ok(on.endings.size > 0, label + ' reaches an ending')
  assert.deepEqual(
    [...off.endings].sort(),
    [...on.endings].sort(),
    label + ': romance off reaches every ending romance on does',
  )
  assert.deepEqual(
    [...general.endings].sort(),
    [...on.endings].sort(),
    label + ': the general edition reaches the same endings',
  )
  assert.deepEqual(
    [...off.state.evidence].sort(),
    [...on.state.evidence].sort(),
    label + ': identical clues with romance off',
  )
  assert.deepEqual(
    [...off.state.topics].sort(),
    [...on.state.topics].sort(),
    label + ': identical topics with romance off',
  )
  assert.equal(
    chapterScore(off.state, 'mature'),
    chapterScore(on.state, 'mature'),
    label + ': romance off reaches the same score',
  )
  // Every romance row is earned through its friendly alternate.
  for (const key of ROMANCE_ROWS[chapter]!) {
    const row = TABLES[chapter]!.find((entry) => entry.key === key)!
    assert.ok(
      key === 'rebuff-collector'
        ? CHAPTER_ONE_BANTER.every((id) => off.state.flags.includes(id))
        : row.alt?.some((flag) => off.state.flags.includes(flag)),
      label + ': ' + key + ' through its friendly alternate',
    )
  }
  assert.ok(
    off.seen.every((state) => !state.flags.some(isRomanceFlag)),
    label + ': no romance flag with romance off',
  )
  assert.ok(
    general.seen.every(
      (state) => !state.flags.some(isRomanceFlag) && generalSafeCase(state),
    ),
    label + ': the general edition never holds a romance flag',
  )
  assert.equal(
    chapterScore(general.state, 'general'),
    chapterScore(
      closure(start(), { edition: 'general', romance: false }).state,
      'general',
    ),
  )
}

// Romance off: the flirt verb is gone everywhere and refused if forced.
for (const room of ROOMS) {
  for (const hotspot of roomForAudience(room, 'mature', { romance: false })
    .hotspots)
    assert.ok(!hotspot.verbs.includes('flirt'), room + ' ' + hotspot.id)
  for (const hotspot of roomForAudience(room, 'general').hotspots)
    assert.ok(!hotspot.verbs.includes('flirt'), 'general ' + hotspot.id)
}
{
  const ready = readyFor('violet-ghost', 0)
  const off = mature(ready, { verb: 'flirt', target: 'violet-ghost' }, false)
  assert.equal(off.changed, false)
  assert.equal(off.line, ROMANCE_HIDDEN_LINE)
  const pending = mature(ready, { verb: 'flirt', target: 'violet-ghost' })
  assert.equal(
    mature(
      pending.state,
      { verb: 'flirt', target: 'violet-ghost', topic: 'yes' },
      false,
    ).changed,
    false,
    'a pending offer cannot be accepted with romance hidden',
  )
  assert.deepEqual(romanceChoices(pending.state, 'violet-ghost', false), [])
  // The friendly alternate earns the same points.
  const friend = mature(
    ready,
    { verb: 'talk', target: 'violet-ghost', topic: 'friend' },
    false,
  )
  assert.equal(friend.changed, true)
  assert.ok(friend.state.flags.includes('friend-violet'))
  const kissed = mature(pending.state, {
    verb: 'flirt',
    target: 'violet-ghost',
    topic: 'yes',
  })
  assert.equal(chapterScore(friend.state), chapterScore(kissed.state))
  // The back-seat gag reads friendly with romance hidden.
  const drive = { ...newChapterTwo(2), room: 'drive-in' as RoomId }
  const flirty = mature(drive, { verb: 'use', target: 'convertible' })
  const friendly = mature(drive, { verb: 'use', target: 'convertible' }, false)
  assert.match(flirty.line, /most romantic/)
  assert.doesNotMatch(friendly.line, /romantic/)
  assert.deepEqual(friendly.state.flags, flirty.state.flags)
}
// Banter plays the friendly line unless the mature edition shows romance.
for (const banter of BANTER) {
  const here = { ...newCase(1), room: banter.room as RoomId }
  for (const mode of [
    { edition: 'general', romance: true },
    { edition: 'mature', romance: false },
    { edition: 'mature', romance: true },
  ] as const) {
    const heard = actionForAudience(
      here,
      { verb: 'talk', target: 'banter', topic: 'banter' },
      mode.edition,
      { romance: mode.romance },
    )
    assert.equal(heard.changed, true, banter.id)
    assert.equal(
      heard.line,
      mode.edition === 'mature' && mode.romance && banter.flirty
        ? banter.flirty
        : banter.line,
    )
    assert.ok(heard.state.flags.includes(banter.id))
    unchangedCase(here, heard.state, banter.id)
    assert.equal(
      actionForAudience(
        heard.state,
        { verb: 'talk', target: 'banter', topic: 'banter' },
        mode.edition,
        { romance: mode.romance },
      ).changed,
      BANTER.filter((other) => other.room === banter.room).length > 1,
    )
  }
}
assert.equal(new Set(BANTER.map((banter) => banter.room)).size, BANTER.length)
assert.ok(BANTER.length >= 27, 'banter in every Chapter 1-4 room')

// General-safe text: banter, friendships and idol cards.
const NOT_GENERAL =
  /\bkiss|\bsex|naked|nude|lingerie|strip|horny|condom|protection|seduc|bedroom|lover|date\b|romantic|flirt/i
for (const text of [
  ...BANTER.map((banter) => banter.line),
  ...FRIENDSHIPS.flatMap((friend) => [
    friend.line,
    friend.notYet,
    friend.again,
  ]),
  ...IDOL_CARDS.flatMap((card) => [card.title, card.text, card.hint]),
  ...IDOL_ARCS.map((arc) => arc.era),
])
  assert.doesNotMatch(text, NOT_GENERAL, text)
for (const forbidden of [/Draculina/, /\bdrummer\b/i, /killer is/i])
  for (const text of [
    ...BANTER.flatMap((banter) => [banter.line, banter.flirty ?? '']),
    ...FRIENDSHIPS.map((friend) => friend.line),
    ...ROMANCE_BEATS.flatMap((beat) => [beat.offer, beat.yes, beat.no]),
  ])
    assert.doesNotMatch(text, forbidden, 'no case spoilers: ' + text)
assert.ok(assertGeneralEditionHasNoRomance())
{
  const ready = readyFor('violet-ghost', 0)
  assert.equal(
    actionForAudience(
      ready,
      { verb: 'flirt', target: 'violet-ghost' },
      'general',
    ).changed,
    false,
  )
  assert.equal(
    actionForAudience(
      ready,
      { verb: 'flirt', target: 'violet-ghost', topic: 'yes' },
      'general',
    ).changed,
    false,
  )
  const friend = actionForAudience(
    ready,
    { verb: 'talk', target: 'violet-ghost', topic: 'friend' },
    'general',
  )
  assert.ok(friend.state.flags.includes('friend-violet'), 'friends in general')
  assert.equal(friend.line, FRIENDSHIPS[0]!.line, 'not a general stock line')
  assert.deepEqual(sideKeepsakes(readyFor('violet-ghost', 1), 'general'), [])
}

// --- 4. Account slots -----------------------------------------------------------

const envelope = (state: CaseState, moments: Record<string, string> = {}) => ({
  version: 1,
  savedAt: '2026-11-28T10:00:00.000Z',
  case: state,
  kit: {
    version: 1,
    settings: { romance: 'off' },
    progress: { ...emptyKitProgress(), moments },
  },
})
for (const flag of [
  ...ROMANCE_BEATS.map((beat) => beat.id),
  ...ROMANCE_BEATS.map((beat) => 'offer-' + beat.id),
  'romance-paused-violet-ghost',
  'flirted-odette-ghost',
]) {
  const state = { ...newCase(2), flags: [flag] }
  assert.equal(parseAccountSave(envelope(state), 'general'), null, flag)
  assert.ok(parseAccountSave(envelope(state), 'mature'), flag + ' mature')
}
for (const flag of [
  ...FRIENDSHIPS.map((friend) => friend.flag),
  ...BANTER.map((banter) => banter.id),
])
  assert.ok(
    parseAccountSave(envelope({ ...newCase(2), flags: [flag] }), 'general'),
    flag + ' is general-safe',
  )
{
  const moments = {
    'cold-kiss': '2026-11-28T09:00:00.000Z',
    'romance-odette-toast': '2026-11-28T09:00:00.000Z',
    'idol-cleo-then': '2026-11-28T09:00:00.000Z',
  }
  const general = parseAccountSave(envelope(newCase(2), moments), 'general')
  assert.deepEqual(Object.keys(general!.kit!.progress.moments), [
    'idol-cleo-then',
  ])
  assert.equal(general!.kit!.settings.romance, 'off', 'the setting syncs')
  const matureSave = parseAccountSave(envelope(newCase(2), moments), 'mature')
  assert.deepEqual(
    Object.keys(matureSave!.kit!.progress.moments).sort(),
    Object.keys(moments).sort(),
  )
}

// --- 5. Romance gates nothing ---------------------------------------------------

{
  // A case with every offer pending and every arc paused still reaches the
  // same endings and score.
  for (const { chapter, start } of STARTS) {
    const cluttered = start()
    cluttered.flags.push(
      ...ROMANCE_BEATS.map((beat) => 'offer-' + beat.id),
      ...ROMANCE_ARCS.map((arc) => 'romance-paused-' + arc.target),
    )
    const plain = closure(start(), { edition: 'mature', romance: true })
    const busy = closure(cluttered, { edition: 'mature', romance: false })
    assert.deepEqual(
      [...busy.endings].sort(),
      [...plain.endings].sort(),
      'Chapter ' + chapter + ' with pending offers',
    )
  }
}

// --- 6. Saves and scores --------------------------------------------------------

assert.equal(maxScore('mature'), 205)
assert.equal(chapterTwoMaxScore('mature'), 64)
assert.equal(chapterTwoMaxScore('general'), 60)
assert.equal(chapterThreeMaxScore('mature'), 74)
assert.equal(chapterThreeMaxScore('general'), 70)
assert.equal(chapterFourMaxScore('mature'), 94)
assert.equal(chapterFourMaxScore('general'), 90)
assert.equal(chapterFiveMaxScore('mature'), 104)
assert.equal(chapterFiveMaxScore('general'), 100)
assert.equal(chapterMaxScore({ chapter: 2 }, 'mature'), 64)
{
  const old = {
    ...newCase(9),
    flags: ['ghost-kiss', 'fangs-returned'],
    gratitude: { violet: 2 },
  }
  const restored = restoreCase(JSON.parse(JSON.stringify(old)))!
  assert.equal(restored.version, 3)
  assert.equal(chapterScore(restored), chapterScore(old))
  assert.equal(chapterScore(restored), 10, 'the old kiss still scores 5')
  const inRoom = readyFor('violet-ghost', 0)
  inRoom.flags.push('crime-room-access')
  const pending = mature(inRoom, {
    verb: 'flirt',
    target: 'violet-ghost',
  }).state
  const reloaded = restoreCase(JSON.parse(JSON.stringify(pending)))!
  assert.deepEqual(reloaded.flags, pending.flags, 'a pending offer reloads')
  assert.equal(
    mature(reloaded, { verb: 'flirt', target: 'violet-ghost', topic: 'yes' })
      .changed,
    true,
  )
  // The admin preview, which passes no setting, keeps romance shown.
  assert.equal(
    performAction(readyFor('violet-ghost', 0), {
      verb: 'flirt',
      target: 'violet-ghost',
    }).line,
    ROMANCE_BEATS[0]!.offer,
  )
  // Hearing all of Chapter One's banter scores like Norb's seven rebuffs.
  const chatty = { ...newCase(1), flags: [...CHAPTER_ONE_BANTER] }
  const rebuffed = { ...newCase(1), rebuffs: 7 }
  assert.equal(chapterScore(chatty), 3)
  assert.equal(chapterScore(rebuffed), 3)
  assert.equal(chapterScore(chatty, 'general'), 0)
  assert.equal(chapterScore({ ...newCase(1), flags: ['friend-violet'] }), 5)
  assert.equal(
    chapterScore({ ...newCase(1), flags: ['friend-violet'] }, 'general'),
    0,
    'side content never scores in the general edition',
  )
}

// --- 7. Achievements and idol cards ---------------------------------------------

const catalog = new Set(
  achievementsForGame('monstress-convention').map((entry) => entry.code),
)
const NEW_CODES = [
  'monstress-convention-good-company',
  'monstress-convention-encore',
  'monstress-convention-running-commentary',
]
for (const code of NEW_CODES) assert.ok(catalog.has(code), code)
for (const [name, states] of [
  ['general', generalStates],
  ['romance off', offStates],
] as const) {
  const earned = new Set<string>()
  for (let i = 1; i < states.length; i++)
    for (const code of achievementsFor(states[i - 1]!, states[i]!))
      earned.add(code)
  for (const code of NEW_CODES) assert.ok(earned.has(code), name + ' ' + code)
  const cards = new Set(states.flatMap(idolCardsEarned))
  for (const card of IDOL_CARDS)
    assert.ok(cards.has(card.id), name + ': ' + card.id + ' is earnable')
}
assert.ok(
  !ROMANCE_BEATS.some((beat) => catalog.has('monstress-convention-' + beat.id)),
  'no achievement needs a romance',
)

// --- Wiring ------------------------------------------------------------------

const scene = read(
  'components/monstress-convention/monstress-convention-scene.vue',
)
const front = read('components/monstrexx/monstrexx-front.vue')
const publicStore = read('stores/monstriquePublicStore.ts')
const adminStore = read('stores/monstressConventionStore.ts')
assert.match(
  scene,
  /roomForAudience\(story\.value\.state\.room, audience\.value, \{\s*romance: romanceOn\.value/,
)
assert.match(
  scene,
  /romanceChoices\(story\.value\.state, selected\.value, romanceOn\.value\)/,
)
assert.match(scene, /data-testid="monstrique-banter"/)
assert.match(
  read('utils/monstrique/stageActions.ts'),
  /testid: 'monstrique-hang-out'/,
)
assert.match(publicStore, /romance: kit\.settings\.romance !== 'off'/)
assert.match(adminStore, /romance: kit\.settings\.romance !== 'off'/)
assert.match(publicStore, /sideKeepsakes\(result\.state, audience\.value\)/)
assert.match(front, /'Romance & flirting'/)
assert.match(front, /data-testid="monstrique-scrapbook-idols"/)
assert.match(front, /v-if="romanceShown"[\s\S]*monstrique-romance-keepsakes/)

console.log(
  `Monstrique romance: ${ROMANCE_BEATS.length} opt-in beats across ${ROMANCE_ARCS.length} arcs (both ghosts), ${FRIENDSHIPS.length} friendships, ${BANTER.length} banter exchanges and ${IDOL_CARDS.length} idol cards; romance off and the general edition reach the same clues, endings and scores; general slot refuses romance flags.`,
)
