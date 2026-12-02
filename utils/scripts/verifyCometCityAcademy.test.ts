import {
  PERSONAL_QUESTS,
  PERSONAL_DAYS,
  personalQuestEvent,
  personalOutcomeArtKey,
  validPersonalHistory,
  personalStanding,
  personalFinale,
  type PersonalMemory,
} from '../cometAcademy/personalQuests'
import assert from 'node:assert/strict'
import {
  identityContextSlots,
  identityContextReceipt,
} from '../cometAcademy/identityContextArt'
import {
  PATROL_ART_RECEIPTS,
  PATROL_OUTCOME_ART_RECEIPTS,
  patrolArtReceipt,
  patrolOutcomeArtKey,
  patrolOutcomeArtReceipt,
} from '../cometAcademy/patrolArtReceipts'
import { PROM_ART_PROMPTS } from '../cometAcademy/artPrompts'
import {
  RELATIONSHIP_ART_RECEIPTS,
  relationshipArtReceipt,
  socialChoiceArtKey,
  triadChoiceArtKey,
} from '../cometAcademy/relationshipArtReceipts'
import {
  IDENTITY_VISUAL_SIGNATURES,
  visualSignatureFor,
} from '../cometAcademy/identityVisualSignatures'
import { CAST_LOOKS, TEAM_LOOKS } from '../cometAcademy/castLooks'
import { promArt } from '../cometAcademy/artManifest'
import {
  REJECTED_IDENTITY_ART,
  isRejectedIdentityArt,
} from '../cometAcademy/artQuality'
import {
  comicIntroArt,
  comicIntroFor,
} from '../cometAcademy/comicIntroductions'
import {
  PROM_ENDINGS,
  PROM_ENDING_ROUTES,
  SIMULATION_ENDINGS,
  ENDING_STAND_INS,
  academyStageArt,
  endingArtKey,
  endingArtwork,
  slugify,
  identityArtKey,
  identityArtCandidateKeys,
  identityArtwork,
  identityDisplayArtKey,
  reviewedIdentityArtwork,
  returnSceneArtKey,
  studentArtKey,
  villainArtKey,
} from '../cometAcademy/artSlots'
import { LATE_INCIDENTS } from '../cometAcademy/lateIncidents'
import { RETURN_VISITS } from '../cometAcademy/returnVisits'
import {
  ENDING_ART_RECEIPTS,
  LOCATION_ART_RECEIPTS,
  endingArtReceipt,
  locationArtReceipt,
} from '../cometAcademy/locationArtReceipts'
import { LATE_LOCATIONS, lateLocationFor } from '../cometAcademy/lateLocations'
import {
  CITY_SITES,
  projectCitySites,
  projectedCityRoads,
} from '../cometAcademy/cityMap'
import {
  DISTRICT_ENCOUNTERS,
  districtEncounterFor,
} from '../cometAcademy/districtEncounters'
import { REAL_NIGHT_CASES, realNightCase } from '../cometAcademy/nightCases'
import { FINAL_NIGHT_MISSIONS } from '../cometAcademy/finalNightCases'
import { nightCaseMorning } from '../cometAcademy/earlyNightMornings'
import {
  EXPANDED_MISSIONS,
  FIRST_WAVE_MISSIONS,
  expandedMissionFor,
} from '../cometAcademy/expandedNightCases'
import {
  PATROL_ZONES,
  PATROL_SECRETS,
  patrolSceneFor,
  PATROL_SCENE_COUNT,
} from '../cometAcademy/nightPatrols'
import {
  SOCIAL_CAST,
  SOCIAL_VIGNETTES,
  SOCIAL_DAYS,
  TRIAD_ARCS,
  compatibilityFor,
  socialProfile,
  newSocialState,
  socialChoices,
  applySocialChoice,
  socialMissionBonus,
  socialFinaleText,
  validSocialState,
} from '../cometAcademy/relationships'
import {
  beginPlayerEvolution,
  canEvolve,
  evolutionEncounter,
  evolutionNightModifier,
  isValidPlayerEvolution,
  recordPlayerValues,
  resolveEvolution,
} from '../cometAcademy/protagonistEvolution'
import {
  campaignOpponent,
  antagonistBeat,
  opponentPressure,
  antagonistFinale,
} from '../cometAcademy/opponents'
import {
  ACCOMPLICE_VIGNETTES,
  CAMPAIGN_ANCHORS,
  CAMPAIGN_VILLAINS,
  BETRAYER_CANDIDATES,
  BETRAYER_VIGNETTES,
  PROM_FINALE,
  campaignVillain,
  campaignBetrayer,
  campaignPlotEvent,
} from '../cometAcademy/campaign'
import {
  IDENTITY_ARCS,
  CHARACTER_ROSTER,
  fieldFor,
  identityFor,
  identityStoryFor,
} from '../cometAcademy/identityArcs'
import {
  GUEST_IDENTITIES,
  TESS_CREW_SOURCE,
} from '../cometAcademy/guestIdentities'
import {
  POWER_ORIGINS,
  POWER_AFFINITIES,
  POWER_VOWS,
  SIGNATURE_POWERS,
  STATS,
  finaleFor,
  migrateSignatureId,
  signatureFor,
} from '../cometAcademy/specialPowers'
import {
  PERSONAL_ARCS,
  PERSONAL_CHAPTER_DAYS,
  personalEncounter,
  personalArcFor,
  personalCounterpart,
  personalStoryPartner,
  personalEnding,
  personalOutcomeArt,
  personalOutcomeModifier,
  isValidPersonalHistory,
} from '../cometAcademy/identitySerial'
import {
  openingRouteFor,
  openingRouteDays,
  routeStanding,
  isVowMemory,
  routeEpilogue,
} from '../cometAcademy/openingRoutes'
import {
  missionReaction,
  missionRoute,
  missionRouteRoster,
} from '../cometAcademy/missionTeams'
import { existsSync, readFileSync } from 'node:fs'
import {
  POWERS,
  STUDENTS,
  RECRUIT_INTROS,
  INCIDENTS,
  NIGHT_DECK,
  FULL_NIGHT_DECK,
  COMPLETE_NIGHT_DECK,
  incidentDeck,
  ENCOUNTERS,
  assignTeam,
  assignPlayerCase,
  selectMissionApproach,
  missionSecretFor,
  chooseNightPatrol,
  patrolOptionsFor,
  planThirdNight,
  nightPatrolBeat,
  openingNightFriend,
  knownContacts,
  startingContacts,
  recruitableContact,
  recruitContact,
  callEmergencyVolunteer,
  emergencyContact,
  dispatchChance,
  dispatchModifier,
  chooseEncounter,
  encounterFor,
  finishAcademy,
  incidentsFor,
  nextSchoolDay,
  resolveDispatch,
  socialize,
  socialContextFor,
  academyTriadOffers,
  negotiateTriad,
  restoreAcademy,
  startAcademy,
  startFullAcademy,
  studentAvailable,
  tendInfirmary,
  type AcademyRun,
  type DispatchReport,
  type StudentId,
  visitCitySite,
} from '../cometAcademy/rules'

assert.equal(CITY_SITES.length, 24)
assert.equal(new Set(CITY_SITES.map((site) => site.id)).size, 24)
assert.equal(
  new Set(
    CITY_SITES.filter((site) => site.encounterIndex !== undefined).map(
      (site) => site.encounterIndex,
    ),
  ).size,
  7,
)
assert.equal(Object.keys(DISTRICT_ENCOUNTERS).length, 17)
assert.ok(CITY_SITES.filter((site) => site.district === 'academy').length >= 3)
assert.ok(CITY_SITES.filter((site) => site.district === 'city').length >= 3)
assert.equal(
  CITY_SITES.filter((site) => site.district === 'academy').length,
  12,
)
assert.equal(CITY_SITES.filter((site) => site.district === 'city').length, 12)
assert.equal(projectCitySites('campus').length, 13)
assert.equal(projectCitySites('town').length, 14)
assert.ok(projectCitySites('town').some((site) => site.id === 'academy-roof'))
assert.ok(projectCitySites('campus').some((site) => site.id === 'transit-gate'))
for (const view of ['campus', 'town'] as const) {
  const nodes = projectCitySites(view)
  assert.ok(
    nodes.every(
      (node) =>
        node.left >= 0 && node.left <= 100 && node.top >= 0 && node.top <= 100,
    ),
  )
  const roads = projectedCityRoads(view)
  assert.ok(
    roads.every((edge) =>
      [edge.x1, edge.x2, edge.y1, edge.y2].every(Number.isFinite),
    ),
  )
  assert.equal(
    new Set(roads.map((edge) => edge.id)).size,
    roads.length,
    `Every projected road must have a unique ID in ${view}`,
  )
}
for (const node of CITY_SITES) {
  assert.equal(
    new Set(node.neighbors).size,
    node.neighbors.length,
    `Every neighbor must be unique: ${node.id}`,
  )
  assert.ok(!node.neighbors.includes(node.id), `No self-road: ${node.id}`)
  for (const neighbor of node.neighbors)
    assert.ok(
      CITY_SITES.find((item) => item.id === neighbor)?.neighbors.includes(
        node.id,
      ),
      `The geographic graph must be reciprocal: ${node.id} => ${neighbor}`,
    )
}

const projectedIds = new Set(
  (['campus', 'town'] as const).flatMap((view) =>
    projectCitySites(view).map((site) => site.id),
  ),
)
assert.equal(projectedIds.size, 24, 'Every landmark is reachable on a map')
const connected = new Set<string>([CITY_SITES[0]!.id])
const queue = [CITY_SITES[0]!.id]
for (let i = 0; i < queue.length; i++) {
  const current = CITY_SITES.find((site) => site.id === queue[i])!
  for (const neighbor of current.neighbors)
    if (!connected.has(neighbor)) {
      connected.add(neighbor)
      queue.push(neighbor)
    }
}
assert.equal(
  connected.size,
  24,
  'All locations form one connected street graph',
)
assert.equal(
  new Set(Object.values(DISTRICT_ENCOUNTERS).map((entry) => entry.title)).size,
  17,
)
const districtOptionIds = new Set<string>()
for (const site of CITY_SITES) {
  assert.ok(site.teaser.length > 20)
  if (site.encounterIndex !== undefined) continue
  const story = districtEncounterFor(site.id)
  assert.ok(story, `Missing story for ${site.id}`)
  assert.equal(story.options.length, 2)
  assert.ok(story.scene.length > 100)
  for (const option of story.options) {
    assert.ok(option.text.length > 100)
    assert.ok(option.label.length > 10)
    assert.ok(!districtOptionIds.has(option.id))
    districtOptionIds.add(option.id)
    assert.ok(option.trust !== 0)
  }
}
assert.equal(districtOptionIds.size, 34)
assert.equal(districtEncounterFor('academy-roof'), undefined)

const campusChoiceRun = chooseEncounter(
  visitCitySite(startAcademy('kinetic', 31), 'student-commons'),
  'student-commons-help',
)
assert.equal(campusChoiceRun.phase, 'dispatch')
assert.equal(campusChoiceRun.academyStanding, 2)
assert.equal(campusChoiceRun.cityStanding, 0)
assert.deepEqual(campusChoiceRun.visitedSites, ['student-commons'])
const cityChoiceRun = chooseEncounter(
  visitCitySite(startAcademy('kinetic', 31), 'civic-hospital'),
  'civic-hospital-exploit',
)
assert.equal(cityChoiceRun.academyStanding, 0)
assert.equal(cityChoiceRun.cityStanding, -2)
assert.equal(
  chooseEncounter(
    visitCitySite(startAcademy('kinetic', 31), 'civic-hospital'),
    'unknown',
  ).phase,
  'campus',
  'Unknown encounter options cannot alter state',
)
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(cityChoiceRun))),
  cityChoiceRun,
)
assert.equal(restoreAcademy({ ...cityChoiceRun, cityStanding: NaN }), null)
assert.equal(restoreAcademy({ ...cityChoiceRun, academyStanding: 1.5 }), null)

// Goodwill should never make public rescue outcomes worse, and its
// benefits must change real seeded results, not merely UI copy.
const gradeRank = { failed: 0, partial: 1, pass: 2, honors: 3 }
let goodwillChangedGrade = false
for (let seed = 1; seed <= 36; seed++) {
  const base = {
    ...startAcademy('kinetic', seed),
    day: 3,
    phase: 'dispatch' as const,
  }
  const target = incidentsFor(base).find(
    (incident) => incident.allegiance === 'hero',
  )
  if (!target) continue
  const assigned = assignTeam(base, target.id, ['mina'])
  const positive = resolveDispatch({
    ...assigned,
    cityStanding: 4,
    academyStanding: 4,
  })
  const negative = resolveDispatch({
    ...assigned,
    cityStanding: -4,
    academyStanding: -4,
  })
  const goodGrade = positive.reports.find(
    (report) => report.caseId === target.id,
  )!.grade
  const badGrade = negative.reports.find(
    (report) => report.caseId === target.id,
  )!.grade
  assert.ok(gradeRank[goodGrade] >= gradeRank[badGrade])
  if (gradeRank[goodGrade] > gradeRank[badGrade]) goodwillChangedGrade = true
}
assert.ok(goodwillChangedGrade)

const fromRoot = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
assert.deepEqual(
  POWER_ORIGINS.map((origin) => origin.id),
  ['accident', 'mutant', 'tech', 'magic', 'alien', 'psychic'],
)
assert.deepEqual(
  POWER_AFFINITIES.map((affinity) => affinity.id),
  [
    'fire',
    'air',
    'earth',
    'water',
    'discipline',
    'genius',
    'birthright',
    'social',
  ],
)
assert.equal(POWER_VOWS.length, 3)
assert.equal(SIGNATURE_POWERS.length, 48)
assert.equal(IDENTITY_ARCS.length, 48)
assert.equal(CHARACTER_ROSTER.length, 49)
assert.equal(
  new Set(CHARACTER_ROSTER.map((person) => person.realName)).size,
  49,
)
assert.equal(
  new Set(CHARACTER_ROSTER.map((person) => person.backstory)).size,
  49,
)
assert.equal(GUEST_IDENTITIES[0].realName, 'Zuzu')
assert.equal(GUEST_IDENTITIES[0].hero.alias, 'Zuzu, Koala Assassin')
assert.equal(GUEST_IDENTITIES[0].source, 'Zuzu world')
assert.equal(GUEST_IDENTITIES[0].student.alias, 'Zuzu, Koala Assassin')
assert.equal(GUEST_IDENTITIES[0].villain.alias, 'Zuzu, Koala Assassin')
assert.equal(
  CHARACTER_ROSTER.filter((person) => person.realName === 'Zuzu').length,
  1,
)
for (const [signature, realName, alias] of [
  ['tech-genius', 'Lionel Marsh', 'Dr. Frog'],
  ['magic-earth', 'Mavis Mayhew', 'Granny Mayhem'],
  ['alien-discipline', 'Zuzu', 'Zuzu, Koala Assassin'],
] as const) {
  const persona = identityFor(signature)
  assert.equal(persona.realName, realName)
  assert.equal(persona.hero.alias, alias)
  assert.equal(persona.student.alias, alias)
  assert.equal(persona.villain.alias, alias)
  assert.ok(persona.quests.protagonist.length > 100)
  assert.ok(persona.quests.antagonist.length > 100)
  assert.ok(persona.quests.partner.length > 100)
  assert.ok(persona.hero.method !== persona.villain.method)
  const paintings = (['student', 'hero', 'villain'] as const).map(
    (role) => PROM_ART_PROMPTS[`identities/${signature}/${role}`],
  )
  assert.ok(paintings.every((prompt) => prompt && prompt.length > 200))
  assert.equal(new Set(paintings).size, 3)
  const signatureLook = CAST_LOOKS[signature]!.look.split(' ')
    .slice(1, 7)
    .join(' ')
  assert.ok(paintings[0]!.toLowerCase().includes(signatureLook.toLowerCase()))
  assert.ok(paintings[1]!.toLowerCase().includes(signatureLook.toLowerCase()))
  if (signature !== 'tech-genius')
    assert.ok(paintings[2]!.toLowerCase().includes(signatureLook.toLowerCase()))
}
for (const [signature, historicalField] of [
  ['tech-genius', 'technopathy'],
  ['magic-earth', 'empathy'],
  ['alien-discipline', 'kinetic'],
] as const) {
  assert.equal(
    fieldFor(signature),
    historicalField,
    `old ${signature} save must retain its combat field`,
  )
  const oldSave = startFullAcademy(historicalField, 481, signature, 'shelter')
  assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(oldSave))), oldSave)
  const oldSelection = { ...oldSave, incidentDeckVersion: 2 as const }
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(oldSelection))))
}
assert.ok(identityFor('tech-genius').student.conflict.includes('human'))
assert.ok(identityFor('tech-genius').hero.method.includes('human'))
assert.ok(identityFor('tech-genius').villain.method.includes('humanoid frog'))
assert.ok(
  PROM_ART_PROMPTS['identities/tech-genius/villain']?.includes('humanoid frog'),
)
assert.ok(
  PROM_ART_PROMPTS['identities/tech-genius/student']?.includes(
    'still entirely human',
  ),
)

assert.equal(GUEST_IDENTITIES[1].realName, TESS_CREW_SOURCE.name)
assert.equal(GUEST_IDENTITIES[1].pronouns, TESS_CREW_SOURCE.pronouns)
assert.equal(GUEST_IDENTITIES[1].source, 'Space Couch')
for (const person of CHARACTER_ROSTER) {
  assert.ok(person.backstory.length > 60)
  assert.ok(person.realName.length > 2)
  if (IDENTITY_ARCS.some((arc) => arc.signature === person.signature)) {
    assert.equal(person.student.alias, person.hero.alias)
    assert.equal(person.hero.alias, person.villain.alias)
  } else {
    // Cross-project guest designs still keep their existing independent canon.
    assert.notEqual(person.student.alias, person.hero.alias)
    assert.notEqual(person.hero.alias, person.villain.alias)
  }
  assert.notEqual(person.hero.method, person.villain.method)
  for (const viewpoint of ['protagonist', 'antagonist'] as const)
    for (const allegiance of ['hero', 'villain'] as const) {
      const lens = identityStoryFor(person, viewpoint, allegiance, [
        'sidekick',
        'partner',
        'romance',
      ])
      assert.equal(lens.person, person.realName)
      assert.equal(lens.backstory, person.backstory)
      assert.equal(lens.bondScenes.length, 3)
      assert.ok(lens.setup.length > 28)
      assert.ok(lens.decision.length > 40)
      assert.equal(lens.alias, person[allegiance].alias)
      assert.deepEqual(
        identityStoryFor(person, viewpoint, allegiance).bondScenes,
        [],
      )
    }
  assert.notEqual(
    identityStoryFor(person, 'protagonist', 'hero').setup,
    identityStoryFor(person, 'protagonist', 'villain').setup,
  )
  assert.notEqual(
    identityStoryFor(person, 'antagonist', 'hero').setup,
    identityStoryFor(person, 'antagonist', 'villain').setup,
  )
}
for (const seed of [1, 7, 24, 999]) {
  const sample = startAcademy('kinetic', seed)
  const deck = Array.from(
    { length: 7 },
    (_, index) => encounterFor({ ...sample, day: index + 1 }).title,
  )
  assert.equal(new Set(deck).size, 7, 'new runs get unique first-week scenes')
  assert.ok(deck.includes('The Stray Blade Arrives'))
  assert.ok(deck.includes('A Visitor from the Stars'))
}
assert.equal(ENCOUNTERS.length, 7)
assert.equal(Object.keys(REAL_NIGHT_CASES).length, NIGHT_DECK.length)
for (const incident of NIGHT_DECK) {
  const realCase = realNightCase(incident.id)
  assert.ok(realCase, `Missing real-night branch for ${incident.id}`)
  assert.ok(realCase.briefing.length > 80)
  assert.ok(
    realCase.refused.length > 90,
    `Missing authored refusal for ${incident.id}`,
  )
  for (const grade of ['honors', 'pass', 'partial', 'failed'] as const)
    assert.ok(realCase.consequences[grade].length > 90)
  assert.equal(new Set(Object.values(realCase.consequences)).size, 4)
}
for (const seed of [1, 15, 900]) {
  let realRun: AcademyRun = {
    ...startAcademy('kinetic', seed),
    day: 3,
    phase: 'dispatch' as const,
  }
  for (const [index, incident] of incidentsFor(realRun).entries())
    realRun = assignTeam(realRun, incident.id, index === 0 ? ['mina'] : ['sol'])
  const finished = resolveDispatch(realRun)
  assert.equal(finished.phase, 'debrief')
  assert.ok(
    finished.reports.every((report) =>
      Object.values(realNightCase(report.caseId)!.consequences).includes(
        report.text,
      ),
    ),
  )
}
for (const visitorAlignment of ['ally', 'opponent'] as const) {
  let run = startAcademy(
    fieldFor('accident-fire'),
    24,
    'accident-fire',
    'shelter',
  )
  for (let day = 1; day <= 7; day++) {
    const [first] = incidentsFor(run)
    run = visitCitySite(run, CITY_SITES[day - 1]!.id)
    assert.equal(run.phase, 'campus')
    const visit = encounterFor(run)
    const option =
      visit.options.find((entry) =>
        visitorAlignment === 'ally'
          ? ['shelter-zuzu', 'help-tess'].includes(entry.id)
          : ['contract-zuzu', 'sell-tess'].includes(entry.id),
      ) ?? visit.options[0]!
    run = chooseEncounter(run, option.id)
    assert.equal(run.phase, 'dispatch')
    run = assignTeam(run, first!.id, ['mina'])
    run = resolveDispatch(run)
    assert.equal(run.phase, 'debrief')
    run = nextSchoolDay(run)
  }
  const finale = finishAcademy(run, 'protect')
  assert.ok(finale.scene.includes('Zuzu remembers'))
  assert.ok(finale.scene.includes('Tess Helio'))
  assert.ok(finale.scene.includes('Dez Okafor'))
  assert.ok(
    finale.scene.includes(
      visitorAlignment === 'ally' ? 'Koala Assassin' : 'Shogun Null',
    ),
  )
  assert.ok(
    finale.scene.includes(
      visitorAlignment === 'ally' ? 'Starwake' : 'Void Cartographer',
    ),
  )
}
const legacyOrder = startAcademy('kinetic', 14)
assert.equal(
  encounterFor({
    ...legacyOrder,
    flowVersion: undefined,
    encounterDeckVersion: undefined,
  }).title,
  'A Promise on the Roof',
  'pre-migration saves retain their scheduled campus scene',
)
assert.deepEqual(
  IDENTITY_ARCS.map((identity) => identity.signature).sort(),
  SIGNATURE_POWERS.map((power) => power.id).sort(),
)
for (const state of ['student', 'hero', 'villain'] as const) {
  assert.equal(
    new Set(IDENTITY_ARCS.map((identity) => identity[state].alias)).size,
    48,
    `All ${state} names must identify distinct people`,
  )
}
assert.equal(new Set(SIGNATURE_POWERS.map((p) => p.id)).size, 48)
assert.equal(signatureFor('accident', 'fire').name, 'Pilot Light')
assert.equal(identityFor('accident-fire').hero.alias, 'Backdraft')
const statTotal = (stats: Record<string, number>) =>
  Object.values(stats).reduce((sum, value) => sum + value, 0)
const heroFoci = new Set<string>()
const villainFoci = new Set<string>()
let divergentFocus = 0
for (const origin of POWER_ORIGINS)
  for (const affinity of POWER_AFFINITIES) {
    const skill = signatureFor(origin.id, affinity.id)
    assert.equal(skill.id, `${origin.id}-${affinity.id}`)
    const identity = identityFor(skill.id)
    for (const role of ['student', 'hero', 'villain'] as const) {
      const persona = identity[role]
      assert.ok(persona.focus.length > 2)
      for (const stat of STATS) {
        const value = persona.stats[stat.id]
        assert.ok(Number.isInteger(value) && value >= 1 && value <= 5)
      }
      const total = statTotal(persona.stats)
      if (role === 'student') assert.ok(total >= 12 && total <= 16)
      else assert.ok(total >= 18 && total <= 23)
    }
    assert.notDeepEqual(
      identity.hero.stats,
      identity.villain.stats,
      `${skill.id} hero and villain must play differently`,
    )
    heroFoci.add(identity.hero.focus)
    villainFoci.add(identity.villain.focus)
    if (identity.hero.focus !== identity.villain.focus) divergentFocus++
    assert.ok(identity.pronouns.includes('/'))
    assert.ok(skill.prom.length > 30)
    assert.equal(identity.student.alias, identity.hero.alias)
    assert.equal(identity.hero.alias, identity.villain.alias)
    assert.notEqual(identity.hero.method, identity.villain.method)
    assert.ok(identity.student.conflict.length > 16)
    assert.ok(identity.quests.partner.length > 16)
    assert.ok(identity.quests.protagonist.length > 16)
    assert.ok(identity.quests.antagonist.length > 16)
    for (const vow of POWER_VOWS)
      assert.ok(
        finaleFor(skill, identity.realName, identity.villain.alias, vow.id)
          .length > 80,
      )
    const run = startAcademy(fieldFor(skill.id), 99, skill.id, 'shelter')
    assert.equal(run.signature, skill.id)
    assert.equal(run.vow, 'shelter')
    assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(run))), run)
    const heroicPreview = finishAcademy({ ...run, phase: 'finale' }, 'protect')
    const villainousPreview = finishAcademy(
      { ...run, phase: 'finale' },
      'command',
    )
    assert.ok(heroicPreview.scene.includes(identity.hero.alias))
    assert.ok(villainousPreview.scene.includes(identity.villain.alias))
    assert.ok(heroicPreview.scene.includes('not yet earned'))
    assert.ok(villainousPreview.scene.includes('not yet inevitable'))
    assert.ok(!heroicPreview.scene.includes('..'))
  }
assert.ok(heroFoci.size >= 10, 'heroes span many play styles')
assert.ok(villainFoci.size >= 10, 'villains span many play styles')
assert.ok(
  divergentFocus >= 36,
  'most villains abandon the hero toolkit rather than reskinning it',
)
assert.equal(migrateSignatureId('impact-fire'), 'accident-fire')
assert.equal(migrateSignatureId('veil-shadow'), 'psychic-social')
assert.equal(migrateSignatureId('accident-fire'), 'accident-fire')
assert.equal(migrateSignatureId('nonsense'), undefined)
assert.equal(
  new Set(
    ['impact', 'arc', 'veil', 'step', 'weave', 'beacon'].flatMap((form) =>
      [
        'fire',
        'ice',
        'storm',
        'stone',
        'light',
        'shadow',
        'bloom',
        'gravity',
      ].map((element) => migrateSignatureId(`${form}-${element}`)),
    ),
  ).size,
  48,
  'every pre-redesign signature maps to a distinct new person',
)
const legacySave = {
  ...startAcademy('kinetic', 7),
  signature: 'impact-fire',
  vow: 'shelter',
}
const migratedSave = restoreAcademy(JSON.parse(JSON.stringify(legacySave)))
assert.equal(migratedSave?.signature, 'accident-fire')
assert.equal(migratedSave?.power, fieldFor('accident-fire'))
assert.equal(
  restoreAcademy({ ...legacySave, signature: 'impact-nothing' }),
  null,
)
assert.equal(
  startAcademy('kinetic', 99).signature,
  undefined,
  'legacy saves remain valid',
)
assert.throws(() => startAcademy('spatial', 99, 'impact-fire' as never))
assert.throws(() =>
  startAcademy(
    STATS.find((stat) => stat.field !== fieldFor('accident-fire'))!.field,
    99,
    'accident-fire',
  ),
)
assert.equal(POWERS.length, 6)
assert.equal(STUDENTS.length, 16)
assert.equal(INCIDENTS.length, 6)

for (const power of POWERS) {
  for (const seed of [1, 5, 10, 888, 2026]) {
    let run = startAcademy(power.id, seed)
    for (let day = 1; day <= 7; day++) {
      assert.equal(run.phase, 'map')
      const place = CITY_SITES[day - 1]!
      assert.equal(visitCitySite(run, 'unknown' as never), run)
      run = visitCitySite(run, place.id)
      assert.equal(run.phase, 'campus')
      assert.equal(
        encounterFor(run).title,
        ENCOUNTERS[place.encounterIndex!]!.title,
      )
      assert.equal(visitCitySite(run, place.id), run)
      const choice = encounterFor(run).options[day % 2]!
      run = chooseEncounter(run, choice.id)
      assert.equal(run.phase, 'dispatch')
      assert.ok(run.visitedSites?.includes(place.id))
      const [a, b] = incidentsFor(run)
      assert.ok(a && b && a.id !== b.id)
      run = assignTeam(run, a.id, ['mina', 'sol'])
      const rejected = assignTeam(run, b.id, ['sol'])
      assert.equal(rejected, run, 'one volunteer cannot work two cases')
      run = assignTeam(run, b.id, ['imani', 'ash', 'nix'])
      assert.equal(run.assignments.length, 2)
      assert.deepEqual(
        assignTeam(run, b.id, ['kit', 'kit']),
        run,
        'no duplicate roster slots',
      )
      const immutable = JSON.stringify(run)
      const another = resolveDispatch(run)
      assert.equal(
        JSON.stringify(run),
        immutable,
        'resolve must not mutate the caller',
      )
      assert.equal(another.reports.length, 2)
      assert.equal(another.phase, 'debrief')
      assert.ok(
        another.reports.every((r) =>
          ['honors', 'pass', 'partial', 'failed'].includes(r.grade),
        ),
      )
      run = another
      assert.equal(run.phase, 'debrief')
      const saved = JSON.parse(JSON.stringify(run)) as unknown
      assert.deepEqual(restoreAcademy(saved), run, 'save data remains valid')
      run = nextSchoolDay(run)
    }
    assert.equal(run.phase, 'finale')
    for (const choice of ['protect', 'command'] as const) {
      const ended = finishAcademy(run, choice)
      assert.equal(ended.phase, 'ending')
      assert.ok(ended.ending && ended.scene.length > 25)
      assert.ok(ended.log.some((line) => line.startsWith('Finale:')))
    }
    assert.equal(startAcademy(power.id, seed).seed, seed)
  }
}
const fallback = assignTeam(startAcademy('kinetic', 2), 'unlisted', [
  'mina' as StudentId,
])
assert.equal(fallback.assignments.length, 0)
assert.equal(resolveDispatch(startAcademy('kinetic', 2)).phase, 'map')
assert.equal(restoreAcademy({}), null)
assert.equal(restoreAcademy({ version: 999 }), null)
const migrated = startAcademy('kinetic', 99)
const legacy = {
  ...migrated,
  flowVersion: undefined,
  visitedSites: undefined,
  phase: 'dispatch' as const,
}
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(legacy))),
  JSON.parse(JSON.stringify(legacy)),
)
assert.equal(
  resolveDispatch(assignTeam(legacy, incidentsFor(legacy)[0]!.id, ['mina']))
    .phase,
  'campus',
)
assert.equal(restoreAcademy({ ...migrated, selectedSite: 'bad-site' }), null)
assert.equal(restoreAcademy({ ...migrated, visitedSites: ['bad-site'] }), null)

// The original first-week construction stays seven-day for existing saved runs.
// New sessions take a deterministic, mandatory thirty-day route.
// Public identity choices are earned, optional and tied to the person's own
// three unique personas. Every canonical signature can take any earned future.
const novice = beginPlayerEvolution()
assert.equal(novice.form, 'student')
assert.ok(!canEvolve(novice, 'hero', 'accident-fire'))
assert.ok(!canEvolve(novice, 'villain', 'accident-fire'))
const protective = recordPlayerValues(
  recordPlayerValues(novice, { influence: 1, danger: 0 }),
  { influence: 2, danger: -1 },
)
const coercive = recordPlayerValues(
  recordPlayerValues(novice, { influence: -1, danger: 2 }),
  { influence: -2, danger: 1 },
)
assert.equal(protective.protect, 2)
assert.equal(coercive.exploit, 2)
assert.deepEqual(beginPlayerEvolution(), novice)
assert.equal(resolveEvolution(novice, 'evolve-hero', 16, 'accident-fire'), null)
assert.equal(
  resolveEvolution(novice, 'evolve-villain', 16, 'accident-fire'),
  null,
)
assert.equal(
  resolveEvolution(protective, 'evolve-hero', 15, 'accident-fire'),
  null,
)
assert.equal(
  resolveEvolution(protective, 'fabricated', 16, 'accident-fire'),
  null,
)
assert.equal(evolutionNightModifier(undefined, 'hero'), 0)
assert.equal(evolutionNightModifier(protective, 'hero'), 0)
const allForms = new Set<string>()
for (const identity of IDENTITY_ARCS) {
  const token = identity.signature
  const heroEvent = evolutionEncounter(token, protective, 16)
  assert.ok(heroEvent.scene.includes(identity.realName))
  assert.ok(heroEvent.scene.includes(identity.hero.method))
  assert.ok(heroEvent.options.some((o) => o.id === 'evolve-hero'))
  assert.ok(!heroEvent.options.some((o) => o.id === 'evolve-villain'))
  const hero = resolveEvolution(protective, 'evolve-hero', 16, token)!
  assert.equal(hero.form, 'hero')
  assert.ok(heroEvent.options[0]!.text.includes(identity.heroDecision))
  assert.equal(resolveEvolution(hero, 'evolve-hero', 16, token), null)
  assert.equal(evolutionNightModifier(hero, 'hero'), 2)
  assert.equal(evolutionNightModifier(hero, 'villain'), -1)
  const villainEvent = evolutionEncounter(token, coercive, 16)
  assert.ok(villainEvent.options.some((o) => o.id === 'evolve-villain'))
  assert.ok(villainEvent.options.some((o) => o.id === 'evolve-student'))
  const villain = resolveEvolution(coercive, 'evolve-villain', 16, token)!
  assert.equal(villain.form, 'villain')
  assert.equal(evolutionNightModifier(villain, 'villain'), 2)
  assert.equal(evolutionNightModifier(villain, 'hero'), -1)
  const independent = resolveEvolution(protective, 'evolve-student', 16, token)!
  assert.equal(independent.form, 'student')
  assert.ok(isValidPlayerEvolution(independent, token))
  const earnedBoth = { ...hero, exploit: 3 }
  const reversal = resolveEvolution(earnedBoth, 'evolve-villain', 23, token)!
  assert.equal(reversal.form, 'villain')
  assert.equal(reversal.milestones.length, 2)
  assert.ok(
    evolutionEncounter(token, reversal, 23).scene.includes(
      identity.villainDecision,
    ),
  )
  assert.ok(isValidPlayerEvolution(reversal, token))
  assert.ok(!isValidPlayerEvolution({ ...reversal, form: 'hero' }, token))
  allForms.add(identity.hero.alias)
  allForms.add(identity.villain.alias)
}
assert.equal(IDENTITY_ARCS.length, 48)
assert.equal(allForms.size, 48, 'A role evolution never creates a new identity')

const personalEvolutionLeads = [
  'accident-fire',
  'accident-air',
  'accident-earth',
  'accident-water',
  'accident-discipline',
  'accident-genius',
] as const
const personalEvolutionScenes = new Set<string>()
const personalEvolutionOutcomes = new Set<string>()
for (const signature of personalEvolutionLeads) {
  for (const form of ['student', 'hero', 'villain'] as const) {
    for (const day of [16, 23] as const) {
      const before = { ...beginPlayerEvolution(form), protect: 2, exploit: 2 }
      const event = evolutionEncounter(signature, before, day)
      const other = evolutionEncounter('alien-fire', before, day)
      assert.ok(event.scene.includes(identityFor(signature).realName))
      assert.notEqual(event.scene, other.scene)
      personalEvolutionScenes.add(event.scene)
      for (const choice of event.options) {
        const baseChoice = other.options.find(
          (option) => option.id === choice.id,
        )!
        assert.equal(choice.influence, baseChoice.influence)
        assert.equal(choice.danger, baseChoice.danger)
        assert.ok(choice.text.length > baseChoice.text.length / 2)
        const next = resolveEvolution(before, choice.id, day, signature)!
        assert.ok(next)
        assert.ok(isValidPlayerEvolution(next, signature, form))
        assert.equal(next.milestones.length, 1)
        assert.equal(resolveEvolution(next, choice.id, day, signature), null)
        personalEvolutionOutcomes.add(choice.text)
      }
      assert.deepEqual(before, {
        ...beginPlayerEvolution(form),
        protect: 2,
        exploit: 2,
      })
    }
  }
}
assert.equal(personalEvolutionScenes.size, 36)
assert.equal(personalEvolutionOutcomes.size, 30)

// An earned New Game Plus mantle is not a new promotion. Both milestone
// encounters must allow keeping it without re-earning its original threshold.
for (const identity of IDENTITY_ARCS) {
  const signature = identity.signature
  for (const initial of ['hero', 'villain'] as const) {
    const opposite = initial === 'hero' ? 'villain' : 'hero'
    let state = beginPlayerEvolution(initial)
    for (const day of [16, 23] as const) {
      const choices = evolutionEncounter(signature, state, day).options
      assert.ok(
        choices.some(
          (choice) =>
            choice.id === 'evolve-student' &&
            choice.label === 'Keep my current identity',
        ),
      )
      assert.ok(!choices.some((choice) => choice.id === 'evolve-' + initial))
      assert.ok(!choices.some((choice) => choice.id === 'evolve-' + opposite))
      assert.equal(
        resolveEvolution(state, 'evolve-' + opposite, day, signature),
        null,
      )
      const independent = resolveEvolution(
        state,
        'evolve-independent',
        day,
        signature,
      )!
      assert.equal(independent.form, 'student')
      assert.ok(isValidPlayerEvolution(independent, signature, initial))
      state = resolveEvolution(state, 'evolve-student', day, signature)!
      assert.equal(state.form, initial)
      assert.ok(isValidPlayerEvolution(state, signature, initial))
      assert.equal(evolutionNightModifier(state, initial), 2)
      assert.equal(
        resolveEvolution(state, 'evolve-student', day, signature),
        null,
      )
      assert.ok(
        !isValidPlayerEvolution(
          {
            ...state,
            form: opposite,
            milestones: state.milestones.map((event) =>
              event.day === day ? { ...event, form: opposite } : event,
            ),
          },
          signature,
          initial,
        ),
      )
    }
    assert.ok(
      isValidPlayerEvolution(
        {
          ...beginPlayerEvolution(initial),
          form: 'student',
          milestones: [{ day: 16, form: 'student' }],
        },
        signature,
        initial,
      ),
      'Historical New Game Plus student milestones remain valid',
    )
    assert.equal(
      resolveEvolution(
        { ...beginPlayerEvolution(initial), protect: 2, exploit: 2 },
        'evolve-' + opposite,
        16,
        signature,
      )?.form,
      opposite,
    )
  }
}
assert.deepEqual(
  evolutionEncounter(undefined, novice, 16).options.map((o) => o.id),
  ['evolve-student'],
)
assert.equal(resolveEvolution(protective, 'evolve-hero', 16), null)
assert.ok(
  !isValidPlayerEvolution({ ...protective, exploit: -3 }, 'accident-fire'),
)
assert.ok(
  !isValidPlayerEvolution(
    { ...protective, milestones: [{ day: 17, form: 'hero' }] },
    'accident-fire',
  ),
)

const evolveSeed = startFullAcademy(
  fieldFor('accident-fire'),
  816,
  'accident-fire',
)
const earnedSeed = {
  ...evolveSeed,
  day: 16,
  phase: 'campus' as const,
  playerEvolution: protective,
}
const promotionScene = encounterFor(earnedSeed)
assert.ok(promotionScene.scene.includes(CAMPAIGN_ANCHORS[15]!))
assert.ok(promotionScene.options.some((o) => o.id === 'evolve-hero'))
const promoted = chooseEncounter(earnedSeed, 'evolve-hero')
assert.equal(promoted.phase, 'dispatch')
assert.equal(promoted.playerEvolution?.form, 'hero')
assert.equal(promoted.playerEvolution?.milestones[0]?.day, 16)
assert.ok(promoted.scene.includes(identityFor('accident-fire').hero.alias))
assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(promoted))), promoted)
assert.deepEqual(chooseEncounter(earnedSeed, 'evolve-villain'), earnedSeed)
const reckoning = {
  ...promoted,
  day: 23,
  phase: 'campus' as const,
  playerEvolution: { ...promoted.playerEvolution!, exploit: 3 },
}
const changed = chooseEncounter(reckoning, 'evolve-villain')
assert.equal(changed.playerEvolution?.form, 'villain')
assert.equal(changed.playerEvolution?.milestones.length, 2)
const lastDay = { ...changed, day: 30, phase: 'finale' as const }
const end = finishAcademy(lastDay, 'share')
assert.ok(end.scene.includes(identityFor('accident-fire').villain.alias))
assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(end))), end)
const oldThirty = { ...evolveSeed, playerEvolution: undefined }
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(oldThirty))),
  JSON.parse(JSON.stringify(oldThirty)),
)
assert.equal(
  restoreAcademy({
    ...promoted,
    playerEvolution: { ...protective, form: 'hero' },
  }),
  null,
)
assert.equal(
  restoreAcademy({
    ...promoted,
    playerEvolution: {
      ...promoted.playerEvolution!,
      milestones: [{ day: 23, form: 'hero' }],
    },
  }),
  null,
)

assert.equal(
  restoreAcademy({
    ...promoted,
    playerEvolution: { ...promoted.playerEvolution!, protect: 0 },
  }),
  null,
)
assert.equal(
  restoreAcademy({
    ...changed,
    playerEvolution: { ...changed.playerEvolution!, exploit: 0 },
  }),
  null,
)
// Nine adult classmates and six adult city recruits have their own conflicts,
// boundaries and consent. Eight are romanceable; faculty never are.
// A social scene uses one daytime action; it is never a free map overlay.
assert.equal(SOCIAL_CAST.length, 15)
assert.equal(new Set(SOCIAL_CAST.map((person) => person.id)).size, 15)
assert.equal(new Set(SOCIAL_CAST.map((person) => person.dilemma)).size, 15)
assert.equal(new Set(SOCIAL_CAST.map((person) => person.help)).size, 15)
assert.equal(SOCIAL_CAST.filter((person) => person.romanceable).length, 8)
assert.equal(
  SOCIAL_CAST.filter((person) => person.kind === 'classmate').length,
  9,
)
assert.equal(SOCIAL_DAYS.length, 18)
assert.ok(!SOCIAL_DAYS.includes(20 as never))
assert.ok(!SOCIAL_DAYS.includes(24 as never))
assert.ok(!SOCIAL_DAYS.includes(16 as never))
assert.ok(SOCIAL_CAST.every((p) => p.boundary && p.duty && p.privateMoment))
const blankSocial = newSocialState()
assert.ok(validSocialState(blankSocial, 2))
assert.deepEqual(socialChoices(blankSocial, 'mina', 20), [])
assert.deepEqual(
  socialChoices(blankSocial, 'mina', 2, { unavailable: true }),
  [],
)
assert.ok(!socialChoices(blankSocial, 'mina', 2).some((c) => c.id === 'invite'))
assert.equal(applySocialChoice(blankSocial, 'mina', 2, 'date'), null)
assert.equal(socialMissionBonus(undefined, ['mina']), 0)
assert.equal(
  socialFinaleText(
    undefined,
    Object.fromEntries(STUDENTS.map((s) => [s.id, s.name])) as Record<
      StudentId,
      string
    >,
  ),
  '',
)
let socialRun: AcademyRun = { ...startFullAcademy('kinetic', 101), day: 2 }
const firstMeet = socialize(socialRun, 'nix', 'listen')
assert.equal(firstMeet.phase, 'dispatch')
assert.equal(firstMeet.relationships?.connections.nix?.trust, 1)
assert.ok(firstMeet.scene.includes('Nix'))
assert.deepEqual(socialize(firstMeet, 'nix', 'help'), firstMeet)
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(firstMeet))),
  firstMeet,
)
socialRun = { ...firstMeet, day: 3, phase: 'map' }
socialRun = socialize(socialRun, 'nix', 'help')
assert.equal(socialRun.relationships?.connections.nix?.trust, 3)
assert.equal(socialRun.relationships?.connections.nix?.helped, true)
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(socialRun))),
  socialRun,
)
socialRun = { ...socialRun, day: 4, phase: 'map' }
socialRun = socialize(socialRun, 'nix', 'invite')
assert.equal(socialRun.relationships?.connections.nix?.courtingDay, 4)
assert.equal(socialRun.relationships?.romance, undefined)
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(socialRun))),
  socialRun,
)
socialRun = { ...socialRun, day: 5, phase: 'map' }
socialRun = socialize(socialRun, 'nix', 'date')
assert.equal(socialRun.relationships?.romance, 'nix')
assert.equal(socialRun.relationships?.connections.nix?.romance, true)
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(socialRun))),
  socialRun,
)
socialRun = { ...socialRun, day: 6, phase: 'map' }
socialRun = socialize(socialRun, 'nix', 'partner')
assert.equal(socialRun.relationships?.partner, 'nix')
socialRun = { ...socialRun, day: 7, phase: 'map' }
socialRun = socialize(socialRun, 'nix', 'sidekick')
assert.equal(socialRun.relationships?.sidekick, 'nix')
assert.equal(socialMissionBonus(socialRun.relationships!, ['nix']), 2)
assert.equal(socialMissionBonus(socialRun.relationships!, ['mina']), 0)
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(socialRun))),
  socialRun,
)
const finaleSocial = finishAcademy(
  { ...socialRun, day: 30, phase: 'finale' },
  'protect',
)
assert.ok(finaleSocial.scene.includes('Nix Venn coordinates the rescue line'))
assert.ok(finaleSocial.scene.includes('Nix Venn meets you after the alarms'))
assert.ok(finaleSocial.scene.includes('your sidekick'))
for (const status of ['active', 'isolated', 'reconciled'] as const) {
  const bondedFinale: AcademyRun = {
    ...socialRun,
    day: 30,
    phase: 'finale',
    betrayal: { day: 20, person: 'nix', status },
  }
  const before = JSON.stringify(bondedFinale.relationships)
  const scene = finishAcademy(bondedFinale, 'protect').scene
  assert.equal(
    scene.includes('Nix Venn coordinates the rescue line'),
    status === 'reconciled',
  )
  assert.equal(
    scene.includes('Nix Venn meets you after the alarms'),
    status === 'reconciled',
  )
  assert.equal(
    scene.includes('Nix Venn carries the agreed signal'),
    status === 'reconciled',
  )
  assert.equal(
    scene.includes('Your former commitments cannot resume'),
    status !== 'reconciled',
  )
  assert.equal(JSON.stringify(bondedFinale.relationships), before)
}
const leaving = socialize(
  { ...socialRun, day: 9, phase: 'map' },
  'nix',
  'release',
)
assert.equal(leaving.relationships?.partner, undefined)
assert.equal(leaving.relationships?.sidekick, undefined)
assert.equal(leaving.relationships?.romance, undefined)
assert.equal(leaving.relationships?.connections.nix?.romance, false)
assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(leaving))), leaving)
// No unearned partner, automatic romance, double social day, or forced courtship.
const noBond = {
  ...startFullAcademy('kinetic', 100),
  day: 3,
  phase: 'map' as const,
}
assert.deepEqual(socialize(noBond, 'mina', 'partner'), noBond)
assert.deepEqual(socialize(noBond, 'mina', 'invite'), noBond)
assert.deepEqual(socialize({ ...noBond, day: 20 }, 'mina', 'listen'), {
  ...noBond,
  day: 20,
})
assert.deepEqual(socialize({ ...noBond, day: 29 }, 'mina', 'listen'), {
  ...noBond,
  day: 29,
})
const unavailableSocial = { ...noBond, day: 21, injuries: { mina: 23 } }
assert.deepEqual(
  socialize(unavailableSocial, 'mina', 'listen'),
  unavailableSocial,
)
const separatedSocial = {
  ...noBond,
  day: 21,
  betrayal: {
    day: 20 as const,
    person: 'mina' as const,
    status: 'isolated' as const,
  },
}
assert.deepEqual(socialize(separatedSocial, 'mina', 'listen'), separatedSocial)
const deniedMina = {
  ...socialRun,
  day: 10,
  phase: 'map' as const,
  relationships: {
    ...socialRun.relationships!,
    partner: undefined,
    sidekick: undefined,
    romance: undefined,
    connections: { mina: { trust: 3, helped: true, romance: false } },
    days: [2, 3],
  },
  playerEvolution: {
    ...socialRun.playerEvolution!,
    form: 'villain' as const,
    protect: 0,
    exploit: 2,
    milestones: [{ day: 16 as const, form: 'villain' as const }],
  },
}
assert.ok(
  !socialChoices(deniedMina.relationships, 'mina', 10, {
    form: 'villain',
  }).some((c) => c.id === 'invite'),
)
assert.ok(
  !socialChoices(deniedMina.relationships, 'sol', 10).some(
    (c) => c.id === 'invite',
  ),
)
assert.ok(
  !socialChoices(deniedMina.relationships, 'imani', 10, { danger: 20 }).some(
    (c) => c.id === 'invite',
  ),
)
const olderSocial = { ...noBond, relationships: undefined }
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(olderSocial))),
  JSON.parse(JSON.stringify(olderSocial)),
)
assert.equal(
  restoreAcademy({ ...noBond, relationships: { ...blankSocial, days: [29] } }),
  null,
)
assert.equal(
  restoreAcademy({
    ...noBond,
    relationships: { ...blankSocial, partner: 'bad' },
  }),
  null,
)
assert.equal(
  restoreAcademy({
    ...noBond,
    relationships: {
      ...blankSocial,
      connections: { mina: { trust: -10, helped: true, romance: true } },
    },
  }),
  null,
)

assert.equal(CAMPAIGN_ANCHORS.length, 30)
assert.equal(new Set(CAMPAIGN_ANCHORS).size, 30)
// All 48 character identities can independently become the antagonist.
// The eight conspiracy templates are schemes, not an eight-character ceiling.
assert.equal(IDENTITY_ARCS.length, 48)
const observedOpponents = new Set<string>()
const observedPressures = new Set<number>()
for (const protagonist of IDENTITY_ARCS) {
  const rivals = new Set<string>()
  for (let seed = 1; seed <= 47; seed++) {
    const villain = campaignOpponent(seed, protagonist.signature)
    assert.notEqual(villain.signature, protagonist.signature)
    assert.equal(identityFor(villain.signature).realName, villain.realName)
    assert.equal(villain.hero.alias, villain.villain.alias)
    assert.ok(villain.quests.antagonist.length > 35)
    assert.ok(villain.villain.method.length > 35)
    rivals.add(villain.signature)
    observedOpponents.add(villain.signature)
    observedPressures.add(
      opponentPressure(protagonist.signature, villain.signature),
    )
  }
  assert.equal(
    rivals.size,
    47,
    'Every character can confront all other 47 people',
  )
}
assert.equal(observedOpponents.size, 48)
assert.ok(observedPressures.has(1))
assert.ok(observedPressures.has(0))
assert.ok(observedPressures.has(-1))
for (const villain of IDENTITY_ARCS) {
  assert.ok(antagonistBeat(villain, 15).includes(villain.quests.antagonist))
  assert.ok(antagonistBeat(villain, 20).includes(villain.villain.method))
  assert.ok(antagonistFinale(villain, true).includes(villain.backstory))
  assert.ok(antagonistFinale(villain, false).includes(villain.villain.method))
}
const identityRun = startFullAcademy(
  fieldFor('accident-fire'),
  47,
  'accident-fire',
)
const identityFoe = identityFor(identityRun.opponentSignature!)
assert.notEqual(identityRun.opponentSignature, identityRun.signature)
assert.ok(
  encounterFor({ ...identityRun, day: 15, phase: 'campus' }).scene.includes(
    identityFoe.quests.antagonist,
  ),
)
assert.ok(
  nextSchoolDay({ ...identityRun, day: 29, phase: 'debrief' }).scene.includes(
    identityFoe.villain.alias,
  ),
)
const identityEnding = finishAcademy(
  { ...identityRun, day: 30, phase: 'finale' },
  'protect',
)
assert.ok(identityEnding.scene.includes(identityFoe.realName))
assert.ok(identityEnding.scene.includes(identityFoe.villain.method))
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(identityEnding))),
  identityEnding,
)
assert.equal(
  restoreAcademy({ ...identityRun, opponentSignature: identityRun.signature }),
  null,
)
assert.equal(
  restoreAcademy({ ...identityRun, opponentSignature: 'unknown-power' }),
  null,
)
const oldCampaign = { ...identityRun, opponentSignature: undefined }
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(oldCampaign))),
  JSON.parse(JSON.stringify(oldCampaign)),
)
assert.ok(
  !finishAcademy(
    { ...oldCampaign, day: 30, phase: 'finale' },
    'protect',
  ).scene.includes(identityFoe.realName),
)

assert.equal(CAMPAIGN_VILLAINS.length, 8)
assert.equal(new Set(CAMPAIGN_VILLAINS.map((v) => v.id)).size, 8)
const allAccomplices = CAMPAIGN_VILLAINS.flatMap((v) => v.accomplices ?? [])
assert.equal(allAccomplices.length, 24)
assert.equal(new Set(allAccomplices.map((a) => a.id)).size, 24)
assert.equal(new Set(allAccomplices.map((a) => a.name)).size, 24)
assert.ok(
  allAccomplices.every((a) => a.motive.length > 24 && a.sabotage.length > 24),
)
assert.equal(new Set(CAMPAIGN_VILLAINS.map((v) => v.method)).size, 8)
// Six permanent cast members can be the guaranteed seeded betrayer.
// Their coercion, physical sabotage and accountability route must be fully
// different while the existing choice IDs and save schema stay stable.
assert.equal(BETRAYER_CANDIDATES.length, 6)
const witnessedBetrayers = new Set<string>()
for (let seed = 1; seed <= 12; seed++) {
  const id = campaignBetrayer(seed)
  const motive = BETRAYER_VIGNETTES[id]
  const person = STUDENTS.find((student) => student.id === id)!
  witnessedBetrayers.add(id)
  const warning = campaignPlotEvent(seed, undefined, 8, person.name)!
  const suspicion = campaignPlotEvent(seed, undefined, 15, person.name)!
  const turn = campaignPlotEvent(seed, undefined, 20, person.name)!
  const returnDay = campaignPlotEvent(seed, undefined, 24, person.name)!
  assert.ok(warning.scene.includes(motive.pressure), id)
  assert.ok(suspicion.scene.includes(motive.evidence), id)
  assert.ok(turn.scene.includes(motive.diversion), id)
  assert.deepEqual(
    warning.options.map(({ text, id, influence, danger }) => ({
      text,
      id,
      influence,
      danger,
    })),
    [
      {
        text: motive.warningQuestion,
        id: 'plot-warning-question',
        influence: 1,
        danger: 0,
      },
      {
        text: motive.warningLeave,
        id: 'plot-warning-leave',
        influence: 0,
        danger: 1,
      },
    ],
  )
  assert.deepEqual(
    suspicion.options.map(({ text, id, influence, danger }) => ({
      text,
      id,
      influence,
      danger,
    })),
    [
      {
        text: motive.suspicionOpen,
        id: 'plot-suspicion-open',
        influence: 1,
        danger: -1,
      },
      {
        text: motive.suspicionCover,
        id: 'plot-suspicion-cover',
        influence: -1,
        danger: 1,
      },
    ],
  )
  assert.deepEqual(
    turn.options.map(({ text, id, influence, danger }) => ({
      text,
      id,
      influence,
      danger,
    })),
    [
      {
        text: motive.betrayalExpose,
        id: 'plot-betrayal-expose',
        influence: 2,
        danger: 0,
      },
      {
        text: motive.betrayalHear,
        id: 'plot-betrayal-hear',
        influence: 0,
        danger: 1,
      },
    ],
  )
  assert.ok(turn.scene.includes('betrayal is real'), id)
  assert.ok(returnDay.scene.includes(motive.repair), id)
  assert.ok(
    returnDay.options
      .find((choice) => choice.id === 'plot-return-accountable')
      ?.text.includes(motive.repair),
    `${id} owns a materially specific supervised restitution`,
  )
  assert.ok(
    returnDay.options
      .find((choice) => choice.id === 'plot-return-separate')
      ?.text.includes(motive.separate),
    `${id} has an independent, non-reinstatement consequence`,
  )
  assert.deepEqual(
    turn.options.map((choice) => choice.id),
    ['plot-betrayal-expose', 'plot-betrayal-hear'],
    'legacy choice IDs are never remapped',
  )
}
assert.equal(witnessedBetrayers.size, 6)
for (const field of [
  'pressure',
  'evidence',
  'diversion',
  'repair',
  'separate',
  'warningQuestion',
  'warningLeave',
  'suspicionOpen',
  'suspicionCover',
  'betrayalExpose',
  'betrayalHear',
] as const)
  assert.equal(
    new Set(BETRAYER_CANDIDATES.map((id) => BETRAYER_VIGNETTES[id][field]))
      .size,
    6,
    `every betrayer has a distinct ${field} thread`,
  )

for (let seed = 1; seed <= 8; seed++) {
  const villain = campaignVillain(seed)
  assert.equal(villain.id, CAMPAIGN_VILLAINS[seed % 8]!.id)
  assert.ok(villain.countermeasure && villain.fall && villain.coup)
  assert.ok(
    campaignPlotEvent(seed, villain.id, 8, 'Mina')?.scene.includes(
      'anonymous message',
    ),
  )
  assert.ok(
    campaignPlotEvent(seed, villain.id, 15, 'Mina')?.scene.includes(
      'duplicate emergency key',
    ),
  )
  assert.ok(
    campaignPlotEvent(seed, villain.id, 20, 'Mina')?.scene.includes(
      'betrayal is real',
    ),
  )
  for (const [day, index] of [
    [11, 0],
    [17, 1],
    [26, 2],
  ] as const) {
    const event = campaignPlotEvent(seed, villain.id, day, 'Mina')!
    const accomplice = villain.accomplices![index]!
    const investigation = ACCOMPLICE_VIGNETTES[accomplice.id]!
    assert.equal(event.title, `${villain.name} Network: ${accomplice.name}`)
    assert.ok(event.scene.includes(accomplice.name))
    assert.ok(event.scene.includes(accomplice.motive))
    assert.ok(event.scene.includes(accomplice.sabotage))
    assert.ok(event.scene.includes(investigation.evidence))
    assert.equal(event.location, investigation.location)
    assert.deepEqual(
      event.options.map(({ id, text, influence, danger }) => ({
        id,
        text,
        influence,
        danger,
      })),
      [
        {
          id: `plot-a${index + 1}-expose`,
          text: investigation.expose,
          influence: 2,
          danger: -1,
        },
        {
          id: `plot-a${index + 1}-bargain`,
          text: investigation.bargain,
          influence: -1,
          danger: 1,
        },
      ],
    )
  }
  const original = startFullAcademy('kinetic', seed)
  assert.equal(original.mastermind, villain.id)
  assert.equal(original.betrayer, campaignBetrayer(seed))
  const go = (day: number, choice: string) =>
    chooseEncounter({ ...original, day, phase: 'campus' }, choice)
  const betrayed = go(20, 'plot-betrayal-hear')
  assert.equal(betrayed.betrayal?.person, campaignBetrayer(seed))
  assert.equal(betrayed.betrayal?.day, 20)
  assert.equal(betrayed.betrayal?.status, 'active')
  assert.equal(studentAvailable(betrayed, campaignBetrayer(seed)), false)
  const blockedTeam = { ...betrayed, phase: 'dispatch' as const }
  assert.deepEqual(
    assignTeam(blockedTeam, incidentsFor(blockedTeam)[0]!.id, [
      campaignBetrayer(seed),
    ]),
    blockedTeam,
  )
  assert.ok(
    betrayed.log.some((line) => line.includes('The Hero Turns at the Gate')),
  )
  assert.deepEqual(
    restoreAcademy(JSON.parse(JSON.stringify(betrayed))),
    betrayed,
  )
  const reconciled = chooseEncounter(
    { ...betrayed, day: 24, phase: 'campus' },
    'plot-return-accountable',
  )
  assert.equal(reconciled.betrayal?.status, 'reconciled')
  assert.equal(studentAvailable(reconciled, campaignBetrayer(seed)), true)
  const isolated = chooseEncounter(
    { ...betrayed, day: 24, phase: 'campus' },
    'plot-return-separate',
  )
  assert.equal(isolated.betrayal?.status, 'isolated')
  assert.equal(studentAvailable(isolated, campaignBetrayer(seed)), false)
  const exposed = go(11, 'plot-a1-expose')
  assert.deepEqual(exposed.plotEvidence, [villain.accomplices![0]!.id])
  const withheld = go(11, 'plot-a1-bargain')
  assert.deepEqual(withheld.plotEvidence, [])
  assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(exposed))), exposed)
  assert.equal(
    restoreAcademy({ ...exposed, plotEvidence: ['fabricated-lead'] }),
    null,
  )
  assert.equal(
    restoreAcademy({
      ...betrayed,
      betrayal: { day: 20, person: 'nobody', status: 'active' },
    }),
    null,
  )
}
// Every accomplice has a distinct authored scene and two distinct outcomes.
const investigations = Object.values(ACCOMPLICE_VIGNETTES)
assert.equal(investigations.length, 24)
assert.equal(
  new Set(investigations.flatMap((entry) => [entry.expose, entry.bargain]))
    .size,
  48,
)
assert.equal(new Set(investigations.map((entry) => entry.evidence)).size, 24)

// All eight expose/bargain paths for all eight mastermind networks retain
// only the operations actually exposed, in their original order.
for (let seed = 1; seed <= 8; seed++) {
  const villain = campaignVillain(seed)
  for (let mask = 0; mask < 8; mask++) {
    let run = startFullAcademy('kinetic', seed)
    const expected: string[] = []
    for (const [day, index] of [
      [11, 0],
      [17, 1],
      [26, 2],
    ] as const) {
      const expose = Boolean(mask & (1 << index))
      run = chooseEncounter(
        { ...run, day, phase: 'campus' },
        `plot-a${index + 1}-${expose ? 'expose' : 'bargain'}`,
      )
      if (expose) expected.push(villain.accomplices![index]!.id)
      assert.deepEqual(run.plotEvidence, expected)
      assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(run))), run)
    }
  }
}

// Earlier decisions change the actual day-24 restitution cost without
// preventing the mandatory day-20 turn or forcing reinstatement.
for (let seed = 1; seed <= 12; seed++) {
  const start = startFullAcademy('kinetic', seed)
  const choose = (run: typeof start, day: number, id: string) =>
    chooseEncounter({ ...run, day, phase: 'campus' }, id)
  const trails = [
    [
      'plot-warning-question',
      'plot-suspicion-open',
      'plot-betrayal-expose',
      3,
      -2,
    ],
    [
      'plot-warning-question',
      'plot-suspicion-cover',
      'plot-betrayal-hear',
      3,
      0,
    ],
    ['plot-warning-leave', 'plot-suspicion-cover', 'plot-betrayal-hear', 2, 0],
    ['plot-warning-leave', 'plot-suspicion-open', 'plot-betrayal-hear', 2, -1],
  ] as const
  for (const [warning, suspicion, response, influence, danger] of trails) {
    let run = choose(start, 8, warning)
    run = choose(run, 15, suspicion)
    run = choose(run, 20, response)
    assert.equal(run.betrayal?.status, 'active')
    assert.equal(studentAvailable(run, campaignBetrayer(seed)), false)
    assert.deepEqual(run.betrayalTrail, [
      { day: 8, choice: warning },
      { day: 15, choice: suspicion },
      { day: 20, choice: response },
    ])
    assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(run))), run)
    const campus = { ...run, day: 24, phase: 'campus' as const, danger: 5 }
    const event = encounterFor(campus)
    const option = event.options.find(
      (item) => item.id === 'plot-return-accountable',
    )!
    assert.equal(option.influence, influence)
    assert.equal(option.danger, danger)
    const returned = chooseEncounter(campus, option.id)
    assert.equal(returned.influence - campus.influence, influence)
    assert.equal(returned.danger - campus.danger, danger)
    assert.equal(returned.betrayal?.status, 'reconciled')
    assert.equal(studentAvailable(returned, campaignBetrayer(seed)), true)
    const separate = chooseEncounter(campus, 'plot-return-separate')
    assert.equal(separate.betrayal?.status, 'isolated')
    assert.equal(studentAvailable(separate, campaignBetrayer(seed)), false)
    assert.equal(
      restoreAcademy({
        ...run,
        betrayalTrail: [...run.betrayalTrail!, run.betrayalTrail![0]!],
      }),
      null,
    )
    assert.equal(
      restoreAcademy({ ...run, betrayalTrail: [{ day: 8, choice: response }] }),
      null,
    )
    const legacy = { ...run }
    delete legacy.betrayalTrail
    assert.deepEqual(restoreAcademy(legacy), legacy)
  }
}
const unresolvedWarning = {
  ...startFullAcademy('kinetic', 1),
  day: 8,
  phase: 'campus' as const,
  betrayalTrail: [{ day: 8, choice: 'plot-warning-question' }],
}
assert.equal(restoreAcademy(unresolvedWarning), null)

const formerFourSeed = {
  ...startFullAcademy('kinetic', 4),
  mastermind: 'the-architect',
}
assert.equal(campaignVillain(4, formerFourSeed.mastermind).id, 'the-architect')
assert.deepEqual(
  restoreAcademy(JSON.parse(JSON.stringify(formerFourSeed))),
  formerFourSeed,
)

assert.equal(PROM_FINALE.choices.length, 4)
const realEndingsSeen: string[] = []
for (const seed of [1, 2, 3, 4, 997]) {
  let run = startFullAcademy(
    fieldFor('accident-fire'),
    seed,
    'accident-fire',
    'shelter',
  )
  assert.equal(run.flowVersion, 3)
  assert.equal(run.mastermind, campaignVillain(seed).id)
  assert.equal(restoreAcademy(JSON.parse(JSON.stringify(run)))?.flowVersion, 3)
  for (let day = 1; day <= 29; day++) {
    assert.equal(run.day, day)
    assert.equal(run.phase, 'map')
    const site = CITY_SITES[(day - 1) % CITY_SITES.length]!
    assert.notEqual(visitCitySite(run, 'unknown' as never).phase, 'campus')
    run = visitCitySite(run, site.id)
    assert.equal(run.phase, 'campus')
    assert.ok(encounterFor(run).scene.includes(CAMPAIGN_ANCHORS[day - 1]!))
    const choice =
      encounterFor(run).options[
        (seed + day) % encounterFor(run).options.length
      ]!
    run = chooseEncounter(run, choice.id)
    assert.equal(run.phase, 'dispatch')
    if (day === 20) {
      assert.equal(run.betrayal?.day, 20)
      assert.equal(studentAvailable(run, campaignBetrayer(seed)), false)
    }
    if (day === 24) assert.ok(run.betrayal?.status)
    if (day === 29) assert.ok(run.guestPlan)
    if (emergencyContact(run)) {
      run = callEmergencyVolunteer(run)
      assert.ok(knownContacts(run).length >= 1)
    }
    const cases = incidentsFor(run)
    for (const incident of cases) {
      const picked = STUDENTS.find(
        (student) =>
          knownContacts(run).includes(student.id) &&
          studentAvailable(run, student.id) &&
          !run.assignments.some((assignment) =>
            assignment.students.includes(student.id),
          ),
      )
      if (picked) run = assignTeam(run, incident.id, [picked.id])
    }
    if (!run.assignments.length && emergencyContact(run)) {
      run = callEmergencyVolunteer(run)
      const firstCase = cases[0]!
      const helper = knownContacts(run).find((id) => studentAvailable(run, id))!
      run = assignTeam(run, firstCase.id, [helper])
    }
    run = assignPlayerCase(run, cases[0]!.id)
    assert.ok(run.assignments.length || run.playerCaseId)
    run = resolveDispatch(run)
    assert.equal(run.phase, 'debrief')
    assert.ok(run.injuries)
    assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(run))), run)
    const after = nextSchoolDay(run)
    assert.equal(after.day, day === 29 ? 30 : day + 1)
    if (day < 29) assert.equal(after.phase, 'map')
    run = after
  }
  assert.equal(run.day, 30)
  const lateTitles = LATE_INCIDENTS.map((incident) => incident.title)
  assert.ok(
    run.log.some((line) => lateTitles.some((title) => line.includes(title))),
    'a thirty-day run answers late night calls',
  )
  assert.equal(run.phase, 'finale')
  assert.ok(run.scene.includes('real, not a simulation'))
  assert.ok(run.scene.includes('fourth dance'))
  const endings = ['protect', 'command', 'share', 'evacuate'] as const
  const titles = endings.map((choice) => finishAcademy(run, choice).ending)
  assert.ok(titles.every((title) => !SIMULATION_ENDINGS.includes(title!)))
  if (titles.includes('THE SHIELD CHANGES HANDS'))
    assert.deepEqual(titles, [
      'THE SHIELD CHANGES HANDS',
      'THE SHIELD CHANGES HANDS',
      'THE BROKEN GRID',
      'THE SHIELD CHANGES HANDS',
    ])
  else
    assert.equal(
      new Set(titles).size,
      titles.includes('THE TRANSMITTER GOES DARK') ? 4 : 3,
    )
  realEndingsSeen.push(...titles.map((title) => title!))
  for (const choice of endings) {
    const ended = finishAcademy(run, choice)
    assert.equal(ended.phase, 'ending')
    assert.ok(ended.scene.includes('twelve-sided chandelier'))
    assert.ok(ended.scene.includes(campaignVillain(seed).name))
    assert.ok(ended.log.some((entry) => entry.includes('Day 30:')))
    assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(ended))), ended)
  }
}
const injuredRun = {
  ...startFullAcademy('kinetic', 88),
  day: 6,
  injuries: { mina: 8 },
}
assert.equal(studentAvailable(injuredRun, 'mina'), false)
const dispatched = { ...injuredRun, phase: 'dispatch' as const }
assert.deepEqual(
  assignTeam(dispatched, incidentsFor(dispatched)[0]!.id, ['mina']),
  dispatched,
)
const betrayedInjured = {
  ...injuredRun,
  day: 21,
  injuries: { mina: 23 },
  betrayal: {
    day: 20 as const,
    person: 'mina' as const,
    status: 'active' as const,
  },
}
assert.deepEqual(tendInfirmary(betrayedInjured, 'mina'), betrayedInjured)
const healed = tendInfirmary(injuredRun, 'mina')
assert.equal(healed.phase, 'dispatch')
assert.equal(healed.injuries?.mina, 6)
assert.equal(healed.infirmaryDays?.[0], 6)
assert.equal(studentAvailable(healed, 'mina'), true)
assert.deepEqual(tendInfirmary(injuredRun, 'sol'), injuredRun)
assert.equal(restoreAcademy({ ...injuredRun, injuries: { mystery: 9 } }), null)
assert.equal(
  restoreAcademy({ ...injuredRun, visitedDays: { mystery: 2 } }),
  null,
)

for (const vow of POWER_VOWS) {
  assert.deepEqual(openingRouteDays(vow.id), [3, 10, 18, 25, 28])
  const titles = new Set<string>()
  for (const day of openingRouteDays(vow.id)) {
    const run = {
      ...startFullAcademy(
        fieldFor('mutant-genius'),
        20261026,
        'mutant-genius',
        vow.id,
      ),
      day,
      phase: 'campus' as const,
    }
    const event = openingRouteFor(run)
    assert.ok(event)
    titles.add(event.title)
    assert.equal(event.options.length, 3)
    assert.ok(event.scene.includes('Theo Lindqvist'))
    assert.ok(event.scene.includes('Mutant'))
    assert.ok(event.scene.includes('Genius'))
    assert.ok(
      event.options[0]!.text.includes(signatureFor('mutant', 'genius').name),
    )
    const outcome = chooseEncounter(run, event.options[0]!.id)
    assert.equal(outcome.phase, 'dispatch')
    assert.ok(outcome.log.some((line) => line.includes(event.title)))
    assert.ok(outcome.influence > run.influence)
    assert.ok(outcome.cityStanding !== undefined)
    assert.deepEqual(outcome.vowHistory, [{ day, action: 'protect' }])
    assert.deepEqual(restoreAcademy(outcome)?.vowHistory, outcome.vowHistory)
  }
  assert.equal(
    titles.size,
    5,
    'Each philosophy gets five nonrepeating personal adventures',
  )
}
assert.equal(
  openingRouteFor(
    startFullAcademy(fieldFor('mutant-genius'), 4, 'mutant-genius', 'claim'),
  ),
  null,
)
assert.notEqual(
  openingRouteFor({
    ...startFullAcademy(
      fieldFor('mutant-genius'),
      14,
      'mutant-genius',
      'shelter',
    ),
    day: 3,
    phase: 'campus',
  })?.scene,
  openingRouteFor({
    ...startFullAcademy(
      fieldFor('mutant-genius'),
      21,
      'mutant-genius',
      'shelter',
    ),
    day: 3,
    phase: 'campus',
  })?.scene,
  'An opening promise should have seeded alternate complications',
)

const goodPromise = [3, 10, 18, 25, 28].map((day) => ({
  day,
  action: 'protect' as const,
}))
const brokenPromise = goodPromise.map((event) => ({
  ...event,
  action: 'bargain' as const,
}))
assert.equal(routeStanding(goodPromise), 10)
assert.equal(routeStanding(brokenPromise), -10)
assert.equal(isVowMemory(goodPromise, 30), true)
assert.equal(isVowMemory(goodPromise, 18), false)
assert.equal(isVowMemory([...goodPromise, goodPromise[0]], 30), false)
assert.equal(isVowMemory([{ day: 3, action: 'hacked' }], 30), false)
assert.ok(routeEpilogue('unmask', goodPromise).includes('yearbook'))
const baseVowRun = startFullAcademy(
  fieldFor('mutant-genius'),
  20261026,
  'mutant-genius',
  'shelter',
)
const positiveEnding = finishAcademy(
  { ...baseVowRun, day: 30, phase: 'finale', vowHistory: goodPromise },
  'share',
)
const negativeEnding = finishAcademy(
  { ...baseVowRun, day: 30, phase: 'finale', vowHistory: brokenPromise },
  'share',
)
assert.equal(positiveEnding.ending, 'A CITY WITH A THOUSAND KEYS')
assert.equal(negativeEnding.ending, 'THE BROKEN GRID')
assert.ok(positiveEnding.scene.includes('missing bus'))
assert.ok(negativeEnding.scene.includes('Past bargains'))
assert.equal(
  restoreAcademy({
    ...baseVowRun,
    day: 30,
    vowHistory: [
      { day: 10, action: 'protect' },
      { day: 3, action: 'protect' },
    ],
  }),
  null,
  'Route memory cannot be out of order',
)
assert.ok(restoreAcademy({ ...baseVowRun, day: 30, vowHistory: brokenPromise }))
assert.ok(
  restoreAcademy(
    startFullAcademy(fieldFor('mutant-genius'), 42, 'mutant-genius'),
  ),
)

// New full games start as solo rookies; old saved friends remain intact.
for (const seed of [1, 2, 5, 42, 88, 101]) {
  const run = startFullAcademy('kinetic', seed)
  assert.equal(knownContacts(run).length, 0)
  assert.deepEqual(run.contacts, startingContacts(seed))
  assert.equal(new Set(run.contacts).size, 0)
  assert.ok(
    run.contacts.every(
      (id) => STUDENTS.find((p) => p.id === id)?.origin === 'academy',
    ),
  )
  const outsider = STUDENTS.find((person) => person.origin !== 'academy')!
  const dispatch = { ...run, phase: 'dispatch' as const }
  assert.deepEqual(
    assignTeam(dispatch, incidentsFor(dispatch)[0]!.id, [outsider.id]),
    dispatch,
  )
  const oldRun = startAcademy('kinetic', seed)
  assert.equal(knownContacts(oldRun).length, 12)
}
for (const person of STUDENTS) {
  const run = { ...startFullAcademy('kinetic', 77), day: 4 }
  if (run.contacts!.includes(person.id)) continue
  const visited = visitCitySite(run, person.introSite)
  assert.equal(visited.phase, 'campus')
  const offered = recruitableContact(visited)
  assert.equal(offered?.id, person.id)
  assert.deepEqual(recruitContact(visited, 'nonsense' as StudentId), visited)
  const gained = recruitContact(visited, person.id)
  assert.equal(gained.phase, 'dispatch')
  assert.ok(knownContacts(gained).includes(person.id))
  assert.equal(knownContacts(gained).length, 1)
  assert.ok(gained.log.some((line) => line.includes(person.name)))
  assert.ok(gained.scene.includes(RECRUIT_INTROS[person.id]))
  const injured = { ...visited, injuries: { [person.id]: visited.day + 1 } }
  assert.equal(recruitableContact(injured), null)
  assert.deepEqual(recruitContact(injured, person.id), injured)
  assert.ok(restoreAcademy(gained))
  assert.equal(recruitableContact(gained), null)
}
assert.equal(Object.keys(RECRUIT_INTROS).length, STUDENTS.length)
assert.equal(new Set(Object.values(RECRUIT_INTROS)).size, STUDENTS.length)

// Emergency backup must be deployable: never charge for someone injured or
// separated by betrayal, even if they were not previously on the roster.
for (let seed = 1; seed <= 16; seed++) {
  const start = startFullAcademy('kinetic', seed)
  const betrayer = campaignBetrayer(seed)
  for (const healthy of STUDENTS) {
    const run: AcademyRun = {
      ...start,
      day: 21,
      phase: 'dispatch',
      contacts: [],
      injuries: Object.fromEntries(
        STUDENTS.filter((person) => person.id !== healthy.id).map((person) => [
          person.id,
          22,
        ]),
      ),
      betrayal: { day: 20, person: betrayer, status: 'active' },
    }
    const expected = healthy.id === betrayer ? null : healthy.id
    assert.equal(emergencyContact(run)?.id ?? null, expected)
    const next = callEmergencyVolunteer(run)
    if (!expected) {
      assert.deepEqual(next, run)
    } else {
      assert.deepEqual(knownContacts(next), [expected])
      assert.equal(studentAvailable(next, expected), true)
      assert.equal(next.danger, run.danger + 1)
      assert.equal(next.influence, run.influence - 1)
      assert.equal(emergencyContact(next), null)
    }
  }
}

const newRecruits = [
  ['vesna', 'ethics-hall', 'original record', 'promise-stairs', 'imani'],
  ['bram', 'theater-wing', 'ballroom safety', 'skybridge', 'veda'],
  ['femi', 'student-dormitory', 'recruitment poster', 'ferris', 'nix'],
  ['cyrus', 'waterfront-market', 'market shift', 'flood', 'mara'],
] as const
for (const [id, site, evidence, caseId, ally] of newRecruits) {
  const base = startFullAcademy('kinetic', 177)
  const visited = visitCitySite({ ...base, day: 10 }, site)
  assert.equal(recruitableContact(visited)?.id, id)
  const recruited = recruitContact(visited, id)
  assert.deepEqual(knownContacts(recruited), [id])
  assert.equal(recruited.phase, 'dispatch')
  assert.ok(recruited.scene.includes(evidence), id)
  assert.ok(recruited.scene.includes('right to refuse any job'), id)
  assert.deepEqual(
    restoreAcademy(JSON.parse(JSON.stringify(recruited))),
    recruited,
  )
  assert.equal(missionRoute(caseId, [id, ally] as StudentId[])?.boost, 2)
  assert.equal(missionReaction(id, caseId).mood, 'positive')
  assert.ok(TEAM_LOOKS[id].length >= 80)
  const person = socialProfile(id)
  assert.ok(person?.voice && person.bedside && person.help, id)
  assert.equal(person.romanceable, false)
  const talked = socialize(
    { ...recruited, day: 12, phase: 'map' },
    id,
    'listen',
  )
  assert.equal(talked.relationships?.connections[id]?.trust, 1)
}
for (let seed = 0; seed < 72; seed++) {
  assert.equal(openingNightFriend(seed).id, STUDENTS[seed % 6]!.id)
  assert.deepEqual(
    knownContacts(startAcademy('kinetic', seed)),
    STUDENTS.slice(0, 12).map((person) => person.id),
  )
}

const badContacts = startFullAcademy('kinetic', 99)
assert.equal(
  restoreAcademy({ ...badContacts, contacts: ['mina', 'mina'] }),
  null,
)
assert.equal(restoreAcademy({ ...badContacts, contacts: ['unknown'] }), null)
const allKnown = {
  ...startFullAcademy('kinetic', 2),
  contacts: STUDENTS.map((p) => p.id),
  phase: 'dispatch' as const,
}
for (const incident of NIGHT_DECK) {
  const moods = new Set(
    STUDENTS.map((person) => missionReaction(person.id, incident.id).mood),
  )
  assert.ok(moods.size >= 2, 'Every quest has distinctive reactions')
  for (const person of STUDENTS)
    assert.ok(missionReaction(person.id, incident.id).line.length > 12)
  assert.ok(missionRouteRoster(incident.id).length >= 2)
  const panel = { ...allKnown, day: 3, seed: 77 }
  if (!incidentsFor(panel).some((item) => item.id === incident.id)) continue
  const team = STUDENTS.slice(0, 3).map((p) => p.id)
  const threshold = dispatchModifier(panel, incident, team)
  const expected = Math.round(
    (100 *
      [0, 1, 2, 3, 4, 5].filter((n) => n + threshold >= incident.risk).length) /
      6,
  )
  assert.equal(dispatchChance(panel, incident.id, team), expected)
}
for (const group of missionRouteRoster('monorail')) {
  assert.ok(missionRoute('monorail', group))
}
const commission = {
  ...startFullAcademy('kinetic', 1),
  incidentDeckVersion: undefined,
  phase: 'dispatch' as const,
  day: 3,
  contacts: STUDENTS.map((s) => s.id),
  patrolOpening: undefined,
}
const monorail = INCIDENTS.find((caseFile) => caseFile.id === 'monorail')!
const monorailRun = {
  ...commission,
  seed: 6,
  day:
    1 +
    ((INCIDENTS.length + INCIDENTS.indexOf(monorail) - (6 % INCIDENTS.length)) %
      INCIDENTS.length),
}
assert.ok(incidentsFor(monorailRun).some((item) => item.id === 'monorail'))
const joint = assignTeam(monorailRun, 'monorail', ['mara', 'sol'])
assert.equal(joint.assignments[0]?.students.length, 2)
assert.equal(
  missionRoute('monorail', joint.assignments[0]!.students)?.label,
  'The Union Override',
)
const outcome = resolveDispatch(joint)
assert.ok(
  outcome.reports
    .find((report) => report.caseId === 'monorail')
    ?.text.includes('The Union Override'),
)

assert.equal(PERSONAL_ARCS.length, 48)
assert.deepEqual(PERSONAL_CHAPTER_DAYS, [4, 12, 21, 27])
assert.equal(new Set(PERSONAL_ARCS.map((arc) => arc.signature)).size, 48)
assert.equal(new Set(PERSONAL_ARCS.map((arc) => arc.secret)).size, 48)
assert.equal(new Set(PERSONAL_ARCS.map((arc) => arc.relationship)).size, 48)
assert.equal(new Set(PERSONAL_ARCS.map((arc) => arc.betrayal)).size, 48)
assert.equal(new Set(PERSONAL_ARCS.map((arc) => arc.fallout)).size, 48)
const uniqueScenes = new Set<string>()
for (const chosen of ['tech-birthright', 'psychic-earth'] as const) {
  const opposing =
    chosen === 'tech-birthright' ? 'psychic-earth' : 'tech-birthright'
  const base = startFullAcademy(
    fieldFor('alien-earth'),
    742,
    'alien-earth',
    'shelter',
  )
  let pilot: AcademyRun = {
    ...base,
    opponentSignature: 'accident-earth',
    crossfireAlliance: { version: 1, day: 1, chosen, opposing },
  }
  const peer = identityFor(chosen)
  const unchosen = identityFor(opposing)
  assert.equal(personalStoryPartner(pilot)?.signature, chosen)
  for (const [day, option] of [
    [4, 'investigate'],
    [12, 'court'],
    [21, 'expose'],
    [27, 'hero'],
  ] as const) {
    const campus = {
      ...pilot,
      day,
      phase: 'campus' as const,
      selectedSite: 'academy-roof' as const,
    }
    const episode = personalEncounter(campus)
    assert.ok(episode)
    assert.ok(episode.scene.includes(peer.realName))
    assert.ok(!episode.scene.includes(unchosen.realName))
    if (day === 12) {
      const committed = personalEncounter({
        ...campus,
        relationships: { ...campus.relationships!, romance: 'mina' },
      })!
      assert.match(
        committed.options.find((item) => item.id === 'court')!.text,
        /no new promise/,
      )
    }
    if (day === 27) {
      const committed = personalEncounter({
        ...campus,
        relationships: { ...campus.relationships!, romance: 'mina' },
      })!
      assert.match(committed.scene, /existing relationship/)
      assert.doesNotMatch(committed.scene, /freely agrees to explore dating/)
    }
    pilot = chooseEncounter(campus, option)
    assert.deepEqual(pilot.crossfireAlliance, campus.crossfireAlliance)
    assert.deepEqual(pilot.relationships, campus.relationships)
    assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(pilot))), pilot)
  }
  assert.ok(personalEnding(pilot).includes(peer.realName))
  assert.ok(!personalEnding(pilot).includes(unchosen.realName))
}

for (const identity of IDENTITY_ARCS) {
  const id = identity.signature
  const peer = personalCounterpart(id)
  assert.notEqual(peer.signature, id)
  assert.equal(personalCounterpart(peer.signature).signature, id)
  assert.equal(personalArcFor(id).signature, id)
  let narrativeRun = startFullAcademy(fieldFor(id), 742, id, 'shelter')
  for (const [day, option] of [
    [4, 'investigate'],
    [12, 'court'],
    [21, 'expose'],
    [27, 'hero'],
  ] as const) {
    const campus = {
      ...narrativeRun,
      day,
      phase: 'campus' as const,
      selectedSite: 'academy-roof' as const,
    }
    const episode = personalEncounter(campus)
    assert.ok(episode)
    assert.ok(episode.scene.includes(identity.realName))
    assert.ok(episode.scene.includes(peer.realName))
    assert.equal(episode.options.length, 3)
    assert.ok(episode.options.some((choice) => choice.id === option))
    assert.ok(encounterFor(campus).scene.includes(identity.realName))
    uniqueScenes.add(episode.scene)
    narrativeRun = chooseEncounter(campus, option)
    assert.equal(narrativeRun.phase, 'dispatch')
    assert.equal(narrativeRun.identityHistory?.at(-1)?.choice, option)
    assert.deepEqual(
      restoreAcademy(JSON.parse(JSON.stringify(narrativeRun))),
      narrativeRun,
    )
  }
  assert.equal(narrativeRun.identityHistory?.length, 4)
  assert.equal(
    personalOutcomeArt(narrativeRun),
    'identities/' + id + '/outcomes/hero',
  )
  assert.ok(personalEnding(narrativeRun).includes(identity.realName))
  assert.ok(personalEnding(narrativeRun).includes(peer.realName))
  const villainRun = {
    ...narrativeRun,
    identityHistory: [
      { day: 4 as const, choice: 'conceal' as const },
      { day: 12 as const, choice: 'distance' as const },
      { day: 21 as const, choice: 'leverage' as const },
      { day: 27 as const, choice: 'villain' as const },
    ],
  }
  assert.equal(
    personalOutcomeArt(villainRun),
    'identities/' + id + '/outcomes/villain',
  )
  assert.ok(personalEnding(villainRun).includes(identity.villain.alias))
  assert.ok(personalEnding(villainRun).includes('broken promise'))
  assert.ok(
    personalOutcomeModifier(narrativeRun.identityHistory) >
      personalOutcomeModifier(villainRun.identityHistory),
  )
  const betrayalScene = personalOutcomeArt({
    ...villainRun,
    identityHistory: villainRun.identityHistory.slice(0, 3),
  })
  assert.equal(betrayalScene, 'identities/' + id + '/outcomes/betrayal')
  assert.equal(
    personalOutcomeArt({
      ...narrativeRun,
      identityHistory: narrativeRun.identityHistory!.slice(0, 2),
    }),
    'identities/' + id + '/outcomes/partner',
  )
  const finale = finishAcademy(
    { ...narrativeRun, day: 30, phase: 'finale' },
    'share',
  )
  assert.ok(finale.scene.includes(personalArcFor(id).fallout))
  assert.ok(finale.scene.includes(peer.realName))
}
assert.equal(uniqueScenes.size, 48 * 4)
const samplePersonal = startFullAcademy(
  fieldFor('accident-fire'),
  12,
  'accident-fire',
)
assert.equal(
  isValidPersonalHistory([{ day: 4, choice: 'investigate' }], 4),
  true,
)
assert.equal(isValidPersonalHistory([{ day: 12, choice: 'court' }], 4), false)
assert.equal(
  isValidPersonalHistory([{ day: 21, choice: 'invented' }], 21),
  false,
)
assert.equal(
  isValidPersonalHistory(
    [
      { day: 12, choice: 'ally' },
      { day: 4, choice: 'investigate' },
    ],
    27,
  ),
  false,
)
assert.equal(
  restoreAcademy({
    ...samplePersonal,
    day: 30,
    identityHistory: [{ day: 27, choice: 'invented' }],
  }),
  null,
)
assert.equal(
  restoreAcademy({
    ...samplePersonal,
    day: 30,
    identityHistory: [
      { day: 27, choice: 'hero' },
      { day: 27, choice: 'villain' },
    ],
  }),
  null,
)
assert.ok(
  restoreAcademy({
    ...samplePersonal,
    day: 30,
    identityHistory: [{ day: 27, choice: 'independent' }],
  }),
)
const selfArt = fromRoot('utils/cometAcademy/artSlots.ts')
assert.ok(selfArt.includes('personalOutcomeArt'))

const ngPlus = startFullAcademy(
  fieldFor('mutant-genius'),
  20261026,
  'mutant-genius',
  'unmask',
  'hero',
)
assert.equal(ngPlus.playerEvolution?.form, 'hero')
assert.equal(ngPlus.initialForm, 'hero')
assert.equal(
  restoreAcademy(JSON.parse(JSON.stringify(ngPlus)))?.playerEvolution?.form,
  'hero',
)
assert.equal(
  restoreAcademy({
    ...ngPlus,
    initialForm: undefined,
  }),
  null,
  'Starting in a heroic identity needs an explicit New Game Plus origin',
)
const ngVillain = startFullAcademy(
  fieldFor('mutant-genius'),
  20261026,
  'mutant-genius',
  'claim',
  'villain',
)
assert.equal(restoreAcademy(ngVillain)?.playerEvolution?.form, 'villain')
for (const initial of [ngPlus, ngVillain]) {
  const form = initial.playerEvolution!.form
  let run = initial
  for (const day of [16, 23]) {
    const campus = { ...run, day, phase: 'campus' as const }
    const retained = chooseEncounter(campus, 'evolve-student')
    assert.equal(retained.phase, 'dispatch')
    assert.equal(retained.playerEvolution?.form, form)
    assert.equal(
      restoreAcademy(JSON.parse(JSON.stringify(retained)))?.playerEvolution
        ?.form,
      form,
    )
    const independent = chooseEncounter(campus, 'evolve-independent')
    assert.equal(independent.phase, 'dispatch')
    assert.equal(independent.playerEvolution?.form, 'student')
    assert.equal(
      restoreAcademy(JSON.parse(JSON.stringify(independent)))?.playerEvolution
        ?.form,
      'student',
    )
    run = retained
  }
}
assert.equal(
  startFullAcademy(fieldFor('mutant-genius'), 42, 'mutant-genius')
    .playerEvolution?.form,
  'student',
)

assert.equal(PERSONAL_QUESTS.length, 48)
assert.equal(new Set(PERSONAL_QUESTS.map((quest) => quest.signature)).size, 48)
assert.equal(new Set(PERSONAL_QUESTS.map((quest) => quest.proof)).size, 48)
assert.equal(new Set(PERSONAL_QUESTS.map((quest) => quest.betrayal)).size, 48)
assert.equal(new Set(PERSONAL_QUESTS.map((quest) => quest.location)).size, 48)
assert.deepEqual(PERSONAL_DAYS, [6, 9, 19, 22])
for (const identity of IDENTITY_ARCS) {
  const quest = PERSONAL_QUESTS.find(
    (entry) => entry.signature === identity.signature,
  )
  assert.ok(quest, 'Personal arc required for ' + identity.realName)
  assert.ok(quest.boundary.length >= 30)
  assert.ok(quest.illustrations.student.includes(identity.student.alias))
  assert.ok(quest.illustrations.hero.includes(identity.hero.alias))
  assert.ok(quest.illustrations.villain.includes(identity.villain.alias))
  for (const form of ['student', 'hero', 'villain'] as const) {
    assert.ok(quest.illustrations[form].length >= 170)
    assert.ok(quest.illustrations[form].includes(quest.location))
  }
  for (const day of PERSONAL_DAYS) {
    const run = {
      ...startFullAcademy(
        fieldFor(identity.signature),
        211,
        identity.signature,
        'claim',
      ),
      day,
      phase: 'campus' as const,
    }
    const event = personalQuestEvent(run)
    assert.ok(event)
    assert.ok(encounterFor(run).scene.includes(CAMPAIGN_ANCHORS[day - 1]!))
    assert.equal(event.options.length, 3)
    assert.ok(event.scene.includes(identity.realName) || day !== 22)
    for (const resolution of ['protect', 'confront', 'exploit'] as const) {
      const selected = event.options.find((option) =>
        option.id.endsWith(resolution),
      )
      assert.ok(selected)
      const outcome = chooseEncounter(run, selected.id)
      assert.equal(outcome.phase, 'dispatch')
      assert.deepEqual(outcome.personalHistory, [{ day, choice: resolution }])
      assert.deepEqual(
        restoreAcademy(outcome)?.personalHistory,
        outcome.personalHistory,
      )
      assert.ok(
        outcome.scene.includes(quest.boundary) || resolution !== 'exploit',
      )
      const plate = personalOutcomeArtKey(
        identity.signature,
        outcome.personalHistory,
        day,
      )
      assert.equal(
        plate,
        'identities/' +
          identity.signature +
          '/outcomes/' +
          (day < 16 || resolution === 'confront'
            ? 'student'
            : resolution === 'protect'
              ? 'hero'
              : 'villain'),
      )
    }
  }
  const good: PersonalMemory[] = PERSONAL_DAYS.map((day) => ({
    day,
    choice: 'protect' as const,
  }))
  const bad: PersonalMemory[] = PERSONAL_DAYS.map((day) => ({
    day,
    choice: 'exploit' as const,
  }))
  assert.equal(personalStanding(good), 8)
  assert.equal(personalStanding(bad), -8)
  assert.equal(validPersonalHistory(good, 30), true)
  assert.equal(validPersonalHistory(good, 19), false)
  assert.equal(validPersonalHistory([...good, good[0]], 30), false)
  assert.equal(validPersonalHistory([{ day: 6, choice: 'hacked' }], 30), false)
  assert.ok(
    personalFinale(identity.signature, good).includes(identity.hero.alias),
  )
  assert.ok(
    personalFinale(identity.signature, bad).includes(identity.villain.alias),
  )
  const final = startFullAcademy(
    fieldFor(identity.signature),
    211,
    identity.signature,
    'claim',
  )
  const honest = finishAcademy(
    { ...final, day: 30, phase: 'finale', personalHistory: good },
    'share',
  )
  const corrupt = finishAcademy(
    { ...final, day: 30, phase: 'finale', personalHistory: bad },
    'share',
  )
  assert.ok(honest.scene.includes(identity.hero.alias))
  assert.ok(corrupt.scene.includes(identity.villain.alias))
  assert.notEqual(honest.ending, corrupt.ending)
  assert.equal(
    restoreAcademy({
      ...final,
      personalHistory: [{ day: 19, choice: 'hacked' }],
    }),
    null,
  )
}
assert.equal(
  personalQuestEvent(
    startFullAcademy(fieldFor('mutant-genius'), 17, 'mutant-genius'),
  ),
  null,
)

const page = fromRoot('pages/play/comet-city-academy.vue')
const opening = fromRoot('components/play/cometAcademy/AcademyOpening.vue')
const store = fromRoot('stores/cometAcademyStore.ts')
const tab = fromRoot('content/channels/arcade/comet-city-academy.md')
const art = fromRoot('public/comet-city-academy/academy-stage.svg')
assert.ok(page.includes('data-layout="console-fixed"'))
assert.ok(page.includes('data-testid="academy-dispatch"'))
assert.ok(page.includes('data-testid="academy-personal-story-progress"'))
assert.ok(page.includes('data-testid="academy-personal-identity-chapter"'))
assert.ok(page.includes('data-testid="academy-quest-poster-row"'))
assert.ok(page.includes('data-testid="academy-night-district-patrol"'))
assert.ok(page.includes('data-testid="academy-night-patrol-choice"'))
assert.ok(page.includes('data-testid="academy-mission-tactics"'))
assert.ok(page.includes('data-testid="academy-mission-investigate"'))
assert.ok(store.includes('selectMissionApproach'))
assert.ok(store.includes('chooseNightPatrol'))
assert.ok(page.includes('data-testid="academy-quest-odds"'))
assert.ok(page.includes('data-testid="academy-special-mission-route"'))
assert.ok(page.includes('data-testid="academy-contact-encounter"'))
assert.ok(tab.includes('route: /play/comet-city-academy'))
assert.ok(art.includes('viewBox="0 0 1440 900"'))
assert.ok(page.includes('Prom of Doom | Capes & Tassels'))
assert.ok(tab.includes("title: 'Prom of Doom'"))
assert.ok(opening.includes('data-testid="academy-new-game"'))
assert.equal(
  opening.match(/data-testid="academy-opening-yearbook"/g)?.length,
  1,
  'one Yearbook destination on the Prom title screen',
)
assert.match(opening, /YEARBOOK \/ CLASSIFIED SCHOOL RECORDS/)
assert.match(opening, /aria-label="Yearbook collections"/)
assert.match(opening, /discoveredEndings/)
assert.doesNotMatch(
  opening.slice(0, opening.indexOf('<template v-else>')),
  /SCRAPBOOK/,
  'Scrapbook is a Yearbook section, not a duplicate title button',
)
assert.ok(opening.includes("screen === 'title'"))
assert.ok(opening.includes("screen === 'origin' || screen === 'affinity'"))
assert.ok(opening.includes('data-testid="academy-persona-triad"'))
assert.ok(opening.includes('data-testid="academy-confirm"'))
assert.ok(opening.includes('data-testid="academy-begin"'))
assert.ok(opening.includes('unlockedForms.includes(form)'))
assert.ok(opening.includes('data-testid="academy-returning-hero"'))
assert.ok(store.includes('YEARBOOK_KEY'))
assert.ok(store.includes('!yearbook.value[signature]?.forms.includes(form)'))
assert.ok(page.includes('FACE THE PROM-NIGHT SIMULATION'))
assert.ok(page.includes('data-testid="academy-vow-journal"'))
assert.ok(page.includes('data-testid="academy-map"'))
assert.ok(page.includes('data-testid="academy-map-sites"'))
assert.ok(page.includes('data-testid="academy-plot-status"'))
assert.ok(page.includes('data-testid="academy-villain-identity"'))
assert.ok(page.includes('data-testid="academy-evolution-dossier"'))
assert.ok(page.includes('data-testid="academy-identity-choice"'))
assert.ok(page.includes('data-testid="academy-social-switch"'))
assert.ok(page.includes('data-testid="academy-social-panel"'))
assert.ok(page.includes('testid-prefix="academy-social-choice"'))
assert.ok(page.includes('testid-prefix="academy-campus-choice"'))
assert.ok(page.includes('@play="(option) => store.choose(option.id)"'))
assert.ok(page.includes('store.social(selectedSocialId.value, action.id)'))
assert.ok(page.includes("['share', 'Give every neighborhood a shield key']"))
assert.ok(page.includes('testid-prefix="academy-finale-choice"'))
assert.match(
  page,
  /store\.end\(\s*choice\.id as 'protect' \| 'command' \| 'share' \| 'evacuate',?\s*\)/,
)
assert.ok(page.includes('store.heal(student.id)'))
assert.ok(page.includes('site.teaser'))
assert.ok(page.includes("mapView === 'campus'"))
assert.ok(page.includes('RUN NIGHT SIMULATIONS'))
assert.ok(!page.includes('POWER_FORMS'))
// Art prompts: one fixed description per person, reused word for word.
for (const person of CHARACTER_ROSTER) {
  const look = CAST_LOOKS[person.signature]
  assert.ok(look, `${person.signature} has a cast look`)
  const prompt =
    PROM_ART_PROMPTS[`identities/${person.signature}/student`] ?? ''
  assert.ok(
    prompt.includes(look.look.slice(1)),
    `${person.signature} portrait reuses its look`,
  )
  assert.ok(!prompt.includes(person.realName), 'names stay out of prompts')
  if (IDENTITY_ARCS.some((arc) => arc.signature === person.signature)) {
    assert.equal(person.student.alias, person.hero.alias)
    assert.equal(person.hero.alias, person.villain.alias)
    for (const context of ['hero', 'villain'] as const) {
      const scene =
        PROM_ART_PROMPTS[`identities/${person.signature}/${context}`]
      if (person.signature === 'tech-genius' && context === 'villain') {
        assert.ok(scene?.includes('humanoid frog'))
        assert.ok(scene?.includes('brass safety goggles'))
        assert.ok(!scene?.includes('Dr. Lionel Marsh'))
      } else {
        assert.ok(
          scene?.includes(look.look.slice(1)),
          `${person.signature}/${context} keeps one character design`,
        )
      }
      assert.ok(
        !scene?.includes(person.realName),
        'names stay out of splash prompts',
      )
    }
  }
}
assert.deepEqual(
  Object.keys(TEAM_LOOKS).sort(),
  STUDENTS.map((student) => student.id).sort(),
)
for (const [key, prompt] of Object.entries(PROM_ART_PROMPTS))
  assert.ok(
    prompt.length >= 120 && prompt.length <= 900,
    `${key} prompt length ${prompt.length}`,
  )
// Versioned night decks preserve the old six- and twelve-case save contracts.
assert.equal(LATE_INCIDENTS.length, 6)
assert.equal(new Set(NIGHT_DECK.map((incident) => incident.id)).size, 12)
{
  const fresh = startFullAcademy('kinetic', 31)
  assert.equal(fresh.incidentDeckVersion, 4)
  const seen = new Set<string>()
  for (let day = 1; day <= 24; day++) {
    const cases = incidentsFor({ ...fresh, day })
    assert.equal(
      cases.length,
      day <= 2 ? 1 : day <= 7 ? 2 : day <= 14 ? 3 : day <= 21 ? 4 : 5,
    )
    assert.equal(
      new Set(cases.map((incident) => incident.id)).size,
      cases.length,
    )
    for (const incident of cases) seen.add(incident.id)
  }
  assert.equal(seen.size, 36)
  const {
    incidentDeckVersion: _dropped,
    patrolOpening: _intro,
    ...legacy
  } = fresh
  assert.equal(incidentDeck(legacy as AcademyRun), INCIDENTS)
  assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(legacy))), legacy)
  for (let day = 1; day <= 12; day++)
    for (const incident of incidentsFor({ ...legacy, day } as AcademyRun))
      assert.ok(INCIDENTS.includes(incident), 'old saves keep the six')
  assert.equal(restoreAcademy({ ...fresh, incidentDeckVersion: 5 }), null)
  assert.equal(
    restoreAcademy({ ...startAcademy('kinetic', 31), incidentDeckVersion: 2 }),
    null,
  )
  for (const incident of LATE_INCIDENTS) {
    const day = [...Array(18).keys()]
      .map((index) => index + 8)
      .find((d) =>
        incidentsFor({ ...fresh, day: d }).some(
          (item) => item.id === incident.id,
        ),
      )!
    let night: AcademyRun = {
      ...fresh,
      day,
      phase: 'dispatch',
      contacts: STUDENTS.map((student) => student.id),
    }
    const other = incidentsFor(night).find(
      (caseFile) => caseFile.id !== incident.id,
    )!
    night = assignTeam(night, incident.id, ['mina', 'sol'])
    night = assignTeam(night, other.id, ['imani', 'kit'])
    const done = resolveDispatch(assignPlayerCase(night, incident.id))
    const report = done.reports.find((entry) => entry.caseId === incident.id)!
    assert.ok(
      Object.values(realNightCase(incident.id)!.consequences).some((text) =>
        report.text.startsWith(text),
      ),
      `${incident.id} resolves with its own consequence`,
    )
    assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(done))), done)
    assert.ok(PROM_ART_PROMPTS[`incidents/${incident.id}`])
  }
}

// Twelve next-tier cases are authored, selectable, persistent and distinct.
// Their personal tactics alter rescue odds and unlock evidence-led power secrets.
assert.equal(FIRST_WAVE_MISSIONS.length, 12)
assert.equal(FINAL_NIGHT_MISSIONS.length, 12)
assert.equal(EXPANDED_MISSIONS.length, 24)
assert.equal(FULL_NIGHT_DECK.length, 24)
assert.equal(COMPLETE_NIGHT_DECK.length, 36)
assert.equal(
  new Set(COMPLETE_NIGHT_DECK.map((caseFile) => caseFile.id)).size,
  36,
)
assert.equal(new Set(FULL_NIGHT_DECK.map((incident) => incident.id)).size, 24)
const fullCaseTitles = new Set<string>()
for (const mission of EXPANDED_MISSIONS) {
  assert.ok(
    typeof mission.incident.id === 'string' && mission.incident.id.length > 5,
  )
  assert.ok(
    typeof mission.incident.title === 'string' &&
      mission.incident.title.length > 12,
  )
  assert.ok(
    typeof mission.incident.site === 'string' &&
      mission.incident.site.length > 6,
  )
  assert.ok(typeof mission.incident.need === 'string')
  assert.ok(typeof mission.incident.allegiance === 'string')
  assert.equal(expandedMissionFor(mission.incident.id), mission)
  assert.ok(mission.briefing.length > 140)
  assert.ok(mission.refused.length > 140)
  assert.ok(mission.secret.length > 125)
  assert.ok(mission.tactics.rescue.length > 20)
  assert.ok(mission.tactics.investigate.length > 20)
  assert.ok(!fullCaseTitles.has(mission.incident.title))
  fullCaseTitles.add(mission.incident.title)
  assert.ok([3, 4, 5].includes(mission.incident.risk))
  for (const outcome of ['honors', 'pass', 'partial', 'failed'] as const)
    assert.ok(
      mission.consequences[outcome].length > 135,
      `${mission.incident.id} has bespoke ${outcome} prose`,
    )
  assert.equal(realNightCase(mission.incident.id)?.briefing, mission.briefing)
  assert.ok(PROM_ART_PROMPTS[`incidents/${mission.incident.id}`])
}
const newTeamRoutes = [
  ['frog-serum', 'kit', 'drift'],
  ['mirror-court', 'imani', 'jo'],
  ['granny-shuttle', 'veda', 'mara'],
  ['halo-contract', 'sol', 'jo'],
] as const
for (const [caseId, first, second] of newTeamRoutes) {
  const special = missionRoute(caseId, [first, second])
  assert.ok(special?.boost, `${caseId} has a real named two-person solution`)
  assert.ok(special!.result.length > 120)
  assert.equal(missionRoute(caseId, [first]), null)
}
assert.ok(missionReaction('drift', 'frog-serum').line.includes('Dr. Frog'))
assert.ok(missionReaction('veda', 'granny-shuttle').line.includes('woman'))
{
  const template = {
    ...startFullAcademy('biotech', 33),
    incidentDeckVersion: 3 as const,
  }
  // Archived 24-case save keeps frog-serum on night four.
  let night: AcademyRun = { ...template, day: 4, phase: 'dispatch' }
  assert.ok(incidentsFor(night).some((mission) => mission.id === 'frog-serum'))
  assert.equal(selectMissionApproach(night, 'frog-serum', 'investigate'), night)
  night = assignPlayerCase(night, 'frog-serum')
  const rescueOdds = dispatchChance(night, 'frog-serum', [])
  const investigation = selectMissionApproach(
    night,
    'frog-serum',
    'investigate',
  )
  assert.equal(investigation.missionApproach, 'investigate')
  assert.ok(rescueOdds >= dispatchChance(investigation, 'frog-serum', []))
  assert.equal(missionSecretFor(investigation, 'frog-serum'), null)
  assert.equal(
    selectMissionApproach(investigation, 'monorail', 'investigate'),
    investigation,
  )
  assert.equal(
    restoreAcademy({
      ...investigation,
      missionApproach: 'erase',
    }),
    null,
  )
  assert.equal(restoreAcademy({ ...night, missionClues: ['not-real'] }), null)
  const prepared = { ...night, missionClues: ['mirror-court'] }
  assert.ok(missionSecretFor(prepared, 'frog-serum'))
  assert.ok(
    dispatchChance(prepared, 'frog-serum', []) >=
      dispatchChance(night, 'frog-serum', []),
  )
  let successfulInvestigation: AcademyRun | undefined
  let solvedSecret: AcademyRun | undefined
  for (let offset = 0; offset < 36; offset++) {
    const candidate = { ...night, seed: 33 + offset * 24 }
    const investigated = resolveDispatch(
      selectMissionApproach(candidate, 'frog-serum', 'investigate'),
    )
    if (
      !successfulInvestigation &&
      investigated.reports.find(
        (report) => report.caseId === 'frog-serum' && report.grade !== 'failed',
      )
    ) {
      successfulInvestigation = investigated
    }
    const secretRun = resolveDispatch({
      ...candidate,
      missionClues: ['mirror-court'],
    })
    if (
      !solvedSecret &&
      secretRun.reports.some(
        (report) =>
          report.caseId === 'frog-serum' &&
          report.text.includes('POWER SECRET:'),
      )
    )
      solvedSecret = secretRun
    if (successfulInvestigation && solvedSecret) break
  }
  assert.ok(successfulInvestigation, 'investigation can succeed')
  assert.ok(successfulInvestigation!.missionClues?.includes('frog-serum'))
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(successfulInvestigation))))
  assert.ok(solvedSecret, 'prior evidence plus matching power reveals secret')
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(solvedSecret))))
  const reset = assignPlayerCase(investigation, 'ghost-ticket')
  assert.equal(
    reset,
    investigation,
    'cannot switch to a mission not offered tonight',
  )
  const reroute = assignPlayerCase(
    investigation,
    incidentsFor(investigation)[1]!.id,
  )
  assert.equal(reroute.missionApproach, 'rescue')
  assert.equal(
    restoreAcademy(JSON.parse(JSON.stringify(reroute)))?.playerCaseId,
    reroute.playerCaseId,
  )
  const previousDeck = {
    ...template,
    incidentDeckVersion: 2 as const,
    missionClues: undefined,
  }
  assert.equal(incidentDeck(previousDeck).length, 12)
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(previousDeck))))
}

// Last twelve cases belong to the live 36-case run, not the archived decks.
const finalTeamRoutes = [
  ['promise-stairs', 'imani', 'jo'],
  ['mascot-uprising', 'drift', 'kit'],
  ['future-graduates', 'nix', 'mara'],
  ['double-lighthouse', 'ash', 'tessel'],
  ['cloud-zoo', 'drift', 'kit'],
  ['shield-auction', 'mina', 'sol'],
] as const
for (const [mission, first, second] of finalTeamRoutes) {
  const route = missionRoute(mission, [first, second])
  assert.equal(route?.boost, 2)
  assert.ok(route!.result.length > 130)
  assert.equal(missionRoute(mission, [first]), null)
}
for (const mission of FINAL_NIGHT_MISSIONS) {
  const incident = mission.incident
  const starting = startFullAcademy(incident.need, 31)
  const day = [...Array(24).keys()]
    .map((i) => i + 1)
    .find((day) =>
      incidentsFor({ ...starting, day }).some(
        (item) => item.id === incident.id,
      ),
    )
  assert.ok(day, `${incident.id} must appear during the campaign`)
  assert.equal(new Set(Object.values(mission.consequences)).size, 4)
  const night: AcademyRun = { ...starting, day: day!, phase: 'dispatch' }
  const led = assignPlayerCase(night, incident.id)
  assert.equal(led.playerCaseId, incident.id)
  const investigation = selectMissionApproach(led, incident.id, 'investigate')
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(investigation))))
  const previous = FIRST_WAVE_MISSIONS.find(
    (entry) => entry.thread === mission.thread,
  )!
  assert.ok(previous)
  assert.equal(missionSecretFor(investigation, incident.id), null)
  const prepared = { ...investigation, missionClues: [previous.incident.id] }
  assert.equal(missionSecretFor(prepared, incident.id), mission.secret)
  assert.ok(
    dispatchChance(prepared, incident.id, []) >=
      dispatchChance(investigation, incident.id, []),
  )
  const resolved = resolveDispatch(prepared)
  const report = resolved.reports.find((r) => r.caseId === incident.id)!
  assert.ok(report.text.startsWith(mission.consequences[report.grade]))
  const morning = nextSchoolDay(resolved)
  assert.ok(
    morning.scene.includes(nightCaseMorning(incident.id, report.grade, false)!),
  )
  assert.ok(morning.scene.includes(report.grade))
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(resolved))))
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(morning))))
}
{
  const allVersions = [undefined, 2, 3, 4] as const
  const expectedSizes = [6, 12, 24, 36]
  const fresh = startFullAcademy('kinetic', 31)
  for (const [i, version] of allVersions.entries()) {
    const historic = { ...fresh, incidentDeckVersion: version }
    assert.equal(incidentDeck(historic).length, expectedSizes[i])
    assert.ok(restoreAcademy(JSON.parse(JSON.stringify(historic))))
  }
  assert.equal(
    restoreAcademy({
      ...fresh,
      missionClues: ['detention-moon', 'detention-moon'],
    }),
    null,
  )
  assert.equal(
    restoreAcademy({
      ...fresh,
      missionClues: ['unlisted-night-case'],
    }),
    null,
  )
}

// Opening dramatic contract: two monologue nights, then two emergencies and
// an earned friend who can split coverage or focus one spectacular rescue.
{
  let opening = startFullAcademy('kinetic', 18)
  assert.equal(opening.patrolOpening, 1)
  assert.deepEqual(opening.contacts, [])
  for (const day of [1, 2]) {
    const night = { ...opening, day, phase: 'dispatch' as const }
    assert.equal(incidentsFor(night).length, 1)
    assert.ok(nightPatrolBeat(night)?.text.includes('"'))
    const player = assignPlayerCase(night, incidentsFor(night)[0]!.id)
    assert.equal(player.playerCaseId, incidentsFor(night)[0]!.id)
    assert.equal(resolveDispatch(player).phase, 'debrief')
  }
  opening = visitCitySite({ ...opening, day: 3 }, 'academy-roof')
  opening = chooseEncounter(opening, encounterFor(opening).options[0]!.id)
  assert.equal(opening.phase, 'dispatch')
  assert.equal(incidentsFor(opening).length, 2)
  const friend = openingNightFriend(opening.seed)
  assert.deepEqual(knownContacts(opening), [friend.id])
  assert.ok(nightPatrolBeat(opening)?.text.includes(friend.name))
  const [primary, secondary] = incidentsFor(opening)
  const split = planThirdNight(opening, primary!.id, 'split')
  assert.equal(split.assignments[0]!.caseId, secondary!.id)
  assert.deepEqual(split.assignments[0]!.students, [friend.id])
  const splitReports = resolveDispatch(split).reports
  assert.equal(splitReports.length, 2)
  assert.ok(splitReports.every((entry) => entry.grade !== 'failed'))
  const focus = planThirdNight(opening, primary!.id, 'concentrate')
  assert.equal(focus.assignments[0]!.caseId, primary!.id)
  const focusedReports = resolveDispatch(focus).reports
  assert.equal(
    focusedReports.find((entry) => entry.caseId === primary!.id)?.grade,
    'honors',
  )
  assert.equal(
    focusedReports.find((entry) => entry.caseId === secondary!.id)?.grade,
    'failed',
  )
  assert.ok(
    focusedReports
      .find((entry) => entry.caseId === secondary!.id)
      ?.text.includes('decline') ||
      focusedReports.find((entry) => entry.caseId === secondary!.id)?.text
        .length,
  )
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(focus))))
}

// District night patrol is a real alternative to the dispatch board.
assert.equal(PATROL_ZONES.length, 4)
assert.equal(PATROL_SCENE_COUNT, 12)
const patrolTitles = new Set<string>()
const patrolChoices = new Set<string>()
for (const zone of PATROL_ZONES) {
  assert.ok(CITY_SITES.some((site) => site.id === zone.siteId))
  for (const day of [4, 5, 6]) {
    const scene = patrolSceneFor(71, day, zone.id)
    assert.ok(scene.scene.length > 135)
    patrolTitles.add(scene.title)
    for (const option of scene.choices) {
      assert.ok(option.label.length > 24)
      assert.ok(option.result.length > 110)
      assert.ok(!patrolChoices.has(option.id))
      patrolChoices.add(option.id)
    }
  }
}
assert.equal(patrolTitles.size, 12)
assert.equal(patrolChoices.size, 24)
{
  const dayFour: AcademyRun = {
    ...startFullAcademy('kinetic', 71),
    day: 4,
    phase: 'dispatch',
  }
  assert.equal(dayFour.contacts?.length, 0)
  const zone = PATROL_ZONES[0]!
  const scene = patrolSceneFor(dayFour.seed, dayFour.day, zone.id)
  assert.equal(patrolOptionsFor(dayFour, zone.id).length, 2)
  assert.equal(chooseNightPatrol(dayFour, zone.id, 'nonsense'), dayFour)
  assert.equal(
    chooseNightPatrol({ ...dayFour, day: 3 }, zone.id, scene.choices[0]!.id)
      .nightPatrol,
    undefined,
  )
  const chosen = chooseNightPatrol(dayFour, zone.id, scene.choices[0]!.id)
  assert.equal(chosen.nightPatrol?.zone, zone.id)
  assert.equal(chosen.playerCaseId, null)
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(chosen))))
  assert.equal(
    restoreAcademy({
      ...chosen,
      nightPatrol: { ...chosen.nightPatrol!, choiceId: 'unknown' },
    }),
    null,
  )
  const result = resolveDispatch(chosen)
  assert.equal(result.phase, 'debrief')
  assert.equal(result.patrolHistory?.length, 1)
  assert.equal(
    result.reports.filter((entry) => entry.caseId.startsWith('patrol-')).length,
    1,
  )
  assert.ok(
    result.reports.some((entry) => entry.text === scene.choices[0]!.result),
  )
  assert.equal(result.academyStanding, scene.choices[0]!.standing)
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(result))))
  assert.equal(
    restoreAcademy({
      ...result,
      patrolHistory: [
        {
          day: 4,
          zone: 'academy',
          encounterId: 'invented',
          choiceId: scene.choices[0]!.id,
        },
      ],
    }),
    null,
  )
  const morning = nextSchoolDay(result)
  assert.equal(morning.day, 5)
  assert.ok(morning.scene.includes('overnight decision'))
  const secretUnclaimed = patrolOptionsFor(morning, zone.id)
  assert.equal(secretUnclaimed.length, 2)
  const trusted = {
    ...morning,
    contacts: ['kit' as StudentId],
    phase: 'dispatch' as const,
  }
  assert.equal(patrolOptionsFor(trusted, zone.id).length, 3)
  const secret = PATROL_SECRETS[zone.id].choice
  const hidden = chooseNightPatrol(trusted, zone.id, secret.id)
  assert.equal(hidden.nightPatrol?.choiceId, secret.id)
  const solved = resolveDispatch(hidden)
  assert.ok(
    solved.reports.some(
      (report) =>
        report.caseId.startsWith('patrol-') && report.grade === 'honors',
    ),
  )
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(solved))))
  const rerouted = assignPlayerCase(hidden, incidentsFor(hidden)[0]!.id)
  assert.equal(
    rerouted.nightPatrol,
    null,
    'taking a named emergency cancels district patrol',
  )
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(rerouted))))
  for (const other of PATROL_ZONES.slice(1)) {
    const otherScene = patrolSceneFor(dayFour.seed, dayFour.day, other.id)
    const outing = resolveDispatch(
      chooseNightPatrol(dayFour, other.id, otherScene.choices[1]!.id),
    )
    assert.ok(
      outing.reports.some((report) => report.caseId.startsWith('patrol-')),
    )
    assert.equal(outing.cityStanding, otherScene.choices[1]!.standing)
  }
  assert.ok(
    nightPatrolBeat({ ...morning, phase: 'dispatch' })?.text.includes(
      'Last night',
    ),
  )
}

// Untouched thirty-day runs that go back to old haunts. `honest` exposes every
// accomplice it is offered and takes the first option; otherwise the run takes
// the last option and never exposes anyone.
function playThirtyDays(seed: number, honest: boolean): AcademyRun {
  let run = startFullAcademy('kinetic', seed)
  for (let day = 1; day <= 29; day++) {
    const due = CITY_SITES.find(
      (site) => (run.visitedDays?.[site.id] ?? 99) <= day - 7,
    )
    const fresh = CITY_SITES.find((site) => !run.visitedDays?.[site.id])
    run = visitCitySite(run, (due ?? fresh ?? CITY_SITES[0]!).id)
    assert.equal(run.phase, 'campus')
    const options = encounterFor(run).options
    const pick = honest
      ? (options.find((option) => option.id.endsWith('-expose')) ?? options[0]!)
      : (options.filter((option) => !option.id.endsWith('-expose')).at(-1) ??
        options[0]!)
    run = chooseEncounter(run, pick.id)
    if (emergencyContact(run)) run = callEmergencyVolunteer(run)
    for (const incident of incidentsFor(run)) {
      const picked = knownContacts(run).find(
        (id) =>
          studentAvailable(run, id) &&
          !run.assignments.some((entry) => entry.students.includes(id)),
      )
      if (picked) run = assignTeam(run, incident.id, [picked])
    }
    run = resolveDispatch(assignPlayerCase(run, incidentsFor(run)[0]!.id))
    assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(run))), run)
    run = nextSchoolDay(run)
  }
  assert.equal(run.phase, 'finale')
  return run
}
{
  const returnTitles = Object.values(RETURN_VISITS).map((card) => card.title)
  const run = playThirtyDays(4242, true)
  const revisits = run.log.filter((line) =>
    returnTitles.some((title) => line.includes(title)),
  )
  assert.ok(revisits.length >= 3, 'return scenes are reachable in play')
}

// The two endings added in t-020, each reached from an untouched seed.
assert.equal(PROM_ENDINGS.length, 16)
assert.equal(
  PROM_ENDINGS.filter((title) => !SIMULATION_ENDINGS.includes(title)).length,
  12,
)
assert.equal(new Set(realEndingsSeen).size >= 3, true)
for (const seed of [1, 42, 4242]) {
  const honest = playThirtyDays(seed, true)
  assert.equal(honest.plotEvidence?.length, 3)
  const dark = finishAcademy(honest, 'evacuate')
  assert.ok(
    ['THE TRANSMITTER GOES DARK', 'A CEASEFIRE AT DAWN'].includes(dark.ending!),
  )
  assert.ok(dark.scene.includes('shield towers fall dark'))
  assert.equal(
    finishAcademy(honest, 'protect').ending,
    'THE LAST DANCE LEAVES BY BOAT',
  )
  assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(dark))), dark)

  const ruthless = playThirtyDays(seed, false)
  assert.equal(ruthless.plotEvidence?.length ?? 0, 0)
  for (const choice of ['protect', 'command', 'evacuate'] as const) {
    const lost = finishAcademy(ruthless, choice)
    assert.equal(lost.ending, 'THE SHIELD CHANGES HANDS')
    assert.ok(lost.scene.includes('new owner'))
  }
  assert.equal(finishAcademy(ruthless, 'share').ending, 'THE BROKEN GRID')
  const oneLead = finishAcademy(
    { ...ruthless, plotEvidence: honest.plotEvidence!.slice(0, 1) },
    'command',
  )
  assert.notEqual(oneLead.ending, 'THE SHIELD CHANGES HANDS')
}
for (const ending of PROM_ENDINGS) {
  assert.ok(PROM_ENDING_ROUTES[ending].length > 40)
  const key = endingArtKey(ending)
  assert.ok(promArt(key) || PROM_ART_PROMPTS[key], `${ending} art or prompt`)
}
// The original twelve companions have all three mission-reaction renders.
// The four newly playable companions have prompts, but are not shipped until
// their Krea 2 results are exported and the final URLs verified.
for (const student of STUDENTS) {
  for (const mood of ['positive', 'neutral', 'negative']) {
    const key = studentArtKey(student.id) + '-' + mood
    if (STUDENTS.indexOf(student) < 12) {
      assert.ok(promArt(key), student.id + mood)
    } else {
      assert.ok(
        promArt(key) || (PROM_ART_PROMPTS[key]?.length ?? 0) > 120,
        `${student.id} ${mood} must have a painted asset or a literal art request`,
      )
    }
  }
}
for (const villain of CAMPAIGN_VILLAINS)
  assert.ok(promArt(villainArtKey(villain.name)), villain.name)
assert.equal(
  SIGNATURE_POWERS.filter((p) => !promArt(identityArtKey(p.id, 'student')))
    .map((p) => p.id)
    .join(),
  'mutant-air',
)
// The existing 48 identity outcome paintings are reused in art-led surfaces.
// The stable original art key and old save signature never change.
let shippedHeroFaces = 0
let shippedVillainFaces = 0
for (const identity of SIGNATURE_POWERS) {
  const hero = identityArtwork(identity.id, 'hero')
  const villain = identityArtwork(identity.id, 'villain')
  if (hero) shippedHeroFaces++
  if (villain) shippedVillainFaces++
  for (const form of ['hero', 'villain'] as const) {
    const original = identityArtKey(identity.id, form)
    assert.equal(identityArtCandidateKeys(identity.id, form)[0], original)
    const candidate = identityArtCandidateKeys(identity.id, form).find((key) =>
      reviewedIdentityArtwork(key),
    )
    assert.equal(
      identityArtwork(identity.id, form),
      candidate ? promArt(candidate) : null,
    )
    assert.equal(
      identityDisplayArtKey(identity.id, form),
      candidate ?? (isRejectedIdentityArt(original) ? '' : original),
    )
  }
}
// Shipped media is not automatically canon-safe: quarantine the 23 noncanonical WebPs
// personally inspected against the permanently authored identity catalog.
assert.equal(Object.keys(REJECTED_IDENTITY_ART).length, 23)
assert.equal(
  new Set(Object.values(REJECTED_IDENTITY_ART).map((entry) => entry.blobSha))
    .size,
  23,
)
for (const [key, rejection] of Object.entries(REJECTED_IDENTITY_ART)) {
  assert.ok(promArt(key), key + ' is physically exported despite rejection')
  assert.equal(rejection.blobSha.length, 40)
  assert.ok(rejection.reason.length > 40)
  assert.equal(reviewedIdentityArtwork(key), null)
}
assert.equal(
  REJECTED_IDENTITY_ART['identities/accident-fire/hero'].blobSha,
  '226bb5540aefd1e1232a79e2a53dc9cd672b4ed7',
)
assert.equal(reviewedIdentityArtwork('identities/accident-fire/hero'), null)
assert.equal(
  identityArtwork('accident-fire', 'hero'),
  promArt('identities/accident-fire/outcomes/hero'),
  'Backdraft uses his original heat-shield rescue scene instead of the speedster suit',
)
assert.equal(
  identityDisplayArtKey('accident-fire', 'hero'),
  'identities/accident-fire/outcomes/hero',
)
assert.equal(
  identityArtwork('accident-fire', 'villain'),
  promArt('identities/accident-fire/villain'),
)
// Each additional quarantine is backed by direct inspection of the committed
// WebP source bytes against CAST_LOOKS, with its immutable Git blob receipt.
for (const [signature, variant, sourceSha] of [
  ['mutant-earth', 'student', '70a9ba5b3ab9e9cdd049c233bb74f342175cfe90'],
  ['mutant-earth', 'betrayal', 'e89d0df69603f202badbd8a0afa6483dc13e18ab'],
  ['mutant-earth', 'partner', '2531006472bcfd4f506bbec122864b8b213c349d'],
  ['mutant-discipline', 'student', 'e06466e6e83174c037674faba6dce7f60c5a1eb0'],
  ['mutant-discipline', 'betrayal', '1cb6050fa5ba09e4afbb6c88bd82a010ff1e6e90'],
  ['mutant-discipline', 'partner', '9ccd3466b0213339ea475dc749e986b8dfea9378'],
  ['alien-discipline', 'student', '7ef76624bd4dde733b952ca320dce18d79bac1e2'],
  ['alien-discipline', 'betrayal', '909c1e1a996c58e7965dca885128b806c9da9fa6'],
  ['alien-discipline', 'partner', '5f4e8fe37ea330a151705aa6419792371598c918'],
] as const) {
  const key = `identities/${signature}/outcomes/${variant}` as const
  assert.equal(REJECTED_IDENTITY_ART[key].blobSha, sourceSha, key)
  assert.equal(reviewedIdentityArtwork(key), null, key)
}
for (const variant of ['student', 'betrayal', 'partner'] as const) {
  assert.equal(
    reviewedIdentityArtwork(`identities/mutant-discipline/outcomes/${variant}`),
    null,
  )
  assert.equal(
    reviewedIdentityArtwork(`identities/alien-discipline/outcomes/${variant}`),
    null,
  )
  assert.equal(
    reviewedIdentityArtwork(`identities/mutant-earth/outcomes/${variant}`),
    null,
  )
}
assert.equal(
  shippedHeroFaces,
  47,
  '47 canon-safe hero pictures, one quarantined',
)
assert.equal(shippedVillainFaces, 47, '47 canon-safe villain pictures')
assert.equal(
  identityArtwork('psychic-discipline', 'villain'),
  promArt('identities/psychic-discipline/student'),
)
assert.equal(
  REJECTED_IDENTITY_ART['identities/mutant-discipline/outcomes/hero'].blobSha,
  '9fe7f31615b0106d2e9afc46a00ce2f2e4763b54',
)
assert.equal(
  identityArtwork('mutant-discipline', 'hero'),
  promArt('identities/mutant-discipline/student'),
  'Asha remains naturally four-armed in the hero art slot',
)
assert.equal(
  REJECTED_IDENTITY_ART['identities/mutant-discipline/outcomes/villain']
    .blobSha,
  '90f040d2ecf256ad8aa2406bcbf26f0285cc4880',
)
assert.equal(
  identityArtwork('mutant-discipline', 'villain'),
  promArt('identities/mutant-discipline/student'),
  'Asha remains naturally four-armed in the villain art slot',
)
assert.equal(
  identityArtwork('tech-genius', 'hero'),
  promArt('identities/tech-genius/student'),
)
assert.equal(
  identityArtwork('tech-genius', 'villain'),
  promArt('identities/tech-genius/student'),
)
assert.equal(
  identityArtwork('alien-discipline', 'hero'),
  promArt('identities/alien-discipline/student'),
)
assert.equal(
  identityArtwork('alien-discipline', 'villain'),
  promArt('identities/alien-discipline/student'),
)
assert.equal(
  REJECTED_IDENTITY_ART['identities/magic-earth/outcomes/hero'].blobSha,
  '9e0b1de1d8a1faae9ecc837cdc69b66c5412511d',
)
assert.equal(
  REJECTED_IDENTITY_ART['identities/magic-earth/outcomes/villain'].blobSha,
  '51de02cf69ae90da0bbc6f61524a61c1bd33de03',
)
for (const form of ['hero', 'villain'] as const) {
  assert.equal(
    identityArtwork('magic-earth', form),
    promArt('identities/magic-earth/student'),
    'Granny Mayhem must use her canonical elderly painting instead of a child',
  )
}
for (const form of ['student', 'hero', 'villain'] as const) {
  assert.equal(identityArtwork('mutant-earth', form), null)
}
// Comic reveals and authored stage art must not bypass the identity review.
for (const form of ['hero', 'villain'] as const) {
  assert.equal(
    comicIntroArt(comicIntroFor('tech-genius', form)),
    promArt('identities/tech-genius/student'),
  )
  assert.equal(
    comicIntroArt(comicIntroFor('alien-discipline', form)),
    promArt('identities/alien-discipline/student'),
  )
  assert.equal(comicIntroArt(comicIntroFor('mutant-earth', form)), null)
}

assert.equal(
  identityArtKey('accident-earth', 'hero'),
  'identities/accident-earth/hero',
  'stable original art key preserved',
)

for (const vow of ['shelter', 'unmask', 'claim'])
  assert.ok(promArt('vows/' + vow), vow)
// Every identity's outcome scenes (personalOutcomeArt, personalOutcomeArtKey)
// ship, except two held back for a re-render (franchise look-alikes).
assert.deepEqual(
  SIGNATURE_POWERS.flatMap((p) =>
    ['student', 'hero', 'villain', 'partner', 'betrayal']
      .map((form) => `identities/${p.id}/outcomes/${form}`)
      .filter((key) => !promArt(key)),
  ),
  [
    'identities/tech-genius/outcomes/student',
    'identities/psychic-discipline/outcomes/villain',
  ],
)
// The two later real-prom endings ship their own plates (main-game standard item 6).
for (const ending of [
  'THE SHIELD CHANGES HANDS',
  'THE TRANSMITTER GOES DARK',
] as const) {
  const plate = promArt(endingArtKey(ending))
  assert.equal(plate, `/comet-city-academy/endings/${slugify(ending)}.webp`)
  assert.ok(
    existsSync(new URL(`../../public${plate}`, import.meta.url)),
    `${plate} is committed`,
  )
}
// A stand-in only covers an ending still waiting on its own painting.
for (const [ending, plate] of Object.entries(ENDING_STAND_INS)) {
  assert.ok(PROM_ENDINGS.includes(ending as (typeof PROM_ENDINGS)[number]))
  assert.ok(promArt(plate), plate)
  assert.ok(PROM_ART_PROMPTS[endingArtKey(ending)], ending)
}

// Return visits: every landmark has its own second scene a week later.
assert.equal(Object.keys(RETURN_VISITS).length, CITY_SITES.length)
{
  const optionIds = new Set<string>()
  const titles = new Set<string>()
  for (const site of CITY_SITES) {
    const card = RETURN_VISITS[site.id]
    titles.add(card.title)
    assert.ok(card.scene.length > 120)
    assert.equal(card.options.length, 2)
    for (const option of card.options) {
      assert.ok(!optionIds.has(option.id))
      optionIds.add(option.id)
      assert.ok(option.id.startsWith('return-'))
      assert.ok(option.text.length > 90)
    }
    assert.ok(PROM_ART_PROMPTS[`returns/${site.id}`], `${site.id} return art`)
    const base = startFullAcademy('kinetic', 7)
    const first = visitCitySite({ ...base, day: 7, phase: 'map' }, site.id)
    assert.notEqual(encounterFor(first).title, card.title)
    const back = visitCitySite(
      { ...base, day: 14, phase: 'map', visitedDays: { [site.id]: 7 } },
      site.id,
    )
    assert.equal(back.phase, 'campus')
    const scene = encounterFor(back)
    assert.equal(scene.title, card.title)
    assert.ok(scene.scene.includes('day 7'))
    const [good, bad] = card.options
    const helped = chooseEncounter(back, good!.id)
    const used = chooseEncounter(back, bad!.id)
    assert.equal(helped.phase, 'dispatch')
    assert.ok(helped.influence > used.influence)
    assert.ok(
      (helped.cityStanding ?? 0) + (helped.academyStanding ?? 0) >
        (used.cityStanding ?? 0) + (used.academyStanding ?? 0),
    )
    assert.equal(helped.visitedDays?.[site.id], 14)
    assert.ok(helped.log.at(-1)!.includes(card.title))
    assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(helped))), helped)
  }
  assert.equal(titles.size, CITY_SITES.length)
}

// The final story band adds twelve distinct return cards without changing saves.
{
  const titles = new Set<string>()
  const optionIds = new Set<string>()
  assert.equal(Object.keys(LATE_LOCATIONS).length, 12)
  for (const site of CITY_SITES) {
    const first =
      districtEncounterFor(site.id) ?? ENCOUNTERS[site.encounterIndex!]!
    titles.add(first.title)
    titles.add(RETURN_VISITS[site.id].title)
    const late = LATE_LOCATIONS[site.id]
    if (!late) continue
    titles.add(late.card.title)
    assert.equal(lateLocationFor(site.id, 20, 13), undefined)
    assert.equal(lateLocationFor(site.id, 25, undefined), undefined)
    assert.equal(lateLocationFor(site.id, 25, 19), undefined)
    assert.equal(lateLocationFor(site.id, 25, 18), late)
    assert.ok(PROM_ART_PROMPTS[`late-returns/${site.id}`])
    const base = startFullAcademy('kinetic', 7)
    const prior = visitCitySite(
      { ...base, day: 14, phase: 'map', visitedDays: { [site.id]: 7 } },
      site.id,
    )
    assert.equal(encounterFor(prior).title, RETURN_VISITS[site.id].title)
    const fresh = visitCitySite({ ...base, day: 25, phase: 'map' }, site.id)
    assert.equal(encounterFor(fresh).title, first.title)
    const back = visitCitySite(
      { ...base, day: 25, phase: 'map', visitedDays: { [site.id]: 18 } },
      site.id,
    )
    assert.equal(encounterFor(back).title, late.card.title)
    const [good, bad] = late.card.options
    for (const option of late.card.options) {
      assert.ok(!optionIds.has(option.id))
      optionIds.add(option.id)
      assert.ok(option.text.length > 90)
    }
    const helped = chooseEncounter(back, good!.id)
    const used = chooseEncounter(back, bad!.id)
    assert.equal(helped.phase, 'dispatch')
    assert.ok(helped.influence > used.influence)
    assert.equal(helped.visitedDays?.[site.id], 25)
    assert.ok(helped.log.at(-1)!.includes(late.card.title))
    assert.deepEqual(restoreAcademy(JSON.parse(JSON.stringify(helped))), helped)
  }
  assert.equal(titles.size, 60)
  assert.equal(optionIds.size, 24)
}

// t-013: every classmate is reachable in week one, injured friends can be
// visited instead of treated, compatibility is visible and consequential, and
// a three-person route is negotiated beat by beat with every adult consenting.
{
  const playable = SOCIAL_CAST.filter((person) => person.romanceable)
  assert.ok(SOCIAL_CAST.every((person) => person.pronouns && person.voice))
  assert.equal(
    new Set(SOCIAL_CAST.map((person) => person.voice)).size,
    SOCIAL_CAST.length,
  )
  assert.equal(
    new Set(SOCIAL_CAST.map((person) => person.bedside)).size,
    SOCIAL_CAST.length,
  )
  assert.ok(!SOCIAL_CAST.some((person) => person.id === 'veda'))
  for (const person of playable) {
    assert.ok(person.compatibility.length >= 2, person.id)
    for (const rule of person.compatibility)
      assert.ok(
        rule.form || rule.vow || rule.power || rule.dangerAbove !== undefined,
        `${person.id} rule needs a condition`,
      )
  }
  assert.equal(
    compatibilityFor('mina', { form: 'villain' }).chemistry,
    'closed',
  )
  assert.equal(
    compatibilityFor('mina', { vow: 'shelter' }).chemistry,
    'kindred',
  )
  assert.equal(compatibilityFor('mina', { vow: 'claim' }).chemistry, 'wary')
  assert.equal(
    compatibilityFor('mina', { vow: 'shelter', form: 'villain' }).chemistry,
    'closed',
  )
  assert.equal(compatibilityFor('imani', { danger: 13 }).chemistry, 'closed')
  assert.equal(
    compatibilityFor('nix', { power: 'spatial' }).chemistry,
    'kindred',
  )
  assert.equal(compatibilityFor('nix').chemistry, 'curious')
  assert.equal(compatibilityFor('sol').chemistry, 'closed')

  const roundTrip = (run: AcademyRun) => {
    const saved = JSON.parse(JSON.stringify(run))
    assert.deepEqual(restoreAcademy(saved), saved)
  }
  const toMap = (run: AcademyRun, day: number): AcademyRun => ({
    ...run,
    day,
    phase: 'map',
  })
  const night = (run: AcademyRun): AcademyRun => {
    const done = resolveDispatch(
      assignPlayerCase(run, incidentsFor(run)[0]!.id),
    )
    assert.equal(done.phase, 'debrief')
    const saved = JSON.parse(JSON.stringify(done))
    assert.deepEqual(restoreAcademy(saved), saved)
    return nextSchoolDay(done)
  }

  // Wary chemistry asks for one more conversation, never a purchase.
  let wary = startFullAcademy('kinetic', 5, undefined, 'claim')
  wary = socialize(toMap(wary, 2), 'mina', 'listen')
  wary = socialize(toMap(wary, 3), 'mina', 'help')
  wary = socialize(toMap(wary, 4), 'mina', 'invite')
  assert.equal(wary.relationships?.connections.mina?.trust, 3)
  const tooSoon = toMap(wary, 5)
  assert.deepEqual(socialize(tooSoon, 'mina', 'date'), tooSoon)
  wary = socialize(tooSoon, 'mina', 'listen')
  wary = socialize(toMap(wary, 6), 'mina', 'date')
  assert.equal(wary.relationships?.romance, 'mina')
  roundTrip(wary)
  const kindred = socialChoices(
    {
      connections: { mina: { trust: 3, helped: true, romance: false } },
      days: [],
    },
    'mina',
    4,
    { vow: 'shelter' },
  ).find((choice) => choice.id === 'invite')
  assert.ok(kindred?.text.includes('Mina trusts people'))

  // Injury: the friend stays out through the next day, and the day action can
  // either treat them (rejoin tonight) or sit with them (trust, still benched).
  const hurt: AcademyRun = {
    ...toMap(startFullAcademy('empathy', 11), 4),
    injuries: { mina: 6 },
  }
  assert.ok(!studentAvailable(hurt, 'mina'))
  assert.deepEqual(
    socialChoices(
      hurt.relationships!,
      'mina',
      4,
      socialContextFor(hurt, 'mina'),
    ).map((choice) => choice.id),
    ['visit'],
  )
  assert.deepEqual(socialize(hurt, 'mina', 'listen'), hurt)
  const visited = socialize(hurt, 'mina', 'visit')
  assert.equal(visited.phase, 'dispatch')
  assert.equal(visited.relationships?.connections.mina?.trust, 1)
  assert.equal(visited.injuries?.mina, 6)
  assert.ok(!studentAvailable(visited, 'mina'))
  assert.ok(visited.scene.includes('Campus Infirmary'))
  roundTrip(visited)
  const treated = tendInfirmary(hurt, 'mina')
  assert.ok(studentAvailable(treated, 'mina'))
  assert.equal(treated.relationships?.connections.mina, undefined)
  const separated: AcademyRun = {
    ...toMap(startFullAcademy('empathy', 11), 21),
    injuries: { mina: 23 },
    betrayal: { day: 20, person: 'mina', status: 'isolated' },
  }
  assert.deepEqual(socialize(separated, 'mina', 'visit'), separated)

  // A clean week one from an untouched seed: romance, then the first beat
  // of The Listening Accord, through real day and night actions.
  let week = startFullAcademy('empathy', 77)
  week = visitCitySite(week, CITY_SITES[0]!.id)
  week = chooseEncounter(week, encounterFor(week).options[0]!.id)
  week = night(week)
  const plan: [StudentId, 'listen' | 'help' | 'invite' | 'date'][] = [
    ['imani', 'listen'],
    ['imani', 'help'],
    ['imani', 'invite'],
    ['imani', 'date'],
  ]
  for (const [person, action] of plan) {
    assert.equal(week.phase, 'map')
    assert.deepEqual(academyTriadOffers(week), [])
    week = socialize(week, person, action)
    assert.equal(week.phase, 'dispatch', `${person} ${action} day ${week.day}`)
    week = night(week)
  }
  assert.equal(week.day, 6)
  assert.equal(week.relationships?.romance, 'imani')
  const early = academyTriadOffers(week)
  assert.equal(early.length, 1)
  assert.ok(early[0]!.waiting?.includes('Nix Venn wants to know you better'))
  assert.deepEqual(early[0]!.options, [])
  assert.deepEqual(negotiateTriad(week, 'listening-accord', 'la-tell'), week)
  week = night(socialize(week, 'nix', 'listen'))
  assert.equal(week.day, 7)
  const preview = academyTriadOffers(week)[0]!
  assert.equal(preview.waiting, null)
  assert.ok(preview.premise.includes('You are dating Imani Vale'))
  assert.deepEqual(
    preview.options.map((option) => option.id),
    ['la-tell', 'la-friends'],
  )
  assert.ok(
    !preview.options.some((option) => /secret|behind|hide/i.test(option.label)),
  )
  week = negotiateTriad(week, 'listening-accord', 'la-tell')
  assert.equal(week.phase, 'dispatch')
  assert.equal(week.relationships?.triads?.['listening-accord']?.step, 1)
  assert.equal(week.relationships?.connections.nix?.romance, false)
  assert.deepEqual(academyTriadOffers(week), [])
  week = night(week)
  assert.equal(week.day, 8)
  assert.deepEqual(academyTriadOffers(week), [])

  // Later beats need a fresh day, each person's own trust and availability.
  let accord = toMap(week, 9)
  const nixHurt = { ...accord, injuries: { nix: 10 } }
  assert.ok(academyTriadOffers(nixHurt)[0]!.waiting?.includes('cannot join'))
  assert.deepEqual(
    negotiateTriad(nixHurt, 'listening-accord', 'la-trust'),
    nixHurt,
  )
  const emergency = { ...accord, danger: 13 }
  assert.ok(academyTriadOffers(emergency)[0]!.waiting?.includes('twelve'))
  accord = negotiateTriad(accord, 'listening-accord', 'la-trust')
  assert.equal(accord.relationships?.connections.nix?.trust, 2)
  assert.equal(accord.relationships?.connections.imani?.trust, 4)
  const lowTrust: AcademyRun = {
    ...toMap(accord, 10),
    relationships: {
      ...accord.relationships!,
      connections: {
        ...accord.relationships!.connections,
        nix: { trust: 1, helped: false, romance: false },
      },
    },
  }
  assert.ok(academyTriadOffers(lowTrust)[0]!.waiting?.includes('trust 2'))
  accord = negotiateTriad(toMap(accord, 10), 'listening-accord', 'la-checkin')
  assert.deepEqual(
    negotiateTriad(toMap(accord, 12), 'listening-accord', 'la-commit'),
    toMap(accord, 12),
  )
  const beforePublic = toMap(accord, 12)
  accord = negotiateTriad(beforePublic, 'listening-accord', 'la-public')
  assert.equal(accord.cityStanding, (beforePublic.cityStanding ?? 0) + 1)
  assert.equal(accord.academyStanding, (beforePublic.academyStanding ?? 0) - 1)
  assert.equal(
    accord.relationships?.triads?.['listening-accord']?.status,
    'negotiating',
  )
  accord = negotiateTriad(toMap(accord, 13), 'listening-accord', 'la-commit')
  const committed = accord.relationships!
  assert.equal(committed.triads?.['listening-accord']?.status, 'committed')
  assert.equal(committed.romance, 'imani')
  assert.equal(committed.connections.nix?.romance, true)
  assert.ok(accord.scene.includes('All three of you said yes'))
  assert.ok(validSocialState(committed, 13))
  roundTrip(accord)
  assert.equal(socialMissionBonus(committed, ['imani', 'nix']), 1)
  assert.equal(socialMissionBonus(committed, ['imani']), 0)
  assert.deepEqual(academyTriadOffers(toMap(accord, 14)), [])
  const names = Object.fromEntries(
    STUDENTS.map((s) => [s.id, s.name]),
  ) as Record<StudentId, string>
  const epilogue = socialFinaleText(committed, names)
  assert.ok(
    epilogue.includes('Imani Vale, Nix Venn and you leave the wreckage'),
  )
  assert.ok(epilogue.includes('Sunday check-in'))
  assert.ok(epilogue.includes('dumplings'))
  assert.ok(epilogue.includes('never needed to ask'))
  for (const separated of ['imani', 'nix'] as const) {
    const before = JSON.stringify(committed)
    const interrupted = socialFinaleText(committed, names, separated)
    assert.ok(
      interrupted.includes('The three-way commitment cannot simply resume'),
    )
    assert.ok(!interrupted.includes('leave the wreckage'))
    assert.ok(!interrupted.includes('Sunday check-in'))
    assert.ok(!interrupted.includes('meets you after the alarms'))
    assert.equal(JSON.stringify(committed), before)
  }
  assert.equal(socialFinaleText(committed, names, 'mina'), epilogue)
  assert.ok(
    finishAcademy(
      { ...accord, day: 30, phase: 'finale' },
      'protect',
    ).scene.includes('said yes to each other out loud'),
  )

  // Either adult can step away without a penalty to the other relationship.
  const nixLeaves = socialize(toMap(accord, 14), 'nix', 'release')
  assert.equal(nixLeaves.relationships?.romance, 'imani')
  assert.equal(nixLeaves.relationships?.connections.nix?.romance, false)
  assert.equal(nixLeaves.relationships?.connections.nix?.trust, 2)
  assert.equal(
    nixLeaves.relationships?.triads?.['listening-accord']?.status,
    'ended',
  )
  roundTrip(nixLeaves)
  const imaniLeaves = socialize(toMap(accord, 14), 'imani', 'release')
  assert.equal(imaniLeaves.relationships?.romance, undefined)
  assert.equal(imaniLeaves.relationships?.connections.nix?.romance, false)
  roundTrip(imaniLeaves)

  // Declining or pausing is respected; the existing couple is untouched.
  assert.deepEqual(
    negotiateTriad(toMap(week, 9), 'listening-accord', 'la-friends'),
    toMap(week, 9),
  )
  const kept = negotiateTriad(
    {
      ...toMap(week, 9),
      relationships: { ...week.relationships!, triads: undefined },
    },
    'listening-accord',
    'la-friends',
  )
  assert.equal(
    kept.relationships?.triads?.['listening-accord']?.status,
    'declined',
  )
  assert.equal(kept.relationships?.romance, 'imani')
  assert.deepEqual(academyTriadOffers(toMap(kept, 10)), [])
  roundTrip(kept)
  const paused = negotiateTriad(toMap(week, 9), 'listening-accord', 'la-wait')
  assert.equal(
    paused.relationships?.triads?.['listening-accord']?.status,
    'paused',
  )
  assert.deepEqual(
    academyTriadOffers(toMap(paused, 10))[0]!.options.map((o) => o.id),
    ['la-resume'],
  )
  const resumed = negotiateTriad(
    toMap(paused, 10),
    'listening-accord',
    'la-resume',
  )
  assert.equal(
    resumed.relationships?.triads?.['listening-accord']?.status,
    'negotiating',
  )
  assert.equal(resumed.relationships?.triads?.['listening-accord']?.step, 1)
  roundTrip(resumed)

  // Forged saves cannot skip a beat, invent a third partner or drop history.
  const forge = (relationships: unknown) =>
    restoreAcademy({ ...accord, relationships })
  const triad = committed.triads!['listening-accord']!
  assert.equal(
    forge({
      ...committed,
      triads: {
        'listening-accord': {
          ...triad,
          choices: ['la-tell', 'la-commit'],
          days: [7, 13],
        },
      },
    }),
    null,
  )
  assert.equal(
    forge({
      ...committed,
      triads: { 'listening-accord': { ...triad, days: [1, 9, 10, 12, 13] } },
    }),
    null,
  )
  assert.equal(
    forge({
      ...committed,
      triads: { 'listening-accord': { ...triad, step: 2 } },
    }),
    null,
  )
  assert.equal(
    forge({
      ...committed,
      connections: {
        ...committed.connections,
        nix: { ...committed.connections.nix!, romance: false },
      },
    }),
    null,
  )
  assert.equal(forge({ ...committed, triads: undefined }), null)
  assert.equal(
    forge({ ...committed, triads: { 'imaginary-route': triad } }),
    null,
  )
  assert.equal(forge({ ...committed, romance: undefined }), null)
  assert.ok(
    validSocialState(
      JSON.parse(JSON.stringify({ connections: {}, days: [2] })),
      2,
    ),
  )
}

// t-002: eight romanceable adults across body and gender diversity, each with
// a playable consent-first route, and two distinct negotiated throuple arcs.
{
  const roundTrip = (run: AcademyRun) => {
    const saved = JSON.parse(JSON.stringify(run))
    assert.deepEqual(restoreAcademy(saved), saved)
  }
  const toMap = (run: AcademyRun, day: number): AcademyRun => ({
    ...run,
    day,
    phase: 'map',
  })
  const romanceable = SOCIAL_CAST.filter((person) => person.romanceable)
  assert.deepEqual(romanceable.map((person) => person.id).sort(), [
    'drift',
    'imani',
    'jo',
    'lark',
    'mara',
    'mina',
    'nix',
    'tessel',
  ])
  const pronouns = new Set(romanceable.map((person) => person.pronouns))
  assert.deepEqual([...pronouns].sort(), ['he/him', 'she/her', 'they/them'])
  for (const set of pronouns)
    assert.ok(romanceable.filter((p) => p.pronouns === set).length >= 2, set)
  const looks = romanceable.map((person) => TEAM_LOOKS[person.id])
  assert.equal(new Set(looks).size, 8)
  assert.ok(looks.some((look) => look.includes('plus-size')))
  assert.ok(looks.some((look) => look.includes('sturdy')))
  assert.ok(looks.some((look) => look.includes('lab-grown')))
  assert.ok(looks.some((look) => look.includes('alien')))
  for (const person of romanceable) {
    const student = STUDENTS.find((entry) => entry.id === person.id)!
    assert.notEqual(student.origin, 'faculty')
    assert.ok(person.compatibility.length >= 2, person.id)
    assert.ok(
      person.compatibility.some((rule) => rule.effect === 'kindred'),
      person.id,
    )
    assert.ok(
      person.compatibility.some((rule) => rule.effect === 'wary'),
      person.id,
    )
  }
  assert.equal(compatibilityFor('mara', { vow: 'claim' }).chemistry, 'closed')
  assert.equal(compatibilityFor('mara', { form: 'hero' }).chemistry, 'wary')
  assert.equal(compatibilityFor('lark', { danger: 19 }).chemistry, 'closed')
  assert.equal(
    compatibilityFor('lark', { form: 'villain' }).chemistry,
    'kindred',
  )
  assert.equal(compatibilityFor('tessel', { danger: 9 }).chemistry, 'wary')
  assert.equal(compatibilityFor('jo', { vow: 'unmask' }).chemistry, 'kindred')
  assert.equal(
    compatibilityFor('drift', { power: 'biotech' }).chemistry,
    'kindred',
  )

  // City adults can be befriended and dated from day two; field roles need
  // them on the night roster first.
  const city = SOCIAL_CAST.filter((person) => person.kind === 'city')
  assert.equal(city.length, 6)
  const bonded = {
    connections: { jo: { trust: 3, helped: true, romance: false } },
    days: [],
  }
  assert.ok(
    !socialChoices(bonded, 'jo', 4).some((choice) => choice.id === 'partner'),
  )
  assert.deepEqual(
    socialChoices(bonded, 'jo', 4, { onRoster: true })
      .map((choice) => choice.id)
      .filter((id) => id === 'partner' || id === 'sidekick'),
    ['partner', 'sidekick'],
  )
  const names = Object.fromEntries(
    STUDENTS.map((s) => [s.id, s.name]),
  ) as Record<StudentId, string>
  for (const person of city) {
    let run = startFullAcademy('kinetic', 300 + person.id.length)
    const actions = person.romanceable
      ? (['listen', 'help', 'invite', 'date'] as const)
      : (['listen', 'help', 'listen', 'listen'] as const)
    for (const [i, action] of actions.entries()) {
      run = socialize(toMap(run, i + 2), person.id, action)
      assert.equal(run.phase, 'dispatch', `${person.id} ${action}`)
    }
    if (person.romanceable) {
      assert.equal(run.relationships?.romance, person.id)
      assert.ok(
        finishAcademy(
          { ...run, day: 30, phase: 'finale' },
          'protect',
        ).scene.includes(
          `${names[person.id]} ${SOCIAL_VIGNETTES[person.id]?.romanceFinale}`,
        ),
      )
    } else {
      assert.equal(run.relationships?.romance, undefined)
      assert.equal(run.relationships?.connections[person.id]?.trust, 5)
      assert.ok(
        !socialChoices(run.relationships!, person.id, 6).some(
          (choice) => choice.id === 'invite' || choice.id === 'date',
        ),
        `${person.id} retains their platonic boundary`,
      )
    }
    roundTrip(run)
    const hurt = { ...toMap(run, 6), injuries: { [person.id]: 8 } }
    const visit = socialize(hurt, person.id, 'visit')
    assert.ok(visit.scene.includes(person.bedside))
  }

  // The two throuple arcs are separate stories with separate beats.
  assert.equal(TRIAD_ARCS.length, 2)
  const [accord, shift] = TRIAD_ARCS as [
    (typeof TRIAD_ARCS)[number],
    (typeof TRIAD_ARCS)[number],
  ]
  assert.equal(
    new Set([...accord.pair, ...shift.pair]).size,
    4,
    'no person is in both arcs',
  )
  const optionIds = TRIAD_ARCS.flatMap((arc) => [
    arc.resume.id,
    ...arc.beats.flatMap((beat) => beat.options.map((option) => option.id)),
  ])
  assert.equal(new Set(optionIds).size, optionIds.length)
  for (const arc of TRIAD_ARCS) {
    assert.ok(arc.beats.length >= 5)
    assert.ok(arc.pair.every((id) => socialProfile(id)?.romanceable))
    for (const beat of arc.beats) {
      assert.ok(
        beat.options.some((option) => option.outcome),
        beat.id,
      )
      assert.ok(
        beat.options.some((option) => !option.outcome),
        beat.id,
      )
    }
    assert.ok(arc.beats[0]!.options.some((o) => o.outcome === 'declined'))
    assert.ok(Object.keys(arc.terms).length >= 3)
  }
  assert.equal(
    new Set([...accord.beats, ...shift.beats].map((beat) => beat.title)).size,
    accord.beats.length + shift.beats.length,
  )

  // The Night Shift: Jo raises it first, Lark answers for himself, and a
  // badly handled fight pauses the route until there is an apology.
  let night = startFullAcademy('technopathy', 909, undefined, 'unmask')
  for (const [day, id, action] of [
    [2, 'jo', 'listen'],
    [3, 'jo', 'help'],
    [4, 'jo', 'invite'],
    [5, 'jo', 'date'],
    [6, 'lark', 'listen'],
  ] as const)
    night = socialize(toMap(night, day), id, action)
  assert.equal(night.relationships?.romance, 'jo')
  const opening = academyTriadOffers(toMap(night, 7))
  assert.deepEqual(
    opening.map((offer) => offer.arc.id),
    ['night-shift'],
  )
  assert.ok(
    opening[0]!.beat.scene.includes('I have feelings for Lark Sato too'),
  )
  night = negotiateTriad(toMap(night, 7), 'night-shift', 'ns-open')
  night = negotiateTriad(toMap(night, 9), 'night-shift', 'ns-ask')
  assert.equal(night.relationships?.connections.lark?.trust, 2)
  night = negotiateTriad(toMap(night, 10), 'night-shift', 'ns-signal')
  const fight = negotiateTriad(toMap(night, 12), 'night-shift', 'ns-side')
  assert.equal(fight.relationships?.triads?.['night-shift']?.status, 'paused')
  assert.equal(fight.relationships?.connections.lark?.trust, 1)
  roundTrip(fight)
  assert.ok(
    academyTriadOffers(toMap(fight, 13))[0]!.waiting?.includes('trust 2'),
  )
  let repaired = socialize(toMap(fight, 13), 'lark', 'listen')
  repaired = negotiateTriad(toMap(repaired, 14), 'night-shift', 'ns-resume')
  assert.equal(repaired.relationships?.triads?.['night-shift']?.step, 3)
  repaired = negotiateTriad(toMap(repaired, 18), 'night-shift', 'ns-mediate')
  repaired = negotiateTriad(toMap(repaired, 19), 'night-shift', 'ns-commit')
  const together = repaired.relationships!
  assert.equal(together.triads?.['night-shift']?.status, 'committed')
  assert.equal(together.connections.lark?.romance, true)
  assert.equal(together.connections.jo?.romance, true)
  roundTrip(repaired)
  assert.equal(socialMissionBonus(together, ['jo', 'lark']), 1)
  const finale = socialFinaleText(together, names)
  assert.ok(finale.includes('Jo Mercer, Lark Sato and you walk out'))
  assert.ok(finale.includes('Three clicks'))
  assert.ok(!finale.includes('meets you after the alarms'))

  // A committed Night Shift cannot be smuggled into the other arc's pair.
  assert.equal(
    restoreAcademy({
      ...repaired,
      relationships: {
        ...together,
        connections: {
          ...together.connections,
          nix: { trust: 3, helped: true, romance: true },
        },
      },
    }),
    null,
  )
  // A Night Shift save that names the Accord's choices is rejected.
  assert.equal(
    restoreAcademy({
      ...repaired,
      relationships: {
        ...together,
        triads: {
          'night-shift': {
            ...together.triads!['night-shift']!,
            choices: [
              'la-tell',
              'la-trust',
              'la-checkin',
              'la-public',
              'la-commit',
            ],
          },
        },
      },
    }),
    null,
  )
  // A single-route save from before city romances still loads unchanged.
  const legacy = {
    ...toMap(startFullAcademy('kinetic', 101), 6),
    relationships: {
      connections: {
        nix: { trust: 3, helped: true, courtingDay: 4, romance: true },
      },
      romance: 'nix' as const,
      days: [2, 3, 4, 5],
    },
  }
  roundTrip(legacy)
}

assert.ok(page.includes('data-testid="academy-triad-panel"'))
assert.ok(page.includes('testid-prefix="academy-triad-choice"'))
assert.ok(page.includes('data-testid="academy-social-chemistry"'))
assert.ok(page.includes('data-testid="academy-infirmary-visit"'))
assert.ok(page.includes('store.negotiate(offer.arc.id, option.id)'))
assert.ok(page.includes('v-for="person in socialRoster"'))

console.log(
  'Prom of Doom opening, earned personas, yearbook and thirty-day gameplay: OK',
)

// Existing verified Krea 2 plates, not public assets: all thirty later cases.
const privatePatrolIds = [
  'frog-serum',
  'mirror-court',
  'stolen-hour',
  'ghost-ticket',
  'borrowed-faces',
  'rail-heart',
  'granny-shuttle',
  'tomorrow-tide',
  'pearl-pact',
  'halo-contract',
  'hospital-saint',
  'lightning-election',
  'detention-moon',
  'promise-stairs',
  'mascot-uprising',
  'future-graduates',
  'rail-orchestra',
  'shadow-inspector',
  'double-lighthouse',
  'colossal-ring',
  'cloud-zoo',
  'shadow-court',
  'ambulance-detour',
  'shield-auction',
  'ferris',
  'blackout',
  'quarry',
  'rally',
  'refinery',
  'vault',
]
assert.equal(Object.keys(PATROL_ART_RECEIPTS).length, 30)
assert.equal(
  new Set(
    Object.values(PATROL_ART_RECEIPTS).map((receipt) => receipt.artImageId),
  ).size,
  30,
)
for (const id of privatePatrolIds) {
  const receipt = patrolArtReceipt(id)
  assert.ok(receipt && receipt.artJobId > 0 && receipt.artImageId > 0, id)
}
assert.equal(patrolArtReceipt('monorail'), null)
assert.equal(patrolArtReceipt('__proto__'), null)
assert.equal(patrolArtReceipt('missing-case'), null)

// Every real saved result maps to its dedicated ledger key. Simulation prose
// and first-two-night training refusals must never show real casualty art.
const resultKeys = new Set<string>()
for (const incident of COMPLETE_NIGHT_DECK) {
  for (const grade of [
    'honors',
    'pass',
    'partial',
    'failed',
    'refused',
  ] as const) {
    const report: DispatchReport = {
      caseId: incident.id,
      title: incident.title,
      grade: grade === 'refused' ? 'failed' : grade,
      names: grade === 'refused' ? 'No team dispatched' : 'Team',
      text: '',
    }
    const expected = `incidents/${incident.id}/outcomes/${grade}`
    assert.equal(
      patrolOutcomeArtKey({ flowVersion: 3, day: 10 }, report),
      expected,
    )
    resultKeys.add(expected)
    assert.equal(patrolOutcomeArtKey({ day: 6 }, report), null)
    assert.equal(patrolOutcomeArtKey({ flowVersion: 2, day: 2 }, report), null)
    assert.equal(
      patrolOutcomeArtKey({ flowVersion: 2, day: 3 }, report),
      expected,
    )
    assert.equal(
      patrolOutcomeArtKey({ flowVersion: 3, day: 2 }, report),
      grade === 'refused' ? null : expected,
    )
  }
}
assert.equal(resultKeys.size, 180)
assert.deepEqual(
  Object.keys(PATROL_OUTCOME_ART_RECEIPTS).sort(),
  [...resultKeys].sort(),
)
const outcomeImageIds = new Set<number>()
const outcomeJobIds = new Set<number>()
for (const key of resultKeys) {
  const receipt = patrolOutcomeArtReceipt(key)
  assert.ok(receipt && receipt.artJobId > 0 && receipt.artImageId > 0, key)
  outcomeImageIds.add(receipt.artImageId)
  outcomeJobIds.add(receipt.artJobId)
}
assert.equal(outcomeImageIds.size, 180)
assert.equal(outcomeJobIds.size, 180)
assert.equal(patrolOutcomeArtReceipt('__proto__'), null)
assert.equal(patrolOutcomeArtReceipt('incidents/unknown/outcomes/pass'), null)
const outcomeReport: DispatchReport = {
  caseId: 'monorail',
  title: 'Runaway Monorail',
  grade: 'failed',
  names: 'No team dispatched',
  text: '',
}
assert.equal(
  patrolOutcomeArtKey(
    { flowVersion: 3, day: 10 },
    { ...outcomeReport, caseId: 'patrol-academy' },
  ),
  null,
)
const outcomeKey = 'incidents/monorail/outcomes/refused'
// Synthetic receipt tests only, never exposed as production art.
const fixtureReceipt = { artJobId: 1, artImageId: 2 }
assert.equal(patrolOutcomeArtReceipt(outcomeKey, {}), null)
assert.equal(patrolOutcomeArtReceipt('__proto__', {}), null)
assert.deepEqual(
  patrolOutcomeArtReceipt(outcomeKey, { [outcomeKey]: fixtureReceipt }),
  fixtureReceipt,
)
const outcomeRun: AcademyRun = {
  ...startFullAcademy('kinetic', 11),
  day: 10,
  phase: 'debrief',
  reports: [outcomeReport],
}
assert.equal(
  academyStageArt(outcomeRun, () => null),
  promArt('incidents/monorail'),
)
assert.equal(
  academyStageArt(outcomeRun, (report) =>
    patrolOutcomeArtKey(outcomeRun, report) === outcomeKey
      ? 'fixture-art'
      : null,
  ),
  'fixture-art',
)
assert.ok(
  page.includes('patrolArt.loadFor(caseIds, outcomeKeys, locationKeys)'),
)
assert.ok(page.includes('reportOutcomePicture(report)'))
const patrolArtStore = readFileSync(
  new URL('../../stores/promPatrolArtStore.ts', import.meta.url),
  'utf8',
)
assert.ok(patrolArtStore.includes('if (!user.isAdmin) return null'))
assert.ok(patrolArtStore.includes('patrolOutcomeArtReceipt(key)'))

// Verified return paintings must follow the actual selected card, never a
// different plot override or a not-yet-rendered late-band return.
{
  assert.equal(Object.keys(LOCATION_ART_RECEIPTS).length, 36)
  const jobs = new Set<number>()
  const images = new Set<number>()
  for (const site of CITY_SITES) {
    const key = `returns/${site.id}`
    const receipt = locationArtReceipt(key)
    assert.ok(receipt, key)
    jobs.add(receipt.artJobId)
    images.add(receipt.artImageId)
    const base = startFullAcademy('kinetic', 7)
    const first = visitCitySite({ ...base, day: 14, phase: 'map' }, site.id)
    assert.equal(returnSceneArtKey(first), null)
    const back = visitCitySite(
      { ...base, day: 14, phase: 'map', visitedDays: { [site.id]: 7 } },
      site.id,
    )
    assert.equal(returnSceneArtKey(back), key)
    assert.equal(
      academyStageArt(
        back,
        () => null,
        (requested) => (requested === key ? 'fixture-return-art' : null),
      ),
      promArt(key) ?? 'fixture-return-art',
    )
    const overridden = visitCitySite(
      { ...base, day: 15, phase: 'map', visitedDays: { [site.id]: 7 } },
      site.id,
    )
    assert.equal(returnSceneArtKey(overridden), null)
    const late = visitCitySite(
      { ...base, day: 25, phase: 'map', visitedDays: { [site.id]: 18 } },
      site.id,
    )
    assert.equal(
      returnSceneArtKey(late),
      LATE_LOCATIONS[site.id] ? `late-returns/${site.id}` : key,
    )
    const lateKey = returnSceneArtKey(late)!
    const lateReceipt = locationArtReceipt(lateKey)
    assert.ok(lateReceipt, lateKey)
    jobs.add(lateReceipt.artJobId)
    images.add(lateReceipt.artImageId)
    assert.equal(
      academyStageArt(
        late,
        () => null,
        (requested) => (requested === lateKey ? 'fixture-late-art' : null),
      ),
      promArt(lateKey) ?? 'fixture-late-art',
    )
    assert.equal(returnSceneArtKey({ ...back, phase: 'dispatch' }), null)
    assert.equal(returnSceneArtKey({ ...back, flowVersion: 2 }), null)
  }
  assert.equal(jobs.size, 36)
  assert.equal(images.size, 36)
  assert.equal(locationArtReceipt('returns/unknown'), null)
  assert.equal(locationArtReceipt('late-returns/observatory'), null)
  assert.equal(locationArtReceipt('__proto__'), null)
  assert.ok(page.includes('patrolArt.locationImageFor'))
  assert.ok(patrolArtStore.includes('locationArtReceipt(key)'))
  assert.ok(patrolArtStore.includes('endingArtReceipt(key)'))
  assert.equal(Object.keys(ENDING_ART_RECEIPTS).length, 4)
  for (const ending of PROM_ENDINGS) {
    const key = endingArtKey(ending)
    const receipt = endingArtReceipt(key)
    if (!receipt) continue
    jobs.add(receipt.artJobId)
    images.add(receipt.artImageId)
    const resolve = (requested: string) =>
      requested === key ? 'fixture-finale-art' : null
    assert.equal(endingArtwork(ending, resolve), 'fixture-finale-art')
    assert.equal(
      academyStageArt(
        { ...startFullAcademy('kinetic', 7), day: 30, phase: 'ending', ending },
        () => null,
        resolve,
      ),
      'fixture-finale-art',
    )
    assert.equal(endingArtwork(ending), null)
  }
  assert.equal(jobs.size, 40)
  assert.equal(images.size, 40)
  assert.equal(endingArtReceipt('__proto__'), null)
  assert.ok(page.includes('endingArtwork(ending, patrolArt.locationImageFor)'))
}

// Every eligible milestone has its own verified painting, not another choice's.
{
  const keys = new Set<string>()
  for (const profile of SOCIAL_CAST) {
    for (const [action, eligible] of [
      ['date', profile.romanceable],
      ['sidekick', profile.sidekickEligible],
    ] as const) {
      const key = socialChoiceArtKey(profile.id, action)
      assert.equal(key, eligible ? `social/${profile.id}/${action}` : null)
      if (key) keys.add(key)
    }
    assert.equal(socialChoiceArtKey(profile.id, 'release'), null)
  }
  for (const arc of TRIAD_ARCS) {
    const final = arc.beats.at(-1)!
    for (const option of final.options) {
      const key = triadChoiceArtKey(arc.id, option.id)
      assert.equal(key, `triads/${arc.id}/${option.id}`)
      keys.add(key!)
    }
    for (const beat of arc.beats.slice(0, -1))
      for (const option of beat.options)
        assert.equal(triadChoiceArtKey(arc.id, option.id), null)
  }
  assert.equal(keys.size, 19)
  assert.deepEqual(
    [...keys].sort(),
    Object.keys(RELATIONSHIP_ART_RECEIPTS).sort(),
  )
  assert.deepEqual(
    Object.values(RELATIONSHIP_ART_RECEIPTS),
    Array.from({ length: 19 }, (_, index) => ({
      artJobId: 79819 + index,
      artImageId: 283262 + index,
    })),
  )
  assert.equal(relationshipArtReceipt('__proto__'), null)
  assert.equal(triadChoiceArtKey('night-shift', 'la-commit'), null)
  assert.equal(socialChoiceArtKey('unknown', 'date'), null)
  assert.ok(page.includes('patrolArt.relationshipImageFor(key)'))
  assert.ok(page.includes('patrolArt.loadFor([], [], [], keys)'))
  assert.ok(patrolArtStore.includes('relationshipArtReceipt(key)'))
}

// Every permanent person has a distinct physical contract across all three forms.
assert.equal(Object.keys(IDENTITY_VISUAL_SIGNATURES).length, 48)
const visualContracts = Object.values(IDENTITY_VISUAL_SIGNATURES)
assert.equal(new Set(visualContracts.map((entry) => entry.anatomy)).size, 48)
assert.equal(
  new Set(visualContracts.map((entry) => entry.portraitDirection)).size,
  48,
)
for (const signature of Object.keys(IDENTITY_VISUAL_SIGNATURES) as Array<
  keyof typeof IDENTITY_VISUAL_SIGNATURES
>) {
  const visual = visualSignatureFor(signature)!
  assert.equal(Object.keys(visual).length, 6)
  assert.ok(Object.values(visual).every((entry) => entry.trim().length > 12))
}
assert.match(
  IDENTITY_VISUAL_SIGNATURES['mutant-discipline'].anatomy,
  /four hands total/,
)
assert.match(
  IDENTITY_VISUAL_SIGNATURES['alien-discipline'].anatomy,
  /round fluffy grey ears/i,
)

// Authored dialogue is complete for all legal relationship actions.
const individualScenes = new Set<string>()
for (const profile of SOCIAL_CAST) {
  const vignette = SOCIAL_VIGNETTES[profile.id]!
  for (const key of ['partner', 'release', 'partnerFinale'] as const) {
    assert.ok(vignette[key], profile.id + ':' + key)
  }
  assert.equal(Boolean(vignette.sidekick), profile.sidekickEligible)
  assert.equal(Boolean(vignette.sidekickFinale), profile.sidekickEligible)
  assert.equal(Boolean(vignette.invite), profile.romanceable)
  assert.equal(Boolean(vignette.date), profile.romanceable)
  assert.equal(Boolean(vignette.romanceFinale), profile.romanceable)
  for (const value of Object.values(vignette)) {
    assert.ok(!individualScenes.has(value), value)
    individualScenes.add(value)
  }
  const state = {
    connections: { [profile.id]: { trust: 5, helped: true, romance: false } },
    days: [],
  }
  const choices = socialChoices(state, profile.id, 10, { onRoster: true })
  assert.equal(
    choices.find((choice) => choice.id === 'partner')?.text,
    vignette.partner,
  )
  assert.equal(
    choices.find((choice) => choice.id === 'sidekick')?.text,
    vignette.sidekick,
  )
  if (profile.romanceable) {
    assert.ok(
      choices
        .find((choice) => choice.id === 'invite')
        ?.text.startsWith(vignette.invite!),
    )
    const invited = applySocialChoice(state, profile.id, 10, 'invite', {
      onRoster: true,
    })!
    assert.ok(!socialChoices(invited, profile.id, 10).length)
    assert.equal(
      socialChoices(invited, profile.id, 12).find(
        (choice) => choice.id === 'date',
      )?.text,
      vignette.date,
    )
  }
}

// Narrow finale branches read existing earned histories. These boundary fixtures
// are not claims of from-new-game reachability; full action traces follow.
const coalitionBase = playThirtyDays(42, true)
const accountable = {
  ...coalitionBase,
  betrayal: {
    day: 20 as const,
    person: campaignBetrayer(42),
    status: 'reconciled' as const,
  },
}
assert.equal(
  finishAcademy(accountable, 'command').ending,
  'THE VILLAIN SIGNS THE RECORD',
)
assert.equal(
  finishAcademy({ ...accountable, plotEvidence: [] }, 'command').ending ===
    'THE VILLAIN SIGNS THE RECORD',
  false,
)
assert.equal(
  finishAcademy({ ...accountable, danger: 100 }, 'command').ending ===
    'THE VILLAIN SIGNS THE RECORD',
  false,
)
for (const title of [
  'THE CITY ELECTS ITS GUARDIANS',
  'THE VILLAIN SIGNS THE RECORD',
  'THE PROM MOVES TO THE STREETS',
  'A CEASEFIRE AT DAWN',
]) {
  assert.ok(PROM_ART_PROMPTS[endingArtKey(title)])
  assert.ok(!SIMULATION_ENDINGS.includes(title))
}

// Exact scene slots are separate from approximate fallbacks or artistic approval.
{
  const slots = IDENTITY_ARCS.flatMap((person) =>
    identityContextSlots(person.signature),
  )
  assert.equal(slots.length, 144)
  assert.equal(new Set(slots.map((slot) => slot.key)).size, 144)
  const candidates = slots.flatMap((slot) =>
    slot.candidate ? [slot.candidate] : [],
  )
  assert.equal(candidates.length, 94)
  assert.equal(new Set(candidates.map((row) => row.artImageId)).size, 94)
  assert.equal(new Set(candidates.map((row) => row.artJobId)).size, 94)
  assert.equal(slots.filter((slot) => slot.shipped).length, 48)
  assert.deepEqual(
    slots
      .filter((slot) => !slot.shipped && !slot.candidate)
      .map((slot) => slot.key)
      .sort(),
    ['identities/accident-fire/hero', 'identities/mutant-earth/student'],
  )
  assert.equal(identityContextReceipt('__proto__'), null)
  assert.equal(identityContextReceipt('returns/academy-roof'), null)
  console.log(
    'PROM_CONTEXT_ART_COVERAGE ' +
      JSON.stringify({
        authored: slots.length,
        exactShipped: slots.filter((slot) => slot.shipped).length,
        verifiedPrivateCandidates: candidates.length,
        missingOrQuarantined: slots.filter(
          (slot) => !slot.shipped && !slot.candidate,
        ).length,
      }),
  )
}
