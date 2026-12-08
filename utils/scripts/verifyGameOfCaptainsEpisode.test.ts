import assert from 'node:assert/strict'
import {
  episodeArtworkCardId,
  episodeChoiceArtKeys,
  episodeResultArtKey,
  episodeRevealArtKey,
} from '../gameOfCaptains/episodeArtwork'
import { COUCH_CASINO_EPISODE_ART_IDS } from '../gameOfCaptains/casinoEpisodePaintings'
import { COUCH_EPISODE_ART_IDS } from '../gameOfCaptains/episodePaintings'
import { readFileSync } from 'node:fs'
import { startVoyage, restoreVoyage } from '../gameOfCaptains/rules'
import { visitCasinoVenue } from '../gameOfCaptains/solarCircuit'
import { planetReprise } from '../gameOfCaptains/planetReprises'
import { ACT_TWO_MISSIONS } from '../gameOfCaptains/actTwo'
import { ACT_THREE_MISSIONS } from '../gameOfCaptains/actThree'
import { LATE_LOCAL_ROUTE_IDS } from '../gameOfCaptains/expeditionLaterLocal'
import {
  planEpisodeAssignment,
  removeEpisodeAssignment,
} from '../gameOfCaptains/episodePlanner'
import {
  startWorldTravel,
  arriveAtWorld,
  currentExpedition,
  expeditionBoard,
  leaveExpedition,
} from '../gameOfCaptains/expedition'
import {
  EPISODE_CHOICES,
  episodeChoiceStakes,
  episodeChoiceLabel,
  episodeCard,
  episodeDecks,
  episodeDeckDone,
  episodeDecksDone,
  episodeDraws,
  episodeIncitingEvent,
  episodeMajorComplete,
  episodeStanding,
  episodeEndingCoda,
  observedRedshirt,
  questDuration,
  questOdds,
  dispatchEpisodeBatch,
  drawEpisodeDeck,
  type EpisodeAssignment,
  type EpisodeQuestResult,
  type EpisodeRun,
} from '../gameOfCaptains/episodeConsole'
import { REDSHIRT_BY_ID } from '../gameOfCaptains/redshirts'

const base = startVoyage('vale', ['pell', 'mox', 'rue'], 12045)
const landing = arriveAtWorld(startWorldTravel(base))
assert.equal(landing.phase, 'expedition')
const board = currentExpedition(landing)
const mandatory = board.filter((card) => card.priority === 'major')
assert.ok(mandatory.length >= 1 && mandatory.length <= 4)
assert.ok(episodeIncitingEvent(landing).length > 75)
const lateMissions = [...ACT_TWO_MISSIONS, ...ACT_THREE_MISSIONS]
assert.equal(lateMissions.length, 21)
assert.deepEqual(
  [...LATE_LOCAL_ROUTE_IDS].sort(),
  lateMissions.map((mission) => mission.id).sort(),
)
const lateMajorTitles = new Set<string>()
const lateMinorTitles = new Set<string>()
for (const mission of lateMissions) {
  const cards = expeditionBoard(442, mission.chapter, mission.id)
  const major = cards.find((card) => card.priority === 'major')!
  const minor = cards.find((card) => card.priority === 'minor')!
  assert.ok(major.title.includes(mission.title), mission.id)
  assert.ok(minor.setup.length > 60, mission.id)
  lateMajorTitles.add(major.title)
  lateMinorTitles.add(minor.title)
  const visiting = {
    ...landing,
    seed: 442,
    chapter: mission.chapter,
    missionId: mission.id,
    expeditionVisit: {
      chapter: mission.chapter,
      missionId: mission.id,
      encounterIds: cards.map((card) => card.id),
      results: [],
    },
  }
  assert.deepEqual(currentExpedition(visiting), cards)
  assert.deepEqual(
    currentExpedition(JSON.parse(JSON.stringify(visiting))),
    cards,
  )
}
assert.equal(lateMajorTitles.size, 21)
assert.equal(lateMinorTitles.size, 21)
const planetCards = new Map<string, string>()
for (let seed = 1; seed <= 300; seed++) {
  const card = episodeCard({ ...landing, seed }, 'planet')
  planetCards.set(card.id, card.title)
}
assert.equal(
  planetCards.size,
  10,
  'every authored planetary dilemma has art slots',
)
const repriseChoices = ['ask', 'document', 'override'] as const
for (const title of planetCards.values()) {
  const callbacks = repriseChoices.map((choice) =>
    planetReprise(title, choice, true, 1),
  )
  assert.equal(new Set(callbacks).size, 3, title)
  assert.ok(
    callbacks.every((text) => text.length > 65),
    title,
  )
  const setback = planetReprise(title, 'ask', false, 1)
  assert.ok(setback.length > 60 && !callbacks.includes(setback), title)
  assert.equal(planetReprise(title, 'ask', undefined, 1), setback)
  assert.equal(planetReprise(title, 'ask', true, 0), '')
  assert.ok(planetReprise(title, 'ask', true, 2).length > callbacks[0]!.length)
}
let observedRevisits = 0
let threeTimeVisits = 0
let uniquePlanetTotal = 0
for (let seed = 1; seed <= 300; seed++) {
  const history: EpisodeRun['episodeDrawHistory'] = []
  const seen = new Map<string, number>()
  for (let chapter = 1; chapter <= 9; chapter++) {
    const voyage: EpisodeRun = {
      ...landing,
      seed,
      chapter,
      episodeDrawHistory: history,
    }
    const card = episodeCard(voyage, 'planet')
    const firstVisit = episodeCard(
      { ...voyage, episodeDrawHistory: [] } as EpisodeRun,
      'planet',
    )
    assert.equal(card.id, firstVisit.id)
    assert.deepEqual(card.outcomes, firstVisit.outcomes)
    const count = seen.get(card.id) ?? 0
    if (count === 0) {
      assert.equal(card.setup, firstVisit.setup)
    } else {
      observedRevisits++
      if (count >= 2) threeTimeVisits++
      assert.ok(card.setup.startsWith(firstVisit.setup), card.id)
      assert.ok(card.setup.includes('PREVIOUSLY ON THIS WORLD:'), card.id)
      assert.notEqual(card.setup, firstVisit.setup, card.id)
    }
    seen.set(card.id, count + 1)
    history.push({
      chapter,
      day: chapter,
      deck: 'planet',
      cardId: card.id,
      choice: repriseChoices[(chapter + seed) % 3]!,
      result: 'Previous incident archived.',
      successful: (chapter + seed) % 4 !== 0,
    })
    assert.deepEqual(
      episodeCard(JSON.parse(JSON.stringify(voyage)), 'planet'),
      card,
      'Callbacks survive persisted saves',
    )
  }
  uniquePlanetTotal += seen.size
}
assert.ok(observedRevisits >= 700, 'repeat visits must receive continuity')
assert.ok(threeTimeVisits > 0, 'third hearings must escalate')
console.log(
  'Space Couch planetary pacing: ' +
    (uniquePlanetTotal / 300).toFixed(2) +
    ' distinct per nine-chapter voyage; ' +
    observedRevisits +
    ' return visits with callbacks across 300 seeds',
)
const planetaryDecisions = new Map<string, string[]>()
for (let seed = 1; seed <= 300; seed++) {
  const scenario = { ...landing, seed }
  const key = episodeCard(scenario, 'planet').id
  const labels = EPISODE_CHOICES.map((option) =>
    episodeChoiceLabel(scenario, 'planet', option.id),
  )
  assert.equal(new Set(labels).size, 3, key)
  assert.ok(
    labels.every((label) => label.length >= 12),
    key,
  )
  const existing = planetaryDecisions.get(key)
  if (existing) assert.deepEqual(labels, existing, key)
  planetaryDecisions.set(key, labels)
}
assert.equal(planetaryDecisions.size, 10)
const episodeArtKeys = [...planetCards.keys()].flatMap((key) =>
  episodeChoiceArtKeys(key),
)
assert.equal(episodeArtKeys.length, 70)
assert.equal(new Set(episodeArtKeys).size, 70)
assert.ok(episodeArtKeys.every((key) => key.startsWith('episode/planet-')))
assert.equal(
  episodeResultArtKey({ cardId: 'planet-example', choice: 'ask' }),
  null,
  'legacy saves without outcomes cannot invent paintings',
)
// The same casino incident appears at many systems. Painted art uses the
// incident's authored title, but the saved episode card ID must not change.
const seenCasinoPaintings = new Set<string>()
for (let seed = 1; seed <= 64; seed++) {
  for (let chapter = 1; chapter <= 9; chapter++) {
    const voyage = { ...landing, seed, chapter }
    const card = episodeCard(voyage, 'casino')
    const paintedId = episodeArtworkCardId(voyage, 'casino', card.id)
    seenCasinoPaintings.add(paintedId)
    assert.equal(
      paintedId,
      'casino-' + card.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    )
    assert.equal(
      episodeArtworkCardId(voyage, 'planet', card.id),
      card.id,
      'other deck identities remain unchanged',
    )
    assert.equal(
      episodeArtworkCardId(
        JSON.parse(
          JSON.stringify({ seed: voyage.seed, chapter: voyage.chapter }),
        ),
        'casino',
        card.id,
      ),
      paintedId,
      'reloaded voyages resolve the same artwork without saving a new ID',
    )
  }
}
const restoredCasino = restoreVoyage(JSON.parse(JSON.stringify(landing)))!
assert.equal(
  episodeArtworkCardId(
    restoredCasino,
    'casino',
    episodeCard(landing, 'casino').id,
  ),
  episodeArtworkCardId(landing, 'casino', episodeCard(landing, 'casino').id),
  'existing v1 saves keep their casino painting after reload',
)
assert.equal(seenCasinoPaintings.size, 16)
// 87 earlier casino plates plus 20 CASINO-ART-GAPS-ROUND-2 keepers curated
// 2026-12-07 PT; the five gift-shop outcomes await CURATION-REDO-3 rerolls.
assert.equal(Object.keys(COUCH_CASINO_EPISODE_ART_IDS).length, 107)
assert.equal(
  COUCH_CASINO_EPISODE_ART_IDS[
    episodeRevealArtKey('casino-the-unauthorized-itch')
  ],
  277002,
)
assert.equal(
  COUCH_CASINO_EPISODE_ART_IDS[
    'episode/casino-the-unauthorized-itch-ask-success'
  ],
  271104,
)
assert.equal(
  COUCH_CASINO_EPISODE_ART_IDS['episode/casino-all-you-can-eat-ask-success'],
  277122,
  'curated CASINO-ART-GAPS-ROUND-2 keeper is delivered',
)
for (const outcome of [
  'ask-success',
  'document-success',
  'document-failure',
  'override-success',
  'override-failure',
])
  assert.equal(
    COUCH_CASINO_EPISODE_ART_IDS['episode/casino-the-gift-shop-' + outcome],
    undefined,
    'rejected renders are never exposed while their reroll is pending',
  )
const authorizedEpisodeArt =
  readFileSync(
    new URL(
      '../../server/api/game-of-captains/onboarding-art.get.ts',
      import.meta.url,
    ),
    'utf8',
  ) +
  readFileSync(
    new URL('../../utils/gameOfCaptains/paintedArt.ts', import.meta.url),
    'utf8',
  )
assert.match(authorizedEpisodeArt, /COUCH_CASINO_EPISODE_ART_IDS/)
assert.match(authorizedEpisodeArt, /\.\.\.COUCH_EPISODE_ART_IDS/)
// t-009: curated planet, Serendipity, constellation and nemesis paintings.
// Every key is a real runtime slot (reveal or choice result) and no ArtImage
// is shared with the casino set.
{
  const keys = Object.keys(COUCH_EPISODE_ART_IDS)
  assert.ok(keys.length >= 900, 'nearly the whole episode deck is painted')
  for (const key of keys) {
    assert.match(
      key,
      /^episode\/(planet|serendipity|nemesis|[a-z]+)-[a-z0-9-]+-(reveal|(ask|document|override)-(success|failure))$/,
      key,
    )
    assert.ok(!key.startsWith('episode/casino-'), key)
  }
  const casinoIds = new Set(Object.values(COUCH_CASINO_EPISODE_ART_IDS))
  assert.ok(
    Object.values(COUCH_EPISODE_ART_IDS).every((id) => !casinoIds.has(id)),
  )
  assert.equal(new Set(Object.values(COUCH_EPISODE_ART_IDS)).size, keys.length)
  for (const card of ['planet-a-refugee-named-wednesday', 'sloth-vigil']) {
    const slots = episodeChoiceArtKeys(card)
    assert.ok(
      slots.filter((slot) => COUCH_EPISODE_ART_IDS[slot]).length >= 5,
      card + ' shows painted reveal and outcomes',
    )
  }
}
assert.match(authorizedEpisodeArt, /buildArtImageWhere\(access\)/)

const consoleUI = readFileSync(
  new URL('../../components/gameOfCaptains/daily-console.vue', import.meta.url),
  'utf8',
)
assert.match(consoleUI, /episodeRevealArtKey/)
assert.match(consoleUI, /episodeResultArtKey/)
assert.match(consoleUI, /space-couch-episode-result-art/)
assert.match(consoleUI, /onEpisodeArtworkError/)
assert.match(consoleUI, /episodeChoiceLabel/)

assert.equal(episodeMajorComplete(landing), false)
assert.deepEqual(episodeDecks(landing), ['planet', 'casino', 'serendipity'])
assert.equal(episodeDecksDone(landing), false)
const firstRedshirt = landing.redshirtRoster![0]!
assert.equal(observedRedshirt(landing, firstRedshirt), false)
assert.equal(questOdds(landing, mandatory[0]!, firstRedshirt), null)
assert.equal(
  questDuration(landing, mandatory[0]!.id),
  questDuration(landing, mandatory[0]!.id),
)
assert.deepEqual(
  EPISODE_CHOICES.map((c) => c.id),
  ['ask', 'document', 'override'],
)
assert.ok(
  episodeChoiceStakes(landing, 'casino', 'ask').includes('SETBACK: trust -1'),
)
assert.equal(
  visitCasinoVenue({ ...landing, trust: -4 }, 'casino', 'document').trust,
  -4,
)
for (const option of EPISODE_CHOICES) {
  const forecast = episodeChoiceStakes(landing, 'planet', option.id)
  assert.ok(forecast.startsWith('SUCCESS: '))
  assert.ok(forecast.includes('SETBACK: trust -1'))
}
const cardAlpha = mandatory[0]!.id
const cardBeta = board.find((card) => card.id !== cardAlpha)!.id
const cardGamma = board.find(
  (card) => card.id !== cardAlpha && card.id !== cardBeta,
)!.id
const initialPlan = { [cardAlpha]: 'captain', [cardBeta]: 'pell' }
const moved = planEpisodeAssignment(initialPlan, cardBeta, 'captain')
assert.deepEqual(moved, { [cardAlpha]: 'pell', [cardBeta]: 'captain' })
assert.deepEqual(
  initialPlan,
  { [cardAlpha]: 'captain', [cardBeta]: 'pell' },
  'planning is immutable',
)
const swappedBack = planEpisodeAssignment(moved, cardAlpha, 'captain')
assert.deepEqual(swappedBack, initialPlan, 'two known actors swap safely')
assert.deepEqual(
  planEpisodeAssignment(initialPlan, cardAlpha, 'captain'),
  { [cardBeta]: 'pell' },
  'tapping same personnel unassigns',
)
const added = planEpisodeAssignment(initialPlan, cardGamma, 'mox')
assert.deepEqual(added, { ...initialPlan, [cardGamma]: 'mox' })
assert.deepEqual(removeEpisodeAssignment(added, cardBeta), {
  [cardAlpha]: 'captain',
  [cardGamma]: 'mox',
})
assert.equal(
  questOdds(landing, mandatory[0]!, firstRedshirt, {}),
  null,
  'planning never discloses untested aptitude',
)
assert.equal(questOdds(landing, mandatory[0]!, 'captain', {}) !== null, true)
const assignment: EpisodeAssignment[] = mandatory.map((card, index) => ({
  encounterId: card.id,
  lead: [firstRedshirt, 'captain', 'pell', 'mox'][index]!,
}))
assert.equal(
  dispatchEpisodeBatch(landing, [
    { encounterId: mandatory[0]!.id, lead: firstRedshirt },
    { encounterId: mandatory[0]!.id, lead: 'captain' },
  ]),
  landing,
  'duplicate assignment never deploys anyone',
)
assert.equal(
  dispatchEpisodeBatch(landing, [
    { encounterId: mandatory[0]!.id, lead: 'fake-id' },
  ]),
  landing,
)
const dispatched = dispatchEpisodeBatch(landing, assignment)
assert.equal(dispatched.phase, 'expedition')
assert.ok(episodeMajorComplete(dispatched))
assert.equal(dispatched.expeditionVisit?.results.length, mandatory.length)
assert.ok(observedRedshirt(dispatched, firstRedshirt))
assert.ok(questOdds(dispatched, mandatory[0]!, firstRedshirt)! > 0)
// The published chance is for returning alive AND completing the mission.
// An untrained recruit survives four times in five; a trained one, nine in ten.
const firstCard = mandatory[0]!
const firstSkill = REDSHIRT_BY_ID[firstRedshirt]!.stats[firstCard.skill]
const rawChance = Math.max(
  8,
  Math.min(
    94,
    22 + firstSkill * 13 - (firstCard.priority === 'major' ? 12 : 0),
  ),
)
const firstReport = dispatched.expeditionVisit!.results.find(
  (entry) => entry.lead === firstRedshirt,
) as EpisodeQuestResult | undefined
assert.ok(firstReport)
assert.equal(
  firstReport.chance,
  Math.floor((rawChance * (firstSkill >= 4 ? 9 : 8)) / 10),
  'forecast reflects the real one-in-ten or one-in-five fatality risk',
)
assert.equal(
  questOdds(dispatched, firstCard, firstRedshirt),
  firstReport.chance,
  'the learned preview and the resolved field report agree',
)
assert.deepEqual(
  dispatchEpisodeBatch(landing, assignment),
  dispatched,
  'the same seed and lineup yield identical dispatch results',
)
for (const raw of dispatched.expeditionVisit!.results) {
  const item = raw as typeof raw & EpisodeQuestResult
  assert.ok(item.chance! >= 5 && item.chance! <= 94)
  assert.ok(item.durationDays! >= 1 && item.durationDays! <= 3)
  assert.equal(typeof item.successful, 'boolean')
  assert.ok(item.returnedDay! >= landing.day!)
  assert.ok(
    dispatched.worldFlags?.some((flag) =>
      flag.startsWith('episode-quest:' + item.encounterId),
    ),
  )
}
assert.equal(
  dispatched.day,
  landing.day! +
    Math.max(...mandatory.map((enc) => questDuration(landing, enc.id))) -
    1,
)
const restored = restoreVoyage(JSON.parse(JSON.stringify(dispatched)))
assert.deepEqual(
  restored,
  dispatched,
  'existing v1 save migrates with new optional results',
)
assert.equal(
  drawEpisodeDeck(dispatched, 'casino', 'ask'),
  dispatched,
  'no skipping the deck',
)
for (const option of EPISODE_CHOICES) {
  const result = drawEpisodeDeck(dispatched, 'planet', option.id)
  const success = episodeDraws(result)[0]!.successful
  const expected = success
    ? option.id === 'ask'
      ? 2
      : option.id === 'document'
        ? 1
        : 0
    : -1
  assert.equal(result.trust - dispatched.trust, expected, option.id)
}
const planet = drawEpisodeDeck(dispatched, 'planet', 'ask')
assert.equal(episodeDraws(planet).length, 1)
assert.ok(episodeDeckDone(planet, 'planet'))
assert.equal(
  drawEpisodeDeck(planet, 'planet', 'override'),
  planet,
  'no reward farming',
)
const casino = drawEpisodeDeck(planet, 'casino', 'document')
assert.equal(episodeDraws(casino).length, 2)
assert.ok(casino.venueProgress?.choices.some((r) => r.venue === 'casino'))
const bar = drawEpisodeDeck(casino, 'serendipity', 'ask')
assert.ok(bar.venueProgress?.choices.some((r) => r.venue === 'bar'))
assert.ok(episodeDecksDone(bar))
assert.ok(episodeStanding(bar).hosts > 0)
assert.notEqual(leaveExpedition(bar).phase, 'expedition')
assert.ok(episodeCard(bar, 'serendipity').title.length > 4)
assert.deepEqual(restoreVoyage(JSON.parse(JSON.stringify(bar))), bar)

for (const chapter of [2, 4, 6, 8]) {
  const even = { ...landing, chapter }
  assert.deepEqual(episodeDecks(even), [
    'planet',
    'casino',
    'serendipity',
    'nemesis',
  ])
  assert.ok(episodeCard(even, 'nemesis').setup.length > 30)
}
const even = {
  ...dispatched,
  chapter: 2,
  expeditionVisit: { ...dispatched.expeditionVisit!, chapter: 2 },
}
let drawn = drawEpisodeDeck(even, 'planet', 'ask')
drawn = drawEpisodeDeck(drawn, 'casino', 'document')
drawn = drawEpisodeDeck(drawn, 'serendipity', 'ask')
assert.equal(episodeDecksDone(drawn), false)
drawn = drawEpisodeDeck(drawn, 'nemesis', 'override')
assert.equal(episodeDecksDone(drawn), true)
assert.ok(
  drawn.worldFlags!.some((flag) => flag.startsWith('episode-draw:nemesis:')),
)

// Every quest contract resolves as one round, regardless of seed.
const durationCounts = [0, 0, 0]
for (let seed = 1; seed <= 200; seed++) {
  const mock = { ...landing, seed }
  durationCounts[questDuration(mock, mandatory[0]!.id) - 1]!++
}
assert.equal(durationCounts[0], 200)
assert.deepEqual(durationCounts.slice(1), [0, 0])

const alternateEnding = episodeEndingCoda({
  ...bar,
  phase: 'ending',
  scene: 'The official ending.',
  trust: 8,
  expeditionHistory: [
    ...Array.from({ length: 4 }, (_, index) => ({
      chapter: index + 1,
      missionId: 'refugees',
      encounterIds: ['x'],
      results: [
        {
          encounterId: 'x',
          lead: 'captain',
          casualty: null,
          secret: false,
          revealedPower: null,
          outcome: 'good',
          successful: true,
        },
      ],
    })),
  ],
  episodeDrawHistory: [
    ...Array.from({ length: 6 }, (_, index) => ({
      chapter: index + 1,
      day: index + 1,
      deck: 'planet' as const,
      cardId: 'p',
      choice: 'ask' as const,
      result: 'helped',
    })),
  ],
} as EpisodeRun)
assert.match(alternateEnding.scene, /BLUE GIANTS.*ACCORD/)
assert.equal(
  episodeEndingCoda(bar),
  bar,
  'coda only applies after an earned finale',
)

const page = readFileSync(
  new URL('../../pages/play/game-of-captains.vue', import.meta.url),
  'utf8',
)
const daily = readFileSync(
  new URL('../../components/gameOfCaptains/daily-console.vue', import.meta.url),
  'utf8',
)
const store = readFileSync(
  new URL('../../stores/gameOfCaptainsStore.ts', import.meta.url),
  'utf8',
)
assert.ok(page.includes('<SpaceCouchDailyConsole'))
assert.ok(page.includes('cap-layout--episode'))
assert.ok(daily.includes('space-couch-daily-decks'))
assert.ok(daily.includes('space-couch-expedition-lead'))
assert.ok(daily.includes('space-couch-expedition-deploy'))
assert.ok(daily.includes('space-couch-expedition-finish'))
assert.ok(daily.includes('APTITUDE SEALED'))
assert.ok(daily.includes('SUCCESS ODDS CLASSIFIED'))
for (const marker of [
  'space-couch-compare-cast',
  'space-couch-scout-console',
  'space-couch-scout-actor',
  'space-couch-scout-back',
  'space-couch-clear-cast',
  'space-couch-undo-cast',
  'planEpisodeAssignment',
  'removeEpisodeAssignment',
]) {
  assert.ok(
    daily.includes(marker),
    'Missing tactical planning surface: ' + marker,
  )
}
assert.ok(
  daily.includes('scoutOdds(actor.id) === null') &&
    daily.includes("? 'CLASSIFIED'"),
  'Do not expose untested redshirt statistics',
)
assert.ok(
  daily.includes('lastPlan.value = { ...assignments.value }'),
  'One reversible planning step must be retained',
)
assert.ok(
  store.includes('dispatchEpisodeBatch') && store.includes('drawEpisodeDeck'),
)
assert.ok(store.includes('!episodeDecksDone(run.value)'))
console.log(
  'Space Couch episodic card dispatch, fog of war, faction choices and seeded deck cycle verified',
)
