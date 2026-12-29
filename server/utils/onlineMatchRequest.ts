import { deckIdValid } from '../../utils/checkmateChaos/deckBuilder'

export type DeckSelection = { kind: 'starter' | 'saved'; id: string }

/** Strict transport boundary: no client-owned seed, seat, state or identity. */
export type MatchRequest =
  | {
      action: 'create'
      game:
        | 'game-of-captains'
        | 'deepheart'
        | 'bog-witch'
        | 'checkmate-chaos-draft'
        | 'checkmate-chaos-compact-draft'
        | 'checkmate-chaos-constructed'
        | 'checkmate-chaos-classic'
        | 'checkmate-chaos-960'
        | 'checkmate-chaos-shared'
      opponents: (number | 'cpu')[]
    }
  | {
      action: 'offer-draw' | 'accept-draw' | 'decline-draw'
      id: string
      expectedStorageRevision: number
    }
  | { action: 'select-deck'; id: string; selection: DeckSelection }
  | { action: 'accept' | 'start' | 'resign' | 'rematch'; id: string }
  | {
      action: 'command'
      id: string
      expectedRevision: number
      requestId: string
      command: Record<string, unknown>
    }

const validId = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id)
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const exact = (value: Record<string, unknown>, keys: string[]) =>
  Object.keys(value).length === keys.length &&
  keys.every((key) => Object.hasOwn(value, key))
export function parseMatchRequest(body: unknown): MatchRequest | null {
  if (!object(body)) return null
  if (body.action === 'create') {
    if (
      !exact(body, ['action', 'game', 'opponents']) ||
      (body.game !== 'deepheart' &&
        body.game !== 'bog-witch' &&
        body.game !== 'game-of-captains' &&
        body.game !== 'checkmate-chaos-draft' &&
        body.game !== 'checkmate-chaos-compact-draft' &&
        body.game !== 'checkmate-chaos-constructed' &&
        body.game !== 'checkmate-chaos-classic' &&
        body.game !== 'checkmate-chaos-960' &&
        body.game !== 'checkmate-chaos-shared') ||
      !Array.isArray(body.opponents) ||
      body.opponents.length < 1 ||
      body.opponents.length > 3 ||
      !body.opponents.every(
        (id) =>
          id === 'cpu' ||
          (typeof id === 'number' && Number.isSafeInteger(id) && id > 0),
      )
    )
      return null
    if (
      (body.game === 'checkmate-chaos-draft' ||
        body.game === 'checkmate-chaos-compact-draft' ||
        body.game === 'checkmate-chaos-constructed' ||
        body.game === 'checkmate-chaos-classic' ||
        body.game === 'checkmate-chaos-960' ||
        body.game === 'checkmate-chaos-shared') &&
      (body.opponents.length !== 1 || body.opponents.includes(10))
    )
      return null
    if (body.game === 'bog-witch' && body.opponents.includes(10)) return null
    return { action: 'create', game: body.game, opponents: body.opponents }
  }
  if (!validId(body.id)) return null
  if (
    body.action === 'offer-draw' ||
    body.action === 'accept-draw' ||
    body.action === 'decline-draw'
  ) {
    if (
      !exact(body, ['action', 'id', 'expectedStorageRevision']) ||
      typeof body.expectedStorageRevision !== 'number' ||
      !Number.isSafeInteger(body.expectedStorageRevision) ||
      body.expectedStorageRevision < 0
    )
      return null
    return {
      action: body.action,
      id: body.id,
      expectedStorageRevision: body.expectedStorageRevision,
    }
  }
  if (body.action === 'select-deck') {
    if (
      !exact(body, ['action', 'id', 'selection']) ||
      !object(body.selection) ||
      !exact(body.selection, ['kind', 'id']) ||
      (body.selection.kind !== 'starter' && body.selection.kind !== 'saved') ||
      !deckIdValid(body.selection.id)
    )
      return null
    return {
      action: 'select-deck',
      id: body.id,
      selection: { kind: body.selection.kind, id: body.selection.id },
    }
  }
  if (body.action === 'command') {
    if (
      !exact(body, [
        'action',
        'id',
        'expectedRevision',
        'requestId',
        'command',
      ]) ||
      typeof body.expectedRevision !== 'number' ||
      !Number.isSafeInteger(body.expectedRevision) ||
      body.expectedRevision < 0 ||
      !validId(body.requestId) ||
      !object(body.command) ||
      JSON.stringify(body.command).length > 2048
    )
      return null
    return {
      action: 'command',
      id: body.id,
      expectedRevision: body.expectedRevision,
      requestId: body.requestId,
      command: body.command,
    }
  }
  if (
    body.action === 'accept' ||
    body.action === 'start' ||
    body.action === 'resign' ||
    body.action === 'rematch'
  )
    return exact(body, ['action', 'id'])
      ? { action: body.action, id: body.id }
      : null
  return null
}
export function parseMatchQuery(
  query: Record<string, unknown>,
): { id: string; since: number } | null {
  if (!validId(query.id)) return null
  const since =
    query.since === undefined
      ? 0
      : typeof query.since === 'string' && /^\d+$/.test(query.since)
        ? Number(query.since)
        : NaN
  return Number.isSafeInteger(since) && since >= 0
    ? { id: query.id, since }
    : null
}
