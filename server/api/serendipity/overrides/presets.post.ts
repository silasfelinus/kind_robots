import { defineEventHandler, readBody, setResponseHeader } from 'h3'
import { logAdminAction } from '../../../utils/audit'
import {
  overrideFailure,
  parsePresetSave,
  presetView,
  requireOverrideOwner,
  savePreset,
} from '../../../utils/globalOverrides'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireOverrideOwner(event)
    const input = parsePresetSave(await readBody(event))
    const row = await savePreset(input, auth.user.id)
    await logAdminAction(
      auth.user,
      `God Button preset ${row.id} ${input.retire ? 'retired' : 'saved'} at revision ${row.revision}`,
    )
    return {
      success: true,
      data: {
        retired: input.retire,
        preset: input.retire ? null : presetView(row),
      },
    }
  } catch (error) {
    return overrideFailure(event, error, 'Preset not saved.')
  }
})
