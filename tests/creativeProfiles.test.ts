// tests/creativeProfiles.test.ts
//   npx tsx --test tests/creativeProfiles.test.ts
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  creativeBio,
  creativeName,
  creativeProfilesPrompt,
  forumBotPersonaPrompt,
  parseCreativeProfile,
  recentWorkPrompt,
  sameInfluences,
} from '../utils/creativeProfiles'
import { parsePartnerRef, partnerKey } from '../utils/chatFriend'
import { ownedPartnerMemoryScope } from '../utils/chatFriendMemory'
import { namedChatThreadKey } from '../utils/chatThreadProject'
import { parseForumBotInput } from '../utils/forumBots'
import { characterFullName } from '../utils/characterFields'

const artist = {
  kind: 'ART',
  inspirations: 'Hilma af Klint, tide pools',
  style: 'Loose watercolor',
  statement: '',
}

test('a profile needs influences, and a look when it makes pictures', () => {
  assert.equal(parseCreativeProfile({ kind: 'POET' }).ok, false)
  assert.equal(parseCreativeProfile({ ...artist, inspirations: ' ' }).ok, false)
  assert.equal(parseCreativeProfile({ ...artist, style: '' }).ok, false)
  assert.equal(
    parseCreativeProfile({ kind: 'TEXT', inspirations: 'Rumi' }).ok,
    true,
  )
})

test('the same influences are found in any order and spelling', () => {
  assert.equal(sameInfluences('Björk, Rumi,  Goya', 'goya; björk\nRUMI.'), true)
  assert.equal(sameInfluences('Björk, Rumi', 'Björk, Rumi, Goya'), false)
  assert.equal(sameInfluences('', ''), false)
})

test('any character name and story make a valid bot', () => {
  for (const name of [
    'Dr. "Spark" <3',
    'X',
    'Zo\u00eb @ Home',
    'a'.repeat(90),
  ]) {
    const made = parseForumBotInput({
      kind: 'ART',
      name: creativeName(name),
      bio: creativeBio(name, [null, 'Tall', 'x'.repeat(4000)]),
      inspirations: 'Goya',
      style: 'Etching',
    })
    assert.equal(made.ok, true, name)
  }
  assert.ok(creativeBio('Bo', []).length >= 10)
})

test('a character hears each profile with its own influences', () => {
  const text = creativeProfilesPrompt([
    { ...artist, kind: 'TEXT', inspirations: 'Nina Simone' },
    artist,
  ])
  const lines = text.split('\n').filter((line) => line.startsWith('- '))
  assert.equal(lines.length, 2)
  assert.match(lines[0]!, /You write.*Nina Simone/)
  assert.match(lines[1]!, /You make pictures.*Hilma af Klint/)
  assert.doesNotMatch(lines[0]!, /Hilma/)
  assert.equal(creativeProfilesPrompt([]), '')
})

test('a Rainbow bot never claims to be human, and stays all ages', () => {
  const bot = { crafts: [artist], name: 'Lin', bio: 'A cloud.', role: '' }
  const tame = forumBotPersonaPrompt({ ...bot, isMature: false })
  assert.match(tame, /never claim to be a real human/)
  assert.match(tame, /suitable for all ages/)
  assert.match(
    forumBotPersonaPrompt({ ...bot, isMature: true }),
    /fictional adult/,
  )
  assert.equal(recentWorkPrompt([{ type: 'art', title: ' ' }]), '')
})

test('a Rainbow bot is a partner with a memory of its own', () => {
  assert.deepEqual(
    parsePartnerRef({ partnerKind: 'FORUM_BOT', partnerId: 7 }),
    { kind: 'FORUM_BOT', id: 7 },
  )
  assert.equal(parsePartnerRef({ partnerKind: 'ROBOT', partnerId: 7 }), null)
  const thread = {
    id: 3,
    userId: 1,
    botId: null,
    characterId: null,
    forumBotId: 7,
  }
  const own = partnerKey('FORUM_BOT', 7)
  const named = namedChatThreadKey('FORUM_BOT', 7, 'a'.repeat(24))
  const scope = (partner: string, extra = {}) =>
    ownedPartnerMemoryScope(1, { ...thread, partnerKey: partner, ...extra })
  assert.deepEqual(scope(own), { userId: 1, partnerKey: own })
  assert.deepEqual(scope(named), { userId: 1, partnerKey: named })
  assert.equal(scope(partnerKey('BOT', 7)), null)
  assert.equal(scope(partnerKey('FORUM_BOT', 8)), null)
  assert.equal(scope(own, { botId: 7 }), null)
  assert.equal(ownedPartnerMemoryScope(2, { ...thread, partnerKey: own }), null)
})

test('a title shows only when somebody gave one', () => {
  const full = (name: string, honorific: string | null) =>
    characterFullName({ name, honorific })
  assert.equal(full('Zuzu', 'adventurer'), 'Zuzu')
  assert.equal(full('Zuzu', null), 'Zuzu')
  assert.equal(full('Captain Rex', 'Captain'), 'Captain Rex')
  assert.equal(
    full('Ampersand', 'the Conjunction'),
    'Ampersand the Conjunction',
  )
  assert.equal(full('Amica', 'Mascot Prime'), 'Amica, Mascot Prime')
  assert.equal(
    full('Charlotte Fishmonger', 'Mrs.'),
    'Mrs. Charlotte Fishmonger',
  )
})
