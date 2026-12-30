import { defineEventHandler, setResponseHeader } from 'h3'
import {
  currentChatMeshAvailability,
  requireChatMeshAdmin,
} from '@/server/utils/chatMeshAvailability'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await requireChatMeshAdmin(event)
  return { success: true, data: currentChatMeshAvailability() }
})
