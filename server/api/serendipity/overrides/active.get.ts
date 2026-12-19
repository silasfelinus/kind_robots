import { defineEventHandler, setResponseHeader } from 'h3'
import { readOverrideState } from '../../../utils/globalOverrides'
import { recordOverrideDelivery } from '../../../utils/globalOverrideDelivery'
import { publicOverride } from '@/utils/globalOverride'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  try {
    const state = await readOverrideState()
    recordOverrideDelivery(event, state.revision)
    return { success: true, data: publicOverride(state, Date.now()) }
  } catch {
    event.node.res.statusCode = 503
    return { success: false, message: 'Site override status unavailable.' }
  }
})
