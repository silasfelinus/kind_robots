// /server/utils/textJobSummary.ts
//
// Pure queue summary for the shared GPU scheduler (text-generation/t-017).
// The local scheduler asks "what text work could I claim right now?" without
// claiming anything, then decides whether to hand the GPU from art to text,
// which model to load first (affinity) and how urgent the lane is (deadline
// escalation, starvation). Rows come from `textJobClaimableWhere`, so the
// summary never counts work the worker could not claim.

export type TextJobSummaryRow = {
  provider: string
  model: string
  priority: number
  deadlineAt: Date | null
  createdAt: Date
}

export type TextJobSummaryGroup = {
  provider: string
  model: string
  pending: number
  maxPriority: number
  earliestDeadlineAt: string | null
  oldestCreatedAt: string
}

export type TextJobSummary = {
  paused: boolean
  total: number
  truncated: boolean
  groups: TextJobSummaryGroup[]
}

/** Upper bound on rows read per summary; the scheduler only needs the shape
 * of the queue, not every row. */
export const TEXT_JOB_SUMMARY_ROW_LIMIT = 500

/** Groups claimable rows by provider/model. Groups are ordered the way a
 * scheduler without affinity would serve them: earliest deadline first, then
 * highest priority, then oldest. */
export function summarizeTextJobs(
  rows: readonly TextJobSummaryRow[],
  paused: boolean,
  truncated = false,
): TextJobSummary {
  const groups = new Map<
    string,
    {
      provider: string
      model: string
      pending: number
      maxPriority: number
      earliestDeadline: Date | null
      oldest: Date
    }
  >()
  for (const row of rows) {
    const key = `${row.provider}\u0000${row.model}`
    const group = groups.get(key)
    if (!group) {
      groups.set(key, {
        provider: row.provider,
        model: row.model,
        pending: 1,
        maxPriority: row.priority,
        earliestDeadline: row.deadlineAt,
        oldest: row.createdAt,
      })
      continue
    }
    group.pending += 1
    group.maxPriority = Math.max(group.maxPriority, row.priority)
    if (
      row.deadlineAt &&
      (!group.earliestDeadline || row.deadlineAt < group.earliestDeadline)
    ) {
      group.earliestDeadline = row.deadlineAt
    }
    if (row.createdAt < group.oldest) group.oldest = row.createdAt
  }
  const ordered = [...groups.values()].sort((a, b) => {
    const ad = a.earliestDeadline?.getTime() ?? Number.POSITIVE_INFINITY
    const bd = b.earliestDeadline?.getTime() ?? Number.POSITIVE_INFINITY
    if (ad !== bd) return ad - bd
    if (a.maxPriority !== b.maxPriority) return b.maxPriority - a.maxPriority
    return a.oldest.getTime() - b.oldest.getTime()
  })
  return {
    paused,
    total: rows.length,
    truncated,
    groups: ordered.map((g) => ({
      provider: g.provider,
      model: g.model,
      pending: g.pending,
      maxPriority: g.maxPriority,
      earliestDeadlineAt: g.earliestDeadline
        ? g.earliestDeadline.toISOString()
        : null,
      oldestCreatedAt: g.oldest.toISOString(),
    })),
  }
}
