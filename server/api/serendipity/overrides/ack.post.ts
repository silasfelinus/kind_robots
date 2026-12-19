import { defineEventHandler, readBody, setResponseHeader } from 'h3'
import {
  overrideFailure,
  readOverrideState,
} from '../../../utils/globalOverrides'
import { overrideDelivery } from '../../../utils/globalOverrideDelivery'
import { OverrideError, parseOverrideAck } from '@/utils/globalOverride'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  try {
    const ack = parseOverrideAck(await readBody(event))
    const state = await readOverrideState()
    if (!overrideDelivery.acknowledged(ack, state.revision))
      throw new OverrideError('Override changed. Refresh and review it.', 409)
    return { success: true, data: { revision: state.revision } }
  } catch (error) {
    return overrideFailure(event, error, 'Acknowledgement not recorded.')
  }
})
