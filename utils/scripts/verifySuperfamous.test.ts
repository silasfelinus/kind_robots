import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SF_FRONT_ART, sfPendingFrontArt } from '../superfamous/art'
import {
  SF_ATTRIBUTES,
  SF_NPC_DECK,
  SF_ROLES,
  SF_SCHEMES,
  sfDeckCounts,
  sfDrawHand,
} from '../superfamous/deck'
import {
  parseSfSettings,
  SF_DEFAULT_SETTINGS,
  SF_MENU,
  SF_PLANS,
  SF_SOUND_PLAN,
} from '../superfamous/frontEnd'
import {
  buildSfReview,
  SF_REVIEW_NOTE_LIMIT,
  SF_REVIEW_PREFIX,
} from '../superfamous/review'
import { PROJECT_PLACEMENTS } from '../projectPlacements'
import { GAME_SAVES } from '../gameSaves/registry'

const fromRoot = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

assert.equal(SF_ATTRIBUTES.length, 6)
assert.equal(SF_ROLES.length, 6)
assert.equal(SF_NPC_DECK.length, 48)
assert.equal(new Set(SF_NPC_DECK.map((npc) => npc.signature)).size, 48)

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
  assert.equal(entry.state, 'planned')
  assert.ok(SF_PLANS[entry.id].items.length >= 4, entry.id)
  assert.ok(`menu-${entry.id}` in SF_FRONT_ART)
}
assert.equal(SF_PLANS.achievements.items.length, 12)
assert.ok(SF_SOUND_PLAN.some((cue) => cue.kind === 'music'))
assert.ok(SF_SOUND_PLAN.some((cue) => cue.kind === 'effect'))
assert.ok(sfPendingFrontArt().length <= Object.keys(SF_FRONT_ART).length)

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
    }),
  ),
  {
    music: 100,
    effects: 0,
    textSize: 'medium',
    reducedMotion: true,
    highContrast: false,
  },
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
  'superfamous-plan',
  'superfamous-settings',
  'superfamous-review-note',
]) {
  const source = fromRoot(`components/superfamous/${component}.vue`)
  assert.ok(!source.includes('localStorage'), component)
  assert.ok(!source.includes('$fetch'), component)
}

console.log('Superfamous front end: OK')
