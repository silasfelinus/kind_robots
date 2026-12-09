import type { CabinetPreferenceField } from './campaignCloudKeys'
import { isRenderStyle } from './display'
import { ARCADE_DIFFICULTIES, type ArcadeDifficulty } from './types'

/** Separate bounded records prevent a difficulty edit overwriting a style or opening choice. */
export type CabinetPreference = {
  v: 1
  value: ArcadeDifficulty | 'pixel' | 'hd' | null | true
}

export function readCabinetPreference(
  field: CabinetPreferenceField,
  raw: unknown,
): CabinetPreference | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  if (record.v !== 1) return null
  const value = record.value
  if (
    field === 'difficulty' &&
    ARCADE_DIFFICULTIES.includes(value as ArcadeDifficulty)
  )
    return { v: 1, value: value as ArcadeDifficulty }
  if (field === 'style' && (value === null || isRenderStyle(value)))
    return { v: 1, value }
  if (field === 'opening' && value === true) return { v: 1, value: true }
  return null
}
