import { createError } from 'h3'
import { OnlineMatchError } from './onlineMatchService'

export function translateOnlineMatchError(error: unknown): unknown {
  if (!(error instanceof OnlineMatchError)) return error
  const statuses = {
    'not-found': 404,
    forbidden: 403,
    invalid: 400,
    conflict: 409,
    'not-ready': 409,
    incompatible: 409,
    'illegal-action': 409,
    'rate-limit': 429,
  }
  return createError({
    statusCode: statuses[error.code],
    statusMessage: error.code,
  })
}
