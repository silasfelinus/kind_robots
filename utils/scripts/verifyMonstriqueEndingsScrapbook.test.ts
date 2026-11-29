// MONSTRIQUE finale consequences, scrapbook ledger, title trailer and Saga
// growth budget (conductor monstress-convention t-010):
//
// 1. Epilogues: all five Chapter Six endings are reached in both editions,
//    only after the unmasking, and each has its own epilogue covering Iris,
//    Norb, the paper, Marta, the Countess, the ghosts and the erased stars,
//    every card distinct across endings and ethically distinct in tone. The
//    cards react to the case (Violet's fee, favours, Gavin reported, the
//    Countess's portrait, Marta's say-so, romances in the mature edition)
//    without gating anything, and the general edition never sees romance.
// 2. Ledger: the seven album eras and the 1963 roadshow, the cast, secrets
//    and Odette's deals fill in from evidence across all six chapters, every
//    page earnable in the general edition by graph search, hints spoiler-free
//    and exactly one page (earned by the unmasking) naming the killer.
// 3. Trailer: spoiler-free lines over delivered general-safe paintings or
//    vector fallbacks, skippable, pausable and reduced-motion aware, and the
//    kit trailer within its budget.
// 4. Saga growth budget: per-chapter play measurements from the graph search
//    (printed for conductor projects/monstress-convention/
//    SAGA-GROWTH-BUDGET.md) and the limits that document sets.

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  HOTEL_ROOMS,
  availableTopics,
  newCase,
  newChapterFive,
  newChapterFour,
  newChapterSix,
  newChapterThree,
  newChapterTwo,
  switchInvestigator,
  type CaseEnding,
  type CaseResult,
  type CaseState,
  type RoomId,
} from '../monstressConvention/prologue'
import {
  CHAPTER_SIX_ENDINGS,
  type ChapterSixEnding,
} from '../monstressConvention/chapterSix'
import {
  EPILOGUE_CORE,
  epilogueEthic,
  epilogueFor,
  epilogueTone,
  favoursDone,
  romancesKept,
} from '../monstressConvention/epilogues'
import {
  LEDGER_PAGES,
  LEDGER_SECTIONS,
  eraPageId,
  isLedgerPage,
  ledgerKeepsakes,
  ledgerSection,
} from '../monstressConvention/scrapbookLedger'
import {
  actionForAudience,
  roomForAudience,
  travelForAudience,
  MONSTRIQUE_GENERAL_SPEC,
  type MonstriqueAudience,
} from '../monstressConvention/edition'
import { travelRoute } from '../monstressConvention/navigation'
import {
  IDOL_CARDS,
  ROMANCE_BEATS,
  isRomanceKeepsake,
} from '../monstressConvention/romance'
import { MONSTRIQUE_ALBUMS } from '../monstrique/albumHistory'
import { ROOM_BACKDROPS } from '../monstrique/stageArt'
import {
  MONSTRIQUE_TRAILER,
  MONSTRIQUE_TRAILER_BEATS,
} from '../monstrique/trailer'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'
import { auditPlaybookKit } from '../playbookKit/budget'
import {
  MAIN_GAME_ACHIEVEMENT_ALLOWANCES,
  achievementsForGame,
} from '../achievements/gameAchievements'

const editions: MonstriqueAudience[] = ['general', 'mature']
const source = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

// The fair-play test's spoiler rule (verifyMonstriqueFairPlay.test.ts).
const NAME = /\b(draculina|countess|vampire)\b/i
const GUILT =
  /\b(kill(s|ed|er|ing)?|murder(s|ed|er|ess)?|culprit|guilty|stabbed|struck)\b/i
const ACCUSED = /\b(you|she) (killed|murdered|did it|stabbed)\b/i
const MISDIRECT = /\b(Marta|night manager|night girl|drummer)\b/i
function spoilers(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .filter(
      (sentence) =>
        (NAME.test(sentence) && GUILT.test(sentence)) ||
        (ACCUSED.test(sentence) && !MISDIRECT.test(sentence)),
    )
}
const ADULT =
  /\b(sex|sexy|nude|naked|topless|lingerie|kiss(es|ed|ing)?|bed with|in bed|orgasm|romance|lover)\b/i

// --- Graph search: every chapter played to its fixpoint ---------------------

function offered(state: CaseState, edition: MonstriqueAudience) {
  const steps: Array<() => CaseResult> = []
  const room = roomForAudience(state.room, edition)
  for (const exit of room.exits)
    steps.push(() => travelForAudience(state, exit, edition))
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
const words = (line: string) => line.split(/\s+/).filter(Boolean).length

interface Playthrough {
  state: CaseState
  /** Every state the search settled on, oldest first. */
  seen: CaseState[]
  endings: Map<CaseEnding, CaseState>
  /** Actions that found something new. */
  finds: number
  /** Actions tried that changed nothing: wrong guesses and repeats. */
  refusals: number
  /** Rooms walked through on the way. */
  walks: number
  /** Words of dialogue heard on the actions that found something. */
  words: number
}

/** Takes every new non-ending action until nothing changes. */
function playthrough(
  start: CaseState,
  edition: MonstriqueAudience,
): Playthrough {
  let state = start
  const seen = [state]
  const endings = new Map<CaseEnding, CaseState>()
  const tried = new Set<string>()
  let finds = 0
  let refusals = 0
  let walks = 0
  let heard = 0
  for (let guard = 0; guard < 4000; guard++) {
    let moved = false
    for (const step of offered(state, edition)) {
      const result = step()
      if (!result.changed) {
        refusals++
        continue
      }
      if (result.state.ending) {
        if (!endings.has(result.state.ending))
          endings.set(result.state.ending, result.state)
        continue
      }
      if (known(result.state) > known(state)) {
        state = result.state
        seen.push(state)
        finds++
        heard += words(result.line)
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
        seen.push(state)
        walks++
        walked = true
        break
      }
    }
    if (!walked) break
  }
  return { state, seen, endings, finds, refusals, walks, words: heard }
}

const STARTS: Array<[number, () => CaseState]> = [
  [1, () => newCase(7)],
  [2, () => newChapterTwo(7)],
  [3, () => newChapterThree(7)],
  [4, () => newChapterFour(7)],
  [5, () => newChapterFive(7)],
  [6, () => newChapterSix(7)],
]
const runs = new Map<string, Playthrough>()
for (const edition of editions)
  for (const [chapter, start] of STARTS)
    runs.set(edition + chapter, playthrough(start(), edition))

// --- 1. Five endings, five epilogues ----------------------------------------

const CHOICES: Record<ChapterSixEnding, [RoomId, string, string]> = {
  'last-call': ['investigators-room', 'nico', 'print-last-call'],
  'miss-somebody': ['investigators-room', 'nico', 'print-somebody'],
  'miss-scapegoat': ['investigators-room', 'nico', 'print-scapegoat'],
  'headline-too-early': ['investigators-room', 'nico', 'post-it-now'],
  'ten-percent': ['odette-room', 'odette-ghost', 'ten-percent'],
}

const endingStates = new Map<string, CaseState>()
for (const edition of editions) {
  const six = runs.get(edition + 6)!
  assert.ok(
    six.state.flags.includes('countess-unmasked'),
    `${edition}: the search unmasks the Countess`,
  )
  for (const ending of CHAPTER_SIX_ENDINGS) {
    const [room, target, topic] = CHOICES[ending]
    let state = six.state
    const walked = travelRoute(state, room, (here, there) =>
      travelForAudience(here, there, edition),
    )
    if (walked.changed) state = walked.state
    const result = actionForAudience(
      state,
      { verb: 'ask', target, topic },
      edition,
    )
    assert.equal(result.state.ending, ending, `${edition}: ${ending} chosen`)
    assert.ok(result.state.flags.includes('countess-unmasked'))
    endingStates.set(edition + ending, result.state)
  }
  // The search reaches them on its own too, only ever after the unmasking.
  for (const [ending, state] of six.endings) {
    assert.ok(CHAPTER_SIX_ENDINGS.includes(ending as ChapterSixEnding))
    assert.ok(
      state.flags.includes('countess-unmasked'),
      `${edition}: ${ending} only after the unmasking`,
    )
  }
}

const SUBJECT_COUNT = EPILOGUE_CORE.length
assert.equal(SUBJECT_COUNT, 7)
for (const edition of editions)
  for (const ending of CHAPTER_SIX_ENDINGS) {
    const state = endingStates.get(edition + ending)!
    const cards = epilogueFor(ending, state, {
      audience: edition,
      romance: true,
    })
    assert.deepEqual(
      cards.slice(0, SUBJECT_COUNT).map((card) => card.subject),
      [...EPILOGUE_CORE],
      `${edition} ${ending}: every core subject, in order`,
    )
    assert.ok(cards.some((card) => card.subject === 'gavin'))
    assert.equal(new Set(cards.map((card) => card.id)).size, cards.length)
    for (const card of cards) {
      assert.ok(card.heading.length > 2 && card.text.length > 40, card.id)
      assert.ok(card.text.length < 900, `${card.id} stays a card`)
      if (edition === 'general' || card.subject !== 'romance')
        assert.doesNotMatch(card.text, ADULT, `${card.id} is general-safe`)
    }
    if (edition === 'general')
      assert.ok(
        cards.every((card) => card.subject !== 'romance'),
        `${ending}: no romance card in the general edition`,
      )
  }

// Distinct: no two endings share a card's words, heading or ethic.
for (const subject of EPILOGUE_CORE) {
  const texts = CHAPTER_SIX_ENDINGS.map(
    (ending) =>
      epilogueFor(ending, null, { audience: 'general', romance: false }).find(
        (card) => card.subject === subject,
      )!.text,
  )
  assert.equal(new Set(texts).size, 5, `${subject}: five different fates`)
}
assert.equal(new Set(CHAPTER_SIX_ENDINGS.map(epilogueEthic)).size, 5)
assert.deepEqual(CHAPTER_SIX_ENDINGS.map(epilogueTone), [
  'hopeful',
  'bittersweet',
  'comic',
  'comic',
  'dark',
])

// Ethically distinct consequences, as the STORY-BIBLE endings describe them.
const card = (ending: ChapterSixEnding, subject: string) =>
  epilogueFor(ending, null, { audience: 'general', romance: false }).find(
    (each) => each.subject === subject,
  )!.text
assert.match(card('last-call', 'norb'), /elbow/)
assert.match(card('ten-percent', 'ghosts'), /never forgives/)
assert.match(card('ten-percent', 'iris'), /ten percent of everything/)
assert.match(card('ten-percent', 'countess'), /never charged/)
assert.match(card('ten-percent', 'marta'), /Nobody ever clears her/)
assert.match(card('ten-percent', 'stars'), /paid for their erasure/)
assert.match(card('miss-scapegoat', 'paper'), /apologise/)
assert.match(card('miss-scapegoat', 'marta'), /famous for the worst week/)
assert.match(card('miss-somebody', 'stars'), /reissue/)
assert.match(card('miss-somebody', 'marta'), /Nothing covers 1964/)
assert.match(card('headline-too-early', 'paper'), /sued/)
assert.match(card('headline-too-early', 'paper'), /survives/)
assert.match(card('headline-too-early', 'marta'), /could have asked/)
// Every ending is a solved case: the ghosts go free in all five.
for (const ending of CHAPTER_SIX_ENDINGS)
  assert.match(
    card(ending, 'ghosts'),
    /rise|go up|on the way up|Checked out|dawn/i,
    `${ending}: the ghosts go free`,
  )
// Headline Too Early never reads as a loss.
assert.doesNotMatch(
  card('headline-too-early', 'paper') + card('headline-too-early', 'iris'),
  /\b(is fired|gets fired|shut down for good|closed for good|game over|the end of the paper)\b/i,
)

// Reactive, never gating: the same ending reads differently by case.
{
  const bare = { flags: [] as string[] }
  const rich = {
    flags: [
      'violet-paid',
      'invoice-returned',
      'billing-restored',
      'masters-returned',
      'albina-portrait',
      'stalker-reported',
      'countess-portrait',
      'marta-credit',
      'ghost-kiss',
      'countess-matinee',
    ],
  }
  for (const ending of CHAPTER_SIX_ENDINGS) {
    const plain = epilogueFor(ending, bare, {
      audience: 'mature',
      romance: true,
    })
    const full = epilogueFor(ending, rich, {
      audience: 'mature',
      romance: true,
    })
    const text = (cards: typeof plain, subject: string) =>
      cards.find((each) => each.subject === subject)?.text ?? ''
    for (const subject of ['ghosts', 'countess', 'stars', 'gavin'])
      assert.notEqual(
        text(plain, subject),
        text(full, subject),
        `${ending}: ${subject} reacts`,
      )
    if (ending !== 'miss-somebody')
      assert.notEqual(text(plain, 'marta'), text(full, 'marta'))
    assert.match(text(full, 'stars'), /Francesca Stein.*Allie Gator/)
    assert.ok(full.some((each) => each.subject === 'romance'))
    assert.ok(!plain.some((each) => each.subject === 'romance'))
    assert.ok(full.filter((each) => each.reactive).length >= 4)
    // Romance never shows in the general edition or with romance hidden.
    for (const options of [
      { audience: 'general' as const, romance: true },
      { audience: 'mature' as const, romance: false },
    ])
      assert.ok(
        !epilogueFor(ending, rich, options).some(
          (each) => each.subject === 'romance',
        ),
      )
  }
  assert.deepEqual(favoursDone(rich), [
    'Francesca Stein',
    'Cleo Pappatra',
    'Siobhan MacRae',
    'Allie Gator',
  ])
  assert.deepEqual(romancesKept(rich), ['Violet Wisp', 'the Countess'])
}
// The searched cases react too: in the mature edition romance flags may be
// present, in the general edition never.
for (const ending of CHAPTER_SIX_ENDINGS) {
  const general = endingStates.get('general' + ending)!
  assert.deepEqual(romancesKept(general), [])
}

// The ending card plays the epilogue; the scrapbook keeps every one.
{
  const scene = source(
    'components/monstress-convention/monstress-convention-scene.vue',
  )
  assert.match(scene, /<MonstriqueEpilogue[\s\S]*v-if="epilogue"/)
  assert.match(scene, /epilogueFor\(ending, story\.value\.state/)
  assert.match(scene, /audience: audience\.value/)
  assert.match(scene, /romance: romanceOn\.value/)
  const view = source('components/monstrique/monstrique-epilogue.vue')
  assert.match(view, /data-testid="monstrique-epilogue-next"/)
  assert.match(view, /data-testid="monstrique-epilogue-back"/)
  const ledger = source('components/monstrique/monstrique-scrapbook-ledger.vue')
  assert.match(ledger, /epilogueFor\(id, null/)
  assert.match(ledger, /kit\.isUnlocked\('endings', id\)/)
}

// --- 2. The scrapbook ledger -------------------------------------------------

assert.equal(
  new Set(LEDGER_PAGES.map((page) => page.id)).size,
  LEDGER_PAGES.length,
)
assert.deepEqual(
  LEDGER_SECTIONS.map((section) => section.id),
  ['eras', 'cast', 'secrets', 'deals'],
)
const eras = ledgerSection('eras')
assert.equal(eras.length, 8, 'seven album eras and the 1963 roadshow')
for (const album of MONSTRIQUE_ALBUMS)
  assert.ok(
    eras.some((page) => page.id === eraPageId(album.id)),
    `era page for ${album.year} ${album.title}`,
  )
assert.ok(ledgerSection('cast').length >= 24, 'the full cast')
assert.equal(
  ledgerSection('secrets').filter((page) =>
    /^Harker File #\d$/.test(page.title),
  ).length,
  6,
  'six Harker Files',
)
assert.ok(ledgerSection('deals').length >= 10, 'Odette’s deals')
for (const page of LEDGER_PAGES) {
  assert.match(page.id, /^ledger-(era|cast|secret|deal)-/)
  assert.ok(isLedgerPage(page.id))
  assert.ok(!isRomanceKeepsake(page.id), `${page.id} survives the general slot`)
  assert.ok(!IDOL_CARDS.some((card) => card.id === page.id))
  assert.ok(!ROMANCE_BEATS.some((beat) => beat.keepsake === page.id))
  assert.ok(
    !MONSTRESS_CONVENTION.moments.some((moment) => moment.id === page.id),
  )
  assert.ok(page.hint.length > 10 && page.text.length > 30, page.id)
  assert.doesNotMatch(page.text + ' ' + page.hint, ADULT, `${page.id} is safe`)
}

// Spoiler-free: hints never name the culprit or the night manager's part,
// and only the unmasking page names the killer.
const unmaskPages = LEDGER_PAGES.filter((page) => page.afterUnmask)
assert.equal(unmaskPages.length, 1)
for (const page of LEDGER_PAGES) {
  assert.deepEqual(spoilers(page.hint), [], `${page.id} hint`)
  assert.doesNotMatch(page.hint, MISDIRECT, `${page.id} hint keeps Marta`)
  assert.doesNotMatch(page.hint, NAME, `${page.id} hint keeps the Countess`)
  if (!page.afterUnmask)
    assert.deepEqual(spoilers(page.text), [], `${page.id} names the culprit`)
}
assert.ok(spoilers(unmaskPages[0]!.text).length, 'the unmasking page has teeth')

// Every page fills in from evidence, in the general edition alone, and the
// killer's page waits for the unmasking.
const earnedIn = (edition: MonstriqueAudience) => {
  const pages = new Set<string>()
  for (const [chapter] of STARTS)
    for (const state of runs.get(edition + chapter)!.seen) {
      for (const id of ledgerKeepsakes(state)) pages.add(id)
      if (!state.flags.includes('countess-unmasked'))
        for (const page of unmaskPages)
          assert.ok(!page.earned(state), `${page.id} waits for the crypt`)
    }
  return pages
}
for (const edition of editions) {
  const pages = earnedIn(edition)
  const missing = LEDGER_PAGES.filter((page) => !pages.has(page.id))
  assert.deepEqual(
    missing.map((page) => page.id),
    [],
    `${edition}: every ledger page is earnable`,
  )
}
// Pages arrive chapter by chapter, not all at once.
{
  const fresh = ledgerKeepsakes(newCase(7))
  assert.deepEqual(fresh.sort(), ['ledger-cast-iris', 'ledger-cast-norb'])
  const one = new Set(
    runs.get('general1')!.seen.flatMap((state) => ledgerKeepsakes(state)),
  )
  for (const page of LEDGER_PAGES.filter((each) => each.chapter >= 4))
    assert.ok(!one.has(page.id), `${page.id} is not a Chapter One page`)
}

// Both stores unlock the ledger; the album archive reads its era pages.
for (const path of [
  'stores/monstressConventionStore.ts',
  'stores/monstriquePublicStore.ts',
])
  assert.match(
    source(path),
    /for \(const page of ledgerKeepsakes\([^)]*\)\) kit\.unlock\('moments', page\)/,
    path,
  )
// A save from before the ledger fills its pages on load, per edition.
{
  const store = source('stores/monstriquePublicStore.ts')
  assert.match(store, /if \(mode !== audience\.value\) return/)
  for (const call of [
    /kit\.open\('monstrique-general-' \+ accountId\.value\)\n\s+backfillLedger\('general'\)/,
    /kit\.open\('monstrique-mature-' \+ accountId\.value\)\n\s+backfillLedger\('mature'\)/,
  ])
    assert.match(store, call)
  assert.match(
    source('stores/monstressConventionStore.ts'),
    /kit\.open\(monstrexxKitId[^\n]*\n\s+for \(const page of ledgerKeepsakes\(state\.value\)\)/,
  )
}
assert.match(
  source('components/monstrique/monstrique-album-archive.vue'),
  /kit\.isUnlocked\('moments', eraPageId\(selected\.value\.id\)\)/,
)
{
  const front = source('components/monstrexx/monstrexx-front.vue')
  assert.match(front, /data-testid="monstrique-scrapbook-ledger"/)
  assert.match(
    front,
    /<MonstriqueScrapbookLedger v-else-if="scrapTab === 'ledger'"/,
  )
}

// --- 3. The title trailer ----------------------------------------------------

assert.ok(MONSTRIQUE_TRAILER.length >= 6 && MONSTRIQUE_TRAILER.length <= 12)
assert.equal(
  new Set(MONSTRIQUE_TRAILER.map((shot) => shot.id)).size,
  MONSTRIQUE_TRAILER.length,
)
const delivered = new Set(
  Object.values(ROOM_BACKDROPS).map((backdrop) => backdrop!.src),
)
for (const shot of MONSTRIQUE_TRAILER) {
  const words = shot.kicker + ' ' + shot.line
  assert.doesNotMatch(words, NAME, `${shot.id}: no Countess, no vampire`)
  assert.doesNotMatch(words, MISDIRECT, `${shot.id}: no night manager`)
  assert.doesNotMatch(words, GUILT, `${shot.id}: nobody did anything yet`)
  assert.doesNotMatch(words, /\bnobody\b|\bmist\b|\bfog\b|\bglove/i, shot.id)
  assert.doesNotMatch(words, ADULT, `${shot.id}: general-safe`)
  assert.ok(shot.line.length <= 120, `${shot.id}: one breath`)
  if (shot.art) {
    assert.ok(delivered.has(shot.art.src), `${shot.id}: delivered painting`)
    assert.ok(
      existsSync(new URL('../../public' + shot.art.src, import.meta.url)),
      `${shot.id}: ${shot.art.src} on disk`,
    )
    assert.doesNotMatch(shot.art.alt, MISDIRECT)
  } else assert.ok(shot.fallback, `${shot.id}: vector fallback`)
}
assert.ok(
  MONSTRIQUE_TRAILER.some((shot) => !shot.art),
  'a fallback card',
)
assert.ok(MONSTRIQUE_TRAILER.filter((shot) => shot.art).length >= 6)
// The kit trailer: the same lines, within the Vignette's three to five beats,
// on moments both editions keep.
assert.deepEqual(MONSTRESS_CONVENTION.trailer.beats, MONSTRIQUE_TRAILER_BEATS)
assert.ok(MONSTRIQUE_TRAILER_BEATS.length >= 3)
assert.ok(MONSTRIQUE_TRAILER_BEATS.length <= 5)
for (const beat of MONSTRIQUE_TRAILER_BEATS)
  assert.ok(
    MONSTRIQUE_GENERAL_SPEC.moments.some((moment) => moment.id === beat.moment),
    `${beat.moment} plays in the general edition`,
  )
{
  const audit = auditPlaybookKit(MONSTRESS_CONVENTION)
  const issues =
    (audit as { issues?: Array<{ level: string; message: string }> }).issues ??
    []
  assert.deepEqual(
    issues.filter((issue) => issue.level === 'error'),
    [],
    'the kit stays within budget',
  )
  assert.ok(
    !issues.some((issue) => /Trailer/.test(issue.message)),
    'trailer beats within the cap',
  )
}
{
  const view = source('components/monstrique/monstrique-title-trailer.vue')
  assert.match(view, /data-testid="monstrique-trailer-skip"/)
  assert.match(view, /data-testid="monstrique-trailer-pause"/)
  assert.match(view, /event\.key === 'Escape'\) emit\('done'\)/)
  assert.match(view, /prefers-reduced-motion: reduce/)
  assert.match(view, /kit\.settings\.motion === 'reduced'/)
  assert.match(view, /\.is-still \.mt-art/)
  const front = source('components/monstrexx/monstrexx-front.vue')
  assert.match(
    front,
    /data-testid="monstrexx-trailer"[\s\S]*kit\.playTrailer\(\)/,
  )
  assert.match(
    front,
    /<MonstriqueTitleTrailer\s+v-if="kit\.trailerOpen && !panel"\s+@done="kit\.finishTrailer\(\)"/,
  )
}

// --- 4. Saga growth budget ---------------------------------------------------

/**
 * Limits from conductor projects/monstress-convention/SAGA-GROWTH-BUDGET.md.
 * Raising one is a written decision there first.
 */
const SAGA_BUDGET = {
  chapters: 6,
  badges: 41,
  kitEndings: 11,
  kitMoments: 15,
  ledgerPages: 80,
  trailerShots: 12,
}
assert.equal(STARTS.length, SAGA_BUDGET.chapters)
assert.equal(
  MAIN_GAME_ACHIEVEMENT_ALLOWANCES['monstress-convention'],
  SAGA_BUDGET.badges,
)
assert.ok(
  achievementsForGame('monstress-convention').length <= SAGA_BUDGET.badges,
)
assert.ok(MONSTRESS_CONVENTION.endings.length <= SAGA_BUDGET.kitEndings)
assert.ok(MONSTRESS_CONVENTION.moments.length <= SAGA_BUDGET.kitMoments)
assert.ok(LEDGER_PAGES.length <= SAGA_BUDGET.ledgerPages)
assert.ok(MONSTRIQUE_TRAILER.length <= SAGA_BUDGET.trailerShots)

assert.match(
  source('.github/workflows/contract-tests.yml'),
  /run: npx tsx utils\/scripts\/verifyMonstriqueEndingsScrapbook\.test\.ts/,
  'runs in a contract shard',
)

console.log('Chapter | edition | finds | walks | refusals | words heard')
for (const [chapter] of STARTS)
  for (const edition of editions) {
    const run = runs.get(edition + chapter)!
    assert.ok(run.finds > 10, `ch${chapter} ${edition}: a real chapter`)
    console.log(
      `${chapter} | ${edition} | ${run.finds} | ${run.walks} | ${run.refusals} | ${run.words}`,
    )
  }

console.log(
  `Monstrique endings and scrapbook: five finale epilogues (${SUBJECT_COUNT} subjects each, reactive, general-safe, after the unmasking only) in both editions; ${LEDGER_PAGES.length} ledger pages (${LEDGER_SECTIONS.map((section) => ledgerSection(section.id).length + ' ' + section.id).join(', ')}) all earnable in the general edition, hints spoiler-free; ${MONSTRIQUE_TRAILER.length}-shot spoiler-free trailer; Saga budget held`,
)
