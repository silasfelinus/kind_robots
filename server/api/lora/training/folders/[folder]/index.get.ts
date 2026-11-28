// /server/api/lora/training/folders/[folder]/index.get.ts
//
// The images in one images/lora/<folder>/, with any sidecar .txt caption.
import { defineEventHandler, getRouterParam, setResponseHeader } from 'h3'
import {
  listLoraFolderImages,
  loraErrorResponse,
  loraFolderPath,
  requireLoraAdmin,
} from '../../../../../utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    await requireLoraAdmin(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const folder = decodeURIComponent(getRouterParam(event, 'folder') || '')
    loraFolderPath(folder)
    const images = await listLoraFolderImages(folder)
    return {
      success: true,
      message: `${images.length} images in images/lora/${folder}.`,
      data: { folder, images },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to list folder.')
  }
})
