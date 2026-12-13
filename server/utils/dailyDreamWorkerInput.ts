import { createError } from 'h3'
import { parseAgentPitchPlanKeys } from '~/utils/dailyDreamAgentPlan'
import {
  isDailyDreamProvider,
  isDailyDreamStage,
} from '~/utils/dailyDreamQueue'
import {
  DAILY_DREAM_RELEASE_OUTCOMES,
  type DailyDreamClaimInput,
  type DailyDreamReleaseOutcome,
} from './dailyDreamQueue'

function invalid(message: string): never {
  throw createError({ statusCode: 400, message })
}

function body(value: unknown, keys: string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    invalid('Expected an object.')
  }
  const record = value as Record<string, unknown>
  if (Object.keys(record).some((key) => !keys.includes(key))) {
    invalid('Unexpected field.')
  }
  return record
}

export function dailyDreamRequestId(raw: string | undefined): number {
  const id = Number(raw)
  if (!Number.isSafeInteger(id) || id <= 0) invalid('Invalid request.')
  return id
}

export function parseDailyDreamClaim(value: unknown): DailyDreamClaimInput {
  const input = body(value, ['provider', 'stage', 'workerId'])
  if (!isDailyDreamProvider(input.provider)) {
    invalid('Choose provider agent or local.')
  }
  if (!isDailyDreamStage(input.stage)) invalid('Choose stage pitch or create.')
  if (
    typeof input.workerId !== 'string' ||
    !/^[A-Za-z0-9_.:-]{1,80}$/.test(input.workerId)
  ) {
    invalid('Invalid worker ID.')
  }
  return {
    provider: input.provider,
    stage: input.stage,
    workerId: input.workerId,
  }
}

export function parseDailyDreamLeaseToken(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-f0-9]{48}$/.test(value)) {
    invalid('Invalid lease token.')
  }
  return value
}

export function parseDailyDreamHeartbeat(value: unknown): string {
  return parseDailyDreamLeaseToken(body(value, ['leaseToken']).leaseToken)
}

export function parseDailyDreamRelease(value: unknown): {
  leaseToken: string
  outcome: DailyDreamReleaseOutcome
  error: string | null
} {
  const input = body(value, ['leaseToken', 'outcome', 'error'])
  if (
    !DAILY_DREAM_RELEASE_OUTCOMES.includes(
      input.outcome as DailyDreamReleaseOutcome,
    )
  ) {
    invalid('Choose outcome retry, unavailable or fail.')
  }
  if (
    input.error !== undefined &&
    input.error !== null &&
    (typeof input.error !== 'string' || [...input.error].length > 500)
  ) {
    invalid('Error must be text of at most 500 characters.')
  }
  return {
    leaseToken: parseDailyDreamLeaseToken(input.leaseToken),
    outcome: input.outcome as DailyDreamReleaseOutcome,
    error: typeof input.error === 'string' ? input.error.trim() || null : null,
  }
}

export function parseDailyDreamPitchCompletion(value: unknown): {
  leaseToken: string
  result: unknown
  planKeys: string[]
} {
  const input = body(value, ['leaseToken', 'result', 'planKeys'])
  if (input.result === undefined) invalid('Pitch result is required.')
  let planKeys
  try {
    planKeys = parseAgentPitchPlanKeys(input.planKeys)
  } catch {
    invalid('Invalid pitch plan keys.')
  }
  return {
    leaseToken: parseDailyDreamLeaseToken(input.leaseToken),
    result: input.result,
    planKeys,
  }
}

export function parseDailyDreamCreationCompletion(value: unknown) {
  const input = body(value, ['leaseToken', 'planKey', 'result'])
  if (
    typeof input.planKey !== 'string' ||
    !/^[a-f0-9]{64}$/.test(input.planKey)
  )
    invalid('Invalid creation plan key.')
  if (input.result === undefined) invalid('Creation result is required.')
  return {
    leaseToken: parseDailyDreamLeaseToken(input.leaseToken),
    planKey: input.planKey,
    result: input.result,
  }
}
