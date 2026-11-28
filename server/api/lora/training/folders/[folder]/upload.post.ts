// /server/api/lora/training/folders/[folder]/upload.post.ts
//
// Add images to a training folder (multipart, field name "files"). Names are
// sanitized and never overwrite an existing file.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readMultipartFormData,
} from 'h3'
import {
  listLoraFolderImages,
  loraErrorResponse,
  requireLoraAdmin,
  saveLoraUploads,
} from '../../../../../utils/loraTraining'

const MAX_FILES_PER_UPLOAD = 40

export default defineEventHandler(async (event) => {
  try {
    await requireLoraAdmin(event)
    const folder = decodeURIComponent(getRouterParam(event, 'folder') || '')
    const parts = (await readMultipartFormData(event)) ?? []
    const uploads = parts
      .filter((part) => part.filename && part.data?.length)
      .map((part) => ({ filename: part.filename as string, data: part.data }))
    if (!uploads.length) {
      throw createError({
        statusCode: 400,
        message: 'No image files received.',
      })
    }
    if (uploads.length > MAX_FILES_PER_UPLOAD) {
      throw createError({
        statusCode: 400,
        message: `Upload at most ${MAX_FILES_PER_UPLOAD} images at a time.`,
      })
    }

    const saved = await saveLoraUploads(folder, uploads)
    const images = await listLoraFolderImages(folder)
    return {
      success: true,
      message: `Added ${saved.length} image${saved.length === 1 ? '' : 's'} to images/lora/${folder}.`,
      data: { folder, saved, images },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to upload images.')
  }
})
