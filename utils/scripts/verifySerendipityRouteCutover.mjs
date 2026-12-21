import {
  buildVisemeTimeline,
  phonemePose,
  visemeAtAudioTime,
} from '../serendipityViseme.ts'
import {
  visemesFromSamples,
  visemesFromText,
  reanchorDeviceTimeline,
  mouthOpenness,
} from '../serendipityAudioVisemes.ts'
import {
  companionMotionPilot,
  validMotionMetadata,
} from '../serendipityMotionPilot.ts'
import {
  startChatTiming,
  observeChatTiming,
  interruptChatTiming,
  observeAutomaticSpeechStart,
} from '../serendipityChatTiming.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  chatReceiptAccessible,
  chatReceiptGone,
  chatReceiptReadPath,
} from '../serendipityChatReceipt.ts'
import {
  mediaDiscovery,
  trustedMediaOrigin,
  parseMediaLibraries,
  parseMediaPage,
  parseMusicGroupPage,
  parseMediaFolderPage,
  hasMediaControlCharacters,
} from '../serendipityMediaDiscovery.ts'
import {
  replyVoicePreference,
  replyVoiceKey,
  replySpeechPlan,
  savedAssistantDeviceVoice,
} from '../serendipityReplySpeech.ts'
import { resolveVoiceTheme } from '../serendipityThemeName.ts'
import {
  nextPortraitVariant,
  portraitPreference,
  portraitPreferenceKey,
} from '../serendipityPortraitPlayback.ts'
import {
  chatModelChoices,
  chatPresetRequest,
  SERENDIPITY_CHAT_PRESETS,
} from '../serendipityChatPreset.ts'
import {
  ConversationWindow,
  conversationDeadline,
} from '../serendipityConversationWindow.ts'
import {
  mergeVoiceCatalogChoices,
  visitVoiceCatalogPages,
} from '../serendipityCatalogPages.ts'
import {
  matchingRelayCredential,
  relayCredentialId,
  relayAutoConnectPreference,
} from '../serendipityCredentialVault.ts'

const rootPath = 'content/admin/serendipity.md'
const channelPath = 'content/channels/admin/serendipity.md'
const componentPath = 'components/pages/serendipity-page.vue'

for (const path of [rootPath, channelPath, componentPath]) {
  assert.equal(
    fs.existsSync(path),
    true,
    `missing canonical Serendipity file: ${path}`,
  )
}

for (const path of [
  'content/channels/admin/retired/serendipity.md',
  'content/channels/projects/serendipity.md',
  'content/serendipity.md',
  'content/serendipity-voice.md',
  'content/channels/play/serendipity-voice.md',
  'content/channels/plan/serendipity-voice.md',
  'content/channels/plan/serendipity.md',
  'components/pages/serendipity-voice-page.vue',
]) {
  assert.equal(
    fs.existsSync(path),
    false,
    `obsolete Serendipity identity or placement remains: ${path}`,
  )
}

const root = fs.readFileSync(rootPath, 'utf8')
const channel = fs.readFileSync(channelPath, 'utf8')
const component = fs.readFileSync(componentPath, 'utf8')
const dashboard = fs.readFileSync('stores/helpers/dashboardHelper.ts', 'utf8')
const voiceLab = fs.readFileSync(
  'components/conductor/voice-lab-page.vue',
  'utf8',
)
const boundary = fs.readFileSync(
  'docs/products/storybook-taskmaster-boundary.md',
  'utf8',
)

assert.match(root, /^title: Serendipity$/m)
assert.match(root, /^channelKey: admin$/m)
assert.match(root, /^tabKey: serendipity$/m)
assert.match(root, /^requiredRole: ADMIN$/m)
assert.match(root, /:serendipity-page\s*$/m)
assert.doesNotMatch(root, /serendipity-voice-page/)

assert.match(channel, /^channelKey: admin$/m)
assert.match(channel, /^tabKey: serendipity$/m)
assert.doesNotMatch(channel, /^parentTabKey: retired$/m)
assert.match(channel, /^label: Serendipity$/m)
assert.match(channel, /^title: Serendipity$/m)
assert.match(channel, /^route: \/admin\/serendipity$/m)
assert.match(channel, /^requiredRole: ADMIN$/m)
assert.doesNotMatch(channel, /^route: \/serendipity-voice$/m)

assert.match(component, /<h1\b[^>]*>\s*\{\{ companionName \}\}\s*<\/h1>/)
assert.doesNotMatch(component, /components\/pages\/serendipity-voice-page\.vue/)

assert.doesNotMatch(dashboard, /key: 'serendipity'/)
assert.doesNotMatch(dashboard, /route: '\/serendipity-voice'/)
assert.doesNotMatch(dashboard, /key: 'serendipity-voice'/)

assert.match(voiceLab, /to="\/admin\/serendipity"/)
assert.match(voiceLab, /href: '\/admin\/serendipity'/)
assert.doesNotMatch(voiceLab, /(?:to="|href: ')\/serendipity-voice/)

assert.match(
  boundary,
  /`\/admin\/serendipity` is the canonical Serendipity product route/,
)
assert.match(boundary, /`\/serendipity-voice` must not remain as a route/)

const store = fs.readFileSync('stores/serendipityVoiceStore.ts', 'utf8')
assert.match(store, /http:\/\/127\.0\.0\.1:4173/)
assert.doesNotMatch(store, /localStorage|sessionStorage/)
assert.match(store, /authorization: 'Bearer ' \+ localCredential/)
assert.match(store, /redirect: 'error'/)
assert.match(store, /credentials: 'omit'/)
assert.match(store, /pendingBoot !== bootId/)
assert.match(store, /commandsData\.bootId !== messagesData\.bootId/)
assert.match(store, /localCredential = ''/)
assert.match(component, /type="password"/)
assert.match(component, /voice\.start\(credential\.value\)/)
assert.match(
  store,
  /mediation: automatic \? \('silent' as const\) : \('required' as const\)/,
)
assert.match(store, /navigator\.credentials\.store/)
assert.match(store, /vaultAbort\?\.abort\(\)/)
assert.match(store, /accountId !== vaultAccountId\(\)/)
assert.match(component, /Connect with saved key/)
assert.match(component, /Save key in password manager/)
const sample = 'x'.repeat(32)
const entry = { type: 'password', id: relayCredentialId(12), password: sample }
assert.equal(matchingRelayCredential(entry, 12), sample)
assert.equal(matchingRelayCredential(entry, 13), null)
assert.equal(
  matchingRelayCredential({ ...entry, id: 'account-login' }, 12),
  null,
)
assert.equal(
  matchingRelayCredential({ ...entry, type: 'public-key' }, 12),
  null,
)
assert.equal(matchingRelayCredential({ ...entry, password: 'short' }, 12), null)
assert.equal(
  matchingRelayCredential({ ...entry, password: sample + ' ' }, 12),
  null,
)
assert.equal(matchingRelayCredential(null, 12), null)
assert.doesNotMatch(component, /onMounted\(/)

const placements = fs.readFileSync('utils/projectPlacements.ts', 'utf8')
const projectStore = fs.readFileSync('stores/projectStore.ts', 'utf8')
assert.match(
  placements,
  /serendipity: \{\s*channelKey: 'admin',\s*tabKey: 'serendipity',\s*route: '\/admin\/serendipity'/,
)
assert.match(projectStore, /async function restoreSerendipityPlacement\(/)
assert.match(projectStore, /project\.conductorSlug !== 'serendipity'/)
assert.match(component, /projects\.restoreSerendipityPlacement\(\)/)
assert.match(component, /activePanel === 'feed'/)
assert.match(component, /popup === 'effects'/)
assert.match(component, /min-h-0 flex-1 overflow-y-auto/)

const todoRead = fs.readFileSync('server/api/serendipity/todos.get.ts', 'utf8')
assert.match(todoRead, /await requireApiUser\(event\)/)
assert.match(todoRead, /auth\.kind !== 'jwt'/)
assert.match(
  todoRead,
  /where = \{\s*userId: auth\.user\.id,\s*status: 'OPEN' as const,\s*category: personalTaskCategory\(kind\),/,
)
assert.match(todoRead, /private, no-store/)
assert.match(todoRead, /take: 20/)
assert.match(todoRead, /\['HIGH', 'NORMAL', 'LOW'\] as const/)
assert.match(todoRead, /groups\.flat\(\)\.slice\(0, 20\)/)
assert.match(todoRead, /prisma\.todo\.count\(\{ where \}\)/)
assert.match(todoRead, /!auth\.isAdmin && !userHasRole\(auth\.user, 'FAMILY'\)/)
assert.doesNotMatch(
  todoRead,
  /readBody|\$queryRaw|\.create\(|\.update\(|\.delete\(/,
)

assert.match(
  component,
  /user\.isLoggedIn && \(user\.isAdmin \|\| user\.isFamily\)/,
)
assert.match(component, /activePanel === 'queue'/)
const agentStore = fs.readFileSync('stores/serendipityAgentStore.ts', 'utf8')
assert.match(agentStore, /data\.userId !== accountId/)
assert.match(agentStore, /\/api\/serendipity\/todos/)
assert.doesNotMatch(agentStore, /localStorage|sessionStorage|127\.0\.0\.1/)

console.log(
  'Serendipity route cutover contract passed: canonical identity, Admin placement, and account-scoped APIs are pinned.',
)

const dispatch = fs.readFileSync('server/api/serendipity/todos.post.ts', 'utf8')
const workerRead = fs.readFileSync(
  'server/api/serendipity/worker/todos.get.ts',
  'utf8',
)
const workerDone = fs.readFileSync(
  'server/api/serendipity/worker/todos/[id].patch.ts',
  'utf8',
)
assert.match(dispatch, /auth\.kind !== 'jwt'/)
assert.match(dispatch, /SERENDIPITY_AGENT_DISPATCH_ENABLED !== 'true'/)
assert.match(dispatch, /prisma\.\$transaction/)
assert.match(dispatch, /category: 'AGENT'/)
assert.match(dispatch, /serendipityRequestHash: hash/)
for (const source of [workerRead, workerDone]) {
  assert.match(source, /auth\.kind !== 'jwt' \|\| !auth\.isAdmin/)
  assert.match(
    source,
    /serendipityRequestKey: \{ startsWith: 'serendipity:' \}/,
  )
}
assert.match(workerDone, /body\.status !== 'DONE'/)
assert.match(workerDone, /status: 'OPEN'/)

assert.match(
  todoRead,
  /dispatchEnabled:\s*kind === 'agent' &&\s*process\.env\.SERENDIPITY_AGENT_DISPATCH_ENABLED === 'true'/,
)
assert.match(
  agentStore,
  /createAgentBatch\(\s*crypto\.randomUUID\(\),\s*drafts\s*,?\s*\)/,
)
assert.match(
  agentStore,
  /validateAgentReceipt\(\s*response\.data,\s*accountId,\s*batch\s*,?\s*\)/,
)
assert.match(agentStore, /body: JSON\.stringify\(batch\)/)
assert.match(component, /Confirm and queue work/)
assert.match(component, /Retry same submission/)

const commandGet = fs.readFileSync(
  'server/api/serendipity/commands.get.ts',
  'utf8',
)
const commandPost = fs.readFileSync(
  'server/api/serendipity/commands.post.ts',
  'utf8',
)
for (const source of [commandGet, commandPost]) {
  assert.match(source, /auth\.kind !== 'jwt'/)
  assert.match(source, /userHasRole\(auth\.user, 'FAMILY'\)/)
  assert.match(source, /private, no-store/)
}
assert.match(commandGet, /where: \{ userId: auth\.user\.id \}/)
assert.match(commandPost, /const userId = auth\.user\.id/)
assert.match(commandPost, /userId_phrase: key/)
assert.match(component, /activePanel === 'commands'/)
assert.match(component, /mappedPhrase\(text\)/)

const catalogPages = []
let catalogChoices = []
const fixturePages = [
  {
    more: true,
    choices: [
      { kind: 'bot', id: 'raven', name: 'Raven' },
      { kind: 'character', id: 'a', name: 'A' },
    ],
  },
  {
    more: true,
    choices: [
      { kind: 'bot', id: 'sable', name: 'Sable' },
      { kind: 'bot', id: 'raven', name: 'Raven' },
    ],
  },
  { more: false, choices: [{ kind: 'bot', id: 'zuzu', name: 'Zuzu' }] },
]
assert.equal(
  await visitVoiceCatalogPages(
    0,
    () => true,
    async (page) => {
      catalogPages.push(page)
      return fixturePages[page]
    },
    (data) => {
      catalogChoices = mergeVoiceCatalogChoices(catalogChoices, data.choices)
    },
  ),
  true,
)
assert.deepEqual(catalogPages, [0, 1, 2])
assert.deepEqual(
  catalogChoices.map((choice) => choice.id),
  ['raven', 'sable', 'zuzu', 'a'],
)
let current = true
let accepted = 0
assert.equal(
  await visitVoiceCatalogPages(
    0,
    () => current,
    async () => {
      current = false
      return { more: true }
    },
    () => {
      accepted++
    },
  ),
  false,
)
assert.equal(accepted, 0)
const resumed = []
assert.equal(
  await visitVoiceCatalogPages(
    2,
    () => true,
    async (page) => {
      resumed.push(page)
      return { more: false }
    },
    () => {},
  ),
  true,
)
assert.deepEqual(resumed, [2])
const profileStore = fs.readFileSync(
  'stores/serendipityVoiceProfileStore.ts',
  'utf8',
)
const picker = fs.readFileSync(
  'components/serendipity-voice-profiles.vue',
  'utf8',
)
assert.match(profileStore, /visitVoiceCatalogPages\(/)
assert.match(
  profileStore,
  /mergeVoiceCatalogChoices\(choices\.value, incoming\)/,
)
assert.match(picker, /Loading remaining pages/)
assert.match(picker, /Retry remaining companions/)

assert.equal(
  conversationDeadline({ requested: true, remainingMs: 30000 }, 100),
  29100,
)
for (const raw of [
  null,
  { requested: false, remainingMs: 30000 },
  { requested: true, remainingMs: 1000 },
  { requested: true, remainingMs: 30001 },
])
  assert.throws(() => conversationDeadline(raw, 0))

const reservationActions = []
const reservationStates = []
let reservationCurrent = true
let scheduled = null
let clockNow = 100
const reservationClock = {
  now: () => clockNow,
  schedule: (callback) => {
    scheduled = callback
    return 1
  },
  cancel: () => {
    scheduled = null
  },
}
const reservationTransport = async (path, payload) => {
  assert.equal(path, '/api/conversation')
  assert.equal(payload.clientId, 'fixture-window')
  reservationActions.push(payload.action)
  return payload.action === 'release'
    ? { requested: false, remainingMs: 0 }
    : { requested: true, remainingMs: 30000 }
}
const reservation = new ConversationWindow(
  reservationTransport,
  () => reservationCurrent,
  (state) => reservationStates.push(state),
  'fixture-window',
  reservationClock,
)
reservation.start()
await new Promise(setImmediate)
assert.deepEqual(reservationStates, ['requesting', 'requested'])
assert.deepEqual(reservationActions, ['acquire'])
clockNow += 10000
scheduled()
await new Promise(setImmediate)
assert.deepEqual(reservationActions, ['acquire', 'renew'])
reservationCurrent = false
scheduled()
await new Promise(setImmediate)
assert.deepEqual(reservationActions, ['acquire', 'renew', 'release'])
assert.equal(reservationStates.at(-1), 'shared')
assert.equal(scheduled, null)
reservation.start()
assert.deepEqual(reservationActions, ['acquire', 'renew', 'release'])

const staleActions = []
const staleStates = []
let resolveAcquire
const stale = new ConversationWindow(
  async (_path, payload) => {
    staleActions.push(payload.action)
    if (payload.action === 'acquire')
      return new Promise((resolve) => {
        resolveAcquire = resolve
      })
    return { requested: false, remainingMs: 0 }
  },
  () => true,
  (state) => staleStates.push(state),
  'stale-window',
  reservationClock,
)
stale.start()
const closing = stale.stop()
assert.deepEqual(staleActions, ['acquire'])
resolveAcquire({ requested: true, remainingMs: 30000 })
await closing
assert.deepEqual(staleActions, ['acquire', 'release'])
assert.deepEqual(staleStates, ['requesting', 'releasing', 'shared'])

const expiredActions = []
const expiredStates = []
const expired = new ConversationWindow(
  async (_path, payload) => {
    expiredActions.push(payload.action)
    if (payload.action === 'release') throw new Error('offline')
    return { requested: true, remainingMs: 30000 }
  },
  () => true,
  (state) => expiredStates.push(state),
  'expired-window',
  reservationClock,
)
expired.start()
await new Promise(setImmediate)
clockNow += 30000
scheduled()
await new Promise(setImmediate)
assert.deepEqual(expiredActions, ['acquire', 'release'])
assert.equal(expiredStates.at(-1), 'unconfirmed')

assert.match(component, /data-testid="serendipity-dedicated-conversation"/)
assert.match(component, /voice\.toggleConversation\(\)/)
assert.match(store, /stopConversation\(\)[\s\S]*vaultOperation\+\+/)
assert.match(
  store,
  /path === '\/api\/conversation' && payload\.action === 'release'/,
)

const chatFixtures = [
  { model: 'standard:4b', provider: 'ollama', isMature: false },
  { model: 'adult:4b', provider: 'ollama', isMature: true },
  { model: 'adult-gguf', provider: 'comfy', isMature: true },
]
assert.deepEqual(
  chatModelChoices(chatFixtures, false, 'standard:4b', 'adult:4b'),
  { standard: 'standard:4b' },
)
assert.deepEqual(chatModelChoices(chatFixtures, true, 'standard:4b'), {
  standard: 'standard:4b',
  mature: 'adult:4b',
})
assert.deepEqual(
  chatModelChoices(chatFixtures, true, 'adult:4b', 'standard:4b'),
  { standard: null, mature: null },
)
assert.deepEqual(
  chatModelChoices(
    [
      ...chatFixtures,
      { model: 'other:4b', provider: 'ollama', isMature: true },
    ],
    true,
    'standard:4b',
  ),
  { standard: 'standard:4b', mature: null },
)
assert.deepEqual(
  chatModelChoices(
    [
      ...chatFixtures,
      { model: 'other:4b', provider: 'ollama', isMature: true },
    ],
    true,
    'standard:4b',
    'other:4b',
  ),
  { standard: 'standard:4b', mature: 'other:4b' },
)
assert.equal(chatModelChoices([], true, 'standard:4b').mature, null)
const chatRequest = {
  mode: 'mature',
  message: '  Discuss a complex relationship.  ',
  requestId: 'b20d5407-8b65-440c-91d6-16231e7f7201',
}
assert.equal(
  chatPresetRequest(chatRequest).message,
  'Discuss a complex relationship.',
)
assert.throws(() => chatPresetRequest({ ...chatRequest, model: 'arbitrary' }))
assert.throws(() => chatPresetRequest({ ...chatRequest, system: 'arbitrary' }))
assert.throws(() => chatPresetRequest({ ...chatRequest, mode: 'unknown' }))
assert.throws(() =>
  chatPresetRequest({ ...chatRequest, message: 'x'.repeat(2001) }),
)
assert.notEqual(
  SERENDIPITY_CHAT_PRESETS.standard.system,
  SERENDIPITY_CHAT_PRESETS.mature.system,
)
assert.equal(SERENDIPITY_CHAT_PRESETS.mature.label, 'Mature chat · Lenny Bruce')
assert.match(SERENDIPITY_CHAT_PRESETS.mature.system, /inspired by Lenny Bruce/)
assert.doesNotMatch(SERENDIPITY_CHAT_PRESETS.mature.system, /Dorothy Parker/)
const chatPost = fs.readFileSync('server/api/serendipity/chat.post.ts', 'utf8')
const chatGet = fs.readFileSync('server/api/serendipity/chat.get.ts', 'utf8')
const chatStore = fs.readFileSync('stores/serendipityChatStore.ts', 'utf8')
assert.match(chatPost, /requireVoiceSettingUser\(event\)/)
assert.match(chatPost, /viewerShowsMature\(auth.user\)/)
assert.match(chatPost, /input.mode === 'mature' && !eligible/)
assert.match(chatPost, /SERENDIPITY_CHAT_PRESETS\[input.mode\].system/)
assert.match(chatPost, /isolationLevel: 'Serializable'/)
assert.match(chatGet, /userId: auth.user.id/)
assert.match(
  chatGet,
  /!eligible\s*&&\s*job\.idempotencyKey\?\.startsWith\(\s*SERENDIPITY_MATURE_CHAT_PREFIX\s*\)/,
)
assert.match(chatStore, /user.showMature && !user.isMaturityRestricted/)
assert.match(
  component,
  /chat\.canUseMature\s*\? chatModes\s*: chatModes\.slice\(0, 1\)/,
)
assert.match(component, /data-testid="serendipity-chat-mode"/)
assert.match(component, /chatIntent/)

const stageManifest = fs.readFileSync(
  'server/utils/serendipityStageArt.ts',
  'utf8',
)
const stageRoute = fs.readFileSync(
  'server/api/serendipity/companion-art/[slot].get.ts',
  'utf8',
)
const stageStore = fs.readFileSync('stores/serendipityStageArtStore.ts', 'utf8')
assert.match(component, /serendipity-stage-grid/)
assert.match(component, /activePanel === 'settings'/)
assert.match(component, /const activePanel = ref<[^\n]+>\('front'\)/)
assert.match(component, /chat\.canUseMature && chat\.mode === 'mature'/)
for (const asset of [
  'observatoryWide',
  'observatoryPortrait',
  'cabaretWide',
  'cornerOrnament',
  'edgingRail',
  'conversationInlay',
  'controlDeck',
]) {
  assert.ok(stageManifest.includes(asset + ':'))
  assert.ok(component.includes("artBackground('" + asset + "')"))
}
assert.match(stageManifest, /jobId: 83775,\s+imageId: 290048,\s+mature: false/)
assert.match(stageManifest, /jobId: 83774,\s+imageId: 290047,\s+mature: true/)
assert.match(stageRoute, /await requireVoiceSettingUser\(event\)/)
assert.match(stageRoute, /asset\.mature && !viewerShowsMature\(auth\.user\)/)
assert.match(
  stageRoute,
  /attemptFingerprint: artRequestKeyFingerprint\(asset\.requestKey\)/,
)
assert.match(stageRoute, /userId: anchor\.userId/)
assert.match(stageRoute, /isMature: asset\.mature/)
assert.match(stageRoute, /media\.kind !== 'bytes'/)
assert.match(stageRoute, /private, no-store/)
assert.match(stageStore, /URL\.revokeObjectURL/)
assert.match(
  stageStore,
  /version === generation && user\.user\?\.id === actor && allowed\(\)/,
)
assert.match(stageStore, /slot === 'sabrina' && !mature\(\)/)

const autoPreferences = new Map()
const fakePreferenceStorage = {
  getItem: (key) => autoPreferences.get(key) ?? null,
  setItem: (key, value) => autoPreferences.set(key, value),
  removeItem: (key) => autoPreferences.delete(key),
}
assert.equal(
  relayAutoConnectPreference(12, undefined, fakePreferenceStorage),
  false,
)
assert.equal(relayAutoConnectPreference(12, true, fakePreferenceStorage), true)
assert.equal(
  relayAutoConnectPreference(13, undefined, fakePreferenceStorage),
  false,
)
assert.deepEqual(
  [...autoPreferences.entries()],
  [['serendipity-relay:12:auto-connect', 'on']],
)
assert.equal(
  relayAutoConnectPreference(12, false, fakePreferenceStorage),
  false,
)
assert.equal(autoPreferences.size, 0)
assert.equal(relayAutoConnectPreference(0, true, fakePreferenceStorage), false)
assert.equal(
  relayAutoConnectPreference(12, true, {
    ...fakePreferenceStorage,
    setItem: () => {
      throw new Error('storage blocked')
    },
  }),
  false,
)
assert.match(
  store,
  /autoConnectEnabled\.value =\s*!!accountId && relayAutoConnectPreference\(accountId\)/,
)
assert.match(
  store,
  /if \(autoConnectEnabled\.value\) void connectSavedCredential\(true\)/,
)
assert.match(store, /automatic && !autoConnectEnabled\.value/)
assert.match(component, /Remember and auto-connect on this browser/)
assert.match(component, /voice\.restoreRelayConnection\(\)/)
assert.match(store, /vaultOperation\+\+\s*vaultAbort\?\.abort\(\)/)

assert.deepEqual(portraitPreference(null), { mode: 'static', seconds: 60 })
assert.deepEqual(portraitPreference({ mode: 'reactive', seconds: 30 }), {
  mode: 'reactive',
  seconds: 30,
})
assert.deepEqual(portraitPreference({ mode: 'invalid', seconds: 1 }), {
  mode: 'static',
  seconds: 60,
})
assert.notEqual(portraitPreferenceKey(12), portraitPreferenceKey(13))
const cachedPortraitSlots = [
  'serendipityAttentiveLow',
  'serendipityAttentiveModerate',
  'sabrinaAttentiveLow',
]
assert.equal(
  nextPortraitVariant('serendipity', cachedPortraitSlots, null),
  'serendipityAttentiveLow',
)
assert.equal(
  nextPortraitVariant(
    'serendipity',
    cachedPortraitSlots,
    'serendipityAttentiveLow',
  ),
  'serendipityAttentiveModerate',
)
assert.equal(
  nextPortraitVariant(
    'serendipity',
    cachedPortraitSlots,
    'serendipityAttentiveModerate',
  ),
  null,
)
assert.equal(
  nextPortraitVariant('sabrina', cachedPortraitSlots, null),
  'sabrinaAttentiveLow',
)
assert.equal(nextPortraitVariant('sabrina', [], null), null)
assert.match(
  stageManifest,
  /Object\.hasOwn\(APPROVED_PORTRAIT_VARIANTS, variant\)/,
)
const portraitPlaybackStore = fs.readFileSync(
  'stores/serendipityPortraitPlaybackStore.ts',
  'utf8',
)
assert.match(portraitPlaybackStore, /await image\.decode\(\)/)
assert.match(portraitPlaybackStore, /scope === expected/)
assert.match(portraitPlaybackStore, /authorized\(expected\.narrator\)/)
assert.match(portraitPlaybackStore, /URL\.revokeObjectURL/)
assert.match(portraitPlaybackStore, /document\.hidden/)
assert.doesNotMatch(
  portraitPlaybackStore,
  /\/api\/art\/enqueue|method:\s*'POST'/,
)
assert.match(component, /data-testid="serendipity-portrait-playback"/)
assert.match(component, /portraitPlayback\.clear\(\)/)
assert.match(component, /prefers-reduced-motion: reduce/)

assert.match(
  component,
  /:key="\(user\.user\?\.id \|\| 0\) \+ ':' \+ companionName"/,
)

assert.deepEqual(replyVoicePreference(null), {
  enabled: false,
  voiceId: '',
  rate: 1,
  pitch: 1,
})
assert.deepEqual(replyVoicePreference({ enabled: true, voiceId: '' }), {
  enabled: false,
  voiceId: '',
  rate: 1,
  pitch: 1,
})
assert.deepEqual(
  replyVoicePreference({ enabled: true, voiceId: 'local-voice' }),
  { enabled: true, voiceId: 'local-voice', rate: 1, pitch: 1 },
)
assert.notEqual(replyVoiceKey(1, 'standard'), replyVoiceKey(1, 'mature'))
assert.notEqual(replyVoiceKey(1, 'standard'), replyVoiceKey(2, 'standard'))
assert.deepEqual(replySpeechPlan('local-voice', ' hello '), {
  voiceId: 'local-voice',
  text: 'hello',
  rate: 1,
  pitch: 1,
})
assert.throws(() => replySpeechPlan('', 'hello'))
assert.throws(() => replySpeechPlan('local-voice', 'x'.repeat(2001)))
const replySpeechStore = fs.readFileSync(
  'stores/serendipityReplySpeechStore.ts',
  'utf8',
)
assert.match(replySpeechStore, /entry\.localService === true/)
assert.match(replySpeechStore, /spoken\.has\(jobId\)/)
assert.match(replySpeechStore, /await listener\.pause\(\)/)
assert.match(
  replySpeechStore,
  /await voice\.playLocalReply\(\s*selected,\s*text,\s*current,\s*completed,/,
)
assert.match(replySpeechStore, /user\.user\?\.id === expected\.account/)
assert.match(replySpeechStore, /!document\.hidden/)
assert.match(component, /speakChatReply\(\)/)
assert.match(component, /data-testid="serendipity-reply-speech"/)
assert.match(component, /replySpeech\.clear\(\)/)

assert.match(
  store,
  /async function playDeviceVoice\([\s\S]*?devicePlaybackPlan\(profile, text\)[\s\S]*?await playDevicePlan\(plan\)/,
)
assert.match(
  store,
  /async function playLocalReply\([\s\S]*?await playDevicePlan\(plan, current, onCompleted, onStarted\)/,
)
assert.match(store, /!current\(\) \|\|\s*turn !== playbackGeneration/)

const voiceThemeNames = [
  'cyberpunk',
  'lemonade',
  'To the Moon',
  'Sun Set',
  'Sun-Set',
]
assert.equal(resolveVoiceTheme('to-cyberpunk', voiceThemeNames), 'cyberpunk')
assert.equal(resolveVoiceTheme('as lemonade', voiceThemeNames), 'lemonade')
assert.equal(resolveVoiceTheme('to-the-moon', voiceThemeNames), 'To the Moon')
assert.equal(resolveVoiceTheme('Sun-Set', voiceThemeNames), 'Sun-Set')
assert.equal(resolveVoiceTheme('sun-set', voiceThemeNames), null)
assert.equal(resolveVoiceTheme('to-unknown', voiceThemeNames), null)
assert.equal(
  resolveVoiceTheme('to-lemonade', [...voiceThemeNames, 'to-lemonade']),
  'to-lemonade',
)
assert.match(store, /resolveVoiceTheme\(requested,/)
assert.match(store, /themeStore\.sharedThemes\.map/)

const replyRearmListener = fs.readFileSync(
  'stores/serendipityListenerStore.ts',
  'utf8',
)
assert.match(replyRearmListener, /async function pauseForReply\(\)/)
assert.match(replyRearmListener, /epoch !== generation/)
assert.match(replyRearmListener, /device !== selectedMicId\.value/)
assert.match(replyRearmListener, /boot !== voice\.currentBootId\(\)/)
assert.match(replyRearmListener, /if \(used\) return/)
assert.match(
  replySpeechStore,
  /automatic\s*&&\s*rearmEnabled\.value\s*&&\s*listener\.state === 'listening'/,
)
assert.match(replySpeechStore, /await listener\.pauseForReply\(\)/)
assert.match(
  replySpeechStore,
  /if \(\s*!current\(\)\s*\|\|\s*!rearmEnabled\.value\s*\|\|\s*voice\.playbackBusy\s*\)\s*return/,
)
assert.match(replySpeechStore, /}, 500\)/)
assert.match(store, /receipt\?\.released === true/)
assert.match(
  store,
  /released &&\s*stopped === playbackGeneration &&\s*!playbackBusy\.value/,
)
assert.match(
  store,
  /utterance\.onend = \(\) => finish\('Playback complete\.', true\)/,
)
assert.match(
  store,
  /utterance\.onerror = \(\) => finish\('Local playback failed\.'\)/,
)
assert.match(component, /Resume listening after a spoken reply/)
assert.match(component, /if \(document\.hidden\) replySpeech\.cancel\(\)/)

assert.deepEqual(mediaDiscovery('Serendipity: find music Fireflies'), {
  query: 'Fireflies',
  kind: 'audio',
})
assert.deepEqual(mediaDiscovery('find images redwood'), {
  query: 'redwood',
  kind: 'image',
})
assert.deepEqual(mediaDiscovery('find media album'), { query: 'album' })
assert.equal(mediaDiscovery('play music Fireflies'), null)
assert.equal(mediaDiscovery('find music ' + 'x'.repeat(121)), null)
assert.equal(trustedMediaOrigin('http://example.test'), null)
assert.equal(trustedMediaOrigin('https://example.test/path'), null)
assert.equal(trustedMediaOrigin('https://user@example.test'), null)
assert.equal(
  trustedMediaOrigin('https://example.test')?.origin,
  'https://example.test',
)
const mediaLibrary = { id: 'music', label: 'Music', kinds: ['audio'] }
assert.deepEqual(
  parseMediaLibraries({ actorId: 3, libraries: [mediaLibrary] }, 3),
  [mediaLibrary],
)
assert.throws(() =>
  parseMediaLibraries({ actorId: 4, libraries: [mediaLibrary] }, 3),
)
assert.throws(() =>
  parseMediaLibraries(
    { actorId: 3, libraries: [mediaLibrary, mediaLibrary] },
    3,
  ),
)
const sharedLibrary = {
  id: 'folder-books',
  label: 'Books',
  kinds: ['image', 'video', 'audio', 'model', 'document', 'hologram'],
  layout: 'files',
  posters: false,
}
assert.deepEqual(
  parseMediaLibraries(
    {
      actorId: 3,
      libraries: [
        mediaLibrary,
        sharedLibrary,
        { id: 'future', label: 'Future', kinds: ['hologram'] },
      ],
    },
    3,
  ),
  [
    mediaLibrary,
    {
      id: 'folder-books',
      label: 'Books',
      kinds: ['image', 'video', 'audio', 'model', 'document'],
    },
  ],
)
assert.throws(() =>
  parseMediaLibraries(
    { actorId: 3, libraries: [{ ...sharedLibrary, kinds: ['../audio'] }] },
    3,
  ),
)
const books = parseMediaLibraries(
  { actorId: 3, libraries: [sharedLibrary] },
  3,
)[0]
const comicItem = {
  id: 'e'.repeat(64),
  kind: 'document',
  name: 'Issue 1.cbz',
  folder: 'b'.repeat(64),
  bytes: 4096,
  document: { format: 'cbz', pages: 24 },
}
const modelItem = {
  id: 'f'.repeat(64),
  kind: 'model',
  name: 'chair.glb',
  folder: 'b'.repeat(64),
  bytes: 2048,
}
assert.deepEqual(
  parseMediaPage(
    {
      library: sharedLibrary,
      revision: 'c'.repeat(64),
      items: [comicItem, modelItem],
      total: 2,
      nextOffset: null,
    },
    books,
    0,
  ).items,
  [comicItem, modelItem],
)
for (const bad of [
  { ...comicItem, document: { format: 'docx' } },
  { ...comicItem, document: { format: 'pdf', pages: 3 } },
  { ...comicItem, document: { format: 'cbz', pages: 0 } },
  { ...comicItem, document: { format: 'cbz', path: '/books' } },
  { ...comicItem, document: undefined },
  { ...modelItem, document: { format: 'pdf' } },
  { ...comicItem, kind: 'hologram' },
]) {
  assert.throws(() =>
    parseMediaPage(
      {
        library: sharedLibrary,
        revision: 'c'.repeat(64),
        items: [bad],
        total: 1,
        nextOffset: null,
      },
      books,
      0,
    ),
  )
}
assert.throws(() =>
  parseMediaPage(
    {
      library: sharedLibrary,
      revision: 'c'.repeat(64),
      items: [comicItem],
      total: 1,
      nextOffset: null,
    },
    mediaLibrary,
    0,
  ),
)
assert.deepEqual(mediaDiscovery('find comics Saga'), {
  query: 'Saga',
  kind: 'document',
})
assert.deepEqual(mediaDiscovery('Serendipity, find 3D models dragon'), {
  query: 'dragon',
  kind: 'model',
})
assert.deepEqual(mediaDiscovery('find books Moby Dick'), {
  query: 'Moby Dick',
  kind: 'document',
})
const mediaItem = {
  id: 'a'.repeat(64),
  kind: 'audio',
  name: 'song.mp3',
  folder: 'b'.repeat(64),
  bytes: 100,
}
const mediaPage = {
  library: mediaLibrary,
  revision: 'c'.repeat(64),
  items: [mediaItem],
  total: 1,
  nextOffset: null,
}
assert.deepEqual(parseMediaPage(mediaPage, mediaLibrary, 0, 'audio').items, [
  mediaItem,
])
const taggedMediaItem = {
  ...mediaItem,
  metadata: {
    title: 'Moon Garden',
    artist: 'Silver Robots',
    album: 'Night Shift',
  },
}
assert.deepEqual(
  parseMediaPage(
    { ...mediaPage, items: [taggedMediaItem] },
    mediaLibrary,
    0,
    'audio',
  ).items,
  [taggedMediaItem],
)
for (const metadata of [
  { title: 'x'.repeat(161) },
  { album: 'bad' + String.fromCharCode(10) },
  { artist: 2 },
  { path: '/private/path' },
  null,
]) {
  assert.throws(() =>
    parseMediaPage(
      { ...mediaPage, items: [{ ...mediaItem, metadata }] },
      mediaLibrary,
      0,
      'audio',
    ),
  )
}
assert.throws(() =>
  parseMediaPage(
    { ...mediaPage, items: [{ ...taggedMediaItem, kind: 'image' }] },
    mediaLibrary,
    0,
  ),
)
assert.throws(() => parseMediaPage(mediaPage, mediaLibrary, 0, 'video'))
assert.throws(() =>
  parseMediaPage({ ...mediaPage, nextOffset: 4 }, mediaLibrary, 0),
)
assert.throws(() =>
  parseMediaPage(mediaPage, mediaLibrary, 0, undefined, 'd'.repeat(64)),
)
assert.throws(() =>
  parseMediaPage(
    { ...mediaPage, items: [{ ...mediaItem, id: '../private' }] },
    mediaLibrary,
    0,
  ),
)
const musicGroup = {
  id: 'd'.repeat(64),
  name: 'Night Shift · Silver Robots',
  count: 2,
}
const groupPage = {
  revision: mediaPage.revision,
  groups: [musicGroup],
  total: 1,
  nextOffset: null,
}
assert.deepEqual(parseMusicGroupPage(groupPage, 0).groups, [musicGroup])
assert.throws(() => parseMusicGroupPage(groupPage, 0, 'e'.repeat(64)))
assert.throws(() => parseMusicGroupPage({ ...groupPage, nextOffset: 40 }, 0))
for (const group of [
  { ...musicGroup, count: 0 },
  { ...musicGroup, id: '../private' },
  { ...musicGroup, name: 'a'.repeat(324) },
]) {
  assert.throws(() => parseMusicGroupPage({ ...groupPage, groups: [group] }, 0))
}
assert.throws(() =>
  parseMusicGroupPage(
    { ...groupPage, groups: [musicGroup, musicGroup], total: 2 },
    0,
  ),
)
const rootFolder = { id: 'a'.repeat(64), name: 'Music', parentId: null }
const folderPage = {
  revision: mediaPage.revision,
  folders: [rootFolder],
  nextOffset: null,
}
assert.deepEqual(parseMediaFolderPage(folderPage, null, 0).folders, [
  rootFolder,
])
assert.throws(() => parseMediaFolderPage(folderPage, 'b'.repeat(64), 0))
assert.throws(() =>
  parseMediaFolderPage({ ...folderPage, nextOffset: 40 }, null, 0),
)
assert.throws(() =>
  parseMediaFolderPage(
    { ...folderPage, folders: [{ ...rootFolder, name: '../private' }] },
    null,
    0,
  ),
)
assert.throws(() => parseMediaFolderPage(folderPage, null, 0, 'b'.repeat(64)))
const mediaStore = fs.readFileSync('stores/serendipityMediaStore.ts', 'utf8')
assert.match(
  mediaStore,
  /parseMusicGroupPage\(data, target, expectedRevision\)/,
)
assert.match(mediaStore, /params\.set\('groupId', group\.id\)/)
assert.match(mediaStore, /revision\s*\?\?\s*group\?\.revision/)
assert.match(
  mediaStore,
  /parseMediaFolderPage\(\s*data,\s*folder\?\.id \?\? null,\s*target,\s*expectedRevision,?\s*\)/,
)
assert.match(mediaStore, /trustedMediaOrigin\(configuredOrigin\)/)
assert.match(mediaStore, /parseMediaLibraries\(raw, turn\.expected\.id\)/)
assert.match(mediaStore, /redirect: 'error'/)
assert.match(mediaStore, /now\??\.token === expected\.token/)
assert.match(component, /!viaSpeech && discoverMedia\(text\)/)
assert.match(component, /SerendipityMediaDiscovery/)

assert.match(mediaStore, /bytes > 256 \* 1024/)
assert.match(mediaStore, /page !== undefined && !revision/)

assert.equal(hasMediaControlCharacters('hello world'), false)
for (const code of [0, 9, 10, 31, 127]) {
  assert.equal(
    hasMediaControlCharacters('a' + String.fromCharCode(code) + 'b'),
    true,
  )
}
assert.equal(
  mediaDiscovery('find music a' + String.fromCharCode(0) + 'b'),
  null,
)
assert.throws(() =>
  parseMediaPage(
    {
      ...mediaPage,
      items: [{ ...mediaItem, name: 'a' + String.fromCharCode(127) }],
    },
    mediaLibrary,
    0,
  ),
)

const acceptedChatReceipt = {
  jobId: 42,
  accountId: 5,
  mode: 'mature',
  model: 'local',
  message: 'Hello',
}
assert.equal(
  chatReceiptReadPath(acceptedChatReceipt),
  '/api/serendipity/chat?jobId=42',
)
assert.throws(() => chatReceiptReadPath({ ...acceptedChatReceipt, jobId: -1 }))
assert.equal(chatReceiptAccessible(acceptedChatReceipt, 5, true), true)
assert.equal(chatReceiptAccessible(acceptedChatReceipt, 6, true), false)
assert.equal(chatReceiptAccessible(acceptedChatReceipt, 5, false), false)
assert.equal(
  chatReceiptAccessible({ ...acceptedChatReceipt, mode: 'standard' }, 5, false),
  true,
)
assert.equal(chatReceiptGone(404), true)
assert.equal(chatReceiptGone(403), true)
assert.equal(chatReceiptGone(401), false)
assert.equal(chatReceiptGone(503), false)
assert.match(chatStore, /const receipt = accepted\.value/)
assert.match(chatStore, /if \(!receipt && !pending\.value\)/)
assert.match(chatStore, /if \(!active\) \{[\s\S]*?method: 'POST'/)
assert.match(chatStore, /accepted\.value = active/)
assert.match(chatStore, /const path = chatReceiptReadPath\(active\)/)
assert.match(
  chatStore,
  /matches\(next\.data\?\.job, accountId, active\.model, active\.jobId\)/,
)
assert.match(component, /Resume reply/)

assert.match(
  chatStore,
  /startChatTiming\(pending.value.requestId, performance.now\(\)\)/,
)
assert.match(chatStore, /observeTiming\(job.id, 'receipt'\)/)
assert.match(chatStore, /observeTiming\(job.id, 'text'\)/)
assert.match(store, /utterance.onstart = \(\) => \{/)
assert.match(
  replySpeechStore,
  /if \(current\(\)\) chat.recordSpeechStart\(jobId, automatic\)/,
)
assert.match(component, /data-testid="serendipity-chat-timing"/)

assert.equal(companionMotionPilot('serendipityIdle')?.imageId, 290193)
assert.equal(companionMotionPilot('sabrinaListen')?.mature, true)
assert.equal(companionMotionPilot('__proto__'), null)
assert.equal(companionMotionPilot('290191'), null)
const motionMeta = {
  format: 'webp',
  width: 512,
  pageHeight: 768,
  pages: 32,
  loop: 0,
  delay: Array(32).fill(62),
}
assert.equal(validMotionMetadata(motionMeta), true)
for (const patch of [
  { pages: 1 },
  { loop: 1 },
  { width: 768 },
  { delay: [62] },
  { format: 'png' },
  { delay: Array(32).fill(500) },
]) {
  assert.equal(validMotionMetadata({ ...motionMeta, ...patch }), false)
}
const motionRoute = fs.readFileSync(
  'server/api/serendipity/motion-preview/[slot].get.ts',
  'utf8',
)
assert.match(motionRoute, /!auth.isAdmin/)
assert.match(motionRoute, /pilot.mature && !viewerShowsMature/)
assert.match(motionRoute, /isPublic: false/)
assert.match(motionRoute, /artImageId: pilot.imageId/)
assert.match(motionRoute, /validMotionMetadata\(metadata\)/)
assert.match(component, /SerendipityMotionPreview v-if="user.isAdmin"/)

assert.equal(phonemePose('M'), 'closed')
assert.equal(phonemePose('iy1'), 'wide')
assert.equal(phonemePose('unknown'), 'rest')
const visemePhonemes = [
  { phoneme: 'M', startMs: 50, endMs: 100 },
  { phoneme: 'B', startMs: 100, endMs: 150 },
  { phoneme: 'IY1', startMs: 200, endMs: 300 },
]
const visemeTimeline = buildVisemeTimeline(visemePhonemes, 400)
assert.deepEqual(visemeTimeline, [
  { pose: 'rest', startMs: 0, endMs: 50 },
  { pose: 'closed', startMs: 50, endMs: 150 },
  { pose: 'rest', startMs: 150, endMs: 200 },
  { pose: 'wide', startMs: 200, endMs: 300 },
  { pose: 'rest', startMs: 300, endMs: 400 },
])
for (const [ms, playing, pose] of [
  [49, true, 'rest'],
  [50, true, 'closed'],
  [150, true, 'rest'],
  [200, true, 'wide'],
  [200, false, 'rest'],
  [400, true, 'rest'],
  [NaN, true, 'rest'],
  [-1, true, 'rest'],
])
  assert.equal(visemeAtAudioTime(visemeTimeline, ms, playing), pose)
assert.throws(() =>
  buildVisemeTimeline(
    [...visemePhonemes, { phoneme: 'M', startMs: 250, endMs: 350 }],
    400,
  ),
)
assert.throws(() => buildVisemeTimeline(visemePhonemes, 250))
assert.throws(() => buildVisemeTimeline([], Infinity))
assert.deepEqual(buildVisemeTimeline([], 100), [
  { pose: 'rest', startMs: 0, endMs: 100 },
])

const audioRate = 24000
const audioSegment = (ms, wave) =>
  Array.from({ length: (audioRate * ms) / 1000 }, (_, index) =>
    wave(index / audioRate),
  )
let audioSeed = 7
const audioNoise = () => {
  audioSeed = (audioSeed * 16807) % 2147483647
  return (audioSeed / 2147483647) * 2 - 1
}
const spokenAudio = new Float32Array([
  ...audioSegment(200, () => 0),
  ...audioSegment(200, (t) => 0.5 * Math.sin(2 * Math.PI * 300 * t)),
  ...audioSegment(200, (t) => 0.4 * Math.sin(2 * Math.PI * 900 * t)),
  ...audioSegment(200, (t) => 0.4 * Math.sin(2 * Math.PI * 2200 * t)),
  ...audioSegment(200, () => 0.2 * audioNoise()),
  ...audioSegment(200, () => 0),
])
const audioTimeline = visemesFromSamples(spokenAudio, audioRate)
assert.equal(audioTimeline[0].startMs, 0)
assert.equal(audioTimeline.at(-1).endMs, 1200)
for (let index = 1; index < audioTimeline.length; index++) {
  assert.equal(audioTimeline[index].startMs, audioTimeline[index - 1].endMs)
  assert.notEqual(audioTimeline[index].pose, audioTimeline[index - 1].pose)
}
for (const [ms, pose] of [
  [100, 'rest'],
  [300, 'round'],
  [500, 'open'],
  [700, 'wide'],
  [900, 'teeth'],
  [1100, 'rest'],
])
  assert.equal(visemeAtAudioTime(audioTimeline, ms, true), pose)
assert.equal(visemeAtAudioTime(audioTimeline, 500, false), 'rest')
assert.deepEqual(visemesFromSamples(new Float32Array(2400), audioRate), [
  { pose: 'rest', startMs: 0, endMs: 100 },
])
assert.throws(() => visemesFromSamples(new Float32Array(), audioRate))
assert.throws(() => visemesFromSamples(spokenAudio, 100))
assert.throws(() => visemesFromSamples(new Float32Array(8000 * 121), 8000))
assert.ok(mouthOpenness('open') > mouthOpenness('round'))
assert.equal(mouthOpenness('closed'), 0)

const deviceTimeline = visemesFromText('Hello, mom!', 0, 65)
assert.equal(deviceTimeline.at(-1).endMs, 715)
assert.equal(visemeAtAudioTime(deviceTimeline, 10, true), 'open')
assert.equal(visemeAtAudioTime(deviceTimeline, 400, true), 'rest')
assert.equal(visemeAtAudioTime(deviceTimeline, 470, true), 'closed')
const reanchored = reanchorDeviceTimeline(
  deviceTimeline,
  'Hello, mom!',
  7,
  600,
  65,
)
assert.equal(visemeAtAudioTime(reanchored, 560, true), 'round')
assert.equal(visemeAtAudioTime(reanchored, 610, true), 'closed')
assert.equal(reanchored.at(-1).endMs, 860)
for (let index = 1; index < reanchored.length; index++)
  assert.equal(reanchored[index].startMs, reanchored[index - 1].endMs)
assert.deepEqual(
  reanchorDeviceTimeline(deviceTimeline, 'Hello, mom!', 99, 600, 65),
  deviceTimeline,
)
assert.throws(() => visemesFromText('hi', -1, 65))
assert.throws(() => visemesFromText('hi', 0, 0))

const savedDevice = {
  subject: { kind: 'assistant', id: 'serendipity' },
  engine: { kind: 'device', voiceId: 'local' },
  rate: 0.85,
  pitch: 1.2,
}
assert.deepEqual(savedAssistantDeviceVoice(savedDevice, [{ id: 'local' }]), {
  voiceId: 'local',
  rate: 0.85,
  pitch: 1.2,
})
assert.equal(savedAssistantDeviceVoice(savedDevice, []), null)
assert.equal(
  savedAssistantDeviceVoice(
    { ...savedDevice, engine: { kind: 'openai', voiceId: 'local' } },
    [{ id: 'local' }],
  ),
  null,
)
assert.equal(
  savedAssistantDeviceVoice(
    { ...savedDevice, subject: { kind: 'character', id: 'sabrina' } },
    [{ id: 'local' }],
  ),
  null,
)
assert.deepEqual(
  replySpeechPlan('local', 'hello', { rate: 0.85, pitch: 1.2 }),
  { voiceId: 'local', text: 'hello', rate: 0.85, pitch: 1.2 },
)
assert.deepEqual(
  replyVoicePreference({
    enabled: true,
    voiceId: 'local',
    rate: NaN,
    pitch: 3,
  }),
  { enabled: true, voiceId: 'local', rate: 1, pitch: 1 },
)
assert.match(replySpeechStore, /response.data\?\.userId !== expected.account/)
assert.match(
  replySpeechStore,
  /savedAssistantDeviceVoice\(\s*profile,\s*devices\.value,\s*assistant,/,
)
assert.match(component, /replySpeech.applySavedAssistantVoice\(\)/)

const timingInitial = startChatTiming('turn-test', 100)
const timingReceipt = observeChatTiming(timingInitial, 7, 'receipt', 120)
const timingText = observeChatTiming(timingReceipt, 7, 'text', 150)
assert.equal(timingText.interrupted, false)
assert.equal(observeAutomaticSpeechStart(timingText, 7, 160, false), timingText)
assert.equal(
  observeAutomaticSpeechStart(timingText, 7, 160, true).speechStart,
  60,
)
assert.equal(observeAutomaticSpeechStart(timingText, 8, 160, true), timingText)
assert.equal(
  observeAutomaticSpeechStart(timingReceipt, 7, 160, true),
  timingReceipt,
)
const resumedTiming = interruptChatTiming(timingText)
assert.equal(resumedTiming.interrupted, true)
assert.equal(resumedTiming.traceId, timingText.traceId)
assert.equal(interruptChatTiming(resumedTiming), resumedTiming)
assert.equal(
  observeAutomaticSpeechStart(resumedTiming, 7, 5000, true).interrupted,
  true,
)
assert.match(chatStore, /timing.value = interruptChatTiming\(timing.value\)/)
assert.match(component, /not an uninterrupted latency sample/)
assert.match(component, /Automatic speech event/)
