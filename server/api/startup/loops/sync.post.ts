// /server/api/startup/loops/sync.post.ts
import { defineEventHandler } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import {
  readStartupManagerSnapshot,
  startupFailure,
  syncStartupLoopsFromConductor,
} from '@/server/utils/startupManager'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const sync = await syncStartupLoopsFromConductor()
    return {
      success: true,
      data: { sync, snapshot: await readStartupManagerSnapshot() },
    }
  } catch (error) {
    return startupFailure(event, error, 'Failed to sync startup loops.')
  }
})
