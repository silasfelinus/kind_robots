// /server/utils/textSchedulePublic.ts
//
// Public (admin) view of a scheduled text duty and its receipts (t-019).
import {
  describeTextScheduleRecurrence,
  storedTextSchedule,
} from './textScheduleRules'

type ScheduleRow = {
  id: number
  createdAt: Date
  updatedAt: Date | null
  userId: number
  name: string
  enabled: boolean
  recurrence: string
  missedPolicy: string
  dueMinutes: number
  provider: string
  model: string
  template: string
  nextRunAt: Date
  lastOccurrenceAt: Date | null
  lastJobId: number | null
  todoProjectId?: number | null
  todoAutoCreate?: boolean
}

type RunRow = {
  id: number
  occurrenceAt: Date
  outcome: string
  jobId: number | null
  detail: string | null
  createdAt: Date
}

export function publicTextSchedule(row: ScheduleRow, runs: RunRow[] = []) {
  let parsed: ReturnType<typeof storedTextSchedule> | null
  try {
    parsed = storedTextSchedule(row)
  } catch {
    parsed = null
  }
  return {
    id: row.id,
    name: row.name,
    enabled: row.enabled,
    valid: parsed !== null,
    recurrence: parsed?.recurrence ?? null,
    recurrenceLabel: parsed
      ? describeTextScheduleRecurrence(parsed.recurrence)
      : 'Invalid recurrence',
    missedPolicy: parsed?.policy ?? 'skip',
    dueMinutes: row.dueMinutes,
    provider: row.provider,
    model: row.model,
    template: parsed?.template ?? null,
    nextRunAt: row.nextRunAt,
    lastOccurrenceAt: row.lastOccurrenceAt,
    lastJobId: row.lastJobId,
    todoProjectId: row.todoProjectId ?? null,
    todoAutoCreate: row.todoAutoCreate ?? false,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    runs: runs.map((run) => ({
      id: run.id,
      occurrenceAt: run.occurrenceAt,
      outcome: run.outcome,
      jobId: run.jobId,
      detail: run.detail,
      createdAt: run.createdAt,
    })),
  }
}
