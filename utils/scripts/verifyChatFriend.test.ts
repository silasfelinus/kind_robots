import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import {
  CHAT_EXPRESSIONS,
  CHAT_FRIEND_JOB_PREFIX,
  CHAT_FRIEND_MAX_TEXT,
  CHAT_FRIEND_AWAY_LINES_MAX,
  awayLine,
  cleanReply,
  normalizeAwayLines,
  parseAwayLines,
  serializeAwayLines,
  historyMessages,
  parseChatText,
  parsePartnerRef,
  partnerActivity,
  partnerKey,
  receiptFromJob,
  replyJobKey,
  textingInstruction,
} from '../chatFriend'
import { CHAT_FRIEND_PRESETS, presetBySlug } from '../chatFriendPresets'
import {
  FRESH_NAME_MAX,
  FRESH_PARTNER_MODULE,
  freshAvatarPrompt,
  freshPartnerBot,
  isFreshPartner,
  normalizeFreshPartner,
  parseCompanionMode,
  parsePartnerSource,
  partnerFitsMode,
} from '../chatFriendPartners'
import { checkArtPromptContract } from '../../server/utils/artPromptContract'

assert.equal(partnerKey('BOT', 4), 'bot:4')
assert.equal(partnerKey('CHARACTER', 12), 'character:12')
assert.ok(partnerKey('CHARACTER', 2 ** 40).length <= 40)

assert.deepEqual(parsePartnerRef({ partnerKind: 'BOT', partnerId: '7' }), {
  kind: 'BOT',
  id: 7,
})
assert.equal(parsePartnerRef({ partnerKind: 'USER', partnerId: 1 }), null)
assert.equal(parsePartnerRef({ partnerKind: 'BOT', partnerId: 0 }), null)
assert.equal(parsePartnerRef({ partnerKind: 'BOT', partnerId: 1.5 }), null)
assert.equal(parsePartnerRef([]), null)

const requestId = '0f8c2b6e-9a1d-4c3b-8e7f-123456789abc'
assert.deepEqual(parseChatText({ content: '  hi\r\nthere ', requestId }), {
  content: 'hi\nthere',
  requestId,
})
assert.equal(parseChatText({ content: '   ', requestId }), null)
assert.equal(
  parseChatText({ content: 'x'.repeat(CHAT_FRIEND_MAX_TEXT + 1), requestId }),
  null,
)
assert.equal(parseChatText({ content: 'hi', requestId: 'not a uuid!' }), null)

const key = replyJobKey(123456, 9876543) + ':' + Date.now()
assert.ok(key.startsWith(CHAT_FRIEND_JOB_PREFIX))
assert.ok(key.length <= 80, 'reply idempotency key fits the TextJob limit')

assert.equal(receiptFromJob('PENDING'), 'DELIVERED')
assert.equal(receiptFromJob('CLAIMED'), 'READ')
assert.equal(receiptFromJob('DONE'), 'DONE')
assert.equal(receiptFromJob('FAILED'), 'FAILED')
assert.equal(receiptFromJob('CANCELLED'), 'FAILED')

assert.equal(partnerActivity('READ', true), 'typing')
assert.equal(partnerActivity('DELIVERED', true), 'busy')
assert.equal(partnerActivity('DELIVERED', false), 'delivered')
assert.equal(partnerActivity(null, true), 'idle')

for (let seed = -3; seed < 12; seed += 1) {
  const line = awayLine('Zuzu', seed)
  assert.ok(line.includes('Zuzu') && !line.includes('{name}'))
}

assert.equal(
  awayLine('Juniper', 1, ['{name} is out', '{name} will be back']),
  'Juniper will be back',
)
assert.deepEqual(normalizeAwayLines(['  a  b ', '', 'a b', 'c']), ['a b', 'c'])
assert.equal(normalizeAwayLines(['x'.repeat(121)]), null)
assert.equal(normalizeAwayLines([1]), null)
assert.equal(normalizeAwayLines('nope'), null)
assert.equal(
  normalizeAwayLines(
    Array.from({ length: CHAT_FRIEND_AWAY_LINES_MAX + 1 }, (_, i) => `l${i}`),
  ),
  null,
)
assert.deepEqual(parseAwayLines(serializeAwayLines(['one', 'two'])), [
  'one',
  'two',
])
assert.deepEqual(parseAwayLines('not json'), [])
assert.deepEqual(parseAwayLines(null), [])
assert.equal(serializeAwayLines([]), null)

assert.equal(CHAT_FRIEND_PRESETS.length, 6, 'six talk-aloud presets')
assert.equal(
  new Set(CHAT_FRIEND_PRESETS.map((preset) => preset.slug)).size,
  6,
  'preset slugs are unique',
)
for (const preset of CHAT_FRIEND_PRESETS) {
  assert.equal(presetBySlug(preset.slug), preset)
  assert.ok(preset.slug.length <= 255)
  assert.ok(preset.name.length <= 256)
  assert.ok(preset.botIntro.length <= 3000)
  for (const field of [
    preset.subtitle,
    preset.description,
    preset.personality,
    preset.avatarImage,
    preset.userIntro,
    preset.prompt,
  ])
    assert.ok(field && field.length <= 764, `${preset.slug} fits Bot columns`)
  assert.deepEqual(
    normalizeAwayLines(preset.awayLines),
    preset.awayLines,
    `${preset.slug} away lines are clean`,
  )
  assert.ok(preset.awayLines.every((line) => line.includes('{name}')))
  assert.ok(preset.openers.length >= 2)
  assert.ok(preset.openers.every((line) => line.length <= 400))
}

const instruction = textingInstruction('Silas')
assert.ok(instruction.includes('Silas'))
for (const tag of CHAT_EXPRESSIONS) assert.ok(instruction.includes(`[${tag}]`))

assert.deepEqual(
  historyMessages([
    { sender: 'PARTNER', content: 'hey!' },
    { sender: 'USER', content: 'one' },
    { sender: 'USER', content: 'two' },
    { sender: 'SYSTEM', content: 'ignored' },
    { sender: 'PARTNER', content: 'hi' },
    { sender: 'USER', content: 'three' },
  ]),
  [
    { role: 'user', content: 'one\ntwo' },
    { role: 'assistant', content: 'hi' },
    { role: 'user', content: 'three' },
  ],
  'double texts merge and the window opens on a user turn',
)
const trimmed = historyMessages(
  [
    { sender: 'USER', content: 'a'.repeat(50) },
    { sender: 'PARTNER', content: 'b'.repeat(50) },
    { sender: 'USER', content: 'c'.repeat(20) },
  ],
  16,
  60,
)
assert.deepEqual(trimmed, [{ role: 'user', content: 'c'.repeat(20) }])

assert.deepEqual(cleanReply('<think>plan</think>Sounds fun! [JOYFUL]'), {
  content: 'Sounds fun!',
  expression: 'JOYFUL',
})
assert.deepEqual(cleanReply('Keep [this] bracket [sorrowful]'), {
  content: 'Keep [this] bracket',
  expression: 'SORROWFUL',
})
assert.equal(cleanReply('no tag here').expression, null)

const routes = 'server/api/chat-threads'
for (const route of [
  'control.get.ts',
  'control.post.ts',
  'partners.get.ts',
  'index.get.ts',
  'index.post.ts',
  '[id].get.ts',
  '[id].patch.ts',
  '[id]/messages.post.ts',
  '[id]/retry.post.ts',
  '[id]/away-lines.patch.ts',
]) {
  const source = readFileSync(`${routes}/${route}`, 'utf8')
  assert.match(
    source,
    /requireChatFriendUser/,
    `${route} is limited to admin and family accounts`,
  )
  assert.match(source, /no-store/, `${route} is never cached`)
}
assert.match(
  readFileSync(`${routes}/control.post.ts`, 'utf8'),
  /isAdmin/,
  'only an admin flips the Chat Friend switch',
)
assert.match(
  readFileSync(`${routes}/[id]/away-lines.patch.ts`, 'utf8'),
  /isAdmin/,
  'only an admin edits away lines',
)
assert.match(
  readFileSync(`${routes}/[id]/messages.post.ts`, 'utf8'),
  /chatFriendEnabled/,
  'texts are refused while chat is resting',
)
assert.match(
  readFileSync('server/api/text-jobs/index.post.ts', 'utf8'),
  /CHAT_FRIEND_JOB_PREFIX/,
  'the generic text job route cannot forge chat reply keys',
)

const service = readFileSync('server/utils/chatFriendService.ts', 'utf8')
assert.match(service, /visibilityWhere/, 'partner reads respect visibility')
assert.doesNotMatch(service, /artQueue|pauseArt|QueueControl.*id: 1\b/)

const migrations = readdirSync('prisma/migrations').filter((name) =>
  name.endsWith('_chat_friend_texting'),
)
assert.equal(migrations.length, 1)
const sql = readFileSync(
  `prisma/migrations/${migrations[0]}/migration.sql`,
  'utf8',
)
assert.doesNotMatch(sql, /\bDROP\b|\bALTER TABLE `(?!Chat)/i)
assert.match(sql, /CREATE TABLE `ChatThread`/)
assert.match(sql, /CREATE TABLE `ChatMessage`/)

const awaySql = readdirSync('prisma/migrations').filter((name) =>
  name.endsWith('_chat_friend_away_lines'),
)
assert.equal(awaySql.length, 1)
const awayMigration = readFileSync(
  `prisma/migrations/${awaySql[0]}/migration.sql`,
  'utf8',
)
assert.doesNotMatch(awayMigration, /\bDROP\b|NOT NULL/i)
assert.match(
  awayMigration,
  /ALTER TABLE `Bot` ADD COLUMN `awayLines` TEXT NULL/,
)
assert.match(
  awayMigration,
  /ALTER TABLE `Character` ADD COLUMN `awayLines` TEXT NULL/,
)
assert.match(service, /update: \{\}/, 'presets never overwrite an edited bot')

assert.equal(parsePartnerSource('narrator'), 'narrator')
assert.equal(parsePartnerSource('bot'), 'bot')
assert.equal(parsePartnerSource('user'), null)
assert.equal(parseCompanionMode('mature'), 'mature')
assert.equal(parseCompanionMode('anything'), 'standard')
assert.equal(partnerFitsMode({ isMature: true }, 'standard'), false)
assert.equal(partnerFitsMode({ isMature: true }, 'mature'), true)
assert.equal(partnerFitsMode({ isMature: false }, 'standard'), true)

const design = normalizeFreshPartner({
  name: '  Marisol  ',
  about: 'A retired lighthouse keeper   who collects sea glass',
  personality: 'Dry humor',
  talk: 'Short texts',
  look: 'Weathered older woman, silver braid, yellow raincoat',
})
assert.ok(design)
assert.equal(design.name, 'Marisol')
assert.equal(design.about, 'A retired lighthouse keeper who collects sea glass')
assert.equal(design.mature, false)
assert.equal(normalizeFreshPartner({ name: 'No about' }), null)
assert.equal(normalizeFreshPartner({ name: 'x', about: 'y', userId: 1 }), null)
assert.equal(
  normalizeFreshPartner({ name: 'x', about: 'y', mature: 'yes' }),
  null,
)
assert.equal(
  normalizeFreshPartner({ name: 'x'.repeat(FRESH_NAME_MAX + 1), about: 'y' }),
  null,
)
const freshRow = freshPartnerBot(design, { id: 9, username: 'silas' }, false)
assert.equal(freshRow.BotType, 'CHATBOT')
assert.equal(freshRow.isPublic, false)
assert.equal(freshRow.userId, 9)
assert.equal(freshRow.isMature, false)
assert.ok(isFreshPartner(freshRow.modules))
assert.ok(freshRow.modules.includes(FRESH_PARTNER_MODULE))
assert.equal(isFreshPartner('ChatFriend'), false)
assert.match(freshRow.botIntro, /Who you are: A retired lighthouse keeper/)
const avatarPrompt = freshAvatarPrompt(design.look, design.name)
assert.match(avatarPrompt, /^Weathered older woman/)
assert.deepEqual(
  checkArtPromptContract({ prompt: avatarPrompt, engine: 'krea2' }),
  [],
)
assert.match(freshAvatarPrompt('', 'Marisol'), /^Marisol, head and shoulders/)

const freshRoute = readFileSync(
  'server/api/chat-threads/partners.post.ts',
  'utf8',
)
assert.match(freshRoute, /requireChatFriendUser/)
assert.match(freshRoute, /normalizeFreshPartner/)
assert.match(service, /viewerShowsMature\(auth\.user\)/)
assert.match(service, /FRESH_PARTNER_LIMIT/)

assert.ok(!existsSync('pages/admin/chat-friend.vue'))
assert.ok(!existsSync('content/channels/admin/chat-friend.md'))
assert.match(
  readFileSync('nuxt.config.ts', 'utf8'),
  /'\/admin\/chat-friend': \{ redirect: \{ to: '\/serendipity'/,
)
const page = readFileSync('components/pages/serendipity-page.vue', 'utf8')
assert.match(page, /useChatFriendStore/)
assert.match(page, /<chat-friend-partner-rail/)
assert.match(page, /<chat-friend-add-partner/)
assert.match(page, /<chat-friend-conversation/)
assert.match(page, /partnerFitsMode/)
const addPane = readFileSync(
  'components/chat-friend/chat-friend-add-partner.vue',
  'utf8',
)
for (const source of ['character', 'bot', 'narrator', 'fresh'])
  assert.match(addPane, new RegExp(`key: '${source}'`))
const friendStore = readFileSync('stores/chatFriendStore.ts', 'utf8')
assert.match(friendStore, /entityType: 'bot'/)
assert.match(friendStore, /field: 'avatarImage'/)
assert.match(friendStore, /\/api\/art\/enqueue/)
for (const file of readdirSync('components/chat-friend')) {
  const source = readFileSync(`components/chat-friend/${file}`, 'utf8')
  assert.doesNotMatch(
    source,
    /\$fetch|performFetch|localStorage/,
    `${file} leaves API calls to the store`,
  )
}

console.log('chat friend: texting contract verified')
