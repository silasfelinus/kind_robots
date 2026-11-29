// MONSTRIQUE cross-chapter fair play (conductor monstress-convention t-007;
// STORY-BIBLE "The case"): a six-chapter mystery the player can always
// solve, never spoil early and never lose. In both editions:
//
// 1. Two routes to every required clue, proof, door and filing gate, in all
//    six chapters. A fixpoint graph search plays each chapter with romance
//    hidden, flirting and hanging out never tried and gratitude wiped after
//    every step (gratitude may only open a shortcut). For each required key
//    it finds the action that grants it, bans that route and searches again
//    until the key is out of reach: at least two routes must turn up, and
//    banning any single one of them still leaves the key reachable. With
//    every favour refused as well, each key and each chapter's endings are
//    still reachable. The general edition runs too, so nothing required is
//    mature-only.
// 2. The culprit is never named before the unmasking: no player-facing
//    string in Chapters One to Five, the notebook, romance, editions, case
//    files, the scrapbook kit, the scrapbook ledger's hints and pre-crypt
//    pages, the title trailer or the badge labels and hints a player sees
//    before earning them, and no Chapter Six line, topic or clue seen before
//    the Countess is unmasked, names her as the killer.
// 3. Odette and Violet are separate ghost witnesses: in every chapter each
//    can be asked on her own, both answer shared topics in different words,
//    and each has testimony only she gives.
// 4. Iris and Norb deduce differently: Norb never takes, uses or
//    photographs; his per-room deductions are his alone; and every chapter
//    has questions and looks whose answer depends on who is asking.
// 5. Gavin's stalking has consequences (he is reported, and every line that
//    clears him says he is still a creep), and he is never accusable.
// 6. Marta is the convincing Chapter Five misdirect: the Chapter Five filing
//    points at her and nothing before Chapter Six clears her. Chapter Six
//    clears her with the mist photo, the alibi tape, the costume order and
//    her own re-interview, which waits until Iris proves she could not have
//    struck.
// 7. Bad accusations fail forward: accusing Marta (anyone, any time),
//    naming the Countess or pressing her without the proof is refused with
//    a hint and changes nothing.
// 8. Hettie Hex and Coral Pike are canonical, saves stay at version 3 and
//    every chapter keeps its maximum score.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  EVIDENCE,
  FIFTH_HEXBLADE_CLUES,
  FILING_FACTS,
  HOTEL_ROOMS,
  TOPICS,
  availableTopics,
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
  topicsFor,
  type CaseAction,
  type CaseEnding,
  type CaseResult,
  type CaseState,
  type RoomId,
  type Verb,
} from '../monstressConvention/prologue'
import {
  CHAPTER_TWO_ENDING,
  CHAPTER_TWO_GATES,
  CHAPTER_TWO_REQUIRED,
  chapterTwoMaxScore,
} from '../monstressConvention/chapterTwo'
import {
  CHAPTER_THREE_ENDING,
  CHAPTER_THREE_GATES,
  CHAPTER_THREE_REQUIRED,
  chapterThreeMaxScore,
} from '../monstressConvention/chapterThree'
import {
  CHAPTER_FOUR_ENDING,
  CHAPTER_FOUR_GATES,
  CHAPTER_FOUR_REQUIRED,
  chapterFourMaxScore,
} from '../monstressConvention/chapterFour'
import {
  CHAPTER_FIVE_ENDING,
  CHAPTER_FIVE_EVIDENCE,
  CHAPTER_FIVE_GATES,
  CHAPTER_FIVE_REQUIRED,
  chapterFiveMaxScore,
} from '../monstressConvention/chapterFive'
import {
  CHAPTER_SIX_ENDINGS,
  CHAPTER_SIX_GATES,
  CHAPTER_SIX_PRESS,
  CHAPTER_SIX_REQUIRED,
  CHAPTER_SIX_ROOMS,
  CHAPTER_SIX_TOPICS,
  chapterSixMaxScore,
} from '../monstressConvention/chapterSix'
import { NORB_DEDUCTIONS } from '../monstressConvention/depth'
import {
  actionForAudience,
  roomForAudience,
  travelForAudience,
  type MonstriqueAudience,
} from '../monstressConvention/edition'
import { travelRoute } from '../monstressConvention/navigation'
import { CHARACTER_MODELS } from '../monstrique/characterModels'
import { MONSTRESS_CONVENTION_ACHIEVEMENTS } from '../achievements/catalog/main/monstress-convention'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'
import { LEDGER_PAGES } from '../monstressConvention/scrapbookLedger'
import { MONSTRIQUE_TRAILER } from '../monstrique/trailer'

type Chapter = 1 | 2 | 3 | 4 | 5 | 6
const CHAPTERS: Chapter[] = [1, 2, 3, 4, 5, 6]
const editions: MonstriqueAudience[] = ['general', 'mature']
const source = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

// --- The search ---------------------------------------------------------------

const ROOMS = Object.keys(HOTEL_ROOMS) as RoomId[]
const VERBS: Verb[] = ['look', 'talk', 'take', 'use', 'photograph', 'ask']

interface World {
  edition: MonstriqueAudience
  /** Route signatures never taken. */
  banned: ReadonlySet<string>
  /** Refuse any action that earns gratitude, not just ignore it. */
  noFavours: boolean
  /** Stop as soon as this flag or clue is in the case. */
  watch?: string
  /** Sees every action tried, refused or not. */
  hear?: (before: CaseState, action: CaseAction, result: CaseResult) => void
}
interface Exploration {
  state: CaseState
  endings: Map<CaseEnding, CaseResult>
  /** The route that first granted each flag or clue. */
  grants: Map<string, string>
  /** Every state the search settled on, in order. */
  seen: CaseState[]
}

const has = (state: CaseState, key: string) =>
  state.flags.includes(key) || state.evidence.includes(key)

const known = (state: CaseState) =>
  state.flags.length +
  state.evidence.length +
  state.topics.length +
  state.asked.length +
  (state.deductions?.length ?? 0)

/** A route is what the player does, whoever does it. */
const signature = (action: CaseAction) =>
  [action.verb, action.target, action.topic, action.item]
    .filter(Boolean)
    .join(' ')

const play = (
  state: CaseState,
  action: CaseAction,
  edition: MonstriqueAudience,
): CaseResult => actionForAudience(state, action, edition, { romance: false })

const swapped = (state: CaseState): CaseState => ({
  ...state,
  actor: state.actor === 'iris' ? 'nico' : 'iris',
})

/** Every verb, topic and item on every hotspot in this room. */
function roomActions(state: CaseState, world: World, items: boolean) {
  const list: CaseAction[] = []
  for (const hotspot of roomForAudience(state.room, world.edition).hotspots) {
    for (const verb of VERBS) {
      if (verb !== 'ask') list.push({ verb, target: hotspot.id })
      else
        for (const topic of availableTopics(state, hotspot.id))
          list.push({ verb, target: hotspot.id, topic })
    }
    if (items)
      for (const item of state.inventory)
        list.push({ verb: 'use', target: hotspot.id, item })
  }
  return list.filter((action) => !world.banned.has(signature(action)))
}

/** Notebook comparisons and item combinations work anywhere. */
function notebookActions(state: CaseState, world: World, items: boolean) {
  const list: CaseAction[] = []
  for (const first of state.evidence)
    for (const second of state.evidence)
      if (first < second)
        list.push({ verb: 'compare', target: first, item: second })
  if (items)
    for (const item of state.inventory)
      for (const other of state.inventory)
        if (item !== other) list.push({ verb: 'combine', item, target: other })
  return list.filter((action) => !world.banned.has(signature(action)))
}

const earnedGratitude = (before: CaseState, after: CaseState) =>
  Object.entries(after.gratitude).some(
    ([who, count]) => count > (before.gratitude[who] ?? 0),
  )

/**
 * Fixpoint search: from `start`, take any action (in any room the case can
 * reach, as either investigator) that teaches the case something, until
 * nothing does. Items are spent only when nothing else is left to learn.
 * Endings are recorded, not taken.
 */
function explore(start: CaseState, world: World): Exploration {
  let state: CaseState = { ...start, gratitude: {} }
  const endings = new Map<CaseEnding, CaseResult>()
  const grants = new Map<string, string>()
  const seen: CaseState[] = [state]
  const held = new Set(state.inventory)

  const settle = (before: CaseState, result: CaseResult, route: string) => {
    if (!result.changed) return false
    if (result.state.ending) {
      if (!endings.has(result.state.ending))
        endings.set(result.state.ending, result)
      return false
    }
    if (world.noFavours && earnedGratitude(before, result.state)) return false
    const fresh = result.state.inventory.some((item) => !held.has(item))
    if (known(result.state) <= known(before) && !fresh) return false
    for (const key of [...result.state.flags, ...result.state.evidence])
      if (!has(before, key) && !grants.has(key)) grants.set(key, route)
    for (const item of result.state.inventory) held.add(item)
    state = { ...result.state, gratitude: {} }
    seen.push(state)
    return true
  }

  const done = () => !!world.watch && has(state, world.watch)

  const sweep = (items: boolean): boolean => {
    let learned = false
    const order = [state.room, ...ROOMS.filter((room) => room !== state.room)]
    for (const room of order) {
      if (state.room !== room) {
        if (world.banned.has('go ' + room)) continue
        const went = travelRoute(state, room, (here, there) =>
          travelForAudience(here, there, world.edition),
        )
        if (!went.changed) continue
        if (settle(state, went, 'go ' + room)) learned = true
        else state = went.state
      }
      for (const actor of ['iris', 'nico'] as const) {
        if (state.actor !== actor) state = switchInvestigator(state).state
        let again = true
        while (again) {
          again = false
          if (done()) return true
          for (const action of [
            ...roomActions(state, world, items),
            ...notebookActions(state, world, items),
          ]) {
            const before = state
            const result = play(before, action, world.edition)
            world.hear?.(before, action, result)
            if (settle(before, result, signature(action))) {
              learned = again = true
              if (items) return true
              break
            }
          }
        }
      }
    }
    return learned
  }

  for (let guard = 0; guard < 400; guard++) {
    if (done()) break
    if (sweep(false)) continue
    if (!sweep(true)) break
  }
  return { state, endings, grants, seen }
}

const START: Record<Chapter, () => CaseState> = {
  1: () => newCase(3),
  2: () => newChapterTwo(3),
  3: () => newChapterThree(3),
  4: () => newChapterFour(3),
  5: () => newChapterFive(3),
  6: () => newChapterSix(3),
}

const gateFlags = (gates: Record<string, { flag: string }>) => [
  ...new Set(Object.values(gates).map((gate) => gate.flag)),
]

/**
 * Every required key per chapter: the filing gate's clues or proofs (and,
 * for Chapter One, the full file's), every door's flag, and the finale's
 * clearing of Marta and the unmasking itself. Chapter Three's canal is a
 * shortcut, not a door: its dressing room also opens from the club.
 */
const REQUIRED: Record<Chapter, string[]> = {
  1: [
    ...FILING_FACTS.map((fact) => fact.key),
    'crime-room-access',
    ...FIFTH_HEXBLADE_CLUES,
  ],
  2: [...CHAPTER_TWO_REQUIRED, ...gateFlags(CHAPTER_TWO_GATES)],
  3: [...CHAPTER_THREE_REQUIRED, ...gateFlags(CHAPTER_THREE_GATES)],
  4: [...CHAPTER_FOUR_REQUIRED, ...gateFlags(CHAPTER_FOUR_GATES)],
  5: [...CHAPTER_FIVE_REQUIRED, ...gateFlags(CHAPTER_FIVE_GATES)],
  6: [
    ...CHAPTER_SIX_REQUIRED,
    ...gateFlags(CHAPTER_SIX_GATES),
    'marta-cleared',
    'countess-unmasked',
  ],
}

/**
 * The endings each chapter must reach in a search. Chapter One's search
 * gathers the full file before it files, so it reaches the fifth Hexblade;
 * the convention lead is the same desk with less in the notebook.
 */
const ENDINGS: Record<Chapter, readonly CaseEnding[]> = {
  1: ['fifth-hexblade'],
  2: [CHAPTER_TWO_ENDING],
  3: [CHAPTER_THREE_ENDING],
  4: [CHAPTER_FOUR_ENDING],
  5: [CHAPTER_FIVE_ENDING],
  6: CHAPTER_SIX_ENDINGS,
}

// --- What the searches hear ---------------------------------------------------

type Ghost = 'odette-ghost' | 'violet-ghost'
const GHOSTS: Ghost[] = ['odette-ghost', 'violet-ghost']
/** Per chapter: what each ghost said, by topic. */
const ghostLines = new Map<Chapter, Record<Ghost, Map<string, string>>>()
/** Per chapter: looks and questions whose answer depends on who asks. */
const actorSplits = new Map<Chapter, Set<string>>()
/** Chapter Six lines, topics and clues seen before the unmasking. */
const beforeUnmask = new Set<string>()
/** Lines that clear Gavin, and lines about reporting him. */
const gavinLines = new Set<string>()

function listener(edition: MonstriqueAudience) {
  return (before: CaseState, action: CaseAction, result: CaseResult) => {
    const chapter = chapterOf(before)
    // Norb never takes, uses or photographs (romance.ts banter aside).
    if (
      before.actor === 'nico' &&
      ['take', 'use', 'photograph'].includes(action.verb)
    )
      assert.equal(
        result.changed,
        false,
        `ch${chapter}: Norb cannot ${signature(action)}`,
      )
    if (!result.changed) {
      assert.equal(
        result.state,
        before,
        `ch${chapter}: refusal changes nothing`,
      )
      assert.ok(result.line, `ch${chapter}: ${signature(action)} says why`)
    }
    if (
      chapter === 6 &&
      !has(before, 'countess-unmasked') &&
      !has(result.state, 'countess-unmasked')
    )
      beforeUnmask.add(result.line)
    if (
      result.changed &&
      !has(before, 'fan-exonerated') &&
      has(result.state, 'fan-exonerated')
    )
      gavinLines.add(result.line)
    if (['gavin', 'fan-camera'].includes(action.target) && result.changed)
      gavinLines.add(result.line)
    if (!result.changed || result.state.ending) return
    if (action.verb === 'ask' && GHOSTS.includes(action.target as Ghost)) {
      const lines = ghostLines.get(chapter) ?? {
        'odette-ghost': new Map<string, string>(),
        'violet-ghost': new Map<string, string>(),
      }
      ghostLines.set(chapter, lines)
      const said = lines[action.target as Ghost]
      if (!said.has(action.topic!)) said.set(action.topic!, result.line)
    }
    if (action.verb === 'look' || action.verb === 'ask') {
      const other = play(swapped(before), action, edition)
      if (other.changed && other.line !== result.line) {
        const splits = actorSplits.get(chapter) ?? new Set<string>()
        actorSplits.set(chapter, splits)
        splits.add(signature(action))
      }
    }
  }
}

// --- 1. Two routes to every required key ----------------------------------------

const bases = new Map<string, Exploration>()
let searches = 0
let routesFound = 0
const key = (edition: MonstriqueAudience, chapter: Chapter) =>
  edition + ' ch' + chapter

for (const edition of editions) {
  for (const chapter of CHAPTERS) {
    const where = key(edition, chapter)
    const start = START[chapter]()
    assert.equal(start.version, 3, where + ': saves stay at version 3')
    const base = explore(start, {
      edition,
      banned: new Set(),
      noFavours: false,
      hear: listener(edition),
    })
    searches++
    bases.set(where, base)
    for (const ending of ENDINGS[chapter])
      assert.ok(
        base.endings.has(ending),
        `${where}: ${ending} without romance or gratitude`,
      )
    const frugal = explore(start, {
      edition,
      banned: new Set(),
      noFavours: true,
    })
    searches++
    for (const ending of ENDINGS[chapter])
      assert.ok(
        frugal.endings.has(ending),
        `${where}: ${ending} without a single favour`,
      )

    for (const clue of REQUIRED[chapter]) {
      const label = `${where} ${clue}`
      if (has(start, clue)) continue
      assert.ok(has(frugal.state, clue), label + ': needs no favour')
      // Find routes one by one, banning each as it turns up.
      const routes: string[] = []
      const banned = new Set<string>()
      for (let n = 0; n < 6; n++) {
        const found = explore(start, {
          edition,
          banned,
          noFavours: false,
          watch: clue,
        })
        searches++
        if (!has(found.state, clue)) break
        const route = found.grants.get(clue)
        assert.ok(route, label + ': granted by an action')
        routes.push(route)
        banned.add(route)
      }
      assert.ok(
        routes.length >= 2,
        `${label}: two routes, found ${JSON.stringify(routes)}`,
      )
      routesFound += routes.length
      // Removing any single route still leaves the key reachable.
      for (const route of routes) {
        const without = explore(start, {
          edition,
          banned: new Set([route]),
          noFavours: false,
          watch: clue,
        })
        searches++
        assert.ok(
          has(without.state, clue),
          `${label}: survives losing ${route}`,
        )
      }
    }
  }
}

// --- 2. The culprit is never named before the unmasking ---------------------------

const NAME = /\b(draculina|countess|vampire)\b/i
const GUILT =
  /\b(kill(s|ed|er|ing)?|murder(s|ed|er|ess)?|culprit|guilty|stabbed|struck)\b/i
const ACCUSED = /\b(you|she) (killed|murdered|did it|stabbed)\b/i
const MISDIRECT = /\b(Marta|night manager|night girl|drummer)\b/i

/**
 * Sentences that put the Countess and a killing in the same breath, or say
 * "you did it" to somebody who is not Marta.
 */
function spoilers(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .filter(
      (sentence) =>
        (NAME.test(sentence) && GUILT.test(sentence)) ||
        (ACCUSED.test(sentence) && !MISDIRECT.test(sentence)),
    )
}

/** Every string literal in a source file, comments left out. */
function literals(path: string): string[] {
  const text = source(path)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
  const found: string[] = []
  const pattern =
    /'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|"((?:[^"\\\n]|\\.)*)"/g
  for (const match of text.matchAll(pattern))
    found.push(match[1] ?? match[2] ?? match[3] ?? '')
  return found
}

/** Player-facing text in the scrapbook kit (art prompts left out). */
function kitText(value: unknown, path = ''): string[] {
  if (typeof value === 'string') return path.endsWith('.brief') ? [] : [value]
  if (Array.isArray(value))
    return value.flatMap((item, index) => kitText(item, path + '.' + index))
  if (value && typeof value === 'object')
    return Object.entries(value).flatMap(([name, item]) =>
      kitText(item, path + '.' + name),
    )
  return []
}

const EARLY_SOURCES = [
  'utils/monstressConvention/prologue.ts',
  'utils/monstressConvention/chapterTwo.ts',
  'utils/monstressConvention/chapterThree.ts',
  'utils/monstressConvention/chapterFour.ts',
  'utils/monstressConvention/chapterFive.ts',
  'utils/monstressConvention/depth.ts',
  'utils/monstressConvention/romance.ts',
  'utils/monstressConvention/edition.ts',
  'utils/monstressConvention/runHistory.ts',
]
const early: Array<[string, string]> = [
  ...EARLY_SOURCES.flatMap((path) =>
    literals(path).map((text): [string, string] => [path, text]),
  ),
  // Badge labels, hints and tooltips show on the unearned card.
  ...MONSTRESS_CONVENTION_ACHIEVEMENTS.flatMap((badge) =>
    [badge.label, badge.tooltip, badge.subtleHint].map(
      (text): [string, string] => ['badge ' + badge.key, text],
    ),
  ),
  ...kitText(MONSTRESS_CONVENTION).map((text): [string, string] => [
    'scrapbook kit',
    text,
  ]),
  // Ledger hints show on locked pages; every page but the unmasking's own
  // can be earned before the crypt. The title trailer plays before anything.
  ...LEDGER_PAGES.flatMap((page): Array<[string, string]> =>
    page.afterUnmask
      ? [['ledger ' + page.id, page.hint]]
      : [
          ['ledger ' + page.id, page.hint],
          ['ledger ' + page.id, page.text],
        ],
  ),
  ...MONSTRIQUE_TRAILER.map((shot): [string, string] => [
    'trailer ' + shot.id,
    shot.kicker + '. ' + shot.line,
  ]),
]
// Chapter Six before the unmasking: every line heard, and the topics and
// clues the case held on the way to the crypt.
for (const edition of editions)
  for (const state of bases.get(key(edition, 6))!.seen) {
    if (has(state, 'countess-unmasked')) continue
    for (const topic of state.topics) beforeUnmask.add(TOPICS[topic] ?? topic)
    for (const clue of state.evidence) beforeUnmask.add(EVIDENCE[clue] ?? clue)
  }
assert.ok(beforeUnmask.size > 200, 'Chapter Six heard before the unmasking')
for (const line of beforeUnmask) early.push(['Chapter Six, unmasked', line])
let scanned = 0
for (const [where, text] of early) {
  scanned++
  assert.deepEqual(spoilers(text), [], `${where} names the culprit early`)
}
// The unmasking itself does name her, so the scan has teeth.
const crypt = [...bases.get(key('general', 6))!.endings.values()][0]!
assert.ok(
  crypt.state.transcript.some((line) => spoilers(line).length),
  'the crypt names her',
)
assert.ok(
  CHAPTER_SIX_ROOMS['mansion-crypt'].hotspots.some(
    (hotspot) => hotspot.id === 'countess-crypt',
  ),
  'the unmasking happens in the crypt',
)

// --- 3. Two separate ghost witnesses ---------------------------------------------

const odetteTopics = topicsFor('odette-ghost')
const violetTopics = topicsFor('violet-ghost')
assert.ok(odetteTopics.some((topic) => !violetTopics.includes(topic)))
assert.ok(violetTopics.some((topic) => !odetteTopics.includes(topic)))
for (const chapter of CHAPTERS) {
  const lines = ghostLines.get(chapter)
  assert.ok(lines, `ch${chapter}: the ghosts are asked`)
  const odette = lines['odette-ghost']
  const violet = lines['violet-ghost']
  assert.ok(odette.size && violet.size, `ch${chapter}: both ghosts answer`)
  const shared = [...odette.keys()].filter((topic) => violet.has(topic))
  assert.ok(shared.length, `ch${chapter}: both ghosts take one topic`)
  for (const topic of shared)
    assert.notEqual(
      odette.get(topic),
      violet.get(topic),
      `ch${chapter}: two accounts of ${topic}`,
    )
  assert.ok(
    [...odette.keys()].some((topic) => !violet.has(topic)) &&
      [...violet.keys()].some((topic) => !odette.has(topic)),
    `ch${chapter}: each ghost has testimony of her own`,
  )
}
// Chapter One's two halves, and Chapter Six's "Nice wig" is Violet's alone.
for (const edition of editions) {
  const one = bases.get(key(edition, 1))!
  assert.equal(one.grants.get('ghost-odette')?.split(' ')[1], 'odette-ghost')
  assert.equal(one.grants.get('ghost-violet')?.split(' ')[1], 'violet-ghost')
  const six = bases.get(key(edition, 6))!
  assert.match(six.grants.get('nice-wig')!, /violet-ghost/)
}

// --- 4. Iris and Norb deduce differently ------------------------------------------

for (const chapter of CHAPTERS) {
  const splits = actorSplits.get(chapter)
  assert.ok(
    splits && splits.size >= 3,
    `ch${chapter}: answers depend on who asks (${splits?.size ?? 0})`,
  )
}
for (const edition of editions) {
  const one = bases.get(key(edition, 1))!
  for (const [room, deduction] of Object.entries(NORB_DEDUCTIONS)) {
    assert.ok(
      one.state.deductions?.includes(deduction.id),
      `${edition}: Norb's ${room} deduction`,
    )
    // Iris looking at the same thing, in the same state, never draws it.
    const before = one.seen.find((state) =>
      state.deductions?.includes(deduction.id),
    )!
    const prior = one.seen[one.seen.indexOf(before) - 1]!
    const iris = play(
      { ...prior, actor: 'iris', room: room as RoomId },
      { verb: 'look', target: deduction.hotspot },
      edition,
    )
    assert.ok(
      !iris.state.deductions?.includes(deduction.id),
      `${edition}: ${deduction.id} is Norb's alone`,
    )
  }
}

// --- 5. Gavin: consequences, and never the killer ---------------------------------

for (const edition of editions) {
  const talk = play(newCase(3), { verb: 'talk', target: 'gavin' }, edition)
  assert.ok(has(talk.state, 'stalker-reported'), edition + ': Gavin reported')
  assert.ok(
    bases.get(key(edition, 1))!.state.flags.includes('stalker-reported'),
  )
}
const clearing = [...gavinLines].filter(
  (line) => !/^Gavin: You’re back/.test(line),
)
assert.ok(clearing.length >= 2, 'Gavin is cleared more than one way')
for (const line of gavinLines)
  if (/not our killer|murderer, no|alibi|timestamps prove/i.test(line))
    assert.match(line, /creep|report/i, 'clearing Gavin excuses nothing')
assert.ok(
  [...gavinLines].some((line) => /report you again/.test(line)),
  'reported again in Chapter Six',
)
const ACCUSATIONS = ['little-miss-scapegoat', 'you-did-it']
for (const [topic, label] of Object.entries(TOPICS))
  if (/accuse|you killed|you did it/i.test(label))
    assert.ok(
      ACCUSATIONS.includes(topic),
      topic + ' is the only kind of accusation',
    )
for (const topic of ACCUSATIONS)
  assert.ok(!topicsFor('gavin').includes(topic), 'Gavin is never accusable')

// --- 6. Marta: the Chapter Five misdirect, and the Chapter Six reversal -----------

const CLEARING = [
  'mist-photo',
  'tape-dubbed',
  'costume-order',
  'marta-testimony',
  'nice-wig',
  'glove-slit',
  'stairs-log',
]
assert.deepEqual(
  CLEARING.slice(0, 4).every((clue) =>
    (CHAPTER_SIX_REQUIRED as readonly string[]).includes(clue),
  ),
  true,
  'the mist photo, alibi tape, costume order and re-interview are required',
)
assert.ok(
  CHAPTER_FIVE_REQUIRED.filter((clue) =>
    /drummer|Little Miss Nobody|greasepaint/.test(CHAPTER_FIVE_EVIDENCE[clue]!),
  ).length >= 3,
  'Chapter Five’s required clues point at the drummer',
)
for (const edition of editions) {
  const five = bases.get(key(edition, 5))!
  const filed = five.endings.get(CHAPTER_FIVE_ENDING)!
  assert.match(filed.line, /Marta/, edition + ': the filing points at Marta')
  for (const state of [...five.seen, filed.state]) {
    assert.ok(!has(state, 'marta-cleared'), edition + ': nobody clears her yet')
    for (const clue of CLEARING) assert.ok(!has(state, clue), edition + clue)
  }
  for (const chapter of [1, 2, 3, 4] as const)
    for (const state of bases.get(key(edition, chapter))!.seen)
      assert.ok(!has(state, 'marta-cleared'))

  const six = bases.get(key(edition, 6))!
  const start = START[6]()
  assert.ok(!has(start, 'marta-cleared'))
  assert.ok(
    has(start, 'alibi-tape'),
    'the Countess’s tape came from Chapter Four',
  )
  const tooSoon = play(
    { ...start, room: 'front-office' },
    { verb: 'ask', target: 'marta', topic: 'what-marta-saw' },
    edition,
  )
  assert.equal(tooSoon.changed, false, 'Marta waits until she is cleared')
  assert.match(tooSoon.line, /prove she did not/)
  // Marta talks only after the glove or Pip's log clears her.
  const talked = six.seen.find((state) => has(state, 'marta-testimony'))!
  assert.ok(has(talked, 'marta-cleared'))
  assert.ok(
    six.seen
      .slice(0, six.seen.indexOf(talked))
      .some((state) => has(state, 'glove-slit') || has(state, 'stairs-log')),
  )
  // The unmasking needs all five proofs.
  const unmasked = six.seen.find((state) => has(state, 'countess-unmasked'))!
  for (const proof of CHAPTER_SIX_REQUIRED) assert.ok(has(unmasked, proof))
}
// The mist was on Gavin's camera from Chapter One.
assert.ok(
  [...gavinLines].some((line) => /fog curling up the stairs/.test(line)),
)

// --- 7. Bad accusations fail forward -----------------------------------------------

const hostOf = (target: string): RoomId =>
  ROOMS.find((room) =>
    HOTEL_ROOMS[room].hotspots.some((hotspot) => hotspot.id === target),
  )!
const scapegoaters = Object.keys(CHARACTER_MODELS)
  .flatMap(
    (id) => CHARACTER_MODELS[id as keyof typeof CHARACTER_MODELS].hotspots,
  )
  .concat(['nico', 'odette-ghost', 'violet-ghost', 'countess-crypt', 'marta'])
  .filter((target, index, all) => all.indexOf(target) === index)
  .filter((target) => topicsFor(target).includes('little-miss-scapegoat'))
assert.ok(scapegoaters.length >= 4, 'many people hear the accusation')
let accusations = 0
for (const edition of editions)
  for (const chapter of [5, 6] as const) {
    const seen = bases.get(key(edition, chapter))!.seen
    for (const [index, state] of seen.entries()) {
      if (index % 7 && index !== seen.length - 1) continue
      for (const target of scapegoaters)
        for (const actor of ['iris', 'nico'] as const) {
          const here: CaseState = { ...state, actor, room: hostOf(target) }
          const result = play(
            here,
            { verb: 'ask', target, topic: 'little-miss-scapegoat' },
            'mature',
          )
          accusations++
          assert.equal(result.changed, false, `${target} refuses the scapegoat`)
          assert.equal(result.state, here)
          assert.ok(result.line.length > 20, 'with a hint')
        }
      if (chapter !== 6 || has(state, 'countess-unmasked')) continue
      const crypt: CaseState = {
        ...state,
        room: 'mansion-crypt',
        topics: [...new Set([...state.topics, 'you-did-it'])],
      }
      const named = play(
        crypt,
        { verb: 'ask', target: 'countess-crypt', topic: 'you-did-it' },
        edition,
      )
      accusations++
      if (CHAPTER_SIX_REQUIRED.some((proof) => !has(state, proof))) {
        assert.equal(named.changed, false, 'no naming without five proofs')
        assert.equal(named.state, crypt)
        assert.match(named.line, /We still need/)
        assert.doesNotMatch(named.line, /cannot prove it/)
      }
      for (const [proof, topic] of Object.entries(CHAPTER_SIX_PRESS)) {
        if (has(state, proof)) continue
        const pressed = play(
          { ...crypt, topics: [...crypt.topics, topic] },
          { verb: 'ask', target: 'countess-crypt', topic },
          edition,
        )
        accusations++
        assert.equal(pressed.changed, false, `no ${topic} without ${proof}`)
        assert.match(pressed.line, /Norb: /)
      }
    }
  }
assert.equal(CHAPTER_SIX_TOPICS['you-did-it'], 'Accuse her: “Was it you?”')

// --- 8. Canon, saves and scores ------------------------------------------------------

assert.match(
  CHARACTER_MODELS.hettie.role,
  /canonical, approved by Silas 2026-11-29/,
)
assert.match(
  CHARACTER_MODELS.coral.role,
  /canonical, approved by Silas 2026-11-28/,
)
for (const [id, model] of Object.entries(CHARACTER_MODELS))
  for (const text of [model.role, ...(model.canonNotes ?? [])])
    assert.doesNotMatch(text, /\bproposed\b/i, id + ' is no longer proposed')
for (const path of [
  'utils/monstressConvention/chapterTwo.ts',
  'utils/monstressConvention/chapterThree.ts',
  'utils/monstressConvention/chapterSix.ts',
])
  assert.doesNotMatch(source(path), /PROPOSED|proposed for Chapter/, path)

assert.equal(maxScore('mature'), 205)
assert.deepEqual(
  [chapterTwoMaxScore('mature'), chapterTwoMaxScore('general')],
  [64, 60],
)
assert.deepEqual(
  [chapterThreeMaxScore('mature'), chapterThreeMaxScore('general')],
  [74, 70],
)
assert.deepEqual(
  [chapterFourMaxScore('mature'), chapterFourMaxScore('general')],
  [94, 90],
)
assert.deepEqual(
  [chapterFiveMaxScore('mature'), chapterFiveMaxScore('general')],
  [104, 100],
)
assert.deepEqual(
  [chapterSixMaxScore('mature'), chapterSixMaxScore('general')],
  [114, 114],
)
// Every searched state round-trips through a version 3 save.
for (const [where, base] of bases) {
  const saved = restoreCase(JSON.parse(JSON.stringify(base.state)))
  assert.ok(saved, where + ' restores')
  assert.equal(saved.version, 3)
  assert.deepEqual(saved.evidence, base.state.evidence, where)
}

assert.match(
  source('.github/workflows/contract-tests.yml'),
  /run: npx tsx utils\/scripts\/verifyMonstriqueFairPlay\.test\.ts/,
  'runs in CI',
)

console.log(
  `Monstrique fair play: ${searches} graph searches, ${routesFound} routes across ${CHAPTERS.length} chapters and both editions, every required key survives losing any one route without romance, gratitude or favours; ${scanned} player-facing strings never name the culprit before the crypt; two ghost witnesses, Iris and Norb, Gavin, Marta's misdirect and reversal, and ${accusations} bad accusations refused with hints`,
)
