// /server/api/lora/training/[id]/dataset.get.ts
//
// What the render box needs to train one LoRA: settings, base model, and each
// selected image with its full caption (trigger, class, identity tags, then
// the image's own tags) and the machine URL to fetch it from.
import { defineEventHandler, getRouterParam, setResponseHeader } from 'h3'
import {
  findTrainingOr404,
  loraErrorResponse,
  machineDataset,
  parseTrainingId,
  requireLoraOperator,
} from '../../../../utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    await requireLoraOperator(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const row = await findTrainingOr404(
      parseTrainingId(getRouterParam(event, 'id')),
    )
    return {
      success: true,
      message: `${row.trigger} v${row.version}`,
      data: { training: machineDataset(row) },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to read dataset.')
  }
})
