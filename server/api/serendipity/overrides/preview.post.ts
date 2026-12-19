import { defineEventHandler, readBody, setResponseHeader } from 'h3'
import {
  loadPresetForApply,
  overrideFailure,
  readOverrideTarget,
  readOverrideState,
  requireOverrideAdmin,
} from '../../../utils/globalOverrides'
import { previewOverride } from '@/utils/globalOverride'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireOverrideAdmin(event)
    const target = readOverrideTarget(await readBody(event))
    const preset =
      target.presetId === null
        ? target.preset
        : await loadPresetForApply(target.presetId, target.presetRevision)
    const state = await readOverrideState()
    const now = Date.now()
    const preview = previewOverride(preset, state, now)
    return {
      success: true,
      data: {
        ...preview,
        presetId: target.presetId,
        revision: state.revision,
        serverTime: now,
      },
    }
  } catch (error) {
    return overrideFailure(event, error, 'Override preview unavailable.')
  }
})
