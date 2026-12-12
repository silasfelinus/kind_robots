import { createError } from 'h3'
import type { textJobDefaultsFromEnv } from './textJobContract'

export function parseDreamLocalTick(value: unknown) {
  const invalid = (): never => {
    throw createError({
      statusCode: 400,
      message: 'Invalid local scheduler capability.',
    })
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  const raw = value as Record<string, unknown>
  if (Object.keys(raw).some((key) => !['workerId', 'models'].includes(key)))
    invalid()
  if (
    typeof raw.workerId !== 'string' ||
    !/^[A-Za-z0-9._-]{1,80}$/.test(raw.workerId)
  )
    invalid()
  if (
    !Array.isArray(raw.models) ||
    !raw.models.length ||
    raw.models.length > 50 ||
    raw.models.some(
      (model) =>
        typeof model !== 'string' ||
        !/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$/.test(model),
    )
  )
    invalid()
  return {
    workerId: raw.workerId as string,
    models: [...new Set(raw.models as string[])],
  }
}

/** The deployed shared scheduler serves Ollama only. A configured Comfy
 * default or an absent model is unavailable, not permission to substitute. */
export function dreamLocalModelAvailable(
  models: readonly string[],
  defaults: ReturnType<typeof textJobDefaultsFromEnv>,
): boolean {
  return (
    defaults.provider === 'ollama' &&
    !!defaults.models.ollama &&
    models.includes(defaults.models.ollama)
  )
}
