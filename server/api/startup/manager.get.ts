// /server/api/startup/manager.get.ts
import { defineEventHandler, setResponseHeader } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import {
  readStartupManagerSnapshot,
  startupFailure,
} from '@/server/utils/startupManager'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    return { success: true, data: await readStartupManagerSnapshot() }
  } catch (error) {
    return startupFailure(event, error, 'Failed to load the Startup Manager.')
  }
})
