import { DAILY_DREAM_MAX_OUTPUTS } from './dailyDreamRequest'

/** Exact per-output content-addressed prompt identities; the caller cannot
 * submit a result from an earlier round or an obsolete reference context. */
export function parseAgentPitchPlanKeys(value: unknown): string[] {
  if (
    !Array.isArray(value) ||
    !value.length ||
    value.length > DAILY_DREAM_MAX_OUTPUTS ||
    value.some(
      (key) =>
        typeof key !== 'string' ||
        !/^ddpitch:[1-9][0-9]{0,9}:[1-9][0-9]{0,9}:[1-9][0-9]{0,9}:[a-f0-9]{32}$/.test(
          key,
        ),
    ) ||
    new Set(value).size !== value.length
  )
    throw new Error('Invalid pitch plan keys.')
  return value as string[]
}

export function agentPitchPlansMatch(
  keys: readonly string[],
  plans: readonly { idempotencyKey: string }[],
) {
  return (
    keys.length === plans.length &&
    keys.every((key, index) => key === plans[index]?.idempotencyKey)
  )
}
