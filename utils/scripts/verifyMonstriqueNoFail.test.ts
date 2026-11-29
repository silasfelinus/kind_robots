// MONSTRIQUE has no fail states (Silas, 2026-11-28: "This is a point and
// click adventure. There should be no way to fail or stall a run in
// monsterique, just keep trying solutions until something works."). In both
// editions, for Chapter One (prologue.ts), Chapter Two (chapterTwo.ts),
// Chapter Three (chapterThree.ts), Chapter Four (chapterFour.ts), Chapter
// Five (chapterFive.ts), Chapter Six (chapterSix.ts, the finale) and the
// shared notebook (depth.ts):
//
// 1. Every ending a case can record is a filed story; the retired `reckless`
//    headline is gone from endings, achievements, case files and the stage.
// 2. A bounded sweep of reachable states: seeded random walks, some biased to
//    spend items and press the desk or the final question early, try every
//    action the stage offers (every verb on every hotspot, every topic, every
//    item on every hotspot, every pair of items and clues, every room and the
//    investigator swap) at every visited state. No action ends a run except
//    with a success ending of the chapter being played, a refused action
//    changes nothing, and from every non-ending state checked the chapter's
//    full ending is still reachable.
// 3. Premature actions are refused with a hint and change nothing: filing
//    Chapter One at the desk with any of the three facts missing, asking
//    Francesca about the knives with any Chapter Two clue missing, asking
//    Laguna who has been Laguna with any Chapter Three clue missing,
//    asking the Countess where she was with any Chapter Four clue missing,
//    and asking Marta about Little Miss Nobody with any Chapter Five clue
//    missing. Accusing Marta ("Little Miss Scapegoat") is refused with a hint
//    every time, to anyone, with any clues in hand, and changes nothing.
//    In Chapter Six, naming the Countess with any of the five proofs missing,
//    pressing her on a proof not yet found and filing at the desk before she
//    is unmasked are all refused with a hint; the five endings open only
//    once she is unmasked, and every one of them is a solved case.
// 4. Older saves, case files and scrapbooks holding `reckless` or the
//    retraction flags still load, and the scores are unchanged.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CASE_ENDINGS,
  CHAPTER_ONE_ENDINGS,
  FILING_FACTS,
  HOTEL_ROOMS,
  KIT_ENDINGS,
  availableTopics,
  beginChapterFive,
  beginChapterFour,
  beginChapterSix,
  beginChapterThree,
  beginChapterTwo,
  chapterOf,
  maxScore,
  newCase,
  newChapterFive,
  newChapterFour,
  newChapterSix,
  newChapterThree,
  newChapterTwo,
  restoreCase,
  switchInvestigator,
  type CaseAction,
  type CaseEnding,
  type CaseResult,
  type CaseState,
  type RoomId,
  type Verb,
} from '../monstressConvention/prologue'
import {
  CHAPTER_TWO_ENDING,
  chapterTwoMaxScore,
} from '../monstressConvention/chapterTwo'
import {
  CHAPTER_THREE_ENDING,
  CHAPTER_THREE_REQUIRED,
  chapterThreeMaxScore,
} from '../monstressConvention/chapterThree'
import {
  CHAPTER_FOUR_ENDING,
  CHAPTER_FOUR_REQUIRED,
  chapterFourMaxScore,
} from '../monstressConvention/chapterFour'
import {
  CHAPTER_FIVE_ENDING,
  CHAPTER_FIVE_REQUIRED,
  chapterFiveMaxScore,
} from '../monstressConvention/chapterFive'
import {
  CHAPTER_SIX_ENDINGS,
  CHAPTER_SIX_PRESS,
  CHAPTER_SIX_REQUIRED,
  chapterSixMaxScore,
} from '../monstressConvention/chapterSix'
import {
  actionForAudience,
  roomForAudience,
  travelForAudience,
  type MonstriqueAudience,
} from '../monstressConvention/edition'
import { travelRoute } from '../monstressConvention/navigation'
import {
  MONSTRIQUE_ENDINGS,
  achievementsFor,
} from '../monstressConvention/achievements'
import {
  parseRuns,
  recordRun,
  type CaseRun,
} from '../monstressConvention/runHistory'
import { parseAccountSave } from '../monstressConvention/accountSave'
import { achievementsForGame } from '../achievements/gameAchievements'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'

const editions: MonstriqueAudience[] = ['general', 'mature']
const source = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

// --- 1. Every ending is a filed story ---------------------------------------

const SUCCESS: Record<1 | 2 | 3 | 4 | 5 | 6, readonly CaseEnding[]> = {
  1: ['lead-earned', 'fifth-hexblade'],
  2: [CHAPTER_TWO_ENDING],
  3: [CHAPTER_THREE_ENDING],
  4: [CHAPTER_FOUR_ENDING],
  5: [CHAPTER_FIVE_ENDING],
  // The finale's five endings are all solved cases the player chooses.
  6: CHAPTER_SIX_ENDINGS,
}
// The ending each walk must keep reachable: in Chapter Six the one that asks
// for the most (all five proofs plus the corrected credits).
const FULL: Record<1 | 2 | 3 | 4 | 5 | 6, CaseEnding> = {
  1: 'fifth-hexblade',
  2: CHAPTER_TWO_ENDING,
  3: CHAPTER_THREE_ENDING,
  4: CHAPTER_FOUR_ENDING,
  5: CHAPTER_FIVE_ENDING,
  6: 'miss-somebody',
}
assert.deepEqual([...CHAPTER_ONE_ENDINGS], [...SUCCESS[1]])
assert.deepEqual(
  [...CASE_ENDINGS],
  [
    ...SUCCESS[1],
    ...SUCCESS[2],
    ...SUCCESS[3],
    ...SUCCESS[4],
    ...SUCCESS[5],
    ...SUCCESS[6],
  ],
)
// Chapter Five's filing waits off the scrapbook while its five-ending cap is
// full; every listed ending is still a filed story.
assert.deepEqual([...MONSTRIQUE_ENDINGS], [...KIT_ENDINGS])
assert.deepEqual(
  MONSTRESS_CONVENTION.endings.map((ending) => ending.id),
  [...KIT_ENDINGS],
)
assert.ok(
  KIT_ENDINGS.every((ending) => CASE_ENDINGS.includes(ending)),
  'the scrapbook lists only filed stories',
)
for (const entry of achievementsForGame('monstress-convention'))
  assert.doesNotMatch(entry.code, /reckless/, 'no losing-ending badge')
assert.match(
  source('scripts/seed_achievements.ts'),
  /'monstress-convention-ending-reckless',/,
  'the retired badge row is deactivated, its earned records kept',
)
for (const path of [
  'utils/monstressConvention/prologue.ts',
  'utils/monstressConvention/chapterTwo.ts',
  'utils/monstressConvention/chapterThree.ts',
  'utils/monstressConvention/chapterFour.ts',
  'utils/monstressConvention/chapterFive.ts',
  'utils/monstressConvention/chapterSix.ts',
  'utils/monstressConvention/depth.ts',
  'utils/monstressConvention/edition.ts',
  'utils/monstressConvention/achievements.ts',
  'utils/monstrique/sound.ts',
  'components/monstress-convention/monstress-convention-scene.vue',
  'stores/monstressConventionStore.ts',
  'stores/monstriquePublicStore.ts',
]) {
  const text = source(path)
  assert.doesNotMatch(text, /ending = 'reckless'|beginRetraction/, path)
}

// --- 2. A bounded sweep of reachable states ---------------------------------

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

type Move = { label: string; run: () => CaseResult; action?: CaseAction }

/** Everything Iris or Norb can try from here, in this edition. */
function moves(state: CaseState, edition: MonstriqueAudience): Move[] {
  const list: Move[] = []
  const act = (action: CaseAction) =>
    list.push({
      label: [action.verb, action.target, action.topic, action.item]
        .filter(Boolean)
        .join(' '),
      run: () => actionForAudience(state, action, edition),
      action,
    })
  for (const hotspot of roomForAudience(state.room, edition).hotspots) {
    for (const verb of VERBS) {
      if (verb !== 'ask') act({ verb, target: hotspot.id })
      else
        for (const topic of availableTopics(state, hotspot.id))
          act({ verb, target: hotspot.id, topic })
    }
    for (const item of state.inventory)
      act({ verb: 'use', target: hotspot.id, item })
    // Side content (romance.ts): hanging out and every answer to a flirt.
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

const known = (state: CaseState) =>
  state.flags.length +
  state.evidence.length +
  state.topics.length +
  state.asked.length +
  (state.deductions?.length ?? 0)

/**
 * Greedy closure: take any non-ending move that teaches the case something,
 * until nothing does; endings are recorded, not taken.
 */
function closure(start: CaseState, edition: MonstriqueAudience) {
  let state = start
  const endings = new Set<CaseEnding>()
  search: for (let guard = 0; guard < 3000; guard++) {
    for (const move of moves(state, edition)) {
      const result = move.run()
      if (!result.changed) continue
      if (result.state.ending) {
        endings.add(result.state.ending)
        continue
      }
      if (known(result.state) > known(state)) {
        state = result.state
        continue search
      }
    }
    // Nothing new here: look again from every room as either investigator.
    for (const actor of ['iris', 'nico'] as const)
      for (const room of ROOMS) {
        let here = state
        if (here.room !== room) {
          const went = travelRoute(here, room, (a, b) =>
            travelForAudience(a, b, edition),
          )
          if (!went.changed) continue
          here = went.state
        }
        if (here.actor !== actor) here = switchInvestigator(here).state
        for (const move of moves(here, edition)) {
          const result = move.run()
          if (!result.changed) continue
          if (result.state.ending) {
            endings.add(result.state.ending)
            continue
          }
          if (known(result.state) > known(here)) {
            state = result.state
            continue search
          }
        }
      }
    break
  }
  return { state, endings }
}

function random(seed: number) {
  let value = seed
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648
    return value / 2147483648
  }
}

let swept = 0
let tried = 0

/**
 * Tries every move from `state`: an ending is always a success of the
 * chapter being played, and a refusal leaves the case exactly as it was.
 * Returns the moves that changed the case and did not end it.
 */
function sweep(
  state: CaseState,
  edition: MonstriqueAudience,
  where: string,
): Array<{ move: Move; result: CaseResult }> {
  swept++
  const chapter = chapterOf(state)
  const snapshot = JSON.stringify(state)
  const onward: Array<{ move: Move; result: CaseResult }> = []
  for (const move of moves(state, edition)) {
    tried++
    const result = move.run()
    if (!result.changed) {
      assert.equal(result.state, state, `${where}: ${move.label} refused`)
      assert.ok(result.line, `${where}: ${move.label} says why`)
      continue
    }
    if (result.state.ending) {
      assert.ok(
        SUCCESS[chapter].includes(result.state.ending),
        `${where}: ${move.label} ended the run as ${result.state.ending}`,
      )
      assert.equal(chapterOf(result.state), chapter)
      continue
    }
    onward.push({ move, result })
  }
  assert.equal(JSON.stringify(state), snapshot, `${where}: nothing mutates`)
  return onward
}

type Policy = 'random' | 'spend' | 'rush'

/** Seeded walks that sweep every state they visit. */
function walk(
  start: CaseState,
  edition: MonstriqueAudience,
  seed: number,
  steps: number,
  policy: Policy,
): CaseState[] {
  const roll = random(seed * 7919 + 17)
  const checkpoints: CaseState[] = []
  let state = start
  for (let step = 0; step < steps; step++) {
    const where = `${edition} ch${chapterOf(start)} ${policy} walk ${seed} step ${step}`
    const onward = sweep(state, edition, where)
    if (!onward.length) {
      assert.fail(`${where}: stalled with nothing left to try in ${state.room}`)
    }
    let pool = onward
    if (policy === 'spend' && roll() < 0.6) {
      const spending = onward.filter(
        ({ result }) =>
          result.state.inventory.length < state.inventory.length ||
          result.state.flags.length > state.flags.length,
      )
      if (spending.length) pool = spending
    }
    if (policy === 'rush' && roll() < 0.4) {
      const gone = onward.filter(({ move }) => move.label.startsWith('go '))
      if (gone.length) pool = gone
    }
    state = pool[Math.floor(roll() * pool.length)]!.result.state
    if (step % 15 === 14) checkpoints.push(state)
  }
  checkpoints.push(state)
  return checkpoints
}

const WALKS: Record<Policy, number> = { random: 8, spend: 5, rush: 5 }
for (const edition of editions) {
  for (const chapter of [1, 2, 3, 4, 5, 6] as const) {
    let seed = chapter * 100
    for (const policy of Object.keys(WALKS) as Policy[]) {
      for (let n = 0; n < WALKS[policy]; n++) {
        seed++
        const start =
          chapter === 1
            ? newCase(seed)
            : chapter === 2
              ? newChapterTwo(seed)
              : chapter === 3
                ? newChapterThree(seed)
                : chapter === 4
                  ? newChapterFour(seed)
                  : chapter === 5
                    ? newChapterFive(seed)
                    : newChapterSix(seed)
        const checkpoints = walk(start, edition, seed, 60, policy)
        for (const state of checkpoints.slice(-2)) {
          const rest = closure(state, edition)
          assert.ok(
            rest.endings.has(FULL[chapter]),
            `${edition} ch${chapter} ${policy} walk ${seed}: ${FULL[chapter]} still reachable from ${state.room}`,
          )
        }
      }
    }
  }
}

// Chapter One's filed endings always carry on into Chapter Two.
for (const edition of editions) {
  const first = closure(newCase(3), edition)
  assert.deepEqual([...first.endings], ['fifth-hexblade'])
  for (const ending of SUCCESS[1]) {
    const two = beginChapterTwo({ ...first.state, ending })
    assert.equal(two.changed, true, `${edition}: ${ending} opens Chapter Two`)
    const rest = closure(two.state, edition)
    assert.ok(
      rest.endings.has(CHAPTER_TWO_ENDING),
      `${edition} after ${ending}`,
    )
  }
}

// Chapter Two's filing always carries on into Chapter Three, and a filed
// Chapter Three is a success ending of its own chapter.
for (const edition of editions) {
  const two = closure(newChapterTwo(3), edition)
  assert.deepEqual([...two.endings], [CHAPTER_TWO_ENDING])
  const three = beginChapterThree({ ...two.state, ending: CHAPTER_TWO_ENDING })
  assert.equal(
    three.changed,
    true,
    `${edition}: five knives opens Chapter Three`,
  )
  assert.equal(chapterOf(three.state), 3)
  const rest = closure(three.state, edition)
  assert.deepEqual([...rest.endings], [CHAPTER_THREE_ENDING], edition)
}

// Chapter Three's filing always carries on into Chapter Four, and a filed
// Chapter Four is a success ending of its own chapter.
for (const edition of editions) {
  const three = closure(newChapterThree(3), edition)
  assert.deepEqual([...three.endings], [CHAPTER_THREE_ENDING])
  const four = beginChapterFour({
    ...three.state,
    ending: CHAPTER_THREE_ENDING,
  })
  assert.equal(
    four.changed,
    true,
    `${edition}: the real Laguna opens Chapter Four`,
  )
  assert.equal(chapterOf(four.state), 4)
  const rest = closure(four.state, edition)
  assert.deepEqual([...rest.endings], [CHAPTER_FOUR_ENDING], edition)
}

// Chapter Four's filing always carries on into Chapter Five, and a filed
// Chapter Five is a success ending of its own chapter.
for (const edition of editions) {
  const four = closure(newChapterFour(3), edition)
  assert.deepEqual([...four.endings], [CHAPTER_FOUR_ENDING])
  const five = beginChapterFive({
    ...four.state,
    ending: CHAPTER_FOUR_ENDING,
  })
  assert.equal(
    five.changed,
    true,
    `${edition}: On Camera All Night opens Chapter Five`,
  )
  assert.equal(chapterOf(five.state), 5)
  const rest = closure(five.state, edition)
  assert.deepEqual([...rest.endings], [CHAPTER_FIVE_ENDING], edition)
}

// Chapter Five's filing always carries on into Chapter Six, and every one of
// the finale's five endings is reachable from it.
for (const edition of editions) {
  const five = closure(newChapterFive(3), edition)
  assert.deepEqual([...five.endings], [CHAPTER_FIVE_ENDING])
  const six = beginChapterSix({ ...five.state, ending: CHAPTER_FIVE_ENDING })
  assert.equal(
    six.changed,
    true,
    `${edition}: Little Miss Nobody opens Chapter Six`,
  )
  assert.equal(chapterOf(six.state), 6)
  const rest = closure(six.state, edition)
  assert.deepEqual(
    [...rest.endings].sort(),
    [...CHAPTER_SIX_ENDINGS].sort(),
    edition,
  )
}

// --- 3. Premature actions are refused with a hint -----------------------------

function subsets<T>(items: readonly T[]): T[][] {
  return items.reduce<T[][]>(
    (all, item) => [...all, ...all.map((set) => [...set, item])],
    [[]],
  )
}

for (const edition of editions) {
  const base: CaseState = {
    ...newCase(9),
    room: 'investigators-room',
    flags: ['crime-room-access', 'odette-met', 'violet-met'],
    evidence: ['double-murder', 'ghost-odette', 'ghost-violet'],
  }
  for (const found of subsets(FILING_FACTS)) {
    const state = {
      ...base,
      evidence: [...base.evidence, ...found.map((fact) => fact.key)],
    }
    const result = actionForAudience(
      state,
      { verb: 'use', target: 'desk' },
      edition,
    )
    if (found.length === FILING_FACTS.length) {
      assert.equal(result.changed, true, edition + ' files with all three')
      assert.ok(result.state.flags.includes('city-lead'))
      continue
    }
    const missing = FILING_FACTS.filter((fact) => !found.includes(fact))
    assert.equal(result.changed, false, `${edition}: early filing refused`)
    assert.equal(result.state, state, 'nothing changes')
    assert.match(result.line, /^Norb: /, 'Norb says it, in voice')
    for (const fact of FILING_FACTS)
      assert.equal(
        result.line.includes(fact.need),
        missing.includes(fact),
        `${edition}: Norb names exactly what is missing (${fact.need})`,
      )
    assert.deepEqual(achievementsFor(state, result.state), [])
  }

  const lab: CaseState = {
    ...newChapterTwo(9),
    room: 'francesca-lab',
    flags: [
      ...newChapterTwo(9).flags,
      'bolt-street-lead',
      'lab-access',
      'office-access',
    ],
  }
  const clues = ['reel-1964', 'prop-invoice', 'sleeve-face'] as const
  for (const found of subsets(clues)) {
    const state = { ...lab, evidence: [...lab.evidence, ...found] }
    assert.ok(availableTopics(state, 'francesca').includes('hexblades'))
    const result = actionForAudience(
      state,
      { verb: 'ask', target: 'francesca', topic: 'hexblades' },
      edition,
    )
    if (found.length === clues.length) {
      assert.equal(result.state.ending, CHAPTER_TWO_ENDING, edition)
      continue
    }
    assert.equal(result.changed, false, `${edition}: asked too soon`)
    assert.equal(result.state, state, 'the question stays open')
    assert.match(result.line, /Norb: We still need /)
    assert.ok(availableTopics(state, 'francesca').includes('hexblades'))
  }

  // Asking Laguna the final question early is refused with what is missing.
  const porch: CaseState = {
    ...newChapterThree(9),
    room: 'brine-bottoms',
    flags: [...newChapterThree(9).flags, 'laguna-met'],
    topics: [...newChapterThree(9).topics, 'real-laguna'],
  }
  for (const found of subsets(CHAPTER_THREE_REQUIRED)) {
    const state = { ...porch, evidence: [...porch.evidence, ...found] }
    assert.ok(availableTopics(state, 'laguna').includes('real-laguna'))
    const result = actionForAudience(
      state,
      { verb: 'ask', target: 'laguna', topic: 'real-laguna' },
      edition,
    )
    if (found.length === CHAPTER_THREE_REQUIRED.length) {
      assert.equal(result.state.ending, CHAPTER_THREE_ENDING, edition)
      continue
    }
    assert.equal(result.changed, false, `${edition}: Laguna asked too soon`)
    assert.equal(result.state, state, 'the question stays open')
    assert.match(result.line, /^Laguna: .*Norb: We still need /)
    assert.ok(availableTopics(state, 'laguna').includes('real-laguna'))
    assert.deepEqual(achievementsFor(state, result.state), [])
  }

  // Filing Chapter Three at the desk is refused and changes nothing.
  const desk = { ...newChapterThree(9), room: 'investigators-room' as RoomId }
  const filed = actionForAudience(
    desk,
    { verb: 'use', target: 'desk' },
    edition,
  )
  assert.equal(filed.changed, false)
  assert.equal(filed.state, desk)
  assert.match(filed.line, /Laguna Brine/)

  // Asking the Countess where she was early is refused with what is missing.
  const chaise: CaseState = {
    ...newChapterFour(9),
    room: 'mansion-parlour',
    flags: [...newChapterFour(9).flags, 'mansion-invite', 'countess-met'],
    topics: [...newChapterFour(9).topics, 'on-camera'],
  }
  for (const found of subsets(CHAPTER_FOUR_REQUIRED)) {
    const state = { ...chaise, evidence: [...chaise.evidence, ...found] }
    assert.ok(availableTopics(state, 'draculina').includes('on-camera'))
    const result = actionForAudience(
      state,
      { verb: 'ask', target: 'draculina', topic: 'on-camera' },
      edition,
    )
    if (found.length === CHAPTER_FOUR_REQUIRED.length) {
      assert.equal(result.state.ending, CHAPTER_FOUR_ENDING, edition)
      continue
    }
    assert.equal(
      result.changed,
      false,
      `${edition}: the Countess asked too soon`,
    )
    assert.equal(result.state, state, 'the question stays open')
    assert.match(result.line, /^Draculina: .*Norb: We still need /)
    assert.ok(availableTopics(state, 'draculina').includes('on-camera'))
    assert.deepEqual(achievementsFor(state, result.state), [])
  }

  // Filing Chapter Four at the desk is refused and changes nothing.
  const desk4 = { ...newChapterFour(9), room: 'investigators-room' as RoomId }
  const filed4 = actionForAudience(
    desk4,
    { verb: 'use', target: 'desk' },
    edition,
  )
  assert.equal(filed4.changed, false)
  assert.equal(filed4.state, desk4)
  assert.match(filed4.line, /Countess/)

  // Asking Marta about Little Miss Nobody early is refused with what is
  // missing, and accusing her is refused at every stage, to anyone.
  const counter: CaseState = {
    ...newChapterFive(9),
    room: 'front-office',
    topics: [
      ...newChapterFive(9).topics,
      'little-miss-nobody',
      'little-miss-scapegoat',
    ],
  }
  const ACCUSE: Array<[string, RoomId]> = [
    ['marta', 'front-office'],
    ['nico', 'investigators-room'],
    ['odette-ghost', 'odette-room'],
    ['violet-ghost', 'odette-room'],
  ]
  for (const found of subsets(CHAPTER_FIVE_REQUIRED)) {
    const state = { ...counter, evidence: [...counter.evidence, ...found] }
    for (const [target, room] of ACCUSE) {
      const here = {
        ...state,
        room,
        flags:
          room === 'odette-room'
            ? [...state.flags, 'crime-room-access']
            : state.flags,
      }
      assert.ok(availableTopics(here, target).includes('little-miss-scapegoat'))
      const accused = actionForAudience(
        here,
        { verb: 'ask', target, topic: 'little-miss-scapegoat' },
        edition,
      )
      assert.equal(accused.changed, false, `${edition}: accusing to ${target}`)
      assert.equal(accused.state, here, 'an accusation changes nothing')
      assert.ok(accused.line.length > 40, 'with a reason')
      assert.ok(
        availableTopics(here, target).includes('little-miss-scapegoat'),
        'and stays on offer',
      )
      assert.deepEqual(achievementsFor(here, accused.state), [])
    }
    assert.ok(availableTopics(state, 'marta').includes('little-miss-nobody'))
    const result = actionForAudience(
      state,
      { verb: 'ask', target: 'marta', topic: 'little-miss-nobody' },
      edition,
    )
    if (found.length === CHAPTER_FIVE_REQUIRED.length) {
      assert.equal(result.state.ending, CHAPTER_FIVE_ENDING, edition)
      continue
    }
    assert.equal(result.changed, false, `${edition}: Marta asked too soon`)
    assert.equal(result.state, state, 'the question stays open')
    assert.match(result.line, /^Marta: .*Norb: .*We still need /)
    assert.ok(availableTopics(state, 'marta').includes('little-miss-nobody'))
    assert.deepEqual(achievementsFor(state, result.state), [])
  }

  // Filing Chapter Five at the desk is refused and changes nothing.
  const desk5 = { ...newChapterFive(9), room: 'investigators-room' as RoomId }
  const filed5 = actionForAudience(
    desk5,
    { verb: 'use', target: 'desk' },
    edition,
  )
  assert.equal(filed5.changed, false)
  assert.equal(filed5.state, desk5)
  assert.match(filed5.line, /Little Miss Nobody/)

  // Chapter Six: in the crypt, naming the Countess with any proof missing is
  // refused with what is missing, a press without its proof is parried with
  // Norb's hint, and accusing Marta is refused to everybody, her included.
  const six = newChapterSix(9)
  const crypt: CaseState = {
    ...six,
    room: 'mansion-crypt',
    flags: [...six.flags, 'cellar-lead', 'countess-met-again'],
    topics: [...six.topics, ...Object.values(CHAPTER_SIX_PRESS), 'you-did-it'],
  }
  for (const found of subsets(CHAPTER_SIX_REQUIRED)) {
    const state = { ...crypt, evidence: [...crypt.evidence, ...found] }
    for (const [proof, topic] of Object.entries(CHAPTER_SIX_PRESS)) {
      if (found.includes(proof as never)) continue
      const pressed = actionForAudience(
        state,
        { verb: 'ask', target: 'countess-crypt', topic },
        edition,
      )
      assert.equal(pressed.changed, false, `${edition}: ${topic} unproven`)
      assert.equal(pressed.state, state)
      assert.match(pressed.line, /Norb: /)
    }
    const scapegoat = actionForAudience(
      state,
      { verb: 'ask', target: 'countess-crypt', topic: 'little-miss-scapegoat' },
      edition,
    )
    assert.equal(scapegoat.changed, false, 'Marta is never the answer')
    assert.equal(scapegoat.state, state)
    const named = actionForAudience(
      state,
      { verb: 'ask', target: 'countess-crypt', topic: 'you-did-it' },
      edition,
    )
    if (found.length === CHAPTER_SIX_REQUIRED.length) {
      assert.equal(named.changed, true)
      assert.equal(named.state.ending, null, 'unmasking is not an ending')
      assert.ok(named.state.flags.includes('countess-unmasked'))
      continue
    }
    assert.equal(named.changed, false, `${edition}: named too soon`)
    assert.equal(named.state, state, 'the question stays open')
    assert.match(named.line, /We still need /)
    assert.ok(availableTopics(state, 'countess-crypt').includes('you-did-it'))
    assert.deepEqual(achievementsFor(state, named.state), [])
  }
  for (const [target, room] of [
    ['marta', 'front-office'],
    ['nico', 'investigators-room'],
    ['odette-ghost', 'odette-room'],
    ['violet-ghost', 'odette-room'],
  ] as Array<[string, RoomId]>) {
    const here: CaseState = {
      ...six,
      room,
      evidence: [...six.evidence, ...CHAPTER_SIX_REQUIRED],
    }
    assert.ok(availableTopics(here, target).includes('little-miss-scapegoat'))
    const accused = actionForAudience(
      here,
      { verb: 'ask', target, topic: 'little-miss-scapegoat' },
      edition,
    )
    assert.equal(
      accused.changed,
      false,
      `${edition}: Marta accused to ${target}`,
    )
    assert.equal(accused.state, here)
  }
  // No front page, and no bribe, before she is unmasked.
  const desk6 = { ...six, room: 'investigators-room' as RoomId }
  const filed6 = actionForAudience(
    desk6,
    { verb: 'use', target: 'desk' },
    edition,
  )
  assert.equal(filed6.changed, false)
  assert.equal(filed6.state, desk6)
  assert.match(filed6.line, /named to her face/)
  for (const topic of [
    'print-last-call',
    'print-somebody',
    'print-scapegoat',
    'post-it-now',
  ])
    assert.ok(!availableTopics(desk6, 'nico').includes(topic), topic)
  assert.ok(!availableTopics(six, 'odette-ghost').includes('ten-percent'))
}

// --- 4. Older saves, case files and scrapbooks --------------------------------

assert.equal(maxScore('mature'), 205, 'Chapter One still scores 205')
assert.equal(chapterTwoMaxScore('mature'), 64)
assert.equal(chapterTwoMaxScore('general'), 60)
assert.equal(chapterThreeMaxScore('mature'), 74, 'Chapter Three scores 74')
assert.equal(chapterThreeMaxScore('general'), 70)
assert.equal(chapterFourMaxScore('mature'), 94, 'Chapter Four scores 94')
assert.equal(chapterFourMaxScore('general'), 90)
assert.equal(chapterFiveMaxScore('mature'), 104, 'Chapter Five scores 104')
assert.equal(chapterFiveMaxScore('general'), 100)
assert.equal(chapterSixMaxScore('mature'), 114, 'Chapter Six scores 114')
assert.equal(chapterSixMaxScore('general'), 114)

for (const edition of editions) {
  const legacy = {
    ...newCase(4),
    room: 'investigators-room',
    flags: ['crime-room-access', 'odette-met', 'violet-met', 'retraction'],
    evidence: ['double-murder', 'ghost-odette', 'ghost-violet'],
    ending: 'reckless',
  }
  const restored = restoreCase(JSON.parse(JSON.stringify(legacy)))
  assert.ok(restored, edition + ': a reckless save still loads')
  assert.equal(restored.version, 3)
  assert.equal(restored.ending, null, 'it reopens unfiled')
  assert.equal(restored.room, 'investigators-room')
  assert.deepEqual(restored.evidence, legacy.evidence)
  assert.ok(!restored.flags.includes('retraction'))
  assert.ok(sweep(restored, edition, edition + ' legacy').length)
  assert.ok(closure(restored, edition).endings.has('fifth-hexblade'))
  assert.ok(
    parseAccountSave(
      {
        version: 1,
        savedAt: '2026-11-28T06:00:00.000Z',
        case: legacy,
        kit: {
          version: 1,
          progress: { endings: { reckless: '2026-11-26T10:00:00.000Z' } },
        },
      },
      edition,
    )?.case,
    edition + ': an account save holding it loads too',
  )

  // A Chapter Two save whose case files list the old headline keeps its lead.
  const two = newChapterTwo(6)
  const kept = restoreCase({ ...two, filed: ['reckless', 'lead-earned'] })!
  assert.equal(kept.chapter, 2)
  assert.deepEqual(kept.filed, ['lead-earned'])

  // Old reckless case files are skipped; every other case file survives.
  const filed = recordRun(
    [],
    { ...two, ending: CHAPTER_TWO_ENDING },
    edition,
    '2026-11-28T07:00:00.000Z',
  )
  const old: CaseRun = {
    ...filed[0]!,
    id: '2026-11-26T10:00:00.000Z-4-reckless',
    ending: 'reckless' as CaseEnding,
    finishedAt: '2026-11-26T10:00:00.000Z',
    maxScore: maxScore(edition),
  }
  assert.deepEqual(
    parseRuns(JSON.parse(JSON.stringify([old, ...filed])), edition),
    filed,
  )

  // A scrapbook stamp for the old headline never counts toward a badge.
  const lead = { ...newCase(2), ending: 'lead-earned' as const }
  assert.deepEqual(
    achievementsFor(newCase(2), lead, ['reckless', 'lead-earned']),
    ['monstress-convention-ending-lead'],
  )
}

const workflow = source('.github/workflows/contract-tests.yml')
assert.match(
  workflow,
  /run: npx tsx utils\/scripts\/verifyMonstriqueNoFail\.test\.ts/,
  'runs in CI',
)

console.log(
  `Monstrique no fail states: ${swept} states swept, ${tried} actions tried in both editions and all six chapters; only filed stories end a run, premature filing and questions are refused with hints, and old reckless saves load`,
)
