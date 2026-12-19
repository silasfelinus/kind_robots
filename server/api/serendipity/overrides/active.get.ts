import { defineEventHandler, setResponseHeader } from 'h3'
import { readOverrideState } from '../../../utils/globalOverrides'
import { publicOverride } from '@/utils/globalOverride'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  try {
    const state = await readOverrideState()
    return { success: true, data: publicOverride(state, Date.now()) }
  } catch {
    event.node.res.statusCode = 503
    return { success: false, message: 'Site override status unavailable.' }
  }
})
