import assert from 'node:assert/strict'
import test from 'node:test'
import { checkArtPromptContract } from '../server/utils/artPromptContract'
import {
  actionClips,
  BREATHE,
  HUB_POSE,
  LIVING_PORTRAITS,
  PORTRAIT_CAST,
  slotNeeds,
  TALK,
} from '../utils/livingPortrait/cast'
import {
  newDirector,
  nextClip,
  portraitPlan,
  type PortraitPlan,
} from '../utils/livingPortrait/director'
import { clipPrompt, stillPrompt } from '../utils/livingPortrait/prompts'
import { actionState, slotReport } from '../utils/livingPortrait/status'

function randomFrom(seed: number) {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return value / 2147483647
  }
}

function perform(
  who: (typeof PORTRAIT_CAST)[number],
  options: {
    ready: (slot: string) => boolean
    plan?: PortraitPlan
    speaking?: (turn: number) => boolean
    turns?: number
  },
) {
  const character = LIVING_PORTRAITS[who]
  const random = randomFrom(11)
  let state = newDirector()
  const clips: string[] = []
  for (let turn = 0; turn < (options.turns ?? 300); turn++) {
    const step = nextClip(state, {
      character,
      plan: options.plan ?? portraitPlan(character, null),
      ready: options.ready,
      speaking: options.speaking?.(turn) ?? false,
      random,
    })
    state = step.state
    if (!step.clip) return { clips, state }
    clips.push(step.clip)
  }
  return { clips, state }
}

test('every clip begins on the pose the last one ended on', () => {
  for (const who of PORTRAIT_CAST) {
    const { slots, actions } = LIVING_PORTRAITS[who]
    for (const order of ['list', 'surprise'] as const) {
      const { clips } = perform(who, {
        ready: () => true,
        plan: { order, actions: actions.map((action) => action.key) },
        speaking: (turn) => turn % 37 > 30,
        turns: 1000,
      })
      let pose = HUB_POSE
      for (const clip of clips) {
        assert.equal(slots[clip]?.from, pose, who + ' ' + clip)
        pose = slots[clip]!.to
      }
      for (const action of actions)
        assert.ok(clips.includes(actionClips(action)[0]!), action.key)
    }
  }
})

test('an action with any clip missing is passed over, never half played', () => {
  const missing = 'move:book:front'
  const { clips } = perform('serendipity', { ready: (key) => key !== missing })
  assert.ok(clips.includes('move:front:nails'))
  assert.ok(!clips.some((clip) => clip.includes('book') || clip === missing))
})

test('with only breathing made she breathes, and with nothing she holds still', () => {
  const calm = perform('ruby', { ready: (key) => key === BREATHE })
  assert.deepEqual([...new Set(calm.clips)], [BREATHE])
  assert.deepEqual(perform('ruby', { ready: () => false }).clips, [])
})

test('a clip that stops loading mid-action still lets her get back to front', () => {
  const character = LIVING_PORTRAITS.serendipity
  const input = {
    character,
    plan: portraitPlan(character, null),
    speaking: false,
    random: randomFrom(3),
  }
  const held = {
    ...newDirector(),
    pose: 'compact',
    queue: ['loop:compact', 'loop:compact', 'move:compact:front'],
  }
  const away = nextClip(held, {
    ...input,
    ready: (key) => key !== 'loop:compact',
  })
  assert.equal(away.clip, 'move:compact:front')
  assert.equal(away.state.pose, HUB_POSE)
  const stuck = nextClip(held, { ...input, ready: (key) => key === BREATHE })
  assert.equal(stuck.clip, BREATHE)
})

test('speech brings her back to front before she talks', () => {
  const { clips } = perform('sabrina', {
    ready: () => true,
    speaking: (turn) => turn >= 20,
    turns: 40,
  })
  const talking = clips.indexOf(TALK)
  assert.ok(talking >= 20 && talking <= 22)
  assert.ok(clips.slice(talking).every((clip) => clip === TALK))
})

test('a saved list keeps known actions only', () => {
  const plan = portraitPlan(LIVING_PORTRAITS.vivienne, {
    order: 'surprise',
    actions: ['letter', 'milkshake', 7, 'book'],
  })
  assert.deepEqual(plan, { order: 'surprise', actions: ['letter', 'book'] })
})

test('each character has her own actions', () => {
  const labels = PORTRAIT_CAST.flatMap((who) =>
    LIVING_PORTRAITS[who].actions.map((action) => action.label),
  )
  assert.equal(new Set(labels).size, labels.length)
  for (const who of PORTRAIT_CAST) {
    const keys = LIVING_PORTRAITS[who].actions.map((action) => action.key)
    for (const wanted of ['book', 'nails', 'compact'])
      assert.ok(keys.includes(wanted))
  }
})

test('a drawing or clip waits for the poses it starts from', () => {
  const { slots } = LIVING_PORTRAITS.ruby
  assert.deepEqual(slotNeeds(slots['still:front']!), [])
  assert.deepEqual(slotNeeds(slots['still:book']!), ['still:front'])
  assert.deepEqual(slotNeeds(slots['move:front:book']!), [
    'still:front',
    'still:book',
  ])
})

test('an approved clip stays on stage while a new try waits for review', () => {
  const held = slotReport(5, { status: 'DONE', artImageId: 9, take: 2 })
  assert.equal(held.state, 'ready')
  assert.equal(held.version, 5)
  assert.equal(held.candidate, 9)
  const [action] = LIVING_PORTRAITS.ruby.actions
  assert.equal(actionState(action!, {}), 'wanted')
})

test('every prompt is one the art queue will draw', () => {
  for (const who of PORTRAIT_CAST) {
    const character = LIVING_PORTRAITS[who]
    for (const entry of Object.values(character.slots)) {
      const still = entry.kind === 'still'
      const prompt = still ? stillPrompt(character, entry) : clipPrompt(entry)
      for (const engine of still ? ['kontext', 'flux'] : ['wan'])
        assert.deepEqual(
          checkArtPromptContract({ prompt, engine }),
          [],
          who + ' ' + entry.key + ': ' + prompt,
        )
    }
  }
})
