import assert from 'node:assert/strict'
import {
  archiveCompletedVoyage,
  normalizeCompletedVoyages,
} from '../gameOfCaptains/completedVoyages'
import {
  createVoyageBackup,
  mergeVoyageHistory,
  parseVoyageBackup,
  VOYAGE_BACKUP_KIND,
} from '../gameOfCaptains/voyageBackup'
import { CAPTAIN_ORIGINS } from '../gameOfCaptains/captainOrigins'
import { legacyCouchSettings } from '../gameOfCaptains/legacyPreferences'
import {
  COUCH_ONBOARDING_ART_COUNT,
  COUCH_ONBOARDING_ART_IDS,
} from '../gameOfCaptains/onboardingArt'
import { COUCH_VOYAGE_ART_IDS } from '../gameOfCaptains/voyagePaintings'
import {
  COUCH_CONSEQUENCE_ART_AWAITING_REDO,
  COUCH_CONSEQUENCE_ART_IDS,
} from '../gameOfCaptains/consequencePaintings'
import {
  CONSEQUENCE_STORIES,
  CONSEQUENCE_ENDINGS,
  consequenceForRun,
  resolveConsequence,
  consequenceAftermath,
  applyConsequenceEpilogue,
} from '../gameOfCaptains/consequenceStories'
import { VOYAGE_BOARDS } from '../gameOfCaptains/voyageMap'
import { SPACE_COUCH_OPENING } from '../gameOfCaptains/openingReel'
import { COUCH_EXPRESSION_ART_IDS } from '../gameOfCaptains/expressionPaintings'
import { readFileSync } from 'node:fs'
import {
  startVoyage,
  restoreVoyage,
  CREW,
  CAPTAINS,
} from '../gameOfCaptains/rules'
import {
  arriveAtWorld,
  currentExpedition,
  startWorldTravel,
} from '../gameOfCaptains/expedition'
import {
  STAR_SIGNS,
  STAR_QUEST_CHAPTERS,
  STAR_QUESTIONS,
  STAR_HR_VERDICTS,
  calculateStarSign,
  createStarAssessment,
  availableStarQuest,
  starSignFor,
  validStarAssessment,
} from '../gameOfCaptains/starSigns'
import {
  dispatchEpisodeBatch,
  drawEpisodeDeck,
  episodeCard,
  episodeDecks,
  episodeDecksDone,
  episodeEndingCoda,
} from '../gameOfCaptains/episodeConsole'

assert.equal(
  STAR_QUESTIONS.length,
  3,
  'three questions after the captain background',
)
assert.ok(
  STAR_QUESTIONS.some((q) => /trolley/i.test(q.cue + q.prompt)),
  'the Couchscope keeps its trolley problem',
)
assert.ok(
  STAR_QUESTIONS[0]!.prompt.includes('moon'),
  'the sun-and-moon question stays first',
)
assert.equal(STAR_SIGNS.length, 12, 'an original dozen constellations')
assert.equal(
  SPACE_COUCH_OPENING.length,
  18,
  'all 18 painted opening shots have scenes',
)
assert.equal(
  new Set(SPACE_COUCH_OPENING.map((frame) => frame.key)).size,
  18,
  'each opening shot has its own art key',
)
assert.ok(
  SPACE_COUCH_OPENING.every(
    (frame) =>
      frame.key in COUCH_VOYAGE_ART_IDS &&
      frame.title.length > 4 &&
      frame.line.length > 20 &&
      frame.alt.length > 20,
  ),
  'every opening scene has recorded painted art, original story, and meaningful alt text',
)
assert.equal(SPACE_COUCH_OPENING[0]?.key, 'opening/01-cold-open')
assert.equal(SPACE_COUCH_OPENING.at(-1)?.key, 'opening/18-final-wide')
assert.equal(
  Object.keys(COUCH_CONSEQUENCE_ART_IDS).length,
  129,
  'round-1 21 plus 108 curated outcome paintings (2026-12-07/08 PT) are registered',
)
assert.equal(COUCH_CONSEQUENCE_ART_AWAITING_REDO.size, 0)
for (const key of COUCH_CONSEQUENCE_ART_AWAITING_REDO)
  assert.ok(!(key in COUCH_CONSEQUENCE_ART_IDS), 'awaiting reroll: ' + key)
assert.equal(
  new Set([
    ...Object.values(COUCH_ONBOARDING_ART_IDS),
    ...Object.values(COUCH_VOYAGE_ART_IDS),
    ...Object.values(COUCH_EXPRESSION_ART_IDS),
    ...Object.values(COUCH_CONSEQUENCE_ART_IDS),
  ]).size,
  373,
  'no two registered art keys collide across the four delivered batches',
)
for (const [missionId, episode] of Object.entries(CONSEQUENCE_STORIES)) {
  const board = VOYAGE_BOARDS.findIndex((missions) =>
    missions.includes(missionId),
  )
  assert.ok(board >= 0, 'a painted case must match a real route: ' + missionId)
  assert.equal(episode.choices.length, 3)
  for (const choice of episode.choices) {
    for (const outcome of ['success', 'failure']) {
      const key = 'consequences/' + episode.id + '-' + choice.id + '-' + outcome
      assert.equal(
        key in COUCH_CONSEQUENCE_ART_IDS,
        !COUCH_CONSEQUENCE_ART_AWAITING_REDO.has(key),
        'painted outcome unless awaiting its reroll: ' + key,
      )
    }
    const captain = startVoyage('vale', ['rue', 'vela', 'mox'], 20261101)
    const decision = {
      ...captain,
      phase: 'decision' as const,
      chapter: board + 1,
      missionId,
    }
    assert.equal(consequenceForRun(decision)?.id, episode.id)
    assert.equal(resolveConsequence(decision, 'not-a-choice'), decision)
    const outcome = resolveConsequence(decision, choice.id)
    assert.equal(outcome.phase, 'debrief')
    assert.deepEqual(
      outcome,
      resolveConsequence(decision, choice.id),
      'seeded outcomes replay identically',
    )
    assert.equal(outcome.consequenceHistory?.length, 1)
    assert.equal(outcome.missionHistory?.at(-1)?.missionId, missionId)
    const recorded = outcome.consequenceHistory![0]!
    assert.equal(recorded.choiceId, choice.id)
    assert.equal(
      recorded.artKey in COUCH_CONSEQUENCE_ART_IDS,
      !COUCH_CONSEQUENCE_ART_AWAITING_REDO.has(recorded.artKey),
      'only delivered, access-filtered ArtImages may be claimed as painted',
    )
    assert.equal(consequenceAftermath(outcome)?.artKey, recorded.artKey)
    assert.ok(outcome.worldFlags?.includes(recorded.flags[0]!))
    assert.equal(
      consequenceForRun({ ...outcome, phase: 'decision' }),
      null,
      'once-only story',
    )
    assert.equal(
      restoreVoyage(outcome)?.consequenceHistory?.[0]?.choiceId,
      choice.id,
    )
  }
}
assert.equal(CONSEQUENCE_ENDINGS.length, 3)
for (const ending of CONSEQUENCE_ENDINGS) {
  assert.ok('consequences/' + ending.id in COUCH_CONSEQUENCE_ART_IDS)
  const run = {
    ...startVoyage('vale', ['rue', 'vela', 'mox'], 20261101),
    phase: 'ending' as const,
    scene: 'The couch survives.',
    worldFlags: [...ending.requires_all],
  }
  const enhanced = applyConsequenceEpilogue(run)
  assert.equal(enhanced.consequenceEnding, 'consequences/' + ending.id)
  assert.ok(enhanced.scene.includes(ending.title))
  assert.equal(enhanced.ending, run.ending, 'main voyage ending is preserved')
}
assert.equal(
  Object.keys(COUCH_EXPRESSION_ART_IDS).length,
  44,
  '22 characters each have a unique defiant and vulnerable illustration',
)
assert.equal(
  Object.keys(COUCH_EXPRESSION_ART_IDS).filter((key) =>
    key.endsWith('-defiant'),
  ).length,
  22,
)
assert.equal(
  Object.keys(COUCH_EXPRESSION_ART_IDS).filter((key) =>
    key.endsWith('-vulnerable'),
  ).length,
  22,
)
assert.equal(
  new Set([
    ...Object.values(COUCH_ONBOARDING_ART_IDS),
    ...Object.values(COUCH_VOYAGE_ART_IDS),
    ...Object.values(COUCH_EXPRESSION_ART_IDS),
  ]).size,
  244,
  'previously mapped painting IDs stay distinct from character expressions',
)
assert.equal(
  Object.keys(COUCH_VOYAGE_ART_IDS).length,
  109,
  'finished runtime, venue and opening art is registered',
)
assert.equal(
  Object.keys(COUCH_VOYAGE_ART_IDS).filter((key) => key.startsWith('missions/'))
    .length,
  30,
)
assert.equal(
  Object.keys(COUCH_VOYAGE_ART_IDS).filter((key) => key.startsWith('venues/'))
    .length,
  20,
)
assert.equal(
  Object.keys(COUCH_VOYAGE_ART_IDS).filter((key) => key.startsWith('opening/'))
    .length,
  18,
)
assert.equal(
  new Set([
    ...Object.values(COUCH_ONBOARDING_ART_IDS),
    ...Object.values(COUCH_VOYAGE_ART_IDS),
  ]).size,
  200,
  'no two paintings overwrite the same ArtImage slot',
)
assert.equal(
  COUCH_ONBOARDING_ART_COUNT,
  91,
  'all painted onboarding images are linked',
)
assert.equal(
  new Set(Object.values(COUCH_ONBOARDING_ART_IDS)).size,
  COUCH_ONBOARDING_ART_COUNT,
  'each art slot points to its own completed ArtImage',
)
assert.equal(
  Object.keys(COUCH_ONBOARDING_ART_IDS).filter((key) =>
    key.startsWith('origins/'),
  ).length,
  6,
)
assert.equal(
  Object.keys(COUCH_ONBOARDING_ART_IDS).filter((key) =>
    /couchscope\/question-0[1-4]$/.test(key),
  ).length,
  4,
)
assert.equal(
  Object.keys(COUCH_ONBOARDING_ART_IDS).filter((key) =>
    key.includes('-answer-'),
  ).length,
  15,
  'twelve legacy question answers plus the trolley question’s three',
)
assert.equal(Object.keys(STAR_HR_VERDICTS).length, 12)
assert.ok(STAR_SIGNS.every((sign) => STAR_HR_VERDICTS[sign.id].length > 35))
assert.deepEqual(STAR_QUEST_CHAPTERS, [1, 4, 7])
assert.equal(new Set(STAR_SIGNS.map((s) => s.id)).size, 12)
assert.equal(new Set(STAR_SIGNS.map((s) => s.name)).size, 12)
assert.ok(STAR_SIGNS.some((s) => s.name === 'The Northern Sloth'))
assert.ok(STAR_SIGNS.some((s) => s.name === 'The Princess Mantic Shrimp'))
for (const sign of STAR_SIGNS) {
  assert.ok(sign.myth.length > 65)
  assert.ok(sign.omen.length > 30)
  assert.equal(sign.quests.length, 3)
  assert.equal(new Set(sign.quests.map((q) => q.id)).size, 3)
  assert.ok(
    sign.quests.every((q) => q.setup.length > 60 && q.ending.length > 24),
  )
}
const seen = new Map<string, ReturnType<typeof createStarAssessment>>()
for (let a = 0; a < 3; a++)
  for (let b = 0; b < 3; b++)
    for (let c = 0; c < 3; c++) {
      const answers = [a, b, c]
      const assessment = createStarAssessment(answers)!
      assert.ok(validStarAssessment(assessment))
      assert.equal(assessment.sign, calculateStarSign(answers).id)
      seen.set(assessment.sign, assessment)
    }
assert.equal(
  seen.size,
  12,
  'every sign is reachable with actual answer choices',
)
const legacySigns = new Set<string>()
for (let a = 0; a < 3; a++)
  for (let b = 0; b < 3; b++)
    for (let c = 0; c < 3; c++)
      for (let d = 0; d < 3; d++) {
        const legacy = createStarAssessment([a, b, c, d])!
        assert.ok(validStarAssessment(legacy), 'four-answer saves still load')
        legacySigns.add(legacy.sign)
      }
assert.equal(legacySigns.size, 12)
assert.equal(
  createStarAssessment([1, 2, 0, 1])!.sign,
  STAR_SIGNS[(1 + 6 + 0 + 7) % 12]!.id,
  'a saved four-answer voyage keeps the sign it was given',
)
for (const invalid of [
  [0, 1],
  [0, 0, 3],
  [0, 0, 0, 0, 0],
  [0, 0, 0, 3],
  [0, -1, 0, 0],
  [],
  null,
  '0000',
]) {
  assert.equal(createStarAssessment(invalid), null)
}
for (const sign of STAR_SIGNS) {
  const correct = seen.get(sign.id)!
  assert.equal(starSignFor(correct!.sign), sign)
  assert.equal(
    validStarAssessment({ ...correct, sign: 'cosmic-falsehood' }),
    false,
  )
  assert.equal(availableStarQuest(correct!, 0, []), null)
  assert.equal(availableStarQuest(correct!, 1, [])!.id, sign.quests[0]!.id)
  assert.equal(
    availableStarQuest(correct!, 3, ['star-quest:' + sign.quests[0]!.id]),
    null,
  )
  assert.equal(
    availableStarQuest(correct!, 4, ['star-quest:' + sign.quests[0]!.id])!.id,
    sign.quests[1]!.id,
  )
  assert.equal(
    availableStarQuest(
      correct!,
      7,
      sign.quests.slice(0, 2).map((q) => 'star-quest:' + q.id),
    )!.id,
    sign.quests[2]!.id,
  )
  assert.equal(
    availableStarQuest(
      correct!,
      9,
      sign.quests.map((q) => 'star-quest:' + q.id),
    ),
    null,
  )
  for (const other of STAR_SIGNS.filter((s) => s.id !== sign.id))
    assert.ok(!sign.quests.some((q) => other.quests.some((b) => b.id === q.id)))
}

assert.equal(CAPTAIN_ORIGINS.length, 6, 'six independent captain backgrounds')
assert.equal(new Set(CAPTAIN_ORIGINS.map((origin) => origin.id)).size, 6)
for (const origin of CAPTAIN_ORIGINS) {
  const voyage = startVoyage(
    'fluke',
    ['pell', 'mox', 'rue'],
    101,
    undefined,
    origin.id,
  )
  assert.equal(voyage.origin, origin.id)
  assert.ok(voyage.worldFlags?.includes('origin:' + origin.id))
  assert.ok(voyage.log[0]?.includes(origin.prologue))
  assert.deepEqual(restoreVoyage(JSON.parse(JSON.stringify(voyage))), voyage)
}
const mechanic = startVoyage(
  'fluke',
  ['pell', 'mox', 'rue'],
  101,
  undefined,
  'mechanic',
)
assert.equal(
  mechanic.shieldCharge,
  3,
  "the mechanic's origin has a playable bonus",
)
const courier = startVoyage(
  'fluke',
  ['pell', 'mox', 'rue'],
  101,
  undefined,
  'courier',
)
assert.equal(courier.supplies, 9, 'the courier gets extra supplies')
const brokenOrigin = { ...courier, origin: 'never-on-the-couch' }
assert.equal(
  restoreVoyage(brokenOrigin),
  null,
  'corrupted origin cannot enter a save',
)
const astrology = seen.get('princess-mantic-shrimp')!
assert.ok(astrology)
const initial = startVoyage('vale', ['pell', 'mox', 'rue'], 12045, astrology!)
assert.equal(initial.starAssessment?.sign, 'princess-mantic-shrimp')
assert.deepEqual(restoreVoyage(JSON.parse(JSON.stringify(initial))), initial)
const legacy = startVoyage('vale', ['pell', 'mox', 'rue'], 12045)
assert.equal(legacy.starAssessment, undefined)
assert.deepEqual(restoreVoyage(JSON.parse(JSON.stringify(legacy))), legacy)
assert.equal(episodeDecks(legacy).includes('constellation'), false)
assert.equal(availableStarQuest(undefined, 1, []), null)
const tampered = JSON.parse(JSON.stringify(initial))
tampered.starAssessment.sign = 'nonsense-celestial-sign'
assert.equal(
  restoreVoyage(tampered),
  null,
  'spoofed sign and mismatching answers are rejected',
)
assert.throws(() =>
  startVoyage('vale', ['pell', 'mox', 'rue'], 12045, {
    sign: 'invalid',
    answers: [0, 0, 0, 0],
  } as never),
)
let landing = arriveAtWorld(startWorldTravel(initial))
const mandatory = currentExpedition(landing).filter(
  (x) => x.priority === 'major',
)
assert.ok(mandatory.length > 0)
landing = dispatchEpisodeBatch(
  landing,
  mandatory.map((card, index) => ({
    encounterId: card.id,
    lead: ['captain', 'pell', 'mox', 'rue'][index]!,
  })),
)
let drawing = drawEpisodeDeck(landing, 'planet', 'ask')
drawing = drawEpisodeDeck(drawing, 'casino', 'document')
drawing = drawEpisodeDeck(drawing, 'serendipity', 'ask')
assert.equal(
  episodeDecksDone(drawing),
  false,
  'sign quest is required this episode',
)
assert.ok(episodeDecks(drawing).includes('constellation'))
assert.equal(
  episodeCard(drawing, 'constellation').id,
  starSignFor(astrology!.sign).quests[0]!.id,
)
assert.equal(
  drawEpisodeDeck(drawing, 'nemesis', 'ask'),
  drawing,
  'cannot skip ahead',
)
drawing = drawEpisodeDeck(drawing, 'constellation', 'document')
assert.ok(drawing.worldFlags!.includes('star-quest:shrimp-coronation'))
assert.ok(drawing.log.at(-1)!.includes('The Royal Prawn Uprising'))
assert.ok(episodeDecksDone(drawing))
assert.equal(
  drawEpisodeDeck(drawing, 'constellation', 'ask'),
  drawing,
  'no duplicate prizes',
)
assert.equal(
  availableStarQuest(drawing.starAssessment, 1, drawing.worldFlags ?? []),
  null,
)
assert.deepEqual(restoreVoyage(JSON.parse(JSON.stringify(drawing))), drawing)
assert.equal(
  episodeCard(landing, 'constellation').link.includes('Princess Mantic Shrimp'),
  true,
)

// The same episode and seed are deterministic, but a different sign gets a
// completely separate quest with zero access to the Shrimp's story.
const northern = seen.get('northern-sloth')!
const other = { ...landing, starAssessment: northern! }
assert.equal(episodeCard(other, 'constellation').id, 'sloth-vigil')
assert.equal(
  episodeCard(other, 'constellation').id,
  episodeCard(other, 'constellation').id,
)
assert.notEqual(
  episodeCard(other, 'constellation').id,
  episodeCard(landing, 'constellation').id,
)

const sign = starSignFor(astrology!.sign)
const allFlags = sign.quests.map((q) => 'star-quest:' + q.id)
const withEnding = episodeEndingCoda({
  ...drawing,
  phase: 'ending',
  ending: 'Homeward Bound',
  scene: 'And that was the episode.',
  worldFlags: [...(drawing.worldFlags ?? []), ...allFlags],
})
assert.match(withEnding.ending ?? '', /Princess Mantic Shrimp/)
assert.match(withEnding.scene, /CONSTELLATION FINALE/)
const partialEnding = episodeEndingCoda({
  ...drawing,
  phase: 'ending',
  scene: 'The story ends.',
})
assert.match(partialEnding.scene, /UNFINISHED STAR CHART/)
assert.equal(
  episodeEndingCoda(drawing),
  drawing,
  'never announce the ending before the finale',
)

// Captain selection lives in its own art-first component (t-045); read it
// with the page so selection markers stay checked wherever they render.
const page =
  readFileSync(
    new URL('../../pages/play/game-of-captains.vue', import.meta.url),
    'utf8',
  ) +
  readFileSync(
    new URL(
      '../../components/gameOfCaptains/captain-gallery.vue',
      import.meta.url,
    ),
    'utf8',
  )
const quiz = readFileSync(
  new URL(
    '../../components/gameOfCaptains/constellation-test.vue',
    import.meta.url,
  ),
  'utf8',
)
const deck = readFileSync(
  new URL('../../components/gameOfCaptains/daily-console.vue', import.meta.url),
  'utf8',
)
const store = readFileSync(
  new URL('../../stores/gameOfCaptainsStore.ts', import.meta.url),
  'utf8',
)
assert.ok(page.includes('data-testid="space-couch-title-screen"'))
assert.ok(page.includes('data-testid="space-couch-new-game"'))
assert.ok(page.includes('data-testid="space-couch-continue"'))
assert.ok(page.includes('data-testid="space-couch-main-settings"'))
assert.ok(page.includes('data-testid="space-couch-shared-settings"'))
assert.ok(page.includes('<PlaybookKitSettings :spec="SPACE_COUCH_KIT" />'))
assert.ok(
  !page.includes('store.setPreference('),
  'title settings must not update a second settings ledger',
)
assert.ok(
  store.includes(
    'localStorage.getItem(kitStorageKey(SPACE_COUCH_KIT_ID)) === null',
  ),
  'legacy migration only happens when no Kit save exists',
)
assert.ok(store.includes('legacyCouchSettings(JSON.parse(legacyText))'))
assert.ok(
  store.includes("largeText: kit.settings.textSize !== 'comfortable'"),
  'larger text must follow live Kit settings in the title and voyage',
)
assert.ok(
  store.includes("reducedMotion: kit.settings.motion === 'reduced'"),
  'the opening reel and UI must honor the same Kit motion choice',
)
assert.ok(page.includes(':reduced-motion="store.preferences.reducedMotion"'))
assert.ok(page.includes(':large-text="store.preferences.largeText"'))
assert.ok(
  !store.includes('localStorage.setItem(PREFERENCES_KEY'),
  'the legacy key is read-only and preserved',
)
assert.ok(page.includes('data-testid="space-couch-main-achievements"'))
assert.ok(page.includes("titlePanel === 'achievements'"))
assert.ok(
  page.includes('<GameAchievementStrip game="game-of-captains" />'),
  'the title menu displays live site achievements, not a second local ledger',
)
assert.ok(page.includes('data-testid="space-couch-main-log"'))
assert.ok(page.includes('data-testid="space-couch-export-backup"'))
assert.ok(page.includes('data-testid="space-couch-import-backup"'))
assert.ok(page.includes('data-testid="space-couch-backup-file"'))
assert.ok(page.includes('data-testid="space-couch-backup-confirm"'))
assert.ok(store.includes('await backupStager.read(file)'))
assert.ok(store.includes('mergeVoyageHistory('))
const backupHelper = readFileSync(
  new URL('../gameOfCaptains/voyageBackup.ts', import.meta.url),
  'utf8',
)
assert.ok(
  backupHelper.includes('return parseVoyageBackup(source)'),
  'validated backup parsing remains after the race-safe asynchronous file read',
)
assert.ok(
  store.includes('persistRestoredVoyage(') &&
    backupHelper.includes('if (original === null) storage.removeItem(key)') &&
    backupHelper.includes('else storage.setItem(key, original!)'),
  'a failed import restores both saved keys using their original values',
)
assert.ok(
  store.includes(': run.value'),
  'history-only imports preserve the current active voyage',
)
assert.ok(
  store.includes('imported.voyage ? nextRun : null') &&
    backupHelper.includes('if (voyage) writes.push('),
  'a history-only import cannot overwrite the active voyage key',
)
assert.ok(
  store.includes("const SAVE_KEY = 'game-of-captains-voyage-v1'"),
  'portable backups cannot rename the existing live voyage save key',
)
assert.ok(page.includes('data-testid="space-couch-completed-voyages"'))
assert.ok(page.includes('data-testid="space-couch-voyage-archive"'))
assert.ok(page.includes('data-testid="space-couch-voyage-dossier"'))
assert.ok(store.includes('archiveCompletedVoyage('))
assert.ok(store.includes('normalizeCompletedVoyages('))
assert.ok(store.includes('COMPLETED_VOYAGES_KEY'))
assert.ok(page.includes('data-testid="space-couch-backgrounds"'))
assert.ok(page.includes('data-testid="space-couch-background-next"'))

assert.ok(
  page.includes("  'captain',"),
  'new voyage starts at captain selection',
)
assert.ok(
  page.includes("selectionScreen.value = 'captain'"),
  'restart returns to captain',
)
assert.ok(
  page.includes('@next="selectionScreen = \'background\'"'),
  'captain advances to background',
)
assert.ok(
  page.includes('@click="selectionScreen = \'stars\'"'),
  'background advances to Couchscope',
)
assert.ok(
  page.includes('@back="selectionScreen = \'background\'"'),
  'Couchscope back returns to background',
)
assert.ok(
  page.includes("warpArt('origins/' + origin.id)"),
  'every origin reserves an art slot',
)
assert.ok(page.includes('cap-origin-art'), 'background is image-led')
assert.ok(
  page.includes('cap-origin-ready'),
  'detail text waits for image readiness',
)
assert.ok(
  page.includes('grid-template-columns: repeat(3, minmax(0, 1fr))'),
  'compact 3-column mobile statistics',
)
assert.ok(
  quiz.includes('scope-answer-art'),
  'Couchscope options reserve a painted art slot',
)
assert.ok(
  quiz.includes('currentQuestion.value.art'),
  'Couchscope art slots are question-specific',
)
assert.ok(
  quiz.includes("'couchscope/sign-' + sign.value.id"),
  'each constellation reveal reserves its own painted plate',
)
assert.ok(quiz.includes('space-couch-star-sign-art'))
assert.ok(
  quiz.includes('scope-option-ready'),
  'Couchscope detail text reveals after image',
)
assert.ok(STAR_QUESTIONS.every((q) => q.cue.startsWith('FORM HR-')))

assert.ok(page.includes("selectionScreen = 'captain'"))
assert.ok(page.includes("selectionScreen = 'stars'"))
assert.ok(page.includes("selectionScreen.value = 'crew'"))
assert.ok(page.includes('    selectedOrigin.value,'))
assert.ok(page.includes('class="cap-menu-journal"'))
assert.ok(page.includes('cap-layout--personnel'))
assert.ok(page.includes('cap-personnel-scroll'))
const crewBoard = readFileSync(
  new URL('../../components/gameOfCaptains/crew-board.vue', import.meta.url),
  'utf8',
)
assert.ok(page.includes('<SpaceCouchCrewBoard'))
assert.ok(crewBoard.includes('data-testid="space-couch-crew-roster"'))
assert.ok(
  crewBoard.includes('v-for="member in CREW"'),
  'all twelve officers share one screen',
)
assert.ok(
  crewBoard.includes('grid-template-rows: repeat(3, minmax(0, 1fr))'),
  'the twelve-officer grid is bounded, never a scrolling list',
)
assert.ok(
  crewBoard.includes("'space-couch-crew-seat-' + (seat + 1)"),
  'three visible seats fill as officers are appointed',
)
assert.ok(crewBoard.includes("'space-couch-crew-release-' + id"))
assert.ok(!page.includes('space-couch-crew-prev'), 'no paged roster')
assert.ok(page.includes('data-testid="space-couch-captain-dossier-tab"'))
assert.ok(page.includes('data-testid="space-couch-crew-dossier-tab"'))
assert.ok(page.includes("tab === 'history'"))
assert.ok(page.includes("crewDossierTab === 'route'"))
assert.ok(page.includes('overflow: hidden;'))
assert.equal(CREW.length, 12, 'one twelve-officer roster screen')
assert.equal(new Set(CREW.map((member) => member.id)).size, 12)
for (const role of ['captain', 'crew'] as const) {
  assert.ok(
    // The chosen captain's gallery card is the hero (bound :data-testid).
    page.includes('data-testid="space-couch-' + role + '-hero"') ||
      page.includes("'space-couch-" + role + "-hero'"),
    role + ' selection keeps a full-size character portrait',
  )
  assert.ok(
    page.includes('data-testid="space-couch-' + role + '-stats"'),
    role + ' statistics must remain visible outside of the dossier tabs',
  )
}
assert.ok(page.includes('cap-personnel-hero-image'))
assert.ok(page.includes('cap-personnel-hero-fallback'))
assert.ok(
  page.includes('grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr)'),
)
assert.ok(
  page.includes('grid-template-columns: minmax(0, 0.45fr) minmax(0, 0.55fr)'),
)
assert.ok(page.includes('grid-template-rows: repeat(6, minmax(0, 1fr))'))
assert.ok(page.includes('cap-layout--stars'))
assert.ok(page.includes("selectionScreen === 'stars'"))
assert.ok(page.includes('SpaceCouchConstellationTest'))
assert.ok(page.includes('confirmStarAssessment'))
assert.ok(page.includes('beginWithStarSign'))
assert.ok(page.includes('cap-layout--stars'))
for (const marker of [
  'space-couch-star-question',
  'space-couch-star-reveal',
  'space-couch-star-retake',
  'space-couch-star-accept',
]) {
  assert.ok(quiz.includes(marker), marker)
}
assert.ok(quiz.includes("emit('confirm', assessment)"))
assert.ok(quiz.includes('warpArt(currentQuestion.value.art)'))
assert.ok(quiz.includes('scope-question-art'))
assert.ok(quiz.includes('space-couch-star-return-background'))
assert.ok(quiz.includes('max-height: 560px'))
for (const [question, subject] of [
  [STAR_QUESTIONS[0]!, 'protesting crescent moon'],
  [STAR_QUESTIONS[1]!, 'cake trolley'],
  [STAR_QUESTIONS[2]!, 'lost-and-found'],
] as const) {
  const drawing = readFileSync(
    new URL('../../public' + question.fallback, import.meta.url),
    'utf8',
  )
  assert.ok(drawing.includes('<svg'))
  assert.ok(drawing.includes(subject), 'distinct authored drawing ' + subject)
}
const openingComponent = readFileSync(
  new URL('../../components/gameOfCaptains/opening-reel.vue', import.meta.url),
  'utf8',
)
assert.ok(page.includes('data-testid="space-couch-watch-opening"'))
assert.ok(
  page.includes(
    "import SpaceCouchOpeningReel from '~/components/gameOfCaptains/opening-reel.vue'",
  ),
)
assert.ok(page.includes('<SpaceCouchOpeningReel'))
assert.ok(page.includes("titlePanel === 'opening'"))
assert.ok(page.includes('@start="startFromOpening"'))
assert.ok(page.includes("titlePanel.value = 'home'"))
assert.ok(openingComponent.includes('data-testid="space-couch-opening-reel"'))
assert.ok(openingComponent.includes('@keydown.left.prevent="previous"'))
assert.ok(openingComponent.includes('@keydown.right.prevent="next"'))
assert.ok(openingComponent.includes('@keydown.esc="emit(\'close\')"'))
assert.ok(openingComponent.includes('failed.value[frame.value.key] = true'))
assert.ok(openingComponent.includes("if (atEnd.value) emit('start')"))
assert.ok(openingComponent.includes('(prefers-reduced-motion: reduce)'))
const artEndpoint =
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
assert.ok(
  artEndpoint.includes('buildArtImageWhere(access)'),
  'private art must obey viewer access',
)
assert.ok(artEndpoint.includes('Object.values(PAINTED_ART_IDS)'))
assert.ok(artEndpoint.includes('...COUCH_VOYAGE_ART_IDS'))
assert.ok(artEndpoint.includes('...COUCH_EXPRESSION_ART_IDS'))
assert.ok(artEndpoint.includes('...COUCH_CONSEQUENCE_ART_IDS'))
assert.ok(page.includes('store.decideConsequence(choice.id)'))
assert.ok(page.includes('space-couch-authored-consequence'))
assert.ok(page.includes('space-couch-consequence-receipt'))
assert.ok(page.includes('paintedVoyageImage(latestConsequence.value.artKey)'))
assert.ok(store.includes('applyConsequenceEpilogue('))
assert.ok(page.includes('captainDossierPortrait'))
assert.ok(page.includes('crewDossierPortrait'))
assert.ok(page.includes('crewVoyagePortrait(member.id)'))
assert.ok(
  page.includes("store.onboardingArt['portraits/v2/' + key + '-' + mood]"),
)
assert.ok(page.includes('pocketRoomPainting(run.value.pocketRoom)'))
assert.ok(page.includes('cap-pocket-room-art'))
assert.ok(
  !page.includes('cap-expression-tabs'),
  'selection dossiers must not expose portrait mood toggles',
)
assert.ok(
  !page.includes('Claim your cushion'),
  'captain selection opens straight into the roster, no heading block',
)
assert.ok(page.includes('voyageStageArt(run.value, paintedVoyageImage)'))
assert.ok(page.includes('onPaintedImageError'))
assert.ok(
  artEndpoint.includes('select: { id: true, imagePath: true, path: true }'),
)
assert.ok(
  page.includes('store.loadOnboardingArt()'),
  'the art manifest loads when the game mounts',
)
assert.ok(page.includes("store.onboardingArt['origins/' + origin.id]"))
assert.ok(
  quiz.includes("'-answer-' +") &&
    quiz.includes('String.fromCharCode(97 + optionIndex)'),
  'each answer reads its own painted plate key',
)
assert.ok(
  quiz.includes('onAnswerArtError'),
  'image failures must not hide text forever',
)
const origins = readFileSync(
  new URL('../../utils/gameOfCaptains/captainOrigins.ts', import.meta.url),
  'utf8',
)
assert.ok(origins.includes('Displaced Diplomat'))
assert.ok(store.includes('PREFERENCES_KEY'))
assert.ok(store.includes('origin?: CaptainOriginId'))
assert.ok(deck.includes('YOUR STAR SIGN QUEST'))
assert.ok(store.includes('assessment?: StarAssessment'))
console.log(
  'Space Couch 12 constellations, 3-question test, 36 sign quests, save and finale contract verified',
)

// Silas 2026-11-12: "whatever horoscope i get, there is no original art."
// Every constellation the Couchscope can reveal, the trolley question and its
// three answers, and the three Act I opening calls point at a DONE
// COUCHSCOPE-AND-OPENING-ROUND-1 ArtImage instead of the drawn couch.
for (const sign of STAR_SIGNS)
  assert.ok(
    'couchscope/sign-' + sign.id in COUCH_ONBOARDING_ART_IDS,
    sign.id + ' has a painted reveal plate',
  )
for (const question of STAR_QUESTIONS) {
  assert.ok(question.art in COUCH_ONBOARDING_ART_IDS, question.art)
  for (const letter of ['a', 'b', 'c'])
    assert.ok(
      question.art + '-answer-' + letter in COUCH_ONBOARDING_ART_IDS,
      question.art + ' answer ' + letter,
    )
}
for (const mission of ['refugees', 'archive', 'bar'])
  assert.ok(
    'missions/' + mission in COUCH_VOYAGE_ART_IDS,
    mission + ' has a red-couch mission card',
  )

const voyageBeforeEnding = startVoyage('vale', ['rue', 'vela', 'mox'], 20261119)
assert.deepEqual(
  archiveCompletedVoyage([], voyageBeforeEnding, 1000),
  [],
  'ongoing voyages must never enter the completed archive',
)
const finishedVoyage = {
  ...voyageBeforeEnding,
  phase: 'ending' as const,
  ending: 'THE LAST SHIP HOME',
  scene: 'A hard-earned return to the red couch.',
  day: 12,
  log: ['The distress call came from afar.', 'The crew arrived home.'],
  missionHistory: [
    {
      chapter: 1,
      missionId: 'refugees',
      system: 'Distant orbit',
      policy: 'aid' as const,
      result: 'success' as const,
    },
  ],
  redshirtFallen: [
    {
      id: 'rs-001',
      chapter: 1,
      encounterId: 'a-refugee-station',
      missionId: 'refugees',
    },
  ],
  consequenceHistory: [
    {
      episodeId: 'warp-a1-weight-of-a-name',
      missionId: 'bar',
      chapter: 1,
      choiceId: 'protect-sanctuary',
      succeeded: true,
      artKey: 'consequences/warp-a1-weight-of-a-name-protect-sanctuary-success',
      callback: 'The bar remembers.',
      flags: ['sanctuary_charter_preserved'],
    },
  ],
}
const firstArchive = archiveCompletedVoyage([], finishedVoyage, 20261119)
assert.equal(firstArchive.length, 1)
assert.equal(firstArchive[0]?.ending, 'THE LAST SHIP HOME')
assert.equal(firstArchive[0]?.captain, 'vale')
assert.deepEqual(firstArchive[0]?.crew, ['rue', 'vela', 'mox'])
assert.equal(firstArchive[0]?.choices[0]?.policy, 'aid')
assert.equal(firstArchive[0]?.choices[0]?.result, 'success')
assert.equal(firstArchive[0]?.choices[1]?.policy, 'protect-sanctuary')
assert.equal(firstArchive[0]?.choices[1]?.result, 'success')
assert.equal(firstArchive[0]?.losses[0]?.id, 'rs-001')
assert.deepEqual(firstArchive[0]?.log, finishedVoyage.log)
assert.equal(
  archiveCompletedVoyage(firstArchive, finishedVoyage, 20261120),
  firstArchive,
  'replaying persistence must not produce duplicate voyage pages',
)
const alternateEndingPath = {
  ...finishedVoyage,
  missionHistory: [
    { ...finishedVoyage.missionHistory[0]!, policy: 'observe' as const },
  ],
}
const alternateArchive = archiveCompletedVoyage(
  firstArchive,
  alternateEndingPath,
  20261121,
)
assert.equal(alternateArchive.length, 2)
assert.equal(alternateArchive[1]?.id, firstArchive[0]?.id)
assert.match(alternateArchive[0]!.id, /:replay-1$/)
assert.equal(
  archiveCompletedVoyage(alternateArchive, alternateEndingPath, 20261122),
  alternateArchive,
  'saving the same alternate ending never adds another dossier',
)
const thirdPath = {
  ...finishedVoyage,
  log: [...finishedVoyage.log, 'The crew chose another route.'],
}
const thirdArchive = archiveCompletedVoyage(
  alternateArchive,
  thirdPath,
  20261123,
)
assert.equal(thirdArchive.length, 3)
assert.match(thirdArchive[0]!.id, /:replay-2$/)
assert.deepEqual(
  normalizeCompletedVoyages(JSON.parse(JSON.stringify(firstArchive))),
  firstArchive,
  'the versioned archive survives serialization and browser reloads',
)
assert.deepEqual(
  normalizeCompletedVoyages([{}, null, firstArchive[0], firstArchive[0]]),
  firstArchive,
  'bad and duplicate records must not damage valid voyage history',
)
const fullArchive = Array.from(
  { length: 42 },
  (_, index) =>
    archiveCompletedVoyage(
      [],
      { ...finishedVoyage, seed: index + 1 },
      20261119 + index,
    )[0]!,
)
assert.equal(
  normalizeCompletedVoyages(fullArchive).length,
  42,
  'completed run pages are not evicted when the player finishes more voyages',
)
const moreVoyages = archiveCompletedVoyage(
  fullArchive,
  { ...finishedVoyage, seed: 999 },
  20261201,
)
assert.equal(moreVoyages.length, 43)
assert.equal(moreVoyages[0]?.id, '999:vale:THE LAST SHIP HOME')
assert.equal(
  moreVoyages.at(-1)?.id,
  fullArchive.at(-1)?.id,
  'a new voyage never silently removes an earlier completed report',
)
assert.deepEqual(legacyCouchSettings(null), {})
assert.deepEqual(legacyCouchSettings('invalid'), {})
assert.deepEqual(legacyCouchSettings([]), {})
assert.deepEqual(legacyCouchSettings({}), {})
assert.deepEqual(legacyCouchSettings({ largeText: true }), {
  textSize: 'large',
})
assert.deepEqual(legacyCouchSettings({ reducedMotion: true }), {
  motion: 'reduced',
})
assert.deepEqual(
  legacyCouchSettings({ largeText: true, reducedMotion: true }),
  { textSize: 'large', motion: 'reduced' },
)
assert.deepEqual(
  legacyCouchSettings({ largeText: 'true', reducedMotion: 1 }),
  {},
  'malformed legacy settings never enable features unexpectedly',
)
const exportedBackup = createVoyageBackup(
  voyageBeforeEnding,
  firstArchive,
  new Date('2026-11-19T20:00:00Z'),
)
const importedBackup = parseVoyageBackup(exportedBackup)
assert.equal(importedBackup.kind, VOYAGE_BACKUP_KIND)
assert.equal(importedBackup.exportedAt, '2026-11-19T20:00:00.000Z')
assert.deepEqual(importedBackup.voyage, restoreVoyage(voyageBeforeEnding))
assert.deepEqual(importedBackup.completedVoyages, firstArchive)
assert.ok(!exportedBackup.includes('alienGuide'))
assert.ok(!exportedBackup.includes('authenticatedUserId'))
assert.ok(!exportedBackup.includes('achievements'))
assert.deepEqual(
  parseVoyageBackup(createVoyageBackup(null, firstArchive)).completedVoyages,
  firstArchive,
)
assert.equal(parseVoyageBackup(createVoyageBackup(null, [])).voyage, null)
assert.throws(() => parseVoyageBackup('not-json'), /valid JSON/)
assert.throws(
  () => parseVoyageBackup(JSON.stringify({ ...importedBackup, version: 2 })),
  /Unsupported Space Couch backup format/,
)
assert.throws(
  () => parseVoyageBackup(JSON.stringify({ ...importedBackup, voyage: {} })),
  /invalid or incompatible/,
)
assert.throws(
  () =>
    parseVoyageBackup(
      JSON.stringify({
        ...importedBackup,
        completedVoyages: [...firstArchive, firstArchive[0]],
      }),
    ),
  /invalid or duplicated/,
)
assert.deepEqual(
  mergeVoyageHistory(firstArchive, firstArchive),
  firstArchive,
  'an imported backup never duplicates existing finished voyages',
)
const mergedBackupHistory = mergeVoyageHistory(firstArchive, moreVoyages)
assert.equal(
  mergedBackupHistory.length,
  moreVoyages.length + 1,
  'restoring a second device keeps unique voyages from both devices',
)
assert.ok(mergedBackupHistory.some((entry) => entry.id === firstArchive[0]?.id))
assert.ok(mergedBackupHistory.some((entry) => entry.id === moreVoyages[0]?.id))

// t-045: captain selection is art first. Every captain has a tall painted
// portrait on disk, the gallery leads with it, and the old 55px circle
// thumbnails are gone.
{
  const gallery = readFileSync(
    new URL(
      '../../components/gameOfCaptains/captain-gallery.vue',
      import.meta.url,
    ),
    'utf8',
  )
  const art = readFileSync(
    new URL('../gameOfCaptains/captainSelectionArt.ts', import.meta.url),
    'utf8',
  )
  for (const captain of CAPTAINS) {
    const file = new URL(
      `../../public/game-of-captains/portraits/v3/captain-${captain.id}.webp`,
      import.meta.url,
    )
    const bytes = readFileSync(file)
    assert.equal(bytes.subarray(0, 4).toString('latin1'), 'RIFF', captain.id)
    assert.equal(bytes.subarray(8, 12).toString('latin1'), 'WEBP', captain.id)
    assert.ok(bytes.length > 20_000, `${captain.id} painting is a real render`)
    assert.ok(art.includes(`captain-${captain.id}.webp`), captain.id)
  }
  assert.doesNotMatch(art, /artImageId: 0\b/, 'every painting is traceable')
  assert.ok(gallery.includes('role="radiogroup"'))
  assert.ok(gallery.includes('class="scg-card-art"'))
  assert.ok(gallery.includes('scroll-snap-type: x mandatory'))
  assert.ok(gallery.includes('flex-grow: 4.2'))
  assert.ok(gallery.includes("emit('next')"))
  assert.ok(
    !page.includes(':data-portrait-key="\'captain-\' + captain.id"'),
    'no circle thumbnails',
  )
  assert.ok(page.includes('<SpaceCouchCaptainGallery'))
}

// Live 1440 walkthrough (2026-11-22 PT): the Kit bar leaves the Space Couch
// toolbar ~75-320px, so it is its own container and sheds items instead of
// spilling under the pane icons; meter fills never run past their bar.
{
  assert.ok(page.includes('container: cap-toolbar / inline-size;'))
  assert.ok(page.includes('@container cap-toolbar (max-width: 200px)'))
  assert.ok(page.includes('class="cap-menu-glyph" aria-hidden="true"'))
  assert.ok(page.includes('aria-label="Menu"'))
  const shell = readFileSync(
    new URL(
      '../../components/playbook-kit/playbook-kit-shell.vue',
      import.meta.url,
    ),
    'utf8',
  )
  assert.ok(shell.includes('Math.min(1, Math.max(0, share))'))
}

// Live 390px walkthrough: the swipeable cast row clipped names and roles
// because the section head and recruit button took its height.
{
  const consoleVue = readFileSync(
    new URL(
      '../../components/gameOfCaptains/daily-console.vue',
      import.meta.url,
    ),
    'utf8',
  )
  assert.ok(
    consoleVue.includes(
      'grid-template-rows: minmax(11rem, 35%) minmax(0, 1fr);',
    ),
  )
  // Console art pass: full-bleed episode painting, glass panels, painted
  // officer cards, and the placed officer's portrait inside each quest slot.
  assert.ok(consoleVue.includes('class="daily-stage-art" aria-hidden="true"'))
  assert.ok(consoleVue.includes('class="daily-slot-face"'))
  assert.ok(consoleVue.includes('function actorImage(id: string)'))
  assert.ok(consoleVue.includes('backdrop-filter: blur(14px) saturate(1.25);'))
  assert.ok(consoleVue.includes('height: clamp(8rem, 14cqi, 11.5rem);'))
  assert.ok(consoleVue.includes('flex: 1 0 auto;'))
  assert.ok(consoleVue.includes('.daily-cast .daily-section-head {'))
}

// t-008: all eight couch/bubble continuity plates are curated keepers, linked
// and the ship-prep step shows three of them.
{
  const shipKeys = Object.keys(COUCH_ONBOARDING_ART_IDS).filter((key) =>
    key.startsWith('ship/'),
  )
  assert.equal(shipKeys.length, 8)
  assert.ok(page.includes("paintedVoyageImage('ship/shield-observation')"))
  assert.ok(page.includes("paintedVoyageImage('ship/shield-storm')"))
  assert.ok(page.includes("infirmary: 'ship/shield-medical'"))
}

// t-011: with no Kit pane open, a gamepad plays the game itself: the D-pad
// or stick moves focus between stage controls, A presses the focused one,
// and gamepad focus always draws a visible ring.
{
  const shell = readFileSync(
    new URL(
      '../../components/playbook-kit/playbook-kit-shell.vue',
      import.meta.url,
    ),
    'utf8',
  )
  assert.ok(shell.includes('ref="stageEl"'))
  assert.ok(shell.includes('function runStage(command: ConsoleCommand)'))
  assert.ok(shell.includes('else runStage(command)'))
  assert.ok(shell.includes("'pk-gamepad': device === 'gamepad'"))
  assert.ok(shell.includes('.pk-gamepad [data-pk-stage] :focus'))
}
