import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  chooseNovelNight,
  chooseRecommendedRival,
  finishAcademy,
  incidentsFor,
  openingNightFriend,
  restoreAcademy,
  resolveDispatch,
  startFullAcademy,
  STUDENTS,
} from '../cometAcademy/rules'
import { fieldFor } from '../cometAcademy/identityArcs'
import { expandedMissionFor } from '../cometAcademy/expandedNightCases'
import { UNANSWERED_NAMES } from '../cometAcademy/missionOffers'
import {
  newTacticalInterlude,
  tacticalOpening,
  tacticalResultFor,
  validTacticalInterlude,
  validTacticalOutcome,
} from '../cometAcademy/tacticalInterlude'
import { personalEncounter } from '../cometAcademy/identitySerial'
import {
  availablePromCrossfireStage,
  finishPromCrossfireScene,
  promCrossfirePending,
  syncPromCrossfireScenes,
  promCrossfireSceneView,
} from '../cometAcademy/promCrossfireEncounter'
import { endTurn } from '../everyVillainTactics/training'
import {
  choosePromCrossfireAlliance,
  choosePromCrossfireBond,
  promCrossfireBondChoices,
  validPromCrossfireBond,
  promCrossfireChoices,
  promCrossfireRelationshipContext,
  promCrossfireTestimony,
} from '../cometAcademy/promCrossfireAlliance'

const lead = 'accident-fire'
for (const tacticalMissions of [false, true]) {
  const base = startFullAcademy(
    fieldFor('alien-earth'),
    21987,
    'alien-earth',
    'shelter',
    'student',
    { tacticalMissions, nightPatrols: false },
  )
  const choices = promCrossfireChoices(base)
  assert.deepEqual(
    choices.map((person) => person.signature),
    ['psychic-earth', 'tech-birthright'],
  )
  assert.equal(choosePromCrossfireAlliance(base, 'accident-earth'), base)
  for (const choice of choices) {
    const selected = choosePromCrossfireAlliance(base, choice.signature)
    assert.equal(selected.opponentSignature, 'accident-earth')
    assert.equal(selected.crossfireAlliance?.chosen, choice.signature)
    assert.equal(
      selected.crossfireAlliance?.opposing,
      choices.find((person) => person.signature !== choice.signature)
        ?.signature,
    )
    assert.equal(promCrossfireTestimony(selected), '')
    for (const bond of ['ally', 'court', 'distance'] as const) {
      const later = {
        ...selected,
        day: 21,
        phase: 'campus' as const,
        identityHistory: [{ day: 12 as const, choice: bond }],
      }
      const before = JSON.stringify(later)
      const narration = promCrossfireTestimony(later)
      if (bond === 'distance') assert.equal(narration, '')
      else {
        assert.ok(
          narration.startsWith(
            choice.signature === 'tech-birthright'
              ? 'Sterling:'
              : 'Groundtruth:',
          ),
        )
        assert.ok(personalEncounter(later)?.scene.includes(narration))
        assert.ok(tacticalOpening(later).includes(narration))
        assert.deepEqual(
          promCrossfireRelationshipContext(later)?.partner,
          choice.signature,
        )
        if (bond === 'court')
          assert.equal(
            promCrossfireRelationshipContext(later)?.source,
            'player-conversation',
          )
      }
      assert.equal(JSON.stringify(later), before)
      assert.equal(promCrossfireTestimony({ ...later, day: 11 }), '')
      assert.equal(
        promCrossfireTestimony({
          ...later,
          identityHistory: [
            ...later.identityHistory,
            { day: 21, choice: 'leverage' },
          ],
        }),
        '',
      )
      assert.equal(
        promCrossfireTestimony({
          ...later,
          day: 27,
          identityHistory: [
            ...later.identityHistory,
            { day: 27, choice: 'villain' },
          ],
        }),
        bond === 'ally' ? narration : '',
      )
      assert.equal(
        promCrossfireTestimony({
          ...later,
          opponentSignature: 'accident-fire',
        }),
        '',
      )
    }
    const reckoned = {
      ...selected,
      day: 27,
      phase: 'dispatch' as const,
      identityHistory: [
        { day: 12 as const, choice: 'court' as const },
        { day: 21 as const, choice: 'listen' as const },
        { day: 27 as const, choice: 'hero' as const },
      ],
    }
    assert.equal(promCrossfireTestimony(reckoned), '')
    assert.deepEqual(
      promCrossfireBondChoices(reckoned).map((c) => c.id),
      ['accept-date', 'decline-date'],
    )
    const agreed = choosePromCrossfireBond(reckoned, 'accept-date')
    assert.equal(agreed.day, reckoned.day)
    assert.equal(agreed.phase, reckoned.phase)
    assert.equal(agreed.relationships, reckoned.relationships)
    assert.equal(
      promCrossfireRelationshipContext(agreed)?.relationship,
      'reciprocated',
    )
    assert.ok(validPromCrossfireBond(agreed.crossfireBond, agreed))
    assert.deepEqual(
      restoreAcademy(JSON.parse(JSON.stringify(agreed)))?.crossfireBond,
      agreed.crossfireBond,
    )
    assert.equal(choosePromCrossfireBond(agreed, 'accept-date'), agreed)
    const ended = choosePromCrossfireBond(agreed, 'separate')
    assert.equal(
      promCrossfireRelationshipContext(ended)?.relationship,
      'separated',
    )
    assert.ok(restoreAcademy(JSON.parse(JSON.stringify(ended))))
    const declined = choosePromCrossfireBond(reckoned, 'decline-date')
    assert.equal(
      promCrossfireRelationshipContext(declined)?.relationship,
      'declined',
    )
    const betrayed = {
      ...reckoned,
      identityHistory: reckoned.identityHistory.map((entry) =>
        entry.day === 21
          ? { day: 21 as const, choice: 'leverage' as const }
          : entry,
      ),
    }
    assert.equal(choosePromCrossfireBond(betrayed, 'accept-date'), betrayed)
    const refused = choosePromCrossfireBond(betrayed, 'hear-answer')
    assert.equal(
      promCrossfireRelationshipContext(refused)?.source,
      'partner-refusal',
    )
    assert.equal(
      restoreAcademy({
        ...agreed,
        crossfireBond: [
          {
            ...agreed.crossfireBond![0],
            partner: selected.crossfireAlliance!.opposing,
          },
        ],
      }),
      null,
    )
    assert.equal(selected.relationships, base.relationships)
    assert.equal(selected.contacts, base.contacts)
    assert.equal(selected.day, base.day)
    assert.equal(selected.phase, base.phase)
    assert.equal(chooseRecommendedRival(selected), selected)
    assert.equal(
      choosePromCrossfireAlliance(
        selected,
        selected.crossfireAlliance!.opposing,
      ),
      selected,
    )
    assert.deepEqual(
      restoreAcademy(JSON.parse(JSON.stringify(selected)))?.crossfireAlliance,
      selected.crossfireAlliance,
    )
    assert.equal(
      restoreAcademy({
        ...selected,
        crossfireAlliance: {
          ...selected.crossfireAlliance,
          opposing: choice.signature,
        },
      }),
      null,
    )
    assert.equal(
      restoreAcademy({ ...selected, opponentSignature: 'accident-fire' }),
      null,
    )
  }
  assert.equal(promCrossfireChoices({ ...base, day: 4 }).length, 0)
  assert.equal(
    promCrossfireChoices({
      ...base,
      day: 2,
      opponentSignature: 'accident-fire',
    }).length,
    0,
  )
  assert.ok(restoreAcademy(JSON.parse(JSON.stringify(base))))
}

for (const partner of ['psychic-earth', 'tech-birthright'] as const) {
  const base = Array.from({ length: 60 }, (_, index) =>
    startFullAcademy(
      fieldFor('alien-earth'),
      index + 1,
      'alien-earth',
      'shelter',
      'student',
      { tacticalMissions: true, nightPatrols: false },
    ),
  )
    .map((run) => ({
      ...choosePromCrossfireAlliance(run, partner),
      day: 12,
      phase: 'dispatch' as const,
    }))
    .find((run) =>
      incidentsFor(run).some((incident) => incident.id === 'broadcast'),
    )!
  assert.ok(base)
  const night = chooseNovelNight(base, 'broadcast', 'rescue')
  assert.equal(availablePromCrossfireStage(night), 'rooftop-broadcast')
  const battle = newTacticalInterlude(night)!
  assert.equal(battle.crossfireStage, 'rooftop-broadcast')
  assert.equal(
    battle.state.units.find((unit) => unit.id === 'priya')?.identity,
    partner,
  )
  assert.equal(
    battle.state.units.find((unit) => unit.id === 'remy')?.identity,
    night.crossfireAlliance?.opposing,
  )
  assert.equal(battle.state.rules?.victory.kind, 'hold-zone')
  assert.ok(validTacticalInterlude(battle, night))
  assert.ok(
    restoreAcademy(
      JSON.parse(JSON.stringify({ ...night, tacticalBattle: battle })),
    ),
  )
  assert.equal(promCrossfirePending(battle)?.id, 'roof-opening')
  assert.ok(promCrossfireSceneView(battle, 'hero')?.lines.length)
  assert.ok(finishPromCrossfireScene(battle, 'hero'))
  assert.equal(finishPromCrossfireScene(battle, 'hero'), false)
  endTurn(battle.state)
  syncPromCrossfireScenes(battle)
  assert.equal(promCrossfirePending(battle)?.id, 'roof-choice')
  assert.equal(finishPromCrossfireScene(battle, 'hero'), false)
  assert.ok(
    finishPromCrossfireScene(
      battle,
      'hero',
      partner === 'psychic-earth' ? 0 : 1,
    ),
  )
  assert.ok(
    battle.state.flags?.includes(
      partner === 'psychic-earth' ? 'roof-warning' : 'roof-jammed',
    ),
  )
  assert.ok(validTacticalInterlude(battle, night))
  while (promCrossfirePending(battle))
    assert.ok(finishPromCrossfireScene(battle, 'hero'))
  battle.state.phase = 'defeat'
  syncPromCrossfireScenes(battle)
  assert.equal(tacticalResultFor({ ...night, tacticalBattle: battle }), null)
  while (promCrossfirePending(battle))
    assert.ok(finishPromCrossfireScene(battle, 'hero'))
  const outcome = tacticalResultFor({ ...night, tacticalBattle: battle })!
  assert.equal(outcome.grade, 'failed')
  assert.equal(outcome.stageId, 'rooftop-broadcast')
  assert.equal(
    outcome.crossfireDecision,
    partner === 'psychic-earth' ? 'warning' : 'jammed',
  )
  assert.ok(validTacticalOutcome(outcome, night))
  assert.equal(
    validTacticalOutcome(
      { ...outcome, crossfireDecision: 'fabricated' },
      night,
    ),
    false,
  )
  assert.equal(
    validTacticalOutcome(
      { ...outcome, stageId: 'hero-origin-' + night.signature },
      night,
    ),
    false,
  )
  const { crossfireDecision: _legacyDecision, ...legacyOutcome } = outcome
  assert.ok(validTacticalOutcome(legacyOutcome, night))
  assert.equal(
    validTacticalOutcome({ ...outcome, caseId: 'museum' }, night),
    false,
  )
  const resolved = resolveDispatch({
    ...night,
    tacticalBattle: null,
    tacticalResult: outcome,
    tacticalHistory: [outcome],
  })
  assert.equal(resolved.phase, 'debrief')
  assert.equal(resolved.day, night.day)
  assert.equal(
    resolved.reports.find((report) => report.caseId === 'broadcast')?.grade,
    'failed',
  )
  const rooftopReport = resolved.reports.find(
    (report) => report.caseId === 'broadcast',
  )!.text
  assert.match(rooftopReport, /CROSSFIRE · ROOFTOP BROADCAST/)
  assert.match(rooftopReport, /rival retained the transmitter/)
  assert.match(
    rooftopReport,
    partner === 'psychic-earth'
      ? /evacuation warning went out/
      : /kept the engineer anonymous/,
  )
  assert.doesNotMatch(rooftopReport, /RIVAL LAIR:/)
  assert.deepEqual(
    restoreAcademy(JSON.parse(JSON.stringify(resolved)))?.tacticalHistory,
    [outcome],
  )
  assert.equal(resolveDispatch(resolved), resolved)
  assert.equal(
    newTacticalInterlude({
      ...night,
      campaignOptions: { tacticalMissions: false, nightPatrols: false },
    }),
    null,
  )
  assert.equal(
    availablePromCrossfireStage({ ...night, playerCaseId: 'museum' }),
    undefined,
  )
  assert.equal(
    availablePromCrossfireStage({
      ...night,
      assignments: [{ caseId: 'broadcast', students: ['mina'] }],
    }),
    undefined,
  )
  assert.equal(
    availablePromCrossfireStage({ ...night, tacticalHistory: [outcome] }),
    undefined,
  )
}
const power = fieldFor(lead)
for (const tacticalMissions of [false, true]) {
  for (const nightPatrols of [false, true]) {
    const base = startFullAcademy(power, 21987, lead, 'shelter', 'student', {
      tacticalMissions,
      nightPatrols,
    })
    assert.equal(base.campaignOptions?.tacticalMissions, tacticalMissions)
    assert.equal(base.campaignOptions?.nightPatrols, nightPatrols)
    assert.ok(restoreAcademy(JSON.parse(JSON.stringify(base))))
    const night = { ...base, day: 4, phase: 'dispatch' as const }
    const cases = incidentsFor(night)
    assert.ok(cases.length > 0)
    const selected = chooseNovelNight(night, cases[0]!.id, 'rescue')
    if (nightPatrols) {
      assert.equal(
        selected,
        night,
        'manual patrol mode ignores visual-novel choice',
      )
    } else {
      assert.equal(selected.playerCaseId, cases[0]!.id)
      assert.equal(selected.missionApproach, 'rescue')
      assert.equal(selected.nightPatrol, null)
      assert.ok(restoreAcademy(JSON.parse(JSON.stringify(selected))))
      const resolved = resolveDispatch(selected)
      assert.equal(resolved.phase, 'debrief')
      assert.ok(resolved.reports.length > 0)
      assert.ok(resolved.reports.some((entry) => entry.names.includes('YOU')))
      assert.ok(restoreAcademy(JSON.parse(JSON.stringify(resolved))))
      const finale = finishAcademy(
        { ...resolved, day: 30, phase: 'finale' },
        'share',
      )
      assert.equal(finale.phase, 'ending')
      assert.ok(finale.ending)
    }
    const withCall = { ...night, playerCaseId: cases[0]!.id }
    const tactical = newTacticalInterlude(withCall)
    assert.equal(Boolean(tactical), tacticalMissions)
  }
}
const novel = startFullAcademy(power, 10291, lead, 'unmask', 'student', {
  tacticalMissions: false,
  nightPatrols: false,
})
for (const day of [1, 2, 4, 8, 15, 23, 30]) {
  const night = { ...novel, day, phase: 'dispatch' as const }
  const caseId = incidentsFor(night)[0]!.id
  const prepared = chooseNovelNight(night, caseId, 'rescue')
  assert.equal(prepared.playerCaseId, caseId)
  assert.equal(resolveDispatch(prepared).phase, 'debrief')
}
for (const [day, limit] of [
  [4, 1],
  [7, 1],
  [8, 2],
  [14, 2],
  [15, 3],
  [21, 3],
  [22, 3],
  [28, 3],
] as const) {
  for (let seed = 1; seed <= 12; seed++) {
    const night = {
      ...startFullAcademy(power, seed, lead, 'unmask', 'student', {
        tacticalMissions: false,
        nightPatrols: false,
      }),
      day,
      phase: 'dispatch' as const,
      contacts: STUDENTS.map((student) => student.id),
    }
    const cases = incidentsFor(night)
    const caseId =
      cases.find((incident) => expandedMissionFor(incident.id))?.id ??
      cases[0]!.id
    for (const approach of ['rescue', 'investigate', 'coordinate'] as const) {
      if (approach !== 'rescue' && !expandedMissionFor(caseId)) continue
      const prepared = chooseNovelNight(night, caseId, approach)
      assert.equal(prepared.playerCaseId, caseId)
      assert.equal(prepared.assignments.length, limit)
      const staffed = prepared.assignments.map((entry) => entry.caseId)
      const volunteers = prepared.assignments.flatMap((entry) => entry.students)
      assert.equal(new Set(staffed).size, staffed.length)
      assert.equal(new Set(volunteers).size, volunteers.length)
      assert.equal(staffed.includes(caseId), approach === 'coordinate')
      assert.ok(restoreAcademy(JSON.parse(JSON.stringify(prepared))))
      const resolved = resolveDispatch(prepared)
      assert.equal(resolved.phase, 'debrief')
      assert.equal(
        resolved.reports.filter((report) => report.names === UNANSWERED_NAMES)
          .length,
        cases.length - new Set([...staffed, caseId]).size,
      )
    }
  }
}
const friend = openingNightFriend(novel.seed)
const third = {
  ...novel,
  day: 3,
  phase: 'dispatch' as const,
  contacts: [friend.id],
}
const crisis = incidentsFor(third)
assert.equal(crisis.length, 2)
const split = chooseNovelNight(third, crisis[0]!.id, 'split')
const together = chooseNovelNight(third, crisis[0]!.id, 'concentrate')
assert.equal(split.assignments[0]?.caseId, crisis[1]!.id)
assert.equal(together.assignments[0]?.caseId, crisis[0]!.id)
assert.match(
  resolveDispatch(split).reports.find(
    (entry) => entry.caseId === crisis[1]!.id,
  )!.names,
  new RegExp(friend.name),
)
assert.ok(restoreAcademy(JSON.parse(JSON.stringify(split))))
assert.equal(
  chooseNovelNight(third, crisis[0]!.id, 'investigate'),
  third,
  'night three must preserve the authored two-crisis dilemma',
)
const invalid = JSON.parse(JSON.stringify(novel))
invalid.campaignOptions.nightPatrols = 'false'
assert.equal(restoreAcademy(invalid), null)
const oldSave = JSON.parse(JSON.stringify(novel))
delete oldSave.campaignOptions
assert.ok(
  restoreAcademy(oldSave),
  'saves from before the mode selector remain valid',
)
const missionPage = readFileSync(
  new URL('../../pages/play/comet-city-academy.vue', import.meta.url),
  'utf8',
)
for (const selector of [
  'data-testid="academy-case-deck"',
  'data-testid="academy-focus-case"',
  'data-testid="academy-active-quest"',
  'data-testid="academy-hand-card"',
  'data-testid="academy-quest-odds"',
  'data-testid="academy-special-mission-route"',
  'name="cca-case-swap"',
  'name="cca-slot"',
  '@click="toggleStudent(incident.id, id)"',
  'prefers-reduced-motion: reduce',
]) {
  assert.ok(
    missionPage.includes(selector),
    `Missing mission-hand contract: ${selector}`,
  )
}
assert.ok(missionPage.includes('v-for="incident in focusedIncidents"'))
assert.ok(!missionPage.includes('class="cca-roster-button"'))
assert.ok(
  missionPage.includes(
    "() => `${run.value?.day ?? 0}:${run.value?.phase ?? ''}`",
  ),
)

console.log(
  'Prom of Doom visual-novel mode: four independent options, 30-day outcomes, third-night allocation, tactical guard and old save compatibility.',
)
