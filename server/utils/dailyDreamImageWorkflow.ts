import { buildKrea2WorkflowFromRequest } from '../api/comfy/krea2/utils/workflow'
import {
  buildDefaultComfyWorkflow,
  buildSdxlImg2ImgWorkflow,
} from '../api/comfy/sdxl/utils/workflow'
import type { resolveDailyDreamImageModel } from './dailyDreamImageModels'

export type DailyDreamResolvedImageModel = Awaited<
  ReturnType<typeof resolveDailyDreamImageModel>
>

/** Consume only the server-resolved model, never raw UI paths or graphs. */
export function buildDailyDreamImageWorkflow(
  model: DailyDreamResolvedImageModel,
  prompt: string,
  seed: number,
  wide: boolean,
) {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 2147483647)
    throw new Error('Invalid Dream Studio image seed.')
  if (model.engine === 'krea2')
    return buildKrea2WorkflowFromRequest({
      prompt,
      seed,
      width: wide ? 1280 : 1024,
      height: wide ? 720 : 1024,
    }).workflow

  const { checkpoint, family, profile } = model
  const small = family === 'sd15'
  return buildDefaultComfyWorkflow({
    prompt,
    negativePrompt: '',
    checkpoint,
    seed,
    steps: profile.steps,
    cfgValue: profile.cfg,
    sampler: profile.sampler,
    scheduler: profile.scheduler,
    clipSkip: profile.clipSkip,
    width: wide ? (small ? 768 : 1280) : profile.width,
    height: wide ? (small ? 512 : 720) : profile.height,
  })
}

/** Reference-conditioned graph for a sheet view. Input name is assigned by
 * the trusted artifact adapter, never a member path or URL. */
export function buildDailyDreamCharacterReferenceWorkflow(
  model: DailyDreamResolvedImageModel,
  prompt: string,
  seed: number,
  imageName: string,
) {
  if (
    model.engine !== 'comfy' ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    seed > 2147483647 ||
    !/^[A-Za-z0-9_-]{1,100}\.(png|jpg|jpeg|webp)$/.test(imageName)
  )
    throw new Error('Invalid character reference workflow inputs.')
  const { profile } = model
  const { workflow } = buildSdxlImg2ImgWorkflow({
    prompt,
    seed,
    imageName,
    checkpoint: model.checkpoint,
    steps: profile.steps,
    cfgValue: profile.cfg,
    sampler: profile.sampler,
    scheduler: profile.scheduler,
    denoise: 0.65,
    filenamePrefix: 'dream_studio_character_reference',
  })
  workflow['9'] = {
    class_type: 'CLIPSetLastLayer',
    inputs: { clip: ['1', 1], stop_at_clip_layer: profile.clipSkip },
  }
  workflow['2']!.inputs!.clip = ['9', 0]
  workflow['3']!.inputs!.clip = ['9', 0]
  return workflow
}
