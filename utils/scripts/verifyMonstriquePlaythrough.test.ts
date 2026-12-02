// MONSTRIQUE adversarial end-to-end playthroughs (conductor
// monstress-convention t-012). Complements verifyMonstriqueNoFail (the
// exhaustive per-state sweep) with whole-campaign play through the real
// engine, in both editions:
//
// 1. One continuous case from Chapter One to the finale: an investigator who
//    tries everything (every verb on every hotspot, every topic, every item on
//    every hotspot, every item pair, every clue pair, every room, both
//    investigators) earns every point of every chapter (205/194, 64/60,
//    74/70, 94/90, 104/100, 114/114) and files each chapter, and the finale
//    offers all five endings. With romance off the mature edition still
//    reaches Chapter One's 205.
// 2. Reloads: after every step the case is saved, read back with
//    restoreCase and played on from the copy, so a reload anywhere resumes
//    exactly. A 3000-move case keeps its last TRANSCRIPT_KEEP lines, so it
//    stays under the account-save limit with its move count intact. A general-edition case never holds anything the general save
//    slot refuses. Continue before an ending is refused and changes nothing.
// 3. Softlock fuzz with reloads mid-chapter: a seeded random walk through
//    each chapter (the editions taking turns), reloading at random, asking everyone everything twice
//    and naming the wrong suspect, always leave the chapter's full ending
//    reachable.
// 4. Every line a player can see along the way reads clean: no empty or
//    template text, no doubled words ("the the forty-foot screen"), and the
//    general edition never prints mature vocabulary.

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  HOTEL_ROOMS,
  ITEMS,
  availableTopics,
  beginNextChapter,
  chapterMaxScore,
  chapterOf,
  chapterScore,
  TRANSCRIPT_KEEP,
  inlineName,
  linesPlayed,
  newCase,
  newChapterFive,
  newChapterFour,
  newChapterSix,
  newChapterThree,
  newChapterTwo,
  performAction,
  restoreCase,
  switchInvestigator,
  trimTranscript,
  type CaseAction,
  type CaseEnding,
  type CaseResult,
  type CaseState,
  type RoomId,
  type Verb,
} from '../monstressConvention/prologue'
import { CHAPTER_TWO_ENDING } from '../monstressConvention/chapterTwo'
import { CHAPTER_THREE_ENDING } from '../monstressConvention/chapterThree'
import { CHAPTER_FOUR_ENDING } from '../monstressConvention/chapterFour'
import { CHAPTER_FIVE_ENDING } from '../monstressConvention/chapterFive'
import { CHAPTER_SIX_ENDINGS } from '../monstressConvention/chapterSix'
import {
  MONSTRIQUE_GENERAL_SPEC,
  actionForAudience,
  roomForAudience,
  travelForAudience,
  type MonstriqueAudience,
} from '../monstressConvention/edition'
import { travelRoute } from '../monstressConvention/navigation'
import {
  ACCOUNT_SAVE_LIMIT,
  generalSafeCase,
  parseAccountSave,
} from '../monstressConvention/accountSave'
import { runEntryFor } from '../monstressConvention/runHistory'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'

type Chapter = 1 | 2 | 3 | 4 | 5 | 6
const ROOMS = Object.keys(HOTEL_ROOMS) as RoomId[]
const VERBS: Verb[] = [
  'look',
  'talk',
  'take',
  'use',
  'photograph',
  'ask',
  'flirt',
]
const MAX: Record<MonstriqueAudience, Record<Chapter, number>> = {
  mature: { 1: 205, 2: 64, 3: 74, 4: 94, 5: 104, 6: 114 },
  general: { 1: 194, 2: 60, 3: 70, 4: 90, 5: 100, 6: 114 },
}
const FULL: Record<Chapter, CaseEnding> = {
  1: 'fifth-hexblade',
  2: CHAPTER_TWO_ENDING,
  3: CHAPTER_THREE_ENDING,
  4: CHAPTER_FOUR_ENDING,
  5: CHAPTER_FIVE_ENDING,
  6: 'miss-somebody',
}
const START: Record<Chapter, (seed: number) => CaseState> = {
  1: newCase,
  2: newChapterTwo,
  3: newChapterThree,
  4: newChapterFour,
  5: newChapterFive,
  6: newChapterSix,
}

/** Every line a player saw, by edition, with where it came from. */
const seen: Record<MonstriqueAudience, Map<string, string>> = {
  general: new Map(),
  mature: new Map(),
}

type Move = { label: string; run: () => CaseResult }

function moves(
  state: CaseState,
  edition: MonstriqueAudience,
  romance: boolean,
): Move[] {
  const list: Move[] = []
  const act = (action: CaseAction) =>
    list.push({
      label: [action.verb, action.target, action.topic, action.item]
        .filter(Boolean)
        .join(' '),
      run: () => actionForAudience(state, action, edition, { romance }),
    })
  for (const hotspot of roomForAudience(state.room, edition, { romance })
    .hotspots) {
    for (const verb of VERBS) {
      if (verb !== 'ask') act({ verb, target: hotspot.id })
      else
        for (const topic of availableTopics(state, hotspot.id))
          act({ verb, target: hotspot.id, topic })
    }
    for (const item of state.inventory)
      act({ verb: 'use', target: hotspot.id, item })
    act({ verb: 'talk', target: hotspot.id, topic: 'friend' })
    for (const topic of ['yes', 'no', 'back-off'])
      act({ verb: 'flirt', target: hotspot.id, topic })
  }
  act({ verb: 'talk', target: 'banter', topic: 'banter' })
  for (const item of state.inventory)
    for (const other of state.inventory)
      if (item !== other) act({ verb: 'combine', item, target: other })
  for (const first of state.evidence)
    for (const second of state.evidence)
      if (first < second) act({ verb: 'compare', target: first, item: second })
  for (const room of ROOMS)
    if (room !== state.room)
      list.push({
        label: 'go ' + room,
        run: () =>
          travelRoute(state, room, (here, there) =>
            travelForAudience(here, there, edition),
          ),
      })
  list.push({ label: 'swap', run: () => switchInvestigator(state) })
  return list
}

function play(
  move: Move,
  state: CaseState,
  edition: MonstriqueAudience,
): CaseResult {
  const result = move.run()
  assert.ok(
    result.line?.trim(),
    `${move.label} in ${state.room} says something`,
  )
  seen[edition].set(
    result.line,
    `${move.label} @${state.room} ch${chapterOf(state)}`,
  )
  if (!result.changed) assert.equal(result.state, state, move.label)
  if (edition === 'general' && result.changed)
    assert.ok(
      generalSafeCase(result.state),
      `general: ${move.label} keeps the case general-safe`,
    )
  return result
}

/** A save and a reload: the copy must be the case. */
function reload(state: CaseState, where: string): CaseState {
  const restored = restoreCase(JSON.parse(JSON.stringify(state)))
  assert.ok(restored, where + ': the save reads back')
  // Exactly, apart from the transcript lines the stores trim on every move.
  assert.deepEqual(
    restored,
    trimTranscript(state),
    where + ': a reload resumes exactly',
  )
  return restored
}

const known = (state: CaseState) =>
  state.flags.length +
  state.evidence.length +
  state.topics.length +
  state.asked.length +
  (state.deductions?.length ?? 0) +
  Math.min(state.rebuffs, 7) +
  Object.values(state.gratitude).reduce((sum, n) => sum + n, 0)

const signature = (state: CaseState) =>
  [
    state.flags,
    state.evidence,
    state.inventory,
    state.topics,
    state.deductions ?? [],
  ]
    .map((list) => [...list].sort().join(','))
    .join('|') + Math.min(state.rebuffs, 7)

/**
 * Plays like a completionist: takes any move that teaches the case something
 * new or changes what Iris carries, until nothing does, from every room as
 * either investigator. Endings are recorded with the case as it stood, and
 * never taken. With `reloads`, every step is saved and played on from the
 * reloaded copy.
 */
function explore(
  start: CaseState,
  edition: MonstriqueAudience,
  romance: boolean,
  reloads = false,
  goal?: CaseEnding,
) {
  let state = start
  const visited = new Set([signature(start)])
  const endings = new Map<CaseEnding, CaseState>()
  search: for (let guard = 0; guard < 2000; guard++) {
    for (const actor of ['iris', 'nico'] as const)
      for (const room of [state.room, ...ROOMS]) {
        let here = state
        if (here.room !== room) {
          const went = travelRoute(here, room, (a, b) =>
            travelForAudience(a, b, edition),
          )
          if (!went.changed) continue
          here = went.state
        }
        if (here.actor !== actor) here = switchInvestigator(here).state
        for (const move of moves(here, edition, romance)) {
          const result = play(move, here, edition)
          if (!result.changed) continue
          if (result.state.ending) {
            endings.set(result.state.ending, result.state)
            if (result.state.ending === goal) return { state, endings }
            continue
          }
          const sig = signature(result.state)
          if (known(result.state) > known(here) || !visited.has(sig)) {
            visited.add(sig)
            state = reloads
              ? reload(result.state, `${edition} ${move.label}`)
              : result.state
            continue search
          }
        }
      }
    break
  }
  return { state, endings }
}

// --- 1 and 2. One continuous case, every point, reloads after every step ----

function campaign(
  edition: MonstriqueAudience,
  romance: boolean,
  last: Chapter,
): void {
  let state = newCase(11)
  for (let chapter = 1 as Chapter; ; chapter++) {
    const where = `${edition}${romance ? '' : ' romance off'} ch${chapter}`
    assert.equal(chapterOf(state), chapter, where)
    const early = beginNextChapter(state)
    assert.equal(early.changed, false, where + ': Continue waits for a filing')
    assert.equal(early.state, state, where + ': and changes nothing')
    assert.ok(early.line, where + ': and says why')
    const { state: full, endings } = explore(state, edition, romance, true)
    assert.ok(endings.has(FULL[chapter]), where + ': the full ending is open')
    if (chapter === 6)
      assert.deepEqual(
        [...endings.keys()].sort(),
        [...CHAPTER_SIX_ENDINGS].sort(),
        where + ': all five finale endings',
      )
    const filed = endings.get(FULL[chapter])!
    assert.equal(chapterMaxScore(filed, edition), MAX[edition][chapter], where)
    assert.equal(
      chapterScore(filed, edition),
      MAX[edition][chapter],
      `${where}: every point is earnable`,
    )
    assert.equal(full.ending, null)
    const saved = reload(filed, where + ' ending card')
    if (chapter === last) return
    const next = beginNextChapter(saved)
    assert.equal(next.changed, true, where + ': Continue opens the next one')
    state = reload(next.state, where + ' next chapter')
  }
}

campaign('general', false, 6)
campaign('mature', true, 6)
// "a player with romance hidden can still reach 205" (prologue.ts).
campaign('mature', false, 1)

// A long case stays small enough to sync. Every move appends a transcript
// line and a six-chapter case outgrew the 512 KB account-save limit, so the
// stores keep the last TRANSCRIPT_KEEP lines and count the rest.
{
  let state = newCase(7)
  let untrimmed = state
  const rooms: RoomId[] = ['front-office', 'motel-exterior']
  for (let n = 0; n < 3000; n++) {
    const went = travelForAudience(state, rooms[n % 2]!, 'mature')
    assert.equal(went.changed, true)
    state = trimTranscript(went.state)
    untrimmed = travelForAudience(untrimmed, rooms[n % 2]!, 'mature').state
  }
  assert.equal(state.transcript.length, TRANSCRIPT_KEEP)
  assert.equal(linesPlayed(state), linesPlayed(untrimmed))
  assert.equal(state.earlier, untrimmed.transcript.length - TRANSCRIPT_KEEP)
  assert.deepEqual(
    state.transcript,
    untrimmed.transcript.slice(-TRANSCRIPT_KEEP),
  )
  // The narrator's rotation and the case file's move count do not notice.
  const shrug = { verb: 'take', target: 'motel-sign' } as const
  assert.equal(
    performAction(state, shrug).line,
    performAction(untrimmed, shrug).line,
  )
  const filedAt = '2026-12-02T00:00:00.000Z'
  const ended = { ...state, ending: 'lead-earned' as const }
  const endedLong = { ...untrimmed, ending: 'lead-earned' as const }
  assert.equal(
    runEntryFor(ended, 'mature', filedAt)!.moves,
    runEntryFor(endedLong, 'mature', filedAt)!.moves,
  )
  // The trimmed case syncs; the untrimmed one was over the limit.
  const save = (c: CaseState) => ({
    version: 1,
    savedAt: filedAt,
    case: c,
    kit: null,
    runs: [],
  })
  assert.ok(JSON.stringify(save(untrimmed)).length > ACCOUNT_SAVE_LIMIT)
  assert.ok(parseAccountSave(save(state), 'mature'), 'the trimmed case syncs')
  assert.equal(reload(state, 'trimmed').earlier, state.earlier)
  // An oversized save from before trimming loads trimmed, counts intact.
  const old = restoreCase(JSON.parse(JSON.stringify(untrimmed)))!
  assert.equal(old.transcript.length, TRANSCRIPT_KEEP)
  assert.equal(linesPlayed(old), linesPlayed(untrimmed))
  assert.equal(restoreCase({ ...state, earlier: -1 }), null)
  assert.equal(restoreCase({ ...state, earlier: 1.5 }), null)
}

// --- 3. Softlock fuzz with reloads, dialogue exhaustion, wrong accusations ---

function random(seed: number) {
  let value = seed
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648
    return value / 2147483648
  }
}

/** Every topic to every hotspot here, twice over: talking never stalls. */
function askEverything(
  start: CaseState,
  edition: MonstriqueAudience,
): CaseState {
  let state = start
  for (let round = 0; round < 2; round++)
    for (const hotspot of roomForAudience(state.room, edition).hotspots)
      for (const topic of availableTopics(state, hotspot.id)) {
        const here = state
        const result = play(
          {
            label: `ask ${hotspot.id} ${topic}`,
            run: () =>
              actionForAudience(
                here,
                { verb: 'ask', target: hotspot.id, topic },
                edition,
              ),
          },
          here,
          edition,
        )
        if (result.changed && !result.state.ending) state = result.state
      }
  return state
}

// Topics nobody offers, tried on everyone: none of them can end a run.
const WRONG_ACCUSATIONS = ['little-miss-scapegoat', 'marta', 'killer', 'who']
// One walk per chapter, the editions taking turns.
for (const chapter of [1, 2, 3, 4, 5, 6] as const) {
  for (const edition of [chapter % 2 ? 'general' : 'mature'] as const) {
    const seed = 4000 + chapter
    const roll = random(seed)
    let state = START[chapter](seed)
    for (let step = 0; step < 24; step++) {
      const where = `${edition} ch${chapter} walk step ${step}`
      if (roll() < 0.25) state = reload(state, where)
      if (roll() < 0.15) state = askEverything(state, edition)
      for (const hotspot of roomForAudience(state.room, edition).hotspots)
        for (const topic of WRONG_ACCUSATIONS)
          if (!availableTopics(state, hotspot.id).includes(topic)) {
            const accused = actionForAudience(
              state,
              { verb: 'ask', target: hotspot.id, topic },
              edition,
            )
            assert.ok(
              !accused.state.ending,
              `${where}: ${topic} to ${hotspot.id}`,
            )
          }
      const here = state
      const onward = moves(here, edition, edition === 'mature')
        .map((move) => ({ move, result: play(move, here, edition) }))
        .filter(({ result }) => result.changed && !result.state.ending)
      assert.ok(onward.length, `${where}: something is always left to try`)
      state = onward[Math.floor(roll() * onward.length)]!.result.state
    }
    const rest = explore(
      reload(state, 'fuzz end'),
      edition,
      edition === 'mature',
      false,
      FULL[chapter],
    )
    assert.ok(
      rest.endings.has(FULL[chapter]),
      `${edition} ch${chapter}: ${FULL[chapter]} still reachable after the walk`,
    )
  }
}

// --- 4. Every line reads clean ----------------------------------------------

// Hotspot and item names inside the narrator's sentences.
assert.equal(inlineName('The forty-foot screen'), 'the forty-foot screen')
assert.equal(inlineName('Dee Dee, carhop on roller skates'), 'Dee Dee')
assert.equal(inlineName('Odette’s purse'), 'Odette’s purse')
assert.equal(inlineName('A scoop of motel ice'), 'a scoop of motel ice')
assert.equal(inlineName('The Pack’s master reel'), 'the Pack’s master reel')
assert.equal(
  inlineName('The 1964 Beach Hex sleeve'),
  'the 1964 Beach Hex sleeve',
)
assert.equal(inlineName('Beach Hex shrine'), 'the Beach Hex shrine')
assert.equal(inlineName('Jukebox'), 'the jukebox')
assert.equal(inlineName('Stage door, STAFF ONLY'), 'the stage door, STAFF ONLY')
const names = [
  ...Object.values(HOTEL_ROOMS).flatMap((room) =>
    room.hotspots.map((spot) => spot.label),
  ),
  ...Object.values(ITEMS),
]
for (const label of names) {
  const name = inlineName(label)
  assert.doesNotMatch(name, /^the (the|a|an) /i, label)
  // Only the first letter of a name may change case.
  assert.ok(name.endsWith(label.slice(1)) || label.includes(', '), label)
}
const odd = performAction(
  {
    ...newCase(5),
    room: 'motel-exterior',
    inventory: ['camera', 'odette-purse'],
  },
  { verb: 'combine', item: 'odette-purse', target: 'motel-key' },
)
assert.doesNotMatch(odd.line, /the the|the odette/i)

// Every room outside the motel names its district over the room title; the
// city map and the convention center read "GROUND FLOOR" before t-012.
const MOTEL = [
  'motel-exterior',
  'front-office',
  'ice-alcove',
  'balcony',
  'investigators-room',
  'neighbor-room',
  'odette-room',
]
for (const room of Object.values(HOTEL_ROOMS))
  if (!MOTEL.includes(room.id)) assert.ok(room.district, room.id + ' district')
assert.equal(HOTEL_ROOMS['city-map'].district, 'MIDNIGHT CITY')
assert.equal(HOTEL_ROOMS['convention-center'].district, 'DOWNTOWN')

// Touch targets on the title sheets are at least 44px (2.75rem): the back
// button was 42px and the settings arrows 36px at 390px wide (t-012).
const front = readFileSync(
  new URL('../../components/monstrexx/monstrexx-front.vue', import.meta.url),
  'utf8',
)
assert.match(front, /\.mx-close \{[^}]*width: 2\.75rem;\s*height: 2\.75rem;/)
assert.match(
  front,
  /\.mx-setting-chooser button \{\s*min-width: 2\.75rem;\s*min-height: 2\.75rem;/,
)

// The title scrapbook's People cards show the painted busts, not a glyph on
// a gradient; only the faceless Hidden Hand keeps its tile (t-012).
for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC])
  for (const member of spec.cast) {
    if (member.id === 'unknown-killer') continue
    assert.match(
      member.portrait.src ?? '',
      /^\/monstress-convention\/portraits\/[a-z]+-neutral\.webp$/,
      member.id,
    )
    assert.ok(
      existsSync(
        new URL('../../public' + member.portrait.src, import.meta.url),
      ),
    )
    assert.ok((member.portrait.alt ?? '').length > 10, member.id + ' alt')
  }

const MATURE_WORDS =
  /\b(sex\w*|prostitut\w*|frisky|kiss(es|ed|ing)?|naked|nude|topless|lingerie|hooker|escort\w*|condom\w*|horny|aroused|garlic-scented)\b/i
let checked = 0
for (const edition of ['general', 'mature'] as const)
  for (const [line, where] of seen[edition]) {
    checked++
    assert.doesNotMatch(line, /undefined|NaN|\[object|\{[tT]\}/, where)
    assert.doesNotMatch(
      line,
      /\b(the|a|an|to|of|and) \1\b/i,
      `${where}: ${line}`,
    )
    assert.doesNotMatch(line, /\S {2,}\S/, `${where}: double space`)
    if (edition === 'general')
      assert.doesNotMatch(line, MATURE_WORDS, `${where}: ${line}`)
  }
assert.ok(checked > 3000, `${checked} distinct lines read`)

console.log(
  `MONSTRIQUE playthroughs: six chapters at full score in both editions with a reload after every step, six reload-fuzz chapter walks, ${checked} distinct lines read clean`,
)
