import { BASE_CARD_IDS } from '../slimeCity/baseCollection'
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
import {
  RARE_COUNT,
  buyPack,
  newProgression,
  restoreProgression,
} from '../slimeCity/progression'
import { MYTHIC_ANSWER_RARE_IDS, MYTHIC_CARDS } from '../slimeCity/mythicCards'
import { FUSION_PART_CARDS } from '../slimeCity/fusionCards'
import {
  deckProblems,
  libraryDeck,
  libraryDeckProblem,
  soloStarter,
  validLibrary,
} from '../slimeCity/alliance'
import { clashDeck } from '../slimeCity/clash'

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

// Collection edition 4 (Silas, 2026-12-02 PT): "Users should have all start
// cards. So they have 120 to begin ... and the meat packs again block those
// starter cards." Packs deal every other card, so the whole catalog can still
// be earned. Faction unlocks (edition 5, Silas 2026-12-03 PT): a brand-new
// account owns only the Gene Riot Catgirls' 20; every save from before then
// is grandfathered with all 120, and five wins open the rest.
assert.equal(newProgression().cards.length, 20)
const grandfathered = restoreProgression({
  ...newProgression(),
  collection: 4,
})
assert.equal(grandfathered.cards.length, 120)
assert.equal(grandfathered.legacyUnlocks, true)
assert.equal(BASE_CARD_IDS.length, 120)
let wallet = { ...grandfathered, meat: CARDS.length * 1000 }
for (let i = 0; i < 4000 && wallet.cards.length < CARDS.length; i++)
  wallet = buyPack(wallet, 1234 + wallet.opened)
assert.equal(
  wallet.cards.length,
  CARDS.length,
  'Every card can be owned without paid upsell',
)
assert.ok(
  wallet.lastPack.every((id) => !BASE_CARD_IDS.includes(id)),
  'packs never deal starter cards',
)

const service = readFileSync('server/utils/slimeCityProgress.ts', 'utf8')
const store = readFileSync('stores/slimeCity.ts', 'utf8')
const ui = readFileSync('pages/admin/slime-city.vue', 'utf8')
assert.match(service, /unusableDeckCards\(/)
assert.match(service, /ownedCards/)
assert.match(store, /persistStory\(\)/)
// Silas, 2026-11-08 PT: the armory builds SOLO and ALLIANCE Clash decks (both
// 20 cards since 2026-11-09); the 10-card classic workbench is retired.
assert.match(store, /function toggleSoloCard/)
// One deck system (Silas, 2026-12-01 PT, slime-city/t-103): one workbench
// whatever factions the deck holds, one PLAY and one faction power.
assert.match(ui, /data-testid="slime-unified-workbench"/)
assert.match(ui, /data-testid="slime-unified-play"/)
assert.match(ui, /@click="lab\.playClashFormat\(lab\.deckFormat\)"/)
assert.doesNotMatch(ui, /slime-solo-workbench|slime-alliance-workbench/)
assert.doesNotMatch(ui, /allyPower/)
assert.match(ui, /data-testid="slime-card-filters"/)
// Silas, 2026-12-03 PT: the collection opens on the chosen faction only.
// 2026-12-07 PT: one faction dropdown per screen; the binder's pick never
// changes the deck. VIEW THEIR CARDS on a reveal points the binder at the
// new crew; otherwise it is the chosen crew.
assert.match(ui, /data-testid="slime-card-faction-filter"/)
// 2026-12-07 PT: Build a Deck has four switches instead: all, faction
// (general), crew (second faction), mercenary; no player-level note.
assert.match(
  ui,
  /v-if="collectionPane === 'gallery'"\s+class="sc-faction-filter"/,
)
for (const id of ['all', 'faction', 'crew', 'mercenary'])
  assert.match(
    ui,
    new RegExp("id: '" + id + "',?\\s+label: '" + id.toUpperCase() + "'"),
  )
assert.match(ui, /'slime-deck-filter-' \+ sw\.id/)
assert.doesNotMatch(ui, /LEVEL \{\{ lab\.level \}\}/)
assert.match(ui, /binderPick\.value \?\? lab\.binderTeam \?\? lab\.activeTeam/)
assert.match(
  ui,
  /: lab\.activeTeam,\n\)/,
  'the deck builder defaults to the general',
)
assert.match(
  ui,
  /activeFilter\.value === 'all' \|\| card\.team === activeFilter\.value/,
)
{
  const pick = ui.match(/function pickFilter[\s\S]*?\n\}/)?.[0] ?? ''
  assert.doesNotMatch(
    pick,
    /setDeck|activeTeam =|setGeneral/,
    'filtering never edits the deck',
  )
}
// Silas, 2026-12-07 PT: the deck builder shows a big plus or minus, and no
// flavor under its cards.
assert.equal((ui.match(/class="sc-collect-flavor"/g) ?? []).length, 1)
assert.match(ui, /:class="\{ 'is-remove': allianceState\(card\) === 'deck' \}"/)
assert.match(ui, /:class="\{ 'is-remove': soloState\(card\) === 'deck' \}"/)
assert.match(ui, /data-testid="slime-card-inspector"/)
// Silas, 2026-11-11 PT: owned cards only by default, a clear SOLO / SECOND
// FACTION choice, and locked cards behind a toggle.
assert.match(ui, /data-testid="slime-deck-type-solo"/)
assert.match(ui, /data-testid="slime-general-picker"/)
assert.match(ui, /data-testid="slime-ally-picker"/)
assert.match(ui, /'slime-starter-' \+ deck\.id/)
// t-103: the shelf deals exactly the six faction starters; the mixed
// STARTER_MATCHUPS stay CPU opponents only.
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
// "Still not seeing how to create/edit solo decks from this screen." Since
// t-103 a one-faction deck is an ordinary named library deck: older custom
// Solo decks join the shelf once, and NEW DECK starts from one crew.
assert.match(store, /function seedLibrary/)
assert.doesNotMatch(store, /customSoloTeams/)
assert.match(ui, /'slime-library-' \+ deck\.id/)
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

// One deck system (Silas, 2026-12-01 PT, slime-city/t-103): "the faction
// decks are the start. The user can edit those decks and add mercenaries and
// up to one other faction." One primary faction, an optional second, owned
// mercenaries, exactly twenty distinct cards.
{
  for (const team of TEAMS)
    assert.deepEqual(
      deckProblems(team.id, null, soloStarter(team.id)),
      [],
      team.id + ' starter is legal with no second faction',
    )
  const catgirls = clashDeck('catgirls')
  const bloodCard = CARDS.find((card) => card.team === 'bloodfairies')!.id
  const ironCard = CARDS.find((card) => card.team === 'ironjaw')!.id
  const merc = CARDS.find(
    (card) => card.team === 'mercenary' && !catgirls.includes(card.id),
  )!.id
  const swap = (cards: string[], id: string) => [...cards.slice(1), id]
  assert.deepEqual(deckProblems('catgirls', null, swap(catgirls, merc)), [])
  assert.ok(
    deckProblems('catgirls', null, swap(catgirls, bloodCard)).length,
    'a second faction card needs a second faction',
  )
  assert.deepEqual(
    deckProblems('catgirls', 'bloodfairies', swap(catgirls, bloodCard)),
    [],
  )
  assert.deepEqual(
    deckProblems('catgirls', 'bloodfairies', catgirls),
    [],
    'a second faction is never forced into the cards',
  )
  assert.ok(
    deckProblems('catgirls', 'bloodfairies', [
      ...catgirls.slice(2),
      bloodCard,
      ironCard,
    ]).length,
    'a third faction is refused',
  )
  assert.ok(
    deckProblems('catgirls', null, [
      ...catgirls.slice(1),
      catgirls[0]!,
      catgirls[0]!,
    ]).length,
    'no duplicates',
  )
  assert.ok(deckProblems('catgirls', 'catgirls', catgirls).length)
  const solo = libraryDeck(
    { general: 'catgirls', ally: null, cards: catgirls },
    'd1',
    'Mine',
  )
  const pair = libraryDeck(
    {
      general: 'catgirls',
      ally: 'bloodfairies',
      cards: swap(catgirls, bloodCard),
    },
    'd2',
    'Pair',
  )
  assert.equal(libraryDeckProblem(solo), '')
  assert.equal(libraryDeckProblem(pair), '')
  assert.equal(
    libraryDeckProblem({ ...solo, cards: swap(catgirls, bloodCard) }),
    'Cards must come from your faction or the mercenaries',
  )
  assert.ok(validLibrary([solo, pair]))
  // Older saves (both crews set) stay valid, and a story save carries both.
  assert.ok(
    validSlimeCityStory({ ...newSlimeCityStory(), library: [solo, pair] }),
  )
}
console.log('Slime City one deck system: optional second faction OK')
