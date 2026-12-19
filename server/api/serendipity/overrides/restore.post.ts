import { defineEventHandler, readBody, setResponseHeader } from 'h3'
import { logAdminAction } from '../../../utils/audit'
import {
  commitOverride,
  overrideFailure,
  readOverrideCommand,
  requireOverrideOwner,
} from '../../../utils/globalOverrides'
import { OverrideError, publicOverride } from '@/utils/globalOverride'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireOverrideOwner(event)
    const control = readOverrideCommand(await readBody(event))
    if (Object.keys(control.rest).length)
      throw new OverrideError('Unsupported restore field.')
    const result = await commitOverride(
      {
        kind: 'restore',
        confirmed: control.confirmed,
        expectedRevision: control.expectedRevision,
      },
      { id: auth.user.id, isOwner: auth.isOwner },
    )
    await logAdminAction(
      auth.user,
      `God Button restored revision ${result.receipt.revision} (audit ${result.receipt.auditId})`,
    )
    return {
      success: true,
      data: {
        receipt: result.receipt,
        override: publicOverride(result.state, Date.now()),
      },
    }
  } catch (error) {
    return overrideFailure(event, error, 'Override not restored.')
  }
})
