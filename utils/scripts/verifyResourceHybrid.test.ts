import assert from 'node:assert/strict'
import { test } from 'node:test'
import { planDailyDreamCreation } from '../../server/utils/dailyDreamCreationPlan'
import {
  localCreationTextInput,
  parseLocalCreationText,
  planLocalCreationJobs,
} from '../../server/utils/dailyDreamLocalCreationPlan'
import { buildDailyDreamCreationArt } from '../../server/utils/dailyDreamCreationArtPayload'
import type { DailyDreamRecipeSlot } from '../dailyDreamRecipe'
import {
  defaultHybridOutput,
  distinctHybridIngredients,
  resourceHybridDraft,
} from '../resourceHybrid'

const zuzu = {
  key: 'zuzu',
  type: 'resource',
  mode: 'fixed',
  kind: 'character',
  id: 7,
} as const
const accountant = {
  key: 'accountant',
  type: 'facet',
  mode: 'fixed',
  id: 24,
} as const
const location = {
  key: 'office',
  type: 'resource',
  mode: 'fixed',
  kind: 'location',
  id: 16,
} as const

test('the first catalog resource sets the default and an explicit type wins', () => {
  assert.equal(defaultHybridOutput([accountant, zuzu, location]), 'Character')
  assert.equal(defaultHybridOutput([location, zuzu, accountant]), 'Location')
  assert.equal(
    resourceHybridDraft([zuzu, accountant], 'Scenario').input.outputs[0]?.kind,
    'Scenario',
  )
})

test('keep every fixed ingredient in order for one private local output', () => {
  const slots = [location, accountant, zuzu]
  const draft = resourceHybridDraft(slots, undefined, 'Keep Zuzu’s dry humor')
  assert.equal(draft.isPublic, false)
  assert.equal(draft.isMature, false)
  assert.deepEqual(draft.input.sharedIngredients, slots)
  assert.equal(draft.input.provider, 'local')
  assert.equal(draft.input.pitchCount, 0)
  assert.deepEqual(
    draft.input.outputs.map(({ kind, direction }) => [kind, direction]),
    [['Location', 'Keep Zuzu’s dry humor']],
  )
})

test('requires distinct fixed resources or Facets and a supported output type', () => {
  assert.throws(() => resourceHybridDraft([zuzu], undefined), /two to twelve/)
  assert.throws(
    () => resourceHybridDraft([zuzu, { ...zuzu, key: 'copy' }], undefined),
    /different/,
  )
  assert.throws(
    () =>
      resourceHybridDraft(
        [
          zuzu,
          { key: 'any', type: 'resource', mode: 'random', kind: 'location' },
        ],
        undefined,
      ),
    /saved ingredients/,
  )
  assert.throws(
    () =>
      resourceHybridDraft(
        [accountant, { ...accountant, key: 'second', id: 25 }],
        undefined,
      ),
    /output type/,
  )
  assert.deepEqual(
    distinctHybridIngredients([
      location,
      { ...location, key: 'same-dream', kind: 'dream' },
    ]),
    [location],
  )
  const many: DailyDreamRecipeSlot[] = Array.from({ length: 13 }, (_, i) => ({
    ...accountant,
    key: 'facet-' + i,
    id: i + 1,
  }))
  assert.throws(() => resourceHybridDraft(many, 'Character'), /two to twelve/)
})

test('Zuzu + Accountant produces an Ollama text request and art bound to the new Character', () => {
  const draft = resourceHybridDraft([zuzu, accountant], undefined)
  const spec = draft.input.outputs[0]!
  const plan = planDailyDreamCreation({
    requestId: 81,
    input: draft.input,
    isPublic: draft.isPublic,
    isMature: draft.isMature,
    outputs: [
      {
        id: 96,
        outputKey: spec.key,
        kind: spec.kind,
        status: 'READY',
        revision: 1,
        pitchRound: 0,
        selectedPitchId: null,
        selectionComment: null,
        entityType: null,
        entityId: null,
        Pitches: [],
      },
    ],
    context: {
      allowExternalModel: false,
      sharedReferences: [],
      outputs: [
        {
          key: spec.key,
          facets: [{ id: 24, clause: 'meticulous accountant' }],
          references: [
            {
              id: 7,
              kind: 'character',
              label: 'Zuzu Koala Assassin',
              clause: 'koala, stern expression',
            },
          ],
        },
      ],
    },
  })
  const textPlan = planLocalCreationJobs(plan, {
    provider: 'ollama',
    models: { ollama: 'qwen3:4b' },
  })[0]!
  const textJob = localCreationTextInput(textPlan)
  assert.equal(textJob.provider, 'ollama')
  const prompt = JSON.parse(textPlan.prompt)
  assert.equal(prompt.output.kind, 'Character')
  assert.equal(prompt.output.references[0].label, 'Zuzu Koala Assassin')
  assert.equal(prompt.output.facets[0].clause, 'meticulous accountant')
  const parsed = parseLocalCreationText(plan, textPlan, {
    text: JSON.stringify({
      outputs: [
        {
          key: spec.key,
          title: 'Zuzu Koala Accountant',
          description:
            'A koala whose balance sheets are as impeccable as his disguises.',
          artPrompt: 'A koala bookkeeper tallying receipts in a dim office.',
          compactArtPrompt: 'Koala bookkeeper, dim office, receipts',
        },
      ],
    }),
  })
  const artwork = buildDailyDreamCreationArt({
    scope: { userId: 31, isPublic: false, isMature: false },
    requestId: 81,
    spec: plan.outputs[0]!,
    text: parsed,
    entity: { entityType: 'character', entityId: 155 },
  })
  const payload = JSON.parse(artwork.payload)
  assert.equal(parsed.title, 'Zuzu Koala Accountant')
  assert.equal(artwork.userId, 31)
  assert.equal(payload.save.isPublic, false)
  assert.equal(payload.dreamStudioCreation.entityId, 155)
  assert.equal(payload.dreamStudioCreation.entityType, 'character')
  assert.match(payload.promptString, /koala bookkeeper/)
})
