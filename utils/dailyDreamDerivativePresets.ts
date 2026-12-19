import { planDailyDreamRecipeChain } from './dailyDreamRecipeChain'
import type { DailyDreamImageModelChoice } from './dailyDreamImageModel'
import type { DailyDreamReference } from './dailyDreamRequest'

export const DAILY_DREAM_DERIVATIVE_PRESETS = [
  {
    key: 'character-sheets',
    name: 'Character sheets',
    description: 'Turn characters into consistent views and expressions.',
    kind: 'character',
    variants: 4,
  },
  {
    key: 'characters-in-3d',
    name: 'Characters in 3D',
    description: 'Create reference images and reusable static meshes.',
    kind: 'character',
    variants: 1,
  },
  {
    key: 'objects-in-3d',
    name: 'Objects in 3D',
    description:
      'Turn rewards and other objects into reusable static meshes from their own art.',
    kind: 'reward',
    variants: 1,
  },
  {
    key: 'walkable-worlds',
    name: 'Walkable worlds',
    description:
      'Plan a location, generate assets, then assemble a walkable scene.',
    kind: 'location',
    variants: 1,
  },
] as const
export type DerivativePresetKey =
  (typeof DAILY_DREAM_DERIVATIVE_PRESETS)[number]['key']

export function buildDailyDreamDerivativePlan(
  input: {
    preset: DerivativePresetKey
    mode: 'random' | 'selected' | 'pitches'
    count: number
    selected: readonly DailyDreamReference[]
    /** Approved character pitch IDs, for mode 'pitches'. */
    pitchIds?: readonly number[]
    variants: number
    imageModel?: DailyDreamImageModelChoice
    provider: 'agent' | 'local'
    meshProfile: 'mv-turbo' | 'v2.1'
  },
  taxonomies: readonly string[],
) {
  const preset = DAILY_DREAM_DERIVATIVE_PRESETS.find(
    (item) => item.key === input.preset,
  )
  if (
    !preset ||
    !['random', 'selected', 'pitches'].includes(input.mode) ||
    !Number.isInteger(input.count) ||
    input.count < 1 ||
    input.count > 100 ||
    !Number.isInteger(input.variants) ||
    input.variants < 1 ||
    input.variants > 20 ||
    (preset.kind === 'character' && !input.imageModel) ||
    !['mv-turbo', 'v2.1'].includes(input.meshProfile)
  )
    throw new Error('Choose valid source counts, variants and an image model.')
  const meshProfile = { lane: 'mesh', profileKey: input.meshProfile }
  // An object's own art is its reference: one static mesh per object.
  if (preset.key === 'objects-in-3d') {
    if (input.mode === 'pitches')
      throw new Error('Choose existing objects to turn into 3D models.')
    const ids = input.selected.map((reference) => {
      if (reference.mode !== 'fixed' || reference.kind !== 'reward')
        throw new Error('Choose matching existing objects.')
      return reference.id
    })
    const count = input.mode === 'random' ? input.count : ids.length
    if (count < 1 || count > 5)
      throw new Error('Choose one to five objects per 3D run.')
    return planDailyDreamRecipeChain(
      {
        version: 1,
        sources: [
          input.mode === 'random'
            ? { key: 'subjects', mode: 'random', kind: 'reward', count }
            : { key: 'subjects', mode: 'selected', kind: 'reward', ids },
        ],
        steps: [
          {
            key: 'meshes',
            operation: 'mesh',
            subject: { from: 'source', key: 'subjects' },
            profile: meshProfile,
          },
        ],
      },
      taxonomies,
    )
  }
  // Sheet views and 3D reference images are both rendered from the
  // character's own art, which needs a reference-compatible checkpoint.
  if (preset.kind === 'character' && input.imageModel!.engine !== 'comfy')
    throw new Error(
      'Character sheets and 3D references require a named reference-compatible checkpoint.',
    )
  if (input.mode === 'pitches') {
    const ids = input.pitchIds ?? []
    if (preset.kind !== 'character' || ids.length < 1 || ids.length > 5)
      throw new Error('Choose one to five approved character pitches.')
    // Each pitch's own request creates its character; the run adopts it and
    // then renders the views, or one reference view and one mesh each.
    const create = {
      key: 'create',
      operation: 'materialize',
      subject: { from: 'source', key: 'subjects' },
      profile: { lane: 'text', provider: input.provider },
    }
    const image = { lane: 'image', ...input.imageModel }
    return planDailyDreamRecipeChain(
      {
        version: 1,
        sources: [
          {
            key: 'subjects',
            mode: 'approved-pitches',
            kind: 'character',
            ids: [...ids],
          },
        ],
        steps:
          preset.key === 'character-sheets'
            ? [
                create,
                {
                  key: 'sheets',
                  operation: 'character-sheet',
                  subject: { from: 'step', key: 'create' },
                  profile: image,
                  variants: input.variants,
                },
              ]
            : [
                create,
                {
                  key: 'references',
                  operation: 'reference-image',
                  subject: { from: 'step', key: 'create' },
                  profile: image,
                  variants: 1,
                },
                {
                  key: 'meshes',
                  operation: 'mesh',
                  subject: { from: 'step', key: 'references' },
                  profile: meshProfile,
                },
              ],
      },
      taxonomies,
    )
  }
  const selected = input.selected.map((reference) => {
    if (reference.mode !== 'fixed' || reference.kind !== preset.kind)
      throw new Error('Choose matching existing resources.')
    return reference.id
  })
  const source =
    input.mode === 'random'
      ? {
          key: 'subjects',
          mode: 'random',
          kind: preset.kind,
          count: input.count,
        }
      : { key: 'subjects', mode: 'selected', kind: preset.kind, ids: selected }
  const subject = { from: 'source', key: 'subjects' }
  const image = { lane: 'image', ...input.imageModel }
  const steps: unknown[] =
    preset.key === 'character-sheets'
      ? [
          {
            key: 'sheets',
            operation: 'character-sheet',
            subject,
            profile: image,
            variants: input.variants,
          },
        ]
      : [
          {
            key: 'references',
            operation: 'reference-image',
            subject,
            profile: image,
            variants: input.variants,
          },
          {
            key: 'meshes',
            operation: 'mesh',
            subject: { from: 'step', key: 'references' },
            profile: meshProfile,
          },
          ...(preset.key === 'walkable-worlds'
            ? [
                {
                  key: 'scene-plan',
                  operation: 'scene-plan',
                  subject,
                  profile: { lane: 'text', provider: input.provider },
                },
                {
                  key: 'worlds',
                  operation: 'walkable-scene',
                  subject: { from: 'step', key: 'scene-plan' },
                  assets: [{ from: 'step', key: 'meshes' }],
                  profile: { lane: 'scene', profileKey: 'holodeck' },
                },
              ]
            : []),
        ]
  return planDailyDreamRecipeChain(
    { version: 1, sources: [source], steps },
    taxonomies,
  )
}
