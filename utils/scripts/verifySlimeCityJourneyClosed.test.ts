// Silas, 2026-11-29 PT: "remove journey mode from the game, including
// references in quests or achievements and nav ... keep the infrastructure,
// but we don't want the users to access it."
//
//   - the gate is closed and every store path into JOURNEY lands on the title;
//   - no tab, title-screen tile, Continue button, import offer or Scrapbook
//     link offers it;
//   - its quest and achievements are shelved, not listed or claimable;
//   - the help and channel copy no longer mention it.
//
//   npx tsx utils/scripts/verifySlimeCityJourneyClosed.test.ts

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createPinia, setActivePinia } from 'pinia'
import { useSlimeCityStore } from '../../stores/slimeCity'
import { achievementsForGame } from '../achievements/gameAchievements'
import { TEAMS } from '../slimeCity/prototypes'
import { SLIME_JOURNEY_OPEN } from '../slimeCity/journeyGate'
import {
  EVERGREEN_MISSIONS,
  SHELVED_JOURNEY_MISSIONS,
} from '../slimeCity/progression'

const read = (path: string) => readFileSync(path, 'utf8')

assert.equal(SLIME_JOURNEY_OPEN, false, 'JOURNEY is closed to players')

setActivePinia(createPinia())
const lab = useSlimeCityStore()
assert.equal(lab.journeyOpen, false)

for (const [name, open] of [
  ['showCampaign', () => lab.showCampaign()],
  ['showCity', () => lab.showCity()],
  ['showCityMap', () => lab.showCityMap()],
  ['findCampaignBattle', () => lab.findCampaignBattle()],
  ['visit', () => lab.visit('pitworks')],
] as const) {
  lab.view = 'tower'
  open()
  assert.equal(lab.view, 'home', `${name} lands on the title screen`)
}
for (const view of ['campaign', 'city'] as const) {
  lab.view = view
  assert.equal(lab.view, 'home', `the ${view} screen cannot be opened`)
}
for (const [name, fight] of [
  ['fightRival', () => lab.fightRival()],
  ['fightContract', () => lab.fightContract()],
  ['startCampaignBattle', () => lab.startCampaignBattle('conviction')],
] as const) {
  lab.view = 'vs'
  fight()
  assert.notEqual(lab.view, 'clash', `${name} deals no JOURNEY Clash`)
}

const page = read('pages/admin/slime-city.vue')
assert.match(
  page,
  /v-if="lab\.journeyOpen && lab\.view !== 'home'"\s+type="button"\s+:class="\{ active: activeMode === 'journey' \}"\s+data-testid="slime-journey-tab"/,
  'the JOURNEY tab is hidden',
)
assert.match(page, /v-if="lab\.journeyOpen && lab\.deckFormat === 'solo'"/)
assert.doesNotMatch(page, /RESET JOURNEY/)

assert.match(
  page,
  /v-if="lab\.journeyOpen && lab\.view === 'home'"[^>]*data-testid="slime-splash-scrapbook"/,
  'the title-screen header hides Scrapbook while JOURNEY is closed',
)

const splash = read('components/slime-city-splash.vue')
for (const testid of [
  'slime-splash-continue',
  'slime-splash-import',
  'slime-splash-journey',
])
  assert.match(
    splash,
    new RegExp(
      'v-if="lab\\.journeyOpen[^"]*"[^>]*data-testid="' + testid + '"',
    ),
    `${testid} is hidden on the title screen`,
  )

assert.ok(
  EVERGREEN_MISSIONS.every(
    (m) => m.metric !== 'rivalWins' && m.metric !== 'campaignChapters',
  ),
  'no live quest needs a JOURNEY bout',
)
assert.deepEqual(
  SHELVED_JOURNEY_MISSIONS.map((m) => m.id),
  ['ever-rival', ...TEAMS.map((team) => 'ever-journey-' + team.id)],
)

assert.deepEqual(
  EVERGREEN_MISSIONS.filter((m) => m.metric === 'towerStarterVictory').map(
    (m) => m.id,
  ),
  TEAMS.map((team) => 'ever-tower-starter-' + team.id),
)

assert.ok(
  achievementsForGame('slime-city').every(
    (entry) => !/journey|district|grand pit/i.test(entry.tooltip),
  ),
  'no live achievement asks for JOURNEY',
)

for (const path of [
  'content/channels/arcade/slime-city.md',
  'content/channels/admin/slime-city.md',
])
  assert.doesNotMatch(read(path), /journey/i, `${path} does not offer JOURNEY`)

console.log(
  'Slime City JOURNEY closed: no tab, tile, quest, achievement or help copy leads to it',
)
