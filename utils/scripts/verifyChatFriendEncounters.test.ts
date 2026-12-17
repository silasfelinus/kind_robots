import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  CHAT_DRIFT_MIN_TEXTS,
  crossoverInstruction,
  crossoverKey,
  dealScene,
  driftAllowed,
  openerRequest,
  parseEncounterKind,
  parseScene,
  replyParts,
  sceneInstruction,
  serializeScene,
  splitCrossoverReply,
  takeDriftTag,
  threadPartnerName,
  topicWords,
  type ChatScene,
} from '../chatFriendEncounter'
import { parseWakeCommand } from '../chatFriendWake'

const seeded = (values: number[]) => {
  let index = 0
  return () => values[index++ % values.length]!
}

assert.equal(parseEncounterKind('chance'), 'chance')
assert.equal(parseEncounterKind('crossover'), 'crossover')
assert.equal(parseEncounterKind('drift'), null)
assert.equal(parseEncounterKind(undefined), null)

const pools = {
  locations: [
    { title: 'Dusty Archive', description: 'Old shelves', imagePath: null },
    {
      title: 'Moon Harbor',
      flavorText: 'Boats under silver light',
      imagePath: '/images/harbor.webp',
    },
  ],
  vibes: [{ title: 'Wistful', description: 'A soft ache' }],
}
const scene = dealScene(pools, 'chance', seeded([0, 0, 0]))
assert.equal(scene.location.title, 'Moon Harbor', 'prefers a place with art')
assert.equal(scene.location.imagePath, '/images/harbor.webp')
assert.equal(scene.location.blurb, 'Boats under silver light')
assert.equal(scene.vibe.title, 'Wistful')
assert.ok(scene.hook.length > 10)
assert.equal(scene.guest, null)

const empty = dealScene({ locations: [], vibes: [] }, 'crossover', () => 0.5)
assert.ok(empty.location.title, 'falls back to a built-in place')
assert.ok(empty.vibe.title, 'falls back to a built-in vibe')

const crossScene: ChatScene = {
  ...scene,
  host: { key: 'character:3', id: 3, name: 'Ada Vance', imagePath: null },
  guest: {
    key: 'character:9',
    id: 9,
    name: 'Bo Pike',
    imagePath: '/images/bo.webp',
  },
}
const round = parseScene(serializeScene(crossScene))
assert.deepEqual(round, crossScene)
assert.equal(parseScene('not json'), null)
assert.equal(parseScene(null), null)
assert.equal(parseScene(JSON.stringify({ location: { title: 'x' } })), null)

assert.equal(crossoverKey(9, 3), 'crossover:3:9')
assert.equal(crossoverKey(3, 9), 'crossover:3:9')
assert.ok(crossoverKey(12345, 67890).length <= 40, 'fits partnerKey')

assert.equal(
  threadPartnerName('Ada Vance', 'CROSSOVER', crossScene),
  'Ada & Bo',
)
assert.equal(
  threadPartnerName('Ada Vance', 'CHANCE_ENCOUNTER', scene),
  'Ada Vance',
)

const prompt = sceneInstruction(scene, 'Silas')
assert.match(prompt, /Moon Harbor/)
assert.match(prompt, /Wistful/)
assert.match(prompt, /have not met/)
assert.match(openerRequest(scene, 'Silas', { host: 'Ada' }), /speak first/)
assert.match(
  openerRequest(scene, 'Silas', { host: 'Ada', guest: 'Bo' }),
  /Ada and Bo/,
)
const handoffScene: ChatScene = {
  ...scene,
  handoff: {
    fromName: 'Juniper',
    fromThreadId: 4,
    topic: 'jazz records',
    lines: ['Silas: what about vinyl?', 'Juniper: I love it'],
  },
}
assert.match(sceneInstruction(handoffScene, 'Silas'), /walked in on Silas/)
assert.match(openerRequest(handoffScene, 'Silas', { host: 'Rae' }), /vinyl/)

assert.match(
  crossoverInstruction('Ada', 'Bo', 'Silas', ['JOYFUL', 'SAD']),
  /never for Silas/,
)

const split = splitCrossoverReply(
  '<think>plan</think>Ada: Oh, hello there! [JOYFUL]\nBo: Who are you? [SURPRISED]\nit is late',
  'Ada Vance',
  'Bo Pike',
)
assert.equal(split.length, 2)
assert.equal(split[0]!.speaker, 'host')
assert.equal(split[0]!.content, 'Oh, hello there!')
assert.equal(split[0]!.expression, 'JOYFUL')
assert.equal(split[1]!.speaker, 'guest')
assert.match(split[1]!.content, /Who are you\?\nit is late/)
assert.equal(
  splitCrossoverReply('Just one voice here. [JOYFUL]', 'Ada', 'Bo')[0]!.speaker,
  'host',
)
assert.equal(
  splitCrossoverReply('**Bo Pike**: hi', 'Ada Vance', 'Bo Pike')[0]!.speaker,
  'guest',
)

const crossoverThread = {
  origin: 'CROSSOVER',
  scene: serializeScene(crossScene),
}
const landed = replyParts(
  'Ada: hi [JOYFUL]\nBo: hey [DRIFT: cats]',
  crossoverThread,
)
assert.equal(landed.parts.length, 2)
assert.equal(landed.parts[0]!.speaker, null)
assert.equal(landed.parts[1]!.speaker, 'character:9')
assert.equal(landed.driftTopic, null, 'a crossover never drifts')
assert.doesNotMatch(landed.parts[1]!.content, /DRIFT/)

const direct = replyParts(
  'Totally, we should go! [DRIFT: road trips] [JOYFUL]',
  {
    origin: 'DIRECT',
    scene: null,
  },
)
assert.equal(direct.parts.length, 1)
assert.equal(direct.parts[0]!.content, 'Totally, we should go!')
assert.equal(direct.parts[0]!.expression, 'JOYFUL')
assert.equal(direct.driftTopic, 'road trips')
assert.deepEqual(replyParts('  ', { origin: 'DIRECT', scene: null }).parts, [])

assert.deepEqual(takeDriftTag('no flag here'), {
  text: 'no flag here',
  topic: null,
})
assert.equal(takeDriftTag('ok [drift]').topic, 'something new')
assert.equal(
  replyParts('<think>[DRIFT: secret]</think>hi', {
    origin: 'DIRECT',
    scene: null,
  }).driftTopic,
  null,
  'a drift flag inside thinking does not count',
)

assert.equal(driftAllowed(CHAT_DRIFT_MIN_TEXTS - 1), false)
assert.equal(driftAllowed(CHAT_DRIFT_MIN_TEXTS), true)
assert.deepEqual(topicWords('The history of jazz records'), [
  'history',
  'jazz',
  'records',
])

assert.deepEqual(parseWakeCommand('surprise me', 'host'), { kind: 'surprise' })
assert.deepEqual(parseWakeCommand('crossover', 'host'), { kind: 'crossover' })
assert.deepEqual(parseWakeCommand('someone else', 'host'), { kind: 'next' })
assert.deepEqual(parseWakeCommand('keep them', 'host'), { kind: 'keep' })

const read = (path: string) => {
  assert.ok(existsSync(path), path + ' exists')
  return readFileSync(path, 'utf8')
}

const migration = read(
  'prisma/migrations/20261217030000_chat_friend_encounters/migration.sql',
)
assert.doesNotMatch(migration, /DROP|RENAME|MODIFY/i, 'additive migration')
for (const column of [
  'passedAt',
  'drift',
  'driftPending',
  'openerJobId',
  'speaker',
  'linkThreadId',
])
  assert.match(migration, new RegExp('`' + column + '`'))

const service = read('server/utils/chatFriendEncounterService.ts')
assert.match(service, /taxonomies: \[taxonomy\]/)
assert.match(service, /'SETTING'/)
assert.match(service, /'MOOD'/)
assert.match(service, /isMature: false/, 'all-ages mode deals all-ages only')
assert.match(service, /metCharacterIds/)
assert.match(service, /queueOpener/)
assert.doesNotMatch(service, /openai|anthropic|api\.key/i, 'local models only')

const chatService = read('server/utils/chatFriendService.ts')
assert.match(chatService, /provider: 'ollama'/)
assert.match(chatService, /replyParts\(/)
assert.match(chatService, /export async function landOpener/)

const memoryService = read('server/utils/chatFriendMemoryService.ts')
assert.match(memoryService, /passedAt: null/)
assert.match(memoryService, /origin: \{ not: 'CROSSOVER' \}/)

const list = read('server/api/chat-threads/index.get.ts')
assert.match(list, /passedAt: null/, 'passed encounters leave the list')
assert.match(list, /encounterCard/)
assert.match(read('server/api/chat-threads/unread.get.ts'), /passedAt: null/)
assert.match(read('server/api/chat-threads/index.post.ts'), /passedAt: null/)
assert.match(read('server/api/chat-calls/index.post.ts'), /CROSSOVER/)
assert.match(
  read('server/api/chat-threads/encounter.post.ts'),
  /startEncounter/,
)
assert.match(read('server/api/chat-threads/[id]/drift.post.ts'), /walkIn/)
assert.match(read('server/api/chat-threads/[id].get.ts'), /landOpener/)

const store = read('stores/chatFriendStore.ts')
assert.match(store, /\/api\/chat-threads\/encounter/)
assert.match(store, /async function nextEncounter/)
assert.match(store, /async function walkIn/)

for (const file of [
  'components/chat-friend/chat-friend-conversation.vue',
  'components/chat-friend/chat-friend-partner-rail.vue',
]) {
  assert.doesNotMatch(
    read(file),
    /\$fetch|performFetch|localStorage/,
    file + ' leaves fetching to the store',
  )
}
const rail = read('components/chat-friend/chat-friend-partner-rail.vue')
assert.match(rail, /chat-friend-rail-\$\{deal\.kind\}/)
const conversation = read('components/chat-friend/chat-friend-conversation.vue')
assert.match(conversation, /chat-friend-encounter-next/)
assert.match(conversation, /chat-friend-drift-toggle/)
assert.match(conversation, /chat-friend-walk-in-note/)
const page = read('components/pages/serendipity-page.vue')
assert.match(page, /@encounter="dealEncounter"/)
assert.match(page, /:mode="friendMode"/)

const pkg = JSON.parse(read('package.json')) as {
  scripts?: Record<string, string>
}
assert.ok(pkg.scripts?.['test:chat-friend-encounters'])
assert.match(
  read('.github/workflows/contract-tests.yml'),
  /test:chat-friend-encounters/,
)

console.log('verifyChatFriendEncounters: ok')
