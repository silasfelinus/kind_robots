import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  CHAT_WAKE_RESTART_LIMIT,
  CHAT_WAKE_RESTART_WINDOW_MS,
  aliasForms,
  canRestart,
  isHangUpPhrase,
  matchPartnerName,
  parseWakeCommand,
  pickChanceEncounter,
  readWake,
  sameWord,
  splitRecipient,
  wakeSettingKey,
} from '../chatFriendWake'

const command = (text: string, alias: string | null = null) => {
  const hit = readWake(text, { alias })
  assert.equal(hit.kind, 'command', text)
  return hit.kind === 'command' ? hit : null
}

assert.deepEqual(readWake('hey Serendipity'), { kind: 'armed', via: 'host' })
assert.deepEqual(readWake('Serendipity.'), { kind: 'armed', via: 'host' })
assert.deepEqual(readWake('seren dipity'), { kind: 'armed', via: 'host' })
assert.deepEqual(readWake('Serendipidy'), { kind: 'armed', via: 'host' })
assert.deepEqual(readWake('what a serendipity'), { kind: 'none' })
assert.deepEqual(readWake('hey'), { kind: 'none' })
assert.deepEqual(readWake(''), { kind: 'none' })

assert.deepEqual(command('Hey Serendipity, call Zuzu')?.command, {
  kind: 'call',
  name: 'Zuzu',
})
assert.deepEqual(command('serendipity call')?.command, {
  kind: 'call',
  name: null,
})
assert.deepEqual(command("Serendipity, text Lazlo I'm running late")?.command, {
  kind: 'text',
  words: "Lazlo I'm running late",
})
assert.deepEqual(
  command('hey serendipity send a text to Mei saying hello')?.command,
  { kind: 'text', words: 'Mei saying hello' },
)
assert.deepEqual(command('Serendipity, surprise me!')?.command, {
  kind: 'surprise',
})
assert.deepEqual(command('serendipity open my messages')?.command, {
  kind: 'messages',
})
assert.deepEqual(command('serendipity stop listening')?.command, {
  kind: 'sleep',
})
assert.deepEqual(command('serendipity talk to Juniper')?.command, {
  kind: 'open',
  name: 'Juniper',
})
assert.deepEqual(command('Serendipity, how was your day?')?.command, {
  kind: 'say',
  message: 'how was your day?',
})

assert.deepEqual(readWake('Zuzu', { alias: 'Zuzu' }), {
  kind: 'armed',
  via: 'alias',
})
assert.deepEqual(command('Zuzu, what do you think?', 'Zuzu'), {
  kind: 'command',
  via: 'alias',
  command: { kind: 'say', message: 'what do you think?' },
})
assert.deepEqual(command('hey zuzu call me', 'Zuzu')?.command, {
  kind: 'call',
  name: null,
})
assert.deepEqual(readWake('I told Zuzu hi', { alias: 'Zuzu' }), {
  kind: 'none',
})
assert.deepEqual(readWake('Zuzu, hi'), { kind: 'none' })
assert.deepEqual(aliasForms('Captain Rizzo'), [['captain', 'rizzo']])
assert.deepEqual(aliasForms('Juniper Vale'), [['juniper', 'vale'], ['juniper']])
assert.deepEqual(aliasForms('Serendipity'), [])
assert.equal(
  command('Juniper, are you there', 'Juniper Vale')?.command.kind,
  'say',
)

assert.deepEqual(
  readWake('call Zuzu', { armedVia: 'host' }),
  { kind: 'command', via: 'host', command: { kind: 'call', name: 'Zuzu' } },
  'a bare wake word arms the next stretch of speech',
)
assert.deepEqual(readWake('call Zuzu', { armedVia: null }), { kind: 'none' })

assert.equal(sameWord('lazlo', 'laszlo'), true)
assert.equal(sameWord('mei', 'may'), false)
assert.equal(parseWakeCommand('', 'host'), null)
assert.deepEqual(parseWakeCommand('please call up Vale now', 'host'), {
  kind: 'call',
  name: 'Vale now',
})

const partners = [
  { name: 'Zuzu', id: 1 },
  { name: 'Captain Rizzo', id: 2 },
  { name: 'Juniper Vale', id: 3 },
  { name: 'Juniper', id: 4 },
]
assert.deepEqual(splitRecipient("Zuzu that I'm running late", partners), {
  partner: partners[0],
  message: "I'm running late",
})
assert.equal(
  splitRecipient('Captain Rizzo to say ahoy', partners)?.message,
  'ahoy',
)
assert.equal(splitRecipient('Rizzo ahoy', partners)?.partner.id, 2)
assert.equal(splitRecipient('Juniper Vale hi', partners)?.partner.id, 3)
assert.equal(
  splitRecipient('Juniper hi', partners)?.partner.id,
  3,
  'on a tie the earlier partner wins',
)
assert.equal(splitRecipient('Nobody hi', partners), null)
assert.equal(matchPartnerName('Vale now', partners)?.id, 3)
assert.equal(matchPartnerName('Zuzu please', partners)?.id, 1)
assert.equal(matchPartnerName('Zuzu and Rizzo', partners), null)

assert.equal(isHangUpPhrase('Hang up.'), true)
assert.equal(isHangUpPhrase('hey Serendipity, end the call'), true)
assert.equal(isHangUpPhrase('should I hang up the laundry'), false)

const now = 1_000_000
const recent = Array.from(
  { length: CHAT_WAKE_RESTART_LIMIT },
  (_, i) => now - i * 10,
)
assert.equal(canRestart(recent, now), false)
assert.equal(canRestart(recent, now + CHAT_WAKE_RESTART_WINDOW_MS + 1), true)
assert.equal(canRestart([], now), true)

const card = (key: string, art: boolean, isPreset = false) => ({
  key,
  imagePath: art ? '/a.webp' : null,
  isPreset,
})
const cards = [
  card('bot:1', true, true),
  card('character:1', true),
  card('character:2', false),
  card('character:3', true),
]
assert.equal(
  pickChanceEncounter(cards, new Set(['character:1']), () => 0)?.key,
  'character:3',
)
assert.equal(
  pickChanceEncounter(cards, new Set(['character:1', 'character:3']))?.key,
  'character:2',
)
assert.equal(
  pickChanceEncounter(
    cards,
    new Set(['character:1', 'character:2', 'character:3']),
  ),
  null,
)
assert.equal(wakeSettingKey(7), 'chat-friend:wake:7')

const read = (path: string) => {
  assert.ok(existsSync(path), path + ' exists')
  return readFileSync(path, 'utf8')
}

const store = read('stores/chatFriendWakeStore.ts')
assert.match(store, /BrowserListenerLease\.acquire/)
assert.match(store, /localSpeechStatus\(CHAT_WAKE_LANG\)/)
assert.match(store, /call\.live/)
assert.match(store, /visibilitychange/)
assert.match(store, /chat\.enabled/)
assert.match(store, /chat\.allowed/)
assert.doesNotMatch(store, /annyang/)

const ears = read('stores/helpers/chatWakeEars.ts')
assert.match(ears, /createLocalRecognizer/)
assert.doesNotMatch(ears, /\$fetch|performFetch|fetch\(/)

const callStore = read('stores/chatFriendCallStore.ts')
assert.match(callStore, /isHangUpPhrase\(content\)/)

const dock = read('components/chat-friend/chat-friend-dock.vue')
assert.match(dock, /<chat-friend-wake-button \/>/)
assert.match(dock, /wake\.init\(\)/)
const page = read('components/pages/serendipity-page.vue')
assert.match(page, /<chat-friend-wake-button/)

for (const file of [
  'components/chat-friend/chat-friend-wake-button.vue',
  'components/chat-friend/chat-friend-wake-status.vue',
  'components/chat-friend/chat-friend-dock.vue',
]) {
  assert.doesNotMatch(
    read(file),
    /\$fetch|performFetch|localStorage|getUserMedia/,
    file + ' leaves the microphone and fetching to stores',
  )
}

const pkg = JSON.parse(read('package.json')) as {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}
assert.equal(pkg.dependencies?.annyang, undefined, 'no new dependency')

console.log('verifyChatFriendWake: ok')
