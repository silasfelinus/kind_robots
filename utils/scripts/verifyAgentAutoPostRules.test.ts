// /utils/scripts/verifyAgentAutoPostRules.test.ts
//
// Behaviour checks for AMI's automatic forum posts (utils/agentAutoPostRules).
//   npx tsx utils/scripts/verifyAgentAutoPostRules.test.ts
import assert from 'node:assert/strict'
import {
  AGENT_AUTOPOST_FUNDRAISER_URL,
  AGENT_AUTOPOST_TEST_NOTE,
  agentAutoPostBareTitle,
  agentAutoPostTitle,
  pickAgentAutoPostModel,
  pickAgentAutoPostProfile,
  AGENT_AUTOPOST_TOPICS,
  agentAutoPostChannel,
  agentAutoPostContent,
  agentAutoPostTopic,
  dueAgentAutoPostSlot,
  isRepeatedAgentAutoPostTitle,
  nextAgentAutoPostSlot,
  validateAgentAutoPostDraft,
} from '../agentAutoPostRules'

const json = (title: string, body: string) => JSON.stringify({ title, body })
const goodBody =
  'We would love to see one small kind thing you make today. Try a doodle of a butterfly carrying something useful, then share it here so others can add to it.'

// Slots align to UTC multiples of the interval.
const at = new Date('2026-12-19T03:05:00Z')
assert.equal(
  dueAgentAutoPostSlot(at, 120).slot.toISOString(),
  '2026-12-19T02:00:00.000Z',
)
assert.equal(
  nextAgentAutoPostSlot(at, 120).toISOString(),
  '2026-12-19T04:00:00.000Z',
)
assert.equal(
  dueAgentAutoPostSlot(new Date('2026-12-19T02:10:00Z'), 120).onTime,
  true,
)
assert.equal(
  dueAgentAutoPostSlot(new Date('2026-12-19T02:40:00Z'), 120).onTime,
  false,
)

// Topic rotation wraps and only the direct ask carries the fundraiser link.
assert.equal(agentAutoPostTopic(0).key, AGENT_AUTOPOST_TOPICS[0]!.key)
assert.equal(
  agentAutoPostTopic(AGENT_AUTOPOST_TOPICS.length).key,
  AGENT_AUTOPOST_TOPICS[0]!.key,
)
assert.equal(
  AGENT_AUTOPOST_TOPICS.filter((topic) => topic.fundraiserLink).length,
  1,
)
const ask = AGENT_AUTOPOST_TOPICS.find((topic) => topic.fundraiserLink)!
const make = AGENT_AUTOPOST_TOPICS[0]!
assert.ok(
  agentAutoPostContent({
    body: goodBody,
    topic: ask,
    model: 'qwen3:4b',
  }).includes(AGENT_AUTOPOST_FUNDRAISER_URL),
)
const plain = agentAutoPostContent({
  body: goodBody,
  topic: make,
  model: 'qwen3:4b',
})
assert.ok(!plain.includes('http'))
assert.ok(plain.includes('Posted automatically by AMI'))
assert.ok(plain.includes('qwen3:4b'))
assert.equal(agentAutoPostChannel('auto', make), 'creativity')
assert.equal(agentAutoPostChannel('memes', make), 'memes')

// A good draft passes, including one wrapped in a think block and fences.
assert.equal(
  validateAgentAutoPostDraft(json('Make one kind thing', goodBody)).ok,
  true,
)
assert.equal(
  validateAgentAutoPostDraft(
    `<think>planning</think>\n\`\`\`json\n${json('Make one kind thing', goodBody)}\n\`\`\``,
  ).ok,
  true,
)

function rejects(raw: string, reason: RegExp) {
  const verdict = validateAgentAutoPostDraft(raw)
  assert.equal(verdict.ok, false, raw)
  if (!verdict.ok) assert.match(verdict.reason, reason)
}
rejects('not json at all', /JSON/)
rejects(json('Hi', goodBody), /Title/)
rejects(json('Short body', 'Too short.'), /Body/)
rejects(
  json('Nets work', `${goodBody} Nets cut malaria by 50 percent.`),
  /number/,
)
rejects(json('Visit us', `${goodBody} See www.example.org for more.`), /link/)
rejects(json('Hello friends', `${goodBody} Thanks @someone.`), /mention/)
rejects(json('Hello friends', `${goodBody} #malaria`), /hashtag/)
rejects(json('Our story', `${goodBody} As a human, we care.`), /human/)
rejects(
  json('Our story', `${goodBody} My grandmother taught us this.`),
  /human/,
)
rejects(
  json('Big news', `${goodBody} Bed nets will save lives everywhere.`),
  /claim/,
)
rejects(json('Big news', `${goodBody} This will cure malaria.`), /claim/)
rejects(json('Join in', `${goodBody} Comment below to win a prize.`), /bait/)

// Repeated titles are caught after normalizing case and punctuation.
assert.equal(
  isRepeatedAgentAutoPostTitle('Make One Kind Thing!', ['make one kind thing']),
  true,
)
assert.equal(
  isRepeatedAgentAutoPostTitle('A new idea', ['make one kind thing']),
  false,
)

console.log('agentAutoPostRules: all checks passed')

// Test acknowledgement, model and profile picks (Silas, 2026-12-19).
assert.ok(plain.startsWith(AGENT_AUTOPOST_TEST_NOTE))
assert.match(AGENT_AUTOPOST_TEST_NOTE, /test of AMI's automated posting/)
assert.equal(
  agentAutoPostTitle('Make one kind thing'),
  '[Test] Make one kind thing',
)
assert.equal(
  agentAutoPostBareTitle('[Test] Make one kind thing'),
  'Make one kind thing',
)
assert.equal(pickAgentAutoPostModel(['qwen3:8b', 'qwen3:4b']), 'qwen3:4b')
assert.equal(
  pickAgentAutoPostModel([
    'hf.co/lmstudio-community/Qwen3-4B-Instruct-2507-GGUF:Q4_K_M',
  ]),
  'hf.co/lmstudio-community/Qwen3-4B-Instruct-2507-GGUF:Q4_K_M',
)
assert.equal(pickAgentAutoPostModel([]), 'qwen3:4b')
assert.equal(
  pickAgentAutoPostProfile([
    { id: 4, name: 'AMI - Claude' },
    { id: 9, name: 'AMI_Ferngrotto_GPT' },
    { id: 2, name: 'Helper bot' },
  ])?.id,
  9,
)
assert.equal(pickAgentAutoPostProfile([{ id: 4, name: 'AMI - Claude' }])?.id, 4)
assert.equal(pickAgentAutoPostProfile([{ id: 2, name: 'Amity' }]), null)
console.log('agentAutoPostRules: test-mode checks passed')
