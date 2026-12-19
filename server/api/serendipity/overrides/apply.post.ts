import { defineEventHandler, readBody, setResponseHeader } from 'h3'
import { logAdminAction } from '../../../utils/audit'
import {
  commitOverride,
  loadPresetForApply,
  overrideFailure,
  readOverrideCommand,
  readOverrideTarget,
  requireOverrideOwner,
} from '../../../utils/globalOverrides'
import { publicOverride } from '@/utils/globalOverride'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireOverrideOwner(event)
    const body = await readBody(event)
    const control = readOverrideCommand(body)
    const target = readOverrideTarget(control.rest)
    const preset =
      target.presetId === null
        ? target.preset
        : await loadPresetForApply(target.presetId, target.presetRevision)
    const result = await commitOverride(
      {
        kind: 'apply',
        preset,
        presetId: target.presetId,
        confirmed: control.confirmed,
        expectedRevision: control.expectedRevision,
      },
      { id: auth.user.id, isOwner: auth.isOwner },
    )
    await logAdminAction(
      auth.user,
      `God Button applied revision ${result.receipt.revision} (audit ${result.receipt.auditId})`,
    )
    return {
      success: true,
      data: {
        receipt: result.receipt,
        override: publicOverride(result.state, Date.now()),
      },
    }
  } catch (error) {
    return overrideFailure(event, error, 'Override not applied.')
  }
})
