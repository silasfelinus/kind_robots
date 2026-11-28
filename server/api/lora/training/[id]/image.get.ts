// /server/api/lora/training/[id]/image.get.ts
//
// One training image, streamed to the render box (or an admin). Only files the
// training actually selected are served, so the route cannot be used to walk
// the share.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  sendStream,
  setResponseHeader,
} from 'h3'
import path from 'node:path'
import { stat } from 'node:fs/promises'
import {
  findTrainingOr404,
  loraErrorResponse,
  loraImageFilePath,
  parseTrainingId,
  requireLoraOperator,
  serializeLoraTraining,
  streamLoraImage,
} from '../../../../utils/loraTraining'

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
}

export default defineEventHandler(async (event) => {
  try {
    await requireLoraOperator(event)
    const row = await findTrainingOr404(
      parseTrainingId(getRouterParam(event, 'id')),
    )
    const training = serializeLoraTraining(row)
    const file = String(getQuery(event).file ?? '')
    if (
      !training.folder ||
      !training.images.some((image) => image.file === file)
    ) {
      throw createError({
        statusCode: 404,
        message: 'That image is not part of this training.',
      })
    }
    const filePath = loraImageFilePath(training.folder, file)
    const info = await stat(filePath).catch(() => null)
    if (!info?.isFile()) {
      throw createError({ statusCode: 404, message: 'Image missing on disk.' })
    }
    setResponseHeader(
      event,
      'Content-Type',
      CONTENT_TYPES[path.extname(file).toLowerCase()] ||
        'application/octet-stream',
    )
    setResponseHeader(event, 'Content-Length', info.size)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    return sendStream(event, streamLoraImage(training.folder, file))
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to read training image.')
  }
})
