// /utils/textJobDue.ts
//
// Shared (client + server) rules for the admin text lane's due targets and
// token budget (text-generation/t-018). Pure, no imports.

/** Due targets the console offers: 2 minutes (interactive) to 5 days. */
export const TEXT_JOB_DUE_MIN_MINUTES = 2
export const TEXT_JOB_DUE_MAX_MINUTES = 5 * 24 * 60

export const TEXT_JOB_DUE_PRESETS = [
  { label: '2 min', minutes: 2 },
  { label: '15 min', minutes: 15 },
  { label: '1 hour', minutes: 60 },
  { label: '6 hours', minutes: 6 * 60 },
  { label: '1 day', minutes: 24 * 60 },
  { label: '5 days', minutes: TEXT_JOB_DUE_MAX_MINUTES },
] as const

/** Console prompt budget; the live Ollama executor runs num_ctx 4096 and
 * refuses maxTokens >= 4096, so the console never offers more. */
export const TEXT_JOB_CONSOLE_MAX_TOKENS = 2048

export function textJobDueAt(minutes: unknown, now: Date): Date {
  if (
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes < TEXT_JOB_DUE_MIN_MINUTES ||
    minutes > TEXT_JOB_DUE_MAX_MINUTES
  ) {
    throw new Error(
      `Due target must be between ${TEXT_JOB_DUE_MIN_MINUTES} minutes and 5 days.`,
    )
  }
  return new Date(now.getTime() + Math.round(minutes * 60_000))
}
