import assert from 'node:assert/strict'
import {
  SF_LEGACY_ENDING_ART,
  SF_LEGACY_ENDING_TEXT,
} from '../superfamous/legacyRun'
import {
  SF_LEGACY_TEAM,
  sfLegacyTeamText,
  sfClaimLegacyTeamReward,
  type SfLegacyTeamUsage,
} from '../superfamous/legacyTeam'
import type { SfActivityOutcome } from '../superfamous/locations'
import { parseLoop, noteFreq } from '../arcade/sound'
import { SF_THEMES, SF_CUE_NOTES, SuperfamousSound } from '../superfamous/sound'
import { readFileSync } from 'node:fs'
import {
  parseSfProfile,
  SF_FRIEND_SLOTS,
  sfAssignFriend,
  sfCanReinforce,
  sfProfileCanInvest,
  sfProfileRizzLeft,
  sfEmptyTopFriends,
  sfOpenSlot,
  sfRemoveFriend,
  sfRoleStatus,
  sfSlotOf,
  sfSlotsFor,
  sfTopFriendEntries,
  sfVillainOfDay,
} from '../superfamous/profile'
import {
  SF_ART_IDS,
  SF_EVENT_ART_IDS,
  SF_FRONT_ART_IDS,
  SF_FORM_ART_IDS,
  sfPilotFormArtKey,
} from '../superfamous/art'
import { SF_BOARD_ART_IDS } from '../superfamous/boardArt'
import {
  SF_CARD_ART_IDS,
  SF_TOKEN_ART_IDS,
  sfLaneCardBack,
  sfTokenArtKey,
} from '../superfamous/cardArt'
import { SF_ACTIVITY_BOARD } from '../superfamous/locations'
import {
  SF_ATTRIBUTES,
  SF_NPC_DECK,
  SF_REINFORCE_COST,
  SF_ROLES,
  SF_SCHEMES,
  sfDeckCounts,
  sfDrawHand,
} from '../superfamous/deck'
import {
  parseSfSettings,
  SF_DEFAULT_SETTINGS,
  SF_SKINS,
  SF_READING_PACES,
  SF_MENU,
  SF_PLANS,
  SF_SOUND_PLAN,
} from '../superfamous/frontEnd'
import {
  buildSfReview,
  SF_REVIEW_NOTE_LIMIT,
  SF_REVIEW_PREFIX,
} from '../superfamous/review'
import {
  SF_FORMS,
  sfFormArt,
  sfHandCandidates,
  sfStarter,
  sfStarterDeal,
} from '../superfamous/starter'
import {
  SF_POWER_PLAN,
  sfEvolution,
  sfOpenCharacterPowers,
  sfPowerLine,
  sfPowerTotals,
} from '../superfamous/powers'
import {
  parseSfReviewed,
  sfReviewDeck,
  sfSetReviewed,
} from '../superfamous/reviewProgress'
import { PROJECT_PLACEMENTS } from '../projectPlacements'
import { SF_BIOGRAPHIES, sfBiography } from '../superfamous/biographies'
import { GAME_SAVES } from '../gameSaves/registry'

const fromRoot = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

assert.equal(SF_ATTRIBUTES.length, 6)
assert.equal(SF_ROLES.length, 6)
assert.equal(SF_NPC_DECK.length, 48)
assert.equal(Object.keys(SF_LEGACY_TEAM).length, 48)
assert.equal(
  new Set(Object.values(SF_LEGACY_TEAM).map(([title]) => title)).size,
  48,
)
for (const { signature } of SF_NPC_DECK) {
  const [, lane, trigger, resource] = SF_LEGACY_TEAM[signature]
  const good: SfActivityOutcome = {
    id: lane,
    capacity: 1,
    visited: true,
    contested: trigger === 'contest',
    winners: [0],
    tied: [],
    grants: [
      {
        seat: 0,
        ordinary: trigger === 'ordinary',
        cleared: trigger === 'clear' ? 1 : 0,
        armor: 0,
        draw: null,
        renown: 0,
      },
    ],
    threat: { count: 0, warned: false, destroyed: false },
  }
  for (const [points, level] of [
    [0, 1],
    [3, 2],
    [6, 3],
  ] as const) {
    const used: SfLegacyTeamUsage = {}
    const roster = [{ npc: signature, points }]
    assert.ok(sfLegacyTeamText(signature, level).includes('gain ' + level))
    assert.equal(
      sfClaimLegacyTeamReward(roster, used, signature, 1, 1, [good]),
      null,
    )
    assert.equal(
      sfClaimLegacyTeamReward([], used, signature, 1, 0, [good]),
      null,
    )
    assert.equal(
      sfClaimLegacyTeamReward(roster, used, signature, 1, 0, []),
      null,
    )
    assert.deepEqual(
      sfClaimLegacyTeamReward(roster, used, signature, 1, 0, [good]),
      { resource, amount: level },
    )
    assert.equal(
      sfClaimLegacyTeamReward(roster, used, signature, 1, 0, [good]),
      null,
    )
    assert.deepEqual(
      sfClaimLegacyTeamReward(roster, used, signature, 2, 0, [good]),
      { resource, amount: level },
    )
  }
}
assert.equal(new Set(SF_NPC_DECK.map((npc) => npc.signature)).size, 48)
assert.equal(Object.keys(SF_BIOGRAPHIES).length, 48)
for (const npc of SF_NPC_DECK) {
  assert.equal(sfBiography(npc.signature, 1, 'hero'), npc.backstory)
  assert.equal(sfBiography(npc.signature, 1, 'villain'), npc.backstory)
  assert.ok(SF_BIOGRAPHIES[npc.signature], npc.signature)
  const texts = ([2, 3] as const).flatMap((form) =>
    (['hero', 'villain'] as const).map((face) =>
      sfBiography(npc.signature, form, face),
    ),
  )
  assert.ok(texts.every((text) => text && text.length > 90))
  assert.equal(new Set(texts).size, 4)
}
assert.ok(
  sfBiography('alien-discipline', 1, 'hero')?.includes('demonic monastery'),
)
assert.ok(sfBiography('magic-earth', 1, 'hero')?.includes('Agnes'))
assert.ok(sfBiography('alien-social', 1, 'hero')?.includes('itselves'))
assert.equal(
  SF_NPC_DECK.find((npc) => npc.signature === 'magic-earth')?.realName,
  'Agnes',
)

const attributeIds = new Set(SF_ATTRIBUTES.map((entry) => entry.id))
for (const npc of SF_NPC_DECK) {
  assert.ok(attributeIds.has(npc.attribute), npc.signature)
  assert.ok(npc.alias && npc.realName && npc.power, npc.signature)
  assert.equal(npc.roles.length, SF_ROLES.length)
  for (const entry of npc.roles) {
    assert.ok(entry.effect.length > 10, npc.signature + ' ' + entry.role.id)
    assert.ok(entry.art, npc.signature + ' needs art as ' + entry.role.id)
  }
  assert.ok(SF_SCHEMES[npc.scheme.id])
}
const counts = sfDeckCounts()
assert.equal(
  Object.values(counts).reduce((sum, count) => sum + count, 0),
  48,
)
for (const attribute of SF_ATTRIBUTES)
  assert.ok(counts[attribute.id] > 0, attribute.id + ' has no NPC')
assert.equal(Object.keys(SF_SCHEMES).length, 6)

const hand = sfDrawHand(7)
assert.equal(hand.length, 3)
assert.equal(new Set(hand.map((npc) => npc.signature)).size, 3)
assert.deepEqual(
  sfDrawHand(7).map((npc) => npc.signature),
  hand.map((npc) => npc.signature),
)
assert.notDeepEqual(
  sfDrawHand(8).map((npc) => npc.signature),
  hand.map((npc) => npc.signature),
)

const menuIds = SF_MENU.map((entry) => entry.id)
for (const id of [
  'standard',
  'versus',
  'legacy',
  'deck',
  'quests',
  'achievements',
  'scrapbook',
  'settings',
] as const)
  assert.ok(menuIds.includes(id), id)
for (const entry of SF_MENU) {
  if (entry.id === 'deck' || entry.id === 'settings') continue
  assert.equal(
    entry.state,
    entry.id === 'versus' ||
      entry.id === 'quests' ||
      entry.id === 'achievements' ||
      entry.id === 'scrapbook'
      ? 'ready'
      : entry.id === 'legacy'
        ? 'preview'
        : 'planned',
  )
  assert.ok(SF_PLANS[entry.id].items.length >= 4, entry.id)
  assert.ok(`menu-${entry.id}` in SF_FRONT_ART_IDS)
}
assert.equal(SF_PLANS.achievements.items.length, 12)
assert.ok(SF_SOUND_PLAN.some((cue) => cue.kind === 'music'))
assert.ok(SF_SOUND_PLAN.some((cue) => cue.kind === 'effect'))
assert.equal(Object.keys(SF_FRONT_ART_IDS).length, 13)
assert.equal(new Set(Object.values(SF_FRONT_ART_IDS)).size, 13)
assert.equal(SF_FRONT_ART_IDS.splash, 285582)
assert.equal(SF_FRONT_ART_IDS['menu-versus'], 285587)
assert.equal(Object.keys(SF_BOARD_ART_IDS).length, 28)
assert.equal(Object.keys(SF_EVENT_ART_IDS).length, 16)
assert.equal(Object.keys(SF_CARD_ART_IDS).length, 16)
assert.equal(Object.keys(SF_TOKEN_ART_IDS).length, 48)
assert.equal(new Set(Object.values(SF_ART_IDS)).size, 173)
assert.equal(SF_CARD_ART_IDS['card-last-call-back'], 286162)
assert.equal(SF_TOKEN_ART_IDS['token-psychic-social'], 286214)
for (const npc of SF_NPC_DECK)
  assert.ok(SF_TOKEN_ART_IDS[sfTokenArtKey(npc.signature)])
assert.equal(
  new Set(SF_ACTIVITY_BOARD.map(({ id }) => sfLaneCardBack(id, false))).size,
  7,
)
for (const { id } of SF_ACTIVITY_BOARD)
  assert.equal(sfLaneCardBack(id, true), 'card-threat-back')
assert.deepEqual(
  Object.values(SF_FORM_ART_IDS).slice(0, 4),
  [285731, 285732, 285733, 285734],
)
assert.equal(Object.keys(SF_FORM_ART_IDS).length, 52)
assert.equal(SF_FORM_ART_IDS['form-psychic-discipline-3-villain'], 288443)
assert.equal(
  sfPilotFormArtKey('psychic-discipline', 3, 'villain'),
  'form-psychic-discipline-3-villain',
)
assert.equal(sfPilotFormArtKey('psychic-discipline', 3, 'hero'), null)
for (const npc of SF_NPC_DECK) {
  const key = sfPilotFormArtKey(npc.signature, 2, 'hero')
  assert.ok(key, npc.signature)
  assert.equal(key, sfPilotFormArtKey(npc.signature, 2, 'villain'))
  assert.ok(SF_FORM_ART_IDS[key])
}
assert.equal(SF_FORM_ART_IDS['form-accident-air-2'], 288307)
assert.equal(SF_FORM_ART_IDS['form-psychic-social-2'], 288348)
for (const side of ['hero', 'villain'] as const) {
  assert.equal(
    sfPilotFormArtKey('accident-fire', 1, side),
    'form-accident-fire-1',
  )
  assert.equal(
    sfPilotFormArtKey('accident-fire', 2, side),
    'form-accident-fire-2',
  )
  assert.equal(
    sfPilotFormArtKey('accident-fire', 3, side),
    `form-accident-fire-3-${side}`,
  )
  assert.equal(sfPilotFormArtKey('alien-fire', 3, side), null)
}
assert.equal(SF_EVENT_ART_IDS['event-recruit-nemesis'], 285580)
assert.equal(SF_EVENT_ART_IDS['event-finale'], 285730)
assert.equal(SF_BOARD_ART_IDS['location-villain'], 285901)
assert.equal(SF_BOARD_ART_IDS['location-patrol'], 285902)
for (const location of SF_ACTIVITY_BOARD) {
  assert.ok(SF_BOARD_ART_IDS[`location-${location.id}`])
  assert.ok(SF_BOARD_ART_IDS[`stat-${location.stat}`])
}
for (const surface of [
  'superfamous-character-review.vue',
  'superfamous-city-versus.vue',
  'superfamous-starter.vue',
]) {
  const source = fromRoot('components/superfamous/' + surface)
  assert.ok(source.includes("art.load('forms')"), surface)
  assert.ok(source.includes('art.formArt('), surface)
}
const cityBoard = fromRoot('components/superfamous/superfamous-city-board.vue')
assert.ok(cityBoard.includes('v-for="location in SF_ACTIVITY_BOARD"'))
assert.ok(cityBoard.includes("emit('select', location.id)"))
assert.ok(!cityBoard.includes('overflow-y-auto'))
assert.ok(
  fromRoot('stores/superfamousArtStore.ts').includes('SF_BOARD_ART_IDS'),
)

assert.deepEqual(parseSfSettings(null), SF_DEFAULT_SETTINGS)
assert.deepEqual(parseSfSettings('not json'), SF_DEFAULT_SETTINGS)
assert.deepEqual(
  parseSfSettings(
    JSON.stringify({
      music: 250,
      effects: -4,
      textSize: 'huge',
      reducedMotion: true,
      highContrast: 'yes',
      skin: 'invalid',
      readingPace: 'invalid',
    }),
  ),
  {
    music: 100,
    effects: 0,
    textSize: 'medium',
    reducedMotion: true,
    highContrast: false,
    skin: 'marquee',
    readingPace: 'instant',
  },
)
for (const pace of SF_READING_PACES)
  assert.equal(
    parseSfSettings(JSON.stringify({ readingPace: pace })).readingPace,
    pace,
  )
for (const skin of SF_SKINS)
  assert.equal(parseSfSettings(JSON.stringify({ skin })).skin, skin)
assert.equal(new Set(Object.values(SF_LEGACY_ENDING_ART)).size, 4)
assert.ok(Object.values(SF_LEGACY_ENDING_ART).every(Boolean))
assert.equal(new Set(Object.values(SF_LEGACY_ENDING_TEXT)).size, 4)
assert.ok(
  fromRoot('components/superfamous/superfamous-city-versus.vue').includes(
    'superfamous-legacy-ending-art',
  ),
)

const signature = SF_NPC_DECK[0]!.signature
const power = buildSfReview({
  kind: 'power',
  signature,
  role: 'nemesis',
  note: '  Make it louder.  ',
})
assert.ok(power)
assert.ok(power.title.startsWith(SF_REVIEW_PREFIX))
assert.ok(power.title.includes('Personal Nemesis'))
assert.ok(power.description.includes('Make it louder.'))
assert.ok(power.description.includes('Draft effect:'))
assert.ok(
  buildSfReview({ kind: 'art', signature, role: 'love', note: 'Repaint.' }),
)
assert.ok(buildSfReview({ kind: 'general', note: 'Hello.' }))
assert.equal(buildSfReview({ kind: 'power', signature, note: 'x' }), null)
assert.equal(
  buildSfReview({ kind: 'art', signature: 'nobody', role: 'love', note: 'x' }),
  null,
)
assert.equal(buildSfReview({ kind: 'general', note: '   ' }), null)
assert.equal(
  buildSfReview({
    kind: 'general',
    note: 'x'.repeat(SF_REVIEW_NOTE_LIMIT + 1),
  }),
  null,
)
assert.equal(buildSfReview({ kind: 'delete', note: 'x' }), null)

assert.deepEqual(PROJECT_PLACEMENTS.superfamous, {
  channelKey: 'arcade',
  tabKey: 'superfamous',
  route: '/play/superfamous',
})
assert.ok(GAME_SAVES.superfamous)

const playTab = fromRoot('content/channels/arcade/superfamous.md')
assert.ok(playTab.includes('route: /play/superfamous'))
assert.ok(!playTab.includes('navigation: false'))
assert.ok(playTab.includes('Online challenges'))
assert.ok(!playTab.includes('Online challenges are not available yet'))
assert.ok(
  fromRoot('components/superfamous/superfamous-settings.vue').includes(
    'game-header-pin',
  ),
)
const adminTab = fromRoot('content/channels/admin/superfamous.md')
assert.ok(adminTab.includes('route: /admin/superfamous'))
assert.ok(adminTab.includes('requiredRole: ADMIN'))
for (const retired of [
  'content/channels/arcade/comet-city-academy.md',
  'content/channels/admin/villain-tactics.md',
  'content/channels/admin/villain-tactics-bible.md',
  'content/channels/admin/every-villain-tactics.md',
])
  assert.ok(fromRoot(retired).includes('navigation: false'), retired)

const directory = fromRoot('components/home/home-visitor-directory.vue')
assert.ok(directory.includes("route: '/play/superfamous'"))
assert.ok(!directory.includes('Prom of Doom'))
assert.ok(!directory.includes('Villain Tactics'))

const title = fromRoot('components/superfamous/superfamous-title.vue')
assert.ok(title.includes('v-if="userStore.isAdmin"'))
assert.ok(title.includes('to="/admin/superfamous"'))
const route = fromRoot('server/api/superfamous/admin-review.post.ts')
assert.ok(route.includes('auth.isAdmin'))
const page = fromRoot('pages/play/superfamous.vue')
assert.ok(!page.includes('localStorage'))
for (const component of [
  'superfamous-title',
  'superfamous-deck',
  'superfamous-npc-detail',
  'superfamous-box',
  'superfamous-top-friends',
  'superfamous-starter',
  'superfamous-plan',
  'superfamous-settings',
  'superfamous-review-note',
]) {
  const source = fromRoot(`components/superfamous/${component}.vue`)
  assert.ok(!source.includes('localStorage'), component)
  assert.ok(!source.includes('$fetch'), component)
}

const slots4 = sfSlotsFor(4)
const slots8 = sfSlotsFor(8)
assert.deepEqual(
  slots4.map((slot) => slot.id),
  ['sidekick', 'love', 'nemesis', 'grand-villain'],
)
assert.equal(slots8.length, 8)
assert.equal(slots8.filter((slot) => slot.role === 'team').length, 3)
assert.equal(SF_FRIEND_SLOTS.filter((slot) => slot.locked).length, 1)

const first = SF_NPC_DECK[0]!.signature
const second = SF_NPC_DECK[1]!.signature
let friends = sfEmptyTopFriends()
friends = sfAssignFriend(friends, 'sidekick', first)
friends = sfAssignFriend(friends, 'love', first)
assert.equal(friends.sidekick, first)
assert.equal(friends.love, null)
assert.equal(sfSlotOf(friends, first)?.id, 'sidekick')
friends = sfAssignFriend(friends, 'sidekick', second)
assert.equal(friends.sidekick, first)
assert.equal(sfOpenSlot(friends, 'sidekick'), null)
assert.equal(sfRoleStatus(friends, first, 'love'), 'held')
assert.equal(sfRoleStatus(friends, second, 'sidekick'), 'full')
assert.equal(sfRoleStatus(friends, second, 'love'), 'open')
friends = sfAssignFriend(friends, 'grand-villain', second)
assert.equal(friends['grand-villain'], null)
assert.equal(sfOpenSlot(friends, 'team')?.id, 'team-1')
friends = sfAssignFriend(friends, 'team-1', second)
assert.equal(sfOpenSlot(friends, 'team')?.id, 'team-2')
assert.equal(sfOpenSlot(friends, 'grand-villain'), null)
assert.equal(sfRemoveFriend(friends, 'sidekick').sidekick, null)

const restored = parseSfProfile(
  JSON.stringify({
    size: 8,
    friends: {
      sidekick: first,
      love: first,
      nemesis: 'not-a-person',
      'grand-villain': second,
    },
  }),
)
assert.equal(restored.size, 8)
assert.equal(restored.friends.sidekick, first)
assert.equal(restored.friends.love, null)
assert.equal(restored.friends.nemesis, null)
assert.equal(restored.friends['grand-villain'], null)
assert.equal(parseSfProfile('{broken').size, 4)

const villain = sfVillainOfDay(20000)
const entries = sfTopFriendEntries(restored, villain)
assert.equal(entries.length, 8)
const villainEntry = entries.find((entry) => entry.slot.locked)!
assert.equal(villainEntry.npc?.signature, villain.signature)
assert.equal(villainEntry.name, villain.villainAlias)
assert.equal(sfVillainOfDay(20000).signature, sfVillainOfDay(20000).signature)

const friendsList = fromRoot(
  'components/superfamous/superfamous-top-friends.vue',
)
assert.ok(friendsList.includes('store.topFriends'))
const adminPreview = fromRoot('pages/admin/superfamous.vue')
assert.ok(adminPreview.includes('<superfamous-top-friends'))
assert.ok(!title.includes('<superfamous-top-friends'))
assert.ok(!title.includes('<superfamous-box'))
assert.ok(!title.includes('overflow-y-auto'))
assert.ok(title.includes('h-full min-h-0 w-full overflow-hidden'))
assert.equal((title.match(/<img\b/g) ?? []).length, 1)
for (const screen of ['versus', 'settings', 'achievements']) {
  assert.ok(title.includes('superfamous-open-' + screen))
  assert.ok(title.includes("store.open('" + screen + "')"))
}
for (const key of [
  'start',
  'identity',
  'bid',
  'showdown',
  'rewards',
  'finale',
  'settings',
])
  assert.ok(playTab.includes('key: ' + key))
assert.ok(playTab.includes('sections:'))
assert.ok(
  fromRoot('utils/gameSaves/registry.ts').includes('kr-superfamous-profile-v1'),
)

for (let seed = 1; seed <= 200; seed += 1) {
  const hands = sfStarterDeal(seed)
  assert.equal(hands.length, 4)
  const taken = new Set<string>()
  for (const hand of hands) {
    assert.equal(hand.origins.length, 3)
    assert.equal(hand.affinities.length, 2)
    const candidates = sfHandCandidates(hand)
    assert.equal(new Set(candidates).size, 6)
    for (const candidate of candidates) {
      assert.ok(!taken.has(candidate), `seed ${seed} shares ${candidate}`)
      taken.add(candidate)
      assert.ok(SF_NPC_DECK.some((npc) => npc.signature === candidate))
    }
  }
}
assert.deepEqual(sfStarterDeal(7), sfStarterDeal(7))
assert.equal(sfStarterDeal(7, 2).length, 2)

assert.deepEqual(
  SF_FORMS.map((form) => form.powers),
  [1, 2, 3],
)
let formOneArt = 0
for (const npc of SF_NPC_DECK) {
  const starter = sfStarter(npc.signature)
  assert.ok(starter.power.name, npc.signature)
  assert.equal(
    starter.attributes.reduce((sum, entry) => sum + entry.level, 0),
    3,
    npc.signature,
  )
  assert.equal(starter.attributes[0]!.id, npc.attribute)
  if (!sfFormArt(npc.signature, 1, 'hero').pending) formOneArt += 1
  assert.ok(sfFormArt(npc.signature, 3, 'hero').url, npc.signature)
}
assert.equal(formOneArt, 48, 'Every roster identity has a first-form portrait')
assert.deepEqual(sfFormArt('mutant-air', 1, 'hero'), {
  url: '/comet-city-academy/identities/mutant-air/outcomes/student.webp',
  pending: false,
})

const asMe = parseSfProfile(
  JSON.stringify({ me: first, friends: { sidekick: first, love: second } }),
)
assert.equal(asMe.me, first)
assert.equal(asMe.friends.sidekick, null)
assert.equal(asMe.friends.love, second)
assert.equal(parseSfProfile(JSON.stringify({ me: 'nobody' })).me, null)
assert.ok(!title.includes('<superfamous-starter'))
assert.ok(adminPreview.includes('<superfamous-starter'))

assert.equal(sfPowerTotals().planned, 144)
assert.equal(sfPowerTotals().written, 144)
assert.equal(SF_POWER_PLAN.length, 1)
assert.equal(SF_POWER_PLAN[0]!.planned, SF_NPC_DECK.length * 3)
assert.equal(sfOpenCharacterPowers(4), 132)
for (const npc of SF_NPC_DECK) {
  const line = sfPowerLine(npc.signature)
  assert.deepEqual(
    line.map((power) => power.level),
    [1, 2, 3],
  )
  assert.ok(sfEvolution(npc.signature).visual.length > 10, npc.signature)
  for (const power of line) {
    assert.ok(power.name && power.hero && power.villain, npc.signature)
    assert.notEqual(power.hero, power.villain, npc.signature)
  }
}
assert.ok(!friendsList.includes('removeFriend'))

for (const npc of SF_NPC_DECK)
  for (const entry of npc.roles) {
    if (entry.role.id === 'grand-villain') {
      assert.equal(entry.reinforced, null)
      continue
    }
    assert.ok(entry.reinforced, npc.signature + ' ' + entry.role.id)
    assert.notEqual(entry.reinforced, entry.effect)
  }
assert.equal(SF_REINFORCE_COST, 2)
let cast = sfAssignFriend(sfEmptyTopFriends(), 'sidekick', first)
assert.equal(sfCanReinforce(cast, [], 'sidekick'), true)
assert.equal(sfCanReinforce(cast, ['sidekick'], 'sidekick'), false)
assert.equal(sfCanReinforce(cast, [], 'love'), false)
assert.equal(sfCanReinforce(cast, [], 'grand-villain'), false)
cast = sfAssignFriend(cast, 'love', second)
const kept = parseSfProfile(
  JSON.stringify({
    friends: cast,
    reinforced: ['love', 'nemesis', 'grand-villain', 'love'],
  }),
)
assert.deepEqual(kept.reinforced, ['love'])
const shown = sfTopFriendEntries(kept, villain)
assert.equal(shown.find((entry) => entry.slot.id === 'love')!.reinforced, true)
assert.equal(
  shown.find((entry) => entry.slot.id === 'sidekick')!.canReinforce,
  true,
)
assert.equal(shown.find((entry) => entry.slot.locked)!.canReinforce, false)
assert.ok(friendsList.includes('store.reinforce'))

const characterReview = buildSfReview({
  kind: 'character',
  signature: first,
  role: null,
  note: 'Make the second form stranger.',
})
assert.ok(characterReview)
assert.ok(characterReview.description.includes(first))
assert.ok(
  characterReview.description.includes('Make the second form stranger.'),
)
assert.equal(
  buildSfReview({ kind: 'character', signature: 'invalid', note: 'x' }),
  null,
)
assert.equal(
  buildSfReview({
    kind: 'character',
    signature: first,
    role: 'sidekick',
    note: 'x',
  }),
  null,
)
assert.deepEqual(parseSfReviewed('not json'), [])
assert.deepEqual(parseSfReviewed(JSON.stringify([first, first, 'bad'])), [
  first,
])
const reviewed = sfSetReviewed([], first, true)
assert.deepEqual(reviewed, [first])
assert.deepEqual(sfSetReviewed(reviewed, first, true), [first])
assert.deepEqual(sfSetReviewed(reviewed, first, false), [])
assert.equal(sfReviewDeck(SF_NPC_DECK, reviewed, 'reviewed').length, 1)
assert.equal(sfReviewDeck(SF_NPC_DECK, reviewed, 'unreviewed').length, 47)
assert.equal(sfReviewDeck(SF_NPC_DECK, reviewed, 'all').length, 48)
const characterPanel = fromRoot(
  'components/superfamous/superfamous-character-review.vue',
)
assert.ok(characterPanel.includes('sf-evolution-comparison'))
assert.ok(characterPanel.includes('kind="character"'))
assert.ok(!characterPanel.includes('localStorage'))

console.log('Superfamous front end: OK')

const upgradedProfile = parseSfProfile(
  JSON.stringify({
    previewRizz: 4,
    friends: { sidekick: first, love: second },
    rolePoints: { sidekick: 3, love: 1, 'grand-villain': 3 },
  }),
)
assert.equal(upgradedProfile.previewRizz, 4)
assert.deepEqual(upgradedProfile.rolePoints, { sidekick: 3, love: 1 })
assert.equal(sfProfileRizzLeft(4, upgradedProfile.rolePoints), 0)
assert.equal(
  sfProfileCanInvest(
    upgradedProfile.friends,
    upgradedProfile.rolePoints,
    4,
    'love',
  ),
  false,
)
assert.equal(
  sfProfileCanInvest(
    upgradedProfile.friends,
    upgradedProfile.rolePoints,
    5,
    'sidekick',
  ),
  false,
)
assert.equal(
  sfProfileCanInvest(
    upgradedProfile.friends,
    upgradedProfile.rolePoints,
    5,
    'love',
  ),
  true,
)
assert.equal(
  sfProfileCanInvest(
    upgradedProfile.friends,
    upgradedProfile.rolePoints,
    5,
    'grand-villain',
  ),
  false,
)
assert.equal(
  sfTopFriendEntries(upgradedProfile, villain).find(
    (entry) => entry.slot.id === 'sidekick',
  )!.level,
  3,
)
assert.deepEqual(kept.rolePoints, { love: 1 })

assert.ok(
  fromRoot('components/superfamous/superfamous-versus.vue').includes(
    '<superfamous-city-versus',
  ),
)
assert.ok(
  fromRoot('components/superfamous/superfamous-city-versus.vue').includes(
    '<superfamous-city-board',
  ),
)

for (const theme of Object.values(SF_THEMES)) {
  const parsed = parseLoop(theme)
  assert.equal(parsed.length, 16)
  assert.ok(parsed.notes.length > 12)
}
assert.equal(
  new Set(Object.values(SF_THEMES).map((theme) => JSON.stringify(theme))).size,
  3,
)
assert.deepEqual(
  Object.keys(SF_CUE_NOTES).sort(),
  SF_SOUND_PLAN.filter((cue) => cue.kind === 'effect')
    .map((cue) => cue.id)
    .sort(),
)
for (const notes of Object.values(SF_CUE_NOTES))
  assert.ok(notes.every((note) => noteFreq(note) !== null))
const silentAudio = new SuperfamousSound()
silentAudio.configure({ music: 0, effects: 100 }, false)
silentAudio.setMood('finale')
silentAudio.unlock()
silentAudio.play('doom')
silentAudio.dispose()

// The generated role and alignment assets must appear on their live surfaces,
// rather than only being registered in the art catalogue.
for (const surface of [
  'superfamous-city-versus.vue',
  'superfamous-online-board.vue',
]) {
  const source = fromRoot('components/superfamous/' + surface)
  assert.ok(source.includes('piece-${seat.alignment}'), surface)
  assert.ok(source.includes('role-${role.role}'), surface)
}
assert.ok(
  fromRoot('components/superfamous/superfamous-city-versus.vue').includes(
    "art.src('role-team')",
  ),
)
assert.ok(cityBoard.includes("artStore.src('role-grand-villain')"))
console.log('Superfamous delivered role and alignment art bindings: OK')
