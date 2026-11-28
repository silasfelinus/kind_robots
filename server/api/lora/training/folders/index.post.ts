// /server/api/lora/training/folders/index.post.ts
//
// Make a new images/lora/<folder>/ to upload a training set into.
import { createError, defineEventHandler, readBody } from 'h3'
import {
  ensureLoraFolder,
  loraErrorResponse,
  requireLoraAdmin,
} from '../../../../utils/loraTraining'
import {
  isValidLoraFolderName,
  normalizeLoraFolderName,
} from '~/utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    await requireLoraAdmin(event)
    const body = (await readBody(event).catch(() => null)) as {
      folder?: unknown
    } | null
    const folder = normalizeLoraFolderName(body?.folder)
    if (!isValidLoraFolderName(folder)) {
      throw createError({
        statusCode: 400,
        message: 'Folder names use letters, digits, dashes and underscores.',
      })
    }
    await ensureLoraFolder(folder)
    return {
      success: true,
      message: `Folder images/lora/${folder} is ready.`,
      data: { folder },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to create folder.')
  }
})
