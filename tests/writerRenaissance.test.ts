import assert from 'node:assert/strict'
import test from 'node:test'
import { WRITER_IDENTITIES } from '../utils/forumBotPresets/writerRenaissance'
import {
  LEGACY_WRITER_PRESETS,
  WRITER_PRESETS,
} from '../utils/forumBotPresets/writers'
import {
  FORUM_BOT_PRESET_MINDS,
  LEGACY_FORUM_BOT_PRESET_MINDS,
} from '../utils/forumBotPresets/minds'
import {
  FORUM_BOT_PRESET_CRAFTS,
  LEGACY_FORUM_BOT_PRESET_CRAFTS,
} from '../utils/forumBotPresets/crafts'
import { planWriterRevision } from '../utils/forumBotPresets/writerRevisionPlan'
import { forumBotPersonaPrompt } from '../utils/creativeProfiles'

test('the fifteen writer identities preserve stable keys and mature partition', () => {
  assert.equal(WRITER_IDENTITIES.length, 15)
  assert.equal(new Set(WRITER_IDENTITIES.map((row) => row.specialty)).size, 15)
  assert.deepEqual(
    WRITER_PRESETS.map(({ key, name, kind, isMature, avatar }) => ({
      key,
      name,
      kind,
      isMature,
      avatar,
    })),
    LEGACY_WRITER_PRESETS.map(({ key, name, kind, isMature, avatar }) => ({
      key,
      name,
      kind,
      isMature,
      avatar,
    })),
  )
  for (const row of WRITER_PRESETS) {
    const identity = WRITER_IDENTITIES.find((item) => item.key === row.key)!
    assert.ok(identity.portraitReview)
    assert.notEqual(
      row.bio,
      LEGACY_WRITER_PRESETS.find((old) => old.key === row.key)!.bio,
    )
    assert.match(row.role!, new RegExp(identity.specialty))
    assert.ok(row.bio.length <= 1200)
    assert.ok(row.role!.length <= 400)
    assert.notEqual(
      FORUM_BOT_PRESET_CRAFTS[row.key]!.ART!.inspirations,
      FORUM_BOT_PRESET_CRAFTS[row.key]!.DIRECTOR!.inspirations,
    )
  }
})

test('same brief receives meaningfully different contribution guidance', () => {
  const brief = 'Design a welcoming creative workshop on a limited budget.'
  const prompts = WRITER_PRESETS.map((row) => {
    const mind = FORUM_BOT_PRESET_MINDS[row.key]!
    const crafts = [{ ...row, kind: 'TEXT' }]
    return (
      forumBotPersonaPrompt({
        ...row,
        ...mind,
        role: row.role ?? '',
        isMature: Boolean(row.isMature),
        crafts,
      }) +
      '\n' +
      brief
    )
  })
  assert.equal(new Set(prompts).size, 15)
  assert.match(prompts[0]!, /diagnose one consequential weakness/)
  assert.match(prompts[2]!, /small working prototype/)
  assert.match(prompts[8]!, /first deliverable/)
  assert.match(prompts[11]!, /falsifiable prediction/)
  assert.match(prompts[0]!, /suitable for all ages/)
  assert.match(prompts[12]!, /fictional adult/)
})

test('revision plan is identity-only, checks stable mapping, and preserves edits', () => {
  const old = LEGACY_WRITER_PRESETS[0]!
  const bot = {
    ...old,
    ...LEGACY_FORUM_BOT_PRESET_MINDS[old.key]!,
    role: old.role ?? '',
    id: 8,
    userId: 1,
    isActive: true,
    isMature: false,
    characterId: null,
    chatBotId: null,
  }
  const preset = { key: old.key, botId: bot.id }
  const art = { kind: 'ART', ...LEGACY_FORUM_BOT_PRESET_CRAFTS[old.key]!.ART! }
  const plan = planWriterRevision(preset, bot, [art])
  assert.ok(plan)
  assert.equal(plan.botId, 8)
  assert.notEqual(plan.after.bio, bot.bio)
  assert.deepEqual(Object.keys(plan.after).sort(), [
    'bio',
    'education',
    'inspirations',
    'philosophers',
    'philosophies',
    'role',
    'statement',
    'style',
  ])
  assert.equal(plan.craftPatches.length, 1)
  assert.equal(
    planWriterRevision(preset, { ...bot, bio: 'Owner edit' }, []),
    null,
  )
  assert.equal(planWriterRevision(preset, { ...bot, userId: 2 }, []), null)
  assert.equal(planWriterRevision(preset, { ...bot, characterId: 4 }, []), null)
  assert.equal(planWriterRevision(preset, { ...bot, isMature: true }, []), null)
  assert.equal(planWriterRevision({ ...preset, botId: 9 }, bot, []), null)
  assert.equal(planWriterRevision(preset, { ...bot, ...plan.after }, []), null)
  assert.equal(
    planWriterRevision(preset, bot, [{ ...art, style: 'Owner edit' }])!
      .craftPatches.length,
    0,
  )
})
