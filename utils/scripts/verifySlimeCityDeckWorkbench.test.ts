import { BASE_CARD_IDS, BASE_CARD_SET } from '../slimeCity/baseCollection'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CARDS,
  TEAMS,
  cardById,
  createMatch,
  deckOf,
  loadoutProblems,
  replayMatch,
} from '../slimeCity/prototypes'
import { RESERVE_CARDS } from '../slimeCity/reserveCards'
import { newSlimeCityStory, validSlimeCityStory } from '../slimeCity/storySave'
import { RARE_COUNT, buyPack, newProgression } from '../slimeCity/progression'
import { MYTHIC_ANSWER_RARE_IDS, MYTHIC_CARDS } from '../slimeCity/mythicCards'
import { FUSION_PART_CARDS } from '../slimeCity/fusionCards'

assert.equal(TEAMS.length, 6)
assert.equal(RESERVE_CARDS.length, 12)
// The 300-card core keeps one rare per three cards; the t-080 mythic wave
// adds 14 mythics and 6 rare answers on top of it.
assert.equal(CARDS.length, 300 + MYTHIC_CARDS.length + FUSION_PART_CARDS.length)
assert.equal((RARE_COUNT - MYTHIC_ANSWER_RARE_IDS.size) * 3, 300)
assert.equal(new Set(CARDS.map((card) => card.id)).size, CARDS.length)
assert.equal(new Set(CARDS.map((card) => card.name)).size, CARDS.length)
assert.ok(CARDS.filter((card) => card.kind === 'creature').length >= 62)
assert.ok(RESERVE_CARDS.every((card) => !card.signature))

for (const team of TEAMS) {
  const starter = deckOf(team.id).map((card) => card.id)
  assert.equal(loadoutProblems(team.id, starter).length, 0)
  const reserves = RESERVE_CARDS.filter((card) => card.team === team.id)
  assert.equal(reserves.length, 2)
  const replacement = [...starter]
  for (const reserve of reserves) {
    const victim = replacement.find((id) => {
      const card = cardById(id)
      return card.kind === reserve.kind && !card.signature
    })
    assert.ok(
      victim,
      'Every reserve can replace a non-signature card of its type',
    )
    replacement[replacement.indexOf(victim!)] = reserve.id
  }
  assert.equal(loadoutProblems(team.id, replacement).length, 0)
  assert.deepEqual(new Set(replacement).size, 10)
  const practice = createMatch(
    'blackout',
    team.id,
    'riot',
    727272,
    {},
    replacement,
  )
  assert.deepEqual(
    new Set([...practice.piles.player, ...practice.hands.player]),
    new Set(replacement),
    'Practice hand and draw pile must use the edited deck',
  )
  const replayed = replayMatch(
    {
      mode: 'blackout',
      teamId: team.id,
      foeId: 'riot',
      seed: 727272,
      playerDeck: replacement,
    },
    practice.commands,
  )
  assert.deepEqual(
    replayed,
    practice,
    'Customized decks must replay deterministically',
  )
  assert.ok(loadoutProblems(team.id, [...starter, starter[0]!]).length)
  assert.ok(loadoutProblems(team.id, starter.slice(1)).length)
  assert.ok(
    loadoutProblems(team.id, [...starter.slice(0, -1), 'nonexistent']).length,
  )
  const wrongCrew = TEAMS.find((candidate) => candidate.id !== team.id)!
  assert.ok(
    loadoutProblems(team.id, [...starter.slice(0, -1), wrongCrew.special[0]!])
      .length,
  )
  assert.throws(() =>
    createMatch('blackout', team.id, 'riot', 727272, {}, ['fake']),
  )
  const story = { ...newSlimeCityStory(), decks: { [team.id]: replacement } }
  assert.equal(
    validSlimeCityStory(story),
    true,
    'Legal deck survives story-save validation',
  )
  assert.equal(
    validSlimeCityStory({ ...story, decks: { [team.id]: ['fake'] } }),
    false,
  )
}

// Collection reset (Silas, 2026-12-01 PT): every account owns exactly the six
// crews' starter decks; the cards that once padded the base are pack unlocks
// again, and packs only ever add cards beyond the base.
assert.equal(newProgression().cards.length, BASE_CARD_IDS.length)
assert.equal(BASE_CARD_IDS.length, 120)
for (const id of [
  'laser',
  's3-catgirls-garrote',
  'ninthlife',
  'fusevest',
  'drysuit',
  's3-bloodfairies-tripcord',
  's2-bloodfairies-roadie-megaphone',
  's1-forge-spark',
  's2-exchange-executive-health-coverage',
])
  assert.ok(!BASE_CARD_SET.has(id), id + ' is a pack unlock again')
let wallet = { ...newProgression(), meat: CARDS.length * 1000 }
for (let i = 0; i < 1500 && wallet.cards.length < CARDS.length; i++) {
  const next = buyPack(wallet, 1234 + wallet.opened)
  assert.ok(next.lastPack.every((id) => !BASE_CARD_SET.has(id)))
  wallet = next
}
assert.equal(
  wallet.cards.length,
  CARDS.length,
  'Every extra remains available without paid upsell',
)

const service = readFileSync('server/utils/slimeCityProgress.ts', 'utf8')
const store = readFileSync('stores/slimeCity.ts', 'utf8')
const ui = readFileSync('pages/admin/slime-city.vue', 'utf8')
assert.match(service, /STARTER_CARD_IDS\.has\(id\)/)
assert.match(service, /ownedCards/)
assert.match(store, /persistStory\(\)/)
// Silas, 2026-11-08 PT: the armory builds SOLO and ALLIANCE Clash decks (both
// 20 cards since 2026-11-09); the 10-card classic workbench is retired.
assert.match(store, /function toggleSoloCard/)
assert.match(ui, /data-testid="slime-solo-workbench"/)
assert.match(ui, /data-testid="slime-solo-play"/)
assert.match(ui, /data-testid="slime-alliance-workbench"/)
assert.match(ui, /data-testid="slime-card-filters"/)
assert.match(ui, /data-testid="slime-card-inspector"/)
// Silas, 2026-11-11 PT: owned cards only by default, a clear SOLO / SECOND
// FACTION choice, and locked cards behind a toggle.
assert.match(ui, /data-testid="slime-deck-type-solo"/)
assert.match(ui, /data-testid="slime-general-picker"/)
assert.match(ui, /data-testid="slime-ally-picker"/)
assert.match(ui, /'slime-starter-' \+ deck\.id/)
assert.match(store, /STARTER_MATCHUPS/)
assert.match(store, /function dealStarterDeck/)
assert.match(ui, /data-testid="slime-show-locked"/)
// Silas, 2026-11-11 PT: "Should have the 20 deck cards as an actual hand at
// the bottom of the screen, with the ability to remove, add, etc."
const hand = readFileSync('components/slime-city-deck-hand.vue', 'utf8')
assert.match(
  ui,
  /<SlimeCityDeckHand\s+v-if="collectionPane === 'deck'"\s+@inspect="inspectId = \$event"\s*\/>/,
)
assert.match(hand, /lab\.toggleAllianceCard\(id\)/)
assert.match(hand, /lab\.toggleSoloCard\(id\)/)
assert.match(hand, /v-for="n in Math\.max\(0, size - cards\.length\)"/)
assert.match(ui, /'slime-quick-' \+ card\.id/)
// "If I select a card I should see a large display with all three of its
// evolutions."
assert.match(hand, /data-testid="slime-hand-evolutions"/)
assert.match(hand, /<SlimeCityCardEvolutions class="sdh-evo-levels"/)
const evolutions = readFileSync(
  'components/slime-city-card-evolutions.vue',
  'utf8',
)
assert.match(evolutions, /length: CLASH_MAX_LEVEL/)
assert.match(
  evolutions,
  /clashEvolutionChoice\(props\.cardId, CLASH_MAX_LEVEL\)/,
)
assert.match(evolutions, /:level="stage\.level"\s+:pick="stage\.pick"/)
assert.match(evolutions, /--rules-open: 1/)
// "Still not seeing how to create/edit solo decks from this screen."
assert.match(store, /const customSoloTeams = computed/)
assert.match(ui, /'slime-solo-deck-' \+ team/)
assert.match(ui, /showLocked\.value \|\|\s+lab\.isCardUnlocked\(card\.id\)/)
// Silas, 2026-11-11 PT: "Layout issues with the card display." The inspector
// shows every evolution as a whole card and never repeats the rules beside it.
assert.match(ui, /<SlimeCityCardEvolutions\s+class="sc-inspect-evolutions"/)
assert.doesNotMatch(ui, /sc-inspect-rules|clashCardText\(inspectCard/)
assert.doesNotMatch(ui, /data-testid="slime-deck-workbench"/)
assert.match(service, /proposed\.soloDecks/)
assert.match(service, /proposed\.alliances/)
assert.doesNotMatch(store, /localStorage|sessionStorage/)
// Silas, 2026-11-10 PT: ALL CARDS is retired for everyone, admin included.
// Decks are always ownership-gated server-side; the client resets any saved
// deck holding a locked card.
assert.match(service, /for \(const deck of allDecks\)/)
assert.doesNotMatch(store, /function setUnlockMode/)
assert.match(store, /function enforceCollection/)
assert.doesNotMatch(ui, /slime-unlock-all|slime-unlock-trickle/)
// The Slime Board (kind_robots#6091) owns the pack shop: ALL CARDS hides its
// PACKS tab and the last-pack reveal with it; TRICKLE shows them.
const slimeBoard = readFileSync('components/slime-city-slime-board.vue', 'utf8')
assert.match(slimeBoard, /data-testid="slime-pack-open"/)
assert.match(
  slimeBoard,
  /if \(lab\.unlockMode === 'trickle'\)\s+list\.push\(\{\s+id: 'packs'/,
)
assert.match(slimeBoard, /v-if="lab\.progress\.lastPack\.length"/)
assert.match(slimeBoard, /v-else\s+class="sb-stage sb-shop kr-scroll"/)
console.log(
  'Slime City deck workbench: six legal edited decks, seeded practice, account ownership, base collection, earned unlocks, all packs PASS',
)
