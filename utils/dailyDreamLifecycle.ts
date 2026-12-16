import {
  normalizeDailyDreamImageModel,
  type DailyDreamImageModelChoice,
} from './dailyDreamImageModel'

// Daily Dream Studio request and output lifecycle.
//
// A request moves draft -> queued -> pitching -> awaiting selection -> queued
// for creation -> materializing -> rendering -> delivered. A direct request
// (pitchCount 0) skips the pitch states. Failed, retry and cancel are
// distinct. Workers own the in-flight states; owners may only submit, select
// and cancel. Every transition is a compare-and-set on the current status, so
// a retried call or a restarted worker cannot apply one twice.

export const DAILY_DREAM_REQUEST_STATUSES = [
  'DRAFT',
  'QUEUED',
  'PITCHING',
  'AWAITING_SELECTION',
  'QUEUED_FOR_CREATION',
  'MATERIALIZING',
  'RENDERING',
  'DELIVERED',
  'FAILED',
  'CANCELLED',
] as const

export type DailyDreamRequestStatus =
  (typeof DAILY_DREAM_REQUEST_STATUSES)[number]

export const DAILY_DREAM_OUTPUT_STATUSES = [
  'PENDING',
  'AWAITING_SELECTION',
  'READY',
  'MATERIALIZING',
  'RENDERING',
  'DELIVERED',
  'FAILED',
  'CANCELLED',
] as const

export type DailyDreamOutputStatus =
  (typeof DAILY_DREAM_OUTPUT_STATUSES)[number]

export const DAILY_DREAM_SELECTION_COMMENT_MAX = 1000

const REQUEST_TRANSITIONS: Record<
  DailyDreamRequestStatus,
  readonly DailyDreamRequestStatus[]
> = {
  DRAFT: ['QUEUED', 'QUEUED_FOR_CREATION', 'CANCELLED'],
  QUEUED: ['PITCHING', 'CANCELLED'],
  // A lost pitch lease returns to QUEUED for an idempotent retry.
  PITCHING: ['AWAITING_SELECTION', 'QUEUED', 'FAILED'],
  AWAITING_SELECTION: ['QUEUED_FOR_CREATION', 'QUEUED', 'CANCELLED'],
  // The owner may still change a selection before a worker claims creation.
  QUEUED_FOR_CREATION: [
    'MATERIALIZING',
    'AWAITING_SELECTION',
    'QUEUED',
    'CANCELLED',
  ],
  MATERIALIZING: ['RENDERING', 'QUEUED_FOR_CREATION', 'FAILED'],
  RENDERING: ['DELIVERED', 'FAILED'],
  DELIVERED: [],
  // Retry is explicit and returns to the stage that failed.
  FAILED: ['QUEUED', 'QUEUED_FOR_CREATION', 'CANCELLED'],
  CANCELLED: [],
}

const OUTPUT_TRANSITIONS: Record<
  DailyDreamOutputStatus,
  readonly DailyDreamOutputStatus[]
> = {
  PENDING: ['AWAITING_SELECTION', 'READY', 'FAILED', 'CANCELLED'],
  AWAITING_SELECTION: ['READY', 'PENDING', 'CANCELLED'],
  READY: ['READY', 'PENDING', 'MATERIALIZING', 'CANCELLED'],
  MATERIALIZING: ['RENDERING', 'READY', 'FAILED'],
  RENDERING: ['DELIVERED', 'FAILED'],
  DELIVERED: [],
  FAILED: ['PENDING', 'READY', 'CANCELLED'],
  CANCELLED: [],
}

/** Worker-owned states: an owner cannot cancel or edit underneath them. */
export const DAILY_DREAM_IN_FLIGHT_STATUSES: readonly DailyDreamRequestStatus[] =
  ['PITCHING', 'MATERIALIZING', 'RENDERING']

export const DAILY_DREAM_TERMINAL_STATUSES: readonly DailyDreamRequestStatus[] =
  ['DELIVERED', 'CANCELLED']

export const DAILY_DREAM_OWNER_CANCELLABLE_STATUSES: readonly DailyDreamRequestStatus[] =
  DAILY_DREAM_REQUEST_STATUSES.filter((status) =>
    REQUEST_TRANSITIONS[status].includes('CANCELLED'),
  )

/** Request states in which an owner may choose or change a pitch. */
export const DAILY_DREAM_SELECTABLE_REQUEST_STATUSES: readonly DailyDreamRequestStatus[] =
  ['AWAITING_SELECTION', 'QUEUED_FOR_CREATION']

/** Output states in which an owner may choose or change a pitch. */
export const DAILY_DREAM_SELECTABLE_OUTPUT_STATUSES: readonly DailyDreamOutputStatus[] =
  ['AWAITING_SELECTION', 'READY']

/** Output states that can no longer change, so cancellation leaves them. */
export const DAILY_DREAM_SETTLED_OUTPUT_STATUSES: readonly DailyDreamOutputStatus[] =
  ['DELIVERED', 'CANCELLED']

export function isDailyDreamRequestStatus(
  value: unknown,
): value is DailyDreamRequestStatus {
  return DAILY_DREAM_REQUEST_STATUSES.includes(value as DailyDreamRequestStatus)
}

export function isDailyDreamOutputStatus(
  value: unknown,
): value is DailyDreamOutputStatus {
  return DAILY_DREAM_OUTPUT_STATUSES.includes(value as DailyDreamOutputStatus)
}

export function canTransitionDailyDreamRequest(
  from: string,
  to: DailyDreamRequestStatus,
): boolean {
  return (
    isDailyDreamRequestStatus(from) && REQUEST_TRANSITIONS[from].includes(to)
  )
}

export function canTransitionDailyDreamOutput(
  from: string,
  to: DailyDreamOutputStatus,
): boolean {
  return isDailyDreamOutputStatus(from) && OUTPUT_TRANSITIONS[from].includes(to)
}

/** Pitch requests wait for text concepts; direct requests go to creation. */
export function dailyDreamSubmittedStatus(pitchCount: number): {
  request: DailyDreamRequestStatus
  output: DailyDreamOutputStatus
} {
  return pitchCount > 0
    ? { request: 'QUEUED', output: 'PENDING' }
    : { request: 'QUEUED_FOR_CREATION', output: 'READY' }
}

/**
 * After a selection, the request is queued for creation only once every
 * output that is still live has a selection. Cancelled outputs do not block;
 * a request whose outputs are all cancelled never advances.
 */
export function dailyDreamStatusAfterSelection(
  outputStatuses: readonly string[],
): DailyDreamRequestStatus {
  const live = outputStatuses.filter((status) => status !== 'CANCELLED')
  return live.length && live.every((status) => status === 'READY')
    ? 'QUEUED_FOR_CREATION'
    : 'AWAITING_SELECTION'
}

export type DailyDreamSelectionInput = {
  revision: number
  pitchId: number
  comment: string | null
  imageModel?: DailyDreamImageModelChoice | null
}

function positiveInt(value: unknown, label: string): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 2147483647
  ) {
    throw new Error(`Invalid ${label}.`)
  }
  return value
}

/** Strict body parser for an owner's pitch selection. */
export function normalizeDailyDreamSelection(
  value: unknown,
): DailyDreamSelectionInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected an object.')
  }
  const body = value as Record<string, unknown>
  if (
    Object.keys(body).some(
      (key) => !['revision', 'pitchId', 'comment', 'imageModel'].includes(key),
    )
  ) {
    throw new Error('Unexpected selection field.')
  }
  const revision = positiveInt(body.revision, 'output revision')
  const pitchId = positiveInt(body.pitchId, 'pitch')
  let comment: string | null = null
  if (body.comment !== undefined && body.comment !== null) {
    if (
      typeof body.comment !== 'string' ||
      [...body.comment].length > DAILY_DREAM_SELECTION_COMMENT_MAX
    ) {
      throw new Error(
        `Comments are text of at most ${DAILY_DREAM_SELECTION_COMMENT_MAX} characters.`,
      )
    }
    comment = body.comment.trim() || null
  }
  return {
    revision,
    pitchId,
    comment,
    ...(body.imageModel === undefined
      ? {}
      : {
          imageModel:
            body.imageModel === null
              ? null
              : normalizeDailyDreamImageModel(body.imageModel),
        }),
  }
}
