// Small readers for untrusted request values, shared by the routes that
// used to carry their own copies. The readers return the value in the shape a
// route wants, or the fallback; `assertFound` and `optionalString` answer a
// bad request with an HTTP error instead.
import { createError } from 'h3'

export function getPositiveIntegerOrUndefined(
  value: unknown,
): number | undefined {
  const numericValue = Number(value)
  return Number.isInteger(numericValue) && numericValue > 0
    ? numericValue
    : undefined
}

export function toPositiveId(value: unknown): number | undefined {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
}

export function getStringOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

export function getBooleanOrUndefined(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined
}

/** True when a patch object has at least one field to write. */
export function hasUpdateData(data: Record<string, unknown>): boolean {
  return Object.values(data).some((value) => value !== undefined)
}

export function clampInt(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.trunc(n)))
}

export function parsePositiveInt(
  value: unknown,
  fallback: number,
  max?: number,
): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0) return fallback
  const truncated = Math.trunc(parsed)
  return max ? Math.min(truncated, max) : truncated
}

export function assertFound(
  requestedIds: number[],
  records: Array<{ id: number }>,
  label: string,
): void {
  const found = new Set(records.map((record) => record.id))
  const missing = requestedIds.filter((id) => !found.has(id))

  if (missing.length) {
    throw createError({
      statusCode: 404,
      message: `${label} IDs not found: ${missing.join(', ')}.`,
    })
  }
}

export function optionalString(
  value: unknown,
  field: string,
  maxLength: number,
): string | null {
  if (value === undefined || value === null || value === '') return null

  if (typeof value !== 'string') {
    throw createError({
      statusCode: 400,
      message: `${field} must be a string.`,
    })
  }

  const normalized = value.trim()
  if (!normalized) return null

  if (normalized.length > maxLength) {
    throw createError({
      statusCode: 400,
      message: `${field} must be ${maxLength} characters or fewer.`,
    })
  }

  return normalized
}
