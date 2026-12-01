// Prom of Doom player-led missions (t-022, kind_robots#4402): every board
// mission has an authored offer, five distinct results, and each district
// hides a secret that a personally led investigation uncovers in seeded play
// and that pays off on later calls in that district.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { caseThread, type CaseThread } from '../cometAcademy/caseMemory'
import { CITY_SITES, projectCitySites } from '../cometAcademy/cityMap'
import { CAMPAIGN_VILLAINS } from '../cometAcademy/campaign'
import { nightCaseMorning } from '../cometAcademy/earlyNightMornings'
import {
  EXPANDED_MISSIONS,
  expandedMissionFor,
} from '../cometAcademy/expandedNightCases'
import {
  DISTRICT_SECRETS,
  FINALE_DISTRICT_PLANS,
  FACTION_LABELS,
  MISSION_OFFERS,
  MISSION_RESULTS,
  UNANSWERED_NAMES,
  URGENCY_LABELS,
  exposedSecretFor,
  districtFinaleAid,
  missionOfferFor,
  missionResult,
  offerCallback,
  type MissionResult,
} from '../cometAcademy/missionOffers'
import { realNightCase } from '../cometAcademy/nightCases'
import { PROM_ENDINGS, SIMULATION_ENDINGS } from '../cometAcademy/artSlots'
import { fieldFor } from '../cometAcademy/identityArcs'
import {
  SOCIAL_CAST,
  TRIAD_ARCS,
  socialChoices,
  type SocialActionId,
  type TriadArcId,
} from '../cometAcademy/relationships'
import {
  advanceRivalArena,
  canParleyWithLieutenant,
  discoverRivalSecret,
  newTacticalInterlude,
  parleyWithLieutenant,
  reconcileTacticalVictory,
  secureRivalObjective,
  tacticalResultFor,
} from '../cometAcademy/tacticalInterlude'
import {
  availableMove,
  counterSignatureLieutenant,
  endTurn,
  fireSelected,
  moveSelected,
  previewShot,
  walkDistance,
} from '../everyVillainTactics/training'
import {
  COMPLETE_NIGHT_DECK,
  POWERS,
  STUDENTS,
  academyTriadOffers,
  alignmentTrackFor,
  assignPlayerCase,
  assignTeam,
  callEmergencyVolunteer,
  chooseEncounter,
  chooseNovelNight,
  dispatchChance,
  dispatchModifier,
  districtSecretModifier,
  districtSecretWithin,
  emergencyContact,
  encounterFor,
  finishAcademy,
  incidentsFor,
  knownContacts,
  missionOfferCard,
  negotiateTriad,
  nextSchoolDay,
  recruitContact,
  recruitableContact,
  resolveDispatch,
  restoreAcademy,
  selectMissionApproach,
  socialContextFor,
  socialize,
  startFullAcademy,
  studentAvailable,
  tendInfirmary,
  visitCitySite,
  type AcademyRun,
  type Grade,
  type StudentId,
} from '../cometAcademy/rules'

const page = readFileSync(
  new URL('../../pages/play/comet-city-academy.vue', import.meta.url),
  'utf8',
)
const roundTrip = (run: AcademyRun) => {
  const saved = JSON.parse(JSON.stringify(run))
  assert.deepEqual(restoreAcademy(saved), saved, `save day ${run.day}`)
  return run
}
const THREADS: CaseThread[] = ['academy', 'transit', 'harbor', 'civic']

// ------------------------------------------------- authored offer coverage
assert.equal(COMPLETE_NIGHT_DECK.length, 36)
assert.deepEqual(
  Object.keys(MISSION_OFFERS).sort(),
  COMPLETE_NIGHT_DECK.map((incident) => incident.id).sort(),
  'every board mission, and only board missions, has an offer',
)
const askers = new Set<string>()
const pleas = new Set<string>()
const exposures = new Set<string>()
for (const incident of COMPLETE_NIGHT_DECK) {
  const offer = missionOfferFor(incident.id)!
  assert.equal(offer.caseId, incident.id)
  assert.equal(offer.thread, caseThread(incident.id))
  assert.ok(offer.asker.length > 10, `${incident.id} names who is asking`)
  assert.ok(offer.plea.length > 40, `${incident.id} plea`)
  assert.ok(offer.deadline.startsWith('Before '), `${incident.id} deadline`)
  assert.ok(offer.urgency in URGENCY_LABELS, `${incident.id} urgency`)
  assert.ok(offer.faction in FACTION_LABELS, `${incident.id} faction`)
  assert.ok(offer.interferer.length > 5, `${incident.id} interferer`)
  assert.ok(
    offer.interference.length > 20 && !/[.!?]$/.test(offer.interference),
    `${incident.id} interference reads as a verb phrase`,
  )
  askers.add(offer.asker)
  pleas.add(offer.plea)
  // Only the faction a district secret exposes gets an exposed payoff line.
  const secret = DISTRICT_SECRETS[offer.thread]
  assert.equal(
    Boolean(offer.exposed),
    offer.faction === secret.faction,
    `${incident.id} exposed line matches its faction`,
  )
  if (offer.exposed) {
    assert.ok(offer.exposed.length > 60)
    exposures.add(offer.exposed)
  }
  // Callback IDs are promises; each must resolve to authored content.
  assert.ok(offer.callbacks.includes(`morning:${incident.id}`))
  assert.ok(offer.callbacks.includes(`secret:${offer.thread}`))
  for (const id of offer.callbacks)
    assert.ok(offerCallback(id), `${incident.id} callback ${id} resolves`)
  if (expandedMissionFor(incident.id))
    assert.ok(offer.callbacks.includes(`power:${incident.id}`))
}
assert.equal(askers.size, 36, 'nobody asks twice')
assert.equal(pleas.size, 36, 'no reused pleas')
assert.equal(offerCallback('morning:nowhere'), null)
assert.equal(offerCallback('secret:moon'), null)
const urgencies = new Set(Object.values(MISSION_OFFERS).map((o) => o.urgency))
assert.equal(urgencies.size, 3, 'the board mixes minutes, tonight and dawn')
const factions = new Set(Object.values(MISSION_OFFERS).map((o) => o.faction))
assert.equal(factions.size, 6, 'six factions interfere across the board')
// Every district secret can pay off on several later calls, including
// investigable ones, and its reveal is distinct.
for (const thread of THREADS) {
  const secret = DISTRICT_SECRETS[thread]
  assert.equal(secret.thread, thread)
  assert.ok(secret.reveal.length > 150)
  const exposable = Object.values(MISSION_OFFERS).filter(
    (offer) => offer.thread === thread && offer.exposed,
  )
  assert.ok(exposable.length >= 4, `${thread} has ${exposable.length} payoffs`)
  assert.ok(exposable.some((offer) => expandedMissionFor(offer.caseId)))
}
assert.equal(
  new Set(THREADS.map((thread) => DISTRICT_SECRETS[thread].title)).size,
  4,
)
assert.equal(exposures.size, [...exposures].length)

// --------------------------------------------- five results per mission
assert.deepEqual(MISSION_RESULTS, [
  'honors',
  'pass',
  'partial',
  'failed',
  'refused',
])
assert.equal(
  missionResult({ grade: 'failed', names: UNANSWERED_NAMES }),
  'refused',
)
assert.equal(
  missionResult({ grade: 'failed', names: 'YOU · on patrol' }),
  'failed',
)
const allResultText = new Set<string>()
for (const incident of COMPLETE_NIGHT_DECK) {
  const authored = realNightCase(incident.id)!
  const night: Record<MissionResult, string> = {
    ...authored.consequences,
    refused: authored.refused,
  }
  const mornings: string[] = MISSION_RESULTS.map((result): string =>
    nightCaseMorning(
      incident.id,
      result === 'refused' ? 'failed' : result,
      result === 'refused',
    )!,
  )
  assert.equal(
    new Set(Object.values(night)).size,
    5,
    `${incident.id} five distinct night results`,
  )
  assert.equal(new Set(mornings).size, 5, `${incident.id} five mornings`)
  for (const text of Object.values(night)) allResultText.add(text)
}
assert.equal(allResultText.size, 36 * 5, 'no result prose shared by missions')

/** Each mission, played on the nights a real seeded calendar offers it,
 * resolves to all five results with the matching authored text: refused when
 * nobody goes, and honors/pass/partial/failed across leads, teams and seeds. */
const everyone: StudentId[] = STUDENTS.map((student) => student.id)
const crew = everyone.slice(0, 3)
for (const incident of COMPLETE_NIGHT_DECK) {
  const seen = new Set<MissionResult>()
  for (let seed = 1; seed <= 40 && seen.size < 5; seed++) {
    // Alternate between the field the call needs and every other field.
    const power = seed % 2 ? incident.need : POWERS[seed % POWERS.length]!.id
    const start = startFullAcademy(power, seed)
    const day = Array.from({ length: 26 }, (_, i) => i + 3).find((d) =>
      incidentsFor({ ...start, day: d }).some((c) => c.id === incident.id),
    )
    if (!day) continue
    const night: AcademyRun = {
      ...start,
      day,
      phase: 'dispatch',
      contacts: everyone,
    }
    // The rookie always leads a call; leading another one leaves this call
    // to the team the player sends, or to nobody: an honest refusal.
    const elsewhere = assignPlayerCase(
      night,
      incidentsFor(night).find((c) => c.id !== incident.id)!.id,
    )
    const variants: AcademyRun[] = [
      elsewhere,
      ...[0, 1, 2, 3].map((size) =>
        assignTeam(
          assignPlayerCase(night, incident.id),
          incident.id,
          crew.slice(0, size),
        ),
      ),
      // Each classmate alone: their reaction to this call can sink it.
      ...everyone.map((id) => assignTeam(elsewhere, incident.id, [id])),
    ]
    for (const variant of variants) {
      if (variant.phase !== 'dispatch') continue
      const resolved = resolveDispatch(variant)
      if (resolved === variant) continue
      const report = resolved.reports.find((r) => r.caseId === incident.id)!
      const result = missionResult(report)
      const authored = realNightCase(incident.id)!
      if (result === 'refused') {
        assert.equal(report.text, authored.refused)
        assert.ok(resolved.log.some((line) => line.endsWith('— refused')))
      } else
        assert.ok(
          report.text.startsWith(authored.consequences[result as Grade]),
          `${incident.id} ${result} text`,
        )
      seen.add(result)
    }
  }
  assert.equal(seen.size, 5, `${incident.id} reaches ${[...seen].join('/')}`)
}

// ------------------------------- secret discovery, payoff and save shape
{
  const transit = 'rail-orchestra'
  const start = startFullAcademy('empathy', 7)
  const day = Array.from({ length: 26 }, (_, i) => i + 3).find((d) =>
    incidentsFor({ ...start, day: d }).some((c) => c.id === transit),
  )!
  const night: AcademyRun = { ...start, day, phase: 'dispatch' }
  const led = selectMissionApproach(
    assignPlayerCase(night, transit),
    transit,
    'investigate',
  )
  assert.equal(districtSecretWithin(led, transit), null, 'needs a prior clue')
  assert.equal(missionOfferCard(led, transit)?.secretHint, null)
  const clued = { ...led, missionClues: ['ghost-ticket'] }
  assert.equal(districtSecretWithin(clued, transit), DISTRICT_SECRETS.transit)
  assert.ok(missionOfferCard(clued, transit)?.secretHint)
  // Older two-version campaigns never see offers or secrets.
  assert.equal(missionOfferCard({ ...clued, flowVersion: 2 }, transit), null)
  assert.equal(
    districtSecretWithin({ ...clued, flowVersion: 2 }, transit),
    null,
  )

  const known = {
    ...clued,
    missionClues: ['ghost-ticket', 'borrowed-faces'],
    districtSecrets: [
      { thread: 'transit' as const, day: day - 1, caseId: 'borrowed-faces' },
    ],
  }
  roundTrip(known)
  assert.equal(districtSecretWithin(known, transit), null, 'found only once')
  // rail-orchestra's promoter is private money: the ledger does not expose it.
  assert.equal(exposedSecretFor(known.districtSecrets, day, transit), null)
  assert.equal(districtSecretModifier(known, transit), 0)
  for (const caseId of ['monorail', 'quarry', 'ghost-ticket']) {
    assert.equal(
      exposedSecretFor(known.districtSecrets, day, caseId),
      DISTRICT_SECRETS.transit,
    )
    assert.equal(
      exposedSecretFor(known.districtSecrets, day - 1, caseId),
      null,
      'no payoff on the night it is found',
    )
  }
  assert.equal(
    exposedSecretFor(known.districtSecrets, day, 'flood'),
    null,
    'a transit secret does not expose the harbor',
  )

  // Save guards.
  const reject = (patch: Partial<AcademyRun>) =>
    assert.equal(
      restoreAcademy(JSON.parse(JSON.stringify({ ...known, ...patch }))),
      null,
      JSON.stringify(patch.districtSecrets ?? patch.flowVersion),
    )
  reject({
    districtSecrets: [
      { thread: 'moon' as never, day: 4, caseId: 'ghost-ticket' },
    ],
  })
  reject({
    districtSecrets: [{ thread: 'harbor', day: 4, caseId: 'ghost-ticket' }],
  })
  reject({
    districtSecrets: [{ thread: 'transit', day: 4, caseId: 'rail-heart' }],
  })
  reject({
    districtSecrets: [
      { thread: 'transit', day: day + 2, caseId: 'ghost-ticket' },
    ],
  })
  reject({
    districtSecrets: [
      { thread: 'transit', day: 4, caseId: 'ghost-ticket' },
      { thread: 'transit', day: 5, caseId: 'borrowed-faces' },
    ],
  })
  reject({ flowVersion: 2 })
}

let secretKnownReports = 0
/** A greedy investigator from New Game: lead an investigable call, preferring
 * a district where the casebook already holds a clue, and staff the rest. */
function investigatorNight(run: AcademyRun, investigate: boolean): AcademyRun {
  const site = CITY_SITES.find(
    (entry) => (run.visitedDays?.[entry.id] ?? -7) <= run.day - 7,
  )!.id
  let next = visitCitySite(run, site)
  const recruit = recruitableContact(next)
  if (recruit && knownContacts(next).length < 3)
    next = recruitContact(next, recruit.id)
  else next = chooseEncounter(next, encounterFor(next).options[0]!.id)
  if (emergencyContact(next)) next = callEmergencyVolunteer(next)
  assert.equal(next.phase, 'dispatch')
  const cases = incidentsFor(next)
  const clued = new Set((next.missionClues ?? []).map(caseThread))
  const lead = investigate
    ? (cases.find((c) => districtSecretWithin(next, c.id)) ??
      cases.find(
        (c) => expandedMissionFor(c.id) && !clued.has(caseThread(c.id)),
      ) ??
      cases.find((c) => expandedMissionFor(c.id)) ??
      cases[0]!)
    : cases[0]!
  next = assignPlayerCase(next, lead.id)
  if (investigate && expandedMissionFor(lead.id))
    next = selectMissionApproach(next, lead.id, 'investigate')
  for (const incident of cases) {
    const free = knownContacts(next).find(
      (id) =>
        studentAvailable(next, id) &&
        !next.assignments.some((entry) => entry.students.includes(id)),
    )
    if (free) next = assignTeam(next, incident.id, [free])
  }
  // The odds shown on the board include the secret's +1, exactly.
  for (const incident of cases) {
    const team =
      next.assignments.find((entry) => entry.caseId === incident.id)
        ?.students ?? []
    const bonus = districtSecretModifier(next, incident.id)
    const without = dispatchModifier(
      { ...next, districtSecrets: undefined },
      incident,
      team,
    )
    assert.equal(dispatchModifier(next, incident, team), without + bonus)
    assert.equal(
      Boolean(missionOfferCard(next, incident.id)?.secretKnown),
      bonus === 1,
    )
    if (team.length || next.playerCaseId === incident.id)
      assert.ok(dispatchChance(next, incident.id, team) >= 0)
  }
  const before = new Set((next.districtSecrets ?? []).map((s) => s.thread))
  const resolved = roundTrip(resolveDispatch(next))
  for (const found of resolved.districtSecrets ?? []) {
    if (before.has(found.thread)) continue
    // Found tonight, by the call the player personally investigated.
    assert.equal(found.day, next.day)
    assert.equal(found.caseId, lead.id)
    const report = resolved.reports.find((r) => r.caseId === lead.id)!
    assert.ok(['honors', 'pass'].includes(report.grade))
    assert.ok(report.text.includes(DISTRICT_SECRETS[found.thread].reveal))
  }
  // Payoff prose appears exactly on the calls the +1 applied to.
  for (const report of resolved.reports) {
    const exposed = exposedSecretFor(
      next.districtSecrets,
      next.day,
      report.caseId,
    )
    const answered = missionResult(report) !== 'refused'
    assert.equal(
      report.text.includes('SECRET KNOWN'),
      Boolean(exposed && answered),
      `${report.caseId} payoff line`,
    )
    if (exposed && answered) {
      assert.ok(report.text.includes(missionOfferFor(report.caseId)!.exposed!))
      secretKnownReports++
    }
  }
  return roundTrip(nextSchoolDay(resolved))
}

const discovered = new Map<CaseThread, number>()
let rescueOnlySecrets = 0
for (let seed = 1; seed <= 12; seed++) {
  let run = startFullAcademy('kinetic', seed)
  let rescuer = startFullAcademy('kinetic', seed)
  while (run.phase === 'map' && run.day < 30) {
    const day = run.day
    run = investigatorNight(run, true)
    rescuer = investigatorNight(rescuer, false)
    assert.equal(run.day, day + 1)
    const known = run.districtSecrets ?? []
    for (const entry of known)
      if (!discovered.has(entry.thread)) discovered.set(entry.thread, seed)
  }
  assert.equal(run.phase, 'finale', `seed ${seed} reaches the prom`)
  rescueOnlySecrets += rescuer.districtSecrets?.length ?? 0
}
for (const thread of THREADS)
  assert.ok(discovered.has(thread), `${thread} secret is reachable in play`)
assert.equal(rescueOnlySecrets, 0, 'rescue-only play never uncovers secrets')
assert.ok(secretKnownReports > 0, 'known secrets pay off in night reports')

// One seed, followed night by night: the secret is found, then pays off.
{
  let run = startFullAcademy('kinetic', 3)
  let foundOn: { thread: CaseThread; day: number } | null = null
  let paidOff = 0
  while (run.phase === 'map' && run.day < 30) {
    const day = run.day
    const before = run
    run = investigatorNight(run, true)
    if (!foundOn && run.districtSecrets?.length)
      foundOn = { thread: run.districtSecrets[0]!.thread, day }
    if (foundOn && day > foundOn.day) {
      const dispatch = incidentsFor({ ...before, phase: 'dispatch' })
      paidOff += dispatch.filter(
        (incident) =>
          caseThread(incident.id) === foundOn!.thread &&
          exposedSecretFor(run.districtSecrets, day, incident.id),
      ).length
    }
  }
  assert.ok(foundOn, 'seed 3 uncovers a district secret')
  assert.ok(paidOff > 0, 'and a later call in that district is exposed')
}

// Every earned district dossier now changes the actual finale odds, and
// one matching order doubles its specific preparation. No secret is awarded
// for merely reaching graduation; it must come from an earlier patrol.
const fourDistricts = THREADS.map((thread, index) => ({
  thread,
  day: 17 + index,
  caseId: EXPANDED_MISSIONS.find((mission) => mission.thread === thread)!
    .incident.id,
}))
assert.equal(districtFinaleAid([], 'share').support, 0)
assert.equal(
  districtFinaleAid([{ ...fourDistricts[0]!, day: 30 }], 'protect').support,
  0,
  'graduation-night clues do not retroactively aid the finale',
)
for (const order of ['protect', 'evacuate', 'share', 'command'] as const) {
  const aid = districtFinaleAid(fourDistricts, order)
  assert.equal(aid.support, 5, `four casefiles with matched ${order} order`)
  assert.equal(aid.leads.length, 4)
  assert.equal(aid.leads.filter((lead) => lead.matched).length, 1)
  for (const lead of aid.leads) {
    assert.equal(lead.title, DISTRICT_SECRETS[lead.thread].title)
    assert.equal(lead.order, FINALE_DISTRICT_PLANS[lead.thread].order)
    assert.ok(lead.line.length > 80, `authored ${lead.thread} payoff`)
    assert.equal(lead.support, lead.matched ? 2 : 1)
  }
}
const finalist = {
  ...startFullAcademy('kinetic', 3),
  day: 30,
  phase: 'finale' as const,
  danger: 0,
}
const finalOrder = 'share'
const aided = districtFinaleAid(fourDistricts, finalOrder)
let changedEnding = false
for (let standing = -30; standing <= 30; standing++) {
  const eligible = { ...finalist, cityStanding: standing }
  const without = finishAcademy(
    { ...eligible, districtSecrets: [] },
    finalOrder,
  )
  const withDossiers = finishAcademy(
    { ...eligible, districtSecrets: fourDistricts },
    finalOrder,
  )
  if (without.ending === withDossiers.ending) continue
  assert.equal(without.ending, 'THE BROKEN GRID')
  assert.equal(withDossiers.ending, 'A CITY WITH A THOUSAND KEYS')
  assert.ok(
    aided.leads.every((lead) => withDossiers.scene.includes(lead.line)),
    'each discovered district contributes an individual finale outcome',
  )
  assert.ok(
    withDossiers.log.some((line) =>
      line.includes('4 district secrets, 5 additional support'),
    ),
    'finale log records earned support for the scrapbook',
  )
  changedEnding = true
  break
}
assert.ok(changedEnding, 'district evidence can change the earned ending')

// --------------------------------------------------------------- UI hooks
for (const hook of [
  'data-testid="academy-mission-offer"',
  'data-testid="academy-offer-urgency"',
  'data-testid="academy-offer-interference"',
  'data-testid="academy-offer-secret-known"',
  'data-testid="academy-offer-secret-hint"',
  'data-testid="academy-novel-offer"',
  'data-testid="academy-report-result"',
  'data-testid="academy-finale-intelligence"',
  'missionResult(report)',
  'missionOfferCard(run.value, caseId)',
])
  assert.ok(page.includes(hook), hook)

console.log(
  `Prom of Doom mission offers: 36 authored offers (asker, urgency, faction, interference, resolvable callbacks), five distinct results reached for every mission, 4 district secrets reachable by seeded investigation (first found on seeds ${THREADS.map((t) => discovered.get(t)).join('/')}) with ${secretKnownReports} exposed +1 payoffs and save guards.`,
)

// The third approach is a genuine team-allocation tradeoff in both modes.
let coordinatedCases = 0
for (let seed = 1; seed <= 48; seed++) {
  const start = startFullAcademy('kinetic', seed)
  const night: AcademyRun = {
    ...start,
    day: 10,
    phase: 'dispatch',
    contacts: ['mina'],
  }
  const incident = incidentsFor(night).find((entry) =>
    expandedMissionFor(entry.id),
  )
  if (!incident) continue
  const rescue = assignPlayerCase(night, incident.id)
  const joint = selectMissionApproach(rescue, incident.id, 'coordinate')
  assert.equal(joint.missionApproach, 'coordinate')
  roundTrip(joint)
  assert.equal(
    dispatchModifier(joint, incident, []) -
      dispatchModifier(rescue, incident, []),
    -2,
  )
  assert.equal(
    dispatchModifier(joint, incident, ['mina']) -
      dispatchModifier(rescue, incident, ['mina']),
    1,
  )
  assert.equal(restoreAcademy({ ...joint, playerCaseId: null }), null)
  const novel: AcademyRun = {
    ...night,
    campaignOptions: { tacticalMissions: false, nightPatrols: false },
  }
  const prepared = chooseNovelNight(novel, incident.id, 'coordinate')
  assert.equal(prepared.missionApproach, 'coordinate')
  assert.deepEqual(prepared.assignments, [
    { caseId: incident.id, students: ['mina'] },
  ])
  roundTrip(prepared)
  const result = resolveDispatch(prepared)
  assert.equal(result.phase, 'debrief')
  assert.ok(
    result.reports
      .find((report) => report.caseId === incident.id)
      ?.text.includes('joint response'),
  )
  assert.deepEqual(result.missionClues ?? [], prepared.missionClues ?? [])
  roundTrip(result)
  coordinatedCases++
}
assert.ok(coordinatedCases > 0)
assert.ok(page.includes('data-testid="academy-mission-coordinate"'))
assert.ok(page.includes('data-testid="academy-novel-choice-coordinate"'))

// Full-term ending witness search. Every day starts from the previous day's
// real engine output. No standings, injury, evidence, HP, position or history
// are fabricated. Keep a witness for each distinct ending, including the
// policy and seed needed to replay it. Missing endings are reported explicitly
// rather than being mistaken for tested reachability.
type FinalePolicy = {
  name: string
  expose: 'all' | 'one' | 'none'
  guest: 'guest-open' | 'guest-duplicate' | 'guest-private'
  investigate: boolean
  reconcile: boolean
  neglect: boolean
  negotiate: boolean
}
const finalePolicies: FinalePolicy[] = [
  {
    name: 'public-rescue',
    expose: 'all',
    guest: 'guest-open',
    investigate: true,
    reconcile: true,
    neglect: false,
    negotiate: false,
  },
  {
    name: 'district-coalition',
    expose: 'all',
    guest: 'guest-duplicate',
    investigate: true,
    reconcile: true,
    neglect: false,
    negotiate: false,
  },
  {
    name: 'centralized-shield',
    expose: 'all',
    guest: 'guest-open',
    investigate: true,
    reconcile: false,
    neglect: false,
    negotiate: false,
  },
  {
    name: 'ordinary-rescue',
    expose: 'all',
    guest: 'guest-private',
    investigate: false,
    reconcile: false,
    neglect: false,
    negotiate: false,
  },
  {
    name: 'one-exposure-neglect',
    expose: 'one',
    guest: 'guest-private',
    investigate: false,
    reconcile: false,
    neglect: true,
    negotiate: false,
  },
  {
    name: 'no-exposure-neglect',
    expose: 'none',
    guest: 'guest-private',
    investigate: false,
    reconcile: false,
    neglect: true,
    negotiate: false,
  },
  {
    name: 'lieutenant-ceasefire',
    expose: 'all',
    guest: 'guest-duplicate',
    investigate: true,
    reconcile: true,
    neglect: false,
    negotiate: true,
  },
]

function attemptActualParley(run: AcademyRun): AcademyRun {
  const battle = newTacticalInterlude(run)
  if (!battle?.arena) return run
  const arena = battle.arena
  const state = battle.state
  const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

  // Select, move, shoot, recover the evidence, negotiate and secure through
  // the same actions used by the tactical UI. The search is bounded and
  // deterministic; it can fail rather than silently manufacture a victory.
  for (let turn = 0; turn < 12 && state.phase === 'active'; turn++) {
    for (const ally of state.units.filter(
      (unit) => unit.team === 'squad' && unit.hp > 0,
    )) {
      state.selected = ally.id
      for (
        let action = 0;
        action < 4 && state.phase === 'active' && ally.hp > 0;
        action++
      ) {
        if (discoverRivalSecret(battle)) continue
        if (canParleyWithLieutenant(battle)) {
          assert.ok(parleyWithLieutenant(battle, 'truce'))
          continue
        }
        if (secureRivalObjective(battle)) continue
        if (ally.ap < 1) break
        const enemies = state.units.filter(
          (unit) => unit.team === 'rival' && unit.hp > 0,
        )
        const boss = enemies.find((unit) => unit.signatureBoss)
        const targets = enemies
          .filter((unit) => !unit.signatureBoss || unit.hp > 2)
          .map((unit) => ({ unit, shot: previewShot(ally, unit, state.map) }))
          .filter(({ shot }) => shot.hit > 0)
          .sort(
            (a, b) =>
              Number(Boolean(a.unit.signatureBoss)) -
                Number(Boolean(b.unit.signatureBoss)) ||
              b.shot.hit - a.shot.hit,
          )
        if (
          ally.ap >= 2 &&
          targets[0] &&
          fireSelected(state, targets[0].unit)
        ) {
          reconcileTacticalVictory(battle)
          continue
        }
        if (counterSignatureLieutenant(state)) continue
        const goal = !arena.discovered
          ? arena.secretPoint
          : (boss ?? (!arena.secured ? arena.objectivePoint : enemies[0]))
        if (!goal) break
        const candidates = Array.from(
          { length: state.map.width * state.map.height },
          (_, index) => ({
            x: index % state.map.width,
            y: Math.floor(index / state.map.width),
          }),
        )
          .filter((point) => availableMove(state, point))
          .sort(
            (a, b) =>
              distance(a, goal) - distance(b, goal) ||
              walkDistance(state, ally, a) - walkDistance(state, ally, b),
          )
        if (!candidates[0] || !moveSelected(state, candidates[0])) break
      }
    }
    reconcileTacticalVictory(battle)
    if (state.phase === 'active') {
      endTurn(state)
      reconcileTacticalVictory(battle)
      advanceRivalArena(battle)
    }
  }
  // A real battle may end in defeat or retreat; only a completed battle is
  // written through the same receipt pathway as the Pinia store.
  const result = tacticalResultFor({ ...run, tacticalBattle: battle })
  if (!result) return run
  return {
    ...run,
    tacticalResult: result,
    tacticalHistory: [...(run.tacticalHistory ?? []), result],
  }
}

const endingWitnesses = new Map<
  string,
  { seed: number; policy: string; order: string; log: string[] }
>()
const realTitles = PROM_ENDINGS.filter(
  (title) => !SIMULATION_ENDINGS.includes(title),
)
for (const policy of finalePolicies) {
  for (let seed = 1; seed <= 16; seed++) {
    let run = policy.negotiate
      ? startFullAcademy(
          fieldFor('accident-fire'),
          seed,
          'accident-fire',
          'shelter',
        )
      : startFullAcademy('kinetic', seed)
    for (let day = 1; day <= 29; day++) {
      assert.equal(run.day, day)
      assert.equal(run.phase, 'map')
      const site = CITY_SITES.find(
        (entry) => (run.visitedDays?.[entry.id] ?? -7) <= day - 7,
      )!
      run = visitCitySite(run, site.id)
      const options = encounterFor(run).options
      const expose =
        policy.expose === 'all' || (policy.expose === 'one' && day === 11)
      const explicit =
        day === 29
          ? options.find((option) => option.id === policy.guest)
          : day === 24
            ? options.find(
                (option) =>
                  option.id ===
                  (policy.reconcile
                    ? 'plot-return-accountable'
                    : 'plot-return-separate'),
              )
            : expose
              ? options.find((option) => option.id.endsWith('-expose'))
              : undefined
      const pick =
        explicit ??
        (policy.neglect
          ? options.filter((option) => !option.id.endsWith('-expose')).at(-1)
          : options.filter(
              (option) => expose || !option.id.endsWith('-expose'),
            )[0]) ??
        options[0]!
      const recruit = recruitableContact(run)
      if (
        !policy.neglect &&
        !explicit &&
        recruit &&
        knownContacts(run).length < 5
      ) {
        run = recruitContact(run, recruit.id)
      } else {
        run = chooseEncounter(run, pick.id)
      }
      assert.equal(run.phase, 'dispatch')
      if (!policy.neglect) {
        if (emergencyContact(run)) run = callEmergencyVolunteer(run)
        const calls = incidentsFor(run)
        const clued = new Set((run.missionClues ?? []).map(caseThread))
        const lead = policy.investigate
          ? (calls.find((call) => districtSecretWithin(run, call.id)) ??
            calls.find(
              (call) =>
                expandedMissionFor(call.id) && !clued.has(caseThread(call.id)),
            ) ??
            calls.find((call) => expandedMissionFor(call.id)) ??
            calls[0]!)
          : calls[0]!
        run = assignPlayerCase(run, lead.id)
        if (policy.investigate && expandedMissionFor(lead.id))
          run = selectMissionApproach(run, lead.id, 'investigate')
        const available = knownContacts(run).filter((id) =>
          studentAvailable(run, id),
        )
        const attempt =
          policy.negotiate &&
          day >= 23 &&
          day <= 28 &&
          !(run.tacticalHistory ?? []).some((entry) => entry.lieutenantParley)
        if (attempt) run = assignTeam(run, lead.id, available.slice(0, 3))
        for (const incident of calls) {
          if (run.assignments.some((entry) => entry.caseId === incident.id))
            continue
          const free = available.find(
            (id) =>
              !run.assignments.some((entry) => entry.students.includes(id)),
          )
          if (free) run = assignTeam(run, incident.id, [free])
        }
        if (attempt) run = attemptActualParley(run)
      } else {
        // The player must answer at least one call to advance; neglect the others.
        run = assignPlayerCase(run, incidentsFor(run)[0]!.id)
      }
      run = roundTrip(resolveDispatch(run))
      run = roundTrip(nextSchoolDay(run))
    }
    assert.equal(run.phase, 'finale')
    assert.equal(
      run.betrayal?.status,
      policy.reconcile ? 'reconciled' : 'isolated',
      policy.name + ': day-24 choice must match the requested policy',
    )
    for (const order of ['protect', 'command', 'share', 'evacuate'] as const) {
      const ending = roundTrip(finishAcademy(run, order))
      assert.equal(ending.phase, 'ending')
      assert.ok(realTitles.some((title) => title === ending.ending))
      assert.ok(
        !ending.log.some((line) => /\bThe The\b/.test(line)),
        'Campaign transcripts must not repeat the mastermind’s title article',
      )
      if (!endingWitnesses.has(ending.ending!))
        endingWitnesses.set(ending.ending!, {
          seed,
          policy: policy.name,
          order,
          log: ending.log,
        })
    }
  }
}
for (const [title, witness] of endingWitnesses)
  console.log('PROM_FINALE_WITNESS ' + JSON.stringify({ title, ...witness }))
console.log(
  'PROM_FINALE_COVERAGE ' +
    JSON.stringify({
      reached: endingWitnesses.size,
      total: realTitles.length,
      missing: realTitles.filter((title) => !endingWitnesses.has(title)),
    }),
)
assert.deepEqual(
  [...endingWitnesses.keys()].sort(),
  [...realTitles].sort(),
  'Every real campaign ending must have a legal new-game witness',
)

// t-009: cross the complete power/mastermind matrix without mutating saved
// state. Each witness starts at day one and uses only ordinary engine actions.
const matrixPairs = new Set<string>()
const matrixViews = new Set<string>()
const matrixSites = new Set<string>()
const matrixLeans = new Set<string>()
const matrixResults = new Set<string>()
let matrixInjuryDays = 0
let matrixTreatments = 0
let matrixExhausted = 0
let matrixSkipped = 0
const mandatoryStoryDays = new Set([8, 11, 15, 16, 17, 20, 23, 24, 26, 29])
const leanPolicies = ['hero', 'villain', 'rogue'] as const
for (const [powerIndex, power] of POWERS.entries()) {
  for (let seed = 1; seed <= CAMPAIGN_VILLAINS.length; seed++) {
    const lean = leanPolicies[(powerIndex + seed) % leanPolicies.length]!
    let run = startFullAcademy(power.id, seed)
    assert.equal(run.power, power.id)
    const villain = CAMPAIGN_VILLAINS[seed % CAMPAIGN_VILLAINS.length]!
    assert.equal(run.mastermind, villain.id)
    const trace: string[] = []
    for (let day = 1; day <= 29; day++) {
      assert.equal(run.day, day)
      assert.equal(run.phase, 'map')
      assert.equal(run.mastermind, villain.id)
      const injured = knownContacts(run).filter(
        (id) => (run.injuries?.[id] ?? 0) > day,
      )
      if (injured.length) matrixInjuryDays++
      const patient = injured.find(
        (id) =>
          !(
            run.betrayal?.person === id && run.betrayal.status !== 'reconciled'
          ),
      )
      let daylight: string
      if (patient && !mandatoryStoryDays.has(day)) {
        const treated = tendInfirmary(run, patient)
        assert.equal(treated.phase, 'dispatch')
        assert.ok(studentAvailable(treated, patient))
        assert.equal(treated.infirmaryDays?.at(-1), day)
        run = treated
        matrixTreatments++
        matrixSkipped++
        daylight = `infirmary:${patient}`
      } else {
        const view = day % 2 === 0 ? 'campus' : 'town'
        const eligible = projectCitySites(view).filter(
          (site) => (run.visitedDays?.[site.id] ?? -7) <= day - 7,
        )
        const site = eligible[(seed + day + powerIndex) % eligible.length]!
        assert.ok(site, `day ${day} ${view} has an available landmark`)
        run = visitCitySite(run, site.id)
        assert.equal(run.phase, 'campus')
        matrixViews.add(view)
        matrixSites.add(site.id)
        const options = encounterFor(run).options
        const recruit = recruitableContact(run)
        if (recruit && knownContacts(run).length < 5) {
          run = recruitContact(run, recruit.id)
          matrixSkipped++
          daylight = `${site.id}:recruit:${recruit.id}`
        } else {
          const pick = (
            lean === 'hero'
              ? options[0]
              : lean === 'villain'
                ? options.at(-1)
                : options[(seed + day) % options.length]
          )!
          run = chooseEncounter(run, pick.id)
          daylight = `${site.id}:${pick.id}`
        }
      }
      assert.equal(run.phase, 'dispatch')
      const calls = incidentsFor(run)
      const lead = calls.find((call) => call.allegiance === lean) ?? calls[0]!
      run = assignPlayerCase(run, lead.id)
      if (
        day > 3 &&
        knownContacts(run).every((id) => !studentAvailable(run, id))
      ) {
        matrixExhausted++
        if (emergencyContact(run)) run = callEmergencyVolunteer(run)
      }
      const unavailable = knownContacts(run).filter(
        (id) => !studentAvailable(run, id),
      )
      for (const id of unavailable) {
        assert.equal(assignTeam(run, lead.id, [id]), run)
      }
      const available = knownContacts(run).filter((id) =>
        studentAvailable(run, id),
      )
      for (const call of calls) {
        const free = available.find(
          (id) => !run.assignments.some((entry) => entry.students.includes(id)),
        )
        if (free) run = assignTeam(run, call.id, [free])
      }
      const staffing = run.assignments
        .map((entry) => `${entry.caseId}:${entry.students.join('+')}`)
        .join(',')
      run = roundTrip(resolveDispatch(run))
      assert.equal(run.phase, 'debrief')
      for (const report of run.reports) matrixResults.add(missionResult(report))
      const marks = run.alignmentLog?.find((night) => night.day === day)?.marks
      if (marks?.you) matrixLeans.add(marks.you)
      trace.push(
        `${day}|${daylight}|${lead.id}|${staffing}|${run.reports.map((report) => missionResult(report)).join(',')}`,
      )
      run = roundTrip(nextSchoolDay(run))
    }
    assert.equal(run.phase, 'finale')
    assert.equal(run.day, 30)
    assert.equal(run.betrayal?.day, 20)
    const order =
      lean === 'hero' ? 'protect' : lean === 'villain' ? 'command' : 'share'
    const ending = roundTrip(finishAcademy(run, order))
    assert.equal(ending.phase, 'ending')
    assert.ok(realTitles.some((title) => title === ending.ending))
    matrixPairs.add(`${power.id}:${villain.id}`)
    console.log(
      'PROM_MATRIX_WITNESS ' +
        JSON.stringify({
          seed,
          power: power.id,
          villain: villain.id,
          policy: lean,
          order,
          ending: ending.ending,
          alignment: alignmentTrackFor(ending, 'you').label,
          trace,
        }),
    )
  }
}
assert.equal(matrixPairs.size, POWERS.length * CAMPAIGN_VILLAINS.length)
assert.equal(matrixPairs.size, 48)
assert.deepEqual([...matrixViews].sort(), ['campus', 'town'])
assert.deepEqual([...matrixLeans].sort(), ['hero', 'rogue', 'villain'])
console.log(
  'PROM_MATRIX_COVERAGE ' +
    JSON.stringify({
      pairs: matrixPairs.size,
      sites: matrixSites.size,
      views: [...matrixViews],
      leans: [...matrixLeans],
      results: [...matrixResults],
      injuryDays: matrixInjuryDays,
      treatments: matrixTreatments,
      rosterExhausted: matrixExhausted,
      skippedDayScenes: matrixSkipped,
    }),
)

// Social acceptance witnesses use the real daily action budget, including
// mandatory plot days, patrol consequences and save/reload. No trust, dates,
// consent flags, danger or availability are injected into the run.
type SocialGoal = {
  person: StudentId
  arc?: TriadArcId
  mode: 'romance' | 'friendship' | 'triad' | 'decline' | 'release'
}
const goals: SocialGoal[] = [
  ...SOCIAL_CAST.filter((person) => person.romanceable).map((person) => ({
    person: person.id,
    mode: 'romance' as const,
  })),
  { person: 'mina', mode: 'friendship' },
  ...TRIAD_ARCS.flatMap((arc) =>
    (['triad', 'decline', 'release'] as const).map((mode) => ({
      person: arc.pair[0],
      arc: arc.id,
      mode,
    })),
  ),
]
const socialWitnesses = new Set<string>()
const migratedWitnesses = new Set<number>()
for (const goal of goals) {
  const arc = TRIAD_ARCS.find((entry) => entry.id === goal.arc)
  const other = arc?.pair.find((id) => id !== goal.person)
  const goalKey = `${goal.person}:${goal.mode}:${goal.arc ?? '-'}`
  for (const seed of [
    77,
    909,
    ...Array.from({ length: 48 }, (_, i) => i + 1),
  ]) {
    let run = startFullAcademy('empathy', seed)
    const trace: string[] = []
    let reached = false
    for (let day = 1; day <= 29; day++) {
      assert.equal(run.day, day)
      assert.equal(run.phase, 'map')
      const state = run.relationships!
      const available = (id: StudentId) =>
        socialChoices(state, id, day, socialContextFor(run, id))
      const link = state.connections[goal.person]
      const options = available(goal.person)
      const arcState = goal.arc ? state.triads?.[goal.arc] : undefined
      const offer = academyTriadOffers(run).find(
        (entry) => entry.arc.id === goal.arc,
      )
      let action: SocialActionId | undefined
      let person = goal.person
      let daylight = ''
      if (goal.mode === 'friendship') {
        action = (['partner', 'sidekick', 'help', 'listen'] as const).find(
          (id) => options.some((choice) => choice.id === id),
        )
        if (state.partner === person && state.sidekick === person)
          action = undefined
      } else if (state.romance !== goal.person) {
        if (!reached)
          action = (['date', 'invite', 'help', 'listen'] as const).find((id) =>
            options.some((choice) => choice.id === id),
          )
      } else if (arc && other && !reached) {
        if (goal.mode === 'release' && arcState?.status === 'committed') {
          person = other
          if (available(person).some((choice) => choice.id === 'release'))
            action = 'release'
        } else if (offer?.options.length) {
          const beat = arc.beats[arcState?.step ?? 0]!
          const pick =
            goal.mode === 'decline'
              ? beat.options.find((option) => option.outcome === 'declined')
              : beat.options.find((option) => !option.outcome)
          if (pick && offer.options.some((option) => option.id === pick.id)) {
            const next = negotiateTriad(run, arc.id, pick.id)
            assert.notEqual(next, run)
            run = next
            daylight = `${arc.id}:${pick.id}`
          }
        } else if (!arcState || arcState.status === 'negotiating') {
          person = other
          const choices = available(other)
          action = (['help', 'listen'] as const).find((id) =>
            choices.some((choice) => choice.id === id),
          )
        }
      }
      if (action && run.phase === 'map') {
        const next = socialize(run, person, action)
        assert.notEqual(next, run)
        run = next
        daylight = `${person}:${action}`
      }
      if (run.phase === 'map') {
        const sites = CITY_SITES.filter(
          (site) => (run.visitedDays?.[site.id] ?? -7) <= day - 7,
        )
        const recruitSite = sites.find((site) =>
          STUDENTS.some(
            (student) =>
              student.introSite === site.id &&
              !knownContacts(run).includes(student.id) &&
              student.id !== goal.person &&
              student.id !== other,
          ),
        )
        const site =
          knownContacts(run).length < 8 && !mandatoryStoryDays.has(day)
            ? (recruitSite ?? sites[0]!)
            : sites[0]!
        run = visitCitySite(run, site.id)
        const recruit = recruitableContact(run)
        const choices = encounterFor(run).options
        const pick =
          choices.find((choice) => choice.id === 'plot-return-accountable') ??
          [...choices].sort(
            (a, b) => a.danger - b.danger || b.influence - a.influence,
          )[0]!
        if (
          recruit &&
          knownContacts(run).length < 8 &&
          recruit.id !== goal.person &&
          recruit.id !== other
        ) {
          run = recruitContact(run, recruit.id)
          daylight = `${site.id}:recruit:${recruit.id}`
        } else {
          run = chooseEncounter(run, pick.id)
          daylight = `${site.id}:${pick.id}`
        }
      }
      assert.equal(run.phase, 'dispatch')
      const social = run.relationships!
      const status = goal.arc ? social.triads?.[goal.arc]?.status : undefined
      reached ||=
        goal.mode === 'romance'
          ? social.romance === goal.person
          : goal.mode === 'friendship'
            ? social.partner === goal.person && social.sidekick === goal.person
            : goal.mode === 'triad'
              ? status === 'committed'
              : goal.mode === 'decline'
                ? status === 'declined'
                : status === 'ended'
      if (day <= 3 && !link?.courtingDay && goal.mode === 'romance')
        assert.ok(!social.connections[goal.person]?.romance)
      const calls = incidentsFor(run)
      const lead = calls.find((call) => call.need === run.power) ?? calls[0]!
      run = assignPlayerCase(run, lead.id)
      if (emergencyContact(run)) run = callEmergencyVolunteer(run)
      const roster = knownContacts(run).filter(
        (id) => studentAvailable(run, id) && id !== goal.person && id !== other,
      )
      for (const call of calls) {
        const free = roster.find(
          (id) => !run.assignments.some((entry) => entry.students.includes(id)),
        )
        if (free) run = assignTeam(run, call.id, [free])
      }
      trace.push(
        `${day}|${daylight}|${lead.id}|${run.assignments.map((entry) => entry.caseId + ':' + entry.students.join('+')).join(',')}`,
      )
      run = roundTrip(nextSchoolDay(roundTrip(resolveDispatch(run))))
    }
    assert.equal(run.phase, 'finale')
    const ending = roundTrip(finishAcademy(run, 'protect'))
    assert.equal(ending.phase, 'ending')
    if (!reached) continue
    socialWitnesses.add(goalKey)
    console.log(
      'PROM_SOCIAL_WITNESS ' +
        JSON.stringify({
          goal: goalKey,
          seed,
          ending: ending.ending,
          relationship: ending.relationships,
          trace,
        }),
    )
    break
  }
}
// Exercise the original pre-redesign signature alias through an entire
// resumed campaign, not just a parser fixture.
for (const seed of [7, 77]) {
  let run = startFullAcademy(
    fieldFor('accident-fire'),
    seed,
    'accident-fire',
    'shelter',
  )
  for (let day = 1; day <= 29; day++) {
    if (day === 7) {
      const legacy = {
        ...JSON.parse(JSON.stringify(run)),
        signature: 'impact-fire',
      }
      const migrated = restoreAcademy(legacy)
      assert.deepEqual(migrated, JSON.parse(JSON.stringify(run)))
      run = migrated!
    }
    const site = CITY_SITES.find(
      (entry) => (run.visitedDays?.[entry.id] ?? -7) <= day - 7,
    )!
    run = visitCitySite(run, site.id)
    run = chooseEncounter(run, encounterFor(run).options[0]!.id)
    run = assignPlayerCase(run, incidentsFor(run)[0]!.id)
    run = roundTrip(nextSchoolDay(roundTrip(resolveDispatch(run))))
  }
  const ending = roundTrip(finishAcademy(run, 'protect'))
  assert.equal(ending.phase, 'ending')
  assert.equal(ending.signature, 'accident-fire')
  migratedWitnesses.add(seed)
}
console.log(
  'PROM_SOCIAL_COVERAGE ' +
    JSON.stringify({
      reached: socialWitnesses.size,
      total: goals.length,
      missing: goals
        .map((goal) => `${goal.person}:${goal.mode}:${goal.arc ?? '-'}`)
        .filter((key) => !socialWitnesses.has(key)),
      migrated: migratedWitnesses.size,
    }),
)
assert.equal(migratedWitnesses.size, 2)
assert.equal(
  socialWitnesses.size,
  goals.length,
  'Every authored relationship goal needs a legal full-term witness',
)
