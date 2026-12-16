import { buildKrea2WorkflowFromRequest } from '../api/comfy/krea2/utils/workflow'
import { buildDefaultComfyWorkflow } from '../api/comfy/sdxl/utils/workflow'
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
